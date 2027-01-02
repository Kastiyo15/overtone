// Combines the progress of two devices. Pure: no DOM, storage, network or clock.
// `base` is the copy both devices last agreed on, so only what each side added since then is
// counted. Without one (a device joining for the first time) shared history can't be told from
// separate history, so totals take the larger side instead of a sum: never counted twice.
import {blank,defaults} from '../model.js';
import {TOOLBOX_KEY} from '../toolbox/model.js';
import {EAR_KEY} from '../release/ear.js';
import {COURSE_KEY} from '../curriculum/model.js';
import {REWARDS_KEY,XP,GAME_DAY_CAP,PAST_DAY_ACTIONS,mergeBests} from '../rewards/model.js';
import {stable,fingerprint,validateBundle} from '../release/backup.js';
import {cardSpec,evidenceFor,freshCard,recordPractice,validCard} from '../learning/model.js';
import {questionsFor} from '../practice/session.js';
const same=(a,b)=>stable(a)===stable(b);
const union=(a,b)=>[...new Set([...a,...b])];
const byText=(a,b)=>a<b?-1:a>b?1:0;
const byKey=rows=>[...rows].sort((a,b)=>byText(a[0],b[0]));
const keysOf=(...objects)=>union(objects.flatMap(o=>Object.keys(o||{})),[]);
// Unchanged on one side: the other side's value stands. Otherwise `both` decides.
function pick(base,a,b,both){
 if(same(a,b))return a;
 if(base!==undefined){if(same(a,base))return b;if(same(b,base))return a;}
 else{if(a===undefined)return b;if(b===undefined)return a;}
 return both(a,b);
}
const total=(base,a,b,joining)=>joining?Math.max(a,b):Math.max(a,b,a+b-base);

// --- Lessons -------------------------------------------------------------------------------
const NO_ITEM={stage:0,attempts:0,correct:0,misses:0,reviews:0,lastAt:0,dueAt:0};
function mergeItem(base,a,b,joining){
 const from=base||NO_ITEM,[late,early]=a.lastAt>b.lastAt||a.lastAt===b.lastAt&&stable(a)>stable(b)?[a,b]:[b,a];
 // A known fact missed more recently really did slip. Otherwise keep the further progress.
 const slipped=from.stage>=3&&late.misses>from.misses;
 const lead=slipped||(late.stage-early.stage||late.reviews-early.reviews)>=0?late:early;
 const correct=total(from.correct,a.correct,b.correct,joining),misses=total(from.misses,a.misses,b.misses,joining);
 return {stage:lead.stage,attempts:correct+misses,correct,misses,reviews:lead.reviews,lastAt:lead.lastAt,dueAt:lead.dueAt};
}
function mergeCourse(base,a,b,joining){
 const items={},days={},zero={ms:0,actions:0};
 for(const id of keysOf(a.items,b.items))items[id]=pick(base?.items[id],a.items[id],b.items[id],(x,y)=>mergeItem(base?.items[id],x,y,joining));
 for(const key of keysOf(a.days,b.days)){
  // Equal totals can still be separate practice, so days are always added up, never matched.
  const from=base?.days[key]||zero,x=a.days[key]||zero,y=b.days[key]||zero;
  days[key]={ms:total(from.ms,x.ms,y.ms,joining),actions:total(from.actions,x.actions,y.actions,joining)};
 }
 return {schemaVersion:1,revision:Object.values(days).reduce((n,d)=>n+d.actions,0),items,days};
}

