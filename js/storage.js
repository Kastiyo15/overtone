import { APP } from './config.js';
import { blank,validState,apply } from './model.js';
// Separate record stores for future features. Settings, recovery, sessions, attempts and reviews are written in the version-1 database.
export const STORES=['settings','sessions','attempts','reviews','recovery'];
export function openDatabase(indexedDB=globalThis.indexedDB,appId=APP.id){
 return new Promise((resolve,reject)=>{
  if(!indexedDB)return reject(Error('IndexedDB is unavailable.'));
  let req,blocked=false;
  try{req=indexedDB.open('myspace-app-'+appId,1);}catch(e){reject(e);return;}
  req.onupgradeneeded=()=>{for(const name of STORES)req.result.createObjectStore(name);};
  req.onblocked=()=>{blocked=true;reject(Error('Database upgrade blocked. Close other Overtone tabs.'));};
  req.onerror=()=>reject(req.error||Error('Cannot open saved settings.'));
  req.onsuccess=()=>{const db=req.result;if(blocked){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
 });
}
function checked(v){if(v===undefined)return blank();if(!validState(v))throw Error('Saved data is unreadable or from a newer version. Nothing was overwritten.');return v;}
// Sync listens here, so every saved answer is noticed without each screen having to report it.
let written=()=>{};
export const onWrite=fn=>{written=fn;};
export function transact(db,stores,mode,work,{quiet=false}={}){
 return new Promise((resolve,reject)=>{
  let tx,result,failure;
  try{tx=db.transaction(stores,mode);}catch(e){reject(e);return;}
  tx.oncomplete=()=>{resolve(result);if(mode==='readwrite'&&!quiet)written();};
  tx.onabort=()=>reject(failure||tx.error||Error('Save did not commit.'));
  tx.onerror=()=>{};
  const fail=e=>{failure=e;try{tx.abort();}catch{reject(e);}};
  try{work(tx,v=>{result=v;},fail);}catch(e){fail(e);}
 });
}
export function readState(db){return transact(db,['settings'],'readonly',(tx,done,fail)=>{
 const r=tx.objectStore('settings').get('profile');r.onsuccess=()=>{try{done(checked(r.result));}catch(e){fail(e);}};
});}
export function readRecovery(db){return transact(db,['recovery'],'readonly',(tx,done,fail)=>{
 const r=tx.objectStore('recovery').get('settings');r.onsuccess=()=>{try{done(r.result===undefined?null:checked(r.result));}catch(e){fail(e);}};
});}
export function commit(db,action){return transact(db,['settings','recovery'],'readwrite',(tx,done,fail)=>{
 const store=tx.objectStore('settings'),r=store.get('profile');
 r.onsuccess=()=>{try{const current=checked(r.result),next=apply(current,action);if(action.type==='replace')tx.objectStore('recovery').put(current,'settings');store.put(next,'profile');done(next);}catch(e){fail(e);}};
});}
