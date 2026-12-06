import {NextResponse} from 'next/server';
import {actionSchema,toRpc} from '@/lib/actions';
import {apiUser} from '@/server/auth';
import {sameOrigin,readJson,errorResponse,databaseError} from '@/server/http';
export async function POST(request:Request){try{
 sameOrigin(request);const action=actionSchema.parse(await readJson(request));const {client}=await apiUser();
 const rpc=toRpc(action);const {data,error}=await client.rpc(rpc.name,rpc.args);
 if(error)throw databaseError(error);return NextResponse.json({ok:true,data},{headers:{'Cache-Control':'no-store'}});
}catch(error){return errorResponse(error);}}
