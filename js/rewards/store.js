import {transact} from '../storage.js';
import {COURSE_KEY,validCourse} from '../curriculum/model.js';
import {REWARDS_KEY,validRewards,seedRewards,rewardGame,rewardRound,rewardStep,mergeBests} from './model.js';
// Reads the ledger (or starts one) inside a settings transaction. An unreadable or newer
// ledger is left untouched and simply earns nothing; learning progress still saves.
export function withRewards(store,course,at,work,fail){
 const r=store.get(REWARDS_KEY);
 r.onsuccess=()=>{try{
  if(r.result!==undefined&&!validRewards(r.result))return work(null);
  work(r.result??seedRewards(course,at));
 }catch(e){fail(e);}};
}
function update(db,at,change){
 return transact(db,['settings'],'readwrite',(tx,done,fail)=>{
  const store=tx.objectStore('settings'),c=store.get(COURSE_KEY);
  c.onsuccess=()=>withRewards(store,validCourse(c.result)?c.result:null,at,rewards=>{
   if(!rewards)return done({gain:0,bests:{}});
   const next=change(rewards);
   if(!validRewards(next.rewards))throw Error('Reward could not be saved.');
   store.put(next.rewards,REWARDS_KEY);done({gain:next.gain,bests:next.rewards.bests,dayDone:!!next.dayDone});
  },fail);
 });
}
export const saveGameReward=(db,reward,at=Date.now())=>update(db,at,r=>(reward.round?rewardRound:rewardGame)(r,{...reward,at}));
export const saveStep=(db,step,needed,at=Date.now())=>update(db,at,r=>rewardStep(r,{step,needed,at}));
export const readRewards=db=>transact(db,['settings'],'readonly',(tx,done)=>{const r=tx.objectStore('settings').get(REWARDS_KEY);r.onsuccess=()=>done(validRewards(r.result)?r.result:null);});
// Keeps game bests in the ledger so full backups carry them.
export const syncBests=(db,bests,at=Date.now())=>update(db,at,r=>({rewards:{...r,bests:mergeBests(r.bests,bests)},gain:0}));
