import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,RETIRED,lessonById} from '../js/curriculum/catalog.js';
import {blankCourse,dueItems,DAY} from '../js/curriculum/model.js';
import {lessonLearned} from '../js/curriculum/availability.js';
import {buildLesson} from '../js/lessons/index.js';
import {startLesson,isDone,next,currentStep,seenFacts} from '../js/lessons/engine.js';
import {planAction} from '../js/lessons/recorder.js';
import {applyCourse} from '../js/curriculum/model.js';
const at=Date.parse('2027-01-02T12:00:00Z');
test('open string names, strum directions and progression order are shown but never asked',()=>{
 assert.equal(RETIRED.size,17);
 for(const lesson of ['open-low','open-high','up-strums','first-progression-a','common-strum','first-progression-g']){
  let c=blankCourse(),s=startLesson(buildLesson(lesson)),guard=0;
  while(!isDone(s)&&guard++<20){
   const step=currentStep(s);assert(!(step.fact&&RETIRED.has(step.fact)),lesson);
   for(const e of seenFacts(s)){const a=planAction(c,e,{at});if(a)c=applyCourse(c,a);}
   if(step.kind!=='show')break;s=next(s);
  }
  assert(lessonById(lesson).items.filter(id=>RETIRED.has(id)).every(id=>c.items[id]),lesson);
  if(lesson!=='first-progression-g')assert(lessonLearned(c,lesson),lesson);
  assert.deepEqual(dueItems(c,at+30*DAY),[]);
 }
 assert(!RETIRED.has('first-progression-g:3'));assert(ITEMS['first-progression-g:3']);
});
