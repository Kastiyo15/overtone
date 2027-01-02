import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ITEMS,LESSONS,lessonById} from '../js/curriculum/catalog.js';
import {DAY,PATH,blankCourse,applyCourse,itemProgress,recommend,questionFor,validCourse} from '../js/curriculum/model.js';
import {queueAfter} from '../js/curriculum/study-model.js';
import {cardFor,gradeChoice,gradeTap,statement} from '../js/session/card.js';
import {planSession,mixItems,WARM_LIMIT,MIX_LIMIT} from '../js/session/plan.js';
import {routeFromHash} from '../js/router.js';
const at=Date.parse('2027-01-01T12:00:00Z');
const act=(s,id,type,answer,when=at)=>applyCourse(s,{type,id,answer,at:when,expectedRevision:s.revision,elapsedMs:0});
function learn(s,ids,when=at){for(const id of ids)for(let i=0;i<3;i++){const q=questionFor(id,itemProgress(s,id),when);s=act(s,id,q.stage==='discover'?'introduce':'answer',q.answer,when);}return s;}
const perfect=(s,card,when=at)=>{
 if(card.teach)return act(s,card.id,'introduce',undefined,when);
 const g=card.kind==='neck'?gradeTap(card,card.target.string,card.target.fret):gradeChoice(card,card.q.answer);assert.equal(g.result,'right',card.id);return card.q.practice?s:act(s,card.id,'answer',g.answer,when);
};
test('every fact has clear wording and a solvable card at each stage without giving away the answer',()=>{
 for(const id of Object.keys(ITEMS)){
  let s=blankCourse();assert(!/undefined|#|\?/.test(statement(ITEMS[id])),statement(ITEMS[id]));
  for(const stage of ['discover','guided','recall','practice']){
   const c=cardFor(s,id,at);assert.equal(c.q.stage,stage);assert(c.reason.length>10&&!c.reason.includes('undefined'));
   if(c.neck){assert(c.neck.frets.length<=13&&c.neck.frets.length>=1);assert(c.neck.full.every(m=>c.neck.frets.includes(m.fret)),id);if(!c.teach)assert(!c.neck.marks.some(m=>m.string===c.target.string&&m.fret===c.target.fret&&m.role!=='ask'),id);}
   if(c.kind==='choice'){assert(c.choices.includes(c.q.answer));assert.equal(new Set(c.choices).size,c.choices.length);}
   s=perfect(s,c);
  }
  assert.equal(itemProgress(s,id).stage,3);assert(validCourse(s));
 }
 assert.equal(statement(ITEMS['distances:4']),'An octave is 12 frets');assert.equal(statement(ITEMS['distances:0']),'A whole tone is 2 frets');
});
test('neck taps: wrong string is a pointer, wrong fret is a miss, shown notes are ignored',()=>{
 let s=blankCourse();const id='string-6-landmarks:0';s=act(s,id,'introduce');s=act(s,id,'answer','G');const c=cardFor(s,id,at);assert.equal(c.kind,'neck');
 assert.equal(gradeTap(c,1,3).result,'elsewhere');assert.equal(gradeTap(c,6,2).result,'wrong');assert.equal(gradeTap(c,6,3).result,'right');
 s=act(blankCourse(),'triad-g-major:0','introduce');const g=cardFor(s,'triad-g-major:0',at),root=g.neck.marks[0];assert.equal(g.kind,'neck');assert.equal(gradeTap(g,root.string,root.fret).result,'ignored');
});
test('session plan: tuning follows open strings, due facts warm up, other lessons are repaired',()=>{
 assert.equal(PATH.length,LESSONS.length);assert.equal(new Set(PATH).size,LESSONS.length);
 let s=blankCourse(),p=planSession(s,at);assert.deepEqual(p.warm,[]);assert.equal(p.lesson.id,'open-low');assert(!p.mix);
 s=learn(s,[...lessonById('open-low').items,...lessonById('open-high').items]);assert.equal(recommend(s).id,'tune-up');
 p=planSession(s,at+DAY);assert.equal(p.warm.length,0);assert.equal(p.due,0);
 s=learn(s,lessonById('tune-up').items);p=planSession(s,at+DAY);assert.equal(p.warm.length,4);assert.equal(p.due,4);
 s=learn(s,[...lessonById('string-6-landmarks').items,...lessonById('string-5-landmarks').items]);assert.equal(planSession(s,at+DAY).warm.length,WARM_LIMIT);
});
test('warm-up mistakes are relearned inside the session; quick mix leaves the schedule alone',()=>{
 const ids=lessonById('tune-up').items;let s=learn(blankCourse(),ids),queue=[...planSession(s,at+DAY).warm],seen=0;
 const first=cardFor(s,queue[0],at+DAY);assert.equal(first.q.stage,'review');s=act(s,first.id,'answer',first.choices.find(c=>c!==first.q.answer),at+DAY);queue=queueAfter(queue,first.id,s,first.q);assert.equal(queue.at(-1),first.id);
 while(queue.length&&seen++<20){const c=cardFor(s,queue[0],at+DAY);s=perfect(s,c,at+DAY);queue=queueAfter(queue,c.id,s,c.q);}
 assert.equal(queue.length,0);assert(ids.every(id=>itemProgress(s,id).stage>=3));
 const mix=mixItems(s,at+DAY);assert.equal(mix.length,4);assert(mix.length<=MIX_LIMIT);const before=structuredClone(s);for(const id of mix)s=perfect(s,cardFor(s,id,at+DAY),at+DAY);assert.deepEqual(s,before);assert.deepEqual(mixItems(blankCourse(),at),[]);
});
test('old links still open, and session markup matches its controller',async()=>{
 for(const r of ['home','learn','train','explore','progress'])assert.equal(routeFromHash('#'+r),r);
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),js=await readFile(new URL('../js/session/player.js',import.meta.url),'utf8');
 for(const [,id] of js.matchAll(/\$\('([^']+)'\)/g))assert(html.includes('id="'+id+'"'),id);
});
