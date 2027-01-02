import test from 'node:test';
import assert from 'node:assert/strict';
import {makeBundle,parseBundle,validateBundle,fingerprint,capture,restore,recovery} from '../js/release/backup.js';
import {blank} from '../js/model.js';
import {createSession,applySession} from '../js/practice/session.js';
import {defaultConfig} from '../js/practice/questions.js';
import {question,MODES,validEar,earStats,frequency} from '../js/release/ear.js';
import {createCloud,configuration} from '../js/release/cloud.js';
import {createWidgetPublisher,readWidget} from '../vendor/dashboard-core-1.0.0/js/widgets/widgets.js';
const id='12345678-1234-4234-8234-123456789abc';
const empty=()=>({settings:[['profile',blank()]],sessions:[],attempts:[],reviews:[]});
test('ear intervals, triads, pitch comparison, exact frequencies and recorded accuracy',()=>{
 for(const mode of Object.keys(MODES))for(let i=0;i<MODES[mode].answers.length;i++){let seq=[.5,(i+.1)/MODES[mode].answers.length];const q=question(mode,()=>seq.shift());assert.equal(q.correct,i);assert.deepEqual(q.notes,mode==='triads'?MODES[mode].steps[i].map(n=>q.notes[0]+n):[q.notes[0],q.notes[0]+MODES[mode].steps[i]]);}
 assert.equal(frequency(69),440);assert.equal(frequency(81),880);let a={id,mode:'triads',correct:1,answer:1,at:100};const v={schemaVersion:1,attempts:[a]};assert(validEar(v));assert.deepEqual(earStats(v),{total:1,correct:1});assert(!validEar({...v,attempts:[a,a]}));assert(!validEar({...v,attempts:[{...a,answer:10}]}));
});
test('backup preserves session and attempt linkage and rejects duplicate, wrong-app, newer and missing records',()=>{
 const s=createSession(defaultConfig(),42,id,new Date().toISOString());const next=applySession(s,{type:'skip',now:new Date().toISOString(),elapsedMs:100,expectedRevision:0});
 const stores=empty();stores.sessions=[['active',next]];stores.attempts=[[next.results[0].id,next.results[0]]];const b=makeBundle(stores);assert.deepEqual(parseBundle(JSON.stringify(b)),b);
 assert(!validateBundle({...b,appId:'stubs'}));assert(!validateBundle({...b,schemaVersion:2}));assert(!validateBundle({...b,stores:{...stores,attempts:[]}}));assert(!validateBundle({...b,stores:{...stores,settings:[...stores.settings,...stores.settings]}}));assert(!validateBundle({...b,stores:{...stores,settings:[...stores.settings,['credentials','secret']]}}));
 assert.equal(fingerprint(b),fingerprint({...b,exportedAt:'2025-01-01T00:00:00Z'}));
});
// Transaction double for cursor-based snapshots; staged writes become visible only on complete.
function mockDb(initial){
 let data=structuredClone(initial);data.recovery??=[];
 return {get data(){return data;},transaction(names,mode){
  const staged=structuredClone(data);let pending=0,aborted=false;const tx={abort(){aborted=true;queueMicrotask(()=>tx.onabort?.());},objectStore(n){const map=()=>new Map(staged[n]);return {
   openCursor(){const r={},rows=[...staged[n]];let i=0;pending++;function tick(){queueMicrotask(()=>{if(aborted)return;const row=rows[i++];r.result=row?{key:row[0],value:row[1],continue:tick}:null;r.onsuccess?.();if(!row){pending--;finish();}});}tick();return r;},
   get(k){const r={};pending++;queueMicrotask(()=>{r.result=map().get(k);r.onsuccess?.();pending--;finish();});return r;},
   put(v,k){const m=map();m.set(k,structuredClone(v));staged[n]=[...m];},clear(){staged[n]=[];},delete(k){staged[n]=staged[n].filter(r=>r[0]!==k);}
  };}};function finish(){if(pending===0&&!aborted){if(mode==='readwrite')data=staged;queueMicrotask(()=>tx.oncomplete?.());}}return tx;
 }};
}
test('atomic full restore with stale-preview refusal and rollback snapshot',async()=>{
 const db=mockDb(empty()),before=await capture(db),newStores=empty();newStores.settings[0][1].settings.theme='light';const next=makeBundle(newStores);
 await assert.rejects(restore(db,next,'stale'),/changed/);assert.equal(fingerprint(await capture(db)),fingerprint(before));
 await restore(db,next,fingerprint(before));assert.equal(fingerprint(await capture(db)),fingerprint(next));assert.equal(fingerprint(await recovery(db)),fingerprint(before));
});
test('cloud rejects secret keys and untrusted endpoints; checked revision CAS, no credentials in payload',async()=>{
 for(const url of ['https://evil.example','https://foo.supabase.co.bad.example','https://foo.supabase.co/path','http://foo.supabase.co'])assert.throws(()=>configuration(url,'sb_publishable_example'));
 assert.throws(()=>configuration('https://foo.supabase.co','sb_secret_example'));
 const bundle=makeBundle(empty()),saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};let row=null;const calls=[];
 const api=createCloud({url:'https://foo.supabase.co',key:'sb_publishable_example'},{storage,fetcher:async(url,opts)=>{calls.push([url,opts]);const body=opts.body?JSON.parse(opts.body):null;let result=[];
  if(url.includes('/token?'))result={user:{id},access_token:'test-token',refresh_token:'test-refresh',expires_in:3600};else if(opts.method==='GET')result=row?[row]:[];
  else if(opts.method==='POST'){if(row)return {ok:false,status:409,json:async()=>({})};row=body;result=[{revision:1}];}
  else if(url.includes('revision=eq.'+row.revision+'&')){row={...row,...body};result=[{revision:row.revision}];}
  return {ok:true,status:200,json:async()=>result};}});
 await assert.rejects(api.read(),/Sign in/);await api.signIn('test@example.test','test password');assert.equal(await api.read(),null);assert(await api.write(bundle,{},0));assert.equal(await api.write(bundle,{},0),false);assert.equal((await api.read()).revision,1);assert(await api.write(bundle,{},1));
 assert(calls.some(([u,o])=>u.includes('&revision=eq.1&')&&o.method==='PATCH'&&o.headers.Authorization==='Bearer test-token'));
 assert(!JSON.stringify(row).includes('test-token'));assert.equal(await api.write(bundle,{},1),false);await api.signOut();await assert.rejects(api.read(),/Sign in/);
});
test('private widget publisher requires explicit opt-in and removes on disable',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};const now=Date.now(),p=createWidgetPublisher({storage,appId:'overtone',widgetId:'daily-practice'}),snapshot={contractVersion:1,appId:'overtone',widgetId:'daily-practice',privacy:'private',updatedAt:new Date(now).toISOString(),expiresAt:new Date(now+3600000).toISOString(),content:{headline:{label:'Today',value:'3 min'}}};
 assert(!p.publish(snapshot).ok);assert.equal(data.size,0);assert(p.publish(snapshot,{enabled:true,allowPrivate:true,now}).ok);assert(!readWidget(storage,'overtone','daily-practice',{enabled:true}).ok);assert(readWidget(storage,'overtone','daily-practice',{enabled:true,allowPrivate:true}).ok);p.publish(snapshot,{enabled:false});assert.equal(data.size,0);
});
