import {lessonAvailable} from './availability.js';
import {RETIRED,needed,ITEMS,LESSONS,lessonById} from './catalog.js';
import {itemProgress,dueItems,questionFor} from './model.js';
export const GAMES=Object.freeze([
 {id:'fret-hunt',group:'Fretboard',name:'Fret Hunt',description:'Learn anchor notes, then find them directly on the string.'},
 {id:'triad-builder',group:'Triads',name:'Triad Builder',description:'Build the third and fifth around a root, one chord tone at a time.'},
 {id:'scale-ladder',group:'Scales',name:'Scale Ladder',description:'Fill the missing degrees and see how the notes connect.'},
 {id:'key-match',group:'Keys',name:'Key Match',description:'Match Roman numerals to their diatonic chords.'},
 {id:'interval-steps',group:'Intervals',name:'Interval Steps',description:'Learn and recall the distance between notes.'}
]);
export function reviewQueue(state,now=Date.now(),group='all'){
 const matches=id=>!RETIRED.has(id)&&!['spot','pick'].includes(ITEMS[id].kind)&&(group==='all'||lessonById(ITEMS[id].lesson).group===group);
 const repair=Object.keys(state.items).filter(id=>matches(id)&&[1,2].includes(state.items[id].stage))
  .sort((a,b)=>Number(state.items[b].misses>0)-Number(state.items[a].misses>0)||state.items[a].lastAt-state.items[b].lastAt||a.localeCompare(b));
 return [...dueItems(state,now).filter(matches),...repair];
}
export function planRound(state,{mode,group='all',lessonId='',limit=5,now=Date.now()}={}){
 if(!Number.isInteger(limit)||limit<1||limit>10)throw Error('Invalid batch size.');
 const available=LESSONS.filter(l=>lessonAvailable(state,l.id)&&!['spot','pick'].includes(ITEMS[l.items[0]].kind)&&(group==='all'||l.group===group)&&(!lessonId||l.id===lessonId));
 const allowed=new Set(available.flatMap(l=>l.items).filter(id=>!RETIRED.has(id))),review=reviewQueue(state,now,group).filter(id=>allowed.has(id));
 if(mode==='review')return review.slice(0,limit);
 if(mode==='game'&&review.length)return review.slice(0,limit);
 if(mode==='new'||mode==='game'){
  const first=available.find(l=>l.items.some(id=>allowed.has(id)&&itemProgress(state,id).stage<3));
  if(first)return first.items.filter(id=>allowed.has(id)&&itemProgress(state,id).stage<3).slice(0,limit);
  if(mode==='new')return [];
 }
 if(mode==='game'||mode==='replay'){
  return [...allowed].filter(id=>itemProgress(state,id).stage>=3&&itemProgress(state,id).dueAt>now).slice(0,limit);
 }
 return [];
}
export function studyQuestion(state,id,now=Date.now()){
 const p=itemProgress(state,id),q=questionFor(id,p,now);
 if(q)return {...q,practice:false};
 // Optional early replay cannot advance a spaced-review schedule.
 const replay=questionFor(id,{...p,stage:2},now);
 return {...replay,stage:'practice',practice:true};
}
export function queueAfter(queue,id,state,question){
 const rest=queue.filter(key=>key!==id);
 if(!question.practice&&itemProgress(state,id).stage<3)rest.push(id);
 return rest;
}
