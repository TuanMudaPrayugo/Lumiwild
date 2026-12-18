import test from 'node:test';
import assert from 'node:assert/strict';
import {dominoChain,dominoFace} from '../src/game/dominoBoard.js';
import {newTable,applyMove,botMove} from '../src/game/cards.js';
test('reconstructs oriented public domino chains after either side is played',()=>{
 assert.deepEqual(dominoChain(['1-2','1-3','2-4'],[3,4]),[[3,1],[1,2],[2,4]]);
 assert.deepEqual(dominoChain(['1-2','1-3'],[2,3]),[]);
 assert.equal((dominoFace(0,6).match(/pip-on/g)||[]).length,6);
 let s=newTable('domino');for(let i=0;i<100&&s.winner===null;i++){
  s=applyMove(s,s.turn,botMove(s,'hard'));
  if(s.discard.length){const c=dominoChain(s.discard,s.ends);assert.equal(c.length,s.discard.length);assert.deepEqual([c[0][0],c.at(-1)[1]],s.ends);}
 }
});
