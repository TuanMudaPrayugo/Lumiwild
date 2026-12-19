import {createRunner,finishRunner,runnerReward,runnerScore,runnerCosmetics,runnerUnlocks} from './game/seedwind.js';
import {createArcade,stepArcade} from './game/arcade.js';
import {world,recordTrait,personalityInfo,evolveWorld,rareEncounter,progressEvent,claimEvent,branches} from './game/livingWorld.js';
import {createAdventure,stepAdventure,advanceAdventure,adventureRewards} from './game/adventure.js';
export const clamp=(n,min=0,max=100)=>Math.min(max,Math.max(min,n));
export const species={
  moss:{name:'Mossling',label:'Penjaga hutan',color:'#c6db98',feature:'Menyukai tanaman dan ketenangan'},
  ember:{name:'Emberkin',label:'Penjelajah senja',color:'#ffc18d',feature:'Menyukai petualangan dan permainan'},
  aqua:{name:'Bubbloon',label:'Pengembara air',color:'#a0d9ec',feature:'Menyukai mandi dan istirahat'}
};
export const zones=[
 {id:'meadow',name:'Padang Embun',icon:'🌿',desc:'Padang rumput penuh kristal dan benih',level:1,recommended:1,seconds:75,cost:8,coins:18,items:{berry:2,seed:1},memory:'Embun pertama'},
 {id:'cave',name:'Gua Berkilau',icon:'💎',desc:'Kristal langka di kedalaman bumi',level:1,recommended:3,seconds:80,cost:9,coins:28,items:{crystal:2},memory:'Rahasia kristal'},
 {id:'lake',name:'Danau Bulan',icon:'🌙',desc:'Air tenang yang menyimpan cahaya bintang',level:1,recommended:5,seconds:65,cost:10,coins:34,items:{crystal:3,seed:2},memory:'Bayangan bulan'},
 {id:'sky',name:'Pulau Awan',icon:'☁️',desc:'Pulau melayang dengan peninggalan bintang',level:1,recommended:8,seconds:70,cost:12,coins:42,items:{crystal:5,berry:4},memory:'Di atas awan'}
];
export const items={
 berry:{name:'Beri manis',icon:'🍓',price:6,desc:'Pulihkan kenyang +24'},
 soup:{name:'Sup hangat',icon:'🥣',price:22,desc:'Kenyang +48, mood +8'},
 soap:{name:'Sabun bunga',icon:'🧼',price:10,desc:'Bersih +40'},
 seed:{name:'Benih ajaib',icon:'🌱',price:12,desc:'Tanam di kebun'},
 crystal:{name:'Kristal',icon:'💎',price:null,desc:'Bahan crafting'},
 tea:{name:'Teh bintang',icon:'🍵',price:18,desc:'Energi +22, kesehatan +8'},
 tonic:{name:'Eliksir pelangi',icon:'🧪',price:34,desc:'Kesehatan +30'},
 lamp:{name:'Lentera bintang',icon:'🏮',price:65,desc:'Dekorasi habitat'},
 mushroom:{name:'Jamur cahaya',icon:'🍄',price:45,desc:'Dekorasi habitat',category:'decor'},
 apple:{name:'Apel hutan',icon:'🍎',price:10,desc:'Kenyang +32, bahagia +4',category:'food',effect:{hunger:32,mood:4}},
 dumpling:{name:'Pangsit awan',icon:'🥟',price:28,desc:'Kenyang +42, energi +10',category:'food',effect:{hunger:42,energy:10}},
 parfait:{name:'Parfait pelangi',icon:'🍨',gems:3,desc:'Kenyang +55, bahagia +20',category:'food',effect:{hunger:55,mood:20}},
 bubble:{name:'Busa lavendel',icon:'🫧',price:16,desc:'Bersih +55, kesehatan +5',category:'care',effect:{clean:55,health:5}},
 balm:{name:'Salep embun',icon:'🪷',price:30,desc:'Kesehatan +20, bersih +15',category:'care',effect:{health:20,clean:15}},
 tonicPlus:{name:'Tonic Aurora',icon:'⚗️',gems:4,desc:'Energi +45, kesehatan +30',category:'care',effect:{energy:45,health:30}},
 smoothie:{name:'Smoothie daun',icon:'🥤',price:24,desc:'Kenyang +20, energi +20',category:'food',effect:{hunger:20,energy:20}},
 pollen:{name:'Serbuk sari',icon:'🌼',price:14,desc:'Bahan crafting',category:'material'},
 shell:{name:'Kerang bulan',icon:'🐚',price:20,desc:'Bahan crafting',category:'material'},
 fiber:{name:'Serat sutra',icon:'🧵',price:18,desc:'Bahan crafting',category:'material'},
 starDust:{name:'Debu bintang',icon:'✨',gems:2,desc:'Bahan crafting langka',category:'material'},
 bonsai:{name:'Bonsai mini',icon:'🪴',price:55,desc:'Dekorasi habitat',category:'decor'},
 fountain:{name:'Air mancur mini',icon:'⛲',price:90,desc:'Dekorasi habitat',category:'decor'},
 rainbowLamp:{name:'Lampu aurora',icon:'🌈',gems:6,desc:'Dekorasi habitat',category:'decor'},
 comet:{name:'Patung komet',icon:'☄️',gems:8,desc:'Dekorasi habitat',category:'decor'},
 blanket:{name:'Selimut awan',icon:'🛌',price:48,desc:'Dekorasi habitat',category:'decor'},
 petToy:{name:'Bola pelangi',icon:'🪀',price:26,desc:'Bahagia +18',category:'care',effect:{mood:18}},
 blossom:{name:'Bunga bintang',icon:'🌸',price:38,desc:'Dekorasi habitat',category:'decor'}
};
export const quests=[
 {id:'feed',name:'Sarapan bersama',desc:'Beri makan 2 kali',target:2,reward:20,icon:'🍓'},
 {id:'play',name:'Senyum hari ini',desc:'Bermain 2 kali',target:2,reward:25,icon:'🎮'},
 {id:'garden',name:'Jari hijau',desc:'Panen 1 tanaman',target:1,reward:40,icon:'🌱'},
 {id:'explore',name:'Jejak petualang',desc:'Selesaikan 1 ekspedisi',target:1,reward:35,icon:'🧭'}
];
export const recipes=[
 {id:'soup',cost:{berry:3},count:1},
 {id:'tea',cost:{berry:1,crystal:1},count:1},
 {id:'lamp',cost:{crystal:3},count:1},
 {id:'mushroom',cost:{seed:2,crystal:1},count:1},
 {id:'apple',cost:{berry:2,pollen:1},count:2},
 {id:'dumpling',cost:{fiber:1,berry:2},count:1},
 {id:'parfait',cost:{berry:3,crystal:1},gems:1,count:1},
 {id:'bubble',cost:{soap:1,pollen:1},count:2},
 {id:'balm',cost:{pollen:2,shell:1},count:1},
 {id:'tonicPlus',cost:{tonic:1,starDust:1},gems:1,count:1},
 {id:'smoothie',cost:{berry:2,tea:1},count:1},
 {id:'bonsai',cost:{seed:2,fiber:1},count:1},
 {id:'fountain',cost:{shell:3,crystal:2},count:1},
 {id:'rainbowLamp',cost:{lamp:1,starDust:2},gems:2,count:1},
 {id:'comet',cost:{crystal:3,starDust:2},gems:3,count:1},
 {id:'blanket',cost:{fiber:3,soap:1},count:1},
 {id:'petToy',cost:{fiber:2,seed:1},count:1},
 {id:'blossom',cost:{seed:2,pollen:2},count:1},
 {id:'starDust',cost:{crystal:4},gems:1,count:1}
];
export const statInfo={hunger:{name:'Kenyang',icon:'🍓',color:'#df8a84'},mood:{name:'Bahagia',icon:'☺',color:'#edb765'},energy:{name:'Energi',icon:'⚡',color:'#b0a2de'},clean:{name:'Kebersihan',icon:'💧',color:'#86bbc7'},health:{name:'Kesehatan',icon:'♥',color:'#8eb77f'}};
export const dayKey=(t=Date.now(),tz)=>{try{return new Date(t).toLocaleDateString('sv-SE',tz?{timeZone:tz}:{});}catch{return new Date(t).toLocaleDateString('sv-SE');}};
export function runnerDailyTarget(day){const n=Number(String(day||'').replaceAll('-',''))||0;return [300,500,700][n%3];}
export function runnerMission(s){const day=s.day||dayKey();return {day,target:runnerDailyTarget(day),progress:Math.max(0,Number(s.runnerDaily?.best)||0),claimed:!!s.runnerDaily?.claimed};}
export function fresh(now=Date.now(),name='Lumi',kind='moss'){
 const day=dayKey(now);return {schema:1,name,kind,born:now,tick:now,updated:now,stats:{hunger:86,mood:82,energy:92,clean:88,health:100},xp:0,coins:100,gems:5,bond:0,counts:{feed:0,play:0,rest:0,clean:0,explore:0,garden:0,pet:0},bag:{berry:5,soap:2,seed:2,crystal:0,tea:1,soup:0,tonic:0,lamp:0,mushroom:0},journal:[{time:now,text:name+' menemukan rumah baru.',icon:'🥚'}],day,daily:{},claimed:[],runnerDaily:{day,best:0,claimed:false},runnerStyle:{board:'leaf',outfit:'none'},garden:[null,null,null],expedition:null,decor:null,lastActions:{},memories:['Rumah baru'],sleeping:false,sound:true};
}
export const level=s=>Math.floor(s.xp/100)+1;
export function stage(s){if(level(s)<3)return 'Sprout';if(level(s)<6)return 'Bloom';const branch=evolveWorld(s,level(s)).branch;return (level(s)<10?'Elder ':'Celestial ')+branches[branch].name;}
export const personality=s=>personalityInfo(s).name;
export function evolve(s,now=Date.now()){
 const next=level(s);evolveWorld(s,next);const key='Level '+next;if(next>1&&!s.memories.includes(key)){s.memories.push(key);log(s,'Mencapai level '+next+' — '+stage(s),'✨',now);}
}
export function log(s,text,icon='✨',now=Date.now()){s.journal.unshift({time:now,text,icon});s.journal=s.journal.slice(0,80);}
export function advance(s,now=Date.now()){
 // Existing schema-1 saves receive the starter balance once.
 if(!Number.isSafeInteger(s.gems)||s.gems<0)s.gems=5;
 const elapsed=Math.max(0,Math.min(8*3600000,now-s.tick))/3600000;
 if(elapsed>0){const a=s.stats;a.hunger=clamp(a.hunger-elapsed*(s.sleeping?3:5));a.mood=clamp(a.mood-elapsed*(s.sleeping?1:3));a.clean=clamp(a.clean-elapsed*3);a.energy=clamp(a.energy+elapsed*(s.sleeping?28:-4));if(Math.min(a.hunger,a.clean,a.energy)<18)a.health=clamp(a.health-elapsed*4,15);else if(a.hunger>60&&a.clean>60)a.health=clamp(a.health+elapsed*1.5);s.tick=now;}
 if(s.expedition?.run)advanceAdventure(s.expedition.run,now);
 if(s.day!==dayKey(now,s.timezone)){s.day=dayKey(now,s.timezone);s.daily={};s.claimed=[];s.runnerDaily={day:s.day,best:0,claimed:false};}
 if(!s.runnerDaily||s.runnerDaily.day!==s.day)s.runnerDaily={day:s.day,best:0,claimed:false};
 const unlocked=runnerUnlocks(s.runnerRecord);if(!s.runnerStyle)s.runnerStyle={board:'leaf',outfit:'none'};if(!unlocked.board.includes(s.runnerStyle.board))s.runnerStyle.board='leaf';if(!unlocked.outfit.includes(s.runnerStyle.outfit))s.runnerStyle.outfit='none';
 return s;
}
function mark(s,id,n=1){progressEvent(s,id);s.counts[id]=(s.counts[id]||0)+n;s.daily[id]=(s.daily[id]||0)+n;}
function gain(s,xp,coins=0,now=Date.now()){const before=level(s);s.xp+=xp;s.coins+=coins;s.gems+=Math.max(0,Math.floor((level(s)-1)/3)-Math.floor((before-1)/3));evolve(s,now);}
function adjust(s,key,n){s.stats[key]=clamp(s.stats[key]+n)}
function take(s,id,n=1){if((s.bag[id]||0)<n)throw Error('Persediaan tidak cukup.');s.bag[id]-=n}
function add(s,id,n=1){s.bag[id]=(s.bag[id]||0)+n;}
export function action(s,type,arg,now=Date.now()){
 advance(s,now);
 if(['feed','clean','bathComplete','play','pet','sleep','wake','use','rest','walk','talk','train'].includes(type)&&s.expedition)throw Error('Pet sedang berpetualang. Klaim hasil ekspedisi dahulu.');
 if(['feed','clean','bathComplete','play','pet','use','rest','walk','talk','train'].includes(type)&&s.sleeping)throw Error('Bangunkan pet terlebih dahulu.');
 if(['feed','clean','play','pet','rest'].includes(type)){const last=s.lastActions[type]||0;if(now-last<2500)throw Error('Tunggu sebentar ya!');}
 let msg;
 switch(type){
 case 'feed': {let food=arg||'berry';if(!['berry','soup'].includes(food)&&items[food]?.category!=='food')throw Error('Pilih makanan.');if(s.stats.hunger>98)throw Error('Pet masih kenyang.');take(s,food);if(items[food]?.effect){for(const[k,v]of Object.entries(items[food].effect))adjust(s,k,v);}else{adjust(s,'hunger',food==='soup'?48:24);adjust(s,'mood',food==='soup'?8:3);}mark(s,'feed');gain(s,12,0,now);msg='Hmm, lezat!';break;}
 case 'bathComplete': {
  if(now-(s.lastActions.bathComplete||0)<30000)throw Error('Tunggu sebentar sebelum mandi lagi.');
  take(s,'soap');s.stats.clean=100;adjust(s,'health',4);mark(s,'clean');gain(s,10,0,now);msg='Pet bersih dan segar!';break;
 }
 case 'clean': if(s.stats.clean>98)throw Error('Pet sudah bersih.');take(s,'soap');adjust(s,'clean',40);adjust(s,'health',4);mark(s,'clean');gain(s,10,0,now);msg='Segar sekali!';break;
 case 'play': if(s.stats.energy<12)throw Error('Energi tidak cukup.');adjust(s,'mood',18);adjust(s,'energy',-12);adjust(s,'hunger',-5);s.bond+=3;mark(s,'play');gain(s,18,5,now);msg='Serunya bermain bersama!';break;
 case 'pet': if(s.lastActions.pet&&now-s.lastActions.pet<30000)throw Error('Beri waktu pet menikmati pelukan.');adjust(s,'mood',7);s.bond+=2;mark(s,'pet');gain(s,4,0,now);msg='Pet merasa disayangi.';break;
 case 'sleep': if(s.sleeping)throw Error('Pet sudah tidur.');s.sleeping=true;s.sleepStart=now;msg='Selamat tidur, mimpi indah.';break;
 case 'wake': if(!s.sleeping)throw Error('Pet sudah bangun.');s.sleeping=false;mark(s,'rest');if(now-(s.sleepStart||now)>60000)gain(s,10,0,now);msg='Selamat pagi!';break;
 case 'rest': if(s.stats.energy>98)throw Error('Pet cukup berenergi.');adjust(s,'energy',18+(s.world?.branch==='caretaker'?5:0));mark(s,'rest');gain(s,6,0,now);s.lastActions.rest=now;msg='Istirahat kecil, energi kembali.';break;
 case 'use': {const effects={tea:{energy:22,health:8},tonic:{health:30}};const effect=effects[arg]||items[arg]?.effect;if(!effect)throw Error('Item ini tidak bisa digunakan.');take(s,arg);for(const[k,v]of Object.entries(effect))adjust(s,k,v);msg='Pet menikmati '+items[arg].name+'!';break;}
 case 'buy': {const it=items[arg];if(!it||(!it.price&&!it.gems))throw Error('Barang tidak tersedia.');if(it.gems){if(s.gems<it.gems)throw Error('Berlian tidak cukup.');s.gems-=it.gems;}else{if(s.coins<it.price)throw Error('Koin tidak cukup.');s.coins-=it.price;}add(s,arg);msg=it.name+' masuk tas.';break;}
 case 'craft': {const r=recipes.find(r=>r.id===arg);if(!r||!Object.entries(r.cost).every(([k,v])=>(s.bag[k]||0)>=v))throw Error('Bahan belum cukup.');if(s.gems<(r.gems||0))throw Error('Berlian tidak cukup.');s.gems-=r.gems||0;for(const[k,v]of Object.entries(r.cost))take(s,k,v);add(s,arg,r.count);gain(s,10,0,now);msg=items[arg].name+' berhasil dibuat!';break;}
 case 'plant': {let i=Number(arg);if(!Number.isInteger(i)||i<0||i>2||s.garden[i])throw Error('Petak tidak tersedia.');take(s,'seed');s.garden[i]={planted:now,ready:now+90000};msg='Benih ditanam.';break;}
 case 'water': {let i=Number(arg),g=s.garden[i];if(!g||g.watered||now>=g.ready)throw Error('Tanaman tidak perlu disiram.');g.watered=true;g.ready=Math.max(now+5000,g.ready-30000);msg='Tanaman tumbuh lebih cepat.';break;}
 case 'harvest': {let i=Number(arg),g=s.garden[i];if(!g||g.ready>now)throw Error('Tanaman belum siap dipanen.');s.garden[i]=null;add(s,'berry',3+(s.world?.branch==='harmony'?1:0));add(s,'seed',1);mark(s,'garden');gain(s,20,18,now);if(!s.memories.includes('Panen pertama'))s.memories.push('Panen pertama');msg='Panen berhasil: '+(s.world?.branch==='harmony'?4:3)+' beri, 1 benih, 18 koin!';break;}
 case 'runnerStart': {if(s.runnerRun)throw Error('Selesaikan atau klaim perjalanan yang aktif.');if(s.sleeping)s.sleeping=false;adjust(s,'energy',-Math.min(s.stats.energy,5));s.runnerRun=createRunner(Math.floor(Math.random()*4294967296),now,{weather:arg?.weather,moment:arg?.moment,style:s.runnerStyle});msg='Seedwind Courier dimulai!';break;}
 case 'runnerPause': {if(!s.runnerRun||s.runnerRun.done)throw Error('Tidak ada perjalanan aktif.');s.runnerRun.paused=true;s.runnerRun.jumpHeld=false;return 'Perjalanan dijeda.';}
 case 'runnerResume': {if(!s.runnerRun||s.runnerRun.done)throw Error('Tidak ada perjalanan aktif.');s.runnerRun.paused=false;s.runnerRun.jumpHeld=false;return 'Ayo lanjutkan perjalanan!';}
 case 'runnerFinish': {if(!s.runnerRun||s.runnerRun.done)throw Error('Tidak ada perjalanan aktif.');finishRunner(s.runnerRun);return 'Perjalanan selesai.';}
 case 'runnerClaim': {const r=s.runnerRun;if(!r?.done)throw Error('Akhiri perjalanan terlebih dahulu.');const earned=runnerReward(r),score=runnerScore(r);s.runnerRecord||={score:0,distance:0,groves:0};s.runnerRecord={score:Math.max(s.runnerRecord.score||0,score),distance:Math.max(s.runnerRecord.distance||0,Math.floor(r.distance)),groves:Math.max(s.runnerRecord.groves||0,r.groves)};s.runnerDaily.best=Math.max(s.runnerDaily.best||0,Math.floor(r.distance));s.runnerRun=null;if(earned.xp){gain(s,earned.xp,earned.coins,now);s.gems+=earned.diamonds||0;add(s,'seed',earned.seeds);mark(s,'play');mark(s,'explore');s.bond+=Math.min(5,r.groves+1);adjust(s,'mood',10);if(r.groves>=3&&!s.memories.includes('Pemulih hutan'))s.memories.push('Pemulih hutan');}msg='Seedwind: +'+earned.xp+' XP, +'+earned.coins+' koin, +'+earned.seeds+' benih, +'+(earned.diamonds||0)+' berlian.';break;}
 case 'runnerDailyClaim': {const m=runnerMission(s);if(m.claimed||m.progress<m.target)throw Error('Misi jarak harian belum selesai atau sudah diklaim.');s.runnerDaily.claimed=true;s.gems+=1;gain(s,15,75,now);msg='Misi jarak selesai: +75 koin, +15 XP, +1 berlian!';break;}
 case 'runnerCosmetic': {const category=arg?.category,value=arg?.value,unlocked=runnerUnlocks(s.runnerRecord);if(!['board','outfit'].includes(category)||!unlocked[category].includes(value)||!runnerCosmetics[category].some(x=>x.id===value))throw Error('Kosmetik ini belum terbuka.');s.runnerStyle[category]=value;msg='Gaya Seedwind diperbarui!';break;}
 case 'explore': {const z=zones.find(z=>z.id===arg);if(!z)throw Error('Lokasi belum tersedia.');if(s.expedition)throw Error('Selesaikan ekspedisi aktif terlebih dahulu.');if(s.sleeping){s.sleeping=false;mark(s,'rest');}adjust(s,'energy',-Math.min(s.stats.energy,z.cost));const tier=level(s)>=z.recommended+5?3:level(s)>=z.recommended+2?2:1;const run=createArcade(z.id,now,Math.floor(Math.random()*4294967296),tier);s.expedition={id:z.id,start:now,ready:run.deadline,run};msg='Ayo bermain di '+z.name;break;}
 case 'arcadeInput': {if(!s.expedition?.run||s.expedition.run.mode!=='arcade')throw Error('Belum ada arena.');stepArcade(s.expedition.run,arg.vector,arg.dt,now);return s.expedition.run.message;}
 case 'upgradeExp': {if(!s.expedition||s.expedition.run?.done)throw Error('Klaim hasil lama terlebih dahulu.');const z=zones.find(z=>z.id===s.expedition.id);if(!z)throw Error('Lokasi tidak tersedia.');const tier=level(s)>=z.recommended+5?3:level(s)>=z.recommended+2?2:1;const run=createArcade(z.id,now,Math.floor(Math.random()*4294967296),tier);s.expedition={id:z.id,start:now,ready:run.deadline,run};msg='Arena real-time siap!';break;}
 case 'adventureInput': {if(!s.expedition?.run)throw Error('Belum ada permainan.');stepAdventure(s.expedition.run,arg,now);return s.expedition.run.message;}
 case 'cancelExp': {if(!s.expedition)throw Error('Tidak ada ekspedisi.');s.expedition=null;msg='Pet pulang dari ekspedisi.';break;}
 case 'claimExp': {if(!s.expedition)throw Error('Tidak ada ekspedisi.');const z=zones.find(z=>z.id===s.expedition.id);let r;if(s.expedition.run){advanceAdventure(s.expedition.run,now);if(!s.expedition.run.done)throw Error('Selesaikan permainan terlebih dahulu.');r=adventureRewards(s.expedition.run,z);}else{if(s.expedition.ready>now)throw Error('Ekspedisi lama belum selesai.');r={xp:35,coins:z.coins,items:z.items,won:true};}const found=rareEncounter(s,s.expedition.run);if(found){s.memories.push('Menemukan '+found.name);log(s,'Makhluk langka ditemukan: '+found.name,found.icon,now);}if(r.won&&s.world?.branch==='explorer')r.xp+=10;for(const[k,v]of Object.entries(r.items))add(s,k,v);s.expedition=null;if(r.xp>0){mark(s,'explore');mark(s,'play');s.bond+=2;adjust(s,'mood',10);gain(s,r.xp,r.coins,now);}if(r.won){s.gems+=1;add(s,{meadow:'pollen',cave:'fiber',lake:'shell',sky:'starDust'}[z.id],1);}if(r.won&&!s.memories.includes(z.memory))s.memories.push(z.memory);msg='Pet kembali: +'+r.xp+' XP, +'+r.coins+' koin!'+(r.won?' +1 berlian!':'')+(found?' Menemukan '+found.name+'!':'');break;}
 case 'walk': {if(now-(s.lastActions.walk||0)<15000)throw Error('Pet baru saja berjalan.');if(s.stats.energy<6)throw Error('Pet terlalu lelah.');adjust(s,'energy',-6);adjust(s,'mood',12);adjust(s,'clean',-3);s.bond+=2;recordTrait(s,'walk');progressEvent(s,'walk');gain(s,9,1,now);msg=s.name+' menikmati jalan-jalan!';break;}
 case 'talk': {if(now-(s.lastActions.talk||0)<15000)throw Error('Beri waktu sahabatmu.');adjust(s,'mood',8);s.bond+=2;recordTrait(s,'talk');progressEvent(s,'talk');gain(s,5,0,now);msg=s.name+' mendengarkan dengan gembira!';break;}
 case 'train': {if(now-(s.lastActions.train||0)<30000)throw Error('Latihan berikutnya sebentar lagi.');if(s.stats.energy<10)throw Error('Energi tidak cukup.');adjust(s,'energy',-10);adjust(s,'hunger',-4);s.bond+=2;recordTrait(s,'train');gain(s,16,2,now);msg=s.name+' belajar trik baru!';break;}
 case 'greet': {if(now-(s.lastActions.greet||0)<120000)throw Error('Tunggu sebelum menyapa lagi.');adjust(s,'mood',8);s.bond+=1;gain(s,6,0,now);msg='Pet senang bertemu teman baru!';break;}
 case 'weatherQuest': {const r=claimEvent(s);gain(s,r.xp,r.coins,now);msg='Hadiah misi dunia: +25 XP, +30 koin!';break;}
 case 'quest': {const q=quests.find(q=>q.id===arg);if(!q||(s.daily[q.id]||0)<q.target||s.claimed.includes(q.id))throw Error('Misi belum selesai atau sudah diklaim.');s.claimed.push(q.id);s.gems+=1;gain(s,15,q.reward,now);msg='Hadiah misi: '+q.reward+' koin dan 1 berlian!';break;}
 case 'decor': if(arg!==null&&(!(items[arg]?.category==='decor'||['lamp','mushroom'].includes(arg))||!(s.bag[arg]>0)))throw Error('Dekorasi belum dimiliki.');s.decor=arg;msg=arg?'Habitat dihias!':'Dekorasi disimpan.';break;
 case 'minigame': {if(s.sleeping||s.expedition||s.stats.energy<8)throw Error('Pet belum siap bermain.');if(!Number.isInteger(arg)||arg<0||arg>12)throw Error('Skor tidak valid.');if(now-(s.lastActions.minigame||0)<18000)throw Error('Tunggu ronde berikutnya.');adjust(s,'energy',-8);adjust(s,'mood',arg*2);mark(s,'play');s.bond+=2;gain(s,arg*3+5,arg*3,now);if(arg>=10&&!s.memories.includes('Penangkap bintang'))s.memories.push('Penangkap bintang');msg='Star Catch: '+arg+' bintang, +'+arg*3+' koin.';break;}
 case 'rename': if(typeof arg!=='string'||!arg.trim()||arg.trim().length>20)throw Error('Nama harus 1–20 karakter.');s.name=arg.trim();msg='Nama pet diperbarui.';break;
 default: throw Error('Aksi tidak dikenal.');
 }
 s.lastActions[type]=now;s.updated=now;
 if(!['water','pet','buy','decor'].includes(type))log(s,msg,type==='explore'?'🧭':type==='plant'||type==='harvest'?'🌱':'✨',now);return msg;
}
export function validSave(s){return s?.schema===1&&typeof s.name==='string'&&species[s.kind]&&Number.isFinite(s.xp)&&Number.isFinite(s.coins)&&Number.isFinite(s.tick)&&s.stats&&Object.keys(statInfo).every(k=>Number.isFinite(s.stats[k]))&&Array.isArray(s.journal)&&Array.isArray(s.garden)&&s.garden.length===3&&s.bag&&s.counts&&s.daily&&Array.isArray(s.memories)&&Array.isArray(s.claimed)&&s.lastActions;}
