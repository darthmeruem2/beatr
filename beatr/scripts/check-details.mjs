import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const visit=async route=>{await page.goto('http://127.0.0.1:5173/#/'+route);await page.evaluate(()=>document.fonts.ready);await page.locator('img').evaluateAll(async images=>{images.forEach(i=>i.loading='eager');await Promise.all(images.map(i=>i.decode().catch(()=>{})));});};
  await visit('');
  assert(await page.evaluate(()=>document.fonts.check('700 20px "Circular Std"')));
  await page.locator('.hero-photo img').screenshot({path:'test-results/hero-photo.png'});
  await visit('artistas/kendrick');
  assert.equal(await page.locator('.social-links button').count(),6);
  await page.screenshot({path:'test-results/artist-desktop.png',fullPage:true});
  await visit('locais/tokyo');
  assert.equal(await page.locator('.social-links button').count(),5);
  assert.equal(await page.locator('.event-rating').count(),0);
  await page.screenshot({path:'test-results/venue-desktop.png',fullPage:true});
  await page.getByRole('link',{name:'Karaokê box oriental',exact:true}).click();
  await page.getByRole('heading',{name:'Karaokê box oriental',exact:true}).waitFor();
  assert.equal(await page.locator('.event-rating svg').count(),5);
  assert.deepEqual(errors,[]);
  console.log('PASS: complete Circular Std, six artist/five venue social controls, no venue stars, original ticket rating layout, and matching venue-to-event navigation.');
} finally {await browser.close();}
