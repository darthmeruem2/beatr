import {NextResponse} from 'next/server';
import {z} from 'zod';
import {apiUser,ApiError} from '@/server/auth';
import {readJson,sameOrigin,errorResponse,databaseError} from '@/server/http';
import {uuid,orderSchema} from '@/lib/domain';
import {checkoutSession,paymentClient} from '@/server/payments';
import {isDemo} from '@/lib/env';
const schema=z.object({ticket_type:uuid,quantity:z.number().int().min(1).max(20),idempotency:uuid,referral:z.string().regex(/^[a-f0-9]{32}$/).nullable().optional()});
export async function POST(request:Request){try{sameOrigin(request);if(process.env.CHECKOUT_ENABLED!=='true'||isDemo())throw new ApiError(503,'A bilheteria ainda está em preparação.');paymentClient();const a=schema.parse(await readJson(request));const{client}=await apiUser();const{data,error}=await client.rpc('reserve_order',{p_ticket_type:a.ticket_type,p_quantity:a.quantity,p_idempotency:a.idempotency,p_referral:a.referral||null});if(error)throw databaseError(error);const order=orderSchema.parse(data);if(order.status==='paid')return NextResponse.json({url:'/ingressos?pedido='+order.id});if(order.status!=='pending')throw new ApiError(409,'Esta reserva não está disponível. Inicie uma nova compra.');const session=await checkoutSession(order);if(!session.url)throw new ApiError(503,'Não foi possível abrir o pagamento. Tente novamente.');return NextResponse.json({url:session.url},{headers:{'Cache-Control':'no-store'}});}catch(e){return errorResponse(e);}}
