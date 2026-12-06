-- Inventory is held until the payment provider confirms expiration/cancellation.
-- Wall-clock expiry alone never releases an in-flight payment's seats.
alter table public.orders alter column expires_at set default now()+interval '35 minutes';
create function public.reserve_order(p_ticket_type uuid,p_quantity integer,p_idempotency uuid,p_referral text default null) returns public.orders language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); t public.ticket_types; e public.events; o public.orders; held bigint; mine bigint; ref public.promoter_links; commission integer:=0;
 begin
 if p_quantity not between 1 and 20 or p_idempotency is null then raise exception 'Invalid quantity'; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text||p_idempotency::text,0));
 select * into o from public.orders where user_id=uid and idempotency_key=p_idempotency;
 if found then if o.ticket_type_id<>p_ticket_type or o.quantity<>p_quantity then raise exception 'Idempotency key was already used for another purchase'; end if; return o; end if;
 select * into t from public.ticket_types where id=p_ticket_type for update;
 if not found or not t.active or now()<t.starts_at or now()>=t.ends_at then raise exception 'Ticket type unavailable'; end if;
 select * into e from public.events where id=t.event_id;
 if e.is_demo or e.status<>'published' or e.ticket_source<>'internal' or e.starts_at<=now() then raise exception 'Event is not available for sale'; end if;
 if p_quantity>t.max_per_user then raise exception 'Purchase limit exceeded'; end if;
 select coalesce(sum(quantity),0) into held from public.orders where ticket_type_id=t.id and status in ('pending','review');
 select coalesce(sum(quantity),0) into mine from public.orders where ticket_type_id=t.id and user_id=uid and status in ('pending','review','paid');
 if t.sold+held+p_quantity>t.quantity then raise exception 'Not enough tickets available'; end if;
 if mine+p_quantity>t.max_per_user then raise exception 'Purchase limit exceeded'; end if;
 if p_referral is not null then select l.* into ref from public.promoter_links l join public.promoter_programs p on p.event_id=l.event_id where l.code=p_referral and l.event_id=e.id and p.enabled and l.user_id<>uid;
 if found then select least(commission_cents,t.price_cents)*p_quantity into commission from public.promoter_programs where event_id=e.id; end if; end if;
 insert into public.orders(user_id,event_id,ticket_type_id,quantity,amount_cents,currency,idempotency_key,promoter_link_id,commission_cents)
 values(uid,e.id,t.id,p_quantity,t.price_cents*p_quantity,t.currency,p_idempotency,ref.id,coalesce(commission,0)) returning * into o;
 perform private.log('order.reserved','order',o.id::text); return o; end;
$$;
create function public.attach_payment_session(p_order uuid,p_session text) returns void language plpgsql security definer set search_path='' as $$
 begin
 update public.orders set provider_session_id=p_session where id=p_order and status='pending' and (provider_session_id is null or provider_session_id=p_session);
 if not found then raise exception 'Order cannot attach this session'; end if; end;
$$;
create function public.apply_payment_event(p_provider_event text,p_order uuid,p_kind text,p_amount integer,p_currency text,p_session text,p_payment text default null) returns jsonb language plpgsql security definer set search_path='' as $$
 declare o public.orders; holder text; i integer; begin
 if p_kind not in ('paid','expired','refunded') or length(p_provider_event)<5 then raise exception 'Invalid payment event'; end if;
 select * into o from public.orders where id=p_order for update;
 if not found then raise exception 'Order not found'; end if;
 if exists(select 1 from private.payment_events where id=p_provider_event) then return jsonb_build_object('replayed',true,'status',o.status); end if;
 if o.provider_session_id is distinct from p_session then raise exception 'Payment session mismatch'; end if;
 if p_kind in ('paid','refunded') and (o.amount_cents<>p_amount or lower(p_currency)<>o.currency) then raise exception 'Payment amount or currency mismatch'; end if;
 if p_kind='paid' then
 if o.status='paid' then insert into private.payment_events(id,order_id,kind) values(p_provider_event,p_order,p_kind); return jsonb_build_object('replayed',true,'status','paid'); end if;
 if o.status<>'pending' then raise exception 'Order is not pending; payment requires reconciliation'; end if;
 if o.amount_cents>0 and p_payment is null then raise exception 'Missing payment reference'; end if;
 perform 1 from public.ticket_types where id=o.ticket_type_id for update;
 update public.ticket_types set sold=sold+o.quantity where id=o.ticket_type_id and sold+o.quantity<=quantity;
 if not found then raise exception 'Inventory conflict; payment requires reconciliation'; end if;
 update public.orders set status='paid',paid_at=now(),provider_payment_id=p_payment where id=p_order;
 select display_name into holder from public.profiles where id=o.user_id;
 for i in 1..o.quantity loop insert into public.tickets(order_id,event_id,user_id,holder_name) values(o.id,o.event_id,o.user_id,coalesce(holder,'Participante')); end loop;
 if o.promoter_link_id is not null then insert into public.promoter_sales(order_id,promoter_link_id,user_id,amount_cents) select o.id,l.id,l.user_id,o.commission_cents from public.promoter_links l where l.id=o.promoter_link_id on conflict(order_id) do nothing; end if;
 elsif p_kind='expired' then
 if o.status='pending' then update public.orders set status='expired' where id=p_order; end if;
 elsif p_kind='refunded' then
 if o.status='refunded' then insert into private.payment_events(id,order_id,kind) values(p_provider_event,p_order,p_kind); return jsonb_build_object('replayed',true,'status','refunded'); end if;
 if o.status<>'paid' then raise exception 'Only a paid order can be refunded'; end if;
 update public.orders set status='refunded' where id=p_order;
 update public.tickets set status='refunded',qr_nonce=gen_random_uuid() where order_id=p_order;
 update public.ticket_types set sold=sold-o.quantity where id=o.ticket_type_id;
 update public.promoter_sales set status='reversed' where order_id=p_order; end if;
 insert into private.payment_events(id,order_id,kind) values(p_provider_event,p_order,p_kind);
 perform private.log('payment.'||p_kind,'order',p_order::text,null,jsonb_build_object('provider_event',p_provider_event));
 return jsonb_build_object('replayed',false,'status',(select status from public.orders where id=p_order)); end;
