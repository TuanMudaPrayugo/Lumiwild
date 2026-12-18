// Seedwind Courier: endlessly restore a living trail. No fixed lanes or copied assets.
// Serializable physics; the renderer never determines collision or awards.
export const RUNNER_LOOKAHEAD=120;
export const habitats=[
 {name:'Hutan Embun',threshold:0},
 {name:'Sungai Cahaya',threshold:3},
 {name:'Hutan Senja',threshold:7},
 {name:'Lembah Bintang',threshold:12}
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
const object=(kind,at,x,extra={})=>({kind,at,x,...extra});
export function runnerBiome(s){return habitats.reduce((i,h,n)=>s.groves>=h.threshold?n:i,0);}
function block(s,at){
 // Each block is playable: an open path, collectible trail, one obstacle, and a sanctuary.
 const side=random(s)>.5?1:-1,mid=side*(.36+random(s)*.26),opening=-mid;
 s.objects.push(object('seed',at,opening),object('seed',at+7,opening*.66),object('seed',at+14,opening*.35));
 s.objects.push(object(random(s)>.68?'bramble':'root',at+20,mid,{width:.30}));
 s.objects.push(object('seed',at+25,opening*.45),object('seed',at+32,opening*.65));
 if(s.block%2===0){s.objects.push(object('seed',at+39,0,{air:true}));s.objects.push(object('wind',at+46,opening));}
 else{s.objects.push(object('root',at+43,opening*.65,{width:.35}));s.objects.push(object('seed',at+48,-opening));}
 const grove=clamp(opening*.6,-.65,.65);
 s.objects.push(object('grove',at+60,grove,{width:.36}));
 // A second challenge beyond the sanctuary; never fully blocks the lane.
 if(s.block>2)s.objects.push(object('bramble',at+72,-grove,{width:.4}));
 s.block++;
}
function fill(s){while(s.nextBlock<s.distance+RUNNER_LOOKAHEAD){block(s,s.nextBlock);s.nextBlock+=82;}}
export function createRunner(seed=Math.floor(Math.random()*4294967296),now=Date.now()){
 const s={version:1,seed:seed>>>0,started:now,distance:0,elapsed:0,x:0,vx:0,height:0,vy:0,glide:1,jumpHeld:false,lives:3,invulnerable:0,boost:0,carried:0,collected:0,groves:0,combo:0,bestCombo:0,paused:false,done:false,reason:'',message:'Kumpulkan tiga benih cahaya, lalu pulihkan lingkar taman.',flash:0,block:0,nextBlock:79,objects:[]};
 // Hand-authored tutorial stretch; the first three seeds are centered.
 s.objects.push(object('seed',12,0),object('seed',19,0),object('seed',26,0),object('root',34,.58,{width:.28}),object('grove',43,0,{width:.38}),object('seed',52,-.4),object('seed',59,-.32),object('wind',66,-.32),object('bramble',73,.52,{width:.33}));
 fill(s);return s;
}
export function runnerSpeed(s){return Math.min(23,10+Math.floor(s.distance/130)*.8)+(s.boost>0?2.7:0);}
export function runnerScore(s){return Math.floor(s.distance)+s.collected*12+s.groves*120+s.bestCombo*15;}
export function finishRunner(s,reason='return'){if(s.done)return s;s.done=true;s.paused=true;s.reason=reason;s.message=reason==='lives'?'Energi pelindung habis. Bawa pulang hasil perjalanan!':'Pet kembali membawa hasil perjalanan.';return s;}
function event(s,message){s.message=message;s.flash=1.25;}
function collide(s,o){
 const d=Math.abs(s.x-o.x);
 if(o.kind==='seed'&&d<.22&&(o.air?s.height>.32:s.height<.85)){
  s.collected++;s.carried=Math.min(12,s.carried+1);s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo);event(s,'Benih cahaya ditemukan!');return;
 }
 if(o.kind==='grove'&&d<o.width&&s.height<.50){
  if(s.carried>=3){s.carried-=3;s.groves++;s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo);s.boost=2.2;s.glide=1;if(s.groves%3===0)s.lives=Math.min(3,s.lives+1);event(s,'Taman pulih! +1 harmoni'+(s.groves%3===0?' · perisai dipulihkan':'')+' ✿');}
  else event(s,'Butuh 3 benih untuk memulihkan taman.');
  return;
 }
 if(o.kind==='wind'&&d<.32){s.glide=1;s.boost=3.2;event(s,'Angin peri! Energi luncur penuh.');return;}
 if((o.kind==='root'||o.kind==='bramble')&&d<o.width+(o.kind==='root'?.06:.10)&&s.height<(o.kind==='root'?.45:1.1)&&s.invulnerable<=0){
  s.lives--;s.combo=0;s.invulnerable=1.35;s.boost=0;event(s,o.kind==='root'?'Tersandung akar! Lompat untuk melewatinya.':'Tertabrak semak duri! Hindari ke samping.');if(s.lives<=0)finishRunner(s,'lives');
 }
}
export function stepRunner(s,input,delta){
 if(s.done||s.paused)return s;
 const dt=clamp(Number(delta)||0,0,.1);if(!dt)return s;
 const go=clamp(Number(input?.steer)||0,-1,1),jump=Boolean(input?.jump);
 const old=s.distance;s.elapsed+=dt;s.invulnerable=Math.max(0,s.invulnerable-dt);s.boost=Math.max(0,s.boost-dt);s.flash=Math.max(0,s.flash-dt);
 s.vx+=(go*1.75-s.vx)*Math.min(1,dt*13);s.x=clamp(s.x+s.vx*dt,-.86,.86);
 if(s.height<=0&&jump&&!s.jumpHeld){s.vy=3.3;s.height=.015;}
 s.jumpHeld=jump;
 if(s.height>0){const gliding=jump&&s.vy<0&&s.glide>0;s.vy-=dt*(gliding?1.4:8);if(gliding){s.glide=Math.max(0,s.glide-dt*.85);s.vy=Math.max(s.vy,-.65);}s.height+=s.vy*dt;if(s.height<=0){s.height=0;s.vy=0;}}
 else s.glide=Math.min(1,s.glide+dt*.5);
 s.distance+=runnerSpeed(s)*dt;fill(s);
 for(const o of s.objects){if(o.at>old&&o.at<=s.distance){collide(s,o);if(s.done)break;}}
 s.objects=s.objects.filter(o=>o.at>s.distance-4);
 return s;
}
export function runnerReward(s){
 if(!s?.done||s.collected<1)return {xp:0,coins:0,seeds:0};
 // Scale to participation, cap a single round, and reward restoration rather than idling.
 return {xp:Math.min(180,s.collected*2+s.groves*16+Math.floor(s.distance/100)*4),coins:Math.min(130,s.collected*2+s.groves*10),seeds:Math.min(8,s.groves)};
}
