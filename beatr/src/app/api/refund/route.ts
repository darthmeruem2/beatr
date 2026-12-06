import {NextResponse} from 'next/server';
import {z} from 'zod';
import {apiUser,ApiError} from '@/server/auth';
import {readJson,sameOrigin,errorResponse,databaseError} from '@/server/http';
import {paymentClient} from '@/server/payments';
import {uuid} from '@/lib/domain';
export async function POST(request:Request){try{sameOrigin(request);const{order}=z.object({order:uuid}).parse(await readJson(request));const{client}=await apiUser();const{data,error}=await client.rpc('authorize_refund',{p_order:order});if(error)throw databaseError(error);const approved=z.object({payment_id:z.string(),amount_cents:z.number().int().positive()}).parse(data);const refund=await paymentClient().refunds.create({payment_intent:approved.payment_id,amount:approved.amount_cents,metadata:{order_id:order}},{idempotencyKey:'beatr-refund-'+order});if(refund.status==='failed'||refund.status==='canceled')throw new ApiError(502,'O provedor não concluiu o reembolso.');return NextResponse.json({message:'Reembolso solicitado. A confirmação será atualizada pelo provedor.'});}catch(e){return errorResponse(e);}}
