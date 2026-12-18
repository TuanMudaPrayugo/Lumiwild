// Deterministic, resumable expedition engine. No DOM or network dependencies.
export const challenges = {
 meadow:{title:'Berry Trail',instruction:'Gerakkan pet dengan panah/ WASD atau tombol arah. Kumpulkan beri, hindari semak berduri.',goal:6,duration:75,mode:'trail'},
 cave:{title:'Crystal Echo',instruction:'Ingat urutan kristal yang menyala, lalu tekan kristal dalam urutan yang sama.',goal:3,duration:80,mode:'memory'},
 lake:{title:'Moonlake Fishing',instruction:'Tekan Tarik kail saat penanda masuk zona hijau. Dapatkan lima ikan!',goal:5,duration:65,mode:'timing'},
 sky:{title:'Cloud Run',instruction:'Terbang ke jalur berbintang. Hindari awan badai; bintang berpindah setelah setiap pilihan.',goal:7,duration:70,mode:'lanes'},
};
const rng = s => {s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed / 4294967296;};
const pick = (s, array) => array[Math.floor(rng(s)*array.length)];
const setBerry=s=>s.target=pick(s,Array.from({length:25},(_,i)=>i).filter(i=>i!==s.pos&&!s.hazards.includes(i)));
function setSequence(s,now){s.sequence=Array.from({length:3+s.score},()=>Math.floor(rng(s)*4));s.answer=[];s.revealUntil=now+2100+s.score*450;}
function setLanes(s){s.target=Math.floor(rng(s)*3);s.storm=pick(s,[0,1,2].filter(i=>i!==s.target));}
export function createAdventure(id,now=Date.now(),seed=Math.floor(Math.random()*4294967296),difficulty=1){
 const c=challenges[id];if(!c)throw Error('Ekspedisi tidak tersedia.');
 const tier=Math.min(3,Math.max(1,Math.floor(difficulty)));
 const s={id,version:1,mode:c.mode,seed:seed>>>0,started:now,deadline:now+c.duration*1000,goal:c.goal+tier-1,score:0,moves:0,lives:3,done:false,reason:'',message:'Ayo mulai!',lastInput:0,tier};
 if(id==='meadow'){s.pos=12;s.hazards=[2,8,16,22];setBerry(s);}
 if(id==='cave')setSequence(s,now);
 if(id==='lake'){s.castAt=now;s.marker=0;}
 if(id==='sky'){s.pos=1;setLanes(s);}
 return s;
}
export function advanceAdventure(s,now=Date.now()){
 if(s.mode==='arcade'&&!s.activated)return s;
 if(!s.done&&now>=s.deadline){s.done=true;s.reason='time';s.message='Waktu selesai! Hadiah dihitung dari penemuanmu.';}
 return s;
}
export function fishingPhase(s,now=Date.now()){const period=2200-(s.tier-1)*250;let p=((Math.max(0,now-s.castAt)%period)/period)*2;return p<=1?p:2-p;}
export function stepAdventure(s,input,now=Date.now()){
 advanceAdventure(s,now);if(s.done)return s;
 if(now-s.lastInput<130)return s;
 let valid=false;
 switch(s.mode){
 case 'trail':{
  const delta={up:-5,down:5,left:-1,right:1}[input];if(!delta)return s;
  if(input==='left'&&s.pos%5===0||input==='right'&&s.pos%5===4||input==='up'&&s.pos<5||input==='down'&&s.pos>=20)return s;
  const next=s.pos+delta;if(next<0||next>24)return s;valid=true;
  if(s.hazards.includes(next)){s.lives--;s.message='Aduh, semak berduri!';}else{s.pos=next;if(next===s.target){s.score++;s.message='Beri ditemukan!';setBerry(s);}else s.message='Ayo jelajahi padang embun.';}
  break;}
 case 'memory':{
  if(now<s.revealUntil||!/^gem[0-3]$/.test(input))return s;
  valid=true;const n=Number(input.slice(-1));
  if(n!==s.sequence[s.answer.length]){s.lives--;s.message='Pola berbeda, coba ingat lagi!';s.answer=[];s.revealUntil=now+1800;}
  else{s.answer.push(n);s.message='Kristal cocok!';if(s.answer.length===s.sequence.length){s.score++;s.message='Pola berhasil diselesaikan!';if(s.score<s.goal)setSequence(s,now);}}
  break;}
 case 'timing':{
  if(input!=='fish'||now-s.castAt<350||now-s.lastInput<550)return s;
  valid=true;const p=fishingPhase(s,now),width=.16-(s.tier-1)*.025;
  if(Math.abs(p-.5)<=width){s.score++;s.message='Ikan tertangkap!';}else{s.lives--;s.message='Ikan lepas! Perhatikan zona hijau.';}s.castAt=now;
  break;}
 case 'lanes':{
  if(!/^lane[0-2]$/.test(input)||now-s.lastInput<450)return s;
  valid=true;s.pos=Number(input.slice(-1));
  if(s.pos===s.target){s.score++;s.message='Bintang dikumpulkan!';}else if(s.pos===s.storm){s.lives--;s.message='Awan badai!';}else{s.message='Jalur kosong, coba lagi.';}setLanes(s);break;}
 }
 if(valid){s.moves++;s.lastInput=now;}
 if(s.score>=s.goal){s.done=true;s.reason='win';s.message='Misi berhasil! Pet hebat!';}else if(s.lives<=0){s.done=true;s.reason='lives';s.message='Pet butuh istirahat. Klaim hasil yang dikumpulkan.';}
 return s;
}
export function adventureRewards(run,zone){
 const score=Math.max(0,Math.min(run.score,run.goal)),won=run.reason==='win';
 if(!score)return {xp:0,coins:0,items:{},won:false};
 const ratio=score/run.goal;const xp=Math.round(score*6+ratio*35+run.tier*4+(won?20:0));
 const coins=Math.round(score*3+ratio*zone.coins*(won?1:.55));
 const items=Object.fromEntries(Object.entries(zone.items).map(([k,v])=>[k,Math.floor(v*ratio)]).filter(([,v])=>v>0));
 return {xp,coins,items,won};
}
