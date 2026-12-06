import postgres from 'postgres';
import {readdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const apply=process.argv.includes('--apply');
if(!process.env.DATABASE_URL)throw new Error('Configure DATABASE_URL no ambiente local.');
const sql=postgres(process.env.DATABASE_URL,{max:1,ssl:process.env.DATABASE_SSL==='disable'?false:{rejectUnauthorized:true},connect_timeout:15});
try{
 const files=(await readdir('supabase/migrations')).filter(f=>/^\d+_.+\.sql$/.test(f)).sort();
 const exists=await sql`select to_regclass('beatr_migrations.history') as name`;
 const history=exists[0].name?await sql`select filename,checksum from beatr_migrations.history`:[];
 const pending=[];
 for(const filename of files){const source=await readFile('supabase/migrations/'+filename,'utf8');const checksum=createHash('sha256').update(source).digest('hex');const previous=history.find(h=>h.filename===filename);if(previous&&previous.checksum!==checksum)throw new Error('Migração aplicada foi alterada: '+filename);if(!previous)pending.push({filename,source,checksum});}
 console.log(JSON.stringify({mode:apply?'apply':'plan',pending:pending.map(p=>p.filename)},null,2));
 if(apply){
  const existing=await sql`select to_regclass('public.profiles') as name`;
  if(existing[0].name&&!history.length)throw new Error('O banco já possui public.profiles e não tem histórico Beatr. Use um projeto novo ou revise a integração.');
  await sql.begin(async tx=>{
   await tx`select pg_advisory_xact_lock(726130042)`;
   await tx`create schema if not exists beatr_migrations`;
   await tx`revoke all on schema beatr_migrations from public,anon,authenticated`;
   await tx`create table if not exists beatr_migrations.history(filename text primary key,checksum text not null,applied_at timestamptz not null default now())`;
   for(const migration of pending){await tx.unsafe(migration.source);await tx`insert into beatr_migrations.history(filename,checksum) values(${migration.filename},${migration.checksum})`;}
  });console.log('Migrações aplicadas em uma transação.');
 }
}finally{await sql.end({timeout:5});}
