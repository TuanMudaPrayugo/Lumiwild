const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
export const extraGames={
 lantern:{name:'Lantern Trail',icon:'🏮',desc:'Antar lentera ke bunga di ujung labirin.'},
 rhythm:{name:'Bloom Rhythm',icon:'🌸',desc:'Ingat urutan bunga lalu ulangi dengan tepat.'}
};
export function newExtra(id,rng=Math.random){
 if(id==='lantern'){
  const size=7,grid=Array.from({length:size},()=>Array(size).fill(1));
  const carve=(x,y)=>{grid[y][x]=0;const dirs=Object.values(directions).map(d=>[...d]).sort(()=>rng()-.5);
   for(const [dx,dy] of dirs){const nx=x+dx*2,ny=y+dy*2;if(nx<1||ny<1||nx>=size-1||ny>=size-1||!grid[ny][nx])continue;grid[y+dy][x+dx]=0;carve(nx,ny);}};
  carve(1,1);return {id,grid,x:1,y:1,steps:0,done:false};
 }
 if(id==='rhythm')return {id,sequence:Array.from({length:3},()=>Math.floor(rng()*4)),round:1,index:0,phase:'show',done:false};
 throw Error('Game tidak dikenal.');
}
export function extraMove(s,input,rng=Math.random){
 if(s.done)return s;
 const n=structuredClone(s);
 if(n.id==='lantern'){
  const d=directions[input];if(!d)return n;const x=n.x+d[0],y=n.y+d[1];
  if(n.grid[y]?.[x]===0){n.x=x;n.y=y;n.steps++;n.done=x===5&&y===5;}
 }else if(input==='ready'&&n.phase==='show')n.phase='play';
 else if(n.phase==='play'&&Number.isInteger(input)){
  if(n.sequence[n.index]!==input){n.phase='show';n.index=0;}
  else if(++n.index===n.sequence.length){if(n.round===3)n.done=true;else{n.round++;n.sequence.push(Math.floor(rng()*4));n.index=0;n.phase='show';}}
 }
 return n;
}
