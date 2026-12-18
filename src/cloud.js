import {createClient} from '@supabase/supabase-js';
const url=import.meta.env?.VITE_SUPABASE_URL, publishable=import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY;
export const cloudConfigured=Boolean(url&&publishable);
export const supabase=cloudConfigured?createClient(url,publishable):null;
export async function loadCloud(userId){
 const {data,error}=await supabase.from('lumiwild_saves').select('state,revision,updated_at').eq('user_id',userId).maybeSingle();
 if(error)throw error;return data;
}
export async function saveCloud(userId,state,revision){
 if(revision===0){const {data,error}=await supabase.from('lumiwild_saves').insert({user_id:userId,state,revision:1}).select('revision').single();if(error)throw error;return data.revision;}
 const {data,error}=await supabase.from('lumiwild_saves').update({state,revision:revision+1}).eq('user_id',userId).eq('revision',revision).select('revision').maybeSingle();
 if(error)throw error;if(!data)throw Error('CONFLICT');return data.revision;
}
