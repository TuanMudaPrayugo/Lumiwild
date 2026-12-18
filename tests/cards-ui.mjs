import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
const p=await browser.newPage({viewport:{width:390,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(process.env.BASE_URL||'http://127.0.0.1:4173/');
await p.locator('#adopt-form input[name=name]').fill('Arlo');await p.getByRole('button',{name:'Adopsi pet'}).click();
await p.locator('.mobile-nav [data-page=explore]').click();
await p.getByRole('heading',{name:'Seedwind Courier'}).waitFor();
await p.locator('[data-center=tab][data-tab-id=cards]').click();
for(const game of ['uno','domino']){
 await p.locator('[data-center=setup][data-game='+game+']').click();
 await p.locator('[data-center=bot][data-level=hard]').click();
 await p.locator('.card-table').waitFor();
 let played=false;
 for(let n=0;n<20;n++){
  const play=p.locator('[data-center=play]:not([disabled])').first();
  if(await play.count()){await play.click();if(await p.locator('[data-center=color]').count())await p.locator('[data-center=color]').first().click();played=true;break;}
  const draw=p.locator('[data-center=draw]:not([disabled]),[data-center=pass]:not([disabled])').first();
  if(await draw.count())await draw.click();else await p.waitForTimeout(600);
 }
 assert(played,game+' has a playable move');
 await p.evaluate(()=>{window.confirm=()=>true});await p.locator('[data-center=leave]').click();
}
await p.locator('[data-center=tab][data-tab-id=arcade]').click();
await p.locator('[data-center=extra][data-game=rhythm]').click();
for(let round=0;round<3;round++){
 const sequence=await p.locator('.extra-game .center-row b').allTextContents();
 const flowers=['🌷','🌻','🌼','🌺'];await p.locator('[data-center=ready]').click();
 for(const f of sequence)await p.locator('[data-center=flower][data-index="'+flowers.indexOf(f)+'"]').click();
}
await p.getByText('🏆 Selesai!').waitFor();await p.locator('[data-center=endExtra]').last().click();
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
await browser.close();console.log('PASS mobile Game Center, UNO, domino, rhythm, overflow');
