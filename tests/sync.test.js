// Two devices, one synced row. The promise under test: nothing is lost and nothing counts twice,
// whatever order devices sync in and wherever a connection drops.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeBundles,forCloud,forDevice} from '../js/sync/merge.js';
import {syncOnce} from '../js/sync/engine.js';
import {createCloud,CloudError,configuration,SIGNIN_KEY} from '../js/release/cloud.js';
import {PROJECT} from '../js/sync/project.js';
import {NAMES,gather,fingerprint,validateBundle,capture,restore,makeBundle} from '../js/release/backup.js';
import {transact,commit,readState,onWrite} from '../js/storage.js';
import {saveCourse,readCourse} from '../js/curriculum/store.js';
import {GUIDED_PATH,itemProgress,questionFor,COURSE_KEY} from '../js/curriculum/model.js';
import {saveGameReward,saveStep,readRewards} from '../js/rewards/store.js';
import {recordEar,readEar} from '../js/release/ear.js';
import {saveToolbox,readToolbox} from '../js/toolbox/store.js';
import {startSession,commitSession,readActive} from '../js/practice/store.js';
import {createSession,questionsFor} from '../js/practice/session.js';
import {defaultConfig} from '../js/practice/questions.js';
import {syncLearning,saveRating} from '../js/learning/store.js';
import {readActivity} from '../js/engagement/store.js';
import {collectActivity,summarizeActivity} from '../js/engagement/model.js';
globalThis.IDBKeyRange??={bound:(lo,hi)=>({lo,hi})};
const USER='12345678-1234-4234-8234-123456789abc',DAY=86400000,T0=Date.UTC(2027,0,4,12);
const ids=[...new Set(GUIDED_PATH.flatMap(l=>l.items))];
let serial=0;const uuid=()=>'00000000-0000-4000-8000-'+String(++serial).padStart(12,'0');
// Like IndexedDB: staged until complete, sorted keys, and writing transactions wait their turn.
function memoryDb(){
 let data=Object.fromEntries([...NAMES,'recovery'].map(n=>[n,new Map()])),turn=Promise.resolve();
 return {transaction(names,mode){
  let staged=null,pending=0,over=false,finish;const queue=[],tx={error:null},write=mode==='readwrite';
  const start=()=>{staged=Object.fromEntries(Object.entries(data).map(([n,m])=>[n,new Map(m)]));for(const f of queue.splice(0))f();end();};
  const when=f=>staged?f():queue.push(f);
  if(write){const before=turn;turn=new Promise(r=>{finish=r;});before.then(start);}else queueMicrotask(start);
  const end=()=>queueMicrotask(()=>{if(pending||over)return;over=true;if(write)data=staged;finish?.();tx.oncomplete?.();});
  tx.abort=()=>{over=true;finish?.();queueMicrotask(()=>tx.onabort?.());};
  tx.objectStore=n=>{
   assert([names].flat().includes(n));const keys=range=>[...staged[n].keys()].filter(k=>!range||k>=range.lo&&k<range.hi).sort();
   const ask=read=>{const r={};pending++;when(()=>queueMicrotask(()=>{if(over)return;r.result=read();r.onsuccess?.();pending--;end();}));return r;};
   return {get:k=>ask(()=>structuredClone(staged[n].get(k))),getAll:q=>ask(()=>keys(q).map(k=>structuredClone(staged[n].get(k)))),getAllKeys:q=>ask(()=>keys(q)),
    put(v,k){const c=structuredClone(v);when(()=>staged[n].set(k,c));},add(v,k){const c=structuredClone(v);when(()=>{assert(!staged[n].has(k),'duplicate key');staged[n].set(k,c);});},delete(k){when(()=>staged[n].delete(k));},clear(){when(()=>staged[n].clear());},
    openCursor(){const r={};let i=0,list;pending++;const tick=()=>queueMicrotask(()=>{if(over)return;list??=keys();const k=list[i++];r.result=k===undefined?null:{key:k,value:structuredClone(staged[n].get(k)),continue:tick};r.onsuccess?.();if(k===undefined){pending--;end();}});when(tick);return r;}};
  };
  return tx;
 }};
}
// The cloud row with the same compare-and-set as the database, plus connections that fail.
function server(){
 const s={row:null,late:[],faults:()=>null,writes:0,reads:0};
 const land=(data,acks,expected)=>{if((s.row?.revision??0)!==expected)return false;s.row=structuredClone({revision:expected+1,acks,data});return true;};
 const offline=()=>{throw new CloudError('offline','offline');};
 s.client=()=>({account:()=>({id:USER,email:'a@b.c'}),
  async head(){if(s.faults('head'))offline();return s.row&&{revision:s.row.revision,acks:structuredClone(s.row.acks)};},
  async read(){s.reads++;if(s.faults('read'))offline();return structuredClone(s.row);},
  async write(data,acks,expected){
   s.writes++;const f=s.faults('write');
   if(f==='lost')offline();
   if(f==='late'){s.late.push(()=>land(data,acks,expected));offline();}
   const ok=land(data,acks,expected);if(f==='unheard')offline();return ok;
  }});
 return s;
}
function device(cloud){const db=memoryDb();return {db,sync:(options={})=>syncOnce({db,cloud:cloud.client(),uuid,now:()=>T0,...options})};}
const shared=async d=>fingerprint(forCloud(await capture(d.db)));
const course=d=>readCourse(d.db);
async function act(d,id,at,right=true){
 const s=await course(d),p=itemProgress(s,id),q=questionFor(id,p,at);if(!q)return false;
 await saveCourse(d.db,q.stage==='discover'?{type:'introduce',id,at,elapsedMs:1000,expectedRevision:s.revision}:{type:right?'answer':'hint',id,...(right&&{answer:q.accepts[0]}),at,elapsedMs:1000,expectedRevision:s.revision});return true;
}
const learn=async(d,id,at)=>{for(let i=0;i<3;i++)await act(d,id,at+i*1000);};
const xp=async(d,now)=>{const r=await readActivity(d.db);return summarizeActivity({...collectActivity(r.sessions,r.ratings),courseDays:r.courseDays,course:r.course,rewards:r.rewards},now);};
async function quiz(d,at,answers,{finish=true}={}){
 const config={...defaultConfig(),topic:'notes',count:5};let s=createSession(config,serial+1,uuid(),new Date(at).toISOString());await startSession(d.db,s);return play(d,s,at,answers,finish);
}
async function play(d,s,at,answers,finish=true){
 for(let i=0;i<answers;i++){
  const q=questionsFor(s)[s.index];s=await commitSession(d.db,s.id,{type:'answer',response:q.correct,now:new Date(at+i*1000).toISOString(),elapsedMs:900,expectedRevision:s.revision});
  if(i<answers-1||finish)s=await commitSession(d.db,s.id,{type:'next',now:new Date(at+i*1000).toISOString(),expectedRevision:s.revision});
 }
 await syncLearning(d.db,{at});return s;
}

