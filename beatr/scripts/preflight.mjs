const failures=[];
for(const key of ['NEXT_PUBLIC_APP_URL','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY','TICKET_SIGNING_SECRET'])if(!process.env[key])failures.push('Ausente: '+key);
for(const key of ['NEXT_PUBLIC_APP_URL','NEXT_PUBLIC_SUPABASE_URL']){try{const u=new URL(process.env[key]);if(u.protocol!=='https:')failures.push(key+' deve usar HTTPS para publicação.');}catch{failures.push(key+' inválido.');}}
if((process.env.TICKET_SIGNING_SECRET||'').length<32)failures.push('TICKET_SIGNING_SECRET precisa de pelo menos 32 caracteres.');
if(process.env.NEXT_PUBLIC_DEMO_MODE!=='false')failures.push('Desative NEXT_PUBLIC_DEMO_MODE para usar o catálogo real.');
if(process.env.CHECKOUT_ENABLED==='true'){if(!process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_'))failures.push('Somente credenciais Stripe de teste são aceitas nesta etapa.');if(!process.env.STRIPE_WEBHOOK_SECRET)failures.push('Ausente: STRIPE_WEBHOOK_SECRET');}
console.log(JSON.stringify({configured:failures.length===0,failures},null,2));if(failures.length)process.exitCode=1;