// --- XP ------------------------------------------------------------------------------------
// Finished-round XP sits outside the daily game cap, so it is totalled with lessons.
const step=mark=>mark.startsWith('p:step:'),game=mark=>mark.startsWith('p:')&&!step(mark)&&!mark.startsWith('p:round:');
// The least each mark can have paid. Used only where both devices earned the same mark.
const LEAST={'p:hunt':XP.hunt,'p:build':XP.shape,'p:closest':XP.shape,'p:best':XP.best,'p:guitar':XP.guitar,'p:round':XP.round};
function least(mark){
 if(mark==='p:step:bonus')return XP.day;if(step(mark))return 0;
 if(mark.startsWith('g:'))return XP.guided;if(mark.startsWith('r:'))return XP.recallShown;
 return LEAST[mark.split(':').slice(0,2).join(':')]??XP.name;
}
const worth=(marks,kind)=>marks.filter(m=>game(m)===kind).reduce((n,m)=>n+least(m),0);
function mergeDay(base,a,b,joining){
 const from=base||{xp:0,games:0,done:[],shown:[]},learn=d=>d.xp-d.games;
 const shared=a.done.filter(m=>b.done.includes(m)&&!from.done.includes(m));
 let games,lessons;
 if(joining&&shared.some(m=>!step(m))){
  // Probably one history copied between devices: take the larger, plus marks only the other has.
  const [big,small]=a.xp>b.xp||a.xp===b.xp&&stable(a)>stable(b)?[a,b]:[b,a],extra=small.done.filter(m=>!big.done.includes(m));
  games=big.games+worth(extra,true);lessons=learn(big)+worth(extra,false);
 }else{
  games=a.games+b.games-from.games-worth(shared,true);lessons=learn(a)+learn(b)-learn(from)-worth(shared,false);
 }
 games=Math.max(a.games,b.games,Math.min(GAME_DAY_CAP,games));lessons=Math.max(learn(a),learn(b),lessons);
 return {xp:games+lessons,games,done:union(a.done,b.done),shown:union(a.shown,b.shown)};
}
function mergeRewards(base,a,b,courseA,courseB,joining){
 // Lesson days from before a device had XP count towards streaks only if they precede `since`.
 const old=(r,course)=>Object.entries(course?.days||{}).some(([key,d])=>key<r.since&&d.actions>=PAST_DAY_ACTIONS);
 const needs=[[a,courseA],[b,courseB]].filter(([r,c])=>old(r,c)).map(([r])=>r.since).sort();
 const days={};for(const key of keysOf(a.days,b.days))days[key]=pick(base?.days[key],a.days[key],b.days[key],(x,y)=>mergeDay(base?.days[key],x,y,joining));
 return {schemaVersion:1,since:needs.at(-1)??[a.since,b.since].sort()[0],start:Math.max(a.start,b.start),days,bests:mergeBests(a.bests,b.bests)};
}

// --- Saved exercises, listening and preferences --------------------------------------------
function mergeList(base,a,b,both=(x,y)=>x){
 const find=(list,id)=>list?.find(x=>x.id===id),out=[];
 for(const id of union(a.map(x=>x.id),b.map(x=>x.id))){
  const old=find(base,id),x=find(a,id),y=find(b,id);
  // Removed on one side: gone, unless the other side has changed it since.
  if(old&&(!x||!y)){if(!same(x||y,old))out.push(x||y);continue;}
  out.push(pick(old,x,y,(p,q)=>both(p,q,old)));
 }
 return out;
}
const mergeKeys=(base,a,b)=>union(a,b).filter(k=>!base?.includes(k)||a.includes(k)&&b.includes(k));
function mergeToolbox(base,a,b){
 const list=(name,both)=>mergeList(base?.[name],a[name],b[name],both);
 return {schemaVersion:1,revision:Math.max(a.revision,b.revision)+1,presets:list('presets'),routines:list('routines'),
  collections:list('collections',(x,y,old)=>({...x,name:pick(old?.name,x.name,y.name,n=>n),keys:mergeKeys(old?.keys,x.keys,y.keys)})),
  run:pick(base?base.run:undefined,a.run,b.run,(x,y)=>x||y)};
}
function mergeEar(a,b){
 const seen=new Map([...a.attempts,...b.attempts].map(x=>[x.id,x]));
 return {schemaVersion:1,attempts:[...seen.values()].sort((x,y)=>x.at-y.at||byText(x.id,y.id))};
}
// Sound and theme belong to the device: silent on the train, loud at the desk.
const DEVICE_ONLY=['theme','silent'];
function mergeProfile(base,mine,theirs,joining){
 const settings={},plain=defaults();
 for(const key of Object.keys(plain)){const from=joining?plain[key]:base?.settings[key];settings[key]=pick(from,mine.settings[key],theirs.settings[key],(x,y)=>joining?y:x);}
 return {...blank(),settings};
}
export function forCloud(bundle){
 const plain=defaults(),profile=bundle.stores.settings.find(([k])=>k==='profile')?.[1]||blank();
 const shared={...blank(),settings:{...profile.settings,...Object.fromEntries(DEVICE_ONLY.map(k=>[k,plain[k]]))}};
 return {...bundle,stores:{...bundle.stores,settings:[...bundle.stores.settings.filter(([k])=>k!=='profile'),['profile',shared]]}};
}
export function forDevice(bundle,local){
 const current=local.stores.settings.find(([k])=>k==='profile')?.[1],own=current||blank(),shared=bundle.stores.settings.find(([k])=>k==='profile')?.[1]||blank();
 const settings={...shared.settings,...Object.fromEntries(DEVICE_ONLY.map(k=>[k,own.settings[k]]))},rest=bundle.stores.settings.filter(([k])=>k!=='profile');
 const profile=same(settings,own.settings)?current:{...own,revision:own.revision+1,settings};
 return {...bundle,stores:{...bundle.stores,settings:profile?[...rest,['profile',profile]]:rest}};
}

