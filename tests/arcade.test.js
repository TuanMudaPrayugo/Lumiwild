import test from 'node:test';
import assert from 'node:assert/strict';
import {createArcade,stepArcade,arcadeZones,WIDTH,HEIGHT} from '../src/game/arcade.js';
import {fresh,action,level} from '../src/engine.js';
import {advanceAdventure} from '../src/game/adventure.js';
import {eventFor,world,evolveWorld,rareEncounter,personalityInfo} from '../src/game/livingWorld.js';
const now=Date.parse('2026-12-18T04:00:00Z');
test('every expedition starts even when tired or sleeping and waits for a direction before timer',()=>{
 for(const id of Object.keys(arcadeZones)){const s=fresh(now);s.stats.energy=0;s.sleeping=true;action(s,'explore',id,now);const r=s.expedition.run;assert.equal(r.mode,'arcade');assert.equal(r.activated,false);assert.equal(s.stats.energy,0);assert.equal(s.sleeping,false);advanceAdventure(r,now+900000);assert(!r.done);stepArcade(r,{x:1,y:0},.05,now+900001);assert(r.activated);assert(r.x>WIDTH/2);assert(r.deadline>now+900001);}
});
test('movement, object collection and progression are real-time in each biome',()=>{
 for(const id of Object.keys(arcadeZones)){const s=fresh(now);s.xp=95;action(s,'explore',id,now);const r=s.expedition.run;r.hazards=[];let t=now; // controlled deterministic collision fixture
  for(let j=0;j<r.goal;j++){r.targets=[{x:r.x+45,y:r.y,vx:0,vy:0,order:j+1}];if(r.x>WIDTH-90)r.x=WIDTH/2; r.targets[0].x=r.x+45;
   for(let f=0;f<25&&r.score===j;f++){t+=50;stepArcade(r,{x:1,y:0},.05,t);}
   assert.equal(r.score,j+1,id);}
  assert.equal(r.reason,'win');action(s,'claimExp',null,t+1);assert(level(s)>1);assert.throws(()=>action(s,'claimExp',null,t+2));}
});
test('collision loses life once during invulnerability, movement bounded, timeout no free XP',()=>{
 const r=createArcade('meadow',now,1);r.targets=[];r.hazards=[{x:r.x,y:r.y,vx:0,vy:0}];stepArcade(r,{x:1},.01,now);assert.equal(r.lives,2);stepArcade(r,{x:0},.01,now+1);assert.equal(r.lives,2);
 for(let i=0;i<100;i++)stepArcade(r,{x:1,y:1},.05,now+50+i*50);assert(r.x<=WIDTH-23&&r.y<=HEIGHT-23);
 stepArcade(r,{x:0},.05,r.deadline+5);assert.equal(r.reason,'time');
});
test('cave next crystal is ordered and lake fish and sky stars move',()=>{
 const c=createArcade('cave',now,1);c.hazards=[];c.targets=[{x:c.x+120,y:c.y,vx:0,vy:0,order:1},{x:c.x,y:c.y,vx:0,vy:0,order:2}];stepArcade(c,{x:1},.05,now);assert.equal(c.score,0);
 for(const id of ['lake','sky']){const r=createArcade(id,now,3),x=r.targets[0].x,y=r.targets[0].y;stepArcade(r,{x:1},.05,now);assert(r.targets[0].x!==x||r.targets[0].y!==y);}
});
test('weather quests track actions, are bounded and once per local day',()=>{const s=fresh(now);s.timezone='UTC';const q=eventFor(s,{kind:'rain'},false);assert.equal(q.action,'talk');action(s,'talk',null,now);action(s,'talk',null,now+16000);assert.equal(q.progress,2);action(s,'weatherQuest',null,now+17000);assert(q.claimed);assert.throws(()=>action(s,'weatherQuest',null,now+18000));});
test('personality determines stable evolution branch, and rare creature discovery guaranteed by third win',()=>{const s=fresh(now);s.counts.garden=10;assert.equal(personalityInfo(s).name,'Gentle');s.xp=500;assert.equal(evolveWorld(s,6).branch,'harmony');s.counts.play=100;assert.equal(evolveWorld(s,10).branch,'harmony');for(let i=0;i<3;i++)rareEncounter(s,{reason:'win',score:8,goal:8,seed:1,id:'meadow'});assert(world(s).collection.meadow);assert.equal(rareEncounter(s,{reason:'win',score:8,goal:8,seed:1,id:'meadow'}),null);});
