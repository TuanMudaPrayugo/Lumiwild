import {createGameCenter} from './ui/gameCenter.js';
import {extraGames} from './game/leagueExtras.js';
import {social} from './services/cardsSocial.js';
import {runnerSocial} from './services/runnerSocial.js';
import {gardenStage,mountGarden} from './ui/gardenActivity.js';
import {careRoom,careMarkup,mountCare} from './ui/careActivity.js';
import {workshopView} from './ui/workshopView.js';
import {reactionMarkup,reactionSpeech} from './ui/petReactions.js';
import './ui/eyeTracking.js';
import {templatePet} from './ui/templatePet.js';
import {stepRunner,runnerSwipe,upgradeRunner,runnerBiome,runnerDifficulty,runnerScore,runnerSpeed,habitats} from './game/seedwind.js';
import {runnerBanner,runnerPage,drawSeedwind} from './ui/seedwindView.js';
import {arcadeZones,stepArcade,WIDTH,HEIGHT} from './game/arcade.js';
import {arcadeView,drawArcade} from './ui/arcadeView.js';
import {eventView,evolutionView} from './ui/worldView.js';
import {relayView} from './ui/relayView.js';
import {relayState,relayStart,relayMove} from './services/relay.js';
import './style.css';
import {fresh,advance,action,level,stage,personality,validSave,species,statInfo,items,zones,quests,recipes} from './engine.js';
import {supabase,cloudConfigured,loadCloud,saveCloud} from './cloud.js';
import {challenges,fishingPhase,advanceAdventure} from './game/adventure.js';
import {adventureView} from './ui/adventureView.js';
import {nearbyView} from './ui/nearbyView.js';
import {deviceTimeZone,localClock,requestLocation,currentWeather} from './services/weather.js';
import {joinArea,leaveArea,listArea,listMeetups,invitePet,respondMeetup} from './services/nearby.js';
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='lumiwild-guest-v1';
function getLocal(k){try{let s=JSON.parse(localStorage.getItem(k));return validSave(s)?s:null;}catch{return null}}
let state=getLocal(key)||fresh(),page='home',shopTab='bag',user=null,revision=0,cloudReady=false,cloudState='Mode tamu',saving=false,dirty=false,saveTimer=null,game=null,toastTimer=null,adopted=!!getLocal(key),syncBlocked=false,identitySeq=0;
let audioCtx=null;
let reaction=null,reactionTimer=null,renderedPage=null,roomCareCleanup=null,modalCareCleanup=null,gardenCleanup=null,gardenTool='seed',homeCare=null;
let relayData=null,relayBusy=false,relayError='',relaySeq=0;
let runnerOnline={loading:false,error:'',data:null},runnerOnlineSeq=0;
let weather=null,weatherCoords=null,weatherLoading=false,weatherError='',sceneMoment='',sceneWeather='',nearbyCoords=null,nearbyActive=false,nearbyLoading=false,nearbyError='',nearbyPets=[],nearbyMeetups=[],lastPresence=0,otpEmail='';
const getZone=()=>weather?.timezone||deviceTimeZone();
function optInWeather(){try{return localStorage.getItem('lumiwild-weather-optin')==='yes'}catch{return false}}
function setWeatherPreference(on){try{localStorage.setItem('lumiwild-weather-optin',on?'yes':'no')}catch{}}
async function refreshWeather(ask=false){
 if(weatherLoading)return;weatherLoading=true;weatherError='';
 try{weatherCoords=await requestLocation();weather=await currentWeather(weatherCoords);setWeatherPreference(true);if(ask)toast('Cuaca lokal terhubung.');}
 catch(e){weatherError=e.message;if(ask)toast(e.message,true);}
 finally{weatherLoading=false;if(page==='home'&&!$('#modal')?.open)render();}
}
function stopWeather(){weather=null;weatherCoords=null;weatherError='';setWeatherPreference(false);render();toast('Cuaca lokal dinonaktifkan.');}
async function syncNearby(refreshPresence=false){
 if(!nearbyActive||!nearbyCoords||!user||nearbyLoading)return;
 const id=user.id;nearbyLoading=true;nearbyError='';
 try{if(refreshPresence||Date.now()-lastPresence>=100000){nearbyCoords=await requestLocation();if(user?.id!==id||!nearbyActive)return;await joinArea(nearbyCoords,{name:state.name,kind:state.kind,level:level(state)});lastPresence=Date.now();}
 const [p,m]=await Promise.all([listArea(),listMeetups()]);
 if(user?.id!==id||!nearbyActive)return;nearbyPets=p||[];nearbyMeetups=m||[];
 }catch(e){nearbyError=e.message;}
 finally{nearbyLoading=false;if(page==='nearby'&&!$('#modal')?.open)render();}
}
async function beginNearby(){
 if(!user){account();return;} if(nearbyLoading)return;
 if(!confirm('Aktifkan Taman Teman? Lokasi dibulatkan ke area sekitar 0,2° (bukan GPS tepat), lalu area, nama panggilan pet, spesies, dan level dikirim ke Lumiwild. Pet hanya terlihat sesama pemain yang mengaktifkan fitur ini.'))return;
 nearbyLoading=true;nearbyError='';render();
 try{nearbyCoords=await requestLocation();await joinArea(nearbyCoords,{name:state.name,kind:state.kind,level:level(state)});await social('profile',{name:state.name}).catch(()=>{});nearbyActive=true;lastPresence=Date.now();toast('Taman Teman aktif.');}
 catch(e){nearbyError=e.message;nearbyCoords=null;toast(e.message,true);}
 finally{nearbyLoading=false;render();if(nearbyActive)syncNearby();}
}
async function stopNearby(){try{if(nearbyActive&&user)await leaveArea();}catch(e){toast('Server belum merespons; visibilitas akan berakhir otomatis.',true);}nearbyActive=false;nearbyCoords=null;nearbyPets=[];nearbyMeetups=[];nearbyError='';if(page==='nearby')render();}
async function doInvite(target){try{await invitePet(target);toast('Undangan bermain dikirim.');await syncNearby();}catch(e){toast(e.message,true);}}
async function doResponse(target,accept){try{await respondMeetup(target,accept);toast(accept?'Pertemuan diterima.':'Undangan ditolak.');await syncNearby();}catch(e){toast(e.message,true);}}
function meetPet(id){const m=nearbyMeetups.find(m=>m.id===id&&m.status==='accepted');if(!m){toast('Undangan tidak tersedia.',true);return;}const seen=(state.metInvites||[]).includes(id);showModal('<div class="modal-title"><span>🐾</span><h2>'+esc(state.name)+' & '+esc(m.pet_name)+'</h2><p>Sahabat baru bertemu di Taman Teman.</p></div><div class="meet-show"><div class="nearby-pet">'+petMarkup(state.kind,true)+'</div><span class="heart">♥</span><div class="nearby-pet">'+petMarkup(m.pet_kind,true)+'</div></div><button class="primary full" data-do="meetPlay" data-target="'+esc(id)+'" '+(seen?'disabled':'')+'>'+(seen?'Sudah bermain bersama':'Ajak bermain & sapa')+'</button><button class="secondary full" data-page="friends">Buka daftar teman</button><button class="secondary full" data-do="close">Kembali</button>');}
function playMeet(id){if((state.metInvites||[]).includes(id)||!nearbyMeetups.some(m=>m.id===id&&m.status==='accepted'))return;try{const msg=action(state,'greet');state.metInvites=[...(state.metInvites||[]),id].slice(-100);persist();closeModal();render();toast(msg);ping(600);}catch(e){toast(e.message,true);}}

