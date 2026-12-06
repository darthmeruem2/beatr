-- Narrow write APIs; all authorization runs in Postgres as well as in the server.
create function private.enforce_limit(uid uuid) returns void language plpgsql security definer set search_path='' as $$
 declare hits integer; begin
 insert into private.rate_limits(key,window_start,count) values('actions:'||uid,now(),1)
 on conflict(key) do update set count=case when private.rate_limits.window_start<now()-interval '1 minute' then 1 else private.rate_limits.count+1 end,
 window_start=case when private.rate_limits.window_start<now()-interval '1 minute' then now() else private.rate_limits.window_start end returning count into hits;
 if hits>120 then raise exception 'Too many requests' using errcode='P0001'; end if; end;
$$;
create or replace function private.require_user() returns uuid language plpgsql volatile security definer set search_path='' as $$
 begin if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
 perform private.enforce_limit(auth.uid()); return auth.uid(); end;
$$;
create function private.require_mfa() returns void language plpgsql stable security definer set search_path='' as $$
 begin if coalesce(auth.jwt()->>'aal','aal1')<>'aal2' then raise exception 'Two-factor verification required' using errcode='42501'; end if; end;
$$;
create function public.save_event(p_id uuid,p_data jsonb,p_artists uuid[] default '{}') returns uuid language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); result uuid; old_data jsonb; starts timestamptz; ends timestamptz; venue uuid; source_kind text; begin
 if length(coalesce(p_data->>'name','')) not between 3 and 150 or length(coalesce(p_data->>'description',''))>12000 or length(coalesce(p_data->>'city','')) not between 1 and 100 or cardinality(p_artists)>50 then raise exception 'Invalid event'; end if;
 starts:=(p_data->>'starts_at')::timestamptz; ends:=nullif(p_data->>'ends_at','')::timestamptz; venue:=nullif(p_data->>'venue_id','')::uuid; source_kind:=coalesce(p_data->>'ticket_source','none');
 if starts is null or (ends is not null and ends<=starts) then raise exception 'Invalid dates'; end if;
 if p_id is not null then
 if not private.manages_event(p_id) then raise exception 'Not authorized' using errcode='42501'; end if;
 select to_jsonb(e) into old_data from public.events e where id=p_id for update;
 if exists(select 1 from public.orders where event_id=p_id and status in ('paid','pending')) and ((old_data->>'starts_at')::timestamptz<>starts or (old_data->>'venue_id') is distinct from venue::text or old_data->>'ticket_source'<>source_kind) then raise exception 'An event with sales cannot change date, venue or ticket source'; end if;
 update public.events set name=trim(p_data->>'name'),description=coalesce(p_data->>'description',''),image=nullif(p_data->>'image',''),venue_id=venue,starts_at=starts,ends_at=ends,city=p_data->>'city',category=coalesce(p_data->>'category','Show'),genres=array(select jsonb_array_elements_text(coalesce(p_data->'genres','[]'))),ticket_source=source_kind,external_ticket_url=nullif(p_data->>'external_ticket_url',''),external_provider_name=nullif(p_data->>'external_provider_name',''),updated_at=now() where id=p_id returning id into result;
 else
 insert into public.events(slug,name,description,image,venue_id,organizer_id,starts_at,ends_at,city,category,genres,ticket_source,external_ticket_url,external_provider_name)
 values('evento-'||substr(gen_random_uuid()::text,1,12),trim(p_data->>'name'),coalesce(p_data->>'description',''),nullif(p_data->>'image',''),venue,uid,starts,ends,p_data->>'city',coalesce(p_data->>'category','Show'),array(select jsonb_array_elements_text(coalesce(p_data->'genres','[]'))),source_kind,nullif(p_data->>'external_ticket_url',''),nullif(p_data->>'external_provider_name','')) returning id into result; end if;
 delete from public.event_artists where event_id=result;
 insert into public.event_artists(event_id,artist_id,billing_order) select result,a.id,a.ordinality from unnest(p_artists) with ordinality a(id,ordinality);
 perform private.log('event.saved','event',result::text,old_data,jsonb_build_object('name',p_data->>'name')); return result; end;
$$;
create function public.publish_event(p_event uuid,p_publish boolean) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); e public.events; begin
 if not private.manages_event(p_event) then raise exception 'Not authorized' using errcode='42501'; end if;
 select * into e from public.events where id=p_event for update;
 if e.is_demo then raise exception 'Demo events cannot be published'; end if;
 if p_publish and (e.starts_at<=now() or length(trim(e.description))<30 or e.image is null) then raise exception 'Add a future date, description and image before publishing'; end if;
 if p_publish and e.ticket_source='internal' and not exists(select 1 from public.ticket_types where event_id=p_event and active) then raise exception 'Add at least one ticket type'; end if;
 if not p_publish and exists(select 1 from public.orders where event_id=p_event and status in ('pending','paid')) then raise exception 'Event has active orders; resolve them before unpublishing'; end if;
 update public.events set status=case when p_publish then 'published' else 'draft' end,updated_at=now() where id=p_event;
 perform private.log(case when p_publish then 'event.published' else 'event.unpublished' end,'event',p_event::text); end;
