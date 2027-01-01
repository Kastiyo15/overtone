import {createWidgetPublisher} from '../../vendor/dashboard-core-1.0.0/js/widgets/widgets.js';
import {capture} from './backup.js';
import {COURSE_KEY,dueItems} from '../curriculum/model.js';
import {collectActivity,summarizeActivity} from '../engagement/model.js';
import {REWARDS_KEY} from '../rewards/model.js';
export const WIDGETS=['daily-practice','review-queue'];
const key='myspace.app.overtone.widgets.v1';
export function connectWidgets(viewer){
 const $=id=>document.getElementById(id);let db=null,timer=null,epoch=0;
 function enabled(id){try{return JSON.parse(localStorage.getItem(key)||'{}')[id]===true;}catch{return false;}}
 function publisher(id){return createWidgetPublisher({storage:localStorage,appId:'overtone',widgetId:id});}
 function remove(id){try{publisher(id).remove();viewer.widgetChanged(id);}catch{}}
 function paint(){for(const id of WIDGETS){$('widget-'+id).checked=enabled(id);$('widget-'+id).disabled=!db;}}
 async function publish(stamp){if(stamp!==epoch)return;for(const id of WIDGETS)if(!enabled(id))remove(id);if(!db||!WIDGETS.some(enabled)){if(!db)for(const id of WIDGETS)remove(id);$('widget-status').textContent='No widget summaries enabled.';return;}
  try{const b=await capture(db);if(stamp!==epoch)return;const now=Date.now(),profile=b.stores.settings.find(([k])=>k==='profile')?.[1],sessions=b.stores.sessions.map(r=>r[1]),ratings=b.stores.reviews.filter(r=>r[0].startsWith('rating:')).map(r=>r[1]);const curriculum=b.stores.settings.find(([k])=>k===COURSE_KEY)?.[1],rewards=b.stores.settings.find(([k])=>k===REWARDS_KEY)?.[1];const s=summarizeActivity({...collectActivity(sessions,ratings),courseDays:curriculum?.days||{},course:curriculum,rewards},now,profile?.settings.dailyMinutes??10);const due=b.stores.reviews.filter(([k,v])=>k.startsWith('card:')&&v.dueAt<=now).length+(curriculum?dueItems(curriculum,now).length:0);
   const content={'daily-practice':{headline:{label:'Today’s practice',value:Math.floor(s.today.ms/60000)+' min'},progress:{label:'Daily goal',percent:Math.min(100,100*s.today.ms/s.goalMs)},stats:[{label:'Streak',value:String(s.streak.current)+' days'}]},'review-queue':{headline:{label:'Flashcards due',value:String(due)}}};
   for(const id of WIDGETS){if(!enabled(id)){remove(id);continue;}const r=publisher(id).publish({contractVersion:1,appId:'overtone',widgetId:id,privacy:'private',updatedAt:new Date(now).toISOString(),expiresAt:new Date(now+3600000).toISOString(),content:content[id]},{enabled:true,allowPrivate:true,now});if(!r.ok&&r.reason!=='older-or-conflict')throw Error('Widget publication failed.');viewer.widgetChanged(id);}$('widget-status').textContent='Enabled summaries are shared on this browser only.';
  }catch(e){if(stamp!==epoch)return;for(const id of WIDGETS)remove(id);$('widget-status').textContent='Widget unavailable: '+e.message;}
 }
 function refresh(){const stamp=++epoch;clearTimeout(timer);timer=setTimeout(()=>publish(stamp),180);}
 function clear(){epoch++;clearTimeout(timer);try{localStorage.removeItem(key);}catch{}for(const id of WIDGETS)remove(id);paint();}
 for(const id of WIDGETS)$('widget-'+id).addEventListener('change',()=>{try{const value=Object.fromEntries(WIDGETS.map(k=>[k,$('widget-'+k).checked]));localStorage.setItem(key,JSON.stringify(value));if(!value[id])remove(id);refresh();}catch{$('widget-status').textContent='Shared storage unavailable.';paint();}});
 window.addEventListener('storage',e=>{if(e.key===key){paint();refresh();}});window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 return {setDb(v){db=v;if(!db)for(const id of WIDGETS)remove(id);paint();refresh();},refresh,clear};
}
