// Reconstruct the public chain from played tiles and its current endpoints.
export function dominoChain(played,ends){
 if(!played?.length||!ends)return [];
 const first=played[0].split('-').map(Number),failed=new Set();
 function build(i,left,right,chain){
  if(i===played.length)return left===ends[0]&&right===ends[1]?chain:null;
  const key=[i,left,right].join(',');if(failed.has(key))return null;
  const [a,b]=played[i].split('-').map(Number);
  for(const side of ['left','right']){
   const end=side==='left'?left:right;if(a!==end&&b!==end)continue;
   const outer=a===end?b:a;
   const tile=side==='left'?[outer,end]:[end,outer];
   const found=side==='left'?build(i+1,outer,right,[tile,...chain]):build(i+1,left,outer,[...chain,tile]);
   if(found)return found;
  }
  failed.add(key);return null;
 }
 return build(1,first[0],first[1],[first])||[];
}
const spots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
export function dominoFace(a,b){
 const half=n=>'<span class="pip-half" aria-label="'+n+' titik">'+Array.from({length:9},(_,i)=>'<i class="'+(spots[n]?.includes(i)?'pip-on':'')+'"></i>').join('')+'</span>';
 return '<span class="domino-face" role="img" aria-label="Domino '+a+' dan '+b+'">'+half(a)+half(b)+'</span>';
}
