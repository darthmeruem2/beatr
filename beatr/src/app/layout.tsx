import type {Metadata} from 'next';
import {Header,Footer} from '@/components/Shell';
import {currentUser} from '@/server/auth';
import {isDemo} from '@/lib/env';
import '../styles.css';
import './product.css';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:{default:'Beatr. | Seu próximo encontro começa aqui.',template:'%s | Beatr.'},description:'Descubra eventos, artistas e lugares. Salve seus planos e encontre um motivo para sair.'};
export default async function Layout({children}:{children:React.ReactNode}){const user=await currentUser();return <html lang="pt-BR"><body><a className="skip-link" href="#main">Pular para o conteúdo</a><Header signedIn={Boolean(user)}/><main id="main" tabIndex={-1}>{children}</main><Footer demo={isDemo()}/></body></html>;}
