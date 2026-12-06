import { z } from 'zod';
export const uuid = z.string().uuid();
export const visibility = z.enum(['public','followers','private']);
export const safeUrl = z.string().url().refine(value=>{
  const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&!['localhost','127.0.0.1','0.0.0.0','::1'].includes(url.hostname);
},'Use um endereço HTTPS válido.');
export const imageUrl = z.union([z.string().regex(/^\/images\/[a-z0-9-]+\.webp$/),safeUrl]);
export const profileSchema = z.object({id:uuid,username:z.string(),display_name:z.string(),bio:z.string(),city:z.string(),avatar_url:z.string().nullable(),interests:z.array(z.string()),visibility,onboarding_complete:z.boolean(),created_at:z.string()});
export const venueSchema = z.object({id:uuid,slug:z.string(),name:z.string(),description:z.string(),venue_type:z.string(),latitude:z.number().nullable(),longitude:z.number().nullable(),address_line:z.string(),district:z.string(),city:z.string(),state:z.string(),country:z.string(),phone:z.string().nullable(),website:z.string().nullable(),socials:z.record(z.string(),z.string()),cover_image:z.string().nullable(),logo_image:z.string().nullable(),gallery:z.array(z.string()),claim_status:z.string(),verification_status:z.string(),status:z.string(),is_demo:z.boolean()});
export const artistSchema = z.object({id:uuid,slug:z.string(),name:z.string(),bio:z.string(),image:z.string().nullable(),cover_image:z.string().nullable(),genres:z.array(z.string()),socials:z.record(z.string(),z.string()),verification_status:z.string(),status:z.string(),is_demo:z.boolean()});
export const eventSchema = z.object({id:uuid,slug:z.string(),name:z.string(),description:z.string(),image:z.string().nullable(),venue_id:uuid.nullable(),organizer_id:uuid.nullable(),starts_at:z.string(),ends_at:z.string().nullable(),timezone:z.string(),city:z.string(),category:z.string(),genres:z.array(z.string()),status:z.enum(['draft','published','cancelled']),ticket_source:z.enum(['none','internal','external']),external_ticket_url:z.string().nullable(),external_provider_name:z.string().nullable(),is_demo:z.boolean(),created_at:z.string().optional()});
export const ticketTypeSchema = z.object({id:uuid,event_id:uuid,name:z.string(),price_cents:z.number().int(),currency:z.string(),quantity:z.number().int(),sold:z.number().int(),starts_at:z.string(),ends_at:z.string(),max_per_user:z.number().int(),active:z.boolean()});
export const orderSchema = z.object({id:uuid,user_id:uuid,event_id:uuid,ticket_type_id:uuid,quantity:z.number().int(),amount_cents:z.number().int(),currency:z.string(),status:z.string(),idempotency_key:uuid,provider_session_id:z.string().nullable(),provider_payment_id:z.string().nullable(),promoter_link_id:uuid.nullable(),commission_cents:z.number().int(),expires_at:z.string(),created_at:z.string(),paid_at:z.string().nullable()});
export const ticketSchema = z.object({id:uuid,order_id:uuid,event_id:uuid,user_id:uuid,holder_name:z.string(),qr_nonce:uuid,status:z.enum(['valid','used','cancelled','refunded']),used_at:z.string().nullable(),created_at:z.string()});
export const claimSchema = z.object({id:uuid,user_id:uuid,venue_id:uuid.nullable(),artist_id:uuid.nullable(),business_email:z.string(),evidence:z.string(),document_paths:z.array(z.string()),status:z.string(),review_note:z.string().nullable(),created_at:z.string()});
export type Profile=z.infer<typeof profileSchema>;
export type Venue=z.infer<typeof venueSchema>;
export type Artist=z.infer<typeof artistSchema>;
export type Event=z.infer<typeof eventSchema>;
export type TicketType=z.infer<typeof ticketTypeSchema>;
export type Order=z.infer<typeof orderSchema>;
export type Ticket=z.infer<typeof ticketSchema>;
export type Claim=z.infer<typeof claimSchema>;
export type Catalog={savedEvents?:string[];events:Event[];artists:Artist[];venues:Venue[];ticketTypes:TicketType[];eventArtists:{event_id:string;artist_id:string}[]};
export const formatMoney=(cents:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
export const formatDate=(date:string,long=false)=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:long?'long':'short',...(long?{year:'numeric'}:{})}).format(new Date(date));
export function safeNext(value:string|null, fallback='/agenda'){return value?.startsWith('/')&&!value.startsWith('//')&&!value.includes('\\')&&!/[\u0000-\u0020\u007f]/.test(value)?value:fallback;}
