// Older questions asked between teaching and recall, so "from memory" is not a repeat of what was just shown.
import {ITEMS,lessonById} from '../curriculum/catalog.js';
import {itemProgress} from '../curriculum/model.js';
import {olderFacts} from '../curriculum/older.js';
import {lessonName} from '../session/plan.js';
import {buildLesson,hasPlayer} from './index.js';
export const LOOK_BACK=3,SPARE=4;
export const stepFacts=step=>step.fact?[step.fact]:(step.targets||[]).map(t=>t.fact).filter(Boolean);
// Reuses each lesson's own recall step. Steps with a fact that is not learned yet are left out.
export function lookBack(course,lesson,{now=Date.now(),count=LOOK_BACK+SPARE}={}){
 const used=new Set(lesson.facts),steps=[];
 for(const id of olderFacts(course,{exclude:lesson.facts,now})){
  if(steps.length>=count)break;
  const from=ITEMS[id].lesson;if(used.has(id)||!hasPlayer(from))continue;
  const built=buildLesson(from),step=built.steps.find(s=>s.recall&&stepFacts(s).includes(id));
  if(!step||stepFacts(step).some(f=>itemProgress(course,f).stage<3))continue;
  stepFacts(step).forEach(f=>used.add(f));
  steps.push({...step,back:lessonName(lessonById(from)).title,keys:built.keys,legend:built.legend});
 }
 return {back:steps.slice(0,LOOK_BACK),spare:steps.slice(LOOK_BACK)};
}