test('a fresh PC receives the phone’s progress, and an idle sync sends nothing',async()=>{
 const cloud=server(),phone=device(cloud),pc=device(cloud);
 await learn(phone,ids[0],T0);await quiz(phone,T0,5);await recordEar(phone.db,{id:uuid(),mode:'match',correct:1,answer:1,at:T0});
 assert.equal((await phone.sync()).status,'synced');assert((await pc.sync()).changed);
 assert.equal(await shared(pc),await shared(phone));assert.equal((await xp(pc,T0+5000)).level.xp,(await xp(phone,T0+5000)).level.xp);
 const {writes,reads}=cloud;for(const d of [phone,pc,phone])assert(!(await d.sync()).changed);assert.equal(cloud.writes,writes);assert.equal(cloud.reads,reads);
});
test('practice on both devices while apart adds up exactly',async()=>{
 const cloud=server(),phone=device(cloud),pc=device(cloud);
 await learn(phone,ids[0],T0);await phone.sync();await pc.sync();const before=(await xp(phone,T0+DAY)).level.xp;
 await learn(phone,ids[1],T0+60000);await learn(pc,ids[2],T0+61000);await saveGameReward(phone.db,{item:'name:1:1',amount:2},T0);await saveGameReward(pc.db,{item:'name:1:3',amount:2},T0);
 const gained=(await xp(phone,T0+DAY)).level.xp+(await xp(pc,T0+DAY)).level.xp-2*before;
 await phone.sync();await pc.sync();await phone.sync();
 assert.equal(await shared(phone),await shared(pc));const s=await course(pc);assert.equal(s.revision,9);assert.deepEqual(ids.slice(0,3).map(id=>s.items[id].stage),[3,3,3]);
 assert.equal((await xp(pc,T0+DAY)).level.xp,before+gained);
});
test('the same fact or daily bonus earned on both devices pays once',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);await learn(a,ids[0],T0);await a.sync();await b.sync();
 for(const d of [a,b])for(const s of ['learn','cards','game'])await saveStep(d.db,s,['learn','cards','game'],T0);
 const one=(await xp(a,T0+DAY)).level.xp;await a.sync();await b.sync();await a.sync();
 assert.equal((await xp(a,T0+DAY)).level.xp,one);assert.equal((await xp(b,T0+DAY)).level.xp,one);
});
test('a restored backup or a copied device joins without doubling anything',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);for(const id of ids.slice(0,4))await learn(a,id,T0);await quiz(a,T0,5);
 const copy=await capture(a.db);await restore(b.db,copy,fingerprint(await capture(b.db)));const was=(await xp(a,T0+DAY)).level.xp;
 await a.sync();await b.sync();await a.sync();assert.equal((await xp(b,T0+DAY)).level.xp,was);assert.equal((await course(b)).revision,12);
 await learn(a,ids[5],T0+5000);await a.sync();const newest=(await xp(a,T0+DAY)).level.xp;
 // An old backup restored while sync is on rejoins; it never winds the other device back.
 await restore(a.db,copy,fingerprint(await capture(a.db)));await a.sync();await b.sync();
 assert.equal((await xp(a,T0+DAY)).level.xp,newest);assert.equal(await shared(a),await shared(b));
});
test('devices that both had progress before sync keep both histories',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);await learn(a,ids[0],T0);await learn(b,ids[1],T0+DAY);await quiz(a,T0,5);await quiz(b,T0+DAY,5);
 const sum=(await xp(a,T0+2*DAY)).level.xp+(await xp(b,T0+2*DAY)).level.xp;await a.sync();await b.sync();await a.sync();
 assert.equal(await shared(a),await shared(b));const s=await xp(a,T0+2*DAY);assert.equal(s.level.xp,sum);assert.equal(s.stats.completed,2);
});
test('a fact slips only after a real miss; starting it over elsewhere never undoes it',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);await saveStep(a.db,'learn',['learn'],T0);await a.sync();await b.sync();
 await learn(a,ids[0],T0);await act(b,ids[0],T0+9000);await a.sync();await b.sync();await a.sync();assert.equal((await course(a)).items[ids[0]].stage,3);
 await act(a,ids[0],T0+2*DAY);await act(b,ids[0],T0+3*DAY,false);await a.sync();await b.sync();await a.sync();
 const p=(await course(a)).items[ids[0]];assert.equal(p.stage,1);assert.equal(p.misses,1);assert.equal(await shared(a),await shared(b));
});
test('a lost reply, a late arrival and a dropped connection never count twice',async()=>{
 for(const fault of ['unheard','late','lost']){
  const cloud=server(),a=device(cloud),b=device(cloud);await learn(a,ids[0],T0);await a.sync();await b.sync();
  await learn(a,ids[1],T0+5000);cloud.faults=op=>op==='write'?fault:null;await assert.rejects(a.sync(),/offline/);cloud.faults=()=>null;
  await learn(a,ids[2],T0+9000);
  // The late send lands just as the other device, or this one, syncs again.
  if(fault==='late')cloud.late.shift()();
  await learn(b,ids[3],T0+9000);await b.sync();await a.sync();await b.sync();
  assert.equal((await course(a)).revision,12,fault);assert.equal(await shared(a),await shared(b));
 }
 // Or lands between the check and the re-send.
 const cloud=server(),a=device(cloud);await learn(a,ids[0],T0);await a.sync();await learn(a,ids[1],T0);cloud.faults=op=>op==='write'?'late':null;await assert.rejects(a.sync());
 cloud.faults=op=>{if(op==='write'&&cloud.late.length)cloud.late.shift()();return null;};await a.sync();assert.equal((await course(a)).revision,6);assert.equal(fingerprint(cloud.row.data),await shared(a));
});
test('answers saved while a sync is running are kept',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);await learn(a,ids[0],T0);await a.sync();await b.sync();await learn(a,ids[1],T0);await a.sync();
 const slow=cloud.client(),client={...slow,async read(){const r=await slow.read();await learn(b,ids[2],T0);return r;},async write(...x){await learn(b,ids[3],T0);return slow.write(...x);}};
 await learn(b,ids[4],T0);await syncOnce({db:b.db,cloud:client,uuid,now:()=>T0});await b.sync();await a.sync();
 assert.equal((await course(a)).revision,15);assert.equal(await shared(a),await shared(b));
 // Between reading this device and saving the combined copy.
 await learn(a,ids[6],T0);await a.sync();const s=await syncOnce({db:b.db,cloud:cloud.client(),uuid,now:()=>T0,canApply:()=>{pendingWrite=recordEar(b.db,{id:uuid(),mode:'match',correct:1,answer:1,at:T0});return true;}});await pendingWrite;assert(s.changed);await b.sync();await a.sync();
 assert.equal((await course(a)).revision,18);assert.equal((await readEar(a.db)).attempts.length,1);assert.equal(await shared(a),await shared(b));
});
let pendingWrite;
test('an open activity is never changed underneath, but still sends its own answers',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);await learn(a,ids[0],T0);await a.sync();await b.sync();
 await learn(b,ids[1],T0);assert.equal((await b.sync({canApply:()=>false})).status,'synced');
 await learn(a,ids[2],T0);const before=fingerprint(await capture(a.db));assert.equal((await a.sync({canApply:()=>false})).status,'waiting');assert.equal(fingerprint(await capture(a.db)),before);
 await a.sync();await b.sync();assert.equal((await course(b)).revision,9);
});
test('one half-finished quiz moves between devices; a second is ended with its answers kept',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);const s=await quiz(a,T0,2);await a.sync();await b.sync();assert.equal((await readActive(b.db)).id,s.id);
 await play(b,await readActive(b.db),T0+10000,3);await b.sync();await a.sync();assert.equal(await readActive(a.db),null);assert.equal((await xp(a,T0+DAY)).stats.answered,5);
 const first=await quiz(a,T0+20000,2),second=await quiz(b,T0+30000,1);await a.sync();await b.sync();await a.sync();
 assert.equal((await readActive(a.db)).id,second.id);assert((await capture(a.db)).stores.sessions.some(([k,v])=>v.id===first.id&&v.phase==='ended'&&v.results.length===2));assert.equal((await xp(b,T0+DAY)).stats.answered,8);
 // The same quiz carried on in both places keeps one set of answers and a readable history.
 for(const d of [a,b])await play(d,await readActive(d.db),T0+40000+(d===a?0:500),d===a?4:2,false);
 await a.sync();await b.sync();await a.sync();assert.equal(await shared(a),await shared(b));await syncLearning(a.db);await readActivity(a.db);
});
test('old flashcard ratings from both devices survive, each once',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);await syncLearning(a.db,{starter:true,at:T0});await a.sync();await b.sync();
 const {cards}=await syncLearning(a.db);await saveRating(a.db,cards[0].key,'good',T0+1000,0);await saveRating(b.db,cards[0].key,'hard',T0+2000,0);await saveRating(b.db,cards[1].key,'easy',T0+2000,0);
 await a.sync();await b.sync();await a.sync();const r=await readActivity(a.db);assert.equal(r.ratings.length,3);const after=await syncLearning(a.db),c=after.cards.find(x=>x.key===cards[0].key);assert.equal(c.reviewCount,2);assert.equal(c.last,'hard');assert.equal(await shared(a),await shared(b));
});
test('saved exercises merge, deletions stick, and sound and theme stay with the device',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud),config={...defaultConfig(),topic:'notes',count:5};
 const add=async(d,id,name)=>saveToolbox(d.db,{type:'preset',id,name,config,expectedRevision:(await readToolbox(d.db)).state.revision}),one=uuid(),two=uuid(),three=uuid();
 await add(a,one,'One');await commit(a.db,{type:'setting',key:'silent',value:true});await commit(a.db,{type:'setting',key:'orientation',value:'left'});await a.sync();await b.sync();
 let s=(await readState(b.db)).settings;assert.equal(s.orientation,'left');assert.equal(s.silent,false);
 await add(a,two,'Two');await saveToolbox(b.db,{type:'delete',group:'presets',id:one,expectedRevision:(await readToolbox(b.db)).state.revision});await add(b,three,'Three');await commit(b.db,{type:'setting',key:'dailyMinutes',value:20});await commit(b.db,{type:'setting',key:'theme',value:'light'});
 await a.sync();await b.sync();await a.sync();assert.deepEqual((await readToolbox(a.db)).state.presets.map(p=>p.name).sort(),['Three','Two']);s=(await readState(a.db)).settings;assert.deepEqual([s.dailyMinutes,s.theme,s.silent],[20,'dark',true]);
});
test('a newer or damaged synced copy is refused and nothing here changes',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);await learn(a,ids[0],T0);await a.sync();cloud.row.data.stores.settings.push(['future:v1',{}]);cloud.row.revision++;
 await learn(b,ids[1],T0);const before=fingerprint(await capture(b.db)),row=structuredClone(cloud.row);await assert.rejects(b.sync(),/newer Overtone/);assert.equal(fingerprint(await capture(b.db)),before);assert.deepEqual(cloud.row,row);
});
test('hundreds of random practice, sync and failure orders always agree and never lose or double',async()=>{
 let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;},choose=a=>a[Math.floor(rnd()*a.length)];
 for(let round=0;round<30;round++){
  const cloud=server(),devices=Array.from({length:2+round%2},()=>device(cloud));let clock=T0+round*DAY,actions=0,ears=0,answers=0;
  // Devices start from one shared point, so totals can be checked exactly.
  await learn(devices[0],ids[0],clock);actions=3;for(const d of devices)await d.sync();
  for(let i=0;i<60;i++){
   const d=choose(devices),r=rnd();clock+=Math.floor(rnd()*6*3600000);
   if(r<.4){if(await act(d,choose(ids.slice(0,12)),clock,rnd()>.2))actions++;}
   else if(r<.5){await recordEar(d.db,{id:uuid(),mode:'match',correct:1,answer:0,at:clock});ears++;}
   else if(r<.6)await saveGameReward(d.db,{item:'name:1:'+Math.floor(rnd()*8),amount:2},clock);
   else if(r<.65&&!await readActive(d.db)){await quiz(d,clock,5);answers+=5;}
   else{
    if(cloud.late.length&&rnd()<.5)cloud.late.shift()();
    cloud.faults=op=>rnd()<.25?op==='write'?choose(['lost','late','unheard']):'down':null;
    const was=(await xp(d,clock)).level.xp;try{await d.sync();}catch(e){assert.equal(e.kind,'offline',e.stack);}
    assert((await xp(d,clock)).level.xp>=was,'XP never drops');
   }
  }
  cloud.faults=()=>null;for(const land of cloud.late)land();
  for(const d of [...devices,...devices])await d.sync();
  const prints=await Promise.all(devices.map(shared));assert(prints.every(p=>p===prints[0]),'round '+round);
  assert.equal((await course(devices[0])).revision,actions);assert.equal((await readEar(devices[1].db)).attempts.length,ears);assert.equal((await xp(devices[1],clock+60000)).stats.answered,answers);
  const bundle=await capture(devices[0].db);assert(validateBundle(bundle));await syncLearning(devices[0].db);
 }
});
test('merging is stable: either order gives equal progress, and repeating it changes nothing',async()=>{
 const cloud=server(),a=device(cloud),b=device(cloud);await learn(a,ids[0],T0);await learn(b,ids[0],T0+4000);await learn(b,ids[1],T0);await quiz(a,T0,3);await quiz(b,T0+500,5);
 const x=forCloud(await capture(a.db)),y=forCloud(await capture(b.db)),xy=mergeBundles(null,x,y),yx=mergeBundles(null,y,x),pickCourse=m=>m.stores.settings.find(([k])=>k===COURSE_KEY)[1];
 assert.deepEqual(pickCourse(xy),pickCourse(yx));assert.equal(fingerprint(mergeBundles(x,xy,x)),fingerprint(xy));assert.equal(fingerprint(mergeBundles(x,x,xy)),fingerprint(xy));
});

