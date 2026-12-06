import {requireUser} from '@/server/auth';
import {notFound} from 'next/navigation';
import {serverClient} from '@/lib/supabase/server';
import {uuid,eventSchema} from '@/lib/domain';
import {Scanner} from '@/components/Tickets';
export default async function Checkin({params}:{params:Promise<{id:string}>}){await requireUser('/painel');const{id}=await params;if(!uuid.safeParse(id).success)notFound();const c=await serverClient();const{data,error}=await c.rpc('get_workspace');if(error)throw new Error('Workspace unavailable');const e=eventSchema.array().parse(data.checkin_events).find(e=>e.id===id);if(!e)notFound();return <><h1>Check-in · {e.name}</h1><p>Leia o código de cada participante. A confirmação depende de conexão com a internet.</p><Scanner event={id}/></>;}
