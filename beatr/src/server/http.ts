import 'server-only';
import {NextResponse} from 'next/server';
import {ZodError} from 'zod';
import {ApiError} from '@/server/auth';
import {appUrl} from '@/lib/env';
export function sameOrigin(request:Request){
 const origin=request.headers.get('origin');
 if(!origin||origin!==appUrl())throw new ApiError(403,'Origem da solicitação não autorizada.');
}
export async function readJson(request:Request,max=32768):Promise<unknown>{
 if(!request.headers.get('content-type')?.includes('application/json'))throw new ApiError(415,'Envie JSON.');
 const length=Number(request.headers.get('content-length')||0);if(length>max)throw new ApiError(413,'Solicitação muito grande.');
 const reader=request.body?.getReader();if(!reader)throw new ApiError(400,'Solicitação vazia.');
 const chunks:Uint8Array[]=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw new ApiError(413,'Solicitação muito grande.');}chunks.push(value);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new ApiError(400,'JSON inválido.');}
}
const dbMessages:Record<string,string>={
 'Not authorized':'Você não tem permissão para esta ação.', 'Two-factor verification required':'Confirme a autenticação em duas etapas nas configurações.',
 'Not enough tickets available':'Não há ingressos suficientes neste lote.', 'Purchase limit exceeded':'O limite de ingressos por pessoa foi atingido.',
 'Too many requests':'Aguarde um minuto antes de tentar novamente.', 'Ticket type unavailable':'Este lote não está disponível.',
 'Event is not available for sale':'Este evento não está disponível para venda.', 'Venue already has an owner; open a dispute':'Este local já possui responsável. A solicitação precisa de análise.',
 'Event has not started':'Você só pode marcar presença após o início do evento.'
};
export function databaseError(error:{message:string;code?:string}){if(error.code==='23505')return new ApiError(409,'Este registro já existe. Confira os dados e tente novamente.');return new ApiError(error.code==='42501'?403:400,dbMessages[error.message]||'Não foi possível concluir. Confira os dados e suas permissões.');}
export function errorResponse(error:unknown){
 if(error instanceof ApiError)return NextResponse.json({error:error.message},{status:error.status});
 if(error instanceof ZodError)return NextResponse.json({error:'Confira os campos informados.',fields:error.flatten().fieldErrors},{status:400});
 console.error(JSON.stringify({event:'request_failed',type:error instanceof Error?error.name:'Unknown'}));
 return NextResponse.json({error:'Não foi possível concluir agora. Tente novamente.'},{status:500});
}
