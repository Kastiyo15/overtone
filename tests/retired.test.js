import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,RETIRED,lessonById} from '../js/curriculum/catalog.js';
import {blankCourse,dueItems,DAY} from '../js/curriculum/model.js';
import {lessonLearned} from '../js/curriculum/availability.js';
import {buildLesson} from '../js/lessons/index.js';
import {startLesson,isDone,next,currentStep,seenFacts} from '../js/lessons/engine.js';
import {planAction} from '../js/lessons/recorder.js';
import {applyCourse} from '../js/curriculum/model.js';
import {seedRewards,rewardGame,rewardRound,rewardDay,validRewards,recalledToday,XP,GAME_DAY_CAP} from '../js/rewards/model.js';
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
test('a finished round pays every time, past the daily game cap, without counting as recall',()=>{
 let r=seedRewards(null,at);r=rewardGame(r,{item:'name:1:1',amount:GAME_DAY_CAP,at}).rewards;
 assert.equal(rewardGame(r,{item:'name:1:3',amount:XP.name,at}).gain,0);
 for(let i=1;i<3;i++){const x=rewardRound(r,{round:'name',at:at+i});assert.equal(x.gain,XP.round);r=x.rewards;}
 assert(validRewards(r));assert.equal(recalledToday(rewardDay(r,'2027-01-02')).length,1);
});
