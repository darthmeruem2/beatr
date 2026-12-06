import 'server-only';
import {ApiError} from './auth';
export async function readRaw(request:Request,max:number){const reader=request.body?.getReader();if(!reader)throw new ApiError(400,'Arquivo vazio.');let size=0;const buffers:Uint8Array[]=[];while(true){const{done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new ApiError(413,'O arquivo excede o limite.');}buffers.push(value);}return Buffer.concat(buffers);}
