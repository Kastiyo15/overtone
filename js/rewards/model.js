import {RETIRED} from '../curriculum/catalog.js';
// XP and streak evidence for lessons and games. Pure: no DOM, storage or clock.
// Quizzes and quiz cards are still counted from their own history (js/engagement/model.js).
import {courseDay} from '../curriculum/model.js';
export const REWARDS_KEY='rewards:v1';
export const XP=Object.freeze({guided:2,recall:10,recallShown:4,comeback:5,review:15,reviewStep:5,hunt:10,huntClean:5,shape:3,best:5,name:2,card:2,guitar:3,round:5,day:20});
export const GAME_DAY_CAP=60,HUNT_MAX_MISSES=5,PAST_DAY_ACTIONS=10;
const isInt=v=>Number.isSafeInteger(v)&&v>=0;
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(o,keys)=>object(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const strings=v=>Array.isArray(v)&&v.every(s=>typeof s==='string'&&s.length<=120)&&new Set(v).size===v.length;
const isDay=k=>/^\d{4}-\d{2}-\d{2}$/.test(k);
export function validRewards(r){
 return exact(r,['schemaVersion','since','start','days','bests'])&&r.schemaVersion===1&&isDay(r.since)&&isInt(r.start)&&
  object(r.days)&&Object.entries(r.days).every(([k,d])=>isDay(k)&&exact(d,['xp','games','done','shown'])&&isInt(d.xp)&&isInt(d.games)&&d.games<=d.xp&&strings(d.done)&&strings(d.shown))&&
  object(r.bests)&&Object.values(r.bests).every(v=>Number.isFinite(v)&&v>=0);
}
// The first ledger credits facts already learned, once, so earlier lessons are not lost.
export function seedRewards(course,at){
 const start=Object.values(course?.items||{}).reduce((sum,p)=>sum+(p.stage>=3?XP.recall+p.reviews*XP.review:0),0);
 return {schemaVersion:1,since:courseDay(at),start,days:{},bests:{}};
}
export const rewardDay=(r,key)=>r.days[key]||{xp:0,games:0,done:[],shown:[]};
const withDay=(r,key,day)=>({...r,days:{...r.days,[key]:day}});
const add=(list,v)=>list.includes(v)?list:[...list,v];
// `before` and `after` are the fact's saved progress either side of one lesson action.
export function rewardLesson(r,{type,id,at},before,after){
 const key=courseDay(at),day=rewardDay(r,key);
 const missed=type==='hint'||after.misses>before.misses;
 if(missed)return {rewards:withDay(r,key,{...day,shown:add(day.shown,id)}),gain:0};
 if(type!=='answer')return {rewards:r,gain:0};
 // Stage 1 to 2 is guided; anything reaching stage 3 or 4 was recalled unaided.
 const guided=after.stage===2,mark=(guided?'g:':'r:')+id;
 if(day.done.includes(mark))return {rewards:r,gain:0};
 let gain=XP.guided;
 if(!guided){
  if(before.stage>=3)gain=XP.review+XP.reviewStep*Math.min(3,before.reviews);
  else gain=day.shown.includes(id)?XP.recallShown:XP.recall;
  if(before.misses>0&&!day.shown.includes(id))gain+=XP.comeback;
 }
 return {rewards:withDay(r,key,{...day,xp:day.xp+gain,done:[...day.done,mark]}),gain};
}
// A game result pays once a day per note or chord change, up to a daily cap.
export function rewardGame(r,{item,amount,at}){
 const key=courseDay(at),day=rewardDay(r,key),mark='p:'+item;
 if(day.done.includes(mark))return {rewards:r,gain:0};
 const gain=Math.max(0,Math.min(amount,GAME_DAY_CAP-day.games));
 return {rewards:withDay(r,key,{...day,xp:day.xp+gain,games:day.games+gain,done:[...day.done,mark]}),gain};
}
// Finishing a round always pays, every time and outside the daily game cap.
export function rewardRound(r,{round,at}){
 const key=courseDay(at),day=rewardDay(r,key),mark='p:round:'+round+':'+at;
 if(day.done.includes(mark))return {rewards:r,gain:0};
 return {rewards:withDay(r,key,{...day,xp:day.xp+XP.round,done:[...day.done,mark]}),gain:XP.round};
}
export const huntReward=(note,misses)=>misses>HUNT_MAX_MISSES?null:{item:'hunt:'+note,amount:XP.hunt+(misses?0:XP.huntClean)};
// Today's steps (learn, cards, game). The last one pays a bonus, once a day, outside the game cap.
export const STEPS=Object.freeze(['learn','cards','game']);
const stepMark=id=>'p:step:'+id;
export const stepsDone=(r,at)=>{const day=r?rewardDay(r,courseDay(at)):null;return STEPS.filter(id=>day?.done.includes(stepMark(id)));};
export function rewardStep(r,{step,needed=STEPS,at}){
 if(!STEPS.includes(step))throw Error('Unknown step.');
 const key=courseDay(at),day=rewardDay(r,key),done=add(day.done,stepMark(step)),all=needed.every(id=>done.includes(stepMark(id))),paid=done.includes(stepMark('bonus')),gain=all&&!paid?XP.day:0;
 return {rewards:withDay(r,key,{...day,xp:day.xp+gain,done:all?add(done,stepMark('bonus')):done}),gain,dayDone:all};
}
// Guided taps are practice with the answer in view, so they never count towards a streak.
export const recalledToday=day=>day.done.filter(m=>!m.startsWith('g:')&&!m.startsWith('p:best:')&&!m.startsWith('p:step:')&&!m.startsWith('p:round:'));
export const higherIsBetter=id=>!id.startsWith('hunt:');
export function mergeBests(a,b){
 const out={...a};
 for(const [id,v] of Object.entries(b))if(!Object.hasOwn(out,id)||(higherIsBetter(id)?v>out[id]:v<out[id]))out[id]=v;
 return out;
}
// One square per string and fret, holding the best stage of any note fact there.
export function neckMastery(course,items){
 const grid=Array.from({length:6},()=>Array(13).fill(0));
 for(const [id,item] of Object.entries(items))if(item.kind==='fret'&&item.fret<=12){
  const stage=course?.items[id]?.stage||0,level=stage>=4?3:stage===3||RETIRED.has(id)&&stage>0?2:stage>0?1:0;
  grid[item.string-1][item.fret]=Math.max(grid[item.string-1][item.fret],level);
 }
 return grid;
}
