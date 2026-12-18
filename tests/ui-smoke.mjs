import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(process.env.BASE_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
await page.locator('#adopt-form').waitFor();
await page.locator('#adopt-form input[name="name"]').fill('Arlo');
await page.getByRole('button',{name:'Adopsi pet'}).click();
await page.locator('.pet-name').getByText('Arlo').waitFor();
await page.screenshot({path:'/tmp/lumiwild-desktop.png',fullPage:true});
await page.getByRole('button',{name:'Makan Beri manis'}).click();
assert.equal(await page.locator('[data-stat="hunger"]').textContent(),'100%');
await page.locator('.sidebar [data-page="garden"]').click();
await page.getByRole('button',{name:'Tanam benih'}).first().click();
await page.getByRole('button',{name:'Siram'}).first().click();
await page.getByText('Sudah disiram').waitFor();
await page.locator('.sidebar [data-page="explore"]').click();
await page.getByRole('button',{name:'Mainkan ekspedisi'}).first().click();
await page.locator('.trail-board').waitFor();
for(let score=0;score<6;score++){
  const from=await page.locator('.trail-cell').evaluateAll(c=>c.findIndex(x=>x.classList.contains('player-cell')));
  const target=await page.locator('.trail-cell').evaluateAll(c=>c.findIndex(x=>x.classList.contains('target-cell')));
  const hazards=[2,8,16,22],queue=[[from,[]]],seen=new Set([from]);let route;
  while(queue.length){const [pos,path]=queue.shift();if(pos===target){route=path;break;}
    for(const [d,next] of [['up',pos-5],['down',pos+5],['left',pos%5===0?-1:pos-1],['right',pos%5===4?-1:pos+1]]){
      if(next<0||next>24||hazards.includes(next)||seen.has(next))continue;
      seen.add(next);queue.push([next,[...path,d]]);
    }
  }
  assert(route);
  for(const direction of route){await page.locator('[data-adventure="'+direction+'"]').click();await page.waitForTimeout(160);}
}
await page.getByText('Ekspedisi berhasil!').waitFor();
await page.getByRole('button',{name:'Klaim hadiah & kembali'}).click();
await page.locator('.sidebar [data-page="workshop"]').click();
await page.getByRole('button',{name:'Toko',exact:true}).click();
await page.getByRole('button',{name:'Beli · ✦ 6',exact:true}).click();
await page.locator('.sidebar [data-page="journal"]').click();
assert(await page.getByText('Arlo',{exact:true}).count()>0);
await page.reload({waitUntil:'domcontentloaded'});
await page.locator('.pet-name').getByText('Arlo').waitFor();
await page.setViewportSize({width:390,height:844});
await page.screenshot({path:'/tmp/lumiwild-mobile.png',fullPage:true});
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
assert.deepEqual(errors,[]);
await browser.close();console.log('PASS: adoption, care, garden, expedition, shop, journal, saved state, mobile overflow, browser errors');
