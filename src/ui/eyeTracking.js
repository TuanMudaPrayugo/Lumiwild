// Mouse follows hover. Touch follows the active finger until release.
let point=null,frame=0,touchId=null;
function update(){
 frame=0;
 for(const pet of document.querySelectorAll('.template-pet:not(.mini)')){
  const rect=pet.getBoundingClientRect();
  if(!rect.width||!rect.height)continue;
  const dx=point?(point.x-(rect.left+rect.width/2))/rect.width:0;
  const dy=point?(point.y-(rect.top+rect.height*.515))/rect.height:0;
  const x=Math.max(-1,Math.min(1,dx*2))*3.3;
  const y=Math.max(-1,Math.min(1,dy*2))*2.7;
  for(const pupil of pet.querySelectorAll('.tracking-pupil'))pupil.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');
 }
}
function schedule(){if(!frame)frame=requestAnimationFrame(update);}
function set(e){point={x:e.clientX,y:e.clientY};schedule();}
function reset(){point=null;touchId=null;schedule();}
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse' || e.pointerId===touchId)set(e);
},{passive:true});
document.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='mouse'){touchId=e.pointerId;set(e);}
},{passive:true});
for(const name of ['pointerup','pointercancel'])document.addEventListener(name,e=>{if(e.pointerId===touchId)reset();},{passive:true});
document.documentElement.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')reset();});
window.addEventListener('blur',reset);
