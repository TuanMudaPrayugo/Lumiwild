import {supabase} from '../cloud.js';
import {regionCell} from './weather.js';
const rpc=async(name,args={})=>{
 if(!supabase)throw Error('Cloud belum dikonfigurasi.');
 const {data,error}=await supabase.rpc(name,args);
 if(error)throw Error(error.message);return data;
};
export async function joinArea(coords,pet){const c=regionCell(coords);return rpc('lumiwild_join_area',{a:c.latCell,b:c.lonCell,n:pet.name,k:pet.kind,l:Math.min(1000,pet.level)});}
export const leaveArea=()=>rpc('lumiwild_leave_area');
export const listArea=()=>rpc('lumiwild_list_area');
export const listMeetups=()=>rpc('lumiwild_list_meetups');
export const invitePet=target=>rpc('lumiwild_invite_area',{target});
export const respondMeetup=(invite_id,accepted)=>rpc('lumiwild_respond_area',{invite_id,accepted});
