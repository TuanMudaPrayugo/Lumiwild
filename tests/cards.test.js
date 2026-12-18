import test from 'node:test';
import assert from 'node:assert/strict';
import {makeDeck,newTable,moves,applyMove,botMove} from '../src/game/cards.js';
import {newExtra,extraMove} from '../src/game/leagueExtras.js';
function random(seed=1){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
test('complete decks and independent state',()=>{
 assert.equal(makeDeck('uno',random()).length,108);
 assert.equal(new Set(makeDeck('domino',random())).size,28);
 const s=newTable('uno',random());assert.equal(s.hands[0].length,7);assert.equal(s.deck.length,93);
 assert.throws(()=>applyMove(s,1,{type:'draw'}));
});
test('UNO actions, wild color, declaration and illegal moves',()=>{
 const s={game:'uno',hands:[['R:skip','R:3','W:wild'],['B:2']],deck:['G:1','G:2','Y:1'],discard:['R:2'],color:'R',turn:0,drawn:false,passes:0,winner:null};
 let n=applyMove(s,0,{type:'play',index:0});assert.equal(n.turn,0);
 assert.throws(()=>applyMove(n,0,{type:'play',index:1}));
 n=applyMove(n,0,{type:'play',index:1,color:'B',uno:true});assert.equal(n.color,'B');assert.equal(n.turn,1);
 assert.equal(s.hands[0].length,3);
 const d=applyMove(s,0,{type:'play',index:0,uno:false},random());assert.equal(d.hands[0].length,2);
});
test('domino connects only valid ends',()=>{
 const s={game:'domino',hands:[['1-2','2-4'],['0-0']],deck:[],discard:[],ends:null,turn:0,drawn:false,passes:0,winner:null};
 let n=applyMove(s,0,{type:'play',index:0,side:'left'});assert.deepEqual(n.ends,[1,2]);
 n.turn=0;assert.deepEqual(moves(n).map(m=>m.side),['right']);
 assert.throws(()=>applyMove(n,0,{type:'play',index:0,side:'left'}));
});
test('bot games terminate at every difficulty and conserve pieces',()=>{
 for(const game of ['uno','domino'])for(const level of ['easy','medium','hard'])for(let seed=1;seed<=12;seed++){
  const rng=random(seed);let s=newTable(game,rng),n=0;
  while(s.winner===null&&n++<1500)s=applyMove(s,s.turn,botMove(s,level,rng),rng);
  assert.notEqual(s.winner,null,game+' '+level+' '+seed);
  assert.equal(s.hands[0].length+s.hands[1].length+s.deck.length+s.discard.length,game==='uno'?108:28);
 }
});
test('lantern maze is reachable and rhythm advances',()=>{
 const s=newExtra('lantern',random());const seen=new Set(),q=[[1,1]];
 while(q.length){const [x,y]=q.pop(),k=x+','+y;if(seen.has(k)||s.grid[y]?.[x]!==0)continue;seen.add(k);q.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);}
 assert(seen.has('5,5'));
 let r=newExtra('rhythm',random());for(let round=0;round<3;round++){r=extraMove(r,'ready');for(const f of r.sequence)r=extraMove(r,f,random());}assert(r.done);
});
