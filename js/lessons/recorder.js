// Maps lesson evidence onto the existing curriculum:v1 schedule. No new saved format.
import {itemProgress,questionFor} from '../curriculum/model.js';
import {readCourse,saveCourse} from '../curriculum/store.js';
export function planAction(course,event,{review=false,at=Date.now()}={}){
 const p=itemProgress(course,event.id),q=questionFor(event.id,p,Math.max(at,p.lastAt));if(!q)return null;
 // A due review only counts when the answer was not just taught.
 if(q.stage==='review'&&!review)return null;
 const unaided=q.stage==='recall'||q.stage==='review';
 const type=event.type==='seen'?q.stage==='discover'&&'introduce':event.type==='guided'?q.stage==='guided'&&'answer':event.type==='recalled'?unaided&&'answer':event.type==='missed'?unaided&&'hint':null;
 return type?{type,id:event.id,at:Math.max(at,p.lastAt),expectedRevision:course.revision,...(type==='answer'?{answer:q.answer}:{})}:null;
}
export function createRecorder({onCommit=()=>{},onXP=()=>{}}={}){
 let db=null,tail=Promise.resolve(),xp=0,generation=0;
 async function write(event,options,elapsedMs,gain,gen){
  for(let attempt=0;;attempt++){
   const action=planAction(await readCourse(db),event,options);if(!action)return 0;
   try{await saveCourse(db,{...action,elapsedMs},{onXP:n=>{if(gen===generation)xp+=n;gain(n);}});return elapsedMs;}catch(e){if(attempt||!/another tab/.test(e.message))throw e;}
  }
 }
 return {
  setDb(v){db=v;},
  read(){return db?readCourse(db):Promise.reject(Error('Local learning storage is unavailable.'));},
  // Saves run in order. Resolves true when everything is stored.
  record(events,options,elapsedMs=0,gain=onXP){
   const gen=generation;
   if(!events.length)return tail;
   tail=tail.then(async ok=>{let left=Math.round(Math.min(120000,Math.max(0,elapsedMs)));for(const event of events)left-=await write(event,options,left,gain,gen);onCommit();return ok!==false;}).catch(()=>false);
   return tail;
  },
  settled(){return tail;},reset(){generation++;tail=tail.then(()=>true);xp=0;},earned(){return xp;}
 };
}