// --- Sign-in --------------------------------------------------------------------------------
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const reply=(status,body)=>({ok:status<400,status,json:async()=>body});
const session=n=>({user:{id:USER},access_token:'access-'+n,refresh_token:'refresh-'+n,expires_in:3600});
test('sign-in is remembered, renewed in time, and ends only when really refused',async()=>{
 const storage=memory(),calls=[];let clock=T0,n=1,mode='ok';
 const fetcher=async(url,o)=>{calls.push([url,o]);if(mode==='down')throw Error('offline');if(url.includes('grant_type=password'))return reply(200,session(1));if(url.includes('grant_type=refresh_token'))return mode==='refused'?reply(400,{}):mode==='broken'?reply(503,{}):reply(200,session(++n));return reply(200,[]);};
 const open=()=>createCloud({url:'https://foo.supabase.co',key:'sb_publishable_x'},{fetcher,storage,now:()=>clock});
 await assert.rejects(open().head(),e=>e.kind==='auth');await open().signIn('a@b.c','secret password');assert(!storage.getItem(SIGNIN_KEY).includes('secret password'));
 const again=open();assert.equal(again.account().email,'a@b.c');await again.head();assert.equal(calls.at(-1)[1].headers.Authorization,'Bearer access-1');
 clock+=3600000;await again.head();assert.equal(calls.at(-1)[1].headers.Authorization,'Bearer access-2');assert(JSON.parse(storage.getItem(SIGNIN_KEY)).refresh==='refresh-2');
 clock+=3600000;for(const m of ['down','broken']){mode=m;await assert.rejects(again.head());assert(again.account(),m);}
 mode='refused';await assert.rejects(again.head(),e=>e.kind==='auth');assert.equal(again.account(),null);
});
test('the app ships a public key only, and sync keeps quiet about its own writes',async()=>{
 configuration(PROJECT.url,PROJECT.key);let heard=0;onWrite(()=>heard++);const d=device(server());await learn(d,ids[0],T0);assert.equal(heard,3);await d.sync();assert.equal(heard,3);onWrite(()=>{});
});
