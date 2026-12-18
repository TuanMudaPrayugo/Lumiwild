import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advance,action,items,recipes} from '../src/engine.js';
const now=Date.parse('2026-12-18T04:00:00Z');

test('legacy saves get a single starter gem balance',()=>{
 const s=fresh(now);delete s.gems;advance(s,now);assert.equal(s.gems,5);
 s.gems=0;advance(s,now+1000);assert.equal(s.gems,0);
});
test('premium purchases and recipes deduct gems only on success',()=>{
 const s=fresh(now);action(s,'buy','parfait',now);assert.equal(s.gems,2);assert.equal(s.bag.parfait,1);
 assert.throws(()=>action(s,'buy','comet',now));assert.equal(s.gems,2);
 s.bag.crystal=4;action(s,'craft','starDust',now);assert.equal(s.gems,1);assert.equal(s.bag.starDust,1);
 s.bag.lamp=1;s.bag.starDust=2;assert.throws(()=>action(s,'craft','rainbowLamp',now));
 assert.equal(s.bag.lamp,1);assert.equal(s.bag.starDust,2);
});
test('daily missions and level milestones award gems once',()=>{
 const s=fresh(now);s.daily.feed=2;action(s,'quest','feed',now);assert.equal(s.gems,6);
 assert.throws(()=>action(s,'quest','feed',now));assert.equal(s.gems,6);
 s.xp=295;action(s,'play',null,now+3000);assert.equal(s.gems,7);
});
test('new recipes reference valid items and new consumables work',()=>{
 for(const r of recipes){assert(items[r.id]);for(const k of Object.keys(r.cost))assert(items[k]);}
 const s=fresh(now);action(s,'buy','apple',now);action(s,'feed','apple',now);assert.equal(s.bag.apple,0);
 action(s,'buy','bubble',now);action(s,'use','bubble',now);assert.equal(s.stats.clean,100);
 action(s,'buy','bonsai',now);action(s,'decor','bonsai',now);assert.equal(s.decor,'bonsai');
});
