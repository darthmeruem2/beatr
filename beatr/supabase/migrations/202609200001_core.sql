-- Initial schema. No existing application tables are modified or removed.
-- Rollback: remove a fresh development project only; production changes use forward migrations.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check(username ~ '^[a-z0-9_]{3,40}$'),
 display_name text not null check(length(display_name) between 1 and 100),
 bio text not null default '' check(length(bio)<=2000), city text not null default '',
 avatar_url text, interests text[] not null default '{}',
 visibility text not null default 'followers' check(visibility in ('public','followers','private')),
 onboarding_complete boolean not null default false, created_at timestamptz not null default now()
);
create table private.app_roles (
 user_id uuid references auth.users(id) on delete cascade,
 role text check(role in ('admin','moderator')), primary key(user_id,role)
);
create table public.venues (
 id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
 description text not null default '', venue_type text not null default 'OTHER' check(venue_type in ('BAR','PUB','NIGHTCLUB','MUSIC_VENUE','CONCERT_HALL','EVENT_SPACE','ROOFTOP','ARENA','CULTURAL_SPACE','OTHER')),
 latitude double precision check(latitude between -90 and 90), longitude double precision check(longitude between -180 and 180),
 address_line text not null default '', district text not null default '', city text not null default '', state text not null default '', country text not null default 'BR', postal_code text,
 phone text, website text, socials jsonb not null default '{}', cover_image text, logo_image text, gallery text[] not null default '{}',
 claim_status text not null default 'unclaimed' check(claim_status in ('unclaimed','claimed','disputed')),
 verification_status text not null default 'unverified' check(verification_status in ('unverified','verified')),
 status text not null default 'active' check(status in ('active','closed','hidden')),
 is_demo boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.artists (
 id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
 bio text not null default '', image text, cover_image text, genres text[] not null default '{}', socials jsonb not null default '{}',
 verification_status text not null default 'unverified' check(verification_status in ('unverified','verified')),
 status text not null default 'active' check(status in ('active','hidden')), is_demo boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.venue_members (
 venue_id uuid references public.venues(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade,
 role text not null check(role in ('owner','admin','manager','event_manager','finance','checkin_staff','viewer')),
 created_at timestamptz not null default now(), primary key(venue_id,user_id)
);
create unique index venue_one_owner on public.venue_members(venue_id) where role='owner';
create table public.artist_members (
 artist_id uuid references public.artists(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade,
 role text not null check(role in ('owner','manager')), primary key(artist_id,user_id)
);
create unique index artist_one_owner on public.artist_members(artist_id) where role='owner';
create table public.events (
 id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null check(length(name) between 3 and 150),
 description text not null default '', image text, venue_id uuid references public.venues(id), organizer_id uuid references auth.users(id),
 starts_at timestamptz not null, ends_at timestamptz, timezone text not null default 'America/Sao_Paulo',
 city text not null, category text not null default 'Show', genres text[] not null default '{}',
 status text not null default 'draft' check(status in ('draft','published','cancelled')),
 ticket_source text not null default 'none' check(ticket_source in ('none','internal','external')),
 external_ticket_url text check(external_ticket_url is null or external_ticket_url ~ '^https://'), external_provider_name text,
 is_demo boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(ends_at is null or ends_at>starts_at), check(ticket_source<>'external' or external_ticket_url is not null)
);
create table public.event_artists (
 event_id uuid references public.events(id) on delete cascade, artist_id uuid references public.artists(id),
 billing_order integer not null default 0, primary key(event_id,artist_id)
);
create table public.event_staff (
 event_id uuid references public.events(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade,
 role text not null check(role in ('event_manager','finance','checkin_staff','viewer')), primary key(event_id,user_id)
);
create table public.follows (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 artist_id uuid references public.artists(id) on delete cascade, venue_id uuid references public.venues(id) on delete cascade,
 target_user_id uuid references public.profiles(id) on delete cascade, created_at timestamptz not null default now(),
 check(num_nonnulls(artist_id,venue_id,target_user_id)=1), check(target_user_id is null or target_user_id<>user_id)
);
create unique index follows_artist_unique on public.follows(user_id,artist_id) where artist_id is not null;
create unique index follows_venue_unique on public.follows(user_id,venue_id) where venue_id is not null;
create unique index follows_user_unique on public.follows(user_id,target_user_id) where target_user_id is not null;
create table public.saved_events (
 user_id uuid references auth.users(id) on delete cascade, event_id uuid references public.events(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(user_id,event_id)
);
create table public.event_responses (
 user_id uuid references auth.users(id) on delete cascade, event_id uuid references public.events(id) on delete cascade,
 status text not null check(status in ('going','interested','attended')), updated_at timestamptz not null default now(), primary key(user_id,event_id)
);
create table public.activities (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 event_id uuid not null references public.events(id) on delete cascade,
 kind text not null check(kind in ('going','interested','attended')), created_at timestamptz not null default now()
);
create table public.ticket_types (
 id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events(id),
 name text not null, price_cents integer not null check(price_cents>=0), currency text not null default 'brl' check(currency='brl'),
 quantity integer not null check(quantity>0), sold integer not null default 0 check(sold>=0),
 starts_at timestamptz not null, ends_at timestamptz not null, max_per_user integer not null default 6 check(max_per_user between 1 and 20),
 active boolean not null default true, check(ends_at>starts_at), check(sold<=quantity)
);
create table public.promoter_programs (
 event_id uuid primary key references public.events(id), commission_cents integer not null check(commission_cents>=0),
 enabled boolean not null default false, created_at timestamptz not null default now()
);
create table public.promoter_links (
 id uuid primary key default gen_random_uuid(), event_id uuid not null references public.promoter_programs(event_id),
 user_id uuid not null references auth.users(id), code text not null unique default replace(gen_random_uuid()::text,'-',''),
 created_at timestamptz not null default now(), unique(event_id,user_id)
);
create table public.orders (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id), event_id uuid not null references public.events(id),
 ticket_type_id uuid not null references public.ticket_types(id), quantity integer not null check(quantity between 1 and 20),
 amount_cents integer not null check(amount_cents>=0), currency text not null default 'brl',
 status text not null default 'pending' check(status in ('pending','paid','expired','cancelled','refunded','review')),
 idempotency_key uuid not null, provider_session_id text unique, provider_payment_id text unique,
 promoter_link_id uuid references public.promoter_links(id), commission_cents integer not null default 0,
 expires_at timestamptz not null default now()+interval '30 minutes', created_at timestamptz not null default now(), paid_at timestamptz,
 unique(user_id,idempotency_key), check(commission_cents between 0 and amount_cents)
);
create table public.tickets (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
 event_id uuid not null references public.events(id), user_id uuid not null references auth.users(id),
 holder_name text not null, qr_nonce uuid not null default gen_random_uuid(),
 status text not null default 'valid' check(status in ('valid','used','cancelled','refunded')),
 used_at timestamptz, created_at timestamptz not null default now()
);
create table public.checkins (
 id uuid primary key default gen_random_uuid(), ticket_id uuid not null unique references public.tickets(id),
 event_id uuid not null references public.events(id), staff_id uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create table public.promoter_sales (
 order_id uuid primary key references public.orders(id), promoter_link_id uuid not null references public.promoter_links(id),
 user_id uuid not null references auth.users(id), amount_cents integer not null,
 status text not null default 'pending' check(status in ('pending','approved','paid','reversed')), created_at timestamptz not null default now()
);
create table public.claim_requests (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id),
 venue_id uuid references public.venues(id), artist_id uuid references public.artists(id),
 business_email text not null, evidence text not null check(length(evidence) between 20 and 4000), document_paths text[] not null default '{}',
 status text not null default 'pending' check(status in ('pending','under_review','verified','rejected','disputed')),
 reviewer_id uuid references auth.users(id), review_note text, created_at timestamptz not null default now(), reviewed_at timestamptz,
 check(num_nonnulls(venue_id,artist_id)=1)
);
create unique index one_pending_venue_claim on public.claim_requests(user_id,venue_id) where status in ('pending','under_review');
create unique index one_pending_artist_claim on public.claim_requests(user_id,artist_id) where status in ('pending','under_review');
create table public.venue_external_ids (
 venue_id uuid not null references public.venues(id), source text not null, external_id text not null,
 primary key(source,external_id)
);
create table public.venue_source_records (
 id uuid primary key default gen_random_uuid(), venue_id uuid not null references public.venues(id),
 field_name text not null, field_value jsonb, source text not null, external_record_id text,
 confidence numeric, is_current boolean not null default true, observed_at timestamptz not null default now()
);
create table public.possible_duplicates (
 id uuid primary key default gen_random_uuid(), venue_id uuid references public.venues(id), external_id text not null,
 candidate jsonb not null, status text not null default 'pending' check(status in ('pending','merged','distinct')), created_at timestamptz not null default now()
);
create table public.audit_logs (
 id bigint generated always as identity primary key, actor_id uuid, action text not null, entity_type text not null,
 entity_id text not null, before_data jsonb, after_data jsonb, created_at timestamptz not null default now()
);
create table private.payment_events (id text primary key, order_id uuid references public.orders(id), kind text not null, created_at timestamptz default now());
create table private.rate_limits (key text primary key, window_start timestamptz not null, count integer not null);
create table private.outbound_clicks (id uuid primary key default gen_random_uuid(), event_id uuid references public.events(id), promoter_link_id uuid references public.promoter_links(id), fingerprint text not null, day date not null default current_date, created_at timestamptz default now(), unique(promoter_link_id,fingerprint,day));
create table public.deletion_requests (user_id uuid primary key references auth.users(id), status text not null default 'pending', created_at timestamptz default now());

create index events_discover on public.events(status,city,starts_at);
create index venues_discover on public.venues(status,city,venue_type);
create index events_venue on public.events(venue_id,starts_at);
create index activities_feed on public.activities(created_at desc);
create index activities_actor on public.activities(user_id,created_at desc);
create index orders_inventory on public.orders(ticket_type_id,status);
create index orders_buyer on public.orders(user_id,created_at desc);
create index tickets_owner on public.tickets(user_id,event_id);
create index venue_members_user on public.venue_members(user_id);
create index artist_members_user on public.artist_members(user_id);
create index event_staff_user on public.event_staff(user_id);
create index follows_user on public.follows(user_id);
create index source_records_field on public.venue_source_records(venue_id,field_name,source);

create function private.is_moderator() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.app_roles where user_id=auth.uid() and role in ('admin','moderator'));
$$;
create function private.has_venue_role(v uuid, roles text[]) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.venue_members where venue_id=v and user_id=auth.uid() and role=any(roles));
$$;
create function private.manages_artist(a uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.artist_members where artist_id=a and user_id=auth.uid());
$$;
create function private.manages_event(e uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.events where id=e and (organizer_id=auth.uid() or private.has_venue_role(venue_id,array['owner','admin','manager','event_manager'])))
 or exists(select 1 from public.event_staff where event_id=e and user_id=auth.uid() and role='event_manager');
$$;
create function private.can_checkin(e uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.manages_event(e) or exists(select 1 from public.event_staff where event_id=e and user_id=auth.uid() and role='checkin_staff')
 or exists(select 1 from public.events where id=e and private.has_venue_role(venue_id,array['checkin_staff']));
$$;
create function private.can_finance(e uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.manages_event(e) or exists(select 1 from public.event_staff where event_id=e and user_id=auth.uid() and role='finance')
 or exists(select 1 from public.events where id=e and private.has_venue_role(venue_id,array['owner','finance']));
$$;
create function private.can_see_activity(person uuid) returns boolean language sql stable security definer set search_path='' as $$
 select person=auth.uid() or exists(select 1 from public.profiles p where p.id=person and (p.visibility='public' or
 (p.visibility='followers' and exists(select 1 from public.follows f where f.user_id=auth.uid() and f.target_user_id=person))));
$$;
create function private.require_user() returns uuid language plpgsql stable security definer set search_path='' as $$
 begin if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if; return auth.uid(); end;
$$;
create function private.log(action text, entity_type text, entity_id text, before_data jsonb default null, after_data jsonb default null) returns void language sql security definer set search_path='' as $$
 insert into public.audit_logs(actor_id,action,entity_type,entity_id,before_data,after_data) values(auth.uid(),action,entity_type,entity_id,before_data,after_data);
$$;

-- RLS plus explicit grants: client roles can read only allowed rows and cannot
-- mutate protected tables directly. Writes are validated in narrow RPCs below.
do $$ declare t text; begin
 foreach t in array array['profiles','venues','artists','venue_members','artist_members','events','event_artists','event_staff','follows','saved_events','event_responses','activities','ticket_types','promoter_programs','promoter_links','orders','tickets','checkins','promoter_sales','claim_requests','venue_external_ids','venue_source_records','possible_duplicates','audit_logs','deletion_requests'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
grant select on public.profiles,public.venues,public.artists,public.events,public.event_artists,public.ticket_types,public.activities,public.promoter_programs to anon;
create policy profiles_public on public.profiles for select using(true);
create policy venues_public on public.venues for select using(status='active' or private.has_venue_role(id,array['owner','admin','manager','event_manager','finance','checkin_staff','viewer']) or private.is_moderator());
create policy artists_public on public.artists for select using(status='active' or private.manages_artist(id) or private.is_moderator());
create policy events_public on public.events for select using(status in ('published','cancelled') or private.manages_event(id) or private.is_moderator());
create policy event_artists_public on public.event_artists for select using(exists(select 1 from public.events e where e.id=event_id));
create policy venue_members_own on public.venue_members for select to authenticated using(user_id=auth.uid() or private.has_venue_role(venue_id,array['owner','admin']) or private.is_moderator());
create policy artist_members_own on public.artist_members for select to authenticated using(user_id=auth.uid() or private.manages_artist(artist_id) or private.is_moderator());
create policy staff_authorized on public.event_staff for select to authenticated using(user_id=auth.uid() or private.manages_event(event_id));
create policy follows_own on public.follows for select to authenticated using(user_id=auth.uid() or target_user_id=auth.uid());
create policy saved_own on public.saved_events for select to authenticated using(user_id=auth.uid());
create policy responses_visible on public.event_responses for select to authenticated using(private.can_see_activity(user_id));
create policy activities_visible on public.activities for select using(private.can_see_activity(user_id));
create policy ticket_types_public on public.ticket_types for select using(exists(select 1 from public.events e where e.id=event_id));
create policy programs_public on public.promoter_programs for select using((enabled and exists(select 1 from public.events e where e.id=event_id and e.status='published')) or private.manages_event(event_id));
create policy links_own on public.promoter_links for select to authenticated using(user_id=auth.uid() or private.can_finance(event_id));
create policy orders_own on public.orders for select to authenticated using(user_id=auth.uid());
create policy tickets_own on public.tickets for select to authenticated using(user_id=auth.uid());
create policy checkins_authorized on public.checkins for select to authenticated using(staff_id=auth.uid() or private.can_checkin(event_id));
create policy promoter_sales_authorized on public.promoter_sales for select to authenticated using(user_id=auth.uid() or exists(select 1 from public.promoter_links l where l.id=promoter_link_id and private.can_finance(l.event_id)));
create policy claims_authorized on public.claim_requests for select to authenticated using(user_id=auth.uid() or private.is_moderator());
create policy external_ids_managers on public.venue_external_ids for select to authenticated using(private.has_venue_role(venue_id,array['owner','admin','manager']) or private.is_moderator());
create policy provenance_managers on public.venue_source_records for select to authenticated using(private.has_venue_role(venue_id,array['owner','admin','manager']) or private.is_moderator());
create policy duplicates_moderators on public.possible_duplicates for select to authenticated using(private.is_moderator());
create policy audit_moderators on public.audit_logs for select to authenticated using(private.is_moderator());
create policy deletion_own on public.deletion_requests for select to authenticated using(user_id=auth.uid());
grant execute on function private.is_moderator(),private.has_venue_role(uuid,text[]),private.manages_artist(uuid),private.manages_event(uuid),private.can_checkin(uuid),private.can_finance(uuid),private.can_see_activity(uuid) to anon,authenticated;
grant usage on schema private to anon;

create function public.initialize_profile() returns public.profiles language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); p public.profiles;
 begin insert into public.profiles(id,username,display_name) values(uid,'p_'||replace(uid::text,'-',''),'Pessoa Beatr.') on conflict(id) do nothing;
 select * into p from public.profiles where id=uid; return p; end;
$$;
create function public.update_profile(p_name text,p_username text,p_city text,p_bio text,p_visibility text,p_interests text[],p_avatar text default null) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); begin
 if length(p_name)>100 or length(p_bio)>2000 or cardinality(p_interests)>20 or length(p_city)>100 then raise exception 'Invalid profile'; end if;
 if p_avatar is not null and p_avatar !~ '^https://' then raise exception 'Invalid image URL'; end if;
 perform public.initialize_profile();
 update public.profiles set display_name=trim(p_name),username=lower(trim(p_username)),city=trim(p_city),bio=p_bio,visibility=p_visibility,interests=p_interests,avatar_url=p_avatar,onboarding_complete=true where id=uid;
 end;
$$;
create function public.set_follow(p_kind text,p_id uuid,p_follow boolean) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); begin
 if p_kind not in ('artist','venue','person') then raise exception 'Invalid target'; end if;
 if p_kind='artist' and not exists(select 1 from public.artists where id=p_id and status='active') then raise exception 'Artist not found'; end if;
 if p_kind='venue' and not exists(select 1 from public.venues where id=p_id and status='active') then raise exception 'Venue not found'; end if;
 if p_kind='person' and (p_id=uid or not exists(select 1 from public.profiles where id=p_id)) then raise exception 'Person not found'; end if;
 if p_follow then insert into public.follows(user_id,artist_id,venue_id,target_user_id) values(uid,case when p_kind='artist' then p_id end,case when p_kind='venue' then p_id end,case when p_kind='person' then p_id end) on conflict do nothing;
 else delete from public.follows where user_id=uid and ((p_kind='artist' and artist_id=p_id) or (p_kind='venue' and venue_id=p_id) or (p_kind='person' and target_user_id=p_id)); end if;
 end;
$$;
create function public.set_saved(p_event uuid,p_saved boolean) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); begin
 if not exists(select 1 from public.events where id=p_event and status='published') then raise exception 'Event not available'; end if;
 if p_saved then insert into public.saved_events values(uid,p_event,now()) on conflict do nothing; else delete from public.saved_events where user_id=uid and event_id=p_event; end if; end;
$$;
create function public.set_event_response(p_event uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=private.require_user(); old_status text; starts timestamptz; begin
 select starts_at into starts from public.events where id=p_event and status='published'; if not found then raise exception 'Event not available'; end if;
 if p_status not in ('going','interested','attended','none') then raise exception 'Invalid response'; end if;
 if p_status='attended' and starts>now() then raise exception 'Event has not started'; end if;
 perform public.initialize_profile();
 select status into old_status from public.event_responses where user_id=uid and event_id=p_event;
 if p_status='none' then delete from public.event_responses where user_id=uid and event_id=p_event; delete from public.activities where user_id=uid and event_id=p_event;
 else insert into public.event_responses values(uid,p_event,p_status,now()) on conflict(user_id,event_id) do update set status=excluded.status,updated_at=now();
 if old_status is distinct from p_status then insert into public.activities(user_id,event_id,kind) values(uid,p_event,p_status); end if; end if; end;
$$;

-- Every helper is private by default; only policy helpers are callable by client roles.
revoke execute on all functions in schema private from public;
grant execute on function private.is_moderator(),private.has_venue_role(uuid,text[]),private.manages_artist(uuid),private.manages_event(uuid),private.can_checkin(uuid),private.can_finance(uuid),private.can_see_activity(uuid) to anon,authenticated;
revoke execute on all functions in schema public from public,anon;
grant execute on function public.initialize_profile(),public.update_profile(text,text,text,text,text,text[],text),public.set_follow(text,uuid,boolean),public.set_saved(uuid,boolean),public.set_event_response(uuid,text) to authenticated;
