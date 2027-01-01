import {validateBundle,fingerprint} from './backup.js';
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function configuration(url,key){
 let u;try{u=new URL(url.trim());}catch{throw Error('Enter your Supabase project URL.');}
 if(u.protocol!=='https:'||!/^([a-z0-9]+)\.supabase\.co$/.test(u.hostname)||u.port||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('Use the HTTPS project URL ending in .supabase.co.');
 key=key.trim();if(!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error('A publishable key (sb_publishable_…) is required. Never use a secret or service role key.');
 return {url:u.origin,key};
}
export function createCloud(config,fetcher=globalThis.fetch){
 const {url,key}=configuration(config.url,config.key);let auth=null;
 async function request(path,{method='GET',body,authenticated=false,representation=false}={}){
  if(authenticated&&!auth)throw Error('Sign in first.');
  const headers={apikey:key,'Content-Type':'application/json'};if(authenticated)headers.Authorization='Bearer '+auth.token;if(representation)headers.Prefer='return=representation';
  let r;try{r=await fetcher(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(20000)});}catch{throw Error('Cloud unavailable. Local data is unchanged.');}
  if(!r.ok){if(r.status===401){auth=null;throw Error('Sign-in rejected or expired. Sign in again.');}if(r.status===409)throw Error('Cloud revision changed. Check cloud again.');throw Error('Cloud request failed ('+r.status+'). Check project setup and credentials.');}
  if(r.status===204)return null;try{return await r.json();}catch{throw Error('Invalid cloud response.');}
 }
 async function signIn(email,password){auth=null;const r=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});if(!UUID.test(r?.user?.id)||typeof r.access_token!=='string'||!r.access_token)throw Error('Invalid sign-in response.');auth={id:r.user.id,token:r.access_token};return auth.id;}
 function filter(){if(!auth)throw Error('Sign in first.');return '/rest/v1/overtone_snapshots?user_id=eq.'+auth.id;}
 function checked(r){if(!r||r.user_id!==auth?.id||!Number.isSafeInteger(r.revision)||r.revision<1||!validateBundle(r.data))throw Error('Cloud copy is invalid or unsupported. Nothing overwritten.');return r;}
 async function read(){const rows=await request(filter()+'&select=user_id,revision,data',{authenticated:true});if(!Array.isArray(rows)||rows.length>1)throw Error('Unexpected cloud response.');return rows.length?checked(rows[0]):null;}
 async function push(bundle,expected){if(!validateBundle(bundle))throw Error('Invalid local backup.');const path=filter(),body={revision:(expected??0)+1,data:bundle};let r;
  if(expected===null)r=await request('/rest/v1/overtone_snapshots',{method:'POST',body:{...body,user_id:auth.id},authenticated:true,representation:true});
  else r=await request(path+'&revision=eq.'+expected,{method:'PATCH',body,authenticated:true,representation:true});
  if(!Array.isArray(r)||r.length!==1)throw Error('Cloud revision changed. Check cloud again.');const result=checked(r[0]);if(result.revision!==body.revision||fingerprint(result.data)!==fingerprint(bundle))throw Error('Cloud write could not be verified. Check cloud again.');return result;
 }
 return {signIn,async signUp(email,password){await request('/auth/v1/signup',{method:'POST',body:{email,password}});},read,push,signOut(){auth=null;},signedIn:()=>!!auth};
}
