import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameCenter} from '../src/ui/gameCenter.js';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('UNO invitation lobby, turn vibration and winner celebration',async()=>{
 const oldDoc=globalThis.document,oldInterval=globalThis.setInterval,oldForm=globalThis.FormData;
 const oldNav=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 const events={},timers=[];let vibrations=0;
 globalThis.document={visibilityState:'visible',addEventListener:(n,f)=>events[n]=f,querySelector:()=>null};
 globalThis.setInterval=f=>{timers.push(f);return 0;};
 globalThis.FormData=class{getAll(){return ['BBBB','CCCC'];}get(){return '45';}};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vibrate:()=>{vibrations++;}}});
 let room={id:'room',status:'waiting',host:true,seat:0,members:[{name:'A',count:0}],invited:[{name:'B',status:'pending'},{name:'C',status:'pending'}],version:0};
 const calls=[];
 const center=createGameCenter({render:()=>{},isHere:()=>true,getUser:()=>({id:'A'}),getPet:()=> 'A',account:()=>{},goGames:()=>{},
  callSocial:async()=>({code:'AAAA',requests:[],tables:[],friends:[{code:'BBBB',name:'B'},{code:'CCCC',name:'C'}]}),
  callUno:async(op,p)=>{calls.push([op,p]);if(op==='list')return [];if(op==='rematch'){room={...room,voted:true,votes:1,version:4};return room;}if(op==='view'&&p.id==='next')return {...room,id:'next',status:'active',winner:null,turn:0,version:0,rematchId:null};if(op==='start')room={...room,status:'active',version:1,turn:1,hand:['R:3'],color:'R',top:'R:2',winner:null,members:[{name:'A',count:1},{name:'B',count:4},{name:'C',count:3}]};return room;}
 });
 function click(action,data={}){events.click({target:{closest:()=>({dataset:{center:action,...data}})},preventDefault(){},stopImmediatePropagation(){}});}
 try{
  await center.refreshInbox();click('unoSetup');await flush();
  assert.match(center.view('games'),/Undang pemain UNO/);
  events.submit({target:{closest:()=>({dataset:{centerForm:'uno'}})},preventDefault(){},stopImmediatePropagation(){}});await flush();
  assert.deepEqual(calls.find(x=>x[0]==='create')[1].codes,['BBBB','CCCC']);
  assert.match(center.view('games'),/Ruang tunggu UNO/);
  click('unoStart');await flush();assert.match(center.view('games'),/Giliran B/);
  room={...room,turn:0,version:2};await timers[1]();await flush();assert.equal(vibrations,1);
  room={...room,status:'finished',winner:0,version:3};await timers[1]();await flush();
  assert.match(center.view('games'),/uno-celebration/);assert.match(center.view('games'),/A menang/);
  click('unoRematch');await flush();assert.match(center.view('games'),/Menunggu teman/);
  room={...room,rematchId:'next',version:5};await timers[1]();await flush();
  assert.match(center.view('games'),/UNO ONLINE/);
  assert(calls.some(([op,p])=>op==='view'&&p.id==='next'));
 }finally{globalThis.document=oldDoc;globalThis.setInterval=oldInterval;globalThis.FormData=oldForm;if(oldNav)Object.defineProperty(globalThis,'navigator',oldNav);else delete globalThis.navigator;}
});
test('restores the last server room after sign-in',async()=>{
 const oldDoc=globalThis.document,oldInterval=globalThis.setInterval,oldStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const storage=new Map([['lumiwild-uno-room-A','room1']]);let opened=false;
 globalThis.document={visibilityState:'visible',addEventListener(){},querySelector:()=>null};globalThis.setInterval=()=>0;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
 try{
  const center=createGameCenter({render(){},isHere:()=>true,getUser:()=>({id:'A'}),getPet:()=> 'A',account(){},goGames:()=>{opened=true;},
   callSocial:async()=>({code:'AAAA',friends:[],requests:[],tables:[]}),
   callUno:async(op,p)=>op==='list'?[]:{id:p.id,status:'active',seat:0,turn:1,hand:['R:1'],members:[{name:'A',count:1},{name:'B',count:2}],top:'R:2',color:'R',winner:null}});
  await center.refreshInbox();assert(opened);assert.match(center.view('games'),/UNO ONLINE/);
 }finally{globalThis.document=oldDoc;globalThis.setInterval=oldInterval;if(oldStorage)Object.defineProperty(globalThis,'localStorage',oldStorage);else delete globalThis.localStorage;}
});
test('public UNO selects a level and opens a matched room after polling',async()=>{
 const oldDoc=globalThis.document,oldInterval=globalThis.setInterval;
 const events={},timers=[],calls=[];
 globalThis.document={visibilityState:'visible',addEventListener:(n,f)=>events[n]=f,querySelector:()=>null};
 globalThis.setInterval=f=>{timers.push(f);return 0;};
 let room={id:'public',status:'waiting',visibility:'public',level:'hard',seconds:30,version:0,host:true,seat:0,members:[{name:'A',count:0}],invited:[]};
 const center=createGameCenter({render(){},isHere:()=>true,getUser:()=>({id:'A'}),getPet:()=> 'A',account(){},goGames(){},
  callSocial:async()=>({code:'AAAA',friends:[],requests:[],tables:[]}),
  callUno:async(op,p)=>{calls.push([op,p]);return op==='list'?[]:room;}});
 const click=(action,data={})=>events.click({target:{closest:()=>({dataset:{center:action,...data}})},preventDefault(){},stopImmediatePropagation(){}});
 try{
  await center.refreshInbox();click('unoPvp');await flush();
  assert.match(center.view('games'),/Mudah/);assert.match(center.view('games'),/Sedang/);assert.match(center.view('games'),/Sulit/);
  click('unoSearch',{level:'hard'});await flush();
  assert.deepEqual(calls.find(x=>x[0]==='matchmake')[1],{level:'hard'});
  assert.match(center.view('games'),/Mencari lawan online/);
  room={...room,status:'active',version:1,turn:0,hand:['R:3'],color:'R',top:'R:2',winner:null,members:[{name:'A',count:1},{name:'B',count:7}]};
  await timers[1]();await flush();assert.match(center.view('games'),/UNO ONLINE.*Sulit/);
 }finally{globalThis.document=oldDoc;globalThis.setInterval=oldInterval;}
});
