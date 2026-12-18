import {WIDTH,HEIGHT,arcadeZones} from '../game/arcade.js';
export function arcadeView(run,zone){
 const c=arcadeZones[run.id];
 return '<section class="panel arcade-panel" data-adventure-done="false"><div class="exp-play-head"><div><span class="exp-kicker">'+zone.icon+' '+zone.name+' · Tier '+run.tier+'</span><h2>'+c.title+'</h2></div><button class="secondary" data-do="cancelAdventure">Pulang</button></div><div class="exp-stats"><div><small>'+c.collect+'</small><b data-arcade-score>'+run.score+' / '+run.goal+'</b></div><div><small>Nyawa</small><b data-arcade-lives>'+('♥'.repeat(run.lives))+('♡'.repeat(3-run.lives))+'</b></div><div><small>Waktu</small><b data-adventure-timer>'+Math.max(0,Math.ceil((run.deadline-Date.now())/1000))+' dtk</b></div></div><div class="arcade-wrap"><canvas id="arcade-canvas" width="720" height="410" tabindex="0" aria-label="Arena '+c.title+'. Gunakan WASD, tombol panah, atau tekan dan arahkan pada arena."></canvas><div class="arcade-tip">WASD / ↑ ← ↓ → · Tahan atau geser di area permainan</div></div><div class="arcade-controls"><div class="arcade-pad"><button data-arcade-dir="up" aria-label="Gerak atas">↑</button><div><button data-arcade-dir="left" aria-label="Gerak kiri">←</button><button data-arcade-dir="down" aria-label="Gerak bawah">↓</button><button data-arcade-dir="right" aria-label="Gerak kanan">→</button></div></div><div><b data-arcade-message>'+run.message+'</b><p>'+c.instruction+'</p><small>Tekan dan tahan untuk menggerakkan pet; di HP gunakan kontrol arah atau sentuh arena.</small></div></div></section>';
}
const palette={meadow:['#b8dea0','#729e64','#c9e7ae'],cave:['#26304b','#43365f','#634f82'],lake:['#79bfd8','#225d83','#90d3e2'],sky:['#7aaad6','#c5d7ee','#f2e9db']};
function circle(c,x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
function ellipse(c,x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();}
function star(c,x,y,r,color){c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fillStyle=color;c.fill();}
function icon(c,txt,x,y,size=25){c.font=size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x,y);}
function paintPet(c,s,kind){const colors={moss:['#c8da88','#f3edbf','#547547'],ember:['#ffbd86','#fff0d1','#b66d48'],aqua:['#a4ddec','#ecfbef','#4f96af']},[body,belly,edge]=colors[kind]||colors.moss;const x=s.x,y=s.y,bob=Math.sin(s.elapsed*13)*(Math.hypot(s.vx,s.vy)>7?2:0);
 c.save();if(s.elapsed<s.hurtUntil&&Math.floor(s.elapsed*10)%2===0)c.globalAlpha=.52;ellipse(c,x,y+15,23,9,'#152c3340');c.translate(x,y+bob);circle(c,-14,-18,9,body,edge);circle(c,14,-18,9,body,edge);ellipse(c,0,0,22,20,body);ellipse(c,0,7,13,10,belly);ellipse(c,-15,17,8,5,edge);ellipse(c,15,17,8,5,edge);circle(c,-7,-4,3,'#263b31');circle(c,7,-4,3,'#263b31');circle(c,-7.7,-5,1,'white');circle(c,6.3,-5,1,'white');ellipse(c,-13,3,4,2,'#f1a78b');ellipse(c,13,3,4,2,'#f1a78b');c.beginPath();c.arc(0,3,4,0,Math.PI);c.strokeStyle=edge;c.lineWidth=1.4;c.stroke();ellipse(c,0,-24,5,9,edge);c.restore();}
export function drawArcade(canvas,s,kind){
 const c=canvas?.getContext('2d');if(!c)return;const [a,b,d]=palette[s.id];let g=c.createLinearGradient(0,0,0,HEIGHT);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,WIDTH,HEIGHT);
 // Procedurally illustrated original scenes.
 for(let i=0;i<32;i++){const x=(i*137+23)%WIDTH,y=(i*91+31)%HEIGHT,R=14+(i%5)*4;
  if(s.id==='meadow'){ellipse(c,x,y,R,R*.65,'#e5f2b32b');if(i%3===0)icon(c,'✿',x,y,15);else icon(c,'·',x,y,18);}
  if(s.id==='cave'){circle(c,x,y,R,'#bbaaf210');if(i%4===0)star(c,x,y,5,'#a0aad2');}
  if(s.id==='lake'){c.beginPath();c.ellipse(x,y,R,R*.25,0,0,Math.PI*2);c.strokeStyle='#e0f9ff50';c.lineWidth=1.5;c.stroke();}
  if(s.id==='sky'){const xx=((x-s.elapsed*(8+i%8))%WIDTH+WIDTH)%WIDTH;ellipse(c,xx,y,R*1.7,R*.5,'#ffffff55');if(i%7===0)star(c,xx,y,5,'#fff7d2');}}
 c.strokeStyle='#ffffff78';c.lineWidth=3;c.strokeRect(10,10,WIDTH-20,HEIGHT-20);
 const activeOrder=Math.min(...s.targets.map(t=>t.order));
 for(const t of s.targets){let visible=s.id!=='cave'||t.order===activeOrder;c.save();if(!visible)c.globalAlpha=.45;circle(c,t.x,t.y,22,s.id==='cave'?'#b5abef45':'#fff9d16b');if(s.id==='sky')star(c,t.x,t.y,17,'#ffe084');else icon(c,s.id==='meadow'?'🍓':s.id==='cave'?'💎':'🐟',t.x,t.y,29);if(s.id==='cave'){circle(c,t.x+16,t.y-15,10,visible?'#ffe290':'#e4e0f4');c.fillStyle='#34304a';c.font='bold 12px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(t.order),t.x+16,t.y-15);}c.restore();}
 for(const h of s.hazards){circle(c,h.x,h.y,22,'#7d354c40');icon(c,s.id==='meadow'?'🌵':s.id==='cave'?'🦇':s.id==='lake'?'🌀':'⛈️',h.x,h.y,31);}
 // Mini halo around the controlled pet.
 c.beginPath();c.arc(s.x,s.y,27,0,Math.PI*2);c.strokeStyle='#fff7bbd0';c.lineWidth=2;c.stroke();paintPet(c,s,kind);
}
