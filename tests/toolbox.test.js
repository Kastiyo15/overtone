import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GAMES,gameConfig,gameScore,gameBest} from '../js/practice/game.js';
import {defaultConfig,validConfig,generateQuestions} from '../js/practice/questions.js';
import {createSession,applySession,questionsFor,validSession} from '../js/practice/session.js';
import {blankToolbox,applyToolbox,validToolbox,adaptConfig,plainConfig,routineProgress,TOOLBOX_KEY} from '../js/toolbox/model.js';
import {readToolbox,saveToolbox} from '../js/toolbox/store.js';
import {startSession} from '../js/practice/store.js';
const id=n=>'12345678-1234-4234-8234-'+String(n).padStart(12,'0'),now='2027-01-01T12:00:00.000Z';
const ordinary={...defaultConfig(),topic:'notes',count:5};
const action=(s,a)=>applyToolbox(s,{...a,expectedRevision:s.revision});
function transition(s,type,extra={}){return applySession(s,{type,expectedRevision:s.revision,now,elapsedMs:1500,...extra});}
function finish(s){
 while(s.phase!=='complete'){
  if(s.phase==='question'){const q=questionsFor(s)[s.index];s=transition(s,'answer',{response:q.kind==='position'?[q.correct[0]]:q.correct});}
  else s=transition(s,'next');
 }return s;
}
test('all game modes use existing bank, fixed length, correct scores, no hints and replayable seed',()=>{
 for(const game of Object.keys(GAMES))for(const fretCount of [12,22,24]){
  const c=gameConfig(game,fretCount);assert(validConfig(c));assert(!validConfig({...c,count:5}));
  const s=createSession(c,123,id(1),now),qs=questionsFor(s);
  assert.equal(qs.length,10);assert(qs.every(q=>q.topic===GAMES[game].topic));
  assert(qs.every(q=>game==='triad-builder'?q.kind==='multi'&&q.correct.length===3:game==='fret-hunt'?q.kind==='position':q.kind==='choice'));
  assert.throws(()=>transition(s,'hint'),/Hints/);
  const complete=finish(s);assert(validSession(complete));assert.equal(gameScore(complete).score,1750);assert.equal(gameScore(complete).bestCombo,10);assert.equal(gameBest([s,complete],game),1750);
 }
 const c=gameConfig('note-rush',24),s=createSession(c,1,id(2),now),skipped=transition(s,'skip');
 assert.equal(gameScore(skipped).score,0);assert.equal(gameBest([skipped],'note-rush'),0);
 assert(!validConfig({...ordinary,game:'unknown'}));assert(!validConfig({...c,routine:{runId:id(4),step:0}}));
});
test('ordinary seed output remains identical without metadata and combo resets on miss',()=>{
 const c=gameConfig('note-rush',24);assert.deepEqual(generateQuestions(c,3),generateQuestions(plainConfig(c),3));
 const s={results:[{outcome:'correct',hinted:false},{outcome:'correct',hinted:false},{outcome:'incorrect',hinted:false},{outcome:'correct',hinted:false}]};
 assert.deepEqual(gameScore(s),{score:325,combo:1,bestCombo:2,correct:3,answered:4});
});
test('personal library CRUD, snapshots, constraints, revision conflict and adaptation',()=>{
 let s=blankToolbox();assert(validToolbox(s));s=action(s,{type:'preset',id:id(1),name:' Neck ',config:{...ordinary,maxFret:20}});
 assert.equal(s.presets[0].name,'Neck');assert.equal(adaptConfig(s.presets[0].config,12).maxFret,12);
 s=action(s,{type:'routine',id:id(2),name:'Commute',steps:[{name:s.presets[0].name,config:s.presets[0].config}]});
 s=action(s,{type:'start-run',routineId:id(2),id:id(3)});
 assert.throws(()=>action(s,{type:'start-run',routineId:id(2),id:id(4)}),/current routine/);
 s=action(s,{type:'delete',group:'presets',id:id(1)});assert.equal(s.run.steps[0].config.maxFret,20);assert.equal(s.routines[0].steps.length,1);
 s=action(s,{type:'collection',id:id(4),name:'Weak spots'});s=action(s,{type:'membership',id:id(4),key:'sample-card',include:true});
 s=action(s,{type:'membership',id:id(4),key:'sample-card',include:true});assert.equal(s.collections[0].keys.length,1);
 s=action(s,{type:'collection',id:id(4),name:'Renamed'});assert.deepEqual(s.collections[0].keys,['sample-card']);
 s=action(s,{type:'membership',id:id(4),key:'sample-card',include:false});assert.equal(s.collections[0].keys.length,0);
 assert.throws(()=>applyToolbox(s,{type:'stop-run',id:id(3),expectedRevision:0}),/changed/);assert.throws(()=>action(s,{type:'preset',id:id(5),name:'',config:ordinary}),/Invalid/);
 s=action(s,{type:'stop-run',id:id(3)});assert.equal(s.run,null);assert(!validToolbox({...s,schemaVersion:99}));
});
test('routine advances once per completed step, ignores ended sessions and preserves run snapshot',()=>{
 const steps=[{name:'Notes',config:ordinary},{name:'Again',config:ordinary}];
 let s=action(blankToolbox(),{type:'routine',id:id(1),name:'Two',steps});s=action(s,{type:'start-run',routineId:id(1),id:id(2)});
 const start=(i,n)=>createSession({...ordinary,routine:{runId:id(2),step:i}},99,id(n),now);
 assert.equal(routineProgress(s.run,[]).index,0);
 const ended=transition(start(0,3),'end');assert.equal(routineProgress(s.run,[ended]).index,0);
 const complete=finish(start(0,4));assert.equal(routineProgress(s.run,[ended,complete,complete]).index,1);
 assert(routineProgress(s.run,[complete,finish(start(1,5))]).complete);
 s=action(s,{type:'routine',id:id(1),name:'Changed',steps:[steps[0]]});assert.equal(s.run.steps.length,2);
});
function fakeDb(){
 const data=new Map();return {data,fail:false,transaction(){
  const db=this,staged=new Map(data);let pending=0,stopped=false;
  const request=fn=>{const r={};pending++;queueMicrotask(()=>{if(stopped)return;r.result=structuredClone(fn());r.onsuccess?.();if(--pending===0&&!stopped){data.clear();for(const [k,v] of staged)data.set(k,v);tx.oncomplete?.();}});return r;};
  const tx={abort(){stopped=true;queueMicrotask(()=>tx.onabort?.());},objectStore(name){const k=key=>name+':'+key;return {
   get:key=>request(()=>staged.get(k(key))),getAll:()=>request(()=>[...staged].filter(([key])=>key.startsWith(name+':')).map(([,v])=>v)),
   put(v,key){if(db.fail)throw Error('Quota exceeded');staged.set(k(key),structuredClone(v));},add(v,key){if(db.fail||staged.has(k(key)))throw Error('Cannot add');staged.set(k(key),structuredClone(v));}
  };}};return tx;
 }};
}
test('library commits atomically and validates routine start against latest persisted state',async()=>{
 const db=fakeDb();let s=(await readToolbox(db)).state;
 s=await saveToolbox(db,{type:'preset',id:id(1),name:'Preset',config:ordinary,expectedRevision:s.revision});
 await assert.rejects(saveToolbox(db,{type:'collection',id:id(2),name:'New',expectedRevision:0}),/changed/);
 db.fail=true;await assert.rejects(saveToolbox(db,{type:'collection',id:id(2),name:'New',expectedRevision:s.revision}),/Quota/);db.fail=false;
 assert.deepEqual((await readToolbox(db)).state,s);
 s=await saveToolbox(db,{type:'routine',id:id(3),name:'Run',steps:[{name:'Preset',config:ordinary}],expectedRevision:s.revision});
 s=await saveToolbox(db,{type:'start-run',routineId:id(3),id:id(4),expectedRevision:s.revision});
 const c={...ordinary,routine:{runId:id(4),step:0}},session=createSession(c,1,id(5),now);
 await startSession(db,session);await assert.rejects(startSession(db,session),/already/);
 db.data.delete('sessions:active');db.data.set('sessions:history:complete',finish(session));
 await assert.rejects(startSession(db,createSession(c,2,id(6),now)),/step changed/);
 db.data.set('settings:'+TOOLBOX_KEY,{schemaVersion:99});await assert.rejects(readToolbox(db),/unreadable/);
});
test('toolbox and game/collection controls wired',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 for(const path of ['../js/toolbox/controller.js','../js/practice/controller.js','../js/learning/controller.js']){
  const js=await readFile(new URL(path,import.meta.url),'utf8');
  for(const [,id] of js.matchAll(/\$\('((?:tb-|pr-game-|lr-collection-)[^']+)'\)/g))assert.equal(html.split('id="'+id+'"').length,2,id);
 }
});
