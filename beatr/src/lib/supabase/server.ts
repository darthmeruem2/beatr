import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {createClient} from '@supabase/supabase-js';
import {cookies} from 'next/headers';
import {hasBackend,requiredSecret} from '@/lib/env';
export async function serverClient(){
 if(!hasBackend())throw new Error('Supabase connection is not configured');
 const jar=await cookies();
 return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{
  cookies:{getAll:()=>jar.getAll(),setAll(values){try{for(const {name,value,options} of values)jar.set(name,value,{...options,sameSite:'lax',secure:process.env.NODE_ENV==='production'});}catch{/* Server Component writes are handled by proxy or route handlers. */}}}
 });
}
export function adminClient(){
 if(!hasBackend())throw new Error('Supabase connection is not configured');
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,requiredSecret('SUPABASE_SECRET_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
}
