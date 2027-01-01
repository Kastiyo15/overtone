import {transact} from '../storage.js';
import {COURSE_KEY,blankCourse,validCourse,applyCourse} from './model.js';
const checked=v=>{if(v===undefined)return blankCourse();if(!validCourse(v))throw Error('Saved curriculum data is unreadable or newer. Nothing was overwritten.');return v;};
export function readCourse(db){return transact(db,['settings'],'readonly',(tx,done,fail)=>{const r=tx.objectStore('settings').get(COURSE_KEY);r.onsuccess=()=>{try{done(checked(r.result));}catch(e){fail(e);}};});}
export function saveCourse(db,action){return transact(db,['settings'],'readwrite',(tx,done,fail)=>{const store=tx.objectStore('settings'),r=store.get(COURSE_KEY);r.onsuccess=()=>{try{const next=applyCourse(checked(r.result),action);store.put(next,COURSE_KEY);done(next);}catch(e){fail(e);}};});}
