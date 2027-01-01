import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {TOPICS,DIFFICULTIES,defaultConfig,generateQuestions,validateResponse,scoreQuestion} from '../js/practice/questions.js';
import {createSession,applySession,validSession,summarise,questionsFor} from '../js/practice/session.js';
import {practiceBoard} from '../js/practice/board.js';
import {startSession,readActive,readRecent,commitSession} from '../js/practice/store.js';
import {createFretboard,positionAt} from '../js/theory/index.js';
const id='12345678-1234-4234-8234-123456789abc',now='2026-12-31T12:00:00.000Z';
const config={...defaultConfig(),count:5};
const answer=q=>q.kind==='position'?[q.correct[0]]:q.correct;
const act=(s,type,extra={})=>({type,expectedRevision:s.revision,now,elapsedMs:1210,...extra});
test('deterministic versioned questions and balanced mixed topics',()=>{
 const c={...config,count:20},qs=generateQuestions(c,123);
 assert.deepEqual(qs,generateQuestions(c,123));assert.notDeepEqual(qs,generateQuestions(c,456));
 assert.equal(new Set(qs.slice(0,7).map(q=>q.topic)).size,7);
 assert.equal(new Set(qs.slice(7,14).map(q=>q.topic)).size,7);
 assert.throws(()=>generateQuestions(c,1,2));assert.throws(()=>generateQuestions({...c,strings:[1,1]},1));
});
test('question banks across difficulty, seeds and constrained ranges',()=>{
 for(const topic of Object.keys(TOPICS))for(const difficulty of DIFFICULTIES)for(let seed=0;seed<40;seed++){
  const c={...config,topic,difficulty,count:20,...(seed%2?{minFret:24,maxFret:24,strings:[1]}:{minFret:0,maxFret:24})};
  for(const q of generateQuestions(c,seed)){
   assert(q.correct.length);assert(scoreQuestion(q,answer(q)));
   assert.equal(new Set(q.options.map(o=>o.label)).size,q.options.length);
   assert(!q.options.some(o=>o.label.includes('undefined')));assert(!q.prompt.includes('undefined'));
   if(q.kind==='position'){
    const b=createFretboard({fretCount:c.fretCount});
    const pitch=k=>positionAt(b,...k.split(':').map(Number)).pitchClass;
    assert(q.correct.every(k=>pitch(k)===pitch(q.correct[0])));
    assert(q.available.every(k=>q.correct.includes(k)===(pitch(k)===pitch(q.correct[0]))));
    assert(!validateResponse(q,['7:99']));for(const p of q.correct)assert(scoreQuestion(q,[p]));
   }
   if(q.target){const p=positionAt(createFretboard({fretCount:c.fretCount}),q.target.string,q.target.fret);assert.equal(q.correct[0],String(p.pitchClass));}
   if(q.kind==='multi')assert(!scoreQuestion(q,[q.correct[0]]));
  }
 }
});
test('practice board hides labels before answer and respects handedness',()=>{
 const c={...config,topic:'locate'},q=generateQuestions(c,9)[0];
 const b=practiceBoard(q,c,'right',[],false);
 assert(b.rows.flatMap(r=>r.cells).every(p=>p.label===''&&!p.visible));
 const result=practiceBoard(q,c,'left',[q.correct[0]],true);
 assert.deepEqual(result.frets,[...b.frets].reverse());
 assert.equal(result.rows.flatMap(r=>r.cells).filter(p=>p.role==='root').length,q.correct.length);
 const note=generateQuestions({...c,topic:'notes'},9)[0];
 const marked=practiceBoard(note,c,'right',[],false).rows.flatMap(r=>r.cells).filter(p=>p.visible);
 assert.equal(marked.length,1);assert.equal(marked[0].label,'');
});
test('state machine resumes feedback, rejects duplicate/stale answers and records skipped attempts',()=>{
 let s=createSession(config,5,id,now),q=questionsFor(s)[0];
 assert(validSession(s));s=applySession(s,act(s,'hint'));assert(s.hint);
 const before=s;s=applySession(s,act(s,'answer',{response:answer(q)}));
 assert(validSession(JSON.parse(JSON.stringify(s))));assert.equal(s.results[0].hinted,true);
 assert.throws(()=>applySession(s,act(before,'answer',{response:answer(q)})),/changed/);
 assert.throws(()=>applySession(s,act(s,'answer',{response:answer(q)})),/Invalid answer state/);
 s=applySession(s,act(s,'next'));assert(!s.hint);
 s=applySession(s,act(s,'skip'));assert.equal(s.results[1].outcome,'skipped');
 assert.equal(summarise(s).accuracy,100);
 s=applySession(s,act(s,'end'));assert.equal(s.phase,'ended');assert.throws(()=>applySession(s,act(s,'next')));
 assert(!validSession({...s,schemaVersion:2}));assert(!validSession({...s,results:[{...s.results[0],outcome:'incorrect'},s.results[1]]}));
});
test('complete session exactly once and report honest accuracy',()=>{
 let s=createSession({...config,topic:'notes'},12,id,now);
 for(let i=0;i<config.count;i++){
  const q=questionsFor(s)[i],wrong=q.options.find(o=>!q.correct.includes(o.id));
  s=applySession(s,act(s,'answer',{response:i===0?[wrong.id]:answer(q)}));s=applySession(s,act(s,'next'));
 }
 assert.equal(s.phase,'complete');assert.equal(summarise(s).accuracy,80);assert.equal(summarise(s).answered,5);
 const empty=applySession(createSession(config,1,id,now),{type:'end',expectedRevision:0,now});assert.equal(summarise(empty).accuracy,null);
});
function fakeDb(){
 const data=new Map();
 return {data,fail:false,transaction(){
  const db=this,staged=new Map(data);let stopped=false;
  const complete=()=>queueMicrotask(()=>{if(!stopped){data.clear();for(const [k,v] of staged)data.set(k,v);tx.oncomplete?.();}});
  const tx={abort(){stopped=true;queueMicrotask(()=>tx.onabort?.());},objectStore(name){const k=key=>name+':'+key;return {
   get(key){const r={};queueMicrotask(()=>{if(!stopped){r.result=structuredClone(staged.get(k(key)));r.onsuccess?.();complete();}});return r;},
   add(v,key){if(db.fail&&name==='attempts')throw Error('Quota exceeded');if(staged.has(k(key)))throw Error('Duplicate record');staged.set(k(key),structuredClone(v));},
   put(v,key){staged.set(k(key),structuredClone(v));},delete(key){staged.delete(k(key));},
   openCursor(){const keys=[...staged.keys()].filter(key=>key.startsWith(name+':')).sort().reverse(),r={};let i=0;const next=()=>queueMicrotask(()=>{if(stopped)return;const key=keys[i++];r.result=key?{key:key.slice(name.length+1),value:structuredClone(staged.get(key)),continue:next}:null;r.onsuccess?.();if(!key)complete();});next();return r;}
  };}};return tx;
 }};
}
test('atomic session and attempts survive failures and archive once',async()=>{
 const db=fakeDb();let s=createSession(config,123,id,now);
 assert.equal(await readActive(db),null);await startSession(db,s);await assert.rejects(startSession(db,s),/already/);
 const a=act(s,'answer',{response:answer(questionsFor(s)[0])});
 db.fail=true;await assert.rejects(commitSession(db,id,a),/Quota/);assert.deepEqual(await readActive(db),s);assert.equal(db.data.size,1);
 db.fail=false;s=await commitSession(db,id,a);await assert.rejects(commitSession(db,id,a),/changed/);
 assert.equal(db.data.size,2);s=await commitSession(db,id,act(s,'end'));
 assert.equal(await readActive(db),null);assert.deepEqual(await readRecent(db),[s]);assert.equal(db.data.size,2);
 db.data.set('sessions:active',{schemaVersion:99});await assert.rejects(readActive(db),/unreadable/);
});
test('practice controller selectors are present exactly once',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),js=await readFile(new URL('../js/practice/controller.js',import.meta.url),'utf8');
 for(const [,id] of js.matchAll(/\$\('(pr-[^']+)'\)/g))assert.equal(html.split('id="'+id+'"').length,2,id);
});
