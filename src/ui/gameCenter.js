import {newTable,moves,applyMove,botMove,colors} from '../game/cards.js';
import {extraGames,newExtra,extraMove} from '../game/leagueExtras.js';
import {social} from '../services/cardsSocial.js';
import {dominoChain,dominoFace} from '../game/dominoBoard.js';
import {unoRpc} from '../services/unoRoom.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={R:'Merah',Y:'Kuning',G:'Hijau',B:'Biru',W:'Wild'};
const flowers=['🌷','🌻','🌼','🌺'];
const labels={skip:'⊘',reverse:'↻',draw2:'+2',draw4:'+4',wild:'✦'};
const btn=(act,label,attrs='')=>'<button type="button" class="secondary" data-center="'+act+'" '+attrs+'>'+label+'</button>';
function card(c){
 if(!c.includes(':'))return dominoFace(...c.split('-').map(Number));
 const [color,value]=c.split(':'),symbol=labels[value]||value;
 return '<span class="uno-face uno-'+color+'" role="img" aria-label="'+esc(names[color]+' '+symbol)+'"><i class="uno-corner">'+esc(symbol)+'</i><span class="uno-oval"><b>'+esc(symbol)+'</b></span><i class="uno-corner bottom">'+esc(symbol)+'</i></span>';
}
function celebration(winner,action){
 return '<div class="uno-celebration" role="status"><div class="confetti" aria-hidden="true">'+Array.from({length:28},(_,i)=>'<i style="--i:'+i+';--x:'+((i*37)%100)+'%"></i>').join('')+'</div><div class="celebration-card"><span>🏆</span><h2>'+(winner?esc(winner)+' menang!':'Permainan seri')+'</h2>'+btn(action,'Selesai')+'</div></div>';
}
export function createGameCenter({render,isHere,getUser,getPet,account,goGames,getCatalog=()=>[],getReady=()=>true,onInbox=()=>{},notify=()=>{},callSocial=social,callUno=unoRpc}){
 let tab='arcade',setup=null,local=null,extra=null,online=null,profile=null,profileUser=null,busy=false,error='',pendingWild=null,botTimer=null,polling=false,requestSeq=0,inviteGame=null,inboxKeys=null,lastInboxPoll=0,unoRooms=[],unoRoom=null,unoPending=null,unoPolling=false,unoInviteCodes=[],unoClockOffset=0,restoreAttempted=false,unoOffline=false;
 const inboxItems=p=>[...(p?.requests||[]).map(r=>'friend:'+r.code),...(p?.tables||[]).filter(t=>t.incoming).map(t=>'game:'+t.id),...unoRooms.filter(t=>t.incoming).map(t=>'uno:'+t.id)];
 function publish(p){
  profile=p;const keys=inboxItems(p);
  if(inboxKeys&&keys.some(k=>!inboxKeys.includes(k)))notify('Ada permintaan teman atau undangan bermain baru.');
  inboxKeys=keys;onInbox(keys.length);
 }
 const unread=()=>inboxItems(profile).length;
 const refresh=()=>{if(isHere())render();};
 const resetUser=()=>{const id=getUser()?.id||null;if(id!==profileUser){profileUser=id;profile=null;online=null;error='';requestSeq++;busy=false;inboxKeys=null;inviteGame=null;unoRooms=[];unoRoom=null;unoPending=null;unoInviteCodes=[];unoClockOffset=0;restoreAttempted=false;unoOffline=false;onInbox(0);}};
 async function request(op,payload={},kind='profile'){
  resetUser();if(!profileUser||busy)return false;const id=profileUser,seq=++requestSeq;busy=true;error='';refresh();
  try{
   const d=await callSocial(op,payload);if(id!==profileUser||seq!==requestSeq)return false;
   if(kind==='table'){online=d;tab='table';setup=null;local=null;inviteGame=null;goGames();}
   else if(kind==='close'){online=null;tab='cards';}
   if(op==='profile'||op==='friends')publish(d);
   else {const p=await callSocial('friends');if(id!==profileUser||seq!==requestSeq)return false;publish(p);}
   return true;
  }catch(e){if(seq===requestSeq){error=translate(e.message);if(!isHere())notify(error,true);}return false;}
  finally{if(seq===requestSeq){busy=false;refresh();}}
 }
 function translate(s){return ({'Authentication required':'Silakan masuk kembali.','Friend unavailable':'ID teman tidak ditemukan atau pet tidak tersedia.','Friend required':'Tambahkan pemain sebagai teman terlebih dahulu.','Request already exists':'Permintaan sudah ada.','Table changed, refresh':'Meja berubah. Segarkan dan coba lagi.','Not your turn':'Tunggu giliranmu.','Illegal card':'Kartu tidak dapat dimainkan.','Request unavailable':'Permintaan sudah diproses atau tidak tersedia.','Invitation unavailable':'Undangan sudah berakhir atau tidak tersedia.'})[s]||s;}
 async function ensure(){resetUser();if(getUser()&&getReady()&&!profile&&!busy&&!error)return request('profile',{name:getPet()});return !!profile;}
 async function poll(force=false){
  resetUser();if(!profileUser||!getReady()||busy||polling||document.visibilityState==='hidden')return;
  if(!force&&!online&&Date.now()-lastInboxPoll<10000)return;
  lastInboxPoll=Date.now();
  if(!profile){error='';await ensure();if(profile)await restoreUno();return;}
  await restoreUno();
  polling=true;const id=profileUser,tableId=online?.id;
  try{
   const [p,rooms]=await Promise.all([callSocial('friends'),callUno('list').catch(()=>unoRooms)]);
   const t=tableId&&isHere()?await callSocial('view',{id:tableId}):online;
   if(id!==profileUser||busy||tableId!==online?.id)return;
   const changed=JSON.stringify(p)!==JSON.stringify(profile)||JSON.stringify(t)!==JSON.stringify(online)||JSON.stringify(rooms)!==JSON.stringify(unoRooms);
   unoRooms=rooms;publish(p);online=t;
   if(changed&&isHere()&&!document.querySelector('#modal')?.open)refresh();
  }catch{}finally{polling=false;}
 }
 setInterval(()=>poll(),4500);
 function lobby(){
  if(!getUser())return '<section class="panel nearby-empty"><h2>Teman & undangan</h2><p>Masuk untuk menyimpan teman dan menerima undangan.</p><button class="primary" data-center="login">Masuk akun</button></section>';
  if(!profile)return '<section class="panel"><p>'+(busy?'Menghubungkan…':'Siapkan profil pertemanan.')+'</p>'+btn('init','Hubungkan')+'</section>';
  const invites=profile.tables.filter(t=>t.incoming);
  const unoInvites=unoRooms.filter(t=>t.incoming);
  const saved=profile.tables.filter(t=>!t.incoming);
  const gameName=g=>g==='uno'?'UNO':'Domino';
  return '<section class="panel center-social"><div class="center-row"><h2>Notifikasi</h2>'+btn('refreshInbox','Segarkan')+'</div><p>Terima permintaan teman dan undangan game di sini.</p>'+
   profile.requests.map(p=>'<div class="social-entry"><span class="social-icon">👥</span><div><b>'+esc(p.name)+'</b><small>Permintaan teman</small></div><div class="center-row">'+btn('accept','Terima','data-code="'+esc(p.code)+'"')+btn('decline','Tolak','data-code="'+esc(p.code)+'"')+'</div></div>').join('')+
   unoInvites.map(t=>'<div class="social-entry"><span class="social-icon">🎮</span><div><b>'+esc(t.name)+'</b><small>Mengundang bermain UNO</small></div><div class="center-row">'+btn('unoJoin','Terima','data-id="'+esc(t.id)+'"')+btn('unoDecline','Tolak','data-id="'+esc(t.id)+'"')+'</div></div>').join('')+
   invites.map(t=>'<div class="social-entry"><span class="social-icon">🎮</span><div><b>'+esc(t.name)+'</b><small>Mengundang bermain '+gameName(t.game)+'</small></div><div class="center-row">'+btn('join','Terima','data-id="'+esc(t.id)+'"')+btn('declineGame','Tolak','data-id="'+esc(t.id)+'"')+'</div></div>').join('')+
   (!profile.requests.length&&!invites.length&&!unoInvites.length?'<p class="social-empty">Belum ada notifikasi baru.</p>':'')+'</section>'+
   '<section class="panel center-social"><h2>Teman tersimpan</h2><p>ID temanmu</p><strong class="friend-code">'+esc(profile.code)+'</strong><form data-center-form="friend"><label for="friend-code">Tambah teman lewat ID</label><div class="center-row"><input id="friend-code" name="code" required maxlength="10" placeholder="10 karakter ID"><button class="primary" '+(busy?'disabled':'')+'>Kirim permintaan</button></div></form>'+
   '<button class="secondary" data-page="nearby">📍 Cari teman terdekat</button>'+
   (inviteGame?'<p class="invite-context">Pilih teman untuk bermain <b>'+gameName(inviteGame)+'</b>. '+btn('clearInvite','Batal')+'</p>':'')+
   '<h3>Daftar teman</h3>'+(profile.friends.length?profile.friends.map(p=>'<div class="social-entry"><span class="social-icon">🐾</span><div><b>'+esc(p.name)+'</b><small>'+esc(p.code)+'</small></div><div class="center-row">'+(inviteGame?btn('invite','Undang '+gameName(inviteGame),'data-game="'+inviteGame+'" data-code="'+esc(p.code)+'"'):btn('invite','UNO','data-game="uno" data-code="'+esc(p.code)+'"')+btn('invite','Domino','data-game="domino" data-code="'+esc(p.code)+'"'))+'</div></div>').join(''):'<p>Belum ada teman. Tambahkan lewat ID atau Taman Teman dan tunggu persetujuan.</p>')+
   '<h3>Meja UNO</h3>'+(unoRooms.filter(t=>!t.incoming).map(t=>'<div class="social-entry"><b>'+esc(t.name)+' · '+esc(t.status==='waiting'?'Menunggu':t.status==='finished'?'Selesai':'Bermain')+'</b>'+btn('unoOpen','Buka meja','data-id="'+esc(t.id)+'"')+'</div>').join('')||'<p>Belum ada meja UNO.</p>')+
   '<h3>Meja kamu</h3>'+(saved.length?saved.map(t=>'<div class="social-entry"><div><b>'+gameName(t.game)+' · '+esc(t.name)+'</b><small>'+(t.status==='waiting'?'Menunggu pemain':'Sedang bermain')+'</small></div>'+btn('open','Buka meja','data-id="'+esc(t.id)+'"')+'</div>').join(''):'<p>Belum ada meja aktif.</p>')+'</section>';
 }
 function choose(game){return '<section class="panel center-setup"><h2>'+game.toUpperCase()+'</h2><p>Pilih cara bermain.</p><div class="center-row">'+(game==='uno'?btn('unoPvp','🌐 Lawan pemain online')+btn('unoSetup','👥 Undang 1–5 teman'):btn('queue','🌐 Cari pemain online')+btn('social','👥 Undang teman'))+'</div>'+
 '<h3>Lawan komputer · pilih level</h3><div class="center-row">'+['easy','medium','hard'].map((l,i)=>btn('bot',['Mudah','Sedang','Sulit'][i],'data-level="'+l+'"')).join('')+'</div><p>Pilih level untuk komputer atau cari pemain online dengan level yang sama.</p>'+btn('back','Kembali')+'</section>';
 }
 function tableView(){
  const s=online||local?.state;if(!s)return '';
  const remote=!!online,seat=remote?s.seat:0,game=s.game,hand=remote?s.hand:s.hands[0];
  if(remote&&s.status==='closed')return '<section class="panel"><h2>Meja ditutup</h2>'+btn('leave','Kembali')+'</section>';
  if(remote&&s.status==='waiting')return '<section class="panel"><h2>Menunggu pemain</h2><p>Meja '+esc(game.toUpperCase())+' siap. Pemain lain dapat bergabung melalui pencarian atau undangan.</p>'+btn('leave','Batalkan meja')+'</section>';
  const winner=s.winner,done=winner!==null&&winner!==undefined,turn=s.turn===seat;
  const pseudo=remote?{game,hands:seat===0?[hand,[]]:[[],hand],turn:s.turn,discard:s.top?[s.top]:[],color:s.color,ends:s.ends,drawn:s.drawn,winner:s.winner}:s;
  const legal=turn&&!done?moves(pseudo,seat):[],canDraw=turn&&!done&&!legal.length&&!s.drawn&&((remote?s.deckCount:s.deck.length)>0||(remote?s.canRecycle:game==='uno'&&s.discard.length>1));
  const canPass=turn&&!done&&!legal.length&&!canDraw;
  const top=remote?s.top:s.discard.at(-1),ends=s.ends;
  const chain=game==='domino'?dominoChain(remote?s.played:s.discard,ends):[];
  const board=game==='uno'?(top?card(top):'')+'<span class="table-color">Warna aktif <b class="color-dot dot-'+esc(s.color)+'"></b> '+esc(names[s.color]||'')+'</span>':
   chain.length?'<div class="domino-chain">'+chain.map(t=>dominoFace(...t)).join('')+'</div>':'<span class="board-empty">Letakkan domino pertama</span>';
  return '<section class="card-table game-table-'+game+'"><div class="table-heading"><div><small>MEJA PERMAINAN · '+(remote?'ONLINE':'KOMPUTER')+'</small><h2>'+game.toUpperCase()+'</h2></div>'+btn('leave',done?'Keluar meja':'Akhiri meja')+'</div>'+
  '<div class="table-opponent"><span class="opponent-avatar">♟</span><div><b>'+esc(remote?s.opponent:'Komputer')+'</b><small>'+(remote?s.otherCount:s.hands[1].length)+' kartu tersisa</small></div><span class="opponent-backs" aria-hidden="true">'+Array.from({length:Math.min(5,remote?s.otherCount:s.hands[1].length)},()=>'<i></i>').join('')+'</span></div>'+
  '<div class="table-board">'+board+'</div><p class="table-turn" role="status">'+(done?(winner===-1?'Seri':winner===seat?'🏆 Kamu menang!':'Lawan menang'):turn?'● Giliranmu':'Menunggu lawan…')+'</p>'+
  (pendingWild?'<div class="wild-picker"><b>Pilih warna berikutnya</b><div class="center-row">'+colors.map(c=>btn('color',names[c],'data-color="'+c+'"')).join('')+btn('cancelColor','Batal')+'</div></div>':'')+
  '<div class="hand-heading"><b>Tanganmu</b><small>'+hand.length+' kartu</small></div><div class="table-hand">'+hand.map((c,i)=>{
    const options=legal.filter(m=>m.index===i);
    if(game==='domino')return '<div class="hand-tile '+(options.length?'playable':'')+'">'+card(c)+options.map(m=>btn('play',m.side==='left'?'← Kiri':'Kanan →','data-index="'+i+'" data-side="'+m.side+'"')).join('')+'</div>';
    return '<button type="button" class="hand-card '+(options.length?'playable':'')+'" data-center="play" data-index="'+i+'" '+(options.length?'':'disabled')+'>'+card(c)+'</button>';
  }).join('')+'</div>'+
  (game==='uno'?'<label class="uno-check"><input type="checkbox" id="call-uno" checked> Serukan UNO saat tersisa satu kartu</label>':'')+
  '<div class="table-actions">'+btn('draw',game==='uno'?'＋ Ambil kartu':'＋ Ambil domino',canDraw?'':'disabled')+btn('pass','Lewati giliran',canPass?'':'disabled')+'</div>'+
  '<p class="table-help">'+(game==='uno'?'Pilih kartu dengan warna atau angka/simbol yang cocok. Kartu Wild memilih warna.':'Pilih domino yang cocok dengan salah satu ujung, lalu pilih Kiri atau Kanan.')+'</p>'+
   (game==='uno'&&done?celebration(winner===-1?null:winner===seat?'Kamu':remote?s.opponent:'Komputer','leave'):'')+'</section>';
 }
 function extrasView(){
  if(!extra)return '';const s=extra;
  return '<section class="panel extra-game"><div class="center-row"><h2>'+extraGames[s.id].name+'</h2>'+btn('endExtra','Kembali')+'</div>'+
  (s.id==='lantern'?'<p>Gerakkan lentera 🏮 ke bunga 🌸.</p><div class="maze">'+s.grid.map((row,y)=>row.map((v,x)=>'<span class="'+(v?'wall':'floor')+'">'+(x===s.x&&y===s.y?'🏮':x===5&&y===5?'🌸':'')+'</span>').join('')).join('')+'</div><div class="center-row">'+Object.entries({left:'←',up:'↑',down:'↓',right:'→'}).map(([d,l])=>btn('direction',l,'data-dir="'+d+'"')).join('')+'</div>':
  '<p>Hafalkan urutan, lalu tekan bunga yang sama. Ronde '+s.round+'/3</p>'+(s.phase==='show'?'<div class="center-row">'+s.sequence.map(i=>'<b>'+flowers[i]+'</b>').join(' → ')+'</div>'+btn('ready','Sudah hafal'):'<p>Urutan '+(s.index+1)+' dari '+s.sequence.length+'</p><div class="center-row">'+flowers.map((f,i)=>btn('flower',f,'data-index="'+i+'"')).join('')+'</div>'))+
  (s.done?'<p>🏆 Selesai!</p>'+btn('endExtra','Kembali ke Game Center'):'')+'</section>';
 }
 function view(page){
  resetUser();const head='<div class="page-heading"><div><div class="eyebrow">DUNIA LUMIWILD</div><h1>'+(page==='friends'?'Teman':page==='explore'?'Ekspedisi':'Game Center')+'</h1><p>Pilih permainan untuk mulai bermain.</p></div></div>';
  const notice=error?'<p class="center-error" role="status">'+esc(error)+'</p>':'';
  if(page==='friends')return head+notice+lobby();
  const tabs=(online||local||unoRoom?'<div class="center-row">'+(online||local?btn('continue','Lanjutkan meja'):'')+(unoRoom?btn('unoReturn','Lanjutkan UNO'):'')+'</div>':'')+'<div class="center-tabs">'+[['arcade','Adventure League'],['cards','UNO & Domino'],['social','Teman']].map(([id,n])=>btn('tab',n,'data-tab-id="'+id+'" '+(tab===id?'aria-current="page"':''))).join('')+'</div>';
  if(tab==='unoPvp')return head+notice+unoPvpView();
  if(tab==='unoSetup'||tab==='unoMore')return head+notice+unoSetupView();
  if(tab==='unoRoom')return unoRoomView();
  if(tab==='table')return head+notice+tableView();
  if(tab==='extra')return head+extrasView();
  if(setup)return head+notice+choose(setup);
  if(tab==='social')return head+tabs+notice+lobby();
  if(tab==='cards')return head+tabs+notice+'<div class="game-catalog">'+[['uno','Cocokkan warna dan angka.'],['domino','Sambung titik di ujung rantai.']].map(([g,d])=>'<article class="catalog-card"><div class="card-preview card-preview-'+g+'">'+(g==='uno'?card('R:7')+card('Y:skip')+card('B:3'):dominoFace(2,5)+dominoFace(5,3))+'</div><div class="catalog-info"><small>'+(g==='uno'?'2–6 PEMAIN':'2 PEMAIN')+'</small><h2>'+g.toUpperCase()+'</h2><p>'+d+'</p>'+btn('setup','Pilih mode →','data-game="'+g+'"')+'</div></article>').join('')+'</div>';
  const catalog=getCatalog();
  return head+tabs+notice+'<div class="game-catalog">'+catalog.map(g=>
   '<article class="catalog-card"><div class="catalog-art catalog-'+g.id+'"><span aria-hidden="true">'+g.icon+'</span></div><div class="catalog-info"><small>'+esc(g.kind)+'</small><h2>'+esc(g.name)+'</h2><p>'+esc(g.desc)+'</p>'+
   (g.page?'<button class="primary" data-page="'+g.page+'">'+esc(g.action||'Mainkan')+' →</button>':g.zone?'<button class="primary" data-type="explore" data-arg="'+g.zone+'">Mainkan →</button>':btn('extra','Mainkan →','data-game="'+g.id+'"'))+'</div></article>').join('')+'</div>';
 }
 const unoLevels=[['easy','Mudah',90],['medium','Sedang',60],['hard','Sulit',30]];
 function unoPvpView(){
  if(!profile)return '<section class="panel"><p>Menyiapkan profil pemain…</p>'+btn('unoPvpBack','Kembali')+'</section>';
  return '<section class="panel center-setup"><h2>UNO · Lawan pemain online</h2><p>Pilih level sebelum mencari lawan. Kamu akan dipasangkan dengan satu pemain yang memilih level yang sama. Level mengatur batas waktu setiap giliran untuk keduanya.</p>'+
   '<div class="uno-friend-list">'+unoLevels.map(([id,name,seconds])=>'<div class="social-entry"><div><b>'+name+'</b><small>'+seconds+' detik per giliran</small></div>'+btn('unoSearch','Cari lawan','data-level="'+id+'"')+'</div>').join('')+'</div>'+btn('unoPvpBack','Kembali')+'</section>';
 }
 function unoSetupView(){
  if(!getUser())return lobby();
  if(!profile)return '<section class="panel"><p>Memuat teman…</p></section>';
  const adding=tab==='unoMore';
  return '<section class="panel uno-invite-panel"><h2>Undang pemain UNO</h2><p>Pilih 1–5 teman. Mereka akan menerima notifikasi dan dapat masuk ke ruang tunggu.</p>'+
   (profile.friends.length?'<form data-center-form="uno">'+(adding?'':'<label class="uno-timer-select">Waktu per giliran <select name="seconds"><option value="30">30 detik</option><option value="45" selected>45 detik</option><option value="60">60 detik</option><option value="90">90 detik</option><option value="120">120 detik</option></select></label>')+'<div class="uno-friend-list">'+profile.friends.filter(f=>!adding||!unoInviteCodes.includes(f.code)).map(f=>'<label><input type="checkbox" name="codes" value="'+esc(f.code)+'" '+(unoInviteCodes.includes(f.code)?'checked':'')+'> <span>'+esc(f.name)+'</span></label>').join('')+'</div><button class="primary" type="submit">'+(adding?'Kirim undangan tambahan':'Buat ruang & kirim undangan')+'</button></form>':'<p>Tambahkan teman terlebih dahulu dan tunggu persetujuan.</p><button class="secondary" data-page="friends">Tambah teman</button>')+
   btn(adding?'unoReturn':'unoBack','Kembali')+'</section>';
 }
 function unoRoomView(){
  const r=unoRoom;if(!r)return '';
  if(r.status==='closed')return '<section class="panel"><h2>Ruang ditutup</h2>'+btn('unoBack','Kembali')+'</section>';
  if(r.status==='waiting'&&r.visibility==='public')return '<section class="panel uno-lobby"><h2>Mencari lawan online…</h2><p>Level '+esc(unoLevels.find(l=>l[0]===r.level)?.[1]||r.level)+' · '+r.seconds+' detik per giliran. Permainan dimulai otomatis saat pemain lain bergabung.</p><div role="status">Menunggu pemain kedua</div>'+btn('unoClose','Batalkan pencarian')+'</section>';
  if(r.status==='waiting')return '<section class="panel uno-lobby"><h2>Ruang tunggu UNO</h2><p>'+r.members.length+'/6 pemain bergabung.</p>'+
   '<div class="uno-friend-list">'+r.members.map(m=>'<div>🐾 '+esc(m.name)+' · Bergabung</div>').join('')+r.invited.filter(m=>m.status==='pending').map(m=>'<div>◷ '+esc(m.name)+' · Menunggu</div>').join('')+'</div>'+
   '<div class="center-row">'+(r.host?btn('unoStart','▶ Mulai permainan',r.members.length<2?'disabled':'')+btn('unoMore','＋ Undang teman lagi',r.invited.length>=5?'disabled':'')+btn('unoClose','Tutup ruang'):btn('unoLeave','Keluar ruang')+btn('unoBack','Kembali'))+'</div></section>';
  const hand=r.hand||[],hands=Array.from({length:r.members.length},()=>[]);if(r.seat!==null)hands[r.seat]=hand;
  const pseudo={game:'uno',hands,turn:r.turn,discard:r.top?[r.top]:[],color:r.color,drawn:r.drawn,winner:r.winner};
  const done=r.status==='finished',turn=r.turn===r.seat&&!done&&!unoOffline,legal=turn?moves(pseudo,r.seat):[];
  const winner=r.winner>=0?r.members[r.winner]?.name:null;
  return '<section class="card-table game-table-uno multiplayer-uno"><div class="table-heading"><div><small>UNO ONLINE · '+r.members.length+' PEMAIN'+(r.visibility==='public'?' · '+esc(unoLevels.find(l=>l[0]===r.level)?.[1]||r.level):'')+'</small><h2>UNO</h2></div>'+btn('unoBack','Kembali')+'</div>'+
   '<div class="uno-players">'+r.members.map((m,i)=>'<div class="uno-player '+(!done&&r.turn===i?'current':'')+'"><b>'+esc(m.name)+(i===r.seat?' (Kamu)':'')+'</b><small>'+m.count+' kartu</small></div>').join('')+'</div>'+
   (unoOffline?'<p class="uno-offline" role="status">Koneksi terputus. Meja tersimpan, mencoba menyambung kembali…</p>':'')+
   (!done?'<div class="uno-clock" role="timer">◷ <b data-uno-clock>'+secondsLeft(r)+'</b> dtk</div>':'')+
   '<div class="table-board">'+(r.top?card(r.top):'')+'<span class="table-color">Warna aktif <b class="color-dot dot-'+esc(r.color)+'"></b> '+esc(names[r.color]||'')+'</span></div>'+
   eventMarkup(r)+'<p class="table-turn" role="status">'+(done?(winner?'🏆 '+esc(winner)+' menang!':'Seri'):turn?'● Giliranmu':'Giliran '+esc(r.members[r.turn]?.name||'pemain lain'))+'</p>'+
   (unoPending!==null?'<div class="wild-picker"><b>Pilih warna</b><div class="center-row">'+colors.map(c=>btn('unoColor',names[c],'data-color="'+c+'"')).join('')+btn('unoCancelColor','Batal')+'</div></div>':'')+
   '<div class="hand-heading"><b>Tanganmu</b><small>'+hand.length+' kartu</small></div><div class="table-hand">'+hand.map((c,i)=>'<button type="button" class="hand-card '+(legal.some(m=>m.index===i)?'playable':'')+'" data-center="unoPlay" data-index="'+i+'" '+(legal.some(m=>m.index===i)?'':'disabled')+'>'+card(c)+'</button>').join('')+'</div>'+
   '<label class="uno-check"><input type="checkbox" id="call-uno" checked> Serukan UNO saat tersisa satu kartu</label><div class="table-actions">'+
   btn('unoDraw','＋ Ambil kartu',turn&&!legal.length&&!r.drawn&&(r.deckCount>0||r.canRecycle)?'':'disabled')+
   btn('unoPass','Lewati giliran',turn&&!legal.length&&(r.drawn||(!r.deckCount&&!r.canRecycle))?'':'disabled')+'</div>'+
   (done?'<div class="uno-celebration" role="status"><div class="confetti" aria-hidden="true">'+Array.from({length:28},(_,i)=>'<i style="--i:'+i+';--x:'+((i*37)%100)+'%"></i>').join('')+'</div><div class="celebration-card"><span>🏆</span><h2>'+(winner?esc(winner)+' menang!':'Permainan seri')+'</h2>'+
   '<p>Rematch '+Number(r.votes||0)+' / '+r.members.length+' pemain</p><div class="center-row">'+
   btn('unoRematch',r.voted?'Menunggu teman…':'Rematch',r.voted?'disabled':'')+btn('unoBack','Tutup')+'</div></div></div>':'')+'</section>';
 }
 function buzz(){
  try{if(typeof navigator!=='undefined'&&typeof navigator.vibrate==='function')navigator.vibrate([160,70,160]);}catch{}
 }
 const roomStorageKey=()=>getUser()?.id?'lumiwild-uno-room-'+getUser().id:null;
 function rememberUno(id){try{const key=roomStorageKey();if(key){if(id)localStorage.setItem(key,id);else localStorage.removeItem(key);}}catch{}}
 async function restoreUno(){
  if(restoreAttempted||!getUser()||!profile||busy)return;
  restoreAttempted=true;
  const uid=getUser()?.id;let id;try{id=localStorage.getItem(roomStorageKey());}catch{return;}
  if(!id)return;
  try{const r=await callUno('view',{id});
   if(getUser()?.id!==uid||busy||unoRoom)return;
   if(!['waiting','active','finished'].includes(r.status)){rememberUno(null);return;}
   setUno(r);tab='unoRoom';goGames();refresh();
  }catch(e){if(/Room unavailable|invalid input syntax/i.test(e.message))rememberUno(null);else restoreAttempted=false;}
 }
 function setUno(r){
  const prev=unoRoom;unoRoom=r;unoPending=null;unoOffline=false;
  if(r?.serverNow)unoClockOffset=Date.now()-Date.parse(r.serverNow);
  if(r?.id)rememberUno(r.id);
  if(r?.status==='active'&&r.turn===r.seat&&(prev?.id!==r.id||prev.status!=='active'||prev.turn!==r.turn))buzz();
 }
 function secondsLeft(r){return r?.deadline?Math.max(0,Math.ceil((Date.parse(r.deadline)-(Date.now()-unoClockOffset))/1000)):0;}
 function eventMarkup(r){
  const e=r.event;if(!e||e.type==='start')return '';
  const who=esc(r.members[e.by]?.name||'Pemain');
  const action=e.type==='play'?'memainkan kartu':e.type==='draw'?'mengambil kartu':'melewati giliran';
  const effect=r.members[e.by]?.count===1?' · UNO!':e.card?.endsWith(':reverse')?' Arah dibalik ↻':e.card?.endsWith(':skip')?' Giliran dilewati':e.card?.endsWith(':draw2')?' +2':e.card?.endsWith(':draw4')?' +4':'';
  return '<div class="uno-event" role="status">'+(e.card?'<span class="event-card">'+card(e.card)+'</span>':'<span class="event-deck">▤</span>')+
   '<span>'+who+' '+action+esc(effect)+(e.auto?' · Bot menggantikan giliran':'')+'</span></div>';
 }
 async function unoAction(op,payload={}){
  if(!getUser()){account();return;}if(busy)return;
  busy=true;error='';refresh();
  try{
   const r=await callUno(op,payload);
   if(op==='invite')unoInviteCodes=[...new Set([...unoInviteCodes,...(payload.codes||[])])];
   if(op==='decline'){/* inbox refresh below */}
   else if(op==='close'||op==='leave'){unoRoom=null;rememberUno(null);tab='cards';}
   else {
    const next=r?.rematchId?await callUno('view',{id:r.rematchId}):r;
    setUno(next);tab='unoRoom';setup=null;inviteGame=null;goGames();
   }
   unoRooms=await callUno('list');if(profile)publish(profile);
  }catch(e){error=translate(e.message);notify(error,true);}
  finally{busy=false;refresh();}
 }
 async function pollUno(){
  if(!unoRoom||unoRoom.status==='closed'||busy||unoPolling)return;
  unoPolling=true;const id=unoRoom.id;
  try{const r=await callUno('view',{id});if(unoRoom?.id!==id||busy)return;
   if(unoOffline){unoOffline=false;refresh();}
   if(r.rematchId){const next=await callUno('view',{id:r.rematchId});if(unoRoom?.id===id){setUno(next);refresh();}return;}
   if(r.version!==unoRoom.version||r.status!==unoRoom.status){setUno(r);refresh();}
  }catch{if(!unoOffline&&unoRoom?.id===id){unoOffline=true;refresh();}}finally{unoPolling=false;}
 }
 setInterval(pollUno,1800);
 setInterval(()=>{const clock=typeof document!=='undefined'?document.querySelector('[data-uno-clock]'):null;if(clock&&unoRoom){const n=secondsLeft(unoRoom);clock.textContent=String(n);clock.closest('.uno-clock')?.classList.toggle('urgent',n<=10);}},1000);
 function unoMove(move){if(unoRoom)unoAction('move',{id:unoRoom.id,version:unoRoom.version,move});}
 function play(move){
  if(online){request('move',{id:online.id,version:online.version,move},'table');return;}
  if(!local)return;
  try{local.state=applyMove(local.state,0,move);error='';refresh();schedule();}catch(e){error=e.message;refresh();}
 }
 function schedule(){
  clearTimeout(botTimer);if(!local||local.state.winner!==null||local.state.turn!==1)return;
  botTimer=setTimeout(()=>{if(!local||local.state.turn!==1||local.state.winner!==null)return;
   try{local.state=applyMove(local.state,1,botMove(local.state,local.level));if(local.state.game==='uno'&&local.state.turn===0&&local.state.winner===null)buzz();refresh();schedule();}catch(e){error=e.message;refresh();}
  },550);
 }
 function click(e){
  const b=e.target.closest('[data-center]');if(!b||b.disabled)return;
  e.preventDefault();e.stopImmediatePropagation();const a=b.dataset.center;error='';
  switch(a){
   case 'login':account();return;
   case 'init':error='';ensure();return;
   case 'refreshInbox':poll(true);return;
   case 'continue':tab='table';refresh();return;
   case 'tab':tab=b.dataset.tabId;setup=null;inviteGame=null;refresh();return;
   case 'setup':setup=b.dataset.game;refresh();return;
   case 'back':setup=null;refresh();return;
   case 'bot':local={state:newTable(setup),level:b.dataset.level};online=null;setup=null;pendingWild=null;tab='table';refresh();return;
   case 'queue':if(!getUser()){account();return;}if(!profile){ensure();return;}request('queue',{game:setup},'table');return;
   case 'social':inviteGame=setup;setup=null;tab='social';refresh();ensure();return;
   case 'clearInvite':inviteGame=null;refresh();return;
   case 'declineGame':request('close',{id:b.dataset.id});return;
   case 'invite':if(b.dataset.game==='uno'){unoInviteCodes=[b.dataset.code];tab='unoSetup';setup=null;goGames();refresh();ensure();return;}request('invite',{game:b.dataset.game,code:b.dataset.code},'table');return;
   case 'unoPvp':if(!getUser()){account();return;}tab='unoPvp';setup=null;ensure();refresh();return;
   case 'unoPvpBack':tab='cards';refresh();return;
   case 'unoSearch':unoAction('matchmake',{level:b.dataset.level});return;
   case 'unoSetup':if(!getUser()){account();return;}unoInviteCodes=[];tab='unoSetup';setup=null;ensure();refresh();return;
   case 'unoJoin':unoAction('join',{id:b.dataset.id});return;
   case 'unoDecline':unoAction('decline',{id:b.dataset.id});return;
   case 'unoOpen':unoAction('view',{id:b.dataset.id});return;
   case 'unoStart':unoAction('start',{id:unoRoom.id});return;
   case 'unoRematch':unoAction('rematch',{id:unoRoom.id});return;
   case 'unoLeave':unoAction('leave',{id:unoRoom.id});return;
   case 'unoClose':if(confirm('Tutup ruang tunggu?'))unoAction('close',{id:unoRoom.id});return;
   case 'unoMore':tab='unoMore';refresh();return;
   case 'unoReturn':tab='unoRoom';goGames();refresh();return;
   case 'unoBack':if(['finished','closed'].includes(unoRoom?.status)){unoRoom=null;rememberUno(null);}unoPending=null;tab='cards';refresh();return;
   case 'unoCancelColor':unoPending=null;refresh();return;
   case 'unoPlay':{const index=Number(b.dataset.index);if(unoRoom?.hand[index]?.startsWith('W:')){unoPending=index;refresh();return;}unoMove({type:'play',index,uno:document.querySelector('#call-uno')?.checked??true});return;}
   case 'unoColor':{const index=unoPending;unoPending=null;if(index!==null)unoMove({type:'play',index,color:b.dataset.color,uno:document.querySelector('#call-uno')?.checked??true});return;}
   case 'unoDraw':unoMove({type:'draw'});return;
   case 'unoPass':unoMove({type:'pass'});return;
   case 'accept':case 'decline':request('respond',{code:b.dataset.code,accept:a==='accept'});return;
   case 'join':case 'open':request(a==='join'?'join':'view',{id:b.dataset.id},'table');return;
   case 'leave':if(online){if(['finished','closed'].includes(online.status)){online=null;tab='cards';refresh();return;}if(!confirm('Akhiri meja ini? Meja aktif dihitung sebagai menyerah.'))return;request('close',{id:online.id},'close');return;}
    clearTimeout(botTimer);local=null;pendingWild=null;tab='cards';refresh();return;
   case 'play':{
    const s=online||local?.state;if(!s)return;const hand=online?online.hand:local.state.hands[0],index=Number(b.dataset.index);
    if(hand[index]?.startsWith('W:')){pendingWild={index};refresh();return;}
    play({type:'play',index,side:b.dataset.side,uno:document.querySelector('#call-uno')?.checked??true});return;}
   case 'color':if(!pendingWild)return;{const index=pendingWild.index;pendingWild=null;play({type:'play',index,color:b.dataset.color,uno:document.querySelector('#call-uno')?.checked??true});}return;
   case 'cancelColor':pendingWild=null;refresh();return;
   case 'draw':case 'pass':play({type:a});return;
   case 'extra':extra=newExtra(b.dataset.game);tab='extra';if(!isHere())goGames();refresh();return;
   case 'endExtra':extra=null;tab='arcade';refresh();return;
   case 'direction':extra=extraMove(extra,b.dataset.dir);refresh();return;
   case 'ready':extra=extraMove(extra,'ready');refresh();return;
   case 'flower':extra=extraMove(extra,Number(b.dataset.index));refresh();return;
   case 'friendPet':if(!getUser()){account();return;}(async()=>{await ensure();if(profile&&await request('request',{petId:b.dataset.id}))notify('Permintaan teman dikirim. Tunggu persetujuan.');})();return;
  }
 }
 function submit(e){const f=e.target.closest('[data-center-form]');if(!f)return;e.preventDefault();e.stopImmediatePropagation();
  if(f.dataset.centerForm==='uno'){
   const codes=new FormData(f).getAll('codes');if(!codes.length||codes.length>5){notify('Pilih 1–5 teman.',true);return;}
   if(tab==='unoMore'){unoAction('invite',{id:unoRoom.id,codes});}
   else {unoInviteCodes=codes;unoAction('create',{codes,seconds:Number(new FormData(f).get('seconds'))||45});}return;
  }
  request('request',{code:new FormData(f).get('code')}).then(ok=>{if(ok)notify('Permintaan teman dikirim.');});}
 document.addEventListener('click',click,true);document.addEventListener('submit',submit,true);
 return {view,unread,refreshInbox:()=>poll(true),openCatalog:()=>{tab='arcade';setup=null;extra=null;pendingWild=null;},mount:()=>{ensure();},key:e=>{if(!isHere()||tab!=='extra'||extra?.id!=='lantern'||e.target.matches('input,textarea'))return;const d={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key];if(d){e.preventDefault();extra=extraMove(extra,d);refresh();}}};
}
