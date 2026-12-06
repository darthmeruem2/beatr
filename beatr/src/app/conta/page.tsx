import Link from 'next/link';
import {requireUser,currentProfile} from '@/server/auth';
import {ProfileForm} from '@/components/Forms';
import {Logout} from '@/components/AuthForm';
import {AccountPrivacy,MfaSettings} from '@/components/Settings';
export default async function Account(){const user=await requireUser('/conta');const p=await currentProfile();return <div className="container product-page"><h1>{p?.onboarding_complete?'Sua conta. Seu jeito.':'Vamos nos conhecer.'}</h1><p>Escolha como você aparece e quem acompanha seus próximos encontros.</p><nav className="subnav"><Link href="/agenda">Minha agenda</Link><Link href="/ingressos">Meus ingressos</Link><Link href="/painel">Gestão</Link>{p&&<Link href={'/pessoas/'+p.username}>Meu perfil público</Link>}</nav><ProfileForm profile={p}/><MfaSettings/><AccountPrivacy/><p className="account-info">{user.email}<br/>ID da conta: {user.id}</p><Logout/></div>;}