$$;
create function public.save_ticket_type(p_id uuid,p_event uuid,p_name text,p_price integer,p_quantity integer,p_start timestamptz,p_end timestamptz,p_max integer) returns uuid language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); result uuid; event_start timestamptz; held bigint; begin
 if not private.can_finance(p_event) then raise exception 'Not authorized' using errcode='42501'; end if;
 select starts_at into event_start from public.events where id=p_event and ticket_source='internal' and not is_demo;
 if not found then raise exception 'Internal ticketing is not enabled for this event'; end if;
 if p_price<0 or p_price>10000000 or p_quantity not between 1 and 1000000 or length(p_name) not between 2 and 100 or p_end>event_start or p_start>=p_end or p_max not between 1 and 20 then raise exception 'Invalid ticket type'; end if;
 if p_id is not null then
 perform 1 from public.ticket_types where id=p_id and event_id=p_event for update; if not found then raise exception 'Ticket type not found'; end if;
 select coalesce(sum(quantity),0) into held from public.orders where ticket_type_id=p_id and status in ('pending','paid','review');
 if p_quantity<held then raise exception 'Quantity cannot be less than reserved or sold tickets'; end if;
 update public.ticket_types set name=p_name,price_cents=p_price,quantity=p_quantity,starts_at=p_start,ends_at=p_end,max_per_user=p_max where id=p_id returning id into result;
 else insert into public.ticket_types(event_id,name,price_cents,quantity,starts_at,ends_at,max_per_user) values(p_event,p_name,p_price,p_quantity,p_start,p_end,p_max) returning id into result; end if;
 perform private.log('ticket_type.saved','ticket_type',result::text,null,jsonb_build_object('price_cents',p_price,'quantity',p_quantity)); return result; end;
$$;
create function public.save_promoter_program(p_event uuid,p_commission integer,p_enabled boolean) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); begin
 if not private.can_finance(p_event) then raise exception 'Not authorized' using errcode='42501'; end if;
 if p_commission<0 or p_commission>10000000 or exists(select 1 from public.ticket_types where event_id=p_event and price_cents<p_commission) then raise exception 'Commission exceeds ticket price'; end if;
 insert into public.promoter_programs(event_id,commission_cents,enabled) values(p_event,p_commission,p_enabled) on conflict(event_id) do update set commission_cents=excluded.commission_cents,enabled=excluded.enabled;
 perform private.log('promoter_program.updated','event',p_event::text,null,jsonb_build_object('commission_cents',p_commission,'enabled',p_enabled)); end;
$$;
create function public.join_promoter_program(p_event uuid) returns public.promoter_links language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); result public.promoter_links; begin
 if not exists(select 1 from public.promoter_programs p join public.events e on e.id=p.event_id where p.event_id=p_event and p.enabled and e.status='published' and not e.is_demo and e.starts_at>now()) then raise exception 'Program unavailable'; end if;
 insert into public.promoter_links(event_id,user_id) values(p_event,uid) on conflict(event_id,user_id) do nothing;
 select * into result from public.promoter_links where event_id=p_event and user_id=uid; return result; end;
$$;
create function public.submit_claim(p_kind text,p_target uuid,p_email text,p_evidence text,p_documents text[] default '{}') returns uuid language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); result uuid; begin
 if p_kind not in ('venue','artist') or p_email !~ '^[^ @]+@[^ @]+\.[^ @]+$' or length(p_email)>254 or length(p_evidence) not between 20 and 4000 or cardinality(p_documents)>5 then raise exception 'Invalid claim'; end if;
 if exists(select 1 from unnest(p_documents) d where d not like uid::text||'/%') then raise exception 'Invalid evidence ownership' using errcode='42501'; end if;
 if p_kind='venue' and not exists(select 1 from public.venues where id=p_target and status='active') then raise exception 'Venue not found'; end if;
 if p_kind='artist' and not exists(select 1 from public.artists where id=p_target and status='active') then raise exception 'Artist not found'; end if;
 insert into public.claim_requests(user_id,venue_id,artist_id,business_email,evidence,document_paths) values(uid,case when p_kind='venue' then p_target end,case when p_kind='artist' then p_target end,p_email,p_evidence,p_documents) returning id into result;
 perform private.log('claim.submitted','claim',result::text); return result; end;
