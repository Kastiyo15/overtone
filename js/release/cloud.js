// The synced copy in Supabase: sign-in that lasts, and reads and writes of one row per person.
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export const SIGNIN_KEY='myspace.app.overtone.signin.v1';
export class CloudError extends Error{constructor(kind,message){super(message);this.kind=kind;}}
export function configuration(url,key){
 let u;try{u=new URL(url.trim());}catch{throw Error('Sync is not set up in this copy of Overtone.');}
 if(u.protocol!=='https:'||!/^([a-z0-9]+)\.supabase\.co$/.test(u.hostname)||u.port||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('Use the HTTPS project URL ending in .supabase.co.');
 key=key.trim();if(!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error('A publishable key (sb_publishable_…) is required. Never use a secret or service role key.');
 return {url:u.origin,key};
}
// Some embedded pages refuse storage outright; that means signed out, never a broken app.
const safeStorage=()=>{try{return globalThis.localStorage;}catch{return null;}};
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const validAuth=a=>plain(a)&&UUID.test(a.id)&&typeof a.access==='string'&&!!a.access&&typeof a.refresh==='string'&&!!a.refresh&&Number.isFinite(a.expiresAt)&&typeof a.email==='string';
export function createCloud(config,{fetcher=(...a)=>globalThis.fetch(...a),storage=safeStorage(),now=Date.now}={}){
 const {url,key}=configuration(config.url,config.key);
 // Always read afresh: another tab may have renewed the sign-in.
 function auth(){try{const a=JSON.parse(storage.getItem(SIGNIN_KEY));return validAuth(a)&&a.url===url?a:null;}catch{return null;}}
 function keep(r,email){
  const a={url,id:r?.user?.id,email,access:r?.access_token,refresh:r?.refresh_token,expiresAt:now()+1000*(Number(r?.expires_in)||3600)};
  if(!validAuth(a))throw new CloudError('server','Unexpected sign-in response.');
  try{storage.setItem(SIGNIN_KEY,JSON.stringify(a));}catch{throw new CloudError('storage','This browser could not remember the sign-in.');}
  return a;
 }
 async function call(path,{method='GET',body,token,representation=false}={}){
  const headers={apikey:key,'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;if(representation)headers.Prefer='return=representation';
  let r;try{r=await fetcher(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(30000)});}catch{throw new CloudError('offline','No connection. Your progress is saved on this device.');}
  let data=null;try{data=r.status===204?null:await r.json();}catch{if(r.ok)throw new CloudError('offline','The connection dropped. Your progress is saved on this device.');}
  if(r.ok)return data;
  const error=new CloudError(r.status===401?'auth':r.status===409?'conflict':'server','Sync is unavailable ('+r.status+'). Your progress is saved on this device.');error.status=r.status;throw error;
 }
 async function signIn(email,password){
  try{return keep(await call('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}),email).id;}
  catch(e){if([400,401,403,422].includes(e.status))throw new CloudError('auth','That email and password don’t match.');throw e;}
 }
 async function renew(a){
  try{return keep(await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:a.refresh}}),a.email);}
  catch(e){
   // Only a clear refusal ends the sign-in; a bad connection never does.
   if([400,401,403].includes(e.status)){if(auth()?.refresh===a.refresh)forget();throw new CloudError('auth','Sign in again to keep syncing.');}
   throw e;
  }
 }
 const forget=()=>{try{storage.removeItem(SIGNIN_KEY);}catch{}};
 async function request(path,options={}){
  let a=auth();if(!a)throw new CloudError('auth','Sign in to sync.');
  if(a.expiresAt-now()<60000)a=await renew(a);
  try{return await call(path(a.id),{...options,token:a.access});}
  catch(e){if(e.kind!=='auth')throw e;a=await renew(a);return call(path(a.id),{...options,token:a.access});}
 }
 const table='/rest/v1/overtone_sync';
 function checked(rows){
  if(!Array.isArray(rows)||rows.length>1)throw new CloudError('server','Unexpected sync response.');
  const r=rows[0];if(!r)return null;
  if(!Number.isSafeInteger(r.revision)||r.revision<1||r.acks!==undefined&&!plain(r.acks))throw new CloudError('server','Unexpected sync response.');
  return r;
 }
 return {
  signIn,forget,account:()=>{const a=auth();return a&&{id:a.id,email:a.email};},
  async signOut(){const a=auth();forget();if(a)try{await call('/auth/v1/logout?scope=local',{method:'POST',token:a.access});}catch{}},
  head:async()=>checked(await request(id=>table+'?user_id=eq.'+id+'&select=revision,acks')),
  read:async()=>checked(await request(id=>table+'?user_id=eq.'+id+'&select=revision,acks,data')),
  // Writes only over the exact revision this device last saw. False means another device got there first.
  async write(data,acks,expected){
   if(!expected)try{return checked(await request(()=>table+'?select=revision',{method:'POST',body:{user_id:auth()?.id,revision:1,acks,data},representation:true}))?.revision===1;}catch(e){if(e.kind==='conflict')return false;throw e;}
   return checked(await request(id=>table+'?user_id=eq.'+id+'&revision=eq.'+expected+'&select=revision',{method:'PATCH',body:{revision:expected+1,acks,data},representation:true}))?.revision===expected+1;
  }
 };
}
