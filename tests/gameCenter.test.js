import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameCenter} from '../src/ui/gameCenter.js';
test('Game Center renders and starts both local tables and league games',()=>{
 const oldDoc=globalThis.document,oldInterval=globalThis.setInterval;
 const handlers={};globalThis.document={addEventListener:(type,fn)=>handlers[type]=fn};globalThis.setInterval=()=>0;
 try{
  const c=createGameCenter({render:()=>{},isHere:()=>true,getUser:()=>null,getPet:()=> 'Lumi',account:()=>{},goGames:()=>{},getCatalog:()=>[{id:'seedwind',name:'Seedwind Courier',kind:'RUNNING',icon:'🌼',desc:'Lari',page:'runner'}]});
  function click(center,data={}){const target={closest:()=>({disabled:false,dataset:{center,...data}})};handlers.click({target,preventDefault(){},stopImmediatePropagation(){}});}
  assert.match(c.view('games'),/Seedwind Courier/);
  click('tab',{tabId:'cards'});
  for(const game of ['uno','domino']){
   click('setup',{game});assert.match(c.view('games'),/Lawan komputer/);
   click('bot',{level:'hard'});assert.match(c.view('games'),/card-table/);
   click('leave');
  }
  click('extra',{game:'lantern'});assert.match(c.view('games'),/maze/);
  click('endExtra');click('extra',{game:'rhythm'});assert.match(c.view('games'),/Sudah hafal/);
 }finally{globalThis.document=oldDoc;globalThis.setInterval=oldInterval;}
});