// --- Quizzes, and the quiz history worked out from them ------------------------------------
const finished=s=>['complete','ended'].includes(s.phase);
const lastTouched=s=>s.results.at(-1)?.answeredAt??s.startedAt;
const sessionKey=s=>finished(s)?'history:'+s.endedAt+':'+s.id:'active';
function furthest(a,b){
 const order=b.results.length-a.results.length||Number(finished(b))-Number(finished(a))||b.revision-a.revision||byText(stable(a),stable(b));
 return order<=0?a:b;
}
const isPrefix=(a,b)=>a.results.every((r,i)=>i>=b.results.length||same(r,b.results[i]));
function mergeSessions(base,a,b){
 const index=rows=>new Map((rows||[]).map(([,s])=>[s.id,s])),A=index(a),B=index(b),O=index(base);let split=false;
 const list=union([...A.keys()],[...B.keys()]).map(id=>{
  const x=A.get(id),y=B.get(id);if(!x||!y)return x||y;
  if(!isPrefix(x,y))split=true;
  return pick(O.get(id),x,y,furthest);
 });
 // Only one quiz can be open. The older one is ended with every answer kept.
 const open=list.filter(s=>!finished(s)).sort((x,y)=>Date.parse(lastTouched(y))-Date.parse(lastTouched(x))||byText(x.id,y.id));
 const sessions=list.map(s=>open.indexOf(s)>0?{...s,revision:s.revision+1,phase:'ended',endedAt:lastTouched(s)}:s);
 return {sessions,split};
}
const ratingId=e=>JSON.stringify([e.cardKey,e.ratedAt,e.rating]);
const ratingKey=e=>'rating:'+JSON.stringify([e.cardKey,e.cardRevision]);
function readReviews(rows){
 const out={meta:undefined,cards:new Map(),ratings:new Map()};
 for(const [key,v] of rows||[]){if(key==='learning:v1')out.meta=v;else if(key.startsWith('card:'))out.cards.set(v.key,v);else out.ratings.set(ratingId(v),v);}
 return out;
}
function mergeReviews(baseRows,aRows,bRows,sessions,split){
 const o=readReviews(baseRows),a=readReviews(aRows),b=readReviews(bRows);
 if(!a.meta)return bRows;if(!b.meta)return aRows;
 const sources={};for(const s of sessions){const n=Math.min(s.results.length,Math.max(a.meta.sources[s.id]??0,b.meta.sources[s.id]??0));if(a.meta.sources[s.id]!==undefined||b.meta.sources[s.id]!==undefined)sources[s.id]=n;}
 // Every answer already counted, rebuilt from the quizzes themselves.
 let answers=null;
 const counted=()=>answers??=sessions.flatMap(s=>{const n=sources[s.id]??0;if(!n)return [];const qs=questionsFor(s);return s.results.slice(0,n).map((r,i)=>({id:r.id,topic:qs[i].topic,spec:cardSpec(qs[i],s.config),e:evidenceFor(qs[i],s,r)}));}).sort((x,y)=>x.e.at-y.e.at||byText(x.id,y.id));
 const ratings=new Map();
 for(const e of [...new Map([...b.ratings,...a.ratings]).values()].sort((x,y)=>x.cardRevision-y.cardRevision||x.ratedAt-y.ratedAt||byText(ratingId(x),ratingId(y)))){let n=e.cardRevision;while(ratings.has(ratingKey({...e,cardRevision:n})))n++;const kept={...e,cardRevision:n};ratings.set(ratingKey(kept),kept);}
 const highest=new Map(),rated=new Map();for(const e of ratings.values()){highest.set(e.cardKey,Math.max(highest.get(e.cardKey)??0,e.cardRevision));if(!rated.has(e.cardKey))rated.set(e.cardKey,[]);rated.get(e.cardKey).push(e);}
 function replay(x,y){
  const either=x||y,events=[...counted().filter(v=>v.spec.key===either.key).map(v=>({at:v.e.at,practice:v.e})),...(rated.get(either.key)||[]).map(e=>({at:e.ratedAt,rating:e}))].sort((p,q)=>p.at-q.at);
  const {key,topic,prompt,context,answer,explanation}=either,born=Math.min(...[x,y].filter(Boolean).map(c=>c.updatedAt),events[0]?.at??Infinity);
  let c=freshCard({key,topic,prompt,context,answer,explanation},born);
  for(const {practice,rating} of events){
   if(practice){c=recordPractice(c,practice);continue;}
   c={...c,revision:c.revision+1,reviewCount:c.reviewCount+1,lapses:c.lapses+(rating.rating==='again'?1:0),...(rating.ratedAt>=c.updatedAt&&{updatedAt:rating.ratedAt,intervalMs:rating.intervalMs,dueAt:rating.dueAt,last:rating.rating})};
  }
  return {...c,revision:Math.max(c.revision,x?.revision??0,y?.revision??0)};
 }
 const cards=union([...a.cards.keys()],[...b.cards.keys()]).map(key=>{
  const x=a.cards.get(key),y=b.cards.get(key);let c=split?replay(x,y):pick(o.cards.get(key),x,y,replay);
  if(c.revision<(highest.get(key)??0))c={...c,revision:highest.get(key)};
  if(!validCard(c))throw Error('Quiz history could not be combined.');return ['card:'+key,c];
 });
 let topics;
 if(!split&&o.meta&&same(a.meta.topics,o.meta.topics))topics=b.meta.topics;
 else if(!split&&(same(a.meta.topics,b.meta.topics)||o.meta&&same(b.meta.topics,o.meta.topics)))topics=a.meta.topics;
 else{topics=Object.fromEntries(Object.keys(a.meta.topics).map(t=>[t,{total:0,recent:[]}]));for(const v of counted()){const t=topics[v.topic];t.total++;t.recent=[...t.recent,v.e].slice(-20);}}
 return [['learning:v1',{schemaVersion:1,revision:Math.max(a.meta.revision,b.meta.revision)+1,starter:a.meta.starter||b.meta.starter,sources,topics}],...cards,...ratings];
}