$$;
create function public.check_in_ticket(p_event uuid,p_ticket uuid,p_nonce uuid) returns jsonb language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); t public.tickets; e public.events; begin
 if not private.can_checkin(p_event) then raise exception 'Not authorized for check-in' using errcode='42501'; end if;
 select * into e from public.events where id=p_event;
 if e.status<>'published' or now()<e.starts_at-interval '12 hours' or now()>coalesce(e.ends_at,e.starts_at+interval '1 day')+interval '12 hours' then raise exception 'Check-in is outside the event window'; end if;
 select * into t from public.tickets where id=p_ticket and event_id=p_event and qr_nonce=p_nonce for update;
 if not found then return jsonb_build_object('status','invalid'); end if;
 if t.status<>'valid' then return jsonb_build_object('status',t.status,'holder_name',t.holder_name,'used_at',t.used_at); end if;
 if not exists(select 1 from public.orders where id=t.order_id and status='paid') then return jsonb_build_object('status','invalid'); end if;
 update public.tickets set status='used',used_at=now() where id=t.id;
 insert into public.checkins(ticket_id,event_id,staff_id) values(t.id,p_event,uid);
 perform private.log('ticket.checked_in','ticket',t.id::text);
 return jsonb_build_object('status','accepted','holder_name',t.holder_name,'used_at',now()); end;
$$;
create function public.authorize_refund(p_order uuid) returns jsonb language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); o public.orders; begin
 select * into o from public.orders where id=p_order;
 if not found or not private.can_finance(o.event_id) then raise exception 'Not authorized' using errcode='42501'; end if;
 perform private.require_mfa();
 if o.status<>'paid' or o.provider_payment_id is null then raise exception 'Order cannot be refunded'; end if;
 perform private.log('refund.requested','order',p_order::text);
 return jsonb_build_object('payment_id',o.provider_payment_id,'amount_cents',o.amount_cents); end;
$$;
create function public.record_outbound(p_event uuid,p_referral text,p_fingerprint text) returns jsonb language plpgsql security definer set search_path='' as $$
 declare e public.events; l public.promoter_links; begin
 select * into e from public.events where id=p_event and status='published'; if not found then raise exception 'Event not found'; end if;
 if p_referral is not null then select * into l from public.promoter_links where code=p_referral and event_id=e.id; end if;
 insert into private.outbound_clicks(event_id,promoter_link_id,fingerprint) values(e.id,l.id,p_fingerprint) on conflict do nothing;
 return jsonb_build_object('event_id',e.id,'slug',e.slug,'external_ticket_url',e.external_ticket_url,'ticket_source',e.ticket_source); end;
$$;
create function public.get_promoter_summary() returns jsonb language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); begin return jsonb_build_object(
 'links',coalesce((select jsonb_agg(to_jsonb(l)||jsonb_build_object('clicks',(select count(*) from private.outbound_clicks c where c.promoter_link_id=l.id))) from public.promoter_links l where l.user_id=uid),'[]'),
 'sales',coalesce((select jsonb_agg(to_jsonb(s)) from public.promoter_sales s where s.user_id=uid),'[]')); end;
$$;
revoke execute on function public.reserve_order(uuid,integer,uuid,text),public.attach_payment_session(uuid,text),public.apply_payment_event(text,uuid,text,integer,text,text,text),public.check_in_ticket(uuid,uuid,uuid),public.authorize_refund(uuid),public.record_outbound(uuid,text,text),public.get_promoter_summary() from public,anon,authenticated;
grant execute on function public.reserve_order(uuid,integer,uuid,text),public.check_in_ticket(uuid,uuid,uuid),public.authorize_refund(uuid),public.get_promoter_summary() to authenticated;
grant execute on function public.attach_payment_session(uuid,text),public.apply_payment_event(text,uuid,text,integer,text,text,text),public.record_outbound(uuid,text,text) to service_role;
