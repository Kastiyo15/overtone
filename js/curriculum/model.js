import {ITEMS,LESSONS,lessonById,stringName,NATURAL,showNote,noteAt,RETIRED,needed} from './catalog.js';
import {seeded,shuffle} from '../practice/questions.js';
import {UNITS} from './units.js';
import {lessonAvailable,lessonLearned} from './availability.js';
export const COURSE_KEY='curriculum:v1',DAY=86400000;
const isInt=v=>Number.isSafeInteger(v)&&v>=0;
const validDay=k=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isFinite(Date.parse(k))&&new Date(k+'T00:00:00Z').toISOString().slice(0,10)===k;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export const blankCourse=()=>({schemaVersion:1,revision:0,items:{},days:{}});
export function courseDay(at){const d=new Date(at);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
export function validCourse(s){
 return exact(s,['schemaVersion','revision','items','days'])&&s.schemaVersion===1&&isInt(s.revision)&&!!s.items&&typeof s.items==='object'&&!Array.isArray(s.items)&&Object.entries(s.items).every(([id,v])=>
  Object.hasOwn(ITEMS,id)&&exact(v,['stage','attempts','correct','misses','reviews','lastAt','dueAt'])&&Number.isInteger(v.stage)&&v.stage>=1&&v.stage<=4&&[v.attempts,v.correct,v.misses,v.reviews,v.lastAt,v.dueAt].every(isInt)&&v.lastAt<=8640000000000000&&v.dueAt<=8640000000000000&&v.correct+v.misses===v.attempts&&v.reviews<=v.correct&&(v.stage>=3?v.dueAt>v.lastAt:v.dueAt===0)&&(v.stage>=2?v.correct>=v.stage-1:true)&&(v.stage===4?v.reviews>=1:true))&&s.days&&typeof s.days==='object'&&!Array.isArray(s.days)&&Object.entries(s.days).every(([k,v])=>validDay(k)&&exact(v,['ms','actions'])&&isInt(v.ms)&&isInt(v.actions)&&v.ms<=v.actions*120000)&&Object.values(s.days).reduce((n,v)=>n+v.actions,0)===s.revision;
}
const unseen=()=>({stage:0,attempts:0,correct:0,misses:0,reviews:0,lastAt:0,dueAt:0});
export const itemProgress=(s,id)=>Object.hasOwn(s.items,id)?s.items[id]:unseen();
export function lessonProgress(s,lesson){const records=lesson.items.map(id=>itemProgress(s,id));return {total:records.length,recalled:records.filter((r,i)=>r.stage>=needed(lesson.items[i])).length,retained:records.filter(r=>r.stage===4).length,started:records.some(r=>r.stage>0),complete:records.every((r,i)=>r.stage>=needed(lesson.items[i]))};}
export function dueItems(s,now=Date.now()){return Object.keys(s.items).filter(id=>!RETIRED.has(id)&&s.items[id].stage>=3&&s.items[id].dueAt<=now).sort((a,b)=>s.items[a].dueAt-s.items[b].dueAt||a.localeCompare(b));}
export const GUIDED_PATH=Object.freeze(UNITS.flatMap(u=>u.lessons).map(lessonById));
const ordered=[...new Set([...GUIDED_PATH.map(l=>l.id),...LESSONS.map(l=>l.id)])];
export const PATH=Object.freeze(ordered.map(lessonById));
export function recommend(s){
 // Facts that slip after a lesson was learned return in the warm-up and flashcards; they never replace the next lesson.
 const incomplete=GUIDED_PATH.filter(l=>lessonAvailable(s,l.id)&&!lessonLearned(s,l.id));
 // Resume work already introduced; prioritise repairing a missed fact rather than
 // abandoning an independently chosen lesson for the first course in the list.
 const started=incomplete.map(l=>({l,rows:l.items.filter(id=>!RETIRED.has(id)).map(id=>itemProgress(s,id)).filter(p=>p.stage===1||p.stage===2)})).filter(v=>v.rows.length);
 started.sort((a,b)=>Number(b.rows.some(p=>p.misses>0))-Number(a.rows.some(p=>p.misses>0))||Math.max(...b.rows.map(p=>p.lastAt))-Math.max(...a.rows.map(p=>p.lastAt)));
 return started[0]?.l||incomplete[0]||null;
}
export function nextItem(s,lessonId,now=Date.now()){
 const lesson=lessonById(lessonId);if(!lesson)return null;
 const pending=lesson.items.filter(id=>itemProgress(s,id).stage<needed(id)).sort((a,b)=>itemProgress(s,a).stage-itemProgress(s,b).stage||itemProgress(s,a).lastAt-itemProgress(s,b).lastAt);
 return pending[0]||lesson.items.find(id=>itemProgress(s,id).dueAt<=now)||null;
}
const hash=s=>[...s].reduce((a,b)=>Math.imul(a^b.charCodeAt(0),16777619)>>>0,2166136261);
export function questionFor(itemId,progress,now=Date.now()){
 const item=ITEMS[itemId];if(!item)throw Error('Unknown learning fact.');
 const stage=progress.stage===0?'discover':progress.stage===1?'guided':progress.stage===2?'recall':'review';
 if(stage==='review'&&progress.dueAt>now)return null;
 // Independent recall alternates between both directions for fretted notes.
 const reverse=item.kind==='fret'&&!item.openOnly&&(stage==='recall'||stage==='review'&&progress.reviews%2===1);
 const answer=reverse?String(item.fret):item.answer,prompt=reverse?'Find '+showNote(item.answer)+' on the '+stringName(item.string)+' string.':item.prompt;
 let choices=reverse?Array.from({length:13},(_,i)=>String(i)):[...new Set([item.answer,...item.options])];
 if(!reverse&&(stage==='discover'||stage==='guided')){const rng=seeded(hash(itemId+'-distractors-'+progress.attempts));choices=[answer,...shuffle(choices.filter(v=>v!==answer),rng).slice(0,3)];}
 const options=reverse?choices:shuffle(choices,seeded(hash(itemId+'-'+stage+'-'+progress.attempts)));
 // The open string and fret 12 share a name, so every fret that carries the note is right.
 const accepts=reverse?options.filter(f=>noteAt(item.string,Number(f))===item.answer):[answer];
 return {stage,answer,accepts,prompt,options,reverse};
}
export const isRight=(question,answer)=>question.accepts.includes(answer);
export function applyCourse(s,action){
 if(!validCourse(s))throw Error('Learning progress is invalid or from a newer version.');
 if(action.expectedRevision!==s.revision)throw Error('Learning progress changed in another tab. Reload the lesson.');
 if(!Object.hasOwn(ITEMS,action.id)||!isInt(action.at)||action.at>8640000000000000-DAY*30)throw Error('Invalid learning action.');
 const old=itemProgress(s,action.id);if(action.at<old.lastAt)throw Error('Learning date is older than the last attempt.');
 const q=questionFor(action.id,old,action.at);if(!q)throw Error('This fact is not due yet.');
 const next={...old,lastAt:action.at};
 if(action.type==='introduce'&&q.stage==='discover'){next.stage=1;}
 else if(q.stage!=='discover'&&(action.type==='hint'||action.type==='answer'&&q.options.includes(action.answer))){
  next.attempts++;const correct=action.type==='answer'&&isRight(q,action.answer);
  if(correct){
   next.correct++;
   if(q.stage==='guided'){next.stage=2;next.dueAt=0;}
   else if(q.stage==='recall'){next.stage=3;next.dueAt=action.at+DAY;}
   else {next.reviews++;next.stage=4;next.dueAt=action.at+DAY*Math.min(30,3*2**Math.min(4,next.reviews-1));}
  }else{next.misses++;next.stage=1;next.dueAt=0;next.reviews=0;}
 }else throw Error('Invalid lesson transition.');
 const elapsed=action.elapsedMs??0;if(!isInt(elapsed))throw Error('Invalid study duration.');const day=courseDay(action.at),prior=s.days[day]||{ms:0,actions:0};
 const result={schemaVersion:1,revision:s.revision+1,items:{...s.items,[action.id]:next},days:{...s.days,[day]:{ms:prior.ms+Math.min(120000,elapsed),actions:prior.actions+1}}};
 if(!validCourse(result))throw Error('Learning progress could not be saved.');return result;
}
export function courseSummary(s,now=Date.now()){
 const rows=Object.entries(s.items).filter(([id])=>!RETIRED.has(id)).map(([,p])=>p);return {lessons:LESSONS.length,completed:LESSONS.filter(l=>lessonProgress(s,l).complete).length,learned:rows.filter(r=>r.stage>=3).length,retained:rows.filter(r=>r.stage===4).length,total:Object.keys(ITEMS).length-RETIRED.size,due:dueItems(s,now).length};
}
