// Real-time expedition world. Pure serializable simulation, independent of canvas.
export const WIDTH=720,HEIGHT=410;
export const arcadeZones={
 meadow:{title:'Berry Trail',instruction:'Jelajahi hutan, kumpulkan 8 beri dan hindari duri bergerak.',goal:8,time:100,collect:'Beri',hazard:'Duri',speed:205},
 cave:{title:'Crystal Quest',instruction:'Temukan kristal bernomor secara berurutan, hindari kelelawar yang berpatroli.',goal:7,time:115,collect:'Kristal',hazard:'Kelelawar',speed:175},
 lake:{title:'Moonlake Swim',instruction:'Berenang mengejar ikan yang bergerak. Hindari pusaran air.',goal:7,time:110,collect:'Ikan',hazard:'Pusaran',speed:175},
 sky:{title:'Cloud Flight',instruction:'Terbang mengejar bintang yang terbawa angin, hindari awan petir.',goal:9,time:105,collect:'Bintang',hazard:'Badai',speed:235}
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const rand=s=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function spawn(s,hazard=false){
 let x,y;for(let i=0;i<20;i++){x=42+rand(s)*(WIDTH-84);y=42+rand(s)*(HEIGHT-84);if(Math.hypot(x-s.x,y-s.y)>(hazard?120:70)&&!s.hazards.some(h=>Math.hypot(x-h.x,y-h.y)<55))break;}
 let vx=0,vy=0;const a=rand(s)*Math.PI*2;
 if(hazard||s.id==='lake'||s.id==='sky'){let sp=hazard?42+15*s.tier:s.id==='sky'?57:35;vx=Math.cos(a)*sp;vy=Math.sin(a)*sp;if(s.id==='sky')vx=-Math.abs(vx)-20;}
 return {x,y,vx,vy,phase:rand(s)*6.28,order:0};
}
export function createArcade(id,now=Date.now(),seed=Math.floor(Math.random()*4294967296),tier=1){
 const z=arcadeZones[id];if(!z)throw Error('Lokasi tidak tersedia.');
 tier=clamp(Math.floor(tier)||1,1,3);
 const s={id,mode:'arcade',version:2,seed:seed>>>0,tier,activated:false,started:now,deadline:now+z.time*1000,goal:z.goal+tier-1,score:0,lives:3,moves:0,done:false,reason:'',message:'Ayo mulai bergerak!',x:WIDTH/2,y:HEIGHT/2,vx:0,vy:0,elapsed:0,hurtUntil:0,targets:[],hazards:[]};
 for(let i=0;i<3+tier;i++)s.hazards.push(spawn(s,true));for(let i=0;i<4;i++){const p=spawn(s);p.order=i+1;s.targets.push(p);}return s;
}
function bounce(o,dt){o.x+=o.vx*dt;o.y+=o.vy*dt;if(o.x<25||o.x>WIDTH-25){o.x=clamp(o.x,25,WIDTH-25);o.vx*=-1;}if(o.y<25||o.y>HEIGHT-25){o.y=clamp(o.y,25,HEIGHT-25);o.vy*=-1;}}
export function stepArcade(s,input,dt,now=Date.now()){
 if(s.done)return s;if(!s.activated){if(!input?.x&&!input?.y)return s;s.activated=true;s.started=now;s.deadline=now+arcadeZones[s.id].time*1000;}if(now>=s.deadline){s.done=true;s.reason='time';s.message='Waktu berakhir. Klaim hasil petualanganmu.';return s;}
 dt=clamp(Number(dt)||0,0,.075);if(!dt)return s;
 let dx=Number(input?.x)||0,dy=Number(input?.y)||0;const mag=Math.hypot(dx,dy);if(mag>1){dx/=mag;dy/=mag;}
 const speed=arcadeZones[s.id].speed,accel=s.id==='lake'?5:14;
 s.vx+=(dx*speed-s.vx)*Math.min(1,dt*accel);s.vy+=(dy*speed-s.vy)*Math.min(1,dt*accel);
 s.x=clamp(s.x+s.vx*dt,23,WIDTH-23);s.y=clamp(s.y+s.vy*dt,23,HEIGHT-23);s.elapsed+=dt;if(mag>.02)s.moves++;
 for(const h of s.hazards)bounce(h,dt);
 for(const t of s.targets)bounce(t,dt);
 if(s.elapsed>s.hurtUntil&&s.hazards.some(h=>dist(s,h)<30)){
  s.lives--;s.hurtUntil=s.elapsed+1.7;s.message='Hati-hati! Hindari '+arcadeZones[s.id].hazard.toLowerCase()+'.';
 }
 const nextOrder=Math.min(...s.targets.map(t=>t.order));
 const hit=s.targets.findIndex(t=>dist(s,t)<29&&(s.id!=='cave'||t.order===nextOrder));
 if(hit>=0){s.score++;s.message=arcadeZones[s.id].collect+' ditemukan! '+s.score+'/'+s.goal;const order=Math.max(...s.targets.map(t=>t.order))+1;s.targets.splice(hit,1);const p=spawn(s);p.order=order;s.targets.push(p);}
 if(s.score>=s.goal){s.done=true;s.reason='win';s.message='Misi berhasil!';}else if(s.lives<=0){s.done=true;s.reason='lives';s.message='Pet butuh istirahat. Klaim hasil yang ditemukan.';}
 return s;
}