// `mine` is this device, `theirs` the synced copy, `base` their last agreed copy or null.
export function mergeBundles(base,mine,theirs){
 const a=fingerprint(mine),b=fingerprint(theirs);
 if(a===b)return mine;
 if(base){const old=fingerprint(base);if(old===a)return theirs;if(old===b)return mine;}
 const joining=!base,get=(bundle,key)=>bundle?.stores.settings.find(([k])=>k===key)?.[1],settings=[];
 const put=(key,both)=>{const x=get(mine,key),y=get(theirs,key),v=x===undefined||y===undefined?x??y:pick(get(base,key),x,y,both);if(v!==undefined)settings.push([key,v]);};
 put('profile',(x,y)=>mergeProfile(get(base,'profile'),x,y,joining));
 put(COURSE_KEY,(x,y)=>mergeCourse(get(base,COURSE_KEY),x,y,joining));
 put(REWARDS_KEY,(x,y)=>mergeRewards(get(base,REWARDS_KEY),x,y,get(mine,COURSE_KEY),get(theirs,COURSE_KEY),joining));
 put(TOOLBOX_KEY,(x,y)=>mergeToolbox(get(base,TOOLBOX_KEY),x,y));
 put(EAR_KEY,mergeEar);
 const {sessions,split}=mergeSessions(base?.stores.sessions,mine.stores.sessions,theirs.stores.sessions);
 const reviews=pick(base&&byKey(base.stores.reviews),byKey(mine.stores.reviews),byKey(theirs.stores.reviews),(x,y)=>mergeReviews(base?.stores.reviews,x,y,sessions,split));
 const merged={...mine,stores:{settings,sessions:byKey(sessions.map(s=>[sessionKey(s),s])),attempts:sessions.flatMap(s=>s.results.map(r=>[r.id,r])),reviews:byKey(reviews)}};
 if(!validateBundle(merged))throw Error('The two copies could not be combined safely. Nothing was changed.');
 return merged;
}