function relay(){return heading('Rune Relay','Arena teka-teki online · solo atau berdua secara bergantian.')+relayView({user,data:relayData,busy:relayBusy,error:relayError,esc});}
async function relayRequest(fn,showLoading=false){
 if(!user||relayBusy)return;const uid=user.id,seq=++relaySeq;relayBusy=true;relayError='';
 if(showLoading&&page==='relay')render();
 try{const d=await fn();if(user?.id!==uid||seq!==relaySeq)return;relayData=d;}
 catch(e){if(seq===relaySeq)relayError=e.message;}
 finally{if(seq===relaySeq){relayBusy=false;if(page==='relay'&&!$('#modal')?.open)render();}}
}
const refreshRelay=()=>relayRequest(()=>relayState());
async function startRelay(invite=null){if(!user){account();return;}page='relay';render();await relayRequest(()=>relayStart(invite),true);}
async function moveRelay(answer){const s=relayData?.session;if(!s?.active||!s.myTurn||relayBusy)return;await relayRequest(()=>relayMove(s.id,s.step,answer),true);}
function ping(note=420){if(!state.sound)return;try{audioCtx??=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();let o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.setValueAtTime(note,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(note*1.45,audioCtx.currentTime+.12);g.gain.setValueAtTime(.065,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.24);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.25);}catch{}}
const nav=[['home','⌂','Habitat'],['explore','✧','Ekspedisi'],['garden','❀','Kebun'],['workshop','▤','Tas & toko'],['friends','👥','Teman'],['journal','♡','Kenangan']];
function persist(sync=true){try{localStorage.setItem(user?'lumiwild-'+user.id:key,JSON.stringify(state));}catch{}if(sync&&user&&cloudReady&&!syncBlocked){dirty=true;clearTimeout(saveTimer);saveTimer=setTimeout(syncNow,900);}}
async function syncNow(){if(!user||!cloudReady||syncBlocked||saving||!dirty)return;saving=true;dirty=false;const belong=user.id;cloudState='Menyimpan…';updateCloudLabel();try{const rev=await saveCloud(belong,structuredClone(state),revision);if(user?.id!==belong)return;revision=rev;cloudState='Tersinkron';}catch(e){if(user?.id!==belong)return;dirty=true;syncBlocked=e.message==='CONFLICT'||e.code==='23505';cloudState=syncBlocked?'Konflik penyimpanan':'Gagal sinkron';toast(syncBlocked?'Data di perangkat lain berubah. Buka Akun untuk memuat cloud.':'Sinkron gagal. Data aman di perangkat ini.',true);}finally{saving=false;updateCloudLabel();if(dirty&&!syncBlocked&&cloudState==='Tersinkron')saveTimer=setTimeout(syncNow,300);}}
async function attachSession(session){const next=session?.user||null;if(!next&&!user)return;if(next?.id===user?.id&&cloudReady)return;const token=++identitySeq;clearTimeout(saveTimer);cloudReady=false;syncBlocked=false;dirty=false;if(user?.id!==next?.id){nearbyActive=false;nearbyCoords=null;nearbyPets=[];nearbyMeetups=[];lastPresence=0;relaySeq++;relayData=null;relayBusy=false;relayError='';}user=next;revision=0;if(!next){state=getLocal(key)||fresh();adopted=!!getLocal(key);cloudState='Mode tamu';center.refreshInbox();render();return;}cloudState='Memuat cloud…';updateCloudLabel();let local=getLocal('lumiwild-'+next.id);try{const data=await loadCloud(next.id);if(token!==identitySeq)return;if(data&&validSave(data.state)){state=data.state;revision=data.revision;}else{state=local||structuredClone(state);revision=0;}cloudReady=true;adopted=true;advance(state);cloudState='Cloud terhubung';persist(!data);center.refreshInbox();render();if(page==='relay')refreshRelay();}catch(e){if(token!==identitySeq)return;state=local||state;cloudState='Cloud gagal dimuat';syncBlocked=true;render();toast('Tidak dapat memuat cloud. Coba lagi melalui Akun.',true);}}
function updateCloudLabel(){document.querySelectorAll('[data-cloud]').forEach(e=>e.textContent=cloudState)}
function toast(msg,error=false){const el=$('#toast');if(!el)return;el.textContent=msg;el.className='toast visible'+(error?' error':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='toast',3400);}
function run(type,arg){
 const animated=['pet','talk','walk','train'].includes(type)&&['home','playroom'].includes(page);
 try{
  const completed=type==='runnerClaim'&&state.runnerRun?{score:runnerScore(state.runnerRun),distance:Math.floor(state.runnerRun.distance),board:state.runnerRun.style?.board||'leaf',outfit:state.runnerRun.style?.outfit||'none'}:null;
  if(type==='runnerStart')arg={weather:weather?.kind||'clear',moment:dayMoment()};
  let msg=action(state,type,arg);adopted=true;if(type==='explore')page='explore';
  if(animated)beginReaction(type);
  persist();render();if(type==='explore'||type==='upgradeExp')window.scrollTo({top:0,behavior:'instant'});
  if(completed)submitRunnerScore(completed);
  if(!animated)toast(msg);ping(type==='quest'?620:430);
 }catch(e){
  if(animated){beginReaction(type,'Aku perlu istirahat sebentar.');paintReaction();}else toast(e.message,true);
 }
}
async function loadRunnerBoard(){
 const seq=++runnerOnlineSeq;if(!user||!cloudReady){runnerOnline={loading:false,error:'',data:null};if(page==='runner')render();return;}
 runnerOnline={...runnerOnline,loading:true,error:''};if(page==='runner')render();
 try{await social('profile',{name:state.name});const data=await runnerSocial('leaderboard');if(seq!==runnerOnlineSeq)return;runnerOnline={loading:false,error:'',data};}
 catch(e){if(seq!==runnerOnlineSeq)return;runnerOnline={loading:false,error:'Peringkat belum dapat dimuat.',data:null};}
 if(page==='runner')render();
}
async function submitRunnerScore(result){
 if(!user||!cloudReady)return;
 try{await social('profile',{name:state.name});runnerOnline.data=await runnerSocial('submit',result);runnerOnline.error='';if(page==='runner')render();}catch{}
}
function beginReaction(type,override){
 clearTimeout(reactionTimer);reaction={type,until:Date.now()+3200,override};
 reactionTimer=setTimeout(()=>{reaction=null;clearReaction();},3200);
}
function clearReaction(){
 document.querySelectorAll('[data-reaction]').forEach(el=>{el.removeAttribute('data-reaction');el.querySelectorAll('.reaction-effects').forEach(x=>x.remove());});
 const speech=$('.habitat-character .speech,.room-character .speech');
 if(speech&&speech.dataset.restText!==undefined){speech.textContent=speech.dataset.restText;delete speech.dataset.restText;}
}
function paintReaction(){
 const el=$('.habitat-character,.room-character');if(!el||!reaction)return;
 el.dataset.reaction=reaction.type;
 el.querySelectorAll('.reaction-effects').forEach(x=>x.remove());
 el.insertAdjacentHTML('beforeend',reactionMarkup(reaction.type));
 const speech=el.querySelector('.speech');if(speech){speech.dataset.restText=speech.textContent;speech.textContent=reaction.override||reactionSpeech[reaction.type];}
}
function countdown(t){const n=Math.max(0,Math.ceil((t-Date.now())/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function dayMoment(){const h=Number(new Intl.DateTimeFormat('en-GB',{timeZone:getZone(),hour:'2-digit',hourCycle:'h23'}).format(new Date()));return h>=6&&h<17?'day':h>=17&&h<19?'sunset':'night'}
function weatherOverlay(){if(!weather||!['rain','storm','snow'].includes(weather.kind))return '';return '<div class="rain-layer '+(weather.kind==='snow'?'snow-layer':'')+'">'+Array.from({length:34},(_,i)=>'<i style="left:'+((i*37)%100)+'%;animation-delay:-'+(i%9)*.13+'s;animation-duration:'+(weather.kind==='snow'?3+i%3:.5+(i%5)*.13)+'s">'+(weather.kind==='snow'?'❄':'')+'</i>').join('')+'</div>'}
function weatherLabel(){return weather?weather.icon+' '+weather.label+' · '+Math.round(weather.temp)+'°C':dayMoment()==='night'?'☾ Malam':dayMoment()==='sunset'?'◐ Senja':'☀ Siang'}

function petMarkup(kind=state.kind,mini=false){return templatePet(kind,mini,state.sleeping);}
function header(){
 const rings=[['hunger','🍓','Kenyang'],['mood','😊','Bahagia'],['energy','⚡','Energi'],['clean','🫧','Bersih']];
 return '<header class="topbar cozy-hud"><button class="hud-pet" data-page="journal"><span class="hud-level" style="--progress:'+(state.xp%100)+'%">'+level(state)+'</span><span><b>'+esc(state.name)+'</b><small>'+state.xp%100+'/100 XP</small></span></button><div class="hud-needs">'+rings.filter(([k])=>k in state.stats).map(([k,ic,label])=>'<span class="need-ring" title="'+label+' '+Math.round(state.stats[k])+'%" style="--value:'+Math.round(state.stats[k])+'%"><i>'+ic+'</i></span>').join('')+'</div><div class="top-right"><span class="coin-pill">🪙 <b>'+state.coins+'</b></span><span class="coin-pill gem-pill">💎 <b>'+(state.gems||0)+'</b></span><button class="icon-button inbox-button" data-page="friends" aria-label="Notifikasi teman dan undangan">🔔<span class="inbox-count" data-inbox-count '+(center.unread()?'':'hidden')+'>'+ (center.unread()||'') +'</span></button><button class="icon-button world-menu-btn" data-do="worldMenu" aria-label="☰ Menu">☰</button><button class="icon-button" data-do="sound" aria-label="Suara">'+(state.sound?'♪':'♩')+'</button><button class="account-btn" data-do="account" aria-label="Akun dan cloud"><span class="avatar">✿</span></button></div></header>';
}
function sidebar(){return '<aside class="sidebar"><div class="nav-heading">DUNIAMU</div><nav>'+nav.map(([id,icon,label])=>'<button class="nav-item '+(page===id?'selected':'')+'" data-page="'+id+'"><span>'+icon+'</span>'+label+(page===id?'<i></i>':'')+'</button>').join('')+'</nav><div class="sidebar-card"><span class="sidebar-star">✧</span><div class="mini-label">PET & KAMU</div><h3>Ikatan yang tumbuh</h3><p>Setiap perhatian kecil menjadi kenangan besar.</p><div class="bond-row"><span>♡ Bond</span><b>'+state.bond+'</b></div><div class="track"><i style="width:'+Math.min(state.bond,100)+'%"></i></div></div><button class="help-link" data-do="help">ⓘ &nbsp; Cara bermain</button></aside>'}
const rooms=[['home','🏡','Habitat'],['kitchen','🍓','Dapur'],['bath','🛁','Mandi'],['bedroom','🌙','Tidur'],['playroom','🎮','Main'],['garden','🌻','Kebun']];
const roomIndex=()=>rooms.findIndex(([id])=>id===page);
function mobileNav(){const links=rooms.some(([id])=>id===page)?rooms:nav;return '<nav class="mobile-nav">'+links.map(([id,ic,n])=>'<button class="'+(page===id?'selected':'')+'" data-page="'+id+'"><span>'+ic+'</span><small>'+n+'</small></button>').join('')+'</nav>'}
function stepRoom(dir){const i=roomIndex();page=rooms[(i+dir+rooms.length)%rooms.length][0];render();}
function roomView(){
 const careKind={bath:'bath',kitchen:'feed',playroom:'play'}[page];
 if(careKind)return careRoom(careKind,petMarkup(),weatherLabel());
 const configs={
 bedroom:['Kamar Tidur','bedroom',state.sleeping?'Zzz… mimpi indah':'Selamat pagi! Aku sudah segar~',state.sleeping?'💡 Nyalakan lampu (Bangun)':'💡 Matikan Lampu (Tidur)',state.sleeping?'wake':'sleep'],
 kitchen:['Dapur','kitchen','Aku lapar!','🍓 Beri makan','feed'],
 bath:['Kamar Mandi','bath','Ayo mandi busa!','🫧 Mandi','clean'],
 playroom:['Ruang Bermain','playroom','Ayo bermain!','🎮 Main bersama','play']
 };
 const [title,theme,bubble,button,action]=configs[page];const i=roomIndex();
 return '<section class="room-stage room-'+theme+(state.sleeping&&page==='bedroom'?' lights-off':'')+'"><div class="room-toolbar"><span class="room-label">'+title+'</span><span class="room-weather">'+weatherLabel()+'</span><div><button data-do="roomShop">🛍️ Toko</button><button data-page="friends">👥 Teman</button><button data-page="journal">📖 Kenangan</button></div></div><button class="room-arrow prev" data-room-step="-1" aria-label="Ruang sebelumnya">‹</button><button class="room-arrow next" data-room-step="1" aria-label="Ruang berikutnya">›</button><div class="room-character"><div class="speech">'+bubble+'</div><button class="pet-click" data-care="pet" aria-label="Elus pet">'+petMarkup()+'</button></div><button class="room-action" data-type="'+action+'">' +button+'</button>'+(page==='playroom'?'<div class="room-links"><button data-page="explore">✧ Ekspedisi</button><button data-page="dashboard">Aktivitas & misi</button></div>':'')+'</section>';
}
function heading(title,desc){return '<div class="page-heading"><div><div class="eyebrow"><span>✧</span> DUNIA LUMIWILD</div><h1>'+title+'</h1><p>'+desc+'</p></div><span class="day-chip">☀ &nbsp; Hari '+(Math.floor((Date.now()-state.born)/86400000)+1)+'</span></div>'}
function forest(){const trees=Array.from({length:9},(_,i)=>'<i class="tree tree-'+i+'"><b></b><em></em></i>').join('');const stars=Array.from({length:17},(_,i)=>'<i class="dust" style="--x:'+((i*37+11)%94)+'%;--y:'+((i*23+12)%63)+'%;--d:'+(i%5)+'s"></i>').join('');return '<div class="forest '+dayMoment()+' '+(weather?.kind||'')+'"><div class="orb"></div><div class="cloud cloud1"></div><div class="cloud cloud2"></div>'+stars+'<div class="mountain m1"></div><div class="mountain m2"></div><div class="hill hill1"></div><div class="hill hill2"></div>'+trees+'<div class="ground"></div><div class="pond"></div><div class="path"></div><span class="plants one">❀ ✿</span><span class="plants two">✿ ❁</span><span class="mushrooms left">🍄</span><span class="mushrooms right">🌼</span></div>'}
function habitat(){let bubble=Date.now()-(state.lastActions.walk||0)<5000?'Ayo jalan-jalan!':Date.now()-(state.lastActions.talk||0)<5000?'Aku mendengarkan!':Date.now()-(state.lastActions.train||0)<5000?'Aku belajar trik baru!':state.expedition?'Sedang menjelajah…':state.sleeping?'Zzz… mimpi indah':state.stats.hunger<40?'Perutku berbunyi…':state.stats.health<50?'Aku butuh perhatian.':'Aku senang kamu datang!';return '<section class="habitat-card"><div class="scene">'+forest()+weatherOverlay()+'<div class="scene-top"><span class="glass">✧ &nbsp; Whispering Grove</span><div class="weather-controls"><button class="glass" data-page="workshop">🛍️ Toko</button><button class="glass" data-page="friends">👥 Teman</button><button class="glass" data-page="journal">📖 Kenangan</button><span class="glass weather">'+weatherLabel()+'</span><button class="glass" data-do="'+(weather?'stopWeather':'enableWeather')+'" aria-label="'+(weather?'Nonaktifkan cuaca lokal':'Aktifkan cuaca lokasi')+'">'+(weather?'⏻':'📍 Cuaca lokal')+'</button></div></div><div class="pet-center '+(Date.now()-(state.lastActions.walk||0)<4000?'walking':'')+'"><div class="speech">'+bubble+'</div>'+'<button class="pet-click" data-care="pet" aria-label="Elus pet">'+petMarkup()+'</button>'+(state.expedition?'<button class="pet-trip-badge" data-page="explore" aria-label="Lihat ekspedisi">🧭</button>':'')+'</div>'+(state.decor?'<div class="scene-decor">'+items[state.decor].icon+'</div>':'')+(!state.expedition&&!state.sleeping?'<div class="world-actions"><button data-do="walk">🐾 Jalan-jalan</button><button data-do="talk">💬 Bicara</button><button data-do="train">🎯 Latih trik</button></div>':'')+'<div class="scene-foot"><span>♡ &nbsp; '+(state.sleeping?'Beristirahat':state.expedition?'Petualangan':personality(state))+'</span><button class="glass" data-do="rename">✎ &nbsp; Ubah nama</button></div></div><div class="weather-source"><span data-local-clock>'+esc(localClock(getZone()))+'</span> · '+(weather?'Cuaca lokal · <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>':'Waktu perangkat · Cuaca lokasi belum diaktifkan')+'</div><div class="pet-meta"><div><div class="pet-name">'+esc(state.name)+' <span class="species-chip">'+species[state.kind].name+'</span></div><div class="meta-small">'+stage(state)+' · '+personality(state)+'</div></div><div class="level-box"><div><b>Level '+level(state)+'</b><small>'+state.xp%100+'/100 XP</small></div><div class="track"><i style="width:'+(state.xp%100)+'%"></i></div></div></div></section>'}
function status(){return '<section class="panel status"><div class="panel-head"><h2>Status '+esc(state.name)+'</h2><span class="live">● '+(state.sleeping?'Tidur':state.expedition?'Di luar':'Aktif')+'</span></div>'+Object.entries(statInfo).map(([k,v])=>'<div class="stat"><div class="stat-label"><span class="stat-icon" style="--accent:'+v.color+'">'+v.icon+'</span><span>'+v.name+'</span><b data-stat="'+k+'">'+Math.round(state.stats[k])+'%</b></div><div class="track"><i data-bar="'+k+'" style="width:'+state.stats[k]+'%;background:'+v.color+'"></i></div></div>').join('')+'<div class="status-note">✧ &nbsp; Kondisi berubah sesuai waktu dan perawatan.</div></section>'}
function care(){let acts=[['feed','🍓','Makan','Beri manis'],['clean','🫧','Mandi','Bersihkan pet'],['play','🧸','Bermain','Tambah bahagia'],[state.sleeping?'wake':'sleep','🌙',state.sleeping?'Bangun':'Tidur','Pulihkan energi'],['pet','♡','Elus','Tambah ikatan'],['rest','🍵','Istirahat','Energi instan']];return '<section class="care-panel"><div class="section-title"><h2>Waktu merawat</h2><span>Perhatian kecil, setiap hari.</span></div><div class="care-grid">'+acts.map(([id,ic,n,d])=>'<button class="care-action" data-do="'+id+'"><span class="care-icon '+id+'">'+ic+'</span><b>'+n+'</b><small>'+d+'</small></button>').join('')+'</div></section>'}
function missions(){return '<section class="panel missions"><div class="panel-head"><h2>Misi harian</h2><span class="count">'+state.claimed.length+'/'+quests.length+'</span></div>'+quests.map(q=>{const n=Math.min(q.target,state.daily[q.id]||0),claimed=state.claimed.includes(q.id);return '<div class="quest"><div class="quest-icon">'+q.icon+'</div><div class="quest-content"><b>'+q.name+'</b><small>'+q.desc+' · '+n+'/'+q.target+'</small><div class="track"><i style="width:'+n/q.target*100+'%"></i></div></div><button class="reward '+(n===q.target&&!claimed?'ready':'')+'" data-type="quest" data-arg="'+q.id+'" '+(claimed||n<q.target?'disabled':'')+'>'+(claimed?'✓':'✦ '+q.reward)+'</button></div>'}).join('')+'</section>'}
function home(){
 if(homeCare)return '<section class="habitat-stage care-home"><button class="care-back" data-do="cancelCare">‹ Kembali</button>'+careMarkup(homeCare,petMarkup())+'</section>';
 return '<section class="habitat-stage"><div class="room-toolbar"><span class="room-label">Habitat</span><span class="room-weather">'+weatherLabel()+'</span><div><button data-do="roomShop">🛍️ Toko</button><button data-page="friends">👥 Teman</button><button data-page="journal">📖 Kenangan</button></div></div><button class="room-arrow prev" data-room-step="-1" aria-label="Ruang sebelumnya">‹</button><button class="room-arrow next" data-room-step="1" aria-label="Ruang berikutnya">›</button><div class="habitat-character"><div class="speech">'+(state.sleeping?'Zzz… mimpi indah':state.stats.hunger<40?'Perutku berbunyi…':'Aku senang kamu datang! ✨')+'</div><button class="pet-click" data-care="pet" aria-label="Elus pet">'+petMarkup()+'</button></div>'+(state.decor&&items[state.decor]?'<div class="habitat-decor" aria-label="Dekorasi habitat">'+items[state.decor].icon+'</div>':'')+'<div class="habitat-actions"><button data-care="pet">💕 Elus</button><button data-care="talk">💬 Bicara</button><button data-care="walk">🐾 Jalan-jalan</button><button data-care="train">✨ Latih Trik</button></div></section>';
}
function dashboard(){
 return heading('Aktivitas & misi','Pantau kondisi pet dan klaim hadiah harian.')+
 '<div class="activity-stack">'+status()+missions()+eventView(state,weather,dayMoment()==='night',esc)+'<section class="panel"><h2>Game Center</h2><p>Seedwind, Adventure League, UNO dan domino.</p><button class="primary" data-page="games">🎮 Buka Game Center</button></section>'+runnerBanner(state)+
 '<section class="minigame-banner"><div class="game-art">⭐</div><div><h2>Star Catch</h2><p>Tangkap bintang, kumpulkan koin & XP.</p></div><button class="primary" data-do="minigame">Mainkan →</button></section>'+
 '<button class="primary full" data-page="explore">🧭 Buka ekspedisi</button></div>';
}
function explore(){
 const running=state.expedition;
 if(running?.run){const z=zones.find(z=>z.id===running.id);return heading('Ekspedisi aktif','Bermain bersama pet. Penemuanmu menjadi XP dan hadiah.')+((running.run.mode==='arcade'&&!running.run.done)?arcadeView(running.run,z):adventureView(running.run,z,petMarkup,state.kind))+((running.run.mode!=='arcade'&&!running.run.done)?'<button class="primary full" data-do="upgradeExp">Buka arena real-time baru</button>':'');}
 if(running)return heading('Ekspedisi lama','Selesaikan petualangan yang dimulai di versi sebelumnya.')+'<div class="expedition-running"><span>🧭</span><div><h2>'+zones.find(z=>z.id===running.id).name+'</h2><p data-timer="'+running.ready+'">'+(Date.now()>=running.ready?'Perjalanan selesai!':'Kembali dalam '+countdown(running.ready))+'</p></div><button class="primary" data-type="claimExp" '+(Date.now()<running.ready?'disabled':'')+'>Klaim penemuan</button><button class="primary" data-do="upgradeExp">Buka arena real-time baru</button></div>';
 return center.view('explore');
}
function nearby(){return heading('Teman terdekat','Temukan pet di area perkiraan dan kirim permintaan teman.')+nearbyView({user,active:nearbyActive,pets:nearbyPets,meetups:nearbyMeetups,loading:nearbyLoading,error:nearbyError},petMarkup,esc)}
function garden(){return gardenStage(state,gardenTool,weatherLabel());}
function workshop(){return workshopView(state,shopTab,heading);}

function journal(){return heading('Kenangan '+esc(state.name),'Jejak persahabatan yang tumbuh dari hari ke hari.')+evolutionView(state,esc)+'<div class="journal-grid"><section class="panel profile"><div class="profile-pet">'+petMarkup(state.kind,true)+'</div><h2>'+esc(state.name)+'</h2><p>'+species[state.kind].name+' · '+stage(state)+'</p><div class="profile-metrics"><div><b>'+level(state)+'</b><span>Level</span></div><div><b>'+state.bond+'</b><span>Bond</span></div><div><b>'+state.memories.length+'</b><span>Kenangan</span></div></div><h3>Album koleksi</h3><div class="memory-list">'+state.memories.map(m=>'<div>✧ '+esc(m)+'</div>').join('')+'</div><button class="secondary full" data-do="rename">Ubah nama</button></section><section class="panel timeline"><h2>Jurnal petualangan</h2>'+state.journal.map(j=>'<div class="journal-entry"><span>'+esc(j.icon)+'</span><div><b>'+esc(j.text)+'</b><small>'+new Date(j.time).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})+'</small></div></div>').join('')+'</section></div>'}
 function render(){if(page!=='home')homeCare=null;gardenCleanup?.();gardenCleanup=null;roomCareCleanup?.();roomCareCleanup=null;const scroll=renderedPage===page?($('.layout')?.scrollTop||0):0;state.timezone=getZone();advance(state);sceneMoment=dayMoment();sceneWeather=weather?.kind||'';const oldToast=$('#toast');document.body.classList.toggle('runner-mode',page==='runner');document.body.classList.toggle('garden-mode',page==='garden');document.body.classList.toggle('habitat-home',page==='home');document.body.classList.toggle('room-mode',['bedroom','kitchen','bath','playroom'].includes(page));if(page==='runner'){upgradeRunner(state.runnerRun);$('#app').innerHTML=runnerPage(state,{...runnerOnline,user:!!user})+'<div id="toast" class="toast" role="status"></div>';}else{$('#app').innerHTML=header()+'<div class="layout">'+sidebar()+'<main>'+({home,dashboard,explore,garden,workshop,journal,nearby,relay,games:()=>center.view('games'),friends:()=>center.view('friends'),bedroom:roomView,kitchen:roomView,bath:roomView,playroom:roomView}[page]())+'<footer>✳ Lumiwild <span>·</span> Dunia kecil, sahabat besar.</footer></main></div>'+mobileNav()+'<div id="toast" class="toast" role="status"></div>';}if(oldToast?.classList.contains('visible')){$('#toast').replaceWith(oldToast);if(!toastTimer)oldToast.classList.remove('visible');}if(page==='home'&&homeCare)roomCareCleanup=mountCare($('.layout .care-activity'),state,(kind,arg)=>{homeCare=null;run(kind,arg);});
 if(['games','friends','explore'].includes(page))center.mount();
 if(page==='garden')gardenCleanup=mountGarden($('.garden-stage'),()=>gardenTool,id=>{gardenTool=id;},i=>{
 const g=state.garden[i];
 if(gardenTool==='seed'&&!g)run('plant',i);
 else if(gardenTool==='water'&&g&&!g.watered&&g.ready>Date.now())run('water',i);
 else if(gardenTool==='harvest'&&g&&g.ready<=Date.now())run('harvest',i);
 else toast('Pilih alat yang sesuai untuk petak ini.',true);
 });
 if(['bath','kitchen','playroom'].includes(page)){
 const root=$('.layout .care-activity');
 roomCareCleanup=mountCare(root,state,(kind,arg)=>run(kind==='bath'?'bathComplete':kind,arg));
 }
 if($('.layout'))$('.layout').scrollTop=scroll;renderedPage=page;if(reaction&&reaction.until>Date.now())paintReaction();if(!$('#modal'))document.body.append(Object.assign(document.createElement('dialog'),{id:'modal'}));}
function startCare(kind){
 if(state.sleeping||state.expedition){toast('Bangunkan pet atau selesaikan ekspedisi dahulu.',true);return;}
 const last=state.lastActions[kind]||0;
 if(Date.now()-last<({walk:15000,talk:15000,train:30000,pet:30000}[kind]||0)){toast('Tunggu sebentar sebelum mengulang aksi.',true);return;}
 homeCare=kind;render();
}
function showModal(content){let d=$('#modal');d.innerHTML='<button class="close-modal" data-do="close" aria-label="Tutup">×</button>'+content;if(!d.open)d.showModal();}
function closeModal(){modalCareCleanup?.();modalCareCleanup=null;if(game)stopGame(false);$('#modal')?.close();}
function adopt(){showModal('<div class="modal-title"><span>🥚</span><h2>Temukan sahabatmu</h2><p>Pilih spesies, beri nama, dan mulailah petualangan.</p></div><form id="adopt-form"><div class="species-options">'+Object.entries(species).map(([k,v],i)=>'<label><input type="radio" name="kind" value="'+k+'" '+(!i?'checked':'')+'><span>'+petMarkup(k,true)+'<b>'+v.name+'</b><small>'+v.feature+'</small></span></label>').join('')+'</div><label class="field">Nama pet<input name="name" maxlength="20" required value="Lumi"></label><button class="primary full" type="submit">Adopsi pet</button></form>')}
function account(){
 if(!cloudConfigured){showModal('<div class="modal-title"><span>☁️</span><h2>Mode lokal</h2><p>Cloud belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY untuk mengaktifkan akun.</p></div><button class="primary full" data-do="close">Lanjut bermain</button>');return;}
 if(user){showModal('<div class="modal-title"><span>☁️</span><h2>Akun & cloud</h2><p>'+esc(user.email||'Akun terhubung')+'</p></div><div class="account-state"><b data-cloud>'+esc(cloudState)+'</b><p>Progress tersimpan di perangkat ini dan disinkron ke akun.</p></div><button data-do="sync" class="primary full" '+(syncBlocked?'disabled':'')+'>Sinkronkan sekarang</button><button data-do="reloadCloud" class="secondary full">Muat ulang dari cloud</button><button data-do="logout" class="secondary full">Keluar akun</button>');return;}
 otpEmail='';showModal('<div class="modal-title"><span>☁️</span><h2>Simpan duniamu</h2><p>Masuk dengan Google atau verifikasi email menggunakan kode OTP.</p></div><button class="secondary full google-btn" data-do="googleAuth"><span class="google-mark">G</span> Lanjutkan dengan Google</button><div class="auth-separator">ATAU EMAIL</div><form id="otp-start"><label class="field">Email / Gmail<input name="email" type="email" required autocomplete="email" placeholder="nama@gmail.com"></label><p class="form-note" id="auth-note"></p><button class="primary full">Kirim kode verifikasi</button></form><button class="secondary full" data-do="passwordAuth">Masuk dengan password</button>');
}
function otpForm(email){showModal('<div class="modal-title"><span>✉️</span><h2>Verifikasi email</h2><p>Masukkan kode yang dikirim ke '+esc(email)+'. Jika email masih berisi tautan, gunakan tautan verifikasi tersebut.</p></div><form id="otp-verify"><label class="field">Kode OTP<input name="token" type="text" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" minlength="6" maxlength="10" placeholder="123456"></label><p id="auth-note" class="form-note"></p><button class="primary full">Verifikasi & masuk</button></form><button class="secondary full" data-do="resendOtp">Kirim ulang kode</button><button class="secondary full" data-do="account">Ganti email</button>');}
function passwordForm(){showModal('<div class="modal-title"><span>☁️</span><h2>Masuk dengan password</h2><p>Untuk pemain dengan akun sebelumnya.</p></div><form id="auth-form"><label class="field">Email<input name="email" type="email" required autocomplete="email"></label><label class="field">Password<input name="password" type="password" minlength="6" required autocomplete="current-password"></label><p class="form-note" id="auth-note"></p><button class="primary full" name="mode" value="login">Masuk</button><button class="secondary full" name="mode" value="signup">Daftar akun</button></form><button class="secondary full" data-do="account">Metode lain</button>');}
async function sendOtp(email){const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:location.origin}});if(error)throw error;otpEmail=email;otpForm(email);}
async function googleAuth(){const note=$('#auth-note');try{const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin}});if(error)throw error;}catch(e){if(note)note.textContent=e.message;if(note)note.textContent='Google belum dapat digunakan: '+e.message;toast('Google Sign-In belum aktif atau sedang bermasalah.',true);}}
const arcadeKeys=new Set();let arcadePointer=null,arcadeHeld=null,arcadeAt=0,arcadeSave=0,arcadeRun=null;
const arcadeKeyMap={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right',W:'up',A:'left',S:'down',D:'right'};
function activeArcade(){const r=state.expedition?.run;return page==='explore'&&r?.mode==='arcade'&&!r.done&&!$('#modal')?.open?r:null;}
document.addEventListener('keydown',e=>{if(!activeArcade()||!arcadeKeyMap[e.key]||e.target.matches('input,textarea'))return;e.preventDefault();arcadeKeys.add(arcadeKeyMap[e.key]);});
document.addEventListener('keyup',e=>{if(arcadeKeyMap[e.key])arcadeKeys.delete(arcadeKeyMap[e.key]);});
function arcadeDirection(e){const el=e.target.closest('[data-arcade-dir]');if(el){arcadeHeld=el.dataset.arcadeDir;el.setPointerCapture?.(e.pointerId);e.preventDefault();return true;}return false;}
function arcadePoint(e,canvas){let rect=canvas.getBoundingClientRect();arcadePointer={x:(e.clientX-rect.left)/rect.width*WIDTH,y:(e.clientY-rect.top)/rect.height*HEIGHT,id:e.pointerId};}
document.addEventListener('pointerdown',e=>{if(!activeArcade())return;if(arcadeDirection(e))return;const c=e.target.closest('#arcade-canvas');if(c){e.preventDefault();c.setPointerCapture?.(e.pointerId);arcadePoint(e,c);}});
document.addEventListener('pointermove',e=>{if(arcadePointer?.id===e.pointerId&&$('#arcade-canvas'))arcadePoint(e,$('#arcade-canvas'));});
function clearArcadeInput(){arcadeHeld=null;arcadePointer=null;arcadeKeys.clear();}
document.addEventListener('pointerup',()=>{arcadeHeld=null;arcadePointer=null;});document.addEventListener('pointercancel',clearArcadeInput);window.addEventListener('blur',clearArcadeInput);
function arcadeFrame(t){
 requestAnimationFrame(arcadeFrame);const r=activeArcade(),c=$('#arcade-canvas');if(!r||!c){if(arcadeRun&&arcadeRun.done){if(page==='explore'&&state.expedition?.run===arcadeRun&&c){persist();render();}}arcadeAt=t;arcadeRun=null;clearArcadeInput();return;}
 if(arcadeRun!==r){arcadeRun=r;arcadeAt=t;clearArcadeInput();}
 const keys=new Set(arcadeKeys);if(arcadeHeld)keys.add(arcadeHeld);
 let x=Number(keys.has('right'))-Number(keys.has('left')),y=Number(keys.has('down'))-Number(keys.has('up'));
 if(arcadePointer){const dx=arcadePointer.x-r.x,dy=arcadePointer.y-r.y,m=Math.hypot(dx,dy);if(m>9){x=dx/m;y=dy/m;}}
 const score=r.score,lives=r.lives;
 stepArcade(r,{x,y},Math.min(.075,(t-arcadeAt)/1000),Date.now());arcadeAt=t;
 if(r.done){state.updated=Date.now();persist();render();clearArcadeInput();ping(670);return;}
 drawArcade(c,r,state.kind);const sc=$('[data-arcade-score]'),li=$('[data-arcade-lives]'),tm=$('[data-adventure-timer]'),msg=$('[data-arcade-message]');
 if(sc)sc.textContent=r.score+' / '+r.goal;if(li)li.textContent='♥'.repeat(Math.max(0,r.lives))+'♡'.repeat(3-Math.max(0,r.lives));if(tm)tm.textContent=r.activated?Math.max(0,Math.ceil((r.deadline-Date.now())/1000))+' dtk':'Siap';if(msg)msg.textContent=r.activated?r.message:'Gerakkan pet untuk memulai!';
 if(score!==r.score||lives!==r.lives||r.activated&&t-arcadeSave>6000){arcadeSave=t;state.updated=Date.now();persist(score!==r.score||lives!==r.lives);if(score!==r.score)ping(580);if(lives!==r.lives)ping(230);}
}
requestAnimationFrame(arcadeFrame);
// Discrete gestures: one intentional swipe moves one track or performs a complete action.
let runnerGestures=new Map(),runnerCommands=[],runnerAt=0,runnerSaved=0,runnerCurrent=null;
const runKeys={ArrowLeft:'left',ArrowRight:'right',a:'left',A:'left',d:'right',D:'right',' ':'jump',ArrowUp:'jump',w:'jump',W:'jump',ArrowDown:'slide',s:'slide',S:'slide'};
function runnerActive(){return page==='runner'&&state.runnerRun&&!state.runnerRun.done&&!state.runnerRun.paused&&!$('#modal')?.open;}
function resetRunnerInput(){runnerGestures.clear();runnerCommands=[];}
function pauseRunner(){if(runnerActive()){state.runnerRun.paused=true;state.runnerRun.jumpHeld=false;persist();render();}resetRunnerInput();}
function queueRunner(command){if(runnerActive()&&runnerCommands.length<8)runnerCommands.push(command);}
document.addEventListener('keydown',e=>{if(!runnerActive()||e.target.matches('input,textarea'))return;if(e.key==='Escape'||e.key.toLowerCase()==='p'){e.preventDefault();pauseRunner();return;}if(!runKeys[e.key])return;e.preventDefault();if(!e.repeat)queueRunner(runKeys[e.key]);});
document.addEventListener('pointerdown',e=>{if(!runnerActive()||e.button!==0)return;const control=e.target.closest('[data-run-dir]');if(control){e.preventDefault();queueRunner(control.dataset.runDir);return;}const canvas=e.target.closest('#seedwind-canvas');if(!canvas)return;e.preventDefault();canvas.setPointerCapture?.(e.pointerId);runnerGestures.set(e.pointerId,{x:e.clientX,y:e.clientY,width:canvas.clientWidth,used:false});});
function runnerGesture(e){const g=runnerGestures.get(e.pointerId);if(!g||g.used)return;const command=runnerSwipe(e.clientX-g.x,e.clientY-g.y,g.width);if(command){g.used=true;queueRunner(command);}}
document.addEventListener('pointermove',runnerGesture);
document.addEventListener('pointerup',e=>{runnerGesture(e);runnerGestures.delete(e.pointerId);});
document.addEventListener('pointercancel',e=>runnerGestures.delete(e.pointerId));
window.addEventListener('blur',pauseRunner);document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseRunner()});
function runnerFrame(t){
 requestAnimationFrame(runnerFrame);const c=$('#seedwind-canvas'),r=state.runnerRun;if(page!=='runner'||!c){runnerAt=t;runnerCurrent=null;resetRunnerInput();return;}
 if(runnerCurrent!==r){runnerCurrent=r;runnerAt=t;resetRunnerInput();}
 if(!r||r.done||r.paused){drawSeedwind(c,r,state.kind);runnerAt=t;return;}
 if($('#modal')?.open||document.hidden){pauseRunner();runnerAt=t;return;}
 const commands=runnerCommands.splice(0);
 const collection=r.collected,coins=r.runCoins,diamonds=r.diamonds,groves=r.groves,lives=r.lives;
 stepRunner(r,{commands},Math.min(.1,(t-runnerAt)/1000));runnerAt=t;
 if(r.done){state.updated=Date.now();persist();render();resetRunnerInput();ping(240);return;}
 drawSeedwind(c,r,state.kind);c.dataset.lane=String(r.lane);c.dataset.action=r.slide>0?'slide':r.height>0?'jump':'run';
 const set=(q,v)=>{const el=$(q);if(el)el.textContent=v;};
 set('[data-run-distance]',Math.floor(r.distance)+' m');set('[data-run-carried]',r.carried+' / 3');set('[data-run-groves]',r.groves);set('[data-run-coins]',r.runCoins||0);set('[data-run-diamonds]',r.diamonds||0);set('[data-run-lives]','♥'.repeat(r.lives)+'♡'.repeat(3-r.lives));set('[data-run-score]',runnerScore(r));set('[data-run-biome]',habitats[runnerBiome(r)].name);set('[data-run-difficulty]',runnerDifficulty(r).name);set('[data-run-speed]',runnerSpeed(r).toFixed(1)+' m/s');set('[data-run-glide-text]',Math.round(r.glide*100)+'%');
 if($('[data-run-glide]'))$('[data-run-glide]').style.width=(r.glide*100)+'%';
 set('[data-run-message]',r.flash>0?r.message:(r.carried>=3?'Cari lingkar taman bercahaya!':'Kumpulkan benih cahaya.'));
 const magnet=$('[data-run-magnet]');if(magnet){magnet.hidden=!(r.magnet>0);const value=magnet.querySelector('b');if(value)value.textContent=Math.ceil(r.magnet);}
 if(r.groves!==groves||r.collected!==collection||r.runCoins!==coins||r.diamonds!==diamonds||r.lives!==lives){ping(r.diamonds!==diamonds?820:r.groves!==groves?720:r.lives!==lives?210:r.runCoins!==coins?640:560);state.updated=Date.now();persist(false);}
 if(t-runnerSaved>6500){runnerSaved=t;state.updated=Date.now();persist();}
}
requestAnimationFrame(runnerFrame);
function doAdventure(input){const r=state.expedition?.run;if(page!=='explore'||!r||r.done)return;const before=r.moves;try{action(state,'adventureInput',input);if(r.moves!==before||r.done){state.updated=Date.now();persist();render();ping(r.score>0?520:400);}}catch(e){toast(e.message,true);}}
function updateAdventure(){const r=state.expedition?.run;if(page!=='explore'||!r||r.mode==='arcade')return;advanceAdventure(r);const view=$('[data-adventure-done]');if(!view)return;if(view.dataset.adventureDone!==String(r.done)){persist();render();return;}const t=$('[data-adventure-timer]');if(t)t.textContent=Math.max(0,Math.ceil((r.deadline-Date.now())/1000))+' dtk';if(r.mode==='memory'){const reveal=$('[data-reveal]');if(reveal&&reveal.dataset.reveal==='show'&&Date.now()>=r.revealUntil)render();}if(r.mode==='timing'){const needle=$('.timing-needle');if(needle)needle.style.left=(fishingPhase(r)*100)+'%';}}
document.addEventListener('keydown',e=>{if(page!=='explore'||!state.expedition?.run||state.expedition.run.done||$('#modal')?.open||e.target.matches('input,textarea'))return;const r=state.expedition.run;const dirs={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'};let i=r.mode==='trail'?dirs[e.key]:r.mode==='timing'&&e.key===' '?'fish':r.mode==='lanes'&&['1','2','3'].includes(e.key)?'lane'+(Number(e.key)-1):r.mode==='memory'&&['1','2','3','4'].includes(e.key)?'gem'+(Number(e.key)-1):null;if(i){e.preventDefault();doAdventure(i);}});
function startGame(){if(state.sleeping||state.expedition||state.stats.energy<8){toast('Pet belum siap bermain.',true);return;}if(Date.now()-(state.lastActions.minigame||0)<18000){toast('Tunggu ronde berikutnya.',true);return;}showModal('<div class="modal-title"><span>⭐</span><h2>Star Catch</h2><p>Tangkap bintang yang berpindah dalam 15 detik.</p></div><div class="game-score"><span>Skor <b id="score">0</b>/12</span><span>Waktu <b id="game-time">15</b>d</span></div><div id="game-grid" class="game-grid"></div>');game={score:0,ends:Date.now()+15000,pos:Math.floor(Math.random()*9)};drawGame();game.interval=setInterval(()=>{if(!game)return;let remain=Math.ceil((game.ends-Date.now())/1000);if(remain<=0)stopGame(true);else $('#game-time').textContent=remain},100);}
function drawGame(){if(!game)return;$('#game-grid').innerHTML=Array.from({length:9},(_,i)=>'<button class="game-cell '+(i===game.pos?'star':'')+'" data-do="catch" data-i="'+i+'" aria-label="'+(i===game.pos?'Bintang':'Kotak kosong')+'">'+(i===game.pos?'⭐':'·')+'</button>').join('');$('#score').textContent=game.score;}
function stopGame(reward){if(!game)return;let score=game.score;clearInterval(game.interval);game=null;if(reward){closeModal();run('minigame',score);}}
document.addEventListener('click',async e=>{const el=e.target.closest('button,a[data-page]');if(!el||el.disabled)return;if(!el.closest('dialog'))el.blur();if(el.dataset.care){startCare(el.dataset.care);return;}if(el.dataset.runDir){if(e.detail===0)queueRunner(el.dataset.runDir);return;}if(el.dataset.roomStep){stepRoom(Number(el.dataset.roomStep));return;}if(el.dataset.adventure){doAdventure(el.dataset.adventure);return;}if(el.dataset.page){e.preventDefault();if(el.dataset.closeMenu)closeModal();if(page==='runner'&&el.dataset.page!=='runner'&&state.runnerRun&&!state.runnerRun.done){state.runnerRun.paused=true;state.runnerRun.jumpHeld=false;persist();}if(page==='runner'&&el.dataset.page!=='runner'&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});page=el.dataset.page;if(['explore','games'].includes(page))center.openCatalog();if(page==='runner'&&state.runnerRun&&!state.runnerRun.done){state.runnerRun.paused=true;state.runnerRun.jumpHeld=false;}if(el.dataset.craft)shopTab='craft';render();if(['games','friends','explore'].includes(page))center.mount();if(page==='runner'&&!state.runnerRun)loadRunnerBoard();if(page==='nearby'&&nearbyActive)syncNearby();if(page==='relay')refreshRelay();window.scrollTo({top:0,behavior:'instant'});return;}if(el.dataset.tab){shopTab=el.dataset.tab;render();return;}if(el.dataset.type){let arg=el.dataset.arg;run(el.dataset.type,arg==='none'?null:arg);return;}const d=el.dataset.do;if(!d)return;switch(d){case 'cancelCare':homeCare=null;render();break;case 'worldMenu':showModal('<div class="modal-title"><h2>Dunia Lumiwild</h2><p>Pilih ruangan atau aktivitas.</p></div><div class="menu-list">'+rooms.map(([id,ic,n])=>'<button class="secondary full" data-page="'+id+'" data-close-menu="1">'+ic+' '+n+'</button>').join('')+'<button class="primary full" data-page="dashboard" data-close-menu="1">🎯 Aktivitas & misi</button><button class="secondary full" data-page="explore" data-close-menu="1">🧭 Ekspedisi</button><button class="primary full" data-page="games" data-close-menu="1">🎮 Game Center</button></div>');break;case 'roomShop':page='workshop';shopTab='shop';render();break;case 'close':closeModal();break;case 'sound':state.sound=!state.sound;persist();render();if(state.sound)ping();break;case 'account':account();break;
case 'runnerBoard':await loadRunnerBoard();break;
case 'runnerCosmetic':run('runnerCosmetic',{category:el.dataset.category,value:el.dataset.value});break;
case 'runnerFullscreen':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){toast('Layar penuh tidak didukung browser ini.',true);}break;
case 'googleAuth':await googleAuth();break;
case 'passwordAuth':passwordForm();break;
case 'resendOtp':if(otpEmail){try{await sendOtp(otpEmail);toast('Permintaan kode dikirim.');}catch(e){const n=$('#auth-note');if(n)n.textContent=e.message;}}break;
case 'enableWeather':if(confirm('Izinkan lokasi untuk cuaca? Koordinat dibulatkan sekitar 5 km dan dikirim ke layanan Open-Meteo untuk memperoleh kondisi cuaca. Lokasi tepat tidak disimpan.'))await refreshWeather(true);break;
case 'stopWeather':stopWeather();break;
case 'joinNearby':await beginNearby();break;
case 'refreshNearby':await syncNearby(true);break;
case 'leaveNearby':await stopNearby();break;
case 'inviteNearby':await doInvite(el.dataset.target);break;
case 'acceptMeet':await doResponse(el.dataset.target,true);break;
case 'declineMeet':await doResponse(el.dataset.target,false);break;
case 'meetPet':meetPet(el.dataset.target);break;
case 'upgradeExp':if(!state.expedition?.run?.moves||confirm('Mulai arena baru? Skor ronde sebelumnya akan direset.'))run('upgradeExp');break;
case 'relayStart':await startRelay();break;
case 'relayCoop':closeModal();await startRelay(el.dataset.target);break;
case 'relayMove':await moveRelay(Number(el.dataset.answer));break;
case 'meetPlay':playMeet(el.dataset.target);break;
case 'cancelAdventure':if(confirm('Pulang sekarang? Penemuan pada ronde ini tidak akan dihitung.'))run('cancelExp');break;case 'help':showModal('<div class="modal-title"><span>✧</span><h2>Cara bermain</h2><p>Rawat pet setiap hari dan buka evolusi baru.</p></div><ul class="help-list"><li>Isi kenyang, mood, energi, kebersihan & kesehatan.</li><li>Tanam benih, panen beri, dan racik item.</li><li>Semua ekspedisi memiliki permainan sendiri. Tier meningkat mengikuti level.</li><li>Aktifkan cuaca lokal dan Taman Teman hanya jika Anda bersedia berbagi area perkiraan.</li><li>Tidur memulihkan energi sesuai waktu nyata.</li><li>Gunakan mini-game dan misi untuk mendapatkan koin.</li><li>Buat akun jika ingin menyimpan progress lintas perangkat.</li></ul><button class="primary full" data-do="close">Mulai bermain</button>');break;case 'rename':showModal('<div class="modal-title"><h2>Nama sahabatmu</h2></div><form id="rename-form"><label class="field">Nama<input name="name" maxlength="20" required value="'+esc(state.name)+'"></label><button class="primary full">Simpan</button></form>');break;case 'minigame':startGame();break;case 'catch':if(game&&Number(el.dataset.i)===game.pos){game.score++;ping(540);if(game.score>=12)stopGame(true);else{game.pos=(game.pos+1+Math.floor(Math.random()*8))%9;drawGame();}}break;case 'sync':dirty=true;await syncNow();if(cloudState==='Tersinkron')toast('Progress berhasil disinkron.');break;case 'reloadCloud':if(confirm('Muat progress cloud? Perubahan lokal yang belum tersinkron akan diganti.')){closeModal();cloudReady=false;const{data}=await supabase.auth.getSession();await attachSession(data.session);}break;case 'logout':if(dirty&&!confirm('Ada progress yang belum disinkron. Keluar akun?'))return;clearTimeout(saveTimer);await stopNearby();await supabase.auth.signOut();closeModal();break;default:run(d);}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target;const data=new FormData(f);if(f.id==='adopt-form'){state=fresh(Date.now(),String(data.get('name')).trim().slice(0,20)||'Lumi',data.get('kind'));adopted=true;closeModal();persist();render();toast('Selamat datang, '+state.name+'!');}else if(f.id==='rename-form'){closeModal();run('rename',String(data.get('name')));}else if(f.id==='otp-start'||f.id==='otp-verify'){const note=$('#auth-note');f.querySelectorAll('button').forEach(b=>b.disabled=true);if(note)note.textContent='Memproses…';try{if(f.id==='otp-start'){await sendOtp(String(data.get('email')).trim());}else {const r=await supabase.auth.verifyOtp({email:otpEmail,token:String(data.get('token')).trim(),type:'email'});if(r.error)throw r.error;if(r.data.session){closeModal();await attachSession(r.data.session);toast('Email terverifikasi.');}}}catch(err){if($('#auth-note'))$('#auth-note').textContent=err.message;}finally{f.querySelectorAll('button').forEach(b=>b.disabled=false);}}else if(f.id==='auth-form'){const mode=e.submitter?.value||'login',email=String(data.get('email')),password=String(data.get('password'));f.querySelectorAll('button').forEach(b=>b.disabled=true);$('#auth-note').textContent='Menghubungkan…';try{const result=mode==='signup'?await supabase.auth.signUp({email,password,options:{emailRedirectTo:location.origin}}):await supabase.auth.signInWithPassword({email,password});if(result.error)throw result.error;if(result.data.session){closeModal();await attachSession(result.data.session);toast('Akun terhubung.');}else $('#auth-note').textContent='Cek email untuk verifikasi, lalu masuk kembali.';}catch(err){if($('#auth-note'))$('#auth-note').textContent=err.message;}finally{f.querySelectorAll('button').forEach(b=>b.disabled=false);}}});
const center=createGameCenter({render,isHere:()=>['games','friends','explore'].includes(page),getUser:()=>user,getReady:()=>cloudReady,getPet:()=>state.name,account,
 notify:(msg,err=false)=>toast(msg,err),onInbox:n=>document.querySelectorAll('[data-inbox-count]').forEach(el=>{el.hidden=!n;el.textContent=n>99?'99+':String(n);}),
 goGames:()=>{page='games';},getCatalog:()=>[
 {id:'seedwind',kind:'RUNNING',name:'Seedwind Courier',icon:'🌼',desc:'Swipe untuk berlari, melompat, dan menghindari rintangan.',page:'runner',action:state.runnerRun?(state.runnerRun.done?'Lihat hasil':'Lanjutkan'):'Mainkan'},
 ...zones.map(z=>({id:z.id,kind:'EKSPEDISI',name:z.name,icon:z.icon,desc:arcadeZones[z.id].instruction,zone:z.id})),
 ...Object.entries(extraGames).map(([id,g])=>({id,kind:'ADVENTURE LEAGUE',...g}))
]});
document.addEventListener('keydown',e=>center.key(e));
render();if(!adopted)adopt();
$('#modal')?.addEventListener('close',()=>{modalCareCleanup?.();modalCareCleanup=null;});
supabase?.auth.onAuthStateChange((event,session)=>{if(['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT','TOKEN_REFRESHED'].includes(event))setTimeout(()=>attachSession(session),0);});
setInterval(()=>{const previousDay=state.day;state.timezone=getZone();advance(state);const clock=$('[data-local-clock]');if(clock)clock.textContent=localClock(getZone());if(page==='home'&&!$('#modal')?.open&&(sceneMoment!==dayMoment()||sceneWeather!==(weather?.kind||'')))render();if(previousDay!==state.day&&!$('#modal')?.open)render();Object.keys(statInfo).forEach(k=>{const t=$('[data-stat="'+k+'"]'),b=$('[data-bar="'+k+'"]');if(t)t.textContent=Math.round(state.stats[k])+'%';if(b)b.style.width=state.stats[k]+'%';});if(page==='garden'){for(let i=0;i<state.garden.length;i++){const g=state.garden[i],t=$('[data-garden-timer="'+i+'"]'),b=$('[data-garden-bar="'+i+'"]');if(g&&t){if(g.ready<=Date.now()){if(!$('#modal')?.open){render();break;}}else {t.textContent='Panen dalam '+countdown(g.ready);if(b)b.style.width=Math.min(100,Math.max(0,(Date.now()-g.planted)/(g.ready-g.planted)*100))+'%';}}}}if(page==='explore'&&state.expedition&&!state.expedition.run){const t=$('[data-timer]'),b=$('[data-type="claimExp"]');if(t)t.textContent=state.expedition.ready<=Date.now()?'Perjalanan selesai!':'Kembali dalam '+countdown(state.expedition.ready);if(b)b.disabled=state.expedition.ready>Date.now();}},1000);
setInterval(()=>persist(false),20000);
setInterval(updateAdventure,80);
setInterval(()=>{if(page==='relay'&&user&&document.visibilityState==='visible'&&!$('#modal')?.open)refreshRelay()},3500);
setInterval(()=>{const r=$('[data-relay-clock]'),s=relayData?.session;if(r&&s)r.textContent=Math.max(0,Math.ceil((Date.parse(s.expiresAt)-Date.now())/1000))+' dtk';},1000);
setInterval(()=>{if(nearbyActive&&document.visibilityState==='visible')syncNearby()},20000);
setInterval(()=>{if(optInWeather()&&document.visibilityState==='visible')refreshWeather(false)},600000);
if(optInWeather())refreshWeather(false);

window.addEventListener('pagehide',()=>persist(false));
