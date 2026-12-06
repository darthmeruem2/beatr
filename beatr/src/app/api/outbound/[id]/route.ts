import {NextResponse} from 'next/server';
import {serverClient} from '@/lib/supabase/server';
import {appUrl,hasBackend} from '@/lib/env';
import {uuid,safeUrl} from '@/lib/domain';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){const{id}=await params;if(!uuid.safeParse(id).success||!hasBackend())return NextResponse.redirect(new URL('/eventos',appUrl()));const c=await serverClient();const{data}=await c.from('events').select('external_ticket_url,ticket_source,status').eq('id',id).eq('is_demo',false).maybeSingle();if(!data||data.status!=='published'||data.ticket_source!=='external'||!safeUrl.safeParse(data.external_ticket_url).success)return NextResponse.redirect(new URL('/eventos',appUrl()));return NextResponse.redirect(data.external_ticket_url,{headers:{'Referrer-Policy':'no-referrer','Cache-Control':'no-store'}});}
