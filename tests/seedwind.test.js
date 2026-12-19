import test from 'node:test';
import assert from 'node:assert/strict';
import {createRunner,stepRunner,runnerSwipe,runnerCommand,upgradeRunner,RUNNER_LANES,runnerSpeed,runnerBiome,runnerDifficulty,finishRunner,runnerReward,runnerScore,RUNNER_LOOKAHEAD} from '../src/game/seedwind.js';
import {fresh,advance,action,level,validSave} from '../src/engine.js';
import {runnerPage} from '../src/ui/seedwindView.js';
const now=Date.parse('2026-12-18T07:00:00Z');
function simulate(r,predicate,control=()=>({commands:[]}),max=3000){
 for(let i=0;i<max&&!predicate(r)&&!r.done;i++)stepRunner(r,control(r),.05);
 assert(predicate(r),JSON.stringify({distance:r.distance,lives:r.lives,groves:r.groves,carried:r.carried}));
}
test('tutorial starter seeds and actual restoration: walking forward collects and plants',()=>{
 const r=createRunner(42,now);
 simulate(r,s=>s.distance>=44);
 assert.equal(r.collected,3);assert.equal(r.groves,1);assert.equal(r.carried,0);assert.equal(r.lives,3);assert(r.boost>0);assert(runnerScore(r)>r.distance);
});
test('swipe recognises four directions, ignores taps and uses dominant axis',()=>{
 assert.equal(runnerSwipe(6,8,390),null);assert.equal(runnerSwipe(-55,8,390),'left');assert.equal(runnerSwipe(54,-12,390),'right');assert.equal(runnerSwipe(8,-65,390),'jump');assert.equal(runnerSwipe(6,70,390),'slide');assert.equal(runnerSwipe(100,15,1440),'right');assert.equal(runnerSwipe(13,1,360),'right');
});
test('a single command snaps smoothly, stays in lane after release, and clamps edges',()=>{
 const r=createRunner(42,now);stepRunner(r,{commands:['right']},.05);assert.equal(r.lane,2);assert.equal(r.x,.66);
 for(let i=0;i<20;i++)stepRunner(r,{},.05);assert.equal(r.x,RUNNER_LANES[2]);stepRunner(r,{commands:['right']},.05);assert.equal(r.lane,2);
 stepRunner(r,{commands:['left','left']},.05);for(let i=0;i<20;i++)stepRunner(r,{},.05);assert.equal(r.lane,0);assert.equal(r.x,-.66);
 stepRunner(r,{commands:['left']},.05);assert.equal(r.lane,0);
});
test('single swipe jump clears root; stationary pet collides and receives invulnerability',()=>{
 const r=createRunner(4,now);r.objects=[{at:3,x:0,kind:'root',width:.23}];runnerCommand(r,'jump');simulate(r,s=>s.distance>=3.2);assert.equal(r.lives,3);assert(r.height>.38);
 const r2=createRunner(4,now);r2.objects=[{at:1,x:0,kind:'root',width:.23},{at:1.4,x:0,kind:'root',width:.23}];simulate(r2,s=>s.distance>=2);assert.equal(r2.lives,2);assert(r2.invulnerable>0);
});
test('down swipe slides under a branch; jump cannot clear a low canopy',()=>{
 const r=createRunner(12,now);r.objects=[{at:4,x:0,kind:'branch',width:.23}];runnerCommand(r,'slide');simulate(r,s=>s.distance>=5);assert.equal(r.lives,3);assert(r.slide>0);
 const r2=createRunner(12,now);r2.objects=[{at:4,x:0,kind:'branch',width:.23}];runnerCommand(r2,'jump');simulate(r2,s=>s.distance>=5);assert.equal(r2.lives,2);
});
test('jump automatically glides, landing recharges wind and swipe down cancels flight',()=>{
 const r=createRunner(7,now);r.objects=[];runnerCommand(r,'jump');for(let i=0;i<14;i++)stepRunner(r,{},.05);assert(r.height>0);assert(r.glide<1);
 runnerCommand(r,'slide');assert.equal(r.height,0);assert(r.slide>0);
 for(let i=0;i<60;i++)stepRunner(r,{},.05);assert.equal(r.slide,0);assert(r.glide>.9);
 r.glide=.1;r.objects=[{kind:'wind',at:r.distance+.5,x:r.x}];stepRunner(r,{},.1);assert.equal(r.glide,1);assert(r.boost>0);
});
test('legacy active save upgrades without losing earned rewards or distance',()=>{
 const r=createRunner(1,now);r.version=1;delete r.lane;delete r.slide;delete r.runCoins;delete r.diamonds;r.x=.48;r.distance=123;r.collected=18;r.groves=4;r.objects=[{at:130,x:-.48,kind:'seed'}];upgradeRunner(r);assert.equal(r.version,4);assert.equal(r.lane,2);assert.equal(r.x,.66);assert.equal(r.objects[0].x,-.66);assert.equal(r.groves,4);assert.equal(r.collected,18);assert.equal(r.distance,123);assert.equal(r.runCoins,0);assert.equal(r.diamonds,0);assert.deepEqual(r.style,{board:'leaf',outfit:'none'});
});
test('distance raises difficulty and pickups include coins, diamonds and protection',()=>{
 const r=createRunner(9,now);assert.equal(runnerDifficulty(r).tier,0);r.distance=700;assert.equal(runnerDifficulty(r).tier,3);assert(runnerSpeed(r)>runnerSpeed(createRunner(9,now)));
 r.distance=0;r.objects=[{kind:'coin',at:1,x:0},{kind:'diamond',at:2,x:0},{kind:'shield',at:3,x:0}];r.lives=2;
 simulate(r,s=>s.distance>=3.2);assert.equal(r.runCoins,1);assert.equal(r.diamonds,1);assert.equal(r.shields,1);assert.equal(r.lives,3);
});
test('magnet pulls rewards from other lanes and weather creates its own obstacle',()=>{
 const r=createRunner(9,now,{weather:'rain',moment:'night'});r.objects=[{kind:'magnet',at:1,x:0},{kind:'coin',at:2,x:.66},{kind:'diamond',at:3,x:-.66},{kind:'seed',at:4,x:.66}];
 simulate(r,s=>s.distance>=4.2);assert.equal(r.magnets,1);assert.equal(r.runCoins,1);assert.equal(r.diamonds,1);assert.equal(r.collected,1);assert(r.magnet>0);assert.deepEqual(r.environment,{weather:'rain',moment:'night'});
 const generated=createRunner(3,now,{weather:'rain',moment:'day'});assert(generated.objects.some(o=>o.kind==='puddle'));
});
test('daily distance mission resets, pays once and cosmetics require achievements',()=>{
 const s=fresh(now);s.runnerDaily.best=800;action(s,'runnerDailyClaim',null,now);assert.equal(s.runnerDaily.claimed,true);assert.equal(s.gems,6);assert.throws(()=>action(s,'runnerDailyClaim',null,now));
 s.runnerRecord={distance:1000,score:3000,groves:6};action(s,'runnerCosmetic',{category:'board',value:'aurora'},now+1);action(s,'runnerCosmetic',{category:'outfit',value:'crown'},now+2);assert.deepEqual(s.runnerStyle,{board:'aurora',outfit:'crown'});
 const locked=fresh(now);assert.throws(()=>action(locked,'runnerCosmetic',{category:'board',value:'aurora'},now));
 advance(s,now+86400000);assert.equal(s.runnerDaily.claimed,false);assert.equal(s.runnerDaily.best,0);
});
test('runner lobby explains missions, cosmetics and friend ranking',()=>{
 const s=fresh(now);s.runnerRecord={distance:1000,score:3000,groves:6};advance(s,now);
 const html=runnerPage(s,{user:true,data:{players:[{name:'Dorami',score:3210,distance:880,me:true}]}});
 assert.match(html,/Misi jarak hari ini/);assert.match(html,/Papan Aurora/);assert.match(html,/Mahkota Rimba/);assert.match(html,/Peringkat teman/);assert.match(html,/Dorami/);
});
test('restoring successive groves changes the biome and replenishes protection',()=>{
 const r=createRunner(77,now);r.distance=0;r.lives=1;r.carried=9;r.objects=[1,2,3].map(at=>({kind:'grove',at,x:0,width:.38}));
 simulate(r,s=>s.groves===3);assert.equal(runnerBiome(r),1);assert.equal(r.lives,2);assert.equal(r.carried,0);
});
test('endless generator remains bounded; speed increases with distance; pause freezes time',()=>{
 const r=createRunner(5,now);r.paused=true;stepRunner(r,{steer:1,jump:true},.1);assert.equal(r.distance,0);
 r.paused=false;const speed=runnerSpeed(r);for(let i=0;i<10000&&!r.done;i++){if(r.lives<=1)r.lives=3;stepRunner(r,{commands:i%18===0?[['left','right','jump','slide'][Math.floor(i/18)%4]]:[]},.05);}
 assert(r.distance>1000);assert(runnerSpeed(r)>speed);assert(r.objects.length<50);assert(r.nextBlock>=r.distance+RUNNER_LOOKAHEAD);assert(r.objects.every(o=>Number.isFinite(o.at)));
});
test('reward is capped, zero without collected seeds, and single claim preserves legacy save',()=>{
 const s=fresh(now);assert(validSave(s));s.xp=98;s.stats.energy=0;action(s,'runnerStart',null,now);assert.equal(s.stats.energy,0);assert.throws(()=>action(s,'runnerClaim',null,now));
 simulate(s.runnerRun,r=>r.distance>=44);action(s,'runnerPause',null,now);assert(s.runnerRun.paused);action(s,'runnerResume',null,now);assert(!s.runnerRun.paused);
 action(s,'runnerFinish',null,now);const v=runnerReward(s.runnerRun);assert(v.xp>0&&v.seeds===1);action(s,'runnerClaim',null,now);assert(level(s)>=2);assert.equal(s.runnerRun,null);assert.equal(s.runnerRecord.groves,1);assert(s.runnerRecord.score>0);assert.throws(()=>action(s,'runnerClaim',null,now));assert(validSave(s));
 const empty=createRunner(1,now);finishRunner(empty);assert.deepEqual(runnerReward(empty),{xp:0,coins:0,seeds:0,diamonds:0});
 const large=createRunner(1,now);large.collected=10000;large.distance=100000;large.groves=500;large.runCoins=500;large.diamonds=8;finishRunner(large);assert.deepEqual(runnerReward(large),{xp:180,coins:180,seeds:8,diamonds:3});
});
test('claimed runner diamonds enter the regular pet economy',()=>{
 const s=fresh(now),before=s.gems,r=createRunner(3,now);r.collected=1;r.diamonds=2;r.distance=120;finishRunner(r);s.runnerRun=r;
 action(s,'runnerClaim',null,now);assert.equal(s.gems,before+2);assert.match(s.journal[0].text,/\+2 berlian/);
});
test('serialized runner session resumes identical physics',()=>{const r=createRunner(15,now);for(let i=0;i<20;i++)stepRunner(r,{commands:i===0?['left']:[]},.05);const copy=JSON.parse(JSON.stringify(r));stepRunner(r,{commands:['right','jump']},.05);stepRunner(copy,{commands:['right','jump']},.05);assert.deepEqual(copy,r);});
