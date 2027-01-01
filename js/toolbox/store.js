import {transact} from '../storage.js';
import {blankToolbox,validToolbox,applyToolbox,TOOLBOX_KEY} from './model.js';
import {validSession} from '../practice/session.js';
const KEY=TOOLBOX_KEY;
const checked=v=>{if(v===undefined)return blankToolbox();if(!validToolbox(v))throw Error('Saved library is unreadable or newer. Nothing was overwritten.');return v;};
export function readToolbox(db){
 return transact(db,['settings','sessions'],'readonly',(tx,done,fail)=>{
  const a=tx.objectStore('settings').get(KEY),b=tx.objectStore('sessions').getAll();let ready=0;
  function finish(){if(++ready!==2)return;try{
   // Only game/routine sessions are used for the toolbox view; old practice data is untouched.
   const sessions=b.result.filter(s=>s?.config?.game!==undefined||s?.config?.routine!==undefined);
   if(sessions.some(s=>!validSession(s))||new Set(sessions.map(s=>s.id)).size!==sessions.length)throw Error('Game or routine history is unreadable.');
   done({state:checked(a.result),sessions});
  }catch(e){fail(e);}}
  a.onsuccess=b.onsuccess=finish;
 });
}
export function saveToolbox(db,action){
 return transact(db,['settings'],'readwrite',(tx,done,fail)=>{
  const store=tx.objectStore('settings'),r=store.get(KEY);r.onsuccess=()=>{try{
   const next=applyToolbox(checked(r.result),action);store.put(next,KEY);done(next);
  }catch(e){fail(e);}};
 });
}
