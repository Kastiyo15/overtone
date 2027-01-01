import {COURSE_KEY,validCourse} from '../curriculum/model.js';
import {transact} from '../storage.js';
import {REWARDS_KEY,validRewards} from '../rewards/model.js';
import {validReviewEvent} from '../learning/model.js';
// Snapshot both source stores in one read-only transaction; no reward state to overwrite.
export function readActivity(db){
 return transact(db,['sessions','reviews','settings'],'readonly',(tx,done,fail)=>{
  const ss=tx.objectStore('sessions'),rr=tx.objectStore('reviews');
  const range=globalThis.IDBKeyRange?.bound('rating:','rating;',false,true);
  const s=ss.getAll(),r=rr.getAll(range),k=rr.getAllKeys(range);const course=tx.objectStore('settings').get(COURSE_KEY),ledger=tx.objectStore('settings').get(REWARDS_KEY);let ready=0;
  function finish(){
   if(++ready!==5)return;
   try{
    const ratings=[];
    for(let i=0;i<k.result.length;i++){
     const key=k.result[i],event=r.result[i];
     if(typeof key!=='string'||!key.startsWith('rating:'))continue;
     if(!validReviewEvent(event)||key!=='rating:'+JSON.stringify([event.cardKey,event.cardRevision]))throw Error('Review history is unreadable. Nothing was overwritten.');
     ratings.push(event);
    }
    if(course.result!==undefined&&!validCourse(course.result))throw Error('Curriculum activity is unreadable.');
    done({sessions:s.result,ratings,courseDays:course.result?.days||{},...(course.result&&{course:course.result}),...(validRewards(ledger.result)&&{rewards:ledger.result})});
   }catch(e){fail(e);}
  }
  s.onsuccess=r.onsuccess=k.onsuccess=course.onsuccess=ledger.onsuccess=finish;
 });
}
