import {newTable,moves,applyMove,botMove,colors} from '../game/cards.js';
import {extraGames,newExtra,extraMove} from '../game/leagueExtras.js';
import {social} from '../services/cardsSocial.js';
import {dominoChain,dominoFace} from '../game/dominoBoard.js';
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
export function createGameCenter({render,isHere,getUser,getPet,account,goGames,getCatalog=()=>[]}){
 let tab='arcade',setup=null,local=null,extra=null,online=null,profile=null,profileUser=null,busy=false,error='',pendingWild=null,botTimer=null,polling=false,requestSeq=0;
 const refresh=()=>{if(isHere())render();};
 const resetUser=()=>{const id=getUser()?.id||null;if(id!==profileUser){profileUser=id;profile=null;online=null;error='';requestSeq++;busy=false;}};
 async function request(op,payload={},kind='profile'){
  resetUser();if(!profileUser||busy)return;const id=profileUser,seq=++requestSeq;busy=true;error='';refresh();
  try{const d=await social(op,payload);if(id!==profileUser||seq!==requestSeq)return;
   if(kind==='table'){online=d;tab='table';setup=null;local=null;goGames();}
   else if(kind==='close'){online=null;tab='cards';}
   else profile=d;
   if(kind==='table'||kind==='close'){try{profile=await social('friends');}catch{}}
  }catch(e){if(seq===requestSeq)error=translate(e.message);}
  finally{if(seq===requestSeq){busy=false;refresh();}}
 }
 function translate(s){return ({'Authentication required':'Silakan masuk kembali.','Friend unavailable':'ID teman tidak ditemukan atau pet tidak tersedia.','Friend required':'Tambahkan pemain sebagai teman terlebih dahulu.','Request already exists':'Permintaan sudah ada.','Table changed, refresh':'Meja berubah. Segarkan dan coba lagi.','Not your turn':'Tunggu giliranmu.','Illegal card':'Kartu tidak dapat dimainkan.'})[s]||s;}
 async function ensure(){resetUser();if(getUser()&&!profile&&!busy&&!error)await request('profile',{name:getPet()});}
 async function poll(){
  resetUser();if(!isHere()||!profileUser||!profile||busy||polling)return;
  polling=true;const id=profileUser,tableId=online?.id;
  try{const p=await social('friends');let t=tableId?await social('view',{id:tableId}):null;
   if(id!==profileUser||!isHere()||busy||tableId!==online?.id)return;
   if(JSON.stringify(p)!==JSON.stringify(profile)||JSON.stringify(t)!==JSON.stringify(online)){profile=p;online=t;refresh();}
  }catch{}finally{polling=false;}
 }
 setInterval(poll,4500);
 function lobby(){
  if(!getUser())return '<section class="panel"><h2>Teman & permainan online</h2><p>Masuk untuk menambah teman dan bermain bersama.</p><button class="primary" data-center="login">Masuk akun</button></section>';
  if(!profile)return '<section class="panel"><p>'+(busy?'Menghubungkan…':'Siapkan profil pertemanan untuk bermain online.')+'</p>'+btn('init','Hubungkan')+'</section>';
  return '<section class="panel center-social"><h2>Teman & meja online</h2><p>ID temanmu</p><strong class="friend-code">'+esc(profile.code)+'</strong><form data-center-form="friend"><label for="friend-code">Tambah lewat ID</label><div class="center-row"><input id="friend-code" name="code" required maxlength="10" placeholder="10 karakter ID"><button class="primary" '+(busy?'disabled':'')+'>Kirim</button></div></form>'+
  '<h3>Permintaan masuk</h3>'+(profile.requests.length?profile.requests.map(p=>'<div class="center-row"><b>'+esc(p.name)+'</b>'+btn('accept','Terima','data-code="'+esc(p.code)+'"')+btn('decline','Tolak','data-code="'+esc(p.code)+'"')+'</div>').join(''):'<p>Belum ada permintaan.</p>')+
  '<h3>Daftar teman</h3>'+(profile.friends.length?profile.friends.map(p=>'<div class="center-row"><b>'+esc(p.name)+'</b><small>'+esc(p.code)+'</small>'+btn('invite','Undang UNO','data-game="uno" data-code="'+esc(p.code)+'"')+btn('invite','Undang domino','data-game="domino" data-code="'+esc(p.code)+'"')+'</div>').join(''):'<p>Tambahkan teman lewat ID atau Taman Teman.</p>')+
  '<button class="secondary" data-page="nearby">📍 Cari teman terdekat</button><h3>Meja online</h3>'+(profile.tables.length?profile.tables.map(t=>'<div class="center-row"><b>'+esc(t.game.toUpperCase())+' · '+esc(t.name)+'</b>'+btn(t.incoming?'join':'open',t.incoming?'Terima undangan':'Buka meja','data-id="'+esc(t.id)+'"')+'</div>').join(''):'<p>Belum ada meja aktif.</p>')+'</section>';
 }
 function choose(game){return '<section class="panel center-setup"><h2>'+game.toUpperCase()+'</h2><p>Pilih cara bermain.</p><div class="center-row">'+btn('queue','🌐 Cari pemain online')+btn('social','👥 Undang teman')+'</div>'+
 '<h3>Lawan komputer · pilih level</h3><div class="center-row">'+['easy','medium','hard'].map((l,i)=>btn('bot',['Mudah','Sedang','Sulit'][i],'data-level="'+l+'"')).join('')+'</div><p>Level berlaku untuk lawan komputer. Meja online mengikuti kemampuan pemain.</p>'+btn('back','Kembali')+'</section>';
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
  '<p class="table-help">'+(game==='uno'?'Pilih kartu dengan warna atau angka/simbol yang cocok. Kartu Wild memilih warna.':'Pilih domino yang cocok dengan salah satu ujung, lalu pilih Kiri atau Kanan.')+'</p></section>';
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
  const tabs=(online||local?'<div class="center-row">'+btn('continue','Lanjutkan meja')+'</div>':'')+'<div class="center-tabs">'+[['arcade','Adventure League'],['cards','UNO & Domino'],['social','Teman']].map(([id,n])=>btn('tab',n,'data-tab-id="'+id+'" '+(tab===id?'aria-current="page"':''))).join('')+'</div>';
  if(tab==='table')return head+notice+tableView();
  if(tab==='extra')return head+extrasView();
  if(setup)return head+notice+choose(setup);
  if(tab==='social')return head+tabs+notice+lobby();
  if(tab==='cards')return head+tabs+notice+'<div class="game-catalog">'+[['uno','Cocokkan warna dan angka.'],['domino','Sambung titik di ujung rantai.']].map(([g,d])=>'<article class="catalog-card"><div class="card-preview card-preview-'+g+'">'+(g==='uno'?card('R:7')+card('Y:skip')+card('B:3'):dominoFace(2,5)+dominoFace(5,3))+'</div><div class="catalog-info"><small>MEJA 2 PEMAIN</small><h2>'+g.toUpperCase()+'</h2><p>'+d+'</p>'+btn('setup','Pilih mode →','data-game="'+g+'"')+'</div></article>').join('')+'</div>';
  const catalog=getCatalog();
  return head+tabs+notice+'<div class="game-catalog">'+catalog.map(g=>
   '<article class="catalog-card"><div class="catalog-art catalog-'+g.id+'"><span aria-hidden="true">'+g.icon+'</span></div><div class="catalog-info"><small>'+esc(g.kind)+'</small><h2>'+esc(g.name)+'</h2><p>'+esc(g.desc)+'</p>'+
   (g.page?'<button class="primary" data-page="'+g.page+'">'+esc(g.action||'Mainkan')+' →</button>':g.zone?'<button class="primary" data-type="explore" data-arg="'+g.zone+'">Mainkan →</button>':btn('extra','Mainkan →','data-game="'+g.id+'"'))+'</div></article>').join('')+'</div>';
 }
 function play(move){
  if(online){request('move',{id:online.id,version:online.version,move},'table');return;}
  if(!local)return;
  try{local.state=applyMove(local.state,0,move);error='';refresh();schedule();}catch(e){error=e.message;refresh();}
 }
 function schedule(){
  clearTimeout(botTimer);if(!local||local.state.winner!==null||local.state.turn!==1)return;
  botTimer=setTimeout(()=>{if(!local||local.state.turn!==1||local.state.winner!==null)return;
   try{local.state=applyMove(local.state,1,botMove(local.state,local.level));refresh();schedule();}catch(e){error=e.message;refresh();}
  },550);
 }
 function click(e){
  const b=e.target.closest('[data-center]');if(!b||b.disabled)return;
  e.preventDefault();e.stopImmediatePropagation();const a=b.dataset.center;error='';
  switch(a){
   case 'login':account();return;
   case 'init':error='';ensure();return;
   case 'continue':tab='table';refresh();return;
   case 'tab':tab=b.dataset.tabId;setup=null;refresh();return;
   case 'setup':setup=b.dataset.game;refresh();return;
   case 'back':setup=null;refresh();return;
   case 'bot':local={state:newTable(setup),level:b.dataset.level};online=null;setup=null;pendingWild=null;tab='table';refresh();return;
   case 'queue':if(!getUser()){account();return;}if(!profile){ensure();return;}request('queue',{game:setup},'table');return;
   case 'social':setup=null;tab='social';refresh();ensure();return;
   case 'invite':request('invite',{game:b.dataset.game,code:b.dataset.code},'table');return;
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
   case 'friendPet':if(!getUser()){account();return;}ensure().then(()=>{if(profile)request('request',{petId:b.dataset.id});});return;
  }
 }
 function submit(e){const f=e.target.closest('[data-center-form]');if(!f)return;e.preventDefault();e.stopImmediatePropagation();request('request',{code:new FormData(f).get('code')});}
 document.addEventListener('click',click,true);document.addEventListener('submit',submit,true);
 return {view,openCatalog:()=>{tab='arcade';setup=null;extra=null;pendingWild=null;},mount:()=>{ensure();},key:e=>{if(!isHere()||tab!=='extra'||extra?.id!=='lantern'||e.target.matches('input,textarea'))return;const d={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key];if(d){e.preventDefault();extra=extraMove(extra,d);refresh();}}};
}
