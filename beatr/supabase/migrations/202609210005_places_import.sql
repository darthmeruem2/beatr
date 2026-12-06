-- Regional import. Imported fields never overwrite a claimed venue or owner-confirmed field.
create unique index duplicate_source_pending on public.possible_duplicates(external_id) where status='pending';
create function public.import_overture_place(p_record jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare source_id text:=p_record->>'external_id'; lat double precision:=(p_record->>'latitude')::double precision; lng double precision:=(p_record->>'longitude')::double precision; v public.venues; candidate uuid; kv record; owned boolean; next_value jsonb; begin
 if length(coalesce(source_id,'')) not between 1 and 200 or length(coalesce(p_record->>'name','')) not between 2 and 150 or lat is null or lng is null or lat not between -24.1 and -23.0 or lng not between -47.3 and -45.8 or coalesce((p_record->>'confidence')::numeric,0)<0.8 then raise exception 'Invalid regional place record'; end if;
 perform pg_advisory_xact_lock(hashtextextended('overture:'||source_id,0));
 select venue.* into v from public.venues venue join public.venue_external_ids x on x.venue_id=venue.id where x.source='OVERTURE' and x.external_id=source_id for update of venue;
 if not found then
 select id into candidate from public.venues where lower(regexp_replace(name,'[^[:alnum:]]','','g'))=lower(regexp_replace(p_record->>'name','[^[:alnum:]]','','g')) and abs(latitude-lat)<0.0009 and abs(longitude-lng)<0.0009 limit 1;
 if candidate is not null then
 insert into public.possible_duplicates(venue_id,external_id,candidate) values(candidate,source_id,p_record) on conflict(external_id) where status='pending' do nothing;
 return jsonb_build_object('status','duplicate_review','venue_id',candidate); end if;
 insert into public.venues(slug,name,city,latitude,longitude,venue_type,address_line,state,country)
 values('local-'||substr(md5(source_id),1,16),p_record->>'name',coalesce(p_record->>'city','São Paulo'),lat,lng,p_record->>'venue_type',coalesce(p_record->>'address_line',''),'SP','BR') returning * into v;
 insert into public.venue_external_ids(venue_id,source,external_id) values(v.id,'OVERTURE',source_id);
 end if;
 owned:=v.claim_status<>'unclaimed';
 for kv in select key,value from jsonb_each(p_record) where key in ('name','city','latitude','longitude','venue_type','address_line','website','phone') loop
 if not owned and not exists(select 1 from public.venue_source_records where venue_id=v.id and field_name=kv.key and source='VERIFIED_OWNER' and is_current) then
 next_value:=kv.value;
 if next_value is not null and next_value<>'null'::jsonb and next_value<>'""'::jsonb then
 if kv.key in ('latitude','longitude') then execute format('update public.venues set %I=$1,updated_at=now() where id=$2',kv.key) using (next_value#>>'{}')::double precision,v.id;
 else execute format('update public.venues set %I=$1,updated_at=now() where id=$2',kv.key) using next_value#>>'{}',v.id; end if;
 update public.venue_source_records set is_current=false where venue_id=v.id and field_name=kv.key;
 insert into public.venue_source_records(venue_id,field_name,field_value,source,external_record_id,confidence) values(v.id,kv.key,next_value,'OVERTURE',source_id,(p_record->>'confidence')::numeric);
 end if; end if; end loop;
 insert into public.venue_source_records(venue_id,field_name,field_value,source,external_record_id,confidence,is_current) values(v.id,'source_attribution',p_record->'sources','OVERTURE',source_id,(p_record->>'confidence')::numeric,false);
 perform private.log('place.imported','venue',v.id::text,null,jsonb_build_object('external_id',source_id,'owner_fields_preserved',owned));
 return jsonb_build_object('status',case when owned then 'owner_preserved' else 'imported' end,'venue_id',v.id); end;
$$;
revoke execute on function public.import_overture_place(jsonb) from public,anon,authenticated;
grant execute on function public.import_overture_place(jsonb) to service_role;

-- Serialize response changes so retries cannot generate duplicate activities.
create or replace function public.set_event_response(p_event uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=private.require_user(); old_status text; starts timestamptz; begin
 perform pg_advisory_xact_lock(hashtextextended(uid::text||p_event::text,0));
 select starts_at into starts from public.events where id=p_event and status='published'; if not found then raise exception 'Event not available'; end if;
 if p_status not in ('going','interested','attended','none') then raise exception 'Invalid response'; end if;
 if p_status='attended' and starts>now() then raise exception 'Event has not started'; end if;
 perform public.initialize_profile(); select status into old_status from public.event_responses where user_id=uid and event_id=p_event;
 if p_status='none' then delete from public.event_responses where user_id=uid and event_id=p_event; delete from public.activities where user_id=uid and event_id=p_event;
 else insert into public.event_responses values(uid,p_event,p_status,now()) on conflict(user_id,event_id) do update set status=excluded.status,updated_at=now();
 if old_status is distinct from p_status then insert into public.activities(user_id,event_id,kind) values(uid,p_event,p_status); end if; end if; end;
$$;
