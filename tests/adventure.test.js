import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,action,level,zones} from '../src/engine.js';
import {createAdventure,stepAdventure,advanceAdventure,adventureRewards} from '../src/game/adventure.js';
import {weatherKind,regionCell,currentWeather} from '../src/services/weather.js';
const now=Date.parse('2026-12-18T04:00:00Z');
function route(pos,target,hazards){
 const q=[[pos,[]]],seen=new Set([pos]);
 while(q.length){const [p,path]=q.shift();if(p===target)return path;
  for(const [d,next] of [['up',p-5],['down',p+5],['left',p-1],['right',p+1]]){
   if(next<0||next>=25||d==='left'&&p%5===0||d==='right'&&p%5===4||hazards.includes(next)||seen.has(next))continue;
   seen.add(next);q.push([next,[...path,d]]);
  }
 }throw Error('unreachable target');
}
test('all four expeditions are playable at level one',()=>{for(const z of zones){const s=fresh(now);action(s,'explore',z.id,now);assert.equal(s.expedition.run.id,z.id);assert.equal(s.expedition.run.done,false);assert.throws(()=>action(s,'claimExp',null,now+100));}});
test('meadow movement collects berries, completes target and grants level XP',()=>{
 const s=fresh(now);s.xp=95;action(s,'explore','meadow',now);s.expedition.run=createAdventure('meadow',now,42);let r=s.expedition.run,t=now+500;
 for(let attempts=0;!r.done&&attempts<20;attempts++){for(const d of route(r.pos,r.target,r.hazards)){action(s,'adventureInput',d,t);t+=200;} }
 assert.equal(r.score,r.goal);assert.equal(r.reason,'win');const prior=s.xp;action(s,'claimExp',null,t+200);assert(level(s)>=2);assert(s.xp>prior);assert.equal(s.expedition,null);assert.throws(()=>action(s,'claimExp',null,t+300));
});
test('cave pattern requires reveal then correct sequence',()=>{
 const r=createAdventure('cave',now,1337);stepAdventure(r,'gem'+r.sequence[0],now+500);assert.equal(r.answer.length,0);
 let t=now;while(!r.done){t=Math.max(t+500,r.revealUntil+100);for(const n of [...r.sequence]){stepAdventure(r,'gem'+n,t);t+=200;}}assert.equal(r.reason,'win');assert.equal(r.score,r.goal);
});
test('lake timing and misses change score and lives',()=>{
 const r=createAdventure('lake',now,33);stepAdventure(r,'fish',now+550);assert.equal(r.score,1);stepAdventure(r,'fish',r.castAt+1000);assert.equal(r.lives,2);let t=r.castAt;while(!r.done){t+=550;stepAdventure(r,'fish',t);}assert.equal(r.reason,'win');assert.equal(r.score,5);
});
test('sky lane selection: star, storm, win',()=>{
 const r=createAdventure('sky',now,55);stepAdventure(r,'lane'+r.storm,now+600);assert.equal(r.lives,2);let t=now+600;while(!r.done){t+=600;stepAdventure(r,'lane'+r.target,t);}assert.equal(r.reason,'win');assert.equal(r.score,7);
});
test('timeout grants no rewards without playing; cancel prevents duplicate rewards',()=>{
 const s=fresh(now);action(s,'explore','lake',now);s.expedition.run.activated=true;advanceAdventure(s.expedition.run,now+120000);const r=adventureRewards(s.expedition.run,zones.find(z=>z.id==='lake'));assert.equal(r.xp,0);assert.equal(r.coins,0);action(s,'claimExp',null,now+120000);assert.equal(s.xp,0);action(s,'explore','sky',now+121000);action(s,'cancelExp',null,now+122000);assert.equal(s.expedition,null);
});
test('weather rain and storms; privacy area cell and API rounded location',async()=>{
 assert.equal(weatherKind(63).kind,'rain');assert.equal(weatherKind(95).kind,'storm');assert.equal(weatherKind(71).kind,'snow');assert.equal(weatherKind(0).kind,'clear');
 const cell=regionCell({lat:-7.24,lon:112.72});assert(Number.isInteger(cell.latCell)&&Number.isInteger(cell.lonCell));
 const w=await currentWeather({lat:-7.2442,lon:112.72312},async url=>{assert.equal(url.searchParams.get('latitude'),'-7.25');assert.equal(url.searchParams.get('longitude'),'112.7');return{ok:true,json:async()=>({timezone:'Asia/Jakarta',current:{weather_code:61,temperature_2m:28,is_day:1}})};});assert.equal(w.kind,'rain');assert.equal(w.timezone,'Asia/Jakarta');
});
test('everyday interaction has cost, short cooldown and XP',()=>{const s=fresh(now);action(s,'walk',null,now);assert(s.xp>0);assert(s.stats.energy<92);assert.throws(()=>action(s,'walk',null,now+500));action(s,'talk',null,now+16000);action(s,'train',null,now+17000);assert(s.bond>=5);});
