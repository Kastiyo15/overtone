import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ITEMS,lessonById} from '../js/curriculum/catalog.js';
import {UNITS} from '../js/curriculum/units.js';
import {DAY,blankCourse,applyCourse,itemProgress,questionFor,validCourse} from '../js/curriculum/model.js';
import {olderFacts,spread} from '../js/curriculum/older.js';
import {buildLesson} from '../js/lessons/index.js';
import {lookBack,stepFacts,LOOK_BACK} from '../js/lessons/look-back.js';
import {startLesson,currentStep,isDone,tap,choose,reveal,next,willRepeat,RETRY_GAP,MAX_ROUNDS} from '../js/lessons/engine.js';
import {planAction} from '../js/lessons/recorder.js';
import {planSession,mixItems,MIX_LIMIT,MIX_NEW} from '../js/session/plan.js';
const at=Date.parse('2027-01-01T12:00:00Z'),PATH=UNITS.flatMap(u=>u.lessons);
const learn=(course,ids,when=at)=>ids.flatMap(id=>lessonById(id).items).reduce((c,id)=>{for(let i=0;i<3;i++){const q=questionFor(id,itemProgress(c,id),when);c=applyCourse(c,{type:q.stage==='discover'?'introduce':'answer',id,at:when,answer:q.answer,expectedRevision:c.revision});}return c;},course);
const before=id=>PATH.slice(0,PATH.indexOf(id));
const solve=s=>{const step=currentStep(s);if(step.kind==='choose')s=choose(s,step.answer).state;for(const t of step.targets||[])s=tap(s,t.string,t.fret).state;return s;};

