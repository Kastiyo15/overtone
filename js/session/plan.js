// Chooses the day's session from saved progress. Pure.
import {ITEMS,RETIRED} from '../curriculum/catalog.js';
import {itemProgress,dueItems,recommend} from '../curriculum/model.js';
import {seeded,shuffle} from '../practice/questions.js';
import {spread} from '../curriculum/older.js';
import {LESSON_ID} from '../lessons/triad-lesson.js';
import {hasPlayer} from '../lessons/index.js';
export const WARM_LIMIT=8,MIX_LIMIT=5,MIX_MIN=3,MIX_NEW=2;
export function lessonName(lesson){
 if(lesson.id===LESSON_ID)return {title:'C major on three strings',part:''};
 const [title,part='']=lesson.title.split(' · ');return {title,part};
}
export const fullName=lesson=>{const n=lessonName(lesson);return n.title+(n.part?', '+n.part:'');};
export function planSession(course,now=Date.now()){
 const lesson=recommend(course),due=dueItems(course,now);
 const repair=Object.keys(course.items).filter(id=>!RETIRED.has(id)&&[1,2].includes(course.items[id].stage)&&ITEMS[id].lesson!==lesson?.id).sort((a,b)=>course.items[a].lastAt-course.items[b].lastAt||a.localeCompare(b));
 const warm=spread([...due,...repair].slice(0,WARM_LIMIT)),fresh=lesson?lesson.items.filter(id=>!RETIRED.has(id)&&itemProgress(course,id).stage<3).length:0;
 const known=Object.entries(course.items).filter(([id,p])=>!RETIRED.has(id)&&p.stage>=3).length,mix=known+fresh>=MIX_MIN;
 return {warm,due:due.length,lesson,fresh,mix,minutes:warm.length||fresh||mix?Math.max(2,Math.round(warm.length*.2+(fresh&&hasPlayer(lesson.id)?3.5:fresh*.6)+(mix?.8:0))):0};
}
// Older facts from different lessons, missed ones first, then up to MIX_NEW from today's lesson at the end,
// so the new ones have had time to fade. Facts already asked today wait behind the rest. Never changes the schedule.
export function mixItems(course,now=Date.now(),{fresh=[],skip=[]}={}){
 const ids=Object.keys(course.items).filter(id=>{const p=course.items[id];return !RETIRED.has(id)&&p.stage>=3&&p.dueAt>now;}).sort();
 if(ids.length<MIX_MIN)return [];
 const mixed=shuffle(ids,seeded(course.revision)),isNew=new Set(fresh),asked=new Set(skip),recent=mixed.filter(id=>isNew.has(id));
 const rank=id=>(asked.has(id)?2:0)+(course.items[id].misses?0:1),rows=mixed.filter(id=>!isNew.has(id)).sort((a,b)=>rank(a)-rank(b));
 const waiting=rows.filter(id=>asked.has(id)),older=[...spread(rows.filter(id=>!asked.has(id))),...spread(waiting)];
 const last=recent.slice(0,Math.max(MIX_NEW,MIX_LIMIT-older.length));
 return [...older.slice(0,MIX_LIMIT-last.length),...last];
}
export const stepsLeft=(course,id)=>Math.max(1,3-itemProgress(course,id).stage);
export function returning(course,now=Date.now()){const d=new Date(now),end=new Date(d.getFullYear(),d.getMonth(),d.getDate()+2).getTime();return Object.entries(course.items).filter(([id,p])=>!RETIRED.has(id)&&p.stage>=3&&p.dueAt<end).length;}
