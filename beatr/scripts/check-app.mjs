import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.TEST_URL||'http://localhost:3000';
await mkdir('test-results/app',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1050}});
page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(120000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
async function capture(name){await page.evaluate(()=>document.fonts.ready);await page.locator('img').evaluateAll(async imgs=>{for(const i of imgs)i.loading='eager';await Promise.all(imgs.map(i=>i.decode().catch(()=>{})));});const broken=await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>!i.naturalWidth).map(i=>i.src));assert.deepEqual(broken,[],name+': imagens devem carregar');await page.screenshot({path:`test-results/app/${name}.png`,fullPage:true});}
const results=[];
try{
 for(const[url,heading,name]of [['/','A vida acontece','home'],['/artistas/kendrick','Kendrick Lamar','artist'],['/locais/tokyo','Tokyo','venue'],['/evento/ultra','Ultra Music Festival','event'],['/divulgar','Tem gente procurando','promote'],['/entrar','Seus próximos planos','login']]){const r=await page.goto(base+url);assert.equal(r.status(),200,url);await page.getByRole('heading',{name:new RegExp(heading),level:1}).waitFor();await capture(name);results.push({route:url,status:'passed'});}
 await page.goto(base+'/locais/tokyo');assert.equal(await page.locator('.venue-profile .event-rating').count(),0);assert.match(await page.locator('.venue-location').innerText(),/São Paulo/);assert.equal(await page.locator('.social-links button').count(),5);const photo=await page.locator('.venue-gallery img').getAttribute('src');await page.getByRole('button',{name:'Próxima foto do local'}).click();assert.notEqual(await page.locator('.venue-gallery img').getAttribute('src'),photo);
 await page.goto(base+'/artistas/kendrick');assert.equal(await page.locator('.social-links button').count(),6);
 await page.goto(base+'/buscar?q=Ultra');await page.getByRole('heading',{name:'Encontre o seu próximo plano.'}).waitFor();assert.equal(await page.locator('.event-card').count(),1);
 for(const route of ['/agenda','/conta','/painel','/painel/eventos/novo','/ingressos','/admin']){await page.goto(base+route);assert.match(new URL(page.url()).pathname,/^\/entrar$/);results.push({route,anonymous:'redirected'});}
 const wrongOrigin=await page.request.post(base+'/api/actions',{headers:{origin:'https://example.invalid'},data:{action:'delete_account'}});assert.equal(wrongOrigin.status(),403);
 const noAuth=await page.request.post(base+'/api/actions',{headers:{origin:base},data:{action:'delete_account'}});assert.equal(noAuth.status(),503);
 const webhook=await page.request.post(base+'/api/webhooks/stripe',{data:{type:'checkout.session.completed'}});assert.equal(webhook.status(),400);
 for(const width of [375,768,1024]){await page.setViewportSize({width,height:900});for(const route of ['/','/artistas/kendrick','/locais/tokyo','/evento/ultra','/divulgar','/entrar']){await page.goto(base+route);const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(overflow,false,`${route}: overflow em ${width}px`);}if(width===375){await page.goto(base+'/');await capture('home-mobile');await page.getByRole('button',{name:'Abrir menu'}).click();await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('link',{name:'Locais',exact:true}).click();assert.equal(new URL(page.url()).pathname,'/locais');}}
 assert.deepEqual(errors,[],'Nenhum erro de execução no navegador');await writeFile('test-results/app/results.json',JSON.stringify({results,viewports:[375,768,1024,1440],errors},null,2));console.log('PASS: páginas, imagens, filtros, galeria, proteção de rotas, webhook e responsividade.');
}finally{await browser.close();}
