import {transact} from '../storage.js';
import {validSession,applySession} from './session.js';
const ACTIVE='active';
const checked=s=>{if(s===undefined)return null;if(!validSession(s))throw Error('Practice data is unreadable or from a newer version. Nothing was overwritten.');return s;};
export function readActive(db){return transact(db,['sessions'],'readonly',(tx,done,fail)=>{
 const r=tx.objectStore('sessions').get(ACTIVE);r.onsuccess=()=>{try{done(checked(r.result));}catch(e){fail(e);}};
});}
export function readRecent(db,limit=5){
 return transact(db,['sessions'],'readonly',(tx,done,fail)=>{
  const records=[],request=tx.objectStore('sessions').openCursor(null,'prev');
  request.onsuccess=()=>{try{const cursor=request.result;if(!cursor||records.length>=limit){done(records);return;}if(typeof cursor.key==='string'&&cursor.key.startsWith('history:'))records.push(checked(cursor.value));cursor.continue();}catch(e){fail(e);}};
 });
}
export function startSession(db,session){
 if(!validSession(session)||session.phase!=='question'||session.revision!==0) return Promise.reject(Error('Invalid new session.'));
 return transact(db,['sessions'],'readwrite',(tx,done,fail)=>{
  const store=tx.objectStore('sessions'),r=store.get(ACTIVE);
  r.onsuccess=()=>{try{if(checked(r.result))throw Error('A saved session is already in progress. Resume it or end it first.');store.add(session,ACTIVE);done(session);}catch(e){fail(e);}};
 });
}
export function commitSession(db,id,action){
 return transact(db,['sessions','attempts'],'readwrite',(tx,done,fail)=>{
  const store=tx.objectStore('sessions'),r=store.get(ACTIVE);
  r.onsuccess=()=>{try{
   const s=checked(r.result);if(!s||s.id!==id)throw Error('Active session changed. Reload practice.');
   const next=applySession(s,action);
   if(next.results.length>s.results.length){const a=next.results.at(-1);tx.objectStore('attempts').add(a,a.id);}
   if(['complete','ended'].includes(next.phase)){store.add(next,'history:'+next.endedAt+':'+next.id);store.delete(ACTIVE);}else store.put(next,ACTIVE);
   done(next);
  }catch(e){fail(e);}};
 });
}
