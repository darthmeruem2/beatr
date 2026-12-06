import {AuthForm} from '@/components/AuthForm';
import {hasBackend} from '@/lib/env';
export default function Signup(){return <div className="container product-page auth-page"><h1>Comece pelo próximo encontro.</h1><p>Uma conta para descobrir, acompanhar e fazer acontecer.</p><AuthForm mode="signup" enabled={hasBackend()}/></div>;}
