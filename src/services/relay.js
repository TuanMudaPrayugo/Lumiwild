import {supabase} from '../cloud.js';
const rpc=async(name,args={})=>{if(!supabase)throw Error('Cloud belum dikonfigurasi.');const {data,error}=await supabase.rpc(name,args);if(error)throw Error(error.message);return data;};
export const relayState=(session_id=null)=>rpc('lumiwild_relay_state',{session_id});
export const relayStart=(invite=null)=>rpc('lumiwild_relay_start',{invite});
export const relayMove=(session_id,turn_step,answer)=>rpc('lumiwild_relay_move',{session_id,turn_step,answer});
