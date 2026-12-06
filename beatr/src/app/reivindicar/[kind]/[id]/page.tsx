import {notFound} from 'next/navigation';
import {ClaimForm} from '@/components/Forms';
import {requireUser} from '@/server/auth';
import {serverClient} from '@/lib/supabase/server';
import {uuid} from '@/lib/domain';
export default async function Claim({params}:{params:Promise<{kind:string;id:string}>}){const{kind,id}=await params;if((kind!=='venue'&&kind!=='artist')||!uuid.safeParse(id).success)notFound();await requireUser('/reivindicar/'+kind+'/'+id);const c=await serverClient();const{data}=await c.from(kind==='venue'?'venues':'artists').select('name,is_demo').eq('id',id).maybeSingle();if(!data||data.is_demo)notFound();return <div className="container product-page"><h1>Você faz parte de {data.name}?</h1><p>Confirme seu vínculo para administrar o perfil. A solicitação passa por análise antes de liberar qualquer permissão.</p><ClaimForm kind={kind} target={id}/></div>;}
