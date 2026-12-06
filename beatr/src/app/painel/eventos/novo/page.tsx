import {requireUser} from '@/server/auth';
import {EventForm} from '@/components/Forms';
import {getCatalog} from '@/server/catalog';
export default async function NewEvent(){await requireUser('/painel/eventos/novo');return <><h1>Qual vai ser o próximo encontro?</h1><p>Comece com um rascunho. Revise os detalhes antes de publicar.</p><EventForm catalog={await getCatalog()}/></>;}
