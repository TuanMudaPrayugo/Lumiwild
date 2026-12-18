import test from 'node:test';
import assert from 'node:assert/strict';
import {newCare,careStep,nextTrick} from '../src/game/careActivity.js';
import {fresh,action} from '../src/engine.js';
test('bath requires soap, scrubbing and a separate rinse',()=>{
 let s=newCare('bath');
 s=careStep(s,'rub',100);assert.equal(s.progress,0);
 s=careStep(s,'select','soap');s=careStep(s,'rub',100);
 assert.equal(s.phase,1);assert.equal(s.done,false);assert.equal(s.selected,null);
 s=careStep(s,'rub',100);assert.equal(s.done,false);
 s=careStep(s,'select','water');s=careStep(s,'rub',100);assert.equal(s.done,true);
});
test('feeding and playing require a selected tool and repeated interactions',()=>{
 for(const kind of ['feed','play']){
  let s=newCare(kind);s=careStep(s,'target');assert.equal(s.progress,0);
  s=careStep(s,'select',kind==='feed'?'berry':'ball');
  for(let i=0;i<3;i++)s=careStep(s,'target');
  assert.equal(s.done,true);
 }
});
test('training follows the sequence and resets on a wrong move',()=>{
 let s=newCare('train');s=careStep(s,'left');s=careStep(s,'left');assert.equal(s.progress,0);
 for(let i=0;i<6;i++)s=careStep(s,nextTrick(s));
 assert.equal(s.done,true);
});
test('bath consumes one soap and rewards only after completion',()=>{
 const s=fresh(100000);action(s,'bathComplete',null,100000);
 assert.equal(s.bag.soap,1);assert.equal(s.stats.clean,100);assert.equal(s.daily.clean,1);
 assert.throws(()=>action(s,'bathComplete',null,101000));
 assert.equal(s.bag.soap,1);
});
