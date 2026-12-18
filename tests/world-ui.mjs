import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:4173');
 await page.getByRole('button',{name:'Adopsi pet'}).click();
 for(const [label,type] of [['Elus','pet'],['Bicara','talk'],['Jalan-jalan','walk'],['Latih Trik','train']]){
  await page.locator('.habitat-actions button').filter({hasText:label}).click();
  assert.equal(await page.locator('.habitat-character').getAttribute('data-reaction'),type);
  assert(await page.locator('.reaction-effects i').count()>0);
 }
 await page.getByRole('button',{name:'☰ Menu'}).click();
 await page.getByRole('button',{name:'🎯 Aktivitas & misi'}).click();
 await page.getByRole('heading',{name:'Misi harian'}).waitFor();
 assert(await page.locator('.mobile-nav').isVisible());
 await page.locator('.mobile-nav [data-page="explore"]').click();
 await page.getByRole('heading',{name:'Ekspedisi',exact:true}).waitFor();
 await page.locator('.mobile-nav [data-page="workshop"]').click();
 await page.getByRole('button',{name:'Toko',exact:true}).click();
 assert(await page.locator('.item-card').count()>=20);
 await page.getByRole('button',{name:'Beli · 💎 3'}).click();
 assert.match(await page.locator('.gem-pill').textContent(),/2/);
 await page.getByRole('button',{name:'Crafting',exact:true}).click();
 assert(await page.locator('.item-card').count()>=15);
 await page.setViewportSize({width:390,height:844});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);
 console.log('PASS: reactions, menus, shared navigation, gems, shop, crafting, mobile width');
}finally{await browser.close();}
