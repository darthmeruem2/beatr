import {notFound} from 'next/navigation';
import QRCode from 'qrcode';
import {requireUser} from '@/server/auth';
import {serverClient} from '@/lib/supabase/server';
import {ticketSchema,uuid} from '@/lib/domain';
import {signTicket} from '@/lib/ticket-code';
import {requiredSecret} from '@/lib/env';
export const metadata={robots:{index:false,follow:false}};
export default async function Ticket({params}:{params:Promise<{id:string}>}){const{id}=await params;if(!uuid.safeParse(id).success)notFound();const user=await requireUser('/ingressos/'+id);const c=await serverClient();const{data}=await c.from('tickets').select('*').eq('id',id).eq('user_id',user.id).maybeSingle();if(!data)notFound();const t=ticketSchema.parse(data);const event=await c.from('events').select('name,starts_at').eq('id',t.event_id).single();const code=t.status==='valid'?signTicket({event:t.event_id,ticket:t.id,nonce:t.qr_nonce},requiredSecret('TICKET_SIGNING_SECRET')):null;return <div className="container product-page"><h1>{event.data?.name||'Seu ingresso'}</h1><div className="ticket-qr"><h2>{t.holder_name}</h2>{code?<><img src={await QRCode.toDataURL(code,{width:300,margin:2,errorCorrectionLevel:'M'})} alt="QR do ingresso para apresentar na entrada"/><p>Apresente este código na entrada. Ele permite um único check-in.</p><details><summary>Código para leitura manual</summary><p className="qr-secret">{code}</p></details></>:<p>Ingresso {t.status==='used'?'já utilizado':t.status==='refunded'?'reembolsado':'cancelado'}.</p>}</div></div>;}