test('every lesson after the first two asks three older questions between teaching and recall',()=>{
 for(const id of PATH.slice(PATH.indexOf('chord-box')).filter(id=>buildLesson(id).steps.some(s=>s.recall))){
  const course=learn(blankCourse(),before(id)),lesson=buildLesson(id),older=lookBack(course,lesson,{now:at+1000}),s=startLesson(lesson,false,older);
  assert.equal(older.back.length,LOOK_BACK,id);
  const first=s.steps.findIndex(x=>x.back),recall=s.steps.findIndex(x=>x.recall&&!x.back);
  assert.equal(recall-first,LOOK_BACK,id);assert(s.steps.slice(0,first).every(x=>!x.recall),id);
  assert.equal(s.steps.length,lesson.steps.length+LOOK_BACK);
  const facts=[...older.back,...older.spare].flatMap(stepFacts);assert.equal(new Set(facts).size,facts.length);
  assert(facts.every(f=>!lesson.facts.includes(f)&&itemProgress(course,f).stage>=3),id);
  let run=s,guard=0;while(!isDone(run)&&guard++<90)run=next(solve(run));assert(isDone(run),id);
 }
 const ids=before('triad-g-major'),older=lookBack(learn(blankCourse(),ids),buildLesson('triad-g-major'),{now:at+1000});
 assert.equal(new Set(older.back.map(x=>ITEMS[stepFacts(x)[0]].lesson)).size,LOOK_BACK);
});
test('the first lesson has nothing older, and never recalls the note practised last first',()=>{
 const lesson=buildLesson(PATH[0]),older=lookBack(blankCourse(),lesson);assert.deepEqual(older,{back:[],spare:[]});
 for(const id of PATH){const s=startLesson(buildLesson(id)),i=s.steps.findIndex(x=>x.recall),last=s.steps.slice(0,i).findLast(x=>x.practice);if(s.steps[i+1]?.recall)assert(!stepFacts(s.steps[i]).some(f=>stepFacts(last).includes(f)),id);}
});
test('look-back labels name the lesson without giving the answer away',()=>{
 for(const id of PATH)for(const step of buildLesson(id).steps.filter(s=>s.recall&&s.kind==='choose')){
  const words=t=>t.replace(/[?.,]/g,'').split(' '),label=lessonById(id).title.split(' · ')[0];
  assert(!words(label).includes(step.answer)||words(step.title).includes(step.answer),label+': '+step.title+' '+step.answer);
 }
});
test('a missed question returns after other questions, never straight after its answer',()=>{
 for(const id of PATH.slice(PATH.indexOf('chord-box')).filter(id=>buildLesson(id).steps.some(s=>s.recall))){
  const lesson=buildLesson(id),older=lookBack(learn(blankCourse(),before(id)),lesson,{now:at+1000});
  for(const review of [false,true]){
   let s=startLesson(lesson,review,older);while(currentStep(s).back||!currentStep(s).recall)s=next(solve(s));
   const missed=currentStep(s);while(!willRepeat(s))s=reveal(s).state;s=next(s);let gap=0;
   while(!currentStep(s).round){assert.notEqual(currentStep(s).kind,'show',id);s=next(solve(s));gap++;}
   assert.equal(currentStep(s).title,missed.title);assert.equal(s.rounds,2);assert(gap>=RETRY_GAP,id+' '+gap);
  }
 }
 let s=startLesson(buildLesson('triad-c-major'),true),asked=0;
 while(!isDone(s)){if(currentStep(s).recall){asked++;while(currentStep(s).targets.length>s.placed.length)s=reveal(s).state;}else s=solve(s);s=next(s);}
 assert.equal(asked,MAX_ROUNDS);
});
test('a missed look-back is not repeated, and only a due one changes saved progress',()=>{
 const c=learn(blankCourse(),['tune-up']),lesson=buildLesson('chord-box');
 let s=startLesson(lesson,false,lookBack(c,lesson,{now:at+1000}));while(!currentStep(s).back)s=next(solve(s));
 const event=reveal(s).events.find(e=>e.type==='missed');assert(!willRepeat(reveal(s).state));
 assert.equal(planAction(c,event,{review:true,at:at+1000}),null);assert.equal(planAction(c,event,{review:true,at:at+DAY}).type,'hint');
 const ok=planAction(c,{id:event.id,type:'recalled'},{review:true,at:at+DAY}),after=applyCourse(c,ok);assert.equal(itemProgress(after,event.id).stage,4);assert(validCourse(after));
});
test('older facts: due first, then ones not seen today, and lessons alternate',()=>{
 let c=learn(blankCourse(),['tune-up'],at-3*DAY);c=learn(c,['chord-box','open-em'],at);
 const ids=olderFacts(c,{now:at+1000,exclude:['chord-box:0']});assert(!ids.includes('chord-box:0'));assert.equal(ITEMS[ids[0]].lesson,'tune-up');
 assert.equal(new Set(ids.slice(0,3).map(id=>ITEMS[id].lesson)).size,3);
 assert.deepEqual(spread(['open-em:0','open-em:1','open-am:0']),['open-em:0','open-am:0','open-em:1']);
 const warm=planSession(learn(blankCourse(),['tune-up','chord-box']),at+DAY).warm;assert(warm.slice(1).every((id,i)=>ITEMS[id].lesson!==ITEMS[warm[i]].lesson));
});
test('quick mix asks older facts first and ends on today’s lesson',()=>{
 const c=learn(blankCourse(),PATH.slice(0,8)),fresh=lessonById(PATH[7]).items,plain=mixItems(c,at+1000,{fresh}),mix=mixItems(c,at+1000,{fresh,skip:[plain[0]]});
 assert.equal(mix.length,MIX_LIMIT);assert(!mix.includes(plain[0]));
 assert.deepEqual(mix.map(id=>fresh.includes(id)),[false,false,false,true,true]);assert.equal(MIX_NEW,2);
 assert.equal(new Set(mix.slice(0,3).map(id=>ITEMS[id].lesson)).size,3);
 const small=learn(blankCourse(),['tune-up']),only=lessonById('tune-up').items;assert.equal(mixItems(small,at+1000,{fresh:only,skip:only}).length,4);
});
test('the look-back label has a place in the lesson markup',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert(html.includes('id="lesson-part"'));
});
