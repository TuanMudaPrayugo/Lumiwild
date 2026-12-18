// Device location is requested only by explicit UI action. Coordinates stay in memory;
// the weather provider receives rounded coordinates. No exact location is written to saves.
export const deviceTimeZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
export function requestLocation(){
 return new Promise((resolve,reject)=>{
  if(!navigator.geolocation){reject(Error('Browser tidak mendukung lokasi.'));return;}
  navigator.geolocation.getCurrentPosition(p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude}),e=>reject(Error(e.code===1?'Izin lokasi tidak diberikan.':'Lokasi belum tersedia. Coba lagi.')),{enableHighAccuracy:false,timeout:15000,maximumAge:300000});
 });
}
export function regionCell({lat,lon}){return {latCell:Math.floor((lat+90)*5),lonCell:Math.floor((lon+180)*5)%1800};}
export function weatherKind(code){
 if(code===0)return {label:'Cerah',kind:'clear',icon:'☀'};
 if(code<=3)return {label:'Berawan',kind:'cloudy',icon:'☁'};
 if(code===45||code===48)return {label:'Berkabut',kind:'fog',icon:'🌫'};
 if(code>=95)return {label:'Badai petir',kind:'storm',icon:'⛈'};
 if((code>=71&&code<=77)||code===85||code===86)return {label:'Salju',kind:'snow',icon:'❄'};
 return {label:'Hujan',kind:'rain',icon:'🌧'};
}
export async function currentWeather(coords,fetcher=fetch){
 const lat=Math.round(coords.lat*20)/20,lon=Math.round(coords.lon*20)/20;
 const url=new URL('https://api.open-meteo.com/v1/forecast');
 url.search=new URLSearchParams({latitude:String(lat),longitude:String(lon),current:'temperature_2m,weather_code,is_day',timezone:'auto'}).toString();
 const res=await fetcher(url,{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('Layanan cuaca belum tersedia.');
 const d=await res.json();if(!d.current||!Number.isFinite(d.current.weather_code)||!Number.isFinite(d.current.temperature_2m))throw Error('Data cuaca belum lengkap.');
 return {...weatherKind(d.current.weather_code),temp:d.current.temperature_2m,timezone:d.timezone||deviceTimeZone(),isDay:!!d.current.is_day,updated:Date.now()};
}
export function localClock(tz=deviceTimeZone(),now=Date.now()){return new Intl.DateTimeFormat('id-ID',{timeZone:tz,weekday:'short',hour:'2-digit',minute:'2-digit',day:'numeric',month:'short',hour12:false}).format(new Date(now));}
