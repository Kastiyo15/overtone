// Chooses the day's session from saved progress. Pure.
import {ITEMS} from '../curriculum/catalog.js';
import {itemProgress,dueItems,recommend} from '../curriculum/model.js';
import {seeded,shuffle} from '../practice/questions.js';
import {LESSON_ID} from '../lessons/triad-lesson.js';
import {hasPlayer} from '../lessons/index.js';
export const WARM_LIMIT=8,MIX_LIMIT=5,MIX_MIN=3;
export function lessonName(lesson){
 if(lesson.id===LESSON_ID)return {title:'C major on three strings',part:''};
 const [title,part='']=lesson.title.split(' · ');return {title,part};
}
export const fullName=lesson=>{const n=lessonName(lesson);return n.title+(n.part?', '+n.part:'');};
export function planSession(course,now=Date.now()){
 const lesson=recommend(course),due=dueItems(course,now);
 const repair=Object.keys(course.items).filter(id=>[1,2].includes(course.items[id].stage)&&ITEMS[id].lesson!==lesson?.id).sort((a,b)=>course.items[a].lastAt-course.items[b].lastAt||a.localeCompare(b));
 const warm=[...due,...repair].slice(0,WARM_LIMIT),fresh=lesson?lesson.items.filter(id=>itemProgress(course,id).stage<3).length:0;
 const known=Object.values(course.items).filter(p=>p.stage>=3).length,mix=known+fresh>=MIX_MIN;
 return {warm,due:due.length,lesson,fresh,mix,minutes:warm.length||fresh||mix?Math.max(2,Math.round(warm.length*.2+(fresh&&hasPlayer(lesson.id)?3:fresh*.6)+(mix?.8:0))):0};
}
// Already learned facts, newest and most-missed first, asked in a mixed order. Never changes the schedule.
export function mixItems(course,now=Date.now()){
 const ids=Object.keys(course.items).filter(id=>{const p=course.items[id];return p.stage>=3&&p.dueAt>now;}).sort((a,b)=>course.items[b].misses-course.items[a].misses||course.items[b].lastAt-course.items[a].lastAt||a.localeCompare(b));
 return ids.length<MIX_MIN?[]:shuffle(ids.slice(0,MIX_LIMIT*2),seeded(course.revision)).slice(0,MIX_LIMIT);
}
export const stepsLeft=(course,id)=>Math.max(1,3-itemProgress(course,id).stage);
export function returning(course,now=Date.now()){const d=new Date(now),end=new Date(d.getFullYear(),d.getMonth(),d.getDate()+2).getTime();return Object.values(course.items).filter(p=>p.stage>=3&&p.dueAt<end).length;}
