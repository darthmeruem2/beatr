import {NextResponse} from 'next/server';
import {apiUser,ApiError} from '@/server/auth';
import {adminClient} from '@/lib/supabase/server';
import {errorResponse,databaseError} from '@/server/http';
import {uuid,claimSchema} from '@/lib/domain';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){try{const id=uuid.parse((await params).id);const index=Number(new URL(request.url).searchParams.get('index'));if(!Number.isInteger(index)||index<0||index>4)throw new ApiError(400,'Documento inválido.');const{client}=await apiUser();const{data,error}=await client.from('claim_requests').select('*').eq('id',id).single();if(error)throw databaseError(error);const claim=claimSchema.parse(data);const path=claim.document_paths[index];if(!path||!path.startsWith(claim.user_id+'/'))throw new ApiError(404,'Documento não encontrado.');const result=await adminClient().storage.from('claim-documents').createSignedUrl(path,60,{download:true});if(result.error)throw new ApiError(503,'Documento indisponível.');return NextResponse.redirect(result.data.signedUrl,{headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});}catch(e){return errorResponse(e);}}
