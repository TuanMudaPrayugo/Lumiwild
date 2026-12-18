import test from 'node:test';
import assert from 'node:assert/strict';
import {createRunner,stepRunner,runnerSpeed,runnerBiome,finishRunner,runnerReward,runnerScore,RUNNER_LOOKAHEAD} from '../src/game/seedwind.js';
import {fresh,action,level,validSave} from '../src/engine.js';
const now=Date.parse('2026-12-18T07:00:00Z');
function simulate(r,predicate,control=()=>({steer:0,jump:false}),max=3000){
 for(let i=0;i<max&&!predicate(r)&&!r.done;i++)stepRunner(r,control(r),.05);
 assert(predicate(r),JSON.stringify({distance:r.distance,lives:r.lives,groves:r.groves,carried:r.carried}));
}
test('tutorial starter seeds and actual restoration: walking forward collects and plants',()=>{
 const r=createRunner(42,now);
 simulate(r,s=>s.distance>=44);
 assert.equal(r.collected,3);assert.equal(r.groves,1);assert.equal(r.carried,0);assert.equal(r.lives,3);assert(r.boost>0);assert(runnerScore(r)>r.distance);
});
test('free steering is continuous, bounded, and brakes when released',()=>{
 const r=createRunner(42,now);for(let i=0;i<8;i++)stepRunner(r,{steer:.4},.05);
 assert(r.x>0&&r.x<.6);for(let i=0;i<60;i++)stepRunner(r,{steer:-1},.05);
 assert(r.x>=-.86&&r.x<-.7); const before=r.x;stepRunner(r,{steer:0},.05);assert(r.x>=-.86);assert(before>=-.86);
});
test('jump clears root; stationary pet collides, invulnerability prevents repeated hits',()=>{
 const r=createRunner(4,now); r.objects=[{at:3,x:0,kind:'root',width:.3}];simulate(r,s=>s.distance>=3.2,()=>({jump:true}));assert.equal(r.lives,3);assert(r.height>.45);
 const r2=createRunner(4,now);r2.objects=[{at:1,x:0,kind:'root',width:.3},{at:1.4,x:0,kind:'root',width:.3}];simulate(r2,s=>s.distance>=2);assert.equal(r2.lives,2);assert(r2.invulnerable>0);
});
test('hold jump to glide; recharge on landing and wind',()=>{
 const r=createRunner(7,now);r.objects=[];for(let i=0;i<16;i++)stepRunner(r,{jump:true},.05);assert(r.height>0);assert(r.glide<1);
 for(let i=0;i<60;i++)stepRunner(r,{jump:false},.05);assert.equal(r.height,0);assert(r.glide>.9);
 r.glide=.1;r.objects=[{kind:'wind',at:r.distance+.5,x:r.x}];stepRunner(r,{steer:0},.1);assert.equal(r.glide,1);assert(r.boost>0);
});
test('restoring successive groves changes the biome and replenishes protection',()=>{
 const r=createRunner(77,now);r.distance=0;r.lives=1;r.carried=9;r.objects=[1,2,3].map(at=>({kind:'grove',at,x:0,width:.38}));
 simulate(r,s=>s.groves===3);assert.equal(runnerBiome(r),1);assert.equal(r.lives,2);assert.equal(r.carried,0);
});
test('endless generator remains bounded; speed increases with distance; pause freezes time',()=>{
 const r=createRunner(5,now);r.paused=true;stepRunner(r,{steer:1,jump:true},.1);assert.equal(r.distance,0);
 r.paused=false;const speed=runnerSpeed(r);for(let i=0;i<10000&&!r.done;i++){if(r.lives<=1)r.lives=3;stepRunner(r,{steer:Math.sin(i*.04),jump:i%40<16},.05);}
 assert(r.distance>1000);assert(runnerSpeed(r)>speed);assert(r.objects.length<50);assert(r.nextBlock>=r.distance+RUNNER_LOOKAHEAD);assert(r.objects.every(o=>Number.isFinite(o.at)));
});
test('reward is capped, zero without collected seeds, and single claim preserves legacy save',()=>{
 const s=fresh(now);assert(validSave(s));s.xp=98;s.stats.energy=0;action(s,'runnerStart',null,now);assert.equal(s.stats.energy,0);assert.throws(()=>action(s,'runnerClaim',null,now));
 simulate(s.runnerRun,r=>r.distance>=44);action(s,'runnerPause',null,now);assert(s.runnerRun.paused);action(s,'runnerResume',null,now);assert(!s.runnerRun.paused);
 action(s,'runnerFinish',null,now);const v=runnerReward(s.runnerRun);assert(v.xp>0&&v.seeds===1);action(s,'runnerClaim',null,now);assert(level(s)>=2);assert.equal(s.runnerRun,null);assert.equal(s.runnerRecord.groves,1);assert(s.runnerRecord.score>0);assert.throws(()=>action(s,'runnerClaim',null,now));assert(validSave(s));
 const empty=createRunner(1,now);finishRunner(empty);assert.deepEqual(runnerReward(empty),{xp:0,coins:0,seeds:0});
 const large=createRunner(1,now);large.collected=10000;large.distance=100000;large.groves=500;finishRunner(large);assert.deepEqual(runnerReward(large),{xp:180,coins:130,seeds:8});
});
test('serialized runner session resumes identical physics',()=>{const r=createRunner(15,now);for(let i=0;i<20;i++)stepRunner(r,{steer:-.2},.05);const copy=JSON.parse(JSON.stringify(r));stepRunner(r,{steer:1,jump:true},.05);stepRunner(copy,{steer:1,jump:true},.05);assert.deepEqual(copy,r);});
