import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {defaultConfig,generateQuestions} from '../js/practice/questions.js';
import {createSession,applySession,questionsFor} from '../js/practice/session.js';
import {blankLearning,validLearning,validCard,cardSpec,freshCard,recordPractice,gradeCard,intervalFor,starterSpecs,dueCards,mastery,addEvidence,recommendation,TOPIC_IDS} from '../js/learning/model.js';
import {syncLearning,saveRating} from '../js/learning/store.js';
const at=Date.parse('2026-12-31T10:00:00.000Z'),DAY=86400000,MIN=60000;
const config={...defaultConfig(),topic:'notes',count:5};
const spec=cardSpec(generateQuestions(config,12)[0],config);
const evidence=(key=spec.key,t=at,outcome='correct',hinted=false,difficulty='foundation')=>({key,at:t,outcome,hinted,unaided:outcome==='correct'&&!hinted,difficulty});
test('spaced review schedule, stale ratings, due filtering and caps',()=>{
 const c=freshCard(spec,at);
 assert(validCard(c));assert.equal(intervalFor(c,'again'),10*MIN);assert.equal(intervalFor(c,'hard'),30*MIN);assert.equal(intervalFor(c,'good'),DAY);assert.equal(intervalFor(c,'easy'),3*DAY);
 let n=gradeCard(c,'good',at,0);assert.equal(n.dueAt,at+DAY);assert.equal(n.reviewCount,1);assert.equal(n.practiceCount,0);
 assert.throws(()=>gradeCard(n,'good',n.dueAt,0),/changed/);
 assert.throws(()=>gradeCard(n,'good',at,1),/not due/);
 assert.deepEqual(dueCards([n],at),[]);assert.deepEqual(dueCards([n],n.dueAt,'notes'),[n]);assert.deepEqual(dueCards([n],n.dueAt,'keys'),[]);
 for(let i=0;i<15;i++)n=gradeCard(n,'easy',n.dueAt,n.revision);
 assert.equal(n.intervalMs,90*DAY);n=gradeCard(n,'again',n.dueAt,n.revision);assert.equal(n.intervalMs,10*MIN);assert.equal(n.lapses,1);
 assert(!validCard({...n,schemaVersion:2}));assert(!validCard({...n,dueAt:0}));
});
test('practice evidence deduplicates randomized options, preserves newer schedule and distinguishes hints',()=>{
 const q=generateQuestions(config,12)[0],a=cardSpec(q,config),b=cardSpec({...q,options:[...q.options].reverse()},config);assert.deepEqual(a,b);
 const c=freshCard(a,at),correct=recordPractice(c,evidence(a.key,at));assert.equal(correct.intervalMs,DAY);
 const hinted=recordPractice(correct,evidence(a.key,at+1,'correct',true));assert.equal(hinted.intervalMs,10*MIN);
 const missed=recordPractice(hinted,evidence(a.key,at+2,'skipped'));assert.equal(missed.intervalMs,0);assert.equal(missed.practiceCount,3);
 const rated=gradeCard(missed,'easy',at+2,missed.revision);
 const historic=recordPractice(rated,evidence(a.key,at-1,'incorrect'));assert.equal(historic.dueAt,rated.dueAt);assert.equal(historic.practiceCount,4);
 const locate={...config,topic:'locate'},lq=generateQuestions(locate,12)[0];
 assert.notEqual(cardSpec(lq,locate).key,cardSpec(lq,{...locate,strings:[1]}).key);
});
test('starter deck covers all seven topics without fabricating mastery',()=>{
 const specs=starterSpecs();assert.equal(specs.length,14);assert.equal(new Set(specs.map(s=>s.key)).size,14);assert.deepEqual([...new Set(specs.map(s=>s.topic))],TOPIC_IDS);
 assert(specs.every(s=>validCard(freshCard(s,at))));const m=blankLearning();assert(validLearning(m));assert(mastery(m).every(t=>t.accuracy===null));assert.equal(recommendation(m).topic,'mixed');
});
test('mastery needs unaided, varied repeated evidence across days; adaptation prioritises weakness',()=>{
 const m=blankLearning();
 for(let i=0;i<20;i++)addEvidence(m,'notes',evidence('note'+i%6,at+i*DAY,'correct',false,'developing'));
 assert.equal(mastery(m)[0].level,'Strong recall');
 assert.equal(recommendation(m).topic,'locate');
 for(let i=0;i<5;i++)addEvidence(m,'intervals',evidence('interval'+i,at+i,'correct',true));
 assert.equal(mastery(m).find(t=>t.topic==='intervals').accuracy,0);
 assert.equal(recommendation(m).topic,'intervals');assert.equal(recommendation(m).difficulty,'foundation');
 for(let i=0;i<25;i++)addEvidence(m,'notes',evidence('same',at+21*DAY+i,'correct'));
 const notes=mastery(m)[0];assert.equal(notes.total,45);assert.equal(notes.attempts,20);assert.equal(notes.level,'Building');
 addEvidence(m,'notes',evidence('historical',at-100*DAY,'incorrect'));assert.equal(mastery(m)[0].accuracy,100);assert(validLearning(m));
});
function fakeDb(){
 const data=new Map();return {data,fail:false,transaction(){
  const db=this,staged=new Map(data);let pending=0,aborted=false;
  const complete=()=>queueMicrotask(()=>{if(!aborted&&pending===0){data.clear();for(const [k,v] of staged)data.set(k,v);tx.oncomplete?.();}});
  const request=fn=>{const r={};pending++;queueMicrotask(()=>{if(!aborted){r.result=structuredClone(fn());r.onsuccess?.();pending--;complete();}});return r;};
  const tx={abort(){aborted=true;queueMicrotask(()=>tx.onabort?.());},objectStore(name){const full=k=>name+':'+k,keys=()=>[...staged.keys()].filter(k=>k.startsWith(name+':')).sort();return {
    get:k=>request(()=>staged.get(full(k))),getAll:()=>request(()=>keys().map(k=>staged.get(k))),getAllKeys:()=>request(()=>keys().map(k=>k.slice(name.length+1))),
    put(v,k){if(db.fail)throw Error('Quota exceeded');staged.set(full(k),structuredClone(v));},add(v,k){if(db.fail)throw Error('Quota exceeded');if(staged.has(full(k)))throw Error('Duplicate record');staged.set(full(k),structuredClone(v));}
   };}};return tx;
 }};
}
const id='12345678-1234-4234-8234-123456789abc';
function practice(s,type,extra={}){return applySession(s,{type,expectedRevision:s.revision,now:new Date(at+s.revision*1000).toISOString(),elapsedMs:1000,...extra});}
test('GTR-5 backfill once, active-to-archive continuity, rating atomicity and newer-schema refusal',async()=>{
 const db=fakeDb();let s=createSession(config,12,id,new Date(at).toISOString());
 s=practice(s,'answer',{response:questionsFor(s)[0].correct});db.data.set('sessions:active',s);
 let result=await syncLearning(db);assert.equal(result.cards.length,1);assert.equal(result.meta.topics.notes.total,1);assert.equal(result.meta.sources[id],1);
 assert.deepEqual(await syncLearning(db),result);
 s=practice(s,'next');s=practice(s,'skip');db.data.set('sessions:active',s);
 db.fail=true;await assert.rejects(syncLearning(db),/Quota/);assert.equal(db.data.get('reviews:learning:v1').sources[id],1);
 db.fail=false;result=await syncLearning(db);assert.equal(result.meta.topics.notes.total,2);
 s=practice(s,'end');db.data.delete('sessions:active');db.data.set('sessions:history:'+s.endedAt+':'+id,s);
 assert.deepEqual(await syncLearning(db),result);
 const due=dueCards(result.cards,at+DAY)[0];
 db.fail=true;await assert.rejects(saveRating(db,due.key,'good',at+DAY,due.revision),/Quota/);assert.equal([...db.data.keys()].filter(k=>k.startsWith('reviews:rating:')).length,0);db.fail=false;
 const rated=await saveRating(db,due.key,'good',at+DAY,due.revision);
 await assert.rejects(saveRating(db,due.key,'easy',at+DAY,due.revision),/changed/);assert.equal([...db.data.keys()].filter(k=>k.startsWith('reviews:rating:')).length,1);
 const after=await syncLearning(db);assert.equal(after.cards.find(c=>c.key===due.key).reviewCount,1);assert.equal(after.cards.find(c=>c.key===due.key).dueAt,rated.dueAt);assert.equal(after.meta.topics.notes.total,2);
 result=await syncLearning(db,{starter:true,at});assert(result.meta.starter);assert.deepEqual(await syncLearning(db,{starter:true,at}),result);
 db.data.set('reviews:learning:v1',{...result.meta,schemaVersion:99});await assert.rejects(syncLearning(db),/unreadable/);assert.equal(db.data.get('reviews:learning:v1').schemaVersion,99);
});
test('malformed practice source and malformed review fail closed',async()=>{
 const db=fakeDb();db.data.set('sessions:active',{schemaVersion:99});await assert.rejects(syncLearning(db),/unreadable/);assert.equal(db.data.size,1);
 db.data.clear();db.data.set('reviews:card:bad',{schemaVersion:99});await assert.rejects(syncLearning(db),/unreadable/);assert.equal(db.data.size,1);
});
test('learning selector wiring',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),js=await readFile(new URL('../js/learning/controller.js',import.meta.url),'utf8');
 for(const [,id] of js.matchAll(/\$\('(lr-[^']+)'\)/g))assert.equal(html.split('id="'+id+'"').length,2,id);
});
