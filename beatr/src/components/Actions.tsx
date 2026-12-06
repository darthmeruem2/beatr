'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import type {Action} from '@/lib/actions';
export async function sendAction(action:Action){const response=await fetch('/api/actions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)});const body=await response.json();if(!response.ok)throw new Error(body.error||'Não foi possível concluir.');return body.data as unknown;}
export function ActionButton({action,children,className='button outline compact',initial=false,toggle=false,onLabel='Confirmado',demo=false,label}:{action:Action;children:React.ReactNode;className?:string;initial?:boolean;toggle?:boolean;onLabel?:string;demo?:boolean;label?:string}){
 const router=useRouter();const[on,setOn]=useState(initial);const[busy,setBusy]=useState(false);const[message,setMessage]=useState('');
 async function run(){if(demo){setMessage('Este item faz parte da prévia visual.');return;}setBusy(true);setMessage('');try{const payload={...action};if(toggle&&payload.action==='follow')payload.follow=!on;if(toggle&&payload.action==='save')payload.saved=!on;if(toggle&&payload.action==='response')payload.status=on?'none':action.action==='response'?action.status:'going';await sendAction(payload);setOn(!on);router.refresh();}catch(e){setMessage(e instanceof Error?e.message:'Tente novamente.');}finally{setBusy(false);}}
 return <span className="inline-action"><button className={className} disabled={busy} aria-label={label} aria-pressed={toggle?on:undefined} onClick={run}>{busy?'Aguarde…':toggle&&on?onLabel:children}</button>{message&&<small role="status">{message}{/entre|entrar/i.test(message)&&<> <a href="/entrar">Entrar</a></>}</small>}</span>;
}
export function ShareButton(){const[message,setMessage]=useState('');return <span className="inline-action"><button className="button outline compact" onClick={async()=>{try{await navigator.clipboard.writeText(location.href);setMessage('Link copiado.');}catch{setMessage(location.href);}}}>Compartilhar</button>{message&&<small role="status">{message}</small>}</span>;}
