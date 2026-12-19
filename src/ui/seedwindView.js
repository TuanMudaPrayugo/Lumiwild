import {createRunner,runnerBiome,runnerCosmetics,runnerDifficulty,runnerReward,runnerScore,runnerSpeed,runnerUnlocks,habitats,RUNNER_LOOKAHEAD} from '../game/seedwind.js';
import {runnerMission} from '../engine.js';
const themes=[
 {sky1:'#8fbfa0',sky2:'#f8efc4',ground:'#71996a',dark:'#345a48',path:'#bac786',edge:'#d6dca0',leaf:'#3c7655',leaf2:'#75a064',glow:'#f7f0ae'},
 {sky1:'#64aab5',sky2:'#d9f0d6',ground:'#3d8685',dark:'#255467',path:'#a4d1c5',edge:'#c5e9db',leaf:'#26666b',leaf2:'#62a3a0',glow:'#d4fcff'},
 {sky1:'#9b82a4',sky2:'#ffc9a4',ground:'#9d8c82',dark:'#4c5269',path:'#c9a88c',edge:'#f7cfa5',leaf:'#55506d',leaf2:'#a17989',glow:'#fff0bc'},
 {sky1:'#20395b',sky2:'#918ab8',ground:'#486781',dark:'#263e59',path:'#99b5cf',edge:'#d9d8f5',leaf:'#2d506e',leaf2:'#7091ac',glow:'#f1e3ff'}
];
const preview=createRunner(24321);
export function runnerBanner(s){const r=s.runnerRun;return '<section class="seedwind-banner"><div class="seedwind-banner-art" aria-hidden="true"><i></i><i></i><i></i><span>✿</span><b>✦</b></div><div><span class="runner-kicker">PERMAINAN BARU · ENDLESS RUNNER</span><h2>Seedwind Courier</h2><p>Berlarilah di jalan yang hidup. Kumpulkan benih cahaya dan pulihkan taman-taman yang kehilangan warna.</p><button class="primary" data-page="runner">'+(r?(r.done?'Klaim hasil':'Lanjutkan perjalanan'):'Jelajahi Seedwind')+' →</button></div></section>';}
function esc(n){return String(n).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const swipeGuide='<div class="runner-gesture-guide"><div><span>← →</span><b>Pindah jalur</b></div><div><span>↑</span><b>Lompat</b></div><div><span>↓</span><b>Meluncur</b></div></div>';
function runnerLobby(s,online){
 const mission=runnerMission(s),pct=Math.min(100,mission.progress/mission.target*100),unlocked=runnerUnlocks(s.runnerRecord),style=s.runnerStyle||{board:'leaf',outfit:'none'};
 const cosmetics=category=>runnerCosmetics[category].map(x=>{const open=unlocked[category].includes(x.id),selected=style[category]===x.id;return '<button class="runner-cosmetic '+(selected?'selected':'')+'" data-do="runnerCosmetic" data-category="'+category+'" data-value="'+x.id+'" '+(open?'':'disabled')+'><span>'+x.icon+'</span><b>'+x.name+'</b><small>'+(open?(selected?'Dipakai':'Pilih'):'Buka: '+(x.distance?x.distance+' m':x.groves?x.groves+' taman':x.score+' skor'))+'</small></button>';}).join('');
 const board=online?.data?.players||[];
 return '<div class="runner-lobby-grid"><div class="runner-dialog runner-lobby-main"><div class="runner-result-mark">✿</div><h1>Seedwind Courier</h1><p>Kumpulkan hadiah, gunakan magnet, dan bertahan di lintasan yang mengikuti cuaca serta waktu lokasimu.</p>'+swipeGuide+'<section class="runner-daily"><div><b>Misi jarak hari ini</b><span>'+Math.min(mission.progress,mission.target)+' / '+mission.target+' m</span></div><div class="track"><i style="width:'+pct+'%"></i></div>'+(mission.claimed?'<small>✓ Hadiah sudah diklaim</small>':mission.progress>=mission.target?'<button class="primary" data-type="runnerDailyClaim">Klaim 75 koin + 1 💎</button>':'<small>Selesaikan dalam satu kali perjalanan.</small>')+'</section><button class="primary full runner-play" data-type="runnerStart">▶ &nbsp; Mulai lari</button><small>Swipe pendek dan cepat di seluruh arena.</small><div class="runner-intro-record">Rekor '+Number(s.runnerRecord?.score||0)+' ✦ · '+Number(s.runnerRecord?.distance||0)+' m</div></div><aside class="runner-lobby-side"><section><div class="runner-panel-title"><h2>Gaya pet</h2><span>Terbuka dari pencapaian</span></div><h3>Papan luncur</h3><div class="runner-cosmetics">'+cosmetics('board')+'</div><h3>Aksesori</h3><div class="runner-cosmetics">'+cosmetics('outfit')+'</div></section><section><div class="runner-panel-title"><h2>Peringkat teman</h2><button data-do="runnerBoard" aria-label="Segarkan peringkat">↻</button></div>'+(online?.loading?'<p>Memuat peringkat…</p>':online?.error?'<p>'+esc(online.error)+'</p>':!online?.user?'<p>Masuk akun untuk melihat peringkat mingguan bersama teman.</p><button class="secondary full" data-do="account">Masuk akun</button>':board.length?'<ol class="runner-ranking">'+board.map((p,i)=>'<li class="'+(p.me?'me':'')+'"><span>'+(i+1)+'</span><b>'+esc(p.name)+'</b><small>'+Number(p.score)+' skor · '+Number(p.distance)+' m</small></li>').join('')+'</ol>':'<p>Belum ada skor minggu ini.</p>')+'</section></aside></div>';
}
export function runnerPage(s,online={}){
 const r=s.runnerRun,rec=s.runnerRecord||{},biome=habitats[runnerBiome(r||preview)].name,done=r?.done,paused=r?.paused,active=r&&!done&&!paused;
 const reward=done?runnerReward(r):null;
 const over=done?'<div class="runner-overlay"><div class="runner-dialog"><div class="runner-result-mark">✿</div><h2>Perjalanan selesai</h2><p>'+esc(r.message)+'</p><div class="runner-result-grid"><div><strong>'+Math.floor(r.distance)+' m</strong><small>Jarak</small></div><div><strong>'+r.groves+'</strong><small>Taman pulih</small></div><div><strong>+'+reward.xp+'</strong><small>XP pet</small></div><div><strong>+'+reward.coins+'</strong><small>Koin</small></div></div><p>🌱 +'+reward.seeds+' benih · 💎 +'+reward.diamonds+' berlian · Skor '+runnerScore(r)+'</p><button class="primary full" data-type="runnerClaim">Klaim hadiah & kembali</button></div></div>':
 paused?'<div class="runner-overlay"><div class="runner-dialog"><h2>Jeda perjalanan</h2><p>Pet menunggu kamu. Jarak dan hasilmu tetap tersimpan.</p><button class="primary full" data-type="runnerResume">Lanjutkan lari</button><button class="secondary full" data-type="runnerFinish">Pulang & lihat hasil</button>'+swipeGuide+'</div></div>':
 !r?'<div class="runner-overlay intro">'+runnerLobby(s,online)+'</div>':'';
 const difficulty=runnerDifficulty(r||preview);
 return '<section class="runner-game" aria-label="Arena Seedwind Courier"><div class="runner-screen"><canvas id="seedwind-canvas" width="900" height="510" tabindex="0" aria-label="Seedwind Courier. Swipe kiri dan kanan untuk pindah jalur, atas untuk lompat, bawah untuk meluncur. Dapat menggunakan tombol panah atau WASD."></canvas><div class="runner-top"><button class="runner-icon runner-back" data-page="explore" aria-label="Kembali ke ekspedisi">←</button><div class="runner-title"><b>Seedwind</b><span data-run-biome>'+esc(biome)+'</span></div><div class="runner-top-actions">'+(active?'<button class="runner-icon" data-type="runnerPause" aria-label="Jeda">Ⅱ</button>':'')+'<button class="runner-icon runner-fullscreen" data-do="runnerFullscreen" aria-label="Layar penuh">⛶</button></div></div><div class="runner-hud"><div class="runner-hud-score"><small>SKOR</small><b data-run-score>'+runnerScore(r||preview)+'</b></div><div><small>JARAK</small><b data-run-distance>'+Math.floor(r?.distance||0)+' m</b></div><div><small>BENIH</small><b data-run-carried>'+Number(r?.carried||0)+' / 3</b></div><div><small>TAMAN</small><b data-run-groves>'+Number(r?.groves||0)+'</b></div><div class="runner-hearts"><small>PELINDUNG</small><b data-run-lives>'+('♥'.repeat(Math.max(0,r?.lives??3)))+('♡'.repeat(3-(r?.lives??3)))+'</b></div></div><div class="runner-pickups"><span>🪙 <b data-run-coins>'+Number(r?.runCoins||0)+'</b></span><span>💎 <b data-run-diamonds>'+Number(r?.diamonds||0)+'</b></span><span data-run-magnet '+((r?.magnet||0)>0?'':'hidden')+'>🧲 <b>'+Math.ceil(r?.magnet||0)+'</b>s</span></div><div class="runner-speed"><b data-run-difficulty>'+esc(difficulty.name)+'</b> · <span data-run-speed>'+runnerSpeed(r||preview).toFixed(1)+' m/s</span></div><div class="runner-feedback" data-run-message>'+esc(r?.message||'')+'</div><div class="runner-bottom"><div class="runner-energy"><span>Angin peri <b data-run-glide-text>'+Math.round((r?.glide??1)*100)+'%</b></span><div class="track"><i data-run-glide style="width:'+((r?.glide??1)*100)+'%"></i></div></div>'+(active?'<div class="runner-control-group"><button type="button" data-run-dir="left" aria-label="Pindah kiri">←</button><button type="button" data-run-dir="jump" aria-label="Lompat">↑</button><button type="button" data-run-dir="slide" aria-label="Meluncur">↓</button><button type="button" data-run-dir="right" aria-label="Pindah kanan">→</button></div><button class="runner-home-button" data-type="runnerFinish">Pulang</button>':'')+'</div>'+over+'</div></section>';
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const hash=n=>{const v=Math.sin(n*78.233+12.9898)*43758.5453;return v-Math.floor(v);};
function oval(c,x,y,rx,ry,color,stroke){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
function poly(c,points,color,stroke){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.4;c.stroke();}}
function star(c,x,y,r,color){const points=Array.from({length:8},(_,i)=>{let a=i*Math.PI/4-Math.PI/2,d=i%2?r*.3:r;return[x+Math.cos(a)*d,y+Math.sin(a)*d]});poly(c,points,color);}
function leaf(c,x,y,size,color,angle=0){c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(0,size*.6);c.quadraticCurveTo(-size*.8,-size*.35,0,-size);c.quadraticCurveTo(size*.8,-size*.35,0,size*.6);c.fillStyle=color;c.fill();c.strokeStyle='#ffffff80';c.lineWidth=Math.max(1,size*.09);c.beginPath();c.moveTo(0,size*.48);c.lineTo(0,-size*.65);c.stroke();c.restore();}
function projection(s,z,x,W,H){
 const depth=clamp(z/RUNNER_LOOKAHEAD,0,1),p=Math.pow(1-depth,1.78),horizon=H*.24,ground=H*.79;
 const curve=(Math.sin((s.distance+z)/37)-Math.sin(s.distance/37))*W*.11*Math.sqrt(p);
 const mid=W*.5+curve,half=mix(W*.04,W*.43,p);
 return {x:mid+x*half,y:mix(horizon,ground,p),p,scale:(.07+.93*p)*Math.min(W/580,H/500),mid,half};
}
function sceneSky(c,W,H,t,s){
 const g=c.createLinearGradient(0,0,0,H*.8);g.addColorStop(0,t.sky1);g.addColorStop(.62,t.sky2);g.addColorStop(1,t.ground);c.fillStyle=g;c.fillRect(0,0,W,H);
 const sx=W*.76,sy=H*.11,R=W*.052;let halo=c.createRadialGradient(sx,sy,R*.25,sx,sy,R*2.6);halo.addColorStop(0,t.glow+'b5');halo.addColorStop(1,t.glow+'00');oval(c,sx,sy,R*2.6,R*2.6,halo);oval(c,sx,sy,R,R,t.glow);
 for(let j=0;j<3;j++){const pts=[[0,H*.33]];for(let k=0;k<=24;k++){const x=k*W/24,y=H*(.19+j*.041)+Math.sin(k*.62+j*2)*H*.029+Math.cos(k*1.11+j)*H*.019;pts.push([x,y]);}pts.push([W,H*.39],[0,H*.39]);poly(c,pts,[t.leaf2+'55',t.dark+'55',t.dark+'bb'][j]);}
 for(let i=0;i<16;i++){const x=((i*79+19+s.distance*-.14)%W+W)%W,y=H*(.055+hash(i+7)*.16);star(c,x,y,1.8+hash(i)*2.4,t.glow+'aa');}
 if(s.environment?.moment==='sunset'){c.fillStyle='#f08b5740';c.fillRect(0,0,W,H);}
 if(s.environment?.moment==='night'){c.fillStyle='#0c183b78';c.fillRect(0,0,W,H);for(let i=0;i<26;i++)star(c,hash(i+31)*W,hash(i+77)*H*.42,1+hash(i)*2,'#fff7c9');}
 if(['rain','storm','snow'].includes(s.environment?.weather)){c.save();c.globalAlpha=s.environment.weather==='storm'?.72:.48;c.strokeStyle=s.environment.weather==='snow'?'#ffffff':'#bce8ff';c.lineWidth=s.environment.weather==='snow'?3:1.5;for(let i=0;i<45;i++){const x=(hash(i+5)*W+s.elapsed*(s.environment.weather==='snow'?18:150)*(i%3+1))%W,y=(hash(i+55)*H+s.elapsed*(s.environment.weather==='snow'?30:260))%H;c.beginPath();c.moveTo(x,y);c.lineTo(x+(s.environment.weather==='snow'?2:-8),y+(s.environment.weather==='snow'?2:22));c.stroke();}c.restore();}
}
function path(c,s,t,W,H){
 c.fillStyle=t.ground;c.fillRect(0,H*.24,W,H*.76);
 // Mossy terrain, curved trail and rhythm of textured stone bands.
 for(let z=120;z>=0;z-=3){
  const a=projection(s,z,-1,W,H),b=projection(s,z,1,W,H),d=projection(s,Math.max(0,z-3),-1,W,H),e=projection(s,Math.max(0,z-3),1,W,H);
  let i=Math.floor((s.distance+z)/5);const dark=i%2===0;
  poly(c,[[0,a.y],[W,a.y],[W,d.y+1],[0,d.y+1]],dark?t.ground:t.leaf2);
  poly(c,[[a.x,a.y],[b.x,b.y],[e.x,d.y+1],[d.x,d.y+1]],dark?t.path:t.path+'ec');
  const border=a.half*.023,border2=d.half*.023;
  poly(c,[[a.x-border,a.y],[a.x+border,a.y],[d.x+border2,d.y+1],[d.x-border2,d.y+1]],t.edge);
  poly(c,[[b.x-border,a.y],[b.x+border,a.y],[e.x+border2,d.y+1],[e.x-border2,d.y+1]],t.edge);
  if(i%3===0&&z<108){for(const lane of [-.66,0,.66]){const p=projection(s,z,lane,W,H);oval(c,p.x,p.y,10*p.scale+1,3*p.scale+1,t.edge+'88');}const p=projection(s,z,1.13,W,H);oval(c,p.x,p.y,13*p.scale,4*p.scale,t.dark+'40');}
 }
 // Near grass around the player.
 c.fillStyle=t.ground;c.fillRect(0,H*.79,W,H*.21);const near=projection(s,0,0,W,H);poly(c,[[near.x-near.half,near.y],[near.x+near.half,near.y],[W,H],[0,H]],t.path);
}
function drawTree(c,p,t,n,side){const {x,y,scale}=p,h=(105+hash(n)*82)*scale,w=h*.46;c.save();oval(c,x,y,w*.7,h*.09,t.dark+'45');poly(c,[[x-w*.11,y],[x+w*.13,y],[x+w*.04,y-h*.83],[x-w*.06,y-h*.83]],'#766447');const xoff=side*hash(n+2)*w*.15;oval(c,x+xoff,y-h*.78,w*.52,h*.36,t.dark);oval(c,x-w*.14+xoff,y-h*.88,w*.47,h*.31,t.leaf);oval(c,x+w*.22+xoff,y-h*.72,w*.39,h*.25,t.leaf2);for(let i=0;i<3;i++)oval(c,x+(hash(n+i*4)-.5)*w*.6,y-h*(.66+hash(i+n+12)*.30),2.5*scale,3.7*scale,t.glow+'b0');c.restore();}
function drawObject(c,o,p,t,s){
 const {x,y,scale}=p,k=scale,glow=t.glow;
 if(o.kind==='seed'){const sy=y-(o.air?63:32)*k+Math.sin(s.elapsed*5+o.at)*4*k;const g=c.createRadialGradient(x,sy,1,x,sy,30*k+1);g.addColorStop(0,'#fff9bfad');g.addColorStop(1,'#fff9bf00');oval(c,x,sy,30*k,30*k,g);oval(c,x,sy,13*k,16*k,'#f6d46b','#ffefb6');leaf(c,x,sy,10*k,'#fff8bd',.45);star(c,x+16*k,sy-11*k,5*k,glow);}
 if(o.kind==='coin'){const cy=y-31*k+Math.sin(s.elapsed*7+o.at)*3*k;oval(c,x,cy,13*k,16*k,'#f1bd3e','#fff1a2');oval(c,x,cy,7*k,10*k,'#ffd968');c.fillStyle='#9b6d20';c.textAlign='center';c.font='bold '+Math.max(7,12*k)+'px sans-serif';c.fillText('✦',x,cy+4*k);}
 if(o.kind==='diamond'){const dy=y-(o.air?66:36)*k+Math.sin(s.elapsed*6+o.at)*4*k;const g=c.createRadialGradient(x,dy,2,x,dy,34*k);g.addColorStop(0,'#bff7ffbb');g.addColorStop(1,'#67dfff00');oval(c,x,dy,34*k,34*k,g);poly(c,[[x,dy-18*k],[x+15*k,dy-5*k],[x,dy+20*k],[x-15*k,dy-5*k]],'#55d9f4','#e8fdff');star(c,x+17*k,dy-17*k,6*k,'#ffffff');}
 if(o.kind==='shield'){const sy=y-38*k+Math.sin(s.elapsed*5+o.at)*3*k;const g=c.createRadialGradient(x,sy,2,x,sy,32*k);g.addColorStop(0,'#c8fff2bb');g.addColorStop(1,'#8affcf00');oval(c,x,sy,31*k,31*k,g);poly(c,[[x,sy-18*k],[x+16*k,sy-10*k],[x+11*k,sy+11*k],[x,sy+20*k],[x-11*k,sy+11*k],[x-16*k,sy-10*k]],'#7ad8ad','#edfff3');c.fillStyle='#245e4a';c.textAlign='center';c.font='bold '+Math.max(9,17*k)+'px sans-serif';c.fillText('♥',x,sy+6*k);}
 if(o.kind==='magnet'){const my=y-39*k+Math.sin(s.elapsed*6+o.at)*4*k;c.save();c.strokeStyle='#f7e7a1';c.lineWidth=8*k;c.beginPath();c.arc(x,my,18*k,.05*Math.PI,.95*Math.PI,true);c.stroke();c.strokeStyle='#d45b62';c.lineWidth=9*k;c.beginPath();c.moveTo(x-18*k,my);c.lineTo(x-18*k,my+12*k);c.moveTo(x+18*k,my);c.lineTo(x+18*k,my+12*k);c.stroke();c.restore();star(c,x,my-24*k,7*k,'#fff9ba');}
 if(o.kind==='grove'){const rx=44*k,ry=13*k;oval(c,x,y,rx*1.30,ry*1.55,'#4f987b6b');oval(c,x,y,rx,ry,'#a9dd965f','#eff9c1');for(let i=0;i<7;i++){const a=i*Math.PI*2/7+s.elapsed*.7,xx=x+Math.cos(a)*rx,yy=y+Math.sin(a)*ry;oval(c,xx,yy-4*k,5*k,5*k,'#f8efa4');}star(c,x,y-34*k,18*k,'#eefcbe');c.save();c.fillStyle='#244c3b';c.font=Math.max(8,13*k)+'px sans-serif';c.textAlign='center';c.fillText('3 BENIH',x,y-58*k);c.restore();}
 if(o.kind==='root'){const w=80*k;oval(c,x,y,w*.6,12*k,'#243a2e48');c.save();c.lineCap='round';c.strokeStyle='#735743';c.lineWidth=14*k;c.beginPath();c.moveTo(x-w/2,y);c.quadraticCurveTo(x,y-34*k,x+w/2,y-4*k);c.stroke();c.strokeStyle='#b59763';c.lineWidth=5*k;c.stroke();leaf(c,x-w*.3,y-14*k,8*k,'#bda66b',-.6);c.restore();}
 if(o.kind==='bramble'){oval(c,x,y,51*k,18*k,'#283d2d61');for(let i=0;i<7;i++){const dx=(i-3)*12*k,hh=(30+hash(i+o.at)*27)*k;poly(c,[[x+dx-9*k,y],[x+dx,y-hh],[x+dx+9*k,y]],i%2?'#914c57':'#583f52');}oval(c,x,y-4*k,48*k,10*k,'#754d59');}
 if(o.kind==='branch'){const w=58*k,h=66*k;oval(c,x,y,w,12*k,'#23352e58');c.lineCap='round';c.strokeStyle='#5c4939';c.lineWidth=12*k;c.beginPath();c.moveTo(x-w*.82,y);c.lineTo(x-w*.74,y-h);c.quadraticCurveTo(x,y-h*1.34,x+w*.74,y-h);c.lineTo(x+w*.82,y);c.stroke();c.strokeStyle='#9b7954';c.lineWidth=4*k;c.stroke();for(let i=0;i<5;i++)leaf(c,x+(i-2)*22*k,y-h*1.03,24*k,t.leaf2,(i-2)*.4);c.fillStyle='#fdf2bb';c.textAlign='center';c.font='bold '+Math.max(9,18*k)+'px sans-serif';c.fillText('↓',x,y-h*.37);}
 if(o.kind==='puddle'){oval(c,x,y,50*k,12*k,'#4f9fc79c','#c9f2ff');for(let i=0;i<3;i++)oval(c,x+(i-1)*18*k,y-3*k,4*k,2*k,'#e8fbff');}
 if(o.kind==='snowdrift'){oval(c,x,y,50*k,15*k,'#dff5ef','#ffffff');oval(c,x-15*k,y-10*k,25*k,14*k,'#f5ffff');}
 if(o.kind==='wind'){c.save();c.strokeStyle='#d5faf2';c.lineWidth=3*k;c.globalAlpha=.8;for(let i=0;i<3;i++){c.beginPath();c.ellipse(x,y-13*k-i*10*k,35*k-i*6*k,11*k,Math.sin(s.elapsed*2)*.25,.2,Math.PI*1.7);c.stroke();}c.restore();star(c,x,y-50*k,11*k,'#d6ffff');}
}
function pet(c,s,kind,W,H){
 const p=projection(s,0,s.x,W,H),k=Math.min(W/580,H/500),bob=Math.sin(s.elapsed*20)*2*k,dy=s.height*70*k,x=p.x,y=p.y-21*k-dy+bob;
 const [body,outline,belly]=({moss:['#c7d98f','#456c48','#f4f1c2'],ember:['#f1b57a','#a65f46','#fff0bb'],aqua:['#99d9df','#397d89','#e6fff0']})[kind]||['#c7d98f','#456c48','#f4f1c2'];
 c.save();if(s.invulnerable>0&&Math.floor(s.elapsed*14)%2)c.globalAlpha=.55;
 oval(c,x,p.y+6*k,(34-s.height*8)*k,10*k,'#152e3360');c.translate(x,y);if(s.style?.board==='moon')oval(c,0,24*k,38*k,7*k,'#d9d5f6','#fff7c7');else if(s.style?.board==='aurora'){const bg=c.createLinearGradient(-35*k,0,35*k,0);bg.addColorStop(0,'#83d8c9');bg.addColorStop(.5,'#ffe08f');bg.addColorStop(1,'#d798dc');oval(c,0,24*k,40*k,8*k,bg,'#fff7d6');}else oval(c,0,24*k,36*k,7*k,'#77a968','#dff0a6');if(s.slide>0){c.translate(0,12*k);c.scale(1.13,.48);}
 const wing=s.height>0&&s.jumpHeld&&s.vy<0&&s.glide>0;
 if(wing){leaf(c,-35*k,-9*k,27*k,'#f4ecc0',-1.2);leaf(c,35*k,-9*k,27*k,'#f4ecc0',1.2);}
 oval(c,-15*k,-35*k,12*k,20*k,outline);oval(c,15*k,-35*k,12*k,20*k,outline);oval(c,-15*k,-35*k,9*k,16*k,body);oval(c,15*k,-35*k,9*k,16*k,body);
 oval(c,-15*k,15*k+Math.sin(s.elapsed*17)*3*k,12*k,8*k,outline);oval(c,15*k,15*k-Math.sin(s.elapsed*17)*3*k,12*k,8*k,outline);
 oval(c,0,-7*k,30*k,29*k,outline);oval(c,0,-8*k,27*k,26*k,body);oval(c,0,6*k,15*k,10*k,belly);oval(c,-13*k,-10*k,5*k,3*k,'#f5ba9a');oval(c,13*k,-10*k,5*k,3*k,'#f5ba9a');
 // Agent's original pet face remains visible while moving (a floating guardian).
 oval(c,-9*k,-15*k,3.8*k,5*k,'#28473b');oval(c,9*k,-15*k,3.8*k,5*k,'#28473b');oval(c,-8*k,-17*k,1.5*k,1.5*k,'#fff');oval(c,10*k,-17*k,1.5*k,1.5*k,'#fff');c.strokeStyle=outline;c.lineWidth=2*k;c.beginPath();c.arc(0,-6*k,4*k,0,Math.PI);c.stroke();leaf(c,0,-41*k,16*k,outline,.3);
 if(s.style?.outfit==='scarf'){c.fillStyle='#d35e67';c.fillRect(-22*k,4*k,44*k,7*k);poly(c,[[15*k,8*k],[34*k,15*k],[15*k,18*k]],'#e77a78');}if(s.style?.outfit==='crown')poly(c,[[-14*k,-39*k],[-10*k,-56*k],[0,-47*k],[10*k,-57*k],[15*k,-39*k]],'#f5cf52','#fff0a2');
 if(s.slide>0){for(let i=0;i<4;i++)oval(c,(i-1.5)*20*k,20*k+i*3,4*k,2*k,'#f8ecc5af');}if(s.boost>0){for(let i=0;i<5;i++)star(c,(hash(i+s.distance*.01)-.5)*78*k,20*k+(i%2)*17*k,5*k,'#fff0b5');}
 c.restore();
}
export function drawSeedwind(canvas,state,kind){
 if(!canvas)return;const cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;
 const density=Math.min(window.devicePixelRatio||1,1.75,1500/Math.max(cw,ch)),W=Math.max(1,Math.round(cw*density)),H=Math.max(1,Math.round(ch*density));
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
 const c=canvas.getContext('2d');if(!c)return;const s=state||preview,t=themes[runnerBiome(s)];sceneSky(c,W,H,t,s);path(c,s,t,W,H);
 const props=[];for(let m=Math.floor((s.distance+RUNNER_LOOKAHEAD)/9);m>=Math.ceil(s.distance/9);m--){const z=m*9-s.distance;if(z<0||z>RUNNER_LOOKAHEAD)continue;for(const side of [-1,1]){const x=side*(1.10+hash(m+side)*.48);props.push({z,x,n:m*2+side,side,tree:true});}}
 for(const o of s.objects||[]){const z=o.at-s.distance;if(z>=0&&z<=RUNNER_LOOKAHEAD)props.push({...o,z});}
 props.sort((a,b)=>b.z-a.z).forEach(o=>{const p=projection(s,o.z,o.x,W,H);if(p.x<-120||p.x>W+120)return;if(o.tree){drawTree(c,p,t,o.n,o.side);for(let j=0;j<3;j++){const xx=p.x+(hash(o.n+j*11)-.5)*36*p.scale, yy=p.y+(hash(o.n+j*7)-.5)*12*p.scale;oval(c,xx,yy,9*p.scale,4*p.scale,t.dark);star(c,xx,yy-6*p.scale,4*p.scale,t.glow);}}else drawObject(c,o,p,t,s);});
 pet(c,s,kind,W,H);
 const vignette=c.createLinearGradient(0,0,0,H);vignette.addColorStop(0,'#091f3657');vignette.addColorStop(.22,'#00000000');vignette.addColorStop(.80,'#00000000');vignette.addColorStop(1,'#142e2f66');c.fillStyle=vignette;c.fillRect(0,0,W,H);
}
