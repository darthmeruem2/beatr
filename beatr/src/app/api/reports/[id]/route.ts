import {z} from 'zod';
import {apiUser} from '@/server/auth';
import {uuid} from '@/lib/domain';
import {errorResponse,databaseError} from '@/server/http';
const cell=(v:unknown)=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'").replaceAll('"','""')+'"';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){try{const id=uuid.parse((await params).id);const{client}=await apiUser();const{data,error}=await client.rpc('get_event_report',{p_event:id});if(error)throw databaseError(error);const report=z.object({attendees:z.array(z.object({id:uuid,holder_name:z.string(),status:z.string(),used_at:z.string().nullable()}))}).parse(data);const lines=[['Ingresso','Participante','Status','Check-in'],...report.attendees.map(t=>[t.id,t.holder_name,t.status,t.used_at||''])];return new Response('\uFEFF'+lines.map(row=>row.map(cell).join(',')).join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="participantes.csv"','Cache-Control':'private, no-store'}});}catch(e){return errorResponse(e);}}
