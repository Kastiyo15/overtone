import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {SHAPES,FACTS,LESSON_ID,fretsText} from '../js/lessons/triad-lesson.js';
import {MAX_ROUNDS,startLesson as start,currentStep,isDone,stepComplete,tap,choose,reveal,next,willRepeat,seenFacts} from '../js/lessons/engine.js';
import {buildLesson,hasPlayer} from '../js/lessons/index.js';
import {UNITS} from '../js/curriculum/units.js';
import {planAction,createRecorder} from '../js/lessons/recorder.js';
import {DAY,blankCourse,applyCourse,itemProgress,questionFor,isRight,validCourse,COURSE_KEY} from '../js/curriculum/model.js';
import {ITEMS,lessonById} from '../js/curriculum/catalog.js';
import {reviewQueue,planRound} from '../js/curriculum/study-model.js';
const at=Date.parse('2027-01-01T12:00:00Z'),ids=Object.values(FACTS);
const C=buildLesson(LESSON_ID),startLesson=(review=false)=>start(C,review);
const commit=(course,events,options={})=>events.reduce((c,e)=>{const a=planAction(c,e,{at,...options});return a?applyCourse(c,{...a,elapsedMs:0}):c;},course);
function play(course,{review=false,when=at,miss=()=>false}={}){
 let s=startLesson(review),guard=0;const options={review,at:when};course=commit(course,seenFacts(s),options);
 while(!isDone(s)&&guard++<40){
  const step=currentStep(s);
  if(step.kind==='place')for(const role of step.targets){
   const p=role;
   if(miss(step,role.role,s)){const wrong=tap(s,p.string,p.fret===7?6:p.fret+1);assert.equal(wrong.result,'wrong');s=wrong.state;course=commit(course,wrong.events,options);}
   const r=tap(s,p.string,p.fret);assert.equal(r.result,'right');s=r.state;course=commit(course,r.events,options);
  }
  s=next(s);course=commit(course,seenFacts(s),options);
 }
 assert(isDone(s));assert(validCourse(course));return course;
}
test('lesson shapes come from the theory engine and match the taught frets',()=>{
 assert.equal(fretsText(SHAPES.C),'5, 5, 3');assert.equal(fretsText(SHAPES.D),'7, 7, 5');assert.equal(fretsText(SHAPES.Dm),'7, 6, 5');
 assert.deepEqual(Object.values(SHAPES.D).map(p=>p.note),['D','F♯','A']);assert.deepEqual(Object.values(SHAPES.C).map(p=>p.string),[3,2,1]);
 assert.deepEqual(ids.map(id=>ITEMS[id].answer),[SHAPES.C.third.note,SHAPES.C.fifth.note]);assert.deepEqual(lessonById(LESSON_ID).items,ids);
});
test('a clean run teaches, then recalls both facts and schedules them for the next day',()=>{
 const c=play(blankCourse());for(const id of ids){const p=itemProgress(c,id);assert.equal(p.stage,3);assert.equal(p.misses,0);assert.equal(p.dueAt,at+DAY);}
});
test('a missed recall is recorded once, repeated from empty, and never credited while it stays wrong',()=>{
 let c=play(blankCourse(),{miss:(step,role,s)=>step.recall&&role==='third'&&s.rounds===1});
 assert.equal(itemProgress(c,FACTS.third).misses,1);assert.equal(itemProgress(c,FACTS.third).stage,3);assert.equal(itemProgress(c,FACTS.fifth).misses,0);
 c=play(blankCourse(),{miss:(step,role)=>step.recall&&role==='fifth'});
 assert.equal(itemProgress(c,FACTS.fifth).misses,MAX_ROUNDS);assert.equal(itemProgress(c,FACTS.fifth).stage,2);assert.equal(itemProgress(c,FACTS.third).stage,3);
});
test('show me counts as help; right notes elsewhere do not count as misses',()=>{
 let s=startLesson(true);const other=tap(s,5,3);assert.equal(other.result,'elsewhere');assert.deepEqual(other.events,[]);assert.deepEqual(other.state,s);
 for(let i=0;i<3;i++)s=reveal(s).state;assert(stepComplete(s));assert(willRepeat(s));assert.equal(tap(s,1,3).result,'ignored');
 s=next(s);assert.equal(s.rounds,2);assert.deepEqual(s.placed,[]);assert.equal(next(s),s);assert.equal(tap(s,9,5).result,'ignored');
});
test('spaced reviews only count from an empty neck, and early replays leave the schedule alone',()=>{
 const learned=play(blankCourse());assert.deepEqual(play(learned,{when:at+1000}),learned);assert.deepEqual(play(learned,{when:at+DAY}),learned);
 const reviewed=play(learned,{review:true,when:at+DAY});for(const id of ids){assert.equal(itemProgress(reviewed,id).stage,4);assert.equal(itemProgress(reviewed,id).reviews,1);}
});
test('recorder saves in order and reports a failed save',async()=>{
 let saved;const db={transaction(stores,mode){let staged=saved,aborted=false;const tx={abort(){aborted=true;queueMicrotask(()=>tx.onabort?.());},objectStore:()=>({get(key){assert.equal(key,COURSE_KEY);const r={};queueMicrotask(()=>{r.result=structuredClone(saved);r.onsuccess();if(!aborted){if(mode==='readwrite')saved=staged;tx.oncomplete();}});return r;},put(v){staged=structuredClone(v);}})};return tx;}};
 const r=createRecorder();r.setDb(db);r.record(ids.map(id=>({id,type:'seen'})),{},900);r.record(ids.map(id=>({id,type:'guided'})),{},500);assert.equal(await r.record(ids.map(id=>({id,type:'recalled'})),{},400),true);
 assert(ids.every(id=>itemProgress(saved,id).stage===3));assert.equal(Object.values(saved.days)[0].ms,1800);
 r.reset();r.setDb({transaction(){throw Error('offline');}});assert.equal(await r.record([{id:ids[0],type:'seen'}],{},0),false);
});
test('open string and fret 12 are both right, and wrong-spelling twins are not offered',()=>{
 const recall={stage:2,attempts:1,correct:1,misses:0,reviews:0,lastAt:0,dueAt:0};
 for(const s of [6,5,4,3,2,1]){const id=lessonById('string-'+s+'-landmarks').items.at(-1),q=questionFor(id,recall,at);assert.deepEqual(q.accepts,['0','12']);assert(isRight(q,'0'));assert(!isRight(q,'1'));
  let c=blankCourse();c=applyCourse(c,{type:'introduce',id,at,expectedRevision:0});c=applyCourse(c,{type:'answer',id,at,expectedRevision:1,answer:ITEMS[id].answer});c=applyCourse(c,{type:'answer',id,at,expectedRevision:2,answer:'0'});assert.equal(itemProgress(c,id).stage,3);}
 for(const id of ['triad-g-minor:0','f-scale-2:0']){assert.equal(ITEMS[id].answer,'Bb');assert(!ITEMS[id].options.includes('A#'));assert.equal(ITEMS[id].options.length,12);assert.match(ITEMS[id].explain,/not A#/);}
});
test('lesson markup has every control the player uses, without inline styles',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),js=await readFile(new URL('../js/lessons/player.js',import.meta.url),'utf8');
 for(const [,id] of js.matchAll(/\$\('([^']+)'\)/g))assert(html.includes('id="'+id+'"'),id);assert(html.includes('id="lesson-close"')&&html.includes('id="lesson-exit"'));assert(!/style=/.test(html.slice(html.indexOf('id="lesson-player"'),html.indexOf('id="settings"'))));
});

// Answers every step of a lesson correctly, using only what the engine accepts.
function clear(lesson,course,review=false,when=at){
 let s=start(lesson,review),guard=0;const options={review,at:when};course=commit(course,seenFacts(s),options);
 while(!isDone(s)&&guard++<80){
  const step=currentStep(s);
  if(step.kind==='choose'){const r=choose(s,step.answer);assert.equal(r.result,'right',lesson.id+' '+step.title);s=r.state;course=commit(course,r.events,options);}
  for(const t of step.targets||[]){const r=tap(s,t.string,t.fret);assert.equal(r.result,'right',lesson.id+' '+step.title);s=r.state;course=commit(course,r.events,options);}
  s=next(s);course=commit(course,seenFacts(s),options);
 }
 assert(isDone(s),lesson.id);return course;
}
test('every unit lesson can be finished, learns all its facts and reviews them a day later',()=>{
 for(const id of UNITS.flatMap(u=>u.lessons)){
  assert(hasPlayer(id));const lesson=buildLesson(id);
  for(const step of lesson.steps){
   assert(step.title&&!/undefined/.test(JSON.stringify(step)),id);
   for(const m of [...(step.marks||[]),...(step.targets||[])]){assert(step.frets.includes(m.fret),id+' '+step.title);assert(m.label,id);}
   if(step.kind==='choose'){assert(step.choices.includes(step.answer),id+' '+step.title);assert.equal(new Set(step.choices).size,step.choices.length);}
   else if(step.kind==='place'){const taken=step.targets.map(t=>t.string+':'+t.fret);assert.equal(new Set(taken).size,taken.length);assert(!step.marks.some(m=>taken.includes(m.string+':'+m.fret)),id+' gives away '+step.title);}
  }
  let course=clear(lesson,blankCourse());assert(validCourse(course));
  for(const fact of lesson.facts){assert.equal(itemProgress(course,fact).stage,3,fact);assert.equal(itemProgress(course,fact).misses,0);}
  course=clear(lesson,course,true,at+DAY);for(const fact of lesson.facts)assert.equal(itemProgress(course,fact).stage,4,fact);
 }
});
test('neck-tap facts stay out of the older text-answer games and cards',()=>{
 let c=clear(buildLesson('octave-e'),blankCourse());
 assert.deepEqual(reviewQueue(c,at+DAY),[]);assert.deepEqual(planRound(c,{mode:'replay',group:'Fretboard',lessonId:'octave-e',now:at}),[]);
});
test('a wrong choice in recall is recorded and asked again',()=>{
 const lesson=buildLesson('open-low');let s=start(lesson,true);const step=currentStep(s),wrong=choose(s,step.choices.find(v=>v!==step.answer));
 assert.equal(wrong.events[0].type,'missed');s=choose(wrong.state,step.answer).state;assert(willRepeat(s));assert.equal(next(s).rounds,2);
});
