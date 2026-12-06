import {NextResponse} from 'next/server';
import {z} from 'zod';
import {apiUser,ApiError} from '@/server/auth';
import {sameOrigin,readJson,errorResponse,databaseError} from '@/server/http';
import {verifyTicket} from '@/lib/ticket-code';
import {requiredSecret} from '@/lib/env';
import {uuid} from '@/lib/domain';
export async function POST(request:Request){try{sameOrigin(request);const a=z.object({event:uuid,token:z.string().min(20).max(240)}).parse(await readJson(request));const{client}=await apiUser();let code;try{code=verifyTicket(a.token,requiredSecret('TICKET_SIGNING_SECRET'));}catch{throw new ApiError(400,'Código inválido.');}if(code.event!==a.event)throw new ApiError(400,'Este ingresso é de outro evento.');const{data,error}=await client.rpc('check_in_ticket',{p_event:a.event,p_ticket:code.ticket,p_nonce:code.nonce});if(error)throw databaseError(error);return NextResponse.json(data,{headers:{'Cache-Control':'no-store'}});}catch(e){return errorResponse(e);}}
