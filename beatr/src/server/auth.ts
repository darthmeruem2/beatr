import 'server-only';
import {cache} from 'react';
import {redirect} from 'next/navigation';
import {serverClient} from '@/lib/supabase/server';
import {hasBackend} from '@/lib/env';
import {profileSchema} from '@/lib/domain';
export const currentUser=cache(async()=>{
 if(!hasBackend())return null;
 const client=await serverClient();const {data,error}=await client.auth.getUser();
 if(error||!data.user)return null;
 return data.user;
});
export const currentProfile=cache(async()=>{
 const user=await currentUser();if(!user)return null;
 const client=await serverClient();const {data,error}=await client.from('profiles').select('*').eq('id',user.id).maybeSingle();
 if(error)throw new Error('Não foi possível carregar seu perfil.');
 return data?profileSchema.parse(data):null;
});
export async function requireUser(next='/agenda'){
 const user=await currentUser();if(!user)redirect('/entrar?next='+encodeURIComponent(next));return user;
}
export class ApiError extends Error{constructor(public status:number,message:string){super(message);}}
export async function apiUser(){
 if(!hasBackend())throw new ApiError(503,'A conexão com o Supabase ainda não foi configurada.');
 const client=await serverClient();const {data,error}=await client.auth.getUser();
 if(error||!data.user)throw new ApiError(401,'Entre na sua conta para continuar.');
 if(!data.user.email_confirmed_at)throw new ApiError(403,'Confirme seu e-mail para continuar.');
 return {client,user:data.user};
}
