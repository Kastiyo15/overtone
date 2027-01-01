// Versioned personal library, independent of practice/review data authority.
import {validConfig} from '../practice/questions.js';
import {idOK} from '../practice/game.js';
export const VERSION=1,TOOLBOX_KEY='toolbox:v1';
const nameOK=s=>typeof s==='string'&&s===s.trim()&&s.length>=1&&s.length<=60;
const int=n=>Number.isSafeInteger(n)&&n>=0;
const keyOK=k=>typeof k==='string'&&k.length>=1&&k.length<=4096;
const list=(a,limit,valid)=>Array.isArray(a)&&a.length<=limit&&a.every(valid)&&new Set(a.map(x=>x.id)).size===a.length;
export function plainConfig(c){
 const {topic,difficulty,count,fretCount,minFret,maxFret,strings}=c||{};
 const result={topic,difficulty,count,fretCount,minFret,maxFret,strings:Array.isArray(strings)?[...strings]:strings};
 if(!validConfig(result))throw Error('Invalid saved exercise.');
 // The practice form has explicit all/high/low/single-string options.
 const key=[...result.strings].sort((a,b)=>a-b).join(',');
 if(!['1,2,3,4,5,6','1,2,3','4,5,6','1','2','3','4','5','6'].includes(key))throw Error('Unsupported string group.');
 return {...result,strings:[...result.strings].sort((a,b)=>a-b)};
}
function configOK(c){try{const clean=plainConfig(c);return Object.keys(c).length===Object.keys(clean).length&&Object.keys(clean).every(k=>Array.isArray(clean[k])?JSON.stringify(clean[k])===JSON.stringify(c[k]):clean[k]===c[k]);}catch{return false;}}
const named=x=>!!x&&idOK(x.id)&&nameOK(x.name);
const stepOK=s=>!!s&&nameOK(s.name)&&configOK(s.config);
const stepsOK=s=>Array.isArray(s)&&s.length>=1&&s.length<=12&&s.every(stepOK);
const presetOK=p=>named(p)&&configOK(p.config);
const routineOK=r=>named(r)&&stepsOK(r.steps);
const collectionOK=c=>named(c)&&Array.isArray(c.keys)&&c.keys.length<=500&&c.keys.every(keyOK)&&new Set(c.keys).size===c.keys.length;
const runOK=r=>r===null||!!r&&idOK(r.id)&&idOK(r.routineId)&&nameOK(r.name)&&stepsOK(r.steps);
export const blankToolbox=()=>({schemaVersion:VERSION,revision:0,presets:[],routines:[],collections:[],run:null});
export function validToolbox(s){return !!s&&s.schemaVersion===VERSION&&int(s.revision)&&list(s.presets,100,presetOK)&&list(s.routines,50,routineOK)&&list(s.collections,50,collectionOK)&&runOK(s.run);}
const cleanName=s=>typeof s==='string'?s.trim():'';
function upsert(items,next){return items.some(x=>x.id===next.id)?items.map(x=>x.id===next.id?next:x):[...items,next];}
function without(items,id){if(!items.some(x=>x.id===id))throw Error('Item no longer exists.');return items.filter(x=>x.id!==id);}
export function applyToolbox(s,a){
 if(!validToolbox(s))throw Error('Saved library is unreadable or newer. Nothing was overwritten.');
 if(a.expectedRevision!==s.revision)throw Error('Library changed in another tab. Refresh and try again.');
 const next={...s,revision:s.revision+1};
 switch(a.type){
  case 'preset':next.presets=upsert(s.presets,{id:a.id,name:cleanName(a.name),config:plainConfig(a.config)});break;
  case 'routine':next.routines=upsert(s.routines,{id:a.id,name:cleanName(a.name),steps:a.steps.map(x=>({name:cleanName(x.name),config:plainConfig(x.config)}))});break;
  case 'collection':{
   const old=s.collections.find(c=>c.id===a.id);next.collections=upsert(s.collections,{id:a.id,name:cleanName(a.name),keys:old?[...old.keys]:[]});break;
  }
  case 'membership':{
   const old=s.collections.find(c=>c.id===a.id);if(!old||!keyOK(a.key)||typeof a.include!=='boolean')throw Error('Invalid collection change.');
   next.collections=upsert(s.collections,{...old,keys:a.include?[...new Set([...old.keys,a.key])]:old.keys.filter(k=>k!==a.key)});break;
  }
  case 'delete':{
   if(!['presets','routines','collections'].includes(a.group))throw Error('Unknown library category.');
   next[a.group]=without(s[a.group],a.id);break;
  }
  case 'start-run':{
   if(s.run)throw Error('End or finish the current routine before starting another.');
   const r=s.routines.find(x=>x.id===a.routineId);if(!r)throw Error('Routine no longer exists.');
   next.run={id:a.id,routineId:r.id,name:r.name,steps:r.steps.map(x=>({name:x.name,config:plainConfig(x.config)}))};break;
  }
  case 'stop-run':if(!s.run||s.run.id!==a.id)throw Error('Routine run has changed.');next.run=null;break;
  default:throw Error('Unknown library action.');
 }
 if(!validToolbox(next))throw Error('Invalid library entry or limit reached.');return next;
}
export function adaptConfig(c,fretCount){
 const original=plainConfig(c);if(![12,22,24].includes(fretCount))throw Error('Unsupported guitar.');
 return {...original,fretCount,minFret:Math.min(original.minFret,fretCount),maxFret:Math.min(original.maxFret,fretCount)};
}
export function routineProgress(run,sessions){
 if(!run)return null;
 const completed=new Set(sessions.filter(s=>s.phase==='complete'&&s.config.routine?.runId===run.id&&s.config.routine.step<run.steps.length).map(s=>s.config.routine.step));
 let index=0;while(completed.has(index))index++;
 return {index,total:run.steps.length,complete:index===run.steps.length,step:run.steps[index]||null};
}
