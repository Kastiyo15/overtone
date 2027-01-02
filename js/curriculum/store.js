import {transact} from '../storage.js';
import {COURSE_KEY,blankCourse,validCourse,applyCourse,itemProgress} from './model.js';
import {REWARDS_KEY,rewardLesson,validRewards} from '../rewards/model.js';
import {withRewards} from '../rewards/store.js';
const checked=v=>{if(v===undefined)return blankCourse();if(!validCourse(v))throw Error('Saved curriculum data is unreadable or newer. Nothing was overwritten.');return v;};
export function readCourse(db){return transact(db,['settings'],'readonly',(tx,done,fail)=>{const r=tx.objectStore('settings').get(COURSE_KEY);r.onsuccess=()=>{try{done(checked(r.result));}catch(e){fail(e);}};});}
// Progress and its XP are written in one transaction, so neither can exist without the other.
export function saveCourse(db,action,{onXP}={}){
 let gain=0;
 return transact(db,['settings'],'readwrite',(tx,done,fail)=>{
  const store=tx.objectStore('settings'),r=store.get(COURSE_KEY);
  r.onsuccess=()=>{try{
   const before=checked(r.result),last=itemProgress(before,action.id).lastAt;
   // A synced answer can come from a device whose clock runs slightly ahead of this one.
   if(action.at<last&&last-action.at<=3600000)action={...action,at:last};
   const next=applyCourse(before,action);
   withRewards(store,before,action.at,rewards=>{
    store.put(next,COURSE_KEY);
    if(rewards){const earned=rewardLesson(rewards,action,itemProgress(before,action.id),itemProgress(next,action.id));if(validRewards(earned.rewards)){store.put(earned.rewards,REWARDS_KEY);gain=earned.gain;}}
    done(next);
   },fail);
  }catch(e){fail(e);}};
 }).then(next=>{if(gain)onXP?.(gain);return next;});
}
