import {AuthForm} from '@/components/AuthForm';
import {hasBackend} from '@/lib/env';
import {requireUser} from '@/server/auth';
export default async function Password(){await requireUser('/redefinir-senha');return <div className="container product-page auth-page"><h1>Escolha sua nova senha.</h1><AuthForm mode="password" enabled={hasBackend()}/></div>;}
