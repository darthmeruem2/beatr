import Link from 'next/link';
import {requireUser} from '@/server/auth';
export default async function WorkspaceLayout({children}:{children:React.ReactNode}){await requireUser('/painel');return <div className="container product-page"><nav className="subnav"><Link href="/painel">Visão geral</Link><Link href="/painel/eventos/novo">Criar evento</Link><Link href="/painel/perfis/venue/novo">Cadastrar local</Link><Link href="/painel/perfis/artist/novo">Cadastrar artista</Link><Link href="/promoter">Promoter</Link><Link href="/conta">Minha conta</Link></nav>{children}</div>;}
