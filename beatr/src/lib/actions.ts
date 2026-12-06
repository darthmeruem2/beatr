import {z} from 'zod';
import {uuid,visibility,safeUrl,imageUrl} from '@/lib/domain';
const optionalUrl=z.union([safeUrl,z.literal('')]).optional();
const image=z.union([imageUrl,z.literal('')]).optional();
const eventData=z.object({name:z.string().trim().min(3).max(150),description:z.string().max(12000),image,venue_id:uuid.nullable(),starts_at:z.string().datetime({offset:true}),ends_at:z.string().datetime({offset:true}).nullable(),city:z.string().min(1).max(100),category:z.string().min(1).max(60),genres:z.array(z.string().max(40)).max(15),ticket_source:z.enum(['none','internal','external']),external_ticket_url:optionalUrl,external_provider_name:z.string().max(100).optional()}).refine(v=>v.ticket_source!=='external'||Boolean(v.external_ticket_url),'Informe o link da bilheteria.');
export const actionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('profile'),name:z.string().trim().min(1).max(100),username:z.string().regex(/^[a-z0-9_]{3,40}$/),city:z.string().max(100),bio:z.string().max(2000),visibility,interests:z.array(z.string().max(40)).max(20),avatar:imageUrl.nullable()}),
 z.object({action:z.literal('follow'),kind:z.enum(['artist','venue','person']),id:uuid,follow:z.boolean()}),
 z.object({action:z.literal('save'),event:uuid,saved:z.boolean()}),
 z.object({action:z.literal('response'),event:uuid,status:z.enum(['going','interested','attended','none'])}),
 z.object({action:z.literal('event'),id:uuid.nullable(),data:eventData,artists:z.array(uuid).max(50)}),
 z.object({action:z.literal('publish'),event:uuid,publish:z.boolean()}),
 z.object({action:z.literal('ticket_type'),id:uuid.nullable(),event:uuid,name:z.string().min(2).max(100),price:z.number().int().min(0).max(10000000),quantity:z.number().int().min(1).max(1000000),start:z.string().datetime({offset:true}),end:z.string().datetime({offset:true}),max:z.number().int().min(1).max(20)}),
 z.object({action:z.literal('program'),event:uuid,commission:z.number().int().min(0).max(10000000),enabled:z.boolean()}),
 z.object({action:z.literal('join_program'),event:uuid}),
 z.object({action:z.literal('claim'),kind:z.enum(['venue','artist']),target:uuid,email:z.string().email(),evidence:z.string().min(20).max(4000),documents:z.array(z.string().max(250)).max(5)}),
 z.object({action:z.literal('review_claim'),claim:uuid,approve:z.boolean(),note:z.string().min(10).max(2000)}),
 z.object({action:z.literal('entity'),kind:z.enum(['venue','artist']),id:uuid.nullable(),data:z.object({name:z.string().min(2).max(150),description:z.string().max(12000),city:z.string().max(100).optional(),venue_type:z.string().max(30).optional(),address_line:z.string().max(250).optional(),website:optionalUrl,cover_image:image,image})}),
 z.object({action:z.literal('staff'),event:uuid,user:uuid,role:z.enum(['event_manager','finance','checkin_staff','viewer','remove'])}),
 z.object({action:z.literal('venue_member'),venue:uuid,user:uuid,role:z.enum(['admin','manager','event_manager','finance','checkin_staff','viewer','remove'])}),
 z.object({action:z.literal('delete_account')})
]);
export type Action=z.infer<typeof actionSchema>;
export function toRpc(a:Action):{name:string;args:Record<string,unknown>}{
 switch(a.action){
 case 'profile':return{name:'update_profile',args:{p_name:a.name,p_username:a.username,p_city:a.city,p_bio:a.bio,p_visibility:a.visibility,p_interests:a.interests,p_avatar:a.avatar}};
 case 'follow':return{name:'set_follow',args:{p_kind:a.kind,p_id:a.id,p_follow:a.follow}};
 case 'save':return{name:'set_saved',args:{p_event:a.event,p_saved:a.saved}};
 case 'response':return{name:'set_event_response',args:{p_event:a.event,p_status:a.status}};
 case 'event':return{name:'save_event',args:{p_id:a.id,p_data:a.data,p_artists:a.artists}};
 case 'publish':return{name:'publish_event',args:{p_event:a.event,p_publish:a.publish}};
 case 'ticket_type':return{name:'save_ticket_type',args:{p_id:a.id,p_event:a.event,p_name:a.name,p_price:a.price,p_quantity:a.quantity,p_start:a.start,p_end:a.end,p_max:a.max}};
 case 'program':return{name:'save_promoter_program',args:{p_event:a.event,p_commission:a.commission,p_enabled:a.enabled}};
 case 'join_program':return{name:'join_promoter_program',args:{p_event:a.event}};
 case 'claim':return{name:'submit_claim',args:{p_kind:a.kind,p_target:a.target,p_email:a.email,p_evidence:a.evidence,p_documents:a.documents}};
 case 'review_claim':return{name:'review_claim',args:{p_claim:a.claim,p_approve:a.approve,p_note:a.note}};
 case 'entity':return{name:'save_entity',args:{p_kind:a.kind,p_id:a.id,p_data:a.data}};
 case 'staff':return{name:'set_event_staff',args:{p_event:a.event,p_user:a.user,p_role:a.role}};
 case 'venue_member':return{name:'set_venue_member',args:{p_venue:a.venue,p_user:a.user,p_role:a.role}};
 case 'delete_account':return{name:'request_account_deletion',args:{}};
 }
}
