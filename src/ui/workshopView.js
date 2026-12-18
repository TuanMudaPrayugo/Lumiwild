import {items,recipes} from '../engine.js';

export function workshopView(state,tab,heading){
 const entries=tab==='craft'?recipes.map(r=>[r.id,items[r.id],r]):Object.entries(items).filter(([k,v])=>tab==='shop'?(v.price||v.gems):(state.bag[k]||0)>0).map(([k,v])=>[k,v]);
 const cost=v=>v.gems?'💎 '+v.gems:'🪙 '+v.price;
 const decor=k=>items[k].category==='decor'||['lamp','mushroom'].includes(k);
 const cards=entries.map(([k,v,r])=>{
  let button='',detail='';
  if(tab==='shop'){
   button='<button class="primary full" data-type="buy" data-arg="'+k+'">Beli · '+cost(v)+'</button>';
  }else if(tab==='craft'){
   detail='<p class="recipe">'+Object.entries(r.cost).map(([id,n])=>items[id].icon+' '+(state.bag[id]||0)+'/'+n).concat(r.gems?['💎 '+(state.gems||0)+'/'+r.gems]:[]).join(' · ')+' → ×'+r.count+'</p>';
   button='<button class="primary full" data-type="craft" data-arg="'+k+'">Buat item</button>';
  }else if(v.category==='food'||['berry','soup'].includes(k)){
   button='<button class="secondary full" data-type="feed" data-arg="'+k+'">Beri makan</button>';
  }else if(k==='soap'){
   button='<button class="secondary full" data-type="clean">Gunakan</button>';
  }else if(v.effect||['tea','tonic'].includes(k)){
   button='<button class="secondary full" data-type="use" data-arg="'+k+'">Gunakan</button>';
  }else if(decor(k)){
   button='<button class="secondary full" data-type="decor" data-arg="'+(state.decor===k?'none':k)+'">'+(state.decor===k?'Lepaskan':'Pasang')+'</button>';
  }else{
   button='<button class="secondary full" data-page="'+(k==='seed'?'garden':'workshop')+'" '+(k!=='seed'?'data-craft="1"':'')+'>'+(k==='seed'?'Ke kebun':'Lihat crafting')+'</button>';
  }
  return '<article class="panel item-card"><div class="item-art">'+v.icon+(tab==='bag'?'<span>×'+state.bag[k]+'</span>':'')+'</div><h2>'+v.name+'</h2><p>'+v.desc+'</p>'+detail+button+'</article>';
 }).join('');
 return heading('Tas & toko','Koleksi perlengkapan, bahan racikan, dan dekorasi habitat.')+
 '<section class="currency-guide"><b>💎 '+(state.gems||0)+' berlian · 🪙 '+state.coins+' koin</b><p>Dapatkan 1 berlian dari setiap misi harian yang diklaim, ekspedisi yang dimenangkan, atau setiap naik 3 level. Berlian dipakai untuk item premium dan sebagian resep.</p></section>'+
 '<div class="tabs">'+[['bag','Tas'],['shop','Toko'],['craft','Crafting']].map(([k,n])=>'<button data-tab="'+k+'" class="'+(tab===k?'active':'')+'">'+n+'</button>').join('')+'</div>'+
 '<div class="item-grid">'+(cards||'<div class="panel">Tas masih kosong.</div>')+'</div>';
}
