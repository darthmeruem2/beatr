import {NextResponse} from 'next/server';
import {z} from 'zod';
import {serverClient} from '@/lib/supabase/server';
import {sameOrigin,readJson,errorResponse} from '@/server/http';
import {ApiError} from '@/server/auth';
import {hasBackend,appUrl} from '@/lib/env';
import {safeNext} from '@/lib/domain';
const schema=z.discriminatedUnion('action',[
 z.object({action:z.literal('signup'),email:z.string().email().max(254),password:z.string().min(12).max(128)}),
 z.object({action:z.literal('login'),email:z.string().email().max(254),password:z.string().min(1).max(128),next:z.string().optional()}),
 z.object({action:z.literal('reset'),email:z.string().email().max(254)}),
 z.object({action:z.literal('password'),password:z.string().min(12).max(128)}),
 z.object({action:z.literal('logout')})
]);
export async function POST(request:Request){try{sameOrigin(request);if(!hasBackend())throw new ApiError(503,'As contas estarão disponíveis após a configuração do Supabase.');const a=schema.parse(await readJson(request));const c=await serverClient();
 if(a.action==='signup'){const{error}=await c.auth.signUp({email:a.email,password:a.password,options:{emailRedirectTo:appUrl()+'/auth/callback?next=/conta'}});if(error)throw new ApiError(400,'Não foi possível criar a conta. Confira os dados ou tente entrar.');return NextResponse.json({message:'Confira seu e-mail para confirmar o cadastro. Se já tiver uma conta, use Entrar.'});}
 if(a.action==='login'){const{error}=await c.auth.signInWithPassword({email:a.email,password:a.password});if(error)throw new ApiError(401,'E-mail ou senha inválidos, ou e-mail ainda não confirmado.');const init=await c.rpc('initialize_profile');if(init.error)throw new ApiError(503,'Sua conta foi autenticada, mas o perfil ainda não pôde ser carregado.');return NextResponse.json({redirect:safeNext(a.next||null)});}
 if(a.action==='reset'){await c.auth.resetPasswordForEmail(a.email,{redirectTo:appUrl()+'/auth/callback?next=/redefinir-senha'});return NextResponse.json({message:'Se houver uma conta para esse e-mail, você receberá as instruções de recuperação.'});}
 if(a.action==='password'){const{data}=await c.auth.getUser();if(!data.user)throw new ApiError(401,'Abra o link de recuperação enviado ao seu e-mail.');const{error}=await c.auth.updateUser({password:a.password});if(error)throw new ApiError(400,'Não foi possível atualizar a senha. Solicite um novo link.');await c.auth.signOut({scope:'global'});return NextResponse.json({redirect:'/entrar?changed=1'});}
 await c.auth.signOut();return NextResponse.json({redirect:'/'});
 }catch(e){return errorResponse(e);}}
