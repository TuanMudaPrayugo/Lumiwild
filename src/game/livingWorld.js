// Additive schema-1 world progression; legacy saves need no migration.
export const rareCreatures={
 meadow:{name:'Dewwing',icon:'🦋',desc:'Kupu-kupu pembawa embun',color:'#bae4b3'},
 cave:{name:'Prismole',icon:'💎',desc:'Penjaga kristal bawah tanah',color:'#d5c0f3'},
 lake:{name:'Lunafish',icon:'🐠',desc:'Ikan bercahaya dari Danau Bulan',color:'#a9ddec'},
 sky:{name:'Starfinch',icon:'🐦',desc:'Burung kecil pembawa bintang',color:'#f6d88c'}
};
export const branches={
 harmony:{name:'Bloom Guardian',icon:'🌿',desc:'Tumbuh dari berkebun, elusan, dan kasih sayang.',perk:'Kebun memberi tambahan 1 beri.'},
 explorer:{name:'Astral Seeker',icon:'✦',desc:'Tumbuh dari ekspedisi dan permainan.',perk:'Ekspedisi berhasil memberi 10 XP bonus.'},
 caretaker:{name:'Moon Healer',icon:'🌙',desc:'Tumbuh dari perawatan dan istirahat.',perk:'Istirahat memberi tambahan 5 energi.'}
};
const n=v=>Number.isFinite(v)?Math.max(0,v):0;
export function world(s){s.world ||= {};const w=s.world;w.traits||={};w.collection||={};w.evolutions||=[];return w;}
export function branchScores(s){const c=s.counts||{},t=s.world?.traits||{};return {harmony:n(c.garden)*2+n(c.pet)+n(t.talk),explorer:n(c.explore)*2+n(c.play)+n(t.walk)+n(t.train),caretaker:n(c.feed)+n(c.clean)+n(c.rest)};}
export function branchFor(s){return Object.entries(branchScores(s)).sort((a,b)=>b[1]-a[1])[0][0];}
export function personalityInfo(s){const t=branchScores(s),total=Object.values(t).reduce((a,b)=>a+b,0);if(total<5)return {name:'Playful',icon:'✿',desc:'Masih belajar mengenal dunia dan kebiasaanmu.'};return branchFor(s)==='harmony'?{name:'Gentle',icon:'🌿',desc:'Suka berkebun, diajak bicara, dan diperhatikan.'}:branchFor(s)==='explorer'?{name:'Curious',icon:'🧭',desc:'Selalu ingin berkelana dan belajar trik baru.'}:{name:'Affectionate',icon:'🌙',desc:'Senang dirawat dan beristirahat bersama.'};}
export function recordTrait(s,id){const w=world(s);w.traits[id]=n(w.traits[id])+1;}
export function evolveWorld(s,lv){const w=world(s);if(lv>=3&&!w.evolutions.includes('bloom'))w.evolutions.push('bloom');if(lv>=6&&!w.branch){w.branch=branchFor(s);w.evolutions.push(w.branch);}if(lv>=10&&!w.evolutions.includes('celestial'))w.evolutions.push('celestial');return w;}
export function rareEncounter(s,run){if(!run||run.reason!=='win'||run.score<run.goal)return null;const w=world(s),id=run.id;if(!rareCreatures[id]||w.collection[id])return null;w.attempts||={};w.attempts[id]=n(w.attempts[id])+1;
 // Guaranteed by the third successful expedition; never requires payments.
 if(w.attempts[id]<3&&((run.seed>>>0)%5)!==0)return null;
 w.collection[id]=true;return rareCreatures[id];}
const weatherQuests={rain:{id:'rain',icon:'🌧',title:'Sahabat hujan',description:'Bicara dengan pet 2 kali.',action:'talk',target:2},storm:{id:'storm',icon:'⛈',title:'Hangat bersama',description:'Beri makan pet 2 kali.',action:'feed',target:2},snow:{id:'snow',icon:'❄',title:'Kehangatan salju',description:'Beri makan pet 2 kali.',action:'feed',target:2},fog:{id:'fog',icon:'🌫',title:'Jejak kabut',description:'Selesaikan 1 ekspedisi.',action:'explore',target:1},cloudy:{id:'cloudy',icon:'☁',title:'Taman mendung',description:'Panen 1 tanaman.',action:'garden',target:1},clear:{id:'clear',icon:'☀',title:'Jalan di bawah matahari',description:'Jalan-jalan 2 kali.',action:'walk',target:2},night:{id:'night',icon:'🌙',title:'Bintang malam',description:'Selesaikan 1 ekspedisi.',action:'explore',target:1}};
export function eventFor(s,weather,isNight){const w=world(s);if(w.event?.day!==s.day){const key=isNight?'night':weather?.kind;if(!weather&&!isNight)return null;const q=weatherQuests[key];if(!q)return null;w.event={...q,day:s.day,progress:0,claimed:false};}return w.event||null;}
export function progressEvent(s,type){const q=s.world?.event;if(q?.day===s.day&&!q.claimed&&q.action===type)q.progress=Math.min(q.target,n(q.progress)+1);}
export function claimEvent(s){const q=s.world?.event;if(!q||q.day!==s.day||q.claimed||q.progress<q.target)throw Error('Misi cuaca belum selesai atau sudah diklaim.');q.claimed=true;return {xp:25,coins:30};}
