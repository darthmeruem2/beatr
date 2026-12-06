import {NextResponse} from 'next/server';
import {serverClient} from '@/lib/supabase/server';
import {appUrl,hasBackend} from '@/lib/env';
import {safeNext} from '@/lib/domain';
export async function GET(request:Request){const url=new URL(request.url);if(!hasBackend())return NextResponse.redirect(new URL('/entrar?error=config',appUrl()));const c=await serverClient();const code=url.searchParams.get('code');const hash=url.searchParams.get('token_hash');const type=url.searchParams.get('type');let ok=false;if(code){const{error}=await c.auth.exchangeCodeForSession(code);ok=!error;}else if(hash&&['signup','recovery','email','email_change'].includes(type||'')){const{error}=await c.auth.verifyOtp({token_hash:hash,type:type as 'signup'|'recovery'|'email'|'email_change'});ok=!error;}if(ok){await c.rpc('initialize_profile');return NextResponse.redirect(new URL(safeNext(url.searchParams.get('next'),'/conta'),appUrl()));}return NextResponse.redirect(new URL('/entrar?error=link',appUrl()));}
