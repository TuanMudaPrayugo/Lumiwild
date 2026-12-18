import {supabase} from '../cloud.js';
export async function social(op,payload={}){
 if(!supabase)throw Error('Cloud belum dikonfigurasi.');
 const {data,error}=await supabase.rpc('lumiwild_social',{op,payload});
 if(error)throw Error(error.message);return data;
}
