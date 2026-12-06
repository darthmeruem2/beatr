import {NextResponse} from 'next/server';
import {z} from 'zod';
import {serverClient} from '@/lib/supabase/server';
import {hasBackend} from '@/lib/env';
import {errorResponse,databaseError} from '@/server/http';
import {ApiError} from '@/server/auth';
export async function GET(request:Request){try{if(!hasBackend())throw new ApiError(503,'A busca por proximidade estará disponível com o catálogo conectado.');const q=z.object({lat:z.coerce.number().min(-90).max(90),lng:z.coerce.number().min(-180).max(180),radius:z.coerce.number().int().min(100).max(100000).default(10000)}).parse(Object.fromEntries(new URL(request.url).searchParams));const c=await serverClient();const{data,error}=await c.rpc('nearby_venues',{p_lat:q.lat,p_lng:q.lng,p_radius:q.radius,p_limit:50});if(error)throw databaseError(error);return NextResponse.json({venues:data},{headers:{'Cache-Control':'private, no-store'}});}catch(e){return errorResponse(e);}}
