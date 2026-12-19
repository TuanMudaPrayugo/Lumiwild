// Seedwind Courier: original endless restoration trail, with gesture-friendly stepping stones.
// Serializable physics; the renderer never determines collisions or awards.
export const RUNNER_LOOKAHEAD=120;
export const RUNNER_LANES=[-.66,0,.66];
export const runnerCosmetics={
 board:[{id:'leaf',name:'Papan Daun',icon:'🍃',distance:0},{id:'moon',name:'Papan Bulan',icon:'🌙',distance:500},{id:'aurora',name:'Papan Aurora',icon:'🌈',distance:1000}],
 outfit:[{id:'none',name:'Tanpa aksesori',icon:'✦',score:0},{id:'scarf',name:'Syal Kurir',icon:'🧣',groves:5},{id:'crown',name:'Mahkota Rimba',icon:'👑',score:2500}]
};
export const habitats=[
 {name:'Hutan Embun',threshold:0},
 {name:'Sungai Cahaya',threshold:3},
 {name:'Hutan Senja',threshold:7},
 {name:'Lembah Bintang',threshold:12}
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const nearest=x=>x<-.33?0:x>.33?2:1;
function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
const object=(kind,at,x,extra={})=>({kind,at,x,...extra});
export function runnerUnlocks(record={}){
 const distance=Number(record.distance)||0,score=Number(record.score)||0,groves=Number(record.groves)||0;
 return {board:runnerCosmetics.board.filter(x=>distance>=x.distance).map(x=>x.id),outfit:runnerCosmetics.outfit.filter(x=>score>=x.score&&groves>=(x.groves||0)).map(x=>x.id)};
}
export function runnerBiome(s){return habitats.reduce((i,h,n)=>s.groves>=h.threshold?n:i,0);}
export function runnerSwipe(dx,dy,width=390){
 // Short, decisive gestures feel immediate on narrow phones while still ignoring taps.
 const limit=clamp(width*.035,12,24);
 if(Math.max(Math.abs(dx),Math.abs(dy))<limit)return null;
 return Math.abs(dx)>Math.abs(dy)*.82?dx>0?'right':'left':dy>0?'slide':'jump';
}
export function runnerDifficulty(s){
 const distance=Math.max(0,Number(s?.distance)||0);
 if(distance>=1000)return {tier:4,name:'Liar',spacing:68};
 if(distance>=650)return {tier:3,name:'Intens',spacing:73};
 if(distance>=350)return {tier:2,name:'Cepat',spacing:79};
 if(distance>=160)return {tier:1,name:'Lincah',spacing:85};
 return {tier:0,name:'Pemanasan',spacing:92};
}
function block(s,at){
 const difficulty=runnerDifficulty({distance:at}),tier=difficulty.tier;
 const lane=random(s)<.5?0:2,side=RUNNER_LANES[lane],opposite=-side;
 // A visible reward trail teaches the safest route. Diamonds stay rare and valuable.
 for(let n=0;n<3;n++)s.objects.push(object('coin',at+3+n*5,side));
 if(s.block>0&&s.block%5===0)s.objects.push(object('diamond',at+17,opposite,{air:tier>1}));
 if(s.block>0&&s.block%7===0)s.objects.push(object('shield',at+56,0));
 if(s.block>0&&s.block%6===0)s.objects.push(object('magnet',at+25,0));
 s.objects.push(object('seed',at,side),object('seed',at+7,side),object('seed',at+14,side));
 // Obstacles have distinct silhouettes: roots jump, tall thorns sidestep, low canopies slide.
 const obstacle=['root','branch','bramble'][Math.floor(random(s)*3)];
 s.objects.push(object(obstacle,at+22,side,{width:.23}),object('seed',at+29,0),object('seed',at+36,0));
 if(s.block%2===0){s.objects.push(object('seed',at+43,opposite,{air:true}),object('wind',at+50,opposite));}
 else{s.objects.push(object('branch',at+43,0,{width:.23}),object('seed',at+50,opposite));}
 s.objects.push(object('grove',at+62,opposite,{width:.28}));
 if(tier>=1)s.objects.push(object('root',at+38,opposite,{width:.23}));
 if(tier>=2)s.objects.push(object('branch',at+53,side,{width:.23}));
 if(tier>=3)s.objects.push(object('bramble',at+69,0,{width:.25}));
 if(tier>=4)s.objects.push(object(s.block%2?'root':'branch',at+76,opposite,{width:.23}));
 if(s.environment.weather==='rain'||s.environment.weather==='storm')s.objects.push(object('puddle',at+32,opposite,{width:.24}));
 if(s.environment.weather==='snow')s.objects.push(object('snowdrift',at+32,opposite,{width:.24}));
 s.block++;
}
function fill(s){while(s.nextBlock<s.distance+RUNNER_LOOKAHEAD){const at=s.nextBlock;block(s,at);s.nextBlock+=runnerDifficulty({distance:at}).spacing;}}
export function createRunner(seed=Math.floor(Math.random()*4294967296),now=Date.now(),options={}){
 const environment={weather:['rain','storm','snow'].includes(options?.weather)?options.weather:'clear',moment:['day','sunset','night'].includes(options?.moment)?options.moment:'day'};
 const style={board:runnerCosmetics.board.some(x=>x.id===options?.style?.board)?options.style.board:'leaf',outfit:runnerCosmetics.outfit.some(x=>x.id===options?.style?.outfit)?options.style.outfit:'none'};
 const s={version:4,seed:seed>>>0,started:now,distance:0,elapsed:0,lane:1,x:0,vx:0,height:0,vy:0,glide:1,jumpHeld:false,slide:0,jumpBuffer:0,lives:3,invulnerable:0,boost:0,magnet:0,carried:0,collected:0,runCoins:0,diamonds:0,shields:0,magnets:0,groves:0,combo:0,bestCombo:0,environment,style,paused:false,done:false,reason:'',message:'Kumpulkan tiga benih cahaya, lalu pulihkan lingkar taman.',flash:0,block:0,nextBlock:96,objects:[]};
 // Safe straight opening, then optional paths with visibly staggered challenges.
 s.objects.push(object('seed',12,0),object('seed',19,0),object('seed',26,0),object('root',34,.66,{width:.23}),object('grove',43,0,{width:.28}),object('seed',53,-.66),object('seed',61,-.66),object('wind',69,-.66),object('branch',78,-.66,{width:.23}),object('bramble',87,.66,{width:.25}));
 fill(s);return s;
}
// Upgrade an unfinished v3.1 session without discarding distance, collected items or rewards.
export function upgradeRunner(s){
 if(!s||s.version===4)return s;
 s.version=4;s.lane=nearest(s.x||0);s.x=RUNNER_LANES[s.lane];s.vx=0;s.slide=0;s.jumpBuffer=0;s.jumpHeld=false;
 s.runCoins=Math.max(0,Number(s.runCoins)||0);s.diamonds=Math.max(0,Number(s.diamonds)||0);s.shields=Math.max(0,Number(s.shields)||0);s.magnets=Math.max(0,Number(s.magnets)||0);s.magnet=Math.max(0,Number(s.magnet)||0);
 s.environment={weather:['rain','storm','snow'].includes(s.environment?.weather)?s.environment.weather:'clear',moment:['day','sunset','night'].includes(s.environment?.moment)?s.environment.moment:'day'};
 s.style={board:runnerCosmetics.board.some(x=>x.id===s.style?.board)?s.style.board:'leaf',outfit:runnerCosmetics.outfit.some(x=>x.id===s.style?.outfit)?s.style.outfit:'none'};
 for(const o of s.objects||[]){o.x=RUNNER_LANES[nearest(o.x)];if(o.width)o.width=o.kind==='grove'?.28:.23;}
 return s;
}
export function runnerSpeed(s){return Math.min(27,9.4+Math.floor(s.distance/115)*.82)+(s.boost>0?2.5:0);}
export function runnerScore(s){return Math.floor(s.distance)+s.collected*12+s.groves*120+s.bestCombo*15+(s.runCoins||0)*8+(s.diamonds||0)*80+(s.shields||0)*25+(s.magnets||0)*30;}
export function finishRunner(s,reason='return'){if(s.done)return s;s.done=true;s.paused=true;s.reason=reason;s.message=reason==='lives'?'Energi pelindung habis. Bawa pulang hasil perjalanan!':'Pet kembali membawa hasil perjalanan.';return s;}
function event(s,message){s.message=message;s.flash=1.35;}
export function runnerCommand(s,command){
 if(!s||s.paused||s.done)return;
 upgradeRunner(s);
 if(command==='left'||command==='right'){s.lane=clamp(s.lane+(command==='left'?-1:1),0,2);}
 if(command==='jump'){s.slide=0;s.jumpBuffer=.18;}
 if(command==='slide'){s.slide=.95;s.jumpBuffer=0;s.height=0;s.vy=0;s.jumpHeld=false;}
}
function collide(s,o){
 const d=Math.abs(s.x-o.x);
 const pulled=s.magnet>0&&['coin','diamond','seed'].includes(o.kind);
 if(o.kind==='coin'&&(pulled||d<.29&&(o.air?s.height>.25:s.height<1.1))){s.runCoins++;s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo);event(s,pulled?'Magnet menarik koin! 🧲':'Koin daun ditemukan! 🪙');return;}
 if(o.kind==='diamond'&&(pulled||d<.29&&(o.air?s.height>.25:s.height<1.1))){s.diamonds++;s.combo+=2;s.bestCombo=Math.max(s.bestCombo,s.combo);event(s,pulled?'Magnet menarik berlian! 💎':'Berlian langka ditemukan! 💎');return;}
 if(o.kind==='shield'&&d<.30){s.shields++;s.lives=Math.min(3,s.lives+1);s.invulnerable=Math.max(s.invulnerable,.8);event(s,'Pelindung embun aktif! 🛡️');return;}
 if(o.kind==='magnet'&&d<.30){s.magnets++;s.magnet=8;event(s,'Magnet bunga aktif selama 8 detik! 🧲');return;}
 if(o.kind==='seed'&&(pulled||d<.29&&(o.air?s.height>.29:s.height<1.1))){
  s.collected++;s.carried=Math.min(12,s.carried+1);s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo);event(s,'Benih cahaya ditemukan!');return;
 }
 if(o.kind==='grove'&&d<o.width+.04&&s.height<.50){
  if(s.carried>=3){s.carried-=3;s.groves++;s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo);s.boost=2.2;s.glide=1;if(s.groves%3===0)s.lives=Math.min(3,s.lives+1);event(s,'Taman pulih!'+(s.groves%3===0?' · pelindung pulih':'')+' ✿');}
  else event(s,'Butuh 3 benih untuk memulihkan taman.');
  return;
 }
 if(o.kind==='wind'&&d<.30){s.glide=1;s.boost=3.2;event(s,'Angin peri! Energi luncur penuh.');return;}
 const danger=['root','puddle','snowdrift'].includes(o.kind)?s.height<.38:o.kind==='bramble'?true:o.kind==='branch'?s.slide<=0:false;
 if(danger&&d<(o.width||.23)+.10&&s.invulnerable<=0){
  s.lives--;s.combo=0;s.invulnerable=1.5;s.boost=0;event(s,o.kind==='root'?'Lompati akar!':o.kind==='puddle'?'Lompati genangan hujan!':o.kind==='snowdrift'?'Lompati gundukan salju!':o.kind==='branch'?'Geser bawah untuk meluncur di bawah ranting!':'Hindari semak duri ke samping!');if(s.lives<=0)finishRunner(s,'lives');
 }
}
export function stepRunner(s,input,delta){
 if(s.done||s.paused)return s;
 upgradeRunner(s);
 const dt=clamp(Number(delta)||0,0,.1);if(!dt)return s;
 for(const command of input?.commands||[])runnerCommand(s,command);
 const old=s.distance;s.elapsed+=dt;s.invulnerable=Math.max(0,s.invulnerable-dt);s.boost=Math.max(0,s.boost-dt);s.magnet=Math.max(0,s.magnet-dt);s.flash=Math.max(0,s.flash-dt);
 const target=RUNNER_LANES[s.lane];s.x+=(target-s.x)*Math.min(1,dt*25);if(Math.abs(target-s.x)<.007)s.x=target;
 s.slide=Math.max(0,s.slide-dt);
 if(s.jumpBuffer>0&&s.height<=0){s.vy=3.8;s.height=.015;s.jumpBuffer=0;}
 else s.jumpBuffer=Math.max(0,s.jumpBuffer-dt);
 // All swipes get a complete jump; gentle descent uses a little wind automatically.
 if(s.height>0){const gliding=s.vy<0&&s.glide>0&&s.height>.2;s.jumpHeld=gliding;s.vy-=dt*(gliding?3.1:8);if(gliding){s.glide=Math.max(0,s.glide-dt*.55);s.vy=Math.max(s.vy,-2.2);}s.height+=s.vy*dt;if(s.height<=0){s.height=0;s.vy=0;s.jumpHeld=false;}}
 else{s.glide=Math.min(1,s.glide+dt*.52);s.jumpHeld=false;}
 s.distance+=runnerSpeed(s)*dt;fill(s);
 for(const o of s.objects){if(o.at>old&&o.at<=s.distance){collide(s,o);if(s.done)break;}}
 s.objects=s.objects.filter(o=>o.at>s.distance-4);
 return s;
}
export function runnerReward(s){
 if(!s?.done||(!(s.collected>0)&&!(s.runCoins>0)&&!(s.diamonds>0)))return {xp:0,coins:0,seeds:0,diamonds:0};
 return {xp:Math.min(180,s.collected*2+s.groves*16+Math.floor(s.distance/100)*4),coins:Math.min(180,s.collected*2+s.groves*10+(s.runCoins||0)),seeds:Math.min(8,s.groves),diamonds:Math.min(3,s.diamonds||0)};
}
