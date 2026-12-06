import {beforeAll,afterAll,describe,it,expect} from 'vitest';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
const db=new PGlite();
const owner='10000000-0000-4000-8000-000000000001',buyer='10000000-0000-4000-8000-000000000002',other='10000000-0000-4000-8000-000000000003';
const event='20000000-0000-4000-8000-000000000001',type='30000000-0000-4000-8000-000000000001';
async function asUser<T>(user:string,sql:string,params:unknown[]=[]){return db.transaction(async tx=>{await tx.exec('set local role authenticated');await tx.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",[user,JSON.stringify({sub:user,aal:'aal1'})]);return tx.query<T>(sql,params);});}
beforeAll(async()=>{await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;grant usage on schema auth to anon,authenticated,service_role;grant execute on all functions in schema auth to anon,authenticated,service_role;`);for(const file of ['202609200001_core.sql','202609200002_management.sql','202609200003_ticketing.sql','202609210005_places_import.sql'])await db.exec(await readFile('supabase/migrations/'+file,'utf8'));await db.query('insert into auth.users values($1,$2),($3,$4),($5,$6)',[owner,'owner@example.test',buyer,'buyer@example.test',other,'other@example.test']);for(const u of [owner,buyer,other])await asUser(u,'select public.initialize_profile()');await db.query(`insert into public.events(id,slug,name,organizer_id,starts_at,city,status,ticket_source,description,image) values($1,'test-event','Evento de teste',$2,now()+interval '2 hours','São Paulo','published','internal','Descrição completa para o evento de teste.','https://example.test/image.jpg')`,[event,owner]);await db.query(`insert into public.ticket_types(id,event_id,name,price_cents,quantity,starts_at,ends_at,max_per_user) values($1,$2,'Geral',10000,3,now()-interval '1 day',now()+interval '1 hour',3)`,[type,event]);},60000);
afterAll(async()=>{await db.close();});
describe('PostgreSQL authorization and ticket lifecycle',()=>{
 it('stages duplicate places and preserves verified owner data on reimport',async()=>{
 const record={external_id:'overture-test-1',name:'Casa da Música',latitude:-23.55,longitude:-46.64,city:'São Paulo',venue_type:'MUSIC_VENUE',address_line:'Rua de teste, 10',confidence:0.95,sources:[{dataset:'fixture'}]};
 await expect(asUser(owner,'select public.import_overture_place($1::jsonb)',[JSON.stringify(record)])).rejects.toThrow(/permission denied/);
 const imported=await db.query<{result:{status:string;venue_id:string}}>('select public.import_overture_place($1::jsonb) as result',[JSON.stringify(record)]);const id=imported.rows[0].result.venue_id;expect(imported.rows[0].result.status).toBe('imported');
 const duplicate=await db.query<{result:{status:string}}>('select public.import_overture_place($1::jsonb) as result',[JSON.stringify({...record,external_id:'overture-test-2'})]);expect(duplicate.rows[0].result.status).toBe('duplicate_review');
 await db.query("update public.venues set claim_status='claimed',name='Nome confirmado pelo responsável' where id=$1",[id]);
 const repeated=await db.query<{result:{status:string}}>('select public.import_overture_place($1::jsonb) as result',[JSON.stringify({...record,name:'Nome externo diferente'})]);expect(repeated.rows[0].result.status).toBe('owner_preserved');
 expect((await db.query<{name:string}>('select name from public.venues where id=$1',[id])).rows[0].name).toBe('Nome confirmado pelo responsável');
 });
 it('creates and updates an organizer draft through the same API used by the form',async()=>{
 const payload={name:'Novo encontro',description:'Descrição completa do evento organizado para este teste.',city:'São Paulo',starts_at:new Date(Date.now()+86400000).toISOString(),ends_at:null,venue_id:null,ticket_source:'none',genres:['Jazz'],category:'Show',image:'https://example.test/event.webp'};
 const created=await asUser<{id:string}>(owner,'select public.save_event(null,$1::jsonb,array[]::uuid[]) as id',[JSON.stringify(payload)]);const id=created.rows[0].id;
 await asUser(owner,'select public.save_event($1,$2::jsonb,array[]::uuid[])',[id,JSON.stringify({...payload,name:'Encontro atualizado'})]);
 expect((await asUser<{name:string}>(owner,'select name from public.events where id=$1',[id])).rows[0].name).toBe('Encontro atualizado');
 expect((await asUser(other,'select id from public.events where id=$1',[id])).rows).toHaveLength(0);
 await asUser(owner,'select public.publish_event($1,true)',[id]);expect((await asUser(other,'select id from public.events where id=$1',[id])).rows).toHaveLength(1);
 });
 it('does not grant ownership to the creator of a place or to its claimant',async()=>{
 const created=await asUser<{id:string}>(owner,'select public.save_entity($1,null,$2::jsonb) as id',['venue',JSON.stringify({name:'Bar de teste',city:'São Paulo',description:'Música ao vivo',venue_type:'BAR'})]);const id=created.rows[0].id;
 expect((await asUser(owner,'select * from public.venue_members where venue_id=$1',[id])).rows).toHaveLength(0);
 await expect(asUser(owner,'select public.save_entity($1,$2,$3::jsonb)',['venue',id,JSON.stringify({name:'Não autorizado',description:''})])).rejects.toThrow(/Not authorized/);
 const claim=await asUser<{id:string}>(owner,'select public.submit_claim($1,$2,$3,$4,array[]::text[]) as id',['venue',id,'owner@example.test','Sou responsável pelo estabelecimento e apresento meu vínculo.']);
 await expect(asUser(owner,'select public.review_claim($1,true,$2)',[claim.rows[0].id,'Aprovar minha própria solicitação.'])).rejects.toThrow(/Not authorized/);
 await expect(asUser(other,'select public.submit_claim($1,$2,$3,$4,$5::text[])',['venue',id,'other@example.test','Sou responsável e apresento comprovantes para análise.',[owner+'/document.pdf']])).rejects.toThrow(/ownership/);
 });
 it('blocks direct client writes and payment approval',async()=>{await expect(asUser(buyer,'update public.events set name=$1 where id=$2',['Hijacked',event])).rejects.toThrow(/permission denied/);await expect(asUser(buyer,'select public.apply_payment_event($1,$2,$3,$4,$5,$6,$7)',['evt_fake',event,'paid',100,'brl','fake','fake'])).rejects.toThrow(/permission denied/);});
 it('blocks editing another organizer’s event',async()=>{await expect(asUser(other,'select public.publish_event($1,false)',[event])).rejects.toThrow(/Not authorized/);});
 it('reserves once, prevents overselling, verifies payment, issues once, and checks in once',async()=>{
 const key='40000000-0000-4000-8000-000000000001';const r=await asUser<{id:string}>(buyer,'select (public.reserve_order($1,2,$2,null)).id',[type,key]);const order=r.rows[0].id;
 const repeated=await asUser<{id:string}>(buyer,'select (public.reserve_order($1,2,$2,null)).id',[type,key]);expect(repeated.rows[0].id).toBe(order);
 await expect(asUser(other,'select public.reserve_order($1,2,$2,null)',[type,'40000000-0000-4000-8000-000000000002'])).rejects.toThrow(/Not enough tickets/);
 await db.query('select public.attach_payment_session($1,$2)',[order,'cs_test_1']);
 await expect(db.query('select public.apply_payment_event($1,$2,$3,$4,$5,$6,$7)',['evt_bad',order,'paid',1,'brl','cs_test_1','pi_1'])).rejects.toThrow(/amount or currency mismatch/);
 for(let n=0;n<2;n++)await db.query('select public.apply_payment_event($1,$2,$3,$4,$5,$6,$7)',['evt_paid_1',order,'paid',20000,'brl','cs_test_1','pi_1']);
 const tickets=await asUser<{id:string;qr_nonce:string}>(buyer,'select id,qr_nonce from public.tickets where order_id=$1',[order]);expect(tickets.rows).toHaveLength(2);
 expect((await asUser(other,'select * from public.tickets')).rows).toHaveLength(0);
 expect((await asUser(owner,'select * from public.tickets')).rows).toHaveLength(0);
 const t=tickets.rows[0];await expect(asUser(other,'select public.check_in_ticket($1,$2,$3)',[event,t.id,t.qr_nonce])).rejects.toThrow(/Not authorized/);
 const first=await asUser<{result:{status:string}}>(owner,'select public.check_in_ticket($1,$2,$3) as result',[event,t.id,t.qr_nonce]);expect(first.rows[0].result.status).toBe('accepted');
 const second=await asUser<{result:{status:string}}>(owner,'select public.check_in_ticket($1,$2,$3) as result',[event,t.id,t.qr_nonce]);expect(second.rows[0].result.status).toBe('used');
 await db.query('select public.apply_payment_event($1,$2,$3,$4,$5,$6,$7)',['evt_refunded_1',order,'refunded',20000,'brl','cs_test_1','pi_1']);
 const after=await asUser<{status:string;qr_nonce:string}>(buyer,'select status,qr_nonce from public.tickets where id=$1',[t.id]);expect(after.rows[0].status).toBe('refunded');expect(after.rows[0].qr_nonce).not.toBe(t.qr_nonce);
 expect((await db.query<{sold:number}>('select sold from public.ticket_types where id=$1',[type])).rows[0].sold).toBe(0);
 });
 it('keeps follower-only and private activity out of anonymous feeds',async()=>{await asUser(buyer,'select public.set_event_response($1,$2)',[event,'going']);const anon=await db.transaction(async tx=>{await tx.exec('set local role anon');return tx.query('select * from public.activities');});expect(anon.rows).toHaveLength(0);expect((await asUser(other,'select * from public.activities')).rows).toHaveLength(0);await asUser(other,'select public.set_follow($1,$2,true)',['person',buyer]);expect((await asUser(other,'select * from public.activities')).rows).toHaveLength(1);await asUser(buyer,'select public.update_profile($1,$2,$3,$4,$5,$6,$7)',['Buyer','buyer','São Paulo','','private',[],null]);expect((await asUser(other,'select * from public.activities')).rows).toHaveLength(0);});
});