$$;
create function public.review_claim(p_claim uuid,p_approve boolean,p_note text) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); c public.claim_requests; begin
 if not private.is_moderator() then raise exception 'Not authorized' using errcode='42501'; end if; perform private.require_mfa();
 if length(trim(p_note)) not between 10 and 2000 then raise exception 'Explain the review decision'; end if;
 select * into c from public.claim_requests where id=p_claim for update;
 if not found or c.status not in ('pending','under_review') or c.user_id=uid then raise exception 'Claim cannot be reviewed'; end if;
 if p_approve then
 if c.venue_id is not null then
 perform 1 from public.venues where id=c.venue_id for update;
 if exists(select 1 from public.venue_members where venue_id=c.venue_id and role='owner') then raise exception 'Venue already has an owner; open a dispute'; end if;
 insert into public.venue_members(venue_id,user_id,role) values(c.venue_id,c.user_id,'owner');
 update public.venues set claim_status='claimed',verification_status='verified' where id=c.venue_id;
 else perform 1 from public.artists where id=c.artist_id for update;
 if exists(select 1 from public.artist_members where artist_id=c.artist_id and role='owner') then raise exception 'Artist already has an owner; open a dispute'; end if;
 insert into public.artist_members(artist_id,user_id,role) values(c.artist_id,c.user_id,'owner');
 update public.artists set verification_status='verified' where id=c.artist_id; end if; end if;
 update public.claim_requests set status=case when p_approve then 'verified' else 'rejected' end,reviewer_id=uid,review_note=p_note,reviewed_at=now() where id=p_claim;
 perform private.log('claim.reviewed','claim',p_claim::text,null,jsonb_build_object('approved',p_approve)); end;
$$;
create function public.save_entity(p_kind text,p_id uuid,p_data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); result uuid; kv record; begin
 if p_kind not in ('venue','artist') or length(coalesce(p_data->>'name','')) not between 2 and 150 or length(coalesce(p_data->>'description',''))>12000 then raise exception 'Invalid profile'; end if;
 if p_kind='venue' then
 if p_id is null then
 insert into public.venues(slug,name,description,city,venue_type,cover_image,address_line,website) values('local-'||substr(gen_random_uuid()::text,1,12),p_data->>'name',coalesce(p_data->>'description',''),coalesce(p_data->>'city',''),coalesce(p_data->>'venue_type','OTHER'),nullif(p_data->>'cover_image',''),coalesce(p_data->>'address_line',''),nullif(p_data->>'website','')) returning id into result;
 -- New profiles remain unclaimed. Creating a listing never grants ownership.
 else
 if not private.has_venue_role(p_id,array['owner','admin','manager']) then raise exception 'Not authorized' using errcode='42501'; end if;
 update public.venues set name=p_data->>'name',description=coalesce(p_data->>'description',''),city=coalesce(p_data->>'city',''),venue_type=coalesce(p_data->>'venue_type','OTHER'),cover_image=nullif(p_data->>'cover_image',''),address_line=coalesce(p_data->>'address_line',''),website=nullif(p_data->>'website',''),updated_at=now() where id=p_id returning id into result;
 for kv in select key,value from jsonb_each(p_data) where key in ('name','description','city','venue_type','cover_image','address_line','website') loop
 update public.venue_source_records set is_current=false where venue_id=p_id and field_name=kv.key;
 insert into public.venue_source_records(venue_id,field_name,field_value,source) values(p_id,kv.key,kv.value,'VERIFIED_OWNER'); end loop; end if;
 else
 if p_id is null then insert into public.artists(slug,name,bio,image,cover_image) values('artista-'||substr(gen_random_uuid()::text,1,12),p_data->>'name',coalesce(p_data->>'description',''),nullif(p_data->>'image',''),nullif(p_data->>'cover_image','')) returning id into result;
 else if not private.manages_artist(p_id) then raise exception 'Not authorized' using errcode='42501'; end if;
 update public.artists set name=p_data->>'name',bio=coalesce(p_data->>'description',''),image=nullif(p_data->>'image',''),cover_image=nullif(p_data->>'cover_image',''),updated_at=now() where id=p_id returning id into result; end if; end if;
 perform private.log('profile.saved',p_kind,result::text,null,jsonb_build_object('name',p_data->>'name')); return result; end;
