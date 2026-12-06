create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
alter table public.venues add column location extensions.geography(Point,4326)
 generated always as (case when latitude is not null and longitude is not null then extensions.st_setsrid(extensions.st_makepoint(longitude,latitude),4326)::extensions.geography end) stored;
create index venues_location_gist on public.venues using gist(location);
create function public.nearby_venues(p_lat double precision,p_lng double precision,p_radius integer default 10000,p_type text default null,p_limit integer default 50)
 returns table(id uuid,slug text,name text,city text,district text,cover_image text,venue_type text,distance_m double precision)
 language sql stable security invoker set search_path='' as $$
 select v.id,v.slug,v.name,v.city,v.district,v.cover_image,v.venue_type,extensions.st_distance(v.location,extensions.st_setsrid(extensions.st_makepoint(p_lng,p_lat),4326)::extensions.geography)
 from public.venues v where p_lat between -90 and 90 and p_lng between -180 and 180 and v.status='active' and not v.is_demo and (p_type is null or v.venue_type=p_type)
 and extensions.st_dwithin(v.location,extensions.st_setsrid(extensions.st_makepoint(p_lng,p_lat),4326)::extensions.geography,least(greatest(p_radius,100),100000))
 order by v.location operator(extensions.<->) extensions.st_setsrid(extensions.st_makepoint(p_lng,p_lat),4326)::extensions.geography limit least(greatest(p_limit,1),100);
$$;
revoke execute on function public.nearby_venues(double precision,double precision,integer,text,integer) from public;
grant execute on function public.nearby_venues(double precision,double precision,integer,text,integer) to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('profile-media','profile-media',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('claim-documents','claim-documents',false,5242880,array['application/pdf','image/jpeg','image/png','image/webp'])
 on conflict(id) do nothing;
-- Uploads go through the authenticated server endpoint for magic-byte validation.
-- No client INSERT grant/policy on objects; secret key is restricted to the server.
create policy media_public_read on storage.objects for select using(bucket_id='profile-media');
create policy claim_owner_read on storage.objects for select to authenticated using(bucket_id='claim-documents' and (storage.foldername(name))[1]=auth.uid()::text);
