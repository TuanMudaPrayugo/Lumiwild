// Two-player table rules. Cards and hands stay private on online tables.
export const colors=['R','Y','G','B'];
export function shuffle(a,rng=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function makeDeck(game,rng=Math.random){
 let a=[];
 if(game==='uno'){for(const c of colors){a.push(c+':0');for(let n=1;n<=9;n++)a.push(c+':'+n,c+':'+n);for(const v of ['skip','reverse','draw2'])a.push(c+':'+v,c+':'+v);}for(let i=0;i<4;i++)a.push('W:wild','W:draw4');}
 else if(game==='domino'){for(let a1=0;a1<=6;a1++)for(let b=a1;b<=6;b++)a.push(a1+'-'+b);}
 else throw Error('Permainan tidak dikenal.');
 return shuffle(a,rng);
}
export function newTable(game,rng=Math.random){
 const deck=makeDeck(game,rng),n=game==='uno'?7:7,hands=[deck.splice(0,n),deck.splice(0,n)];
 const s={game,hands,deck,turn:0,discard:[],color:null,ends:null,drawn:false,passes:0,winner:null};
 if(game==='uno'){const i=deck.findIndex(c=>c[0]!=='W'&&/^.:\d$/.test(c));const card=deck.splice(i,1)[0];s.discard.push(card);s.color=card[0];}
 return s;
}
export function legal(s,card,side){
 if(s.game==='uno'){const [c,v]=card.split(':');return c==='W'||c===s.color||v===s.discard.at(-1)?.split(':')[1];}
 if(!s.ends)return true;const p=card.split('-').map(Number);return p.includes(s.ends[side==='right'?1:0]);
}
export function moves(s,player=s.turn){
 if(s.winner!==null||player!==s.turn)return [];
 return s.hands[player].flatMap((c,index)=>{
  if(s.game==='uno'){
   if(c==='W:draw4'&&s.hands[player].some(x=>x[0]===s.color))return [];
   if(s.drawn&&index!==s.hands[player].length-1)return [];
   return legal(s,c)?[{type:'play',index}]:[];
  }
  return (s.ends?['left','right']:['left']).filter(side=>legal(s,c,side)).map(side=>({type:'play',index,side}));
 });
}
function take(s,p,n,rng){for(let i=0;i<n;i++){if(!s.deck.length&&s.game==='uno'&&s.discard.length>1){const top=s.discard.pop();s.deck=shuffle(s.discard,rng);s.discard=[top];}if(!s.deck.length)break;s.hands[p].push(s.deck.shift());}}
const pip=c=>c.split('-').map(Number).reduce((a,b)=>a+b,0);
function blockedWinner(s){const a=s.hands[0].reduce((n,c)=>n+pip(c),0),b=s.hands[1].reduce((n,c)=>n+pip(c),0);return a===b?-1:a<b?0:1;}
export function applyMove(original,player,move,rng=Math.random){
 const s=structuredClone(original);if(s.winner!==null||s.turn!==player)throw Error('Belum giliranmu.');
 const other=1-player,opts=moves(s,player);
 if(move.type==='play'){
  if(!opts.some(m=>m.index===move.index&&(s.game==='uno'||m.side===move.side)))throw Error('Kartu tidak dapat dimainkan.');
  const c=s.hands[player][move.index];
  if(s.game==='uno'&&c[0]==='W'&&!colors.includes(move.color))throw Error('Pilih warna.');
  s.hands[player].splice(move.index,1);s.drawn=false;s.passes=0;
  if(s.game==='uno'){
   const [color,v]=c.split(':');s.discard.push(c);s.color=color==='W'?move.color:color;
   if(!s.hands[player].length){s.winner=player;return s;}
   if(s.hands[player].length===1&&!move.uno)take(s,player,2,rng);
   if(v==='draw2'||v==='draw4')take(s,other,v==='draw2'?2:4,rng);
   s.turn=['skip','reverse','draw2','draw4'].includes(v)?player:other;
  }else{
   const [a,b]=c.split('-').map(Number);if(!s.ends)s.ends=[a,b];else if(move.side==='left')s.ends[0]=a===s.ends[0]?b:a;else s.ends[1]=a===s.ends[1]?b:a;
   s.discard.push(c);if(!s.hands[player].length)s.winner=player;else s.turn=other;
  }
 }else if(move.type==='draw'){
  if(opts.length||s.drawn||(!s.deck.length&&!(s.game==='uno'&&s.discard.length>1)))throw Error('Tidak bisa mengambil kartu.');
  take(s,player,1,rng);
  if(s.game==='uno'){s.drawn=true;if(!moves(s,player).length){s.drawn=false;s.turn=other;}}
 }else if(move.type==='pass'){
  if(opts.length||(!s.drawn&&(s.deck.length||(s.game==='uno'&&s.discard.length>1))))throw Error('Belum bisa melewati giliran.');
  s.drawn=false;s.passes++;s.turn=other;
  if(s.passes>=2)s.winner=s.game==='domino'?blockedWinner(s):-1;
 }else throw Error('Aksi tidak dikenal.');
 return s;
}
export function botMove(s,level='medium',rng=Math.random){
 const opts=moves(s);if(!opts.length)return {type:!s.drawn&&(s.deck.length||(s.game==='uno'&&s.discard.length>1))?'draw':'pass'};
 const hand=s.hands[s.turn],counts=Object.fromEntries(colors.map(c=>[c,hand.filter(x=>x[0]===c).length]));
 const pickColor=()=>[...colors].sort((a,b)=>counts[b]-counts[a])[0];
 let m=opts[Math.floor(rng()*opts.length)];
 if(level!=='easy'){
  const value=o=>{
   const c=hand[o.index];
   if(s.game==='domino'){
    if(level==='medium')return pip(c);
    const [a,b]=c.split('-').map(Number),end=s.ends?.[o.side==='right'?1:0];
    const exposed=end===undefined?b:a===end?b:a;
    const ends=s.ends?[...s.ends]:[a,b];if(s.ends)ends[o.side==='right'?1:0]=exposed;
    const remaining=hand.filter((_,i)=>i!==o.index);
    const future=remaining.filter(x=>x.split('-').map(Number).some(n=>ends.includes(n))).length;
    return future*5+pip(c)*.35;
   }
   const [col,v]=c.split(':');
   if(level==='medium')return (col==='W'?-4:0)+(counts[col]||0)*.35+(['skip','draw2','reverse'].includes(v)?1:0);
   const remaining=hand.filter((_,i)=>i!==o.index);
   const nextColor=col==='W'?pickColor():col;
   const follow=remaining.filter(x=>x[0]===nextColor||x[0]==='W'||x.split(':')[1]===v).length;
   return follow*2+(col==='W'?-5:0)+(['skip','draw2','reverse'].includes(v)?2:0);
  };
  const ranked=opts.map(o=>({o,v:value(o)})).sort((a,b)=>b.v-a.v);
  const best=ranked.filter(x=>x.v===ranked[0].v);m=best[Math.floor(rng()*best.length)].o;
 }
 const c=hand[m.index],color=level==='easy'?colors[Math.floor(rng()*4)]:pickColor();
 return {...m,color,uno:true};
}
