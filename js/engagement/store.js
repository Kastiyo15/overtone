import {transact} from '../storage.js';
import {validReviewEvent} from '../learning/model.js';
// Snapshot both source stores in one read-only transaction; no reward state to overwrite.
export function readActivity(db){
 return transact(db,['sessions','reviews'],'readonly',(tx,done,fail)=>{
  const ss=tx.objectStore('sessions'),rr=tx.objectStore('reviews');
  const range=globalThis.IDBKeyRange?.bound('rating:','rating;',false,true);
  const s=ss.getAll(),r=rr.getAll(range),k=rr.getAllKeys(range);let ready=0;
  function finish(){
   if(++ready!==3)return;
   try{
    const ratings=[];
    for(let i=0;i<k.result.length;i++){
     const key=k.result[i],event=r.result[i];
     if(typeof key!=='string'||!key.startsWith('rating:'))continue;
     if(!validReviewEvent(event)||key!=='rating:'+JSON.stringify([event.cardKey,event.cardRevision]))throw Error('Review history is unreadable. Nothing was overwritten.');
     ratings.push(event);
    }
    done({sessions:s.result,ratings});
   }catch(e){fail(e);}
  }
  s.onsuccess=r.onsuccess=k.onsuccess=finish;
 });
}
