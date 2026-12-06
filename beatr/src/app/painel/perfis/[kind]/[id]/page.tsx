import {requireUser} from '@/server/auth';
import {notFound} from 'next/navigation';
import {serverClient} from '@/lib/supabase/server';
import {EntityForm} from '@/components/Forms';
import {venueSchema,artistSchema,uuid} from '@/lib/domain';
export default async function Entity({params}:{params:Promise<{kind:string;id:string}>}){await requireUser('/painel');const{kind,id}=await params;if(kind!=='venue'&&kind!=='artist')notFound();if(id==='novo')return <><h1>{kind==='venue'?'Um novo lugar para encontrar.':'Um novo som para descobrir.'}</h1><p>O cadastro cria uma página pública. A gestão do perfil depende da confirmação do vínculo.</p><EntityForm kind={kind}/></>;if(!uuid.safeParse(id).success)notFound();const c=await serverClient();const{data,error}=await c.rpc('get_workspace');if(error)throw new Error('Workspace unavailable');const schema=kind==='venue'?venueSchema:artistSchema;const entity=schema.array().parse(data[kind==='venue'?'venues':'artists']).find(e=>e.id===id);if(!entity)notFound();return <><h1>{entity.name}</h1><EntityForm kind={kind} entity={entity}/></>;}
