import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {defaultConfig} from '../js/practice/questions.js';
import {createSession,applySession,questionsFor} from '../js/practice/session.js';
import {freshCard,gradeCard,reviewEvent,validReviewEvent,starterSpecs} from '../js/learning/model.js';
import {dayKey,shiftDay,dailyTopic,xpLevel,levelThreshold,collectActivity,summarizeActivity,formatDuration} from '../js/engagement/model.js';
import {readActivity} from '../js/engagement/store.js';
const date=(y,m,d,h=12)=>new Date(y,m-1,d,h).getTime();
const now=date(2027,1,1,20),today=dayKey(now),yesterday=shiftDay(today,-1);
const t=key=>new Date(key+'T12:00:00').getTime();
const attempt=(key,at,topic=dailyTopic(dayKey(at)),outcome='correct',hinted=false,elapsedMs=30000)=>({id:key,key,at,topic,outcome,hinted,elapsedMs});
const review=(key,at,elapsedMs=15000)=>({id:key,key,at,topic:'notes',elapsedMs});
const activity=(attempts=[],reviews=[],completed=0)=>({attempts,reviews,completed});
test('level boundaries are exact, and empty data is never fabricated',()=>{
 for(let n=1;n<60;n++){const xp=levelThreshold(n);assert.equal(xpLevel(xp).level,n);assert.equal(xpLevel(xp).progress,0);if(n>1)assert.equal(xpLevel(xp-1).level,n-1);}
 const a=summarizeActivity(activity(),now,10);assert.equal(a.level.xp,0);assert.equal(a.streak.current,0);assert.equal(a.stats.accuracy,null);assert.equal(a.today.ms,0);assert(!a.goalMet);assert(a.achievements.every(x=>!x.unlocked));assert.equal(a.history.length,14);
});
test('daily XP prizes distinct recall and caps duplicates; challenge is correct unaided and distinct',()=>{
 const topic=dailyTopic(today),attempts=[
  attempt('a',now-1000,topic,'incorrect'),attempt('a',now-900,topic,'correct',true),attempt('a',now-800,topic),
  attempt('b',now-700,topic),attempt('c',now-600,topic),attempt('d',now-500,topic),
  attempt('e',now-400,topic,'correct',true),attempt('f',now-300,topic,'skipped'),attempt('g',now-200,topic,'incorrect'),
  attempt('other',now-100,topic==='notes'?'keys':'notes')
 ];
 const before=summarizeActivity(activity(attempts,[review('a',now-100),review('a',now-50)]),now);
 assert.equal(before.today.challenge,4);assert(!before.today.challengeDone);
 assert.equal(before.today.xp,10*5+5+2+3);assert.equal(before.stats.answered,9);assert.equal(before.stats.skipped,1);assert.equal(before.stats.reviewed,2);
 const after=summarizeActivity(activity([...attempts,attempt('e',now,topic)] ,[review('a',now-100),review('a',now-50)]),now);
 assert.equal(after.today.challenge,5);assert(after.today.challengeDone);assert.equal(after.level.xp-before.level.xp,30);
 const repeat=summarizeActivity(activity([...attempts,attempt('e',now,topic),attempt('e',now,topic)] ,[review('a',now-100),review('a',now-50)]),now);
 assert.equal(repeat.level.xp,after.level.xp);assert.equal(repeat.stats.challenges,1);
});
test('streak counts five unique engagements, keeps yesterday alive and handles calendar boundaries',()=>{
 const days=[shiftDay(today,-3),shiftDay(today,-2),yesterday];
 const events=days.flatMap(d=>Array.from({length:5},(_,i)=>attempt('key'+i,t(d))));
 const a=summarizeActivity(activity(events),now);assert.equal(a.streak.current,3);assert.equal(a.streak.best,3);
 const b=summarizeActivity(activity([...events,...Array.from({length:10},()=>attempt('same',now))]),now);assert.equal(b.streak.current,3);assert.equal(b.today.engaged,1);
 const c=summarizeActivity(activity(events,Array.from({length:5},(_,i)=>review('card'+i,now))),now);assert.equal(c.streak.current,4);assert.equal(c.streak.best,4);
 const d=summarizeActivity(activity(events),t(shiftDay(today,1)));assert.equal(d.streak.current,0);assert.equal(d.streak.best,3);
 assert.equal(shiftDay('2026-12-31',1),'2027-01-01');assert.equal(shiftDay('2028-02-28',1),'2028-02-29');assert.equal(shiftDay('2027-03-28',1),'2027-03-29');
});
test('goal is measured submitted activity; per-item idle time capped, legacy review untimed',()=>{
 const a=summarizeActivity(activity([attempt('a',now,'notes','correct',false,86400000),attempt('b',now,'notes','skipped',false,60000)],[review('r1',now,86400000),review('r2',now,0),review('future',now+1000,120000)]),now,5);
 assert.equal(a.today.ms,300000);assert(a.goalMet);assert.equal(a.stats.reviewed,2);assert.equal(a.stats.answered,1);assert.equal(a.today.engaged,3);
 assert.equal(formatDuration(300000),'5m 00s');assert.equal(formatDuration(3700000),'1h 1m');
 assert(!summarizeActivity(activity([attempt('a',now,'notes','correct',false,300000)]),now,10).goalMet);
});
test('GTR-5/6 history projection and review event compatibility, cache validation, no duplicates',()=>{
 const config={...defaultConfig(),topic:'notes',count:5},id='12345678-1234-4234-8234-123456789abc';
 let s=createSession(config,12,id,new Date(now-1000).toISOString()),q=questionsFor(s)[0];
 s=applySession(s,{type:'answer',expectedRevision:0,now:new Date(now-500).toISOString(),elapsedMs:15000,response:q.correct});
 const spec=starterSpecs()[0],c=freshCard(spec,now-1000),n=gradeCard(c,'good',now-900,c.revision),r=reviewEvent(c,n,'good',now-900,20000);
 assert(validReviewEvent(r));assert(!validReviewEvent({...r,elapsedMs:-1}));const legacy={...r};delete legacy.elapsedMs;assert(validReviewEvent(legacy));
 const cache=new Map(),a=collectActivity([s],[legacy],cache);assert.equal(a.attempts.length,1);assert.equal(a.reviews[0].elapsedMs,0);
 assert.equal(collectActivity([s],[r],cache).reviews[0].elapsedMs,20000);assert.equal(cache.size,1);
 assert.throws(()=>collectActivity([s,s],[r]),/Duplicate/);assert.throws(()=>collectActivity([s],[r,r]),/Duplicate review/);
 assert.throws(()=>collectActivity([{...s,schemaVersion:99}],[r],cache),/unreadable/);
 assert.throws(()=>collectActivity([s],[{...r,schemaVersion:99}],cache),/unreadable/);
});
test('read-only snapshot filters review records and refuses malformed event keys',async()=>{
 const spec=starterSpecs()[0],c=freshCard(spec,now-1000),n=gradeCard(c,'good',now-900,c.revision),r=reviewEvent(c,n,'good',now-900);
 const eventKey='rating:'+JSON.stringify([r.cardKey,r.cardRevision]);
 function fake(key){
  const db={transaction(stores,mode){assert.deepEqual(stores,['sessions','reviews','settings']);assert.equal(mode,'readonly');let pending=0;
   const req=v=>{const r={};pending++;queueMicrotask(()=>{r.result=v;r.onsuccess?.();if(--pending===0&&!tx.stopped)tx.oncomplete?.();});return r;};
   const tx={abort(){tx.stopped=true;queueMicrotask(()=>tx.onabort?.());},objectStore(name){return {getAll:()=>req(name==='sessions'?[]:[c,r]),getAllKeys:()=>req(['card:'+c.key,key]),get:()=>req(undefined)};}};return tx;
  }};return db;
 }
 assert.deepEqual(await readActivity(fake(eventKey)),{sessions:[],ratings:[r],courseDays:{}});
 await assert.rejects(readActivity(fake('rating:wrong')),/unreadable/);
});
test('engagement UI wired with unique identifiers',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),js=await readFile(new URL('../js/engagement/controller.js',import.meta.url),'utf8');
 for(const [,id] of js.matchAll(/(?:\$|set|bar)\('(gm-[^']+)'/g))assert.equal(html.split('id="'+id+'"').length,2,id);
});