$$;
create function public.set_event_staff(p_event uuid,p_user uuid,p_role text) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); begin
 if not exists(select 1 from public.events where id=p_event and organizer_id=uid) then raise exception 'Only the organizer manages staff' using errcode='42501'; end if;
 perform private.require_mfa();
 if p_role='remove' then delete from public.event_staff where event_id=p_event and user_id=p_user;
 else insert into public.event_staff(event_id,user_id,role) values(p_event,p_user,p_role) on conflict(event_id,user_id) do update set role=excluded.role; end if;
 perform private.log('event.staff.changed','event',p_event::text,null,jsonb_build_object('user_id',p_user,'role',p_role)); end;
$$;
create function public.set_venue_member(p_venue uuid,p_user uuid,p_role text) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); begin
 if not private.has_venue_role(p_venue,array['owner']) then raise exception 'Only the owner manages the team' using errcode='42501'; end if; perform private.require_mfa();
 if p_role='owner' or p_user=uid or exists(select 1 from public.venues where id=p_venue and claim_status='disputed') then raise exception 'Ownership changes require review'; end if;
 if p_role='remove' then delete from public.venue_members where venue_id=p_venue and user_id=p_user;
 else insert into public.venue_members(venue_id,user_id,role) values(p_venue,p_user,p_role) on conflict(venue_id,user_id) do update set role=excluded.role; end if;
 perform private.log('venue.member.changed','venue',p_venue::text,null,jsonb_build_object('user_id',p_user,'role',p_role)); end;
$$;
create function public.get_workspace() returns jsonb language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); begin return jsonb_build_object(
 'events',coalesce((select jsonb_agg(to_jsonb(e) order by e.created_at desc) from public.events e where private.manages_event(e.id)),'[]'),
 'checkin_events',coalesce((select jsonb_agg(to_jsonb(e) order by e.starts_at) from public.events e where private.can_checkin(e.id)),'[]'),
 'venues',coalesce((select jsonb_agg(to_jsonb(v)) from public.venues v where private.has_venue_role(v.id,array['owner','admin','manager','event_manager','finance','checkin_staff','viewer'])),'[]'),
 'artists',coalesce((select jsonb_agg(to_jsonb(a)) from public.artists a where private.manages_artist(a.id)),'[]'),
 'moderator',private.is_moderator()); end;
$$;
create function public.get_event_report(p_event uuid) returns jsonb language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); finance boolean:=private.can_finance(p_event); begin
 if not finance and not private.can_checkin(p_event) then raise exception 'Not authorized' using errcode='42501'; end if;
 return jsonb_build_object('sold',(select count(*) from public.tickets where event_id=p_event and status in ('valid','used')),
 'checkins',(select count(*) from public.checkins where event_id=p_event),
 'revenue_cents',case when finance then (select coalesce(sum(amount_cents),0) from public.orders where event_id=p_event and status='paid') else null end,
 'attendees',coalesce((select jsonb_agg(jsonb_build_object('id',id,'holder_name',holder_name,'status',status,'used_at',used_at)) from public.tickets where event_id=p_event),'[]'),
 'orders',case when finance then coalesce((select jsonb_agg(jsonb_build_object('id',id,'quantity',quantity,'amount_cents',amount_cents,'status',status,'created_at',created_at)) from public.orders where event_id=p_event),'[]') else '[]'::jsonb end); end;
$$;
create function public.request_account_deletion() returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); begin
 insert into public.deletion_requests(user_id) values(uid) on conflict do nothing;
 update public.profiles set visibility='private' where id=uid;
 perform private.log('account.deletion.requested','user',uid::text); end;
$$;

revoke execute on all functions in schema private from public;
revoke execute on function public.save_event(uuid,jsonb,uuid[]),public.publish_event(uuid,boolean),public.save_ticket_type(uuid,uuid,text,integer,integer,timestamptz,timestamptz,integer),public.save_promoter_program(uuid,integer,boolean),public.join_promoter_program(uuid),public.submit_claim(text,uuid,text,text,text[]),public.review_claim(uuid,boolean,text),public.save_entity(text,uuid,jsonb),public.set_event_staff(uuid,uuid,text),public.set_venue_member(uuid,uuid,text),public.get_workspace(),public.get_event_report(uuid),public.request_account_deletion() from public,anon;
grant execute on function public.save_event(uuid,jsonb,uuid[]),public.publish_event(uuid,boolean),public.save_ticket_type(uuid,uuid,text,integer,integer,timestamptz,timestamptz,integer),public.save_promoter_program(uuid,integer,boolean),public.join_promoter_program(uuid),public.submit_claim(text,uuid,text,text,text[]),public.review_claim(uuid,boolean,text),public.save_entity(text,uuid,jsonb),public.set_event_staff(uuid,uuid,text),public.set_venue_member(uuid,uuid,text),public.get_workspace(),public.get_event_report(uuid),public.request_account_deletion() to authenticated;
