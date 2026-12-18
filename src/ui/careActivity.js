import {carePlans,newCare,careStep,nextTrick} from '../game/careActivity.js';
import {items} from '../engine.js';

const arrows={left:'←',right:'→',jump:'↑'};
export function careRoom(kind,petMarkup,weather){
 const p=carePlans[kind],theme={bath:'bath',feed:'kitchen',play:'playroom'}[kind];
 return '<section class="room-stage room-'+theme+' care-room">'+
 '<div class="room-toolbar"><span class="room-label">'+p.title+'</span><span class="room-weather">'+weather+'</span><div><button data-do="roomShop">🛍️ Toko</button><button data-page="friends">👥 Teman</button><button data-page="journal">📖 Kenangan</button></div></div>'+
 '<button class="room-arrow prev" data-room-step="-1" aria-label="Ruang sebelumnya">‹</button><button class="room-arrow next" data-room-step="1" aria-label="Ruang berikutnya">›</button>'+
 careMarkup(kind,petMarkup)+
 (kind==='play'?'<div class="care-room-links"><button data-page="games">🎮 Game Center</button><button data-page="explore">✧ Ekspedisi</button><button data-page="dashboard">Aktivitas & misi</button></div>':'')+'</section>';
}
export function careMarkup(kind,petMarkup){
 return '<div class="care-activity" data-care-kind="'+kind+'"><div class="care-speech" role="status"></div>'+
 '<div class="care-target" tabindex="0" role="button" aria-label="Interaksi dengan pet"><div class="care-pet-art">'+petMarkup+'</div><div class="care-particles" aria-hidden="true"></div></div>'+
 '<div class="care-tray"><div class="care-hint"></div><div class="care-tools"></div><div class="care-meter"><i></i></div></div></div>';
}
export function mountCare(root,state,onFinish){
 if(!root)return ()=>{};
 const kind=root.dataset.careKind,plan=carePlans[kind],target=root.querySelector('.care-target'),
 tools=root.querySelector('.care-tools'),speech=root.querySelector('.care-speech'),
 hint=root.querySelector('.care-hint'),meter=root.querySelector('.care-meter i'),particles=root.querySelector('.care-particles');
 if(state.sleeping||state.expedition){
  speech.textContent=state.sleeping?'Pet sedang tidur.':'Pet sedang berpetualang.';
  hint.textContent=state.sleeping?'Nyalakan lampu untuk membangunkan.':'Selesaikan ekspedisi terlebih dahulu.';
  tools.innerHTML='<button data-page="'+(state.sleeping?'bedroom':'explore')+'">Buka '+(state.sleeping?'kamar tidur':'ekspedisi')+'</button>';
  return ()=>{};
 }
 let s=newCare(kind),pointer=null,last=null,distance=0,finished=false,timeout=null,ghost=null;
 const foods=Object.entries(items).filter(([k,v])=>['berry','soup'].includes(k)||v.category==='food').filter(([k])=>(state.bag[k]||0)>0);
 const button=(id,label)=>'<button type="button" data-care-tool="'+id+'">'+label+'</button>';
 const eventButton=(id,label)=>'<button type="button" data-care-event="'+id+'">'+label+'</button>';
 function draw(){
  root.dataset.phase=kind==='bath'?(s.phase?'rinse':'soap'):kind;
  root.dataset.selected=s.selected||'';
  root.dataset.progress=String(s.progress);
  meter.style.width=(s.done?100:s.progress/(kind==='bath'?100:plan.target)*100)+'%';
  speech.textContent=finished?'Asyik! Terima kasih ✨':kind==='train'?'Ikuti '+arrows[nextTrick(s)]+' · '+s.progress+'/'+plan.target:kind==='bath'?(s.phase?'Sudah berbusa! Ayo bilas 🚿':s.progress?'Busa lembut! 🫧':'Ayo mandi busa!'):kind==='feed'?(s.progress?'Nyam nyam!':'Aku lapar!'):kind==='play'?'Ayo bermain!':kind==='walk'?'Ayo jalan-jalan!':kind==='talk'?'Aku mendengarkan!':'Elus aku ya! 💕';
  hint.textContent=finished?'Selesai!':plan.hint;
  if(kind==='bath'){
   tools.innerHTML=button('soap','🧼 Sabun ×'+(state.bag.soap||0))+button('water','🚿 Bilas air')+eventButton('rub',s.phase?'Bilas':'Gosok');
   if(!(state.bag.soap>0))hint.textContent='Sabun habis. Beli sabun di Tas & toko.';
  }else if(kind==='feed'){
   tools.innerHTML=foods.map(([k,v])=>button(k,v.icon+' '+v.name+' ×'+state.bag[k])).join('')+eventButton('target','Suapi');
   if(!foods.length)hint.textContent='Makanan habis. Beli di Tas & toko.';
  }else if(kind==='play')tools.innerHTML=button('ball','⚽ Bola')+eventButton('target','Lempar bola');
  else if(kind==='walk'||kind==='train')tools.innerHTML=eventButton('left','← Kiri')+eventButton('jump','↑ Lompat')+eventButton('right','→ Kanan');
  else if(kind==='talk')tools.innerHTML=eventButton('reply','💬 Halo!')+eventButton('reply','💛 Kamu hebat!');
  else tools.innerHTML=eventButton('rub','💕 Elus');
  tools.querySelectorAll('[data-care-tool]').forEach(b=>b.classList.toggle('chosen',b.dataset.careTool===s.selected));
  if(kind==='bath'){
   particles.innerHTML=Array.from({length:Math.ceil((s.phase?100-s.progress:s.progress)/8)},(_,i)=>'<i style="--x:'+((i*29+17)%72+14)+'%;--y:'+((i*23+19)%51+23)+'%;--size:'+(13+i%4*4)+'px"></i>').join('');
  }
 }
 function flash(){
  const icon={pet:'💕',feed:'🍽️',play:'⚽',walk:'🐾',train:'✨',talk:'💬'}[kind];
  if(icon){const pop=document.createElement('i');pop.className='care-pop';pop.textContent=icon;particles.append(pop);setTimeout(()=>pop.remove(),700);}

  target.classList.remove('care-hit');void target.offsetWidth;target.classList.add('care-hit');
 }
 function apply(event,amount=1){
  if(finished)return;
  if(kind==='bath'&&((s.selected==='soap'&&!(state.bag.soap>0))||(!s.phase&&s.selected==='water')))return;
  if(kind==='feed'&&!foods.some(([k])=>k===s.selected))return;
  s=careStep(s,event,amount);flash();draw();
  if(s.done){
   finished=true;root.classList.add('care-finished');draw();
   const arg=kind==='feed'?s.selected:undefined;
   timeout=setTimeout(()=>onFinish(kind,arg),650);
  }
 }
 function click(e){
  const b=e.target.closest('[data-care-tool],[data-care-event]');if(!b)return;
  if(b.dataset.careTool){
   const id=b.dataset.careTool;
   if(kind==='bath'&&((id==='soap'&&(!state.bag.soap||s.phase))||(id==='water'&&!s.phase)))return;
   s=careStep(s,'select',id);draw();
  }else apply(b.dataset.careEvent,kind==='bath'||kind==='pet'?20:1);
 }
 function inside(x,y){const r=target.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;}
 function down(e){
  if(e.button!==0||finished)return;
  const tool=e.target.closest('[data-care-tool]'),onTarget=!!e.target.closest('.care-target');
  if(!tool&&!onTarget)return;
  if(tool){
   const id=tool.dataset.careTool;
   if(kind==='bath'&&((id==='soap'&&(!state.bag.soap||s.phase))||(id==='water'&&!s.phase)))return;
   s=careStep(s,'select',id);draw();
  }
  if(!['bath','feed','play','pet','walk'].includes(kind))return;
  e.preventDefault();pointer=e.pointerId;last={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};distance=0;
  root.setPointerCapture?.(e.pointerId);
  if(tool){ghost=document.createElement('span');ghost.className='care-drag-ghost';ghost.textContent=items[s.selected]?.icon||({soap:'🧼',water:'🚿',ball:'⚽'}[s.selected]||'');document.body.append(ghost);ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';}
  if(onTarget&&(kind==='bath'||kind==='pet'))apply('rub',20);
 }
 function move(e){
  if(pointer!==e.pointerId||!last)return;
  if(ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';}
  const dx=e.clientX-last.x,dy=e.clientY-last.y;
  distance+=Math.hypot(dx,dy);last.x=e.clientX;last.y=e.clientY;
  if((kind==='bath'||kind==='pet')&&inside(e.clientX,e.clientY)&&distance>=18){
   const steps=Math.min(5,Math.floor(distance/18));distance=0;apply('rub',steps*10);
  }
 }
 function up(e){
  if(pointer!==e.pointerId||!last)return;
  const dx=e.clientX-last.startX,dy=e.clientY-last.startY;
  if(kind==='walk'&&Math.abs(dx)>22)apply(dx<0?'left':'right');
  else if((kind==='feed'||kind==='play')&&inside(e.clientX,e.clientY)&&s.selected)apply('target');
  else if((kind==='bath'||kind==='pet')&&distance<18&&inside(e.clientX,e.clientY)&&Math.hypot(dx,dy)<12){} 
  ghost?.remove();ghost=null;pointer=null;last=null;
 }
 function key(e){
  if(!root.contains(document.activeElement))return;
  const k={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump'}[e.key];
  if(k&&['walk','train'].includes(kind)){e.preventDefault();apply(k);}
  if((e.key==='Enter'||e.key===' ')&&e.target===target){e.preventDefault();apply(['bath','pet'].includes(kind)?'rub':'target',['bath','pet'].includes(kind)?20:1);}
 }
 const cancel=()=>{ghost?.remove();ghost=null;pointer=null;last=null;};
 root.addEventListener('click',click);root.addEventListener('pointerdown',down);root.addEventListener('pointermove',move);
 root.addEventListener('pointerup',up);root.addEventListener('pointercancel',cancel);root.addEventListener('keydown',key);
 draw();
 return ()=>{ghost?.remove();clearTimeout(timeout);root.removeEventListener('click',click);root.removeEventListener('pointerdown',down);root.removeEventListener('pointermove',move);root.removeEventListener('pointerup',up);root.removeEventListener('pointercancel',cancel);root.removeEventListener('keydown',key);};
}
