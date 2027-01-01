import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {LESSONS,ITEMS,GROUPS,lessonById,noteAt} from '../js/curriculum/catalog.js';
import {COURSE_KEY,DAY,blankCourse,validCourse,applyCourse,itemProgress,lessonProgress,recommend,dueItems,nextItem,questionFor,courseSummary,courseDay} from '../js/curriculum/model.js';
import {readCourse,saveCourse} from '../js/curriculum/store.js';
import {makeBundle,parseBundle,validateBundle,summary} from '../js/release/backup.js';
import {summarizeActivity} from '../js/engagement/model.js';
import {createFretboard,positionAt,pitchClassName} from '../js/theory/index.js';
const at=Date.parse('2027-01-01T12:00:00Z');
function step(s,id,when=at,answer=null,elapsedMs=1000){
 const q=questionFor(id,itemProgress(s,id),when);
 assert(q);return applyCourse(s,{id,at:when,expectedRevision:s.revision,type:q.stage==='discover'?'introduce':'answer',answer:answer??q.answer,elapsedMs});
}
test('curriculum stable IDs, correct theoretical facts and meaningful non-answer open-string prompts',()=>{
 assert.equal(LESSONS.length,31);assert.equal(Object.keys(ITEMS).length,101);assert.equal(new Set(LESSONS.flatMap(l=>l.items)).size,101);assert.deepEqual(GROUPS,['Fretboard','Intervals','Triads','Scales','Keys']);
 const board=createFretboard({fretCount:12});
 for(const item of Object.values(ITEMS)){
  assert(lessonById(item.lesson).items.includes(item.id));assert(item.options.includes(item.answer));
  if(item.kind==='fret'){assert.equal(item.answer,pitchClassName(positionAt(board,item.string,item.fret).pitchClass));if(item.openOnly)assert.equal(item.prompt,'What is the open note of string '+item.string+'?');}
 }
 assert.deepEqual([0,3,5,7,12].map(f=>noteAt(6,f)),['E','G','A','B','E']);
 assert.deepEqual(lessonById('triad-c-major').items.map(id=>ITEMS[id].answer),['E','G']);
 assert.deepEqual(lessonById('triad-a-minor').items.map(id=>ITEMS[id].answer),['C','E']);
 assert.deepEqual(lessonById('g-scale-2').items.map(id=>ITEMS[id].answer),['E','F#']);
 assert.deepEqual(lessonById('c-key-primary').items.map(id=>ITEMS[id].answer),['C','F','G']);
});
test('new learner is taught each fact before guided practice and recall, with independent progress',()=>{
 let s=blankCourse();assert(validCourse(s));assert.equal(recommend(s).id,'open-low');assert.equal(courseSummary(s,at).learned,0);
 const lesson=recommend(s);const stages=[];
 for(let i=0;i<lesson.items.length*3;i++){
  const id=nextItem(s,lesson.id,at+i),p=itemProgress(s,id);stages.push(questionFor(id,p,at+i).stage);s=step(s,id,at+i);
  if(i<lesson.items.length*2)assert.equal(courseSummary(s,at+i).learned,0);
 }
 assert.deepEqual(stages,['discover','discover','discover','guided','guided','guided','recall','recall','recall']);
 assert(lessonProgress(s,lesson).complete);assert.equal(courseSummary(s,at+10).completed,1);assert.equal(recommend(s).id,'open-high');
 assert.equal(courseSummary(s,at+10).learned,3);assert.equal(courseSummary(s,at+10).retained,0);assert.equal(s.days[courseDay(at)].ms,9000);
});
test('wrong answers return to guidance; note recall tests reverse direction and spaced review confirms retention',()=>{
 let s=blankCourse();const id=lessonById('string-6-landmarks').items[0];s=step(s,id,at);let q=questionFor(id,itemProgress(s,id),at+1);assert.equal(q.stage,'guided');s=step(s,id,at+1,q.options.find(x=>x!==q.answer));assert.equal(itemProgress(s,id).stage,1);assert.equal(itemProgress(s,id).misses,1);
 s=step(s,id,at+2);q=questionFor(id,itemProgress(s,id),at+3);assert.equal(q.reverse,true);assert.equal(q.answer,'3');assert.equal(q.options.length,13);s=step(s,id,at+3);
 let p=itemProgress(s,id);assert.equal(p.stage,3);assert.equal(p.dueAt,at+3+DAY);assert.equal(questionFor(id,p,at+4),null);assert.equal(dueItems(s,at+4).length,0);
 assert.deepEqual(dueItems(s,p.dueAt),[id]);q=questionFor(id,p,p.dueAt);assert.equal(q.reverse,false);s=step(s,id,p.dueAt);p=itemProgress(s,id);assert.equal(p.stage,4);assert.equal(p.reviews,1);assert.equal(courseSummary(s,p.lastAt).retained,1);
 const due=p.dueAt;q=questionFor(id,p,due);s=step(s,id,due,q.options.find(x=>x!==q.answer));assert.equal(itemProgress(s,id).stage,1);assert.equal(itemProgress(s,id).reviews,0);assert.equal(courseSummary(s,due).retained,0);
});
test('reject invalid transitions, stale revisions, invalid IDs, malformed records and unsafe elapsed time',()=>{
 const s=blankCourse(),id=LESSONS[0].items[0];
 assert.throws(()=>applyCourse(s,{type:'answer',id,answer:'E',at,expectedRevision:0}),/transition/);
 assert.throws(()=>applyCourse(s,{type:'introduce',id:'nope',at,expectedRevision:0}),/Invalid/);
 const n=step(s,id);assert.throws(()=>applyCourse(n,{type:'introduce',id,at,expectedRevision:0}),/changed/);
 assert(!validCourse({...n,revision:999}));assert(!validCourse({...n,items:{bad:n.items[id]}}));assert(!validCourse({...n,schemaVersion:2}));
 assert.throws(()=>applyCourse(s,{type:'introduce',id,at,expectedRevision:0,elapsedMs:-1}),/duration/);
 assert.equal(step(s,id,at,null,999999).days[courseDay(at)].ms,120000);
});
function fakeDb(initial){
 let saved=initial;return {get saved(){return saved;},transaction(stores,mode){
  assert.deepEqual(stores,['settings']);let staged=saved,aborted=false;
  const tx={abort(){aborted=true;queueMicrotask(()=>tx.onabort?.());},objectStore(){return {get(key){assert.equal(key,COURSE_KEY);const req={};queueMicrotask(()=>{req.result=structuredClone(saved);req.onsuccess?.();if(!aborted){if(mode==='readwrite')saved=staged;tx.oncomplete?.();}});return req;},put(value,key){assert.equal(key,COURSE_KEY);staged=structuredClone(value);}};}};
  return tx;
 }};
}
test('course storage is additive, transactional, stale-safe and fails closed',async()=>{
 const db=fakeDb(),id=LESSONS[0].items[0];assert.deepEqual(await readCourse(db),blankCourse());const n=await saveCourse(db,{id,type:'introduce',expectedRevision:0,at});assert.deepEqual(await readCourse(db),n);
 await assert.rejects(saveCourse(db,{id,type:'introduce',expectedRevision:0,at}),/changed/);assert.deepEqual(db.saved,n);
 const invalid=fakeDb({schemaVersion:99});await assert.rejects(readCourse(invalid),/unreadable/);assert.deepEqual(invalid.saved,{schemaVersion:99});
});
test('existing full backups remain supported and new curriculum data is backed up with lesson study time',()=>{
 const original=makeBundle({settings:[],sessions:[],attempts:[],reviews:[]});assert(validateBundle(original));
 const id=LESSONS[0].items[0],s=step(blankCourse(),id,at,null,30000),newBundle=makeBundle({settings:[[COURSE_KEY,s]],sessions:[],attempts:[],reviews:[]});assert.deepEqual(parseBundle(JSON.stringify(newBundle)),newBundle);
 assert(!validateBundle({...newBundle,stores:{...newBundle.stores,settings:[[COURSE_KEY,{...s,revision:99}]]}}));assert(summary(newBundle).includes('learned facts'));
 const a=summarizeActivity({attempts:[],reviews:[],completed:0,courseDays:s.days},at+1000,10);assert.equal(a.today.ms,30000);assert.equal(a.level.xp,0);assert.equal(a.streak.current,0);
});
test('curriculum and practice navigation are wired without duplicate IDs',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),js=await readFile(new URL('../js/curriculum/controller.js',import.meta.url),'utf8'),app=await readFile(new URL('../js/app.js',import.meta.url),'utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const [,id] of (js+app).matchAll(/\$\('([^']+)'\)/g))assert(ids.includes(id),id);
 for(const tab of ['exercises','games','flashcards','library','listening']){assert(html.includes('data-train-tab="'+tab+'"'));assert(html.includes('data-train-panel="'+tab+'"'));}
 assert(html.indexOf('id="course-home-start"')<html.indexOf('id="gm-home-content"'));assert(html.includes('data-train-panel="flashcards" hidden>'));
});

