import {supabase} from '../cloud.js';
export async function unoRpc(op,payload={}){
 if(!supabase)throw Error('Cloud belum dikonfigurasi.');
 const {data,error}=await supabase.rpc('lumiwild_uno_room',{op,payload});
 if(error)throw Error(error.message);return data;
}
