'use client';
import {useState} from 'react';
import type {TicketType} from '@/lib/domain';
import {formatMoney} from '@/lib/domain';
export function Checkout({types,enabled,eventId,demo,external}:{types:TicketType[];enabled:boolean;eventId:string;demo:boolean;external:boolean}){const[id,setId]=useState(types[0]?.id||'');const[quantity,setQuantity]=useState(1);const[busy,setBusy]=useState(false);const[message,setMessage]=useState('');const[key,setKey]=useState('');const selected=types.find(t=>t.id===id);
 async function buy(){setBusy(true);setMessage('');const attempt=key||crypto.randomUUID();setKey(attempt);try{const response=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket_type:id,quantity,idempotency:attempt,referral:new URLSearchParams(location.search).get('ref')})});const data=await response.json();if(!response.ok)throw new Error(data.error);location.assign(data.url);}catch(e){setMessage(e instanceof Error?e.message:'Não foi possível abrir o pagamento.');}finally{setBusy(false);}}
 if(demo)return <p className="demo-note">Evento demonstrativo. Não há ingressos à venda nesta prévia.</p>;
 if(external)return <a href={'/api/outbound/'+eventId} className="button ticket-button">Ver bilheteria oficial ↗</a>;
 if(!types.length)return <p className="muted">Ingressos ainda não anunciados.</p>;
 return <div className="form-panel"><label>Lote<select value={id} onChange={e=>{setId(e.target.value);setKey('');setQuantity(1);}}>{types.map(t=><option key={t.id} value={t.id}>{t.name} · {formatMoney(t.price_cents)}</option>)}</select></label><label>Quantidade<input type="number" min={1} max={selected?.max_per_user||1} value={quantity} onChange={e=>{setQuantity(Number(e.target.value));setKey('');}}/></label><p>Total <strong>{formatMoney((selected?.price_cents||0)*quantity)}</strong></p><button className="button ticket-button" disabled={busy||!enabled} onClick={buy}>{busy?'Reservando…':'Continuar para pagamento'}</button>{!enabled&&<p className="muted">A bilheteria está em preparação.</p>}{message&&<p role="alert">{message}</p>}</div>;
}
