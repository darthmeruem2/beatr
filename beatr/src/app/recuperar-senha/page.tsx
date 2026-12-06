import {AuthForm} from '@/components/AuthForm';
import {hasBackend} from '@/lib/env';
export default function Reset(){return <div className="container product-page auth-page"><h1>Vamos recuperar seu acesso.</h1><AuthForm mode="reset" enabled={hasBackend()}/></div>;}