// A focused controller/DOM adapter: verify real event handlers, feedback concealment
// and resume behavior. Browser layout and native IndexedDB remain separate manual checks.
test('course UI introduces material, accepts guided answer, hides answer for independent recall, resumes saved progress',async()=>{
 const {connectCurriculum}=await import('../js/curriculum/controller.js');
 const fakeEl=(tag='div')=>({tag,children:[],dataset:{},attrs:{},listeners:{},hidden:false,disabled:false,open:false,textContent:'',className:'',
  classList:{toggle(){}},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},setAttribute(k,v){this.attrs[k]=String(v);},
  addEventListener(k,fn){this.listeners[k]=fn;},focus(){},click(){if(!this.disabled&&!this.hidden)this.listeners.click?.();},
  querySelectorAll(q){const found=[];function walk(n){for(const c of n.children){if(q==='details[open]'&&c.tag==='details'&&c.open)found.push(c);walk(c);}}walk(this);return found;}
 });
 const elements=new Map(),doc={hidden:false,createElement:fakeEl,getElementById(id){if(!elements.has(id))elements.set(id,fakeEl());return elements.get(id);},addEventListener(){}};
 const oldDoc=globalThis.document,oldWin=globalThis.window;globalThis.document=doc;globalThis.window={addEventListener(){}};
 const tick=()=>new Promise(resolve=>setImmediate(resolve)),db=fakeDb();let opened=0,commits=0;
 try{
  const ui=connectCurriculum({openLearn:()=>opened++,onCommit:()=>commits++});ui.setDb(db);await tick();ui.route('learn');await tick();
  const $=id=>doc.getElementById(id);
  assert.equal($('course-title').textContent,'Open strings · low three');assert.equal($('course-stage').textContent,'Learn');assert(!$('course-explain').hidden);assert($('course-check').hidden);
  $('course-home-start').click();assert.equal(opened,1);
  for(let i=0;i<3;i++){$('course-continue').click();await tick();}
  assert.equal($('course-stage').textContent,'Guided practice');
  for(let i=0;i<3;i++){
   const id=nextItem(db.saved,'open-low',Date.now()),q=questionFor(id,itemProgress(db.saved,id),Date.now());const answer=$('course-choices').children.find(b=>b.textContent===q.answer);assert(answer);answer.click();$('course-check').click();await tick();assert(!$('course-feedback').hidden);assert($('course-feedback').textContent.startsWith('Correct.'));$('course-continue').click();await tick();
  }
  assert.equal($('course-stage').textContent,'Independent recall');assert($('course-explain').hidden);assert.equal($('course-explain').textContent,'');assert.equal($('course-prompt').textContent,'What is the open note of string 6?');assert.equal(commits,6);
  // New controller reading persisted state starts at the same independent step.
  const resumed=connectCurriculum({openLearn:()=>{}});resumed.setDb(db);await tick();resumed.route('learn');await tick();assert.equal($('course-stage').textContent,'Independent recall');assert.equal(db.saved.revision,6);
 }finally{globalThis.document=oldDoc;globalThis.window=oldWin;}
});
