export function gardenStage(state,tool,weather){
 return '<section class="garden-stage">'+
 '<div class="room-toolbar"><span class="room-label">Kebun</span><span class="room-weather">'+weather+'</span><div><button data-do="roomShop">🛍️ Toko</button><button data-page="journal">📖 Kenangan</button></div></div>'+
 '<button class="room-arrow prev" data-room-step="-1" aria-label="Ruang sebelumnya">‹</button><button class="room-arrow next" data-room-step="1" aria-label="Ruang berikutnya">›</button>'+
 '<div class="garden-play"><div class="care-speech">Pilih alat, lalu sentuh atau seret ke petak.</div><div class="garden-beds">'+state.garden.map((g,i)=>{
  const ready=g&&g.ready<=Date.now(),pct=g?Math.min(100,Math.max(0,(Date.now()-g.planted)/(g.ready-g.planted)*100)):0;
  return '<button class="garden-bed" data-garden-plot="'+i+'" aria-label="Petak '+(i+1)+'"><span class="bed-plant">'+(ready?'🍓':g?'🌱':'·')+'</span><span class="bed-soil"></span><small '+(g&&!ready?'data-garden-timer="'+i+'"':'')+'>'+(ready?'Panen':g?'Tumbuh':'Kosong')+'</small>'+(g&&!ready?'<span class="track"><i data-garden-bar="'+i+'" style="width:'+pct+'%"></i></span>':'')+'</button>';
 }).join('')+'</div><div class="care-tray"><div class="care-tools">'+[['seed','🌱 Tanam ×'+(state.bag.seed||0)],['water','💧 Siram'],['harvest','🍓 Panen']].map(([id,n])=>'<button data-garden-tool="'+id+'" class="'+(tool===id?'chosen':'')+'">'+n+'</button>').join('')+'</div></div></div></section>';
}
export function mountGarden(root,getTool,setTool,apply){
 if(!root)return ()=>{};
 let pointer=null;
 function down(e){const b=e.target.closest('[data-garden-tool]');if(!b||e.button!==0)return;setTool(b.dataset.gardenTool);pointer=e.pointerId;root.setPointerCapture?.(pointer);root.querySelectorAll('[data-garden-tool]').forEach(x=>x.classList.toggle('chosen',x===b));}
 function up(e){if(pointer!==e.pointerId)return;pointer=null;const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-garden-plot]');if(el&&root.contains(el))apply(Number(el.dataset.gardenPlot));}
 function click(e){const t=e.target.closest('[data-garden-tool]'),p=e.target.closest('[data-garden-plot]');if(t){setTool(t.dataset.gardenTool);root.querySelectorAll('[data-garden-tool]').forEach(x=>x.classList.toggle('chosen',x===t));}else if(p)apply(Number(p.dataset.gardenPlot));}
 const cancel=()=>{pointer=null;};
 root.addEventListener('pointerdown',down);root.addEventListener('pointerup',up);root.addEventListener('pointercancel',cancel);root.addEventListener('click',click);
 return ()=>{root.removeEventListener('pointerdown',down);root.removeEventListener('pointerup',up);root.removeEventListener('pointercancel',cancel);root.removeEventListener('click',click);};
}
