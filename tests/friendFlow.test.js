import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameCenter} from '../src/ui/gameCenter.js';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('friend request approval precedes selected-game invitation and notification',async()=>{
 const originalDocument=globalThis.document,originalInterval=globalThis.setInterval;
 const users={A:{code:'AAAA',name:'A'},B:{code:'BBBB',name:'B'}},requests=[],friends=[],tables=[],counts={};
 const api=id=>async(op,p={})=>{
  if(op==='request'){requests.push({from:id,to:p.code==='BBBB'||p.petId==='petB'?'B':'A'});return {ok:true};}
  if(op==='respond'){const r=requests.find(r=>r.to===id);if(p.accept)friends.push([r.from,r.to]);requests.splice(requests.indexOf(r),1);return {ok:true};}
  if(op==='invite'){assert(friends.some(f=>f.includes(id)&&f.some(x=>users[x].code===p.code)));const t={id:'table1',game:p.game,host:id,guest:'B',status:'waiting'};tables.push(t);return {...t,incoming:false};}
  if(op==='join'){const t=tables.find(t=>t.id===p.id);t.status='active';return {...t,incoming:false};}
  if(op==='profile'||op==='friends')return {code:users[id].code,
   requests:requests.filter(r=>r.to===id).map(r=>users[r.from]),
   friends:friends.filter(f=>f.includes(id)).map(f=>users[f.find(x=>x!==id)]),
   tables:tables.filter(t=>t.host===id||t.guest===id).map(t=>({...t,name:users[t.host===id?t.guest:t.host].name,incoming:t.guest===id&&t.status==='waiting'}))};
  throw Error(op);
 };
 globalThis.setInterval=()=>0;
 function client(id){
  const events={};globalThis.document={visibilityState:'visible',addEventListener:(n,f)=>events[n]=f,querySelector:()=>null};
  const center=createGameCenter({render:()=>{},isHere:()=>true,getUser:()=>({id}),getPet:()=>id,account:()=>{},goGames:()=>{},callSocial:api(id),onInbox:n=>counts[id]=n});
  return {center,click:(action,data={})=>events.click({target:{closest:()=>({dataset:{center:action,...data}})},preventDefault(){},stopImmediatePropagation(){}})};
 }
 try{
  const a=client('A');await a.center.refreshInbox();const b=client('B');await b.center.refreshInbox();
  a.click('friendPet',{id:'petB'});await flush();await b.center.refreshInbox();
  assert.equal(counts.B,1);assert.match(b.center.view('friends'),/Permintaan teman/);
  b.click('accept',{code:'AAAA'});await flush();await a.center.refreshInbox();
  assert.equal(counts.B,0);assert.match(a.center.view('friends'),/Daftar teman/);
  a.click('setup',{game:'domino'});a.click('social');assert.match(a.center.view('games'),/Undang Domino/);
  a.click('invite',{game:'domino',code:'BBBB'});await flush();await b.center.refreshInbox();
  assert.equal(counts.B,1);assert.match(b.center.view('friends'),/Mengundang bermain Domino/);
  b.click('join',{id:'table1'});await flush();assert.equal(counts.B,0);assert.equal(tables[0].status,'active');
 }finally{globalThis.document=originalDocument;globalThis.setInterval=originalInterval;}
});
