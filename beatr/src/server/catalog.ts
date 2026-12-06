import 'server-only';
import {cache} from 'react';
import {currentUser} from './auth';
import {z} from 'zod';
import {serverClient} from '@/lib/supabase/server';
import {hasBackend,isDemo} from '@/lib/env';
import {artistSchema,eventSchema,venueSchema,ticketTypeSchema,type Catalog} from '@/lib/domain';
import {demoCatalog} from '@/lib/demo';
export const getCatalog=cache(async():Promise<Catalog>=>{
 if(isDemo())return demoCatalog;
 if(!hasBackend())return {events:[],artists:[],venues:[],ticketTypes:[],eventArtists:[]};
 const client=await serverClient();
 const responses=await Promise.all([
  client.from('events').select('*').eq('is_demo',false).in('status',['published','cancelled']).order('starts_at').limit(300),
  client.from('artists').select('*').eq('status','active').eq('is_demo',false).order('name').limit(300),
  client.from('venues').select('*').eq('status','active').eq('is_demo',false).order('name').limit(300),
  client.from('ticket_types').select('*').eq('active',true).limit(1000),
  client.from('event_artists').select('event_id,artist_id').limit(1000),
  (async()=>{const user=await currentUser();return user?client.from('saved_events').select('event_id').eq('user_id',user.id):{data:[],error:null};})()
 ]);
 if(responses.some(r=>r.error))throw new Error('Não foi possível carregar o catálogo. Tente novamente.');
 return {savedEvents:z.array(z.object({event_id:z.string()})).parse(responses[5].data).map(s=>s.event_id),events:z.array(eventSchema).parse(responses[0].data),artists:z.array(artistSchema).parse(responses[1].data),venues:z.array(venueSchema).parse(responses[2].data),ticketTypes:z.array(ticketTypeSchema).parse(responses[3].data),eventArtists:z.array(z.object({event_id:z.string(),artist_id:z.string()})).parse(responses[4].data)};
});
export async function findEvent(slug:string){
 const c=await getCatalog();const found=c.events.find(e=>e.slug===slug||e.id===slug);if(found)return found;
 if(!hasBackend()||isDemo())return null;
 const client=await serverClient();const {data,error}=await client.from('events').select('*').eq('slug',slug).maybeSingle();
 if(error)throw new Error('Não foi possível carregar o evento.');return data?eventSchema.parse(data):null;
}
export async function findArtist(slug:string){const c=await getCatalog();const found=c.artists.find(a=>a.slug===slug);if(found)return found;if(!hasBackend()||isDemo())return null;const client=await serverClient();const{data,error}=await client.from('artists').select('*').eq('slug',slug).maybeSingle();if(error)throw new Error('Artist unavailable');return data?artistSchema.parse(data):null;}
export async function findVenue(slug:string){const c=await getCatalog();const found=c.venues.find(v=>v.slug===slug);if(found)return found;if(!hasBackend()||isDemo())return null;const client=await serverClient();const{data,error}=await client.from('venues').select('*').eq('slug',slug).maybeSingle();if(error)throw new Error('Venue unavailable');return data?venueSchema.parse(data):null;}
