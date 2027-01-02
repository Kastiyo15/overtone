// Picks older, already learned facts to mix between new ones. Pure; never changes saved progress.
import {ITEMS,RETIRED} from './catalog.js';
import {itemProgress,courseDay} from './model.js';
import {seeded,shuffle} from '../practice/questions.js';
// Takes one fact from each lesson in turn, so neighbours rarely share a lesson.
export function spread(ids){
 const seen=new Map();
 return ids.map((id,i)=>{const lesson=ITEMS[id].lesson,turn=seen.get(lesson)||0;seen.set(lesson,turn+1);return {id,i,turn};}).sort((a,b)=>a.turn-b.turn||a.i-b.i).map(v=>v.id);
}
// Due facts first, then ones not answered today. The choice changes as progress is saved.
export function olderFacts(course,{exclude=[],now=Date.now()}={}){
 const out=new Set(exclude),today=courseDay(now),rank=id=>{const p=itemProgress(course,id);return p.dueAt<=now?0:courseDay(p.lastAt)!==today?1:2;};
 const ids=Object.keys(course.items).filter(id=>course.items[id].stage>=3&&!out.has(id)&&!RETIRED.has(id)).sort();
 return spread(shuffle(ids,seeded(course.revision)).sort((a,b)=>rank(a)-rank(b)));
}
