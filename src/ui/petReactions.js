export const reactionSpeech={
 pet:'Hehe, hangat sekali! 💕',
 talk:'Aku dengar kok! 💬',
 walk:'Ayo jalan-jalan bersamaku! 🐾',
 train:'Lihat trik baruku! ✨'
};
const effects={pet:['♥','♥','♥'],talk:['♪','···'],walk:['🐾','🐾','🐾'],train:['✦','★','✧','✦']};
export function reactionMarkup(type){
 return '<span class="reaction-effects" aria-hidden="true">'+(effects[type]||[]).map((x,i)=>'<i style="--i:'+i+'">'+x+'</i>').join('')+'</span>';
}
