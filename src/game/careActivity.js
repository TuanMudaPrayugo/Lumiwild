// Care progress is transient. Inventory and rewards are committed only on completion.
export const carePlans={
 bath:{title:'Kamar Mandi',tool:'🧼',toolName:'Sabun bunga',second:'🚿',secondName:'Bilas air',hint:'Pilih sabun, gosok pet sampai berbusa, lalu pilih air dan bilas.',target:100},
 feed:{title:'Dapur',tool:'🍓',toolName:'Makanan',hint:'Pilih makanan lalu seret ke mulut pet atau ketuk pet untuk menyuapi.',target:3},
 play:{title:'Ruang Bermain',tool:'⚽',toolName:'Bola',hint:'Pilih bola lalu lempar ke pet. Ulangi untuk bermain bersama.',target:3},
 pet:{title:'Elus pet',tool:'💕',toolName:'Tangan',hint:'Usap pet dengan jari atau mouse. Ketuk pet sebagai alternatif.',target:100},
 walk:{title:'Jalan-jalan',tool:'🐾',toolName:'Langkah',hint:'Geser ke kiri atau kanan untuk berjalan bersama.',target:6},
 train:{title:'Latih Trik',tool:'✨',toolName:'Trik',hint:'Ikuti urutan gerakan yang muncul.',target:6},
 talk:{title:'Bicara',tool:'💬',toolName:'Percakapan',hint:'Pilih kalimat untuk berbicara dengan pet.',target:1}
};
export function newCare(kind){if(!carePlans[kind])throw Error('Aktivitas tidak dikenal.');return {kind,phase:0,progress:0,selected:null,done:false};}
export function careStep(s,event,amount=1){
 if(s.done)return s;
 const n={...s};
 if(event==='select'){n.selected=amount;return n;}
 if(n.kind==='bath'){
  if(event==='rub'&&n.selected==='soap'&&n.phase===0){n.progress=Math.min(100,n.progress+amount);if(n.progress===100){n.phase=1;n.progress=0;n.selected=null;}}
  else if(event==='rub'&&n.selected==='water'&&n.phase===1){n.progress=Math.min(100,n.progress+amount);if(n.progress===100)n.done=true;}
 }else if(n.kind==='train'){
  const seq=['left','right','jump','left','jump','right'];
  if(event===seq[n.progress])n.progress++;else if(['left','right','jump'].includes(event))n.progress=0;
 }else if(n.kind==='walk'){
  if(['left','right'].includes(event))n.progress++;
 }else if(n.kind==='feed'||n.kind==='play'){
  if(event==='target'&&n.selected)n.progress++;
 }else if(n.kind==='pet'){
  if(event==='rub')n.progress=Math.min(100,n.progress+amount);
 }else if(n.kind==='talk'&&event==='reply')n.progress=1;
 if(n.kind!=='bath'&&n.progress>=carePlans[n.kind].target){n.progress=carePlans[n.kind].target;n.done=true;}
 return n;
}
export function nextTrick(s){return ['left','right','jump','left','jump','right'][s.progress]||'jump';}
