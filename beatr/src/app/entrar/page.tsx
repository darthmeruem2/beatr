import {AuthForm} from '@/components/AuthForm';
import {hasBackend} from '@/lib/env';
import {safeNext} from '@/lib/domain';
export default async function Login({searchParams}:{searchParams:Promise<{next?:string;error?:string;changed?:string}>}){const q=await searchParams;return <div className="container product-page auth-page"><h1>Seus próximos planos estão aqui.</h1><p>Entre para encontrar sua agenda e os perfis que você acompanha.</p>{q.error&&<p className="form-status">Não foi possível validar esse link. Tente entrar ou solicite outro.</p>}{q.changed&&<p className="form-status">Senha atualizada. Entre com sua nova senha.</p>}<AuthForm mode="login" next={safeNext(q.next||null)} enabled={hasBackend()}/></div>;}
