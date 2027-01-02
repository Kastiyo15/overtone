import {COURSE_KEY,validCourse,courseSummary} from '../curriculum/model.js';
import {transact} from '../storage.js';
import {validState} from '../model.js';
import {TOOLBOX_KEY,validToolbox} from '../toolbox/model.js';
import {validSession} from '../practice/session.js';
import {validLearning,validCard,validReviewEvent} from '../learning/model.js';
import {EAR_KEY,validEar} from './ear.js';
import {REWARDS_KEY,validRewards} from '../rewards/model.js';
export const SYNC_KEY='sync:v1';
export const LIMIT=20*1024*1024, NAMES=['settings','sessions','attempts','reviews'];
const validators={profile:validState,[TOOLBOX_KEY]:validToolbox,[EAR_KEY]:validEar,[COURSE_KEY]:validCourse,[REWARDS_KEY]:validRewards};
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export function stable(v){return Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);}
export const fingerprint=b=>stable(Object.fromEntries(NAMES.map(n=>[n,[...b.stores[n]].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)])));
export function validateBundle(b){
 try{
  if(!exact(b,['appId','kind','schemaVersion','exportedAt','stores'])||b.appId!=='overtone'||b.kind!=='overtone-full'||b.schemaVersion!==1||typeof b.exportedAt!=='string'||!Number.isFinite(Date.parse(b.exportedAt))||!exact(b.stores,NAMES)||new TextEncoder().encode(JSON.stringify(b)).length>LIMIT)return false;
  const maps={};for(const name of NAMES){const rows=b.stores[name];if(!Array.isArray(rows)||rows.some(r=>!Array.isArray(r)||r.length!==2||typeof r[0]!=='string'))return false;maps[name]=new Map(rows);if(maps[name].size!==rows.length)return false;}
  for(const [k,v] of maps.settings)if(!Object.hasOwn(validators,k)||!validators[k](v))return false;
  const sessions=new Map(),attempts=new Map(),cards=new Map(),events=[];
  for(const [k,s] of maps.sessions){if(!validSession(s)||sessions.has(s.id)||k!==(['complete','ended'].includes(s.phase)?'history:'+s.endedAt+':'+s.id:'active'))return false;sessions.set(s.id,s);for(const a of s.results)attempts.set(a.id,a);}
  if(attempts.size!==maps.attempts.size)return false;for(const [k,a] of maps.attempts)if(!attempts.has(k)||stable(a)!==stable(attempts.get(k)))return false;
  let meta;for(const [k,v] of maps.reviews){if(k==='learning:v1'){if(!validLearning(v))return false;meta=v;}else if(k.startsWith('card:')){if(!validCard(v)||k!=='card:'+v.key)return false;cards.set(v.key,v);}else if(k.startsWith('rating:')){if(!validReviewEvent(v)||k!=='rating:'+JSON.stringify([v.cardKey,v.cardRevision]))return false;events.push(v);}else return false;}
  if(!meta&&(cards.size||events.length))return false;
  if(meta&&Object.entries(meta.sources).some(([id,n])=>!sessions.has(id)||sessions.get(id).results.length<n))return false;
  return events.every(e=>cards.has(e.cardKey)&&cards.get(e.cardKey).topic===e.topic&&cards.get(e.cardKey).revision>=e.cardRevision);
 }catch{return false;}
}
export function makeBundle(stores){const b={appId:'overtone',kind:'overtone-full',schemaVersion:1,exportedAt:new Date().toISOString(),stores};if(!validateBundle(b))throw Error('Full backup is invalid, too large, or from a newer version. No data changed.');return b;}
export function parseBundle(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>LIMIT)throw Error('Backup exceeds 20 MB.');let b;try{b=JSON.parse(raw);}catch{throw Error('Backup is not valid JSON.');}if(!validateBundle(b))throw Error('Invalid or unsupported Overtone full backup.');return b;}
export function summary(b){return b.stores.sessions.length+' practice sessions · '+b.stores.attempts.length+' answers · '+b.stores.reviews.filter(r=>r[0].startsWith('card:')).length+' flashcards · '+(b.stores.settings.find(r=>r[0]===EAR_KEY)?.[1].attempts.length??0)+' listening attempts · '+(b.stores.settings.find(r=>r[0]===COURSE_KEY)?courseSummary(b.stores.settings.find(r=>r[0]===COURSE_KEY)[1]).learned:0)+' learned facts';}
export function gather(tx,done,fail){const stores={};let remaining=NAMES.length;for(const n of NAMES){const rows=[],r=tx.objectStore(n).openCursor();r.onsuccess=()=>{try{const c=r.result;if(c){rows.push([c.key,c.value]);c.continue();return;}stores[n]=rows;if(--remaining===0)done(makeBundle(stores));}catch(e){fail(e);}};}}
export function capture(db){return transact(db,NAMES,'readonly',gather);}
export function recovery(db){return transact(db,['recovery'],'readonly',(tx,done,fail)=>{const r=tx.objectStore('recovery').get('full:v1');r.onsuccess=()=>{if(!r.result)return done(null);validateBundle(r.result)?done(r.result):fail(Error('Recovery copy is invalid.'));};});}
export function restore(db,b,expected){if(!validateBundle(b))return Promise.reject(Error('Invalid backup.'));return transact(db,[...NAMES,'recovery'],'readwrite',(tx,done,fail)=>gather(tx,current=>{try{if(fingerprint(current)!==expected)throw Error('Local data changed since preview. Check again.');const safe=tx.objectStore('recovery');safe.put(current,'full:v1');
  // Restored data has no agreed sync point, so the next sync joins it with the synced copy again.
  safe.delete(SYNC_KEY);for(const n of NAMES){const s=tx.objectStore(n);s.clear();for(const [k,v] of b.stores[n])s.put(v,k);}done(true);}catch(e){fail(e);}},fail));}
