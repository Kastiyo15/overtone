import {transact} from '../storage.js';
import {validSession,questionsFor} from '../practice/session.js';
import {blankLearning,validLearning,validCard,cardSpec,freshCard,evidenceFor,recordPractice,addEvidence,gradeCard,starterSpecs,reviewEvent,validReviewEvent} from './model.js';
const META='learning:v1',cardKey=k=>'card:'+k,eventKey=e=>'rating:'+JSON.stringify([e.cardKey,e.cardRevision]);
const invalid=()=>Error('Learning data is unreadable or from a newer version. Nothing was overwritten.');
// A rebuildable projection from authoritative GTR-5 sessions. Existing attempts are never rewritten.
// Individual card records and source watermarks are committed atomically.
export function syncLearning(db,{starter=false,at=Date.now()}={}){
 return transact(db,['sessions','reviews'],'readwrite',(tx,done,fail)=>{
  const sessions=tx.objectStore('sessions'),reviews=tx.objectStore('reviews');
  const sr=sessions.getAll(),rr=reviews.getAll(),kr=reviews.getAllKeys();let ready=0;
  function finish(){
   if(++ready!==3)return;
   try{
    const records=new Map(kr.result.map((k,i)=>[k,rr.result[i]]));
    let meta=records.has(META)?records.get(META):blankLearning();
    if(!validLearning(meta))throw invalid();
    const cards=new Map(),events=[];
    for(const [k,value] of records){
     if(k===META)continue;
     if(typeof k==='string'&&k.startsWith('rating:')){if(!validReviewEvent(value)||k!==eventKey(value))throw invalid();events.push(value);continue;}
     if(typeof k!=='string'||!k.startsWith('card:')||!validCard(value)||k!==cardKey(value.key))throw invalid();cards.set(value.key,value);
    }
    if(!records.has(META)&&(cards.size||events.length))throw invalid();
    if(events.some(e=>{const c=cards.get(e.cardKey);return !c||c.topic!==e.topic||c.revision<e.cardRevision;}))throw invalid();
    const pending=[],seen=new Set(),changed=new Set();let dirty=!records.has(META);
    for(const s of sr.result){
     if(!s||s.schemaVersion!==1||s.generatorVersion!==1||typeof s.id!=='string'||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(s.id)||seen.has(s.id))throw invalid();seen.add(s.id);
     const cursor=Object.hasOwn(meta.sources,s.id)?meta.sources[s.id]:0;
     if(!Array.isArray(s.results)||s.results.length>20||cursor>s.results.length)throw invalid();
     if(cursor===s.results.length)continue;
     if(!validSession(s))throw invalid();
     const qs=questionsFor(s);
     for(let i=cursor;i<s.results.length;i++){const a=s.results[i],q=qs[i],spec=cardSpec(q,s.config),e=evidenceFor(q,s,a);pending.push({spec,e,id:a.id});}
     meta.sources[s.id]=s.results.length;dirty=true;
    }
    if(Object.keys(meta.sources).some(id=>!seen.has(id)))throw invalid();
    pending.sort((a,b)=>a.e.at-b.e.at||a.id.localeCompare(b.id));
    for(const {spec,e} of pending){
     const c=cards.get(spec.key)||freshCard(spec,e.at),next=recordPractice(c,e);
     cards.set(spec.key,next);changed.add(spec.key);addEvidence(meta,spec.topic,e);
    }
    if(starter&&!meta.starter){
     for(const spec of starterSpecs())if(!cards.has(spec.key)){cards.set(spec.key,freshCard(spec,at));changed.add(spec.key);}
     meta.starter=true;dirty=true;
    }
    if(dirty){
     meta.revision++;
     if(!validLearning(meta))throw invalid();
     for(const k of changed){const c=cards.get(k);if(!validCard(c))throw invalid();reviews.put(c,cardKey(k));}
     reviews.put(meta,META);
    }
    done({meta,cards:[...cards.values()].sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0)});
   }catch(e){fail(e);}
  }
  sr.onsuccess=rr.onsuccess=kr.onsuccess=finish;
 });
}
export function saveRating(db,key,rating,at,revision,elapsedMs=0){
 return transact(db,['reviews'],'readwrite',(tx,done,fail)=>{
  const store=tx.objectStore('reviews'),request=store.get(cardKey(key));
  request.onsuccess=()=>{try{
   if(!validCard(request.result))throw invalid();
   const next=gradeCard(request.result,rating,at,revision);
   const event=reviewEvent(request.result,next,rating,at,elapsedMs);store.add(event,eventKey(event));store.put(next,cardKey(key));done(next);
  }catch(e){fail(e);}};
 });
}
