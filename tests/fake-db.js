// Minimal transactional settings store: `saved` is the course, `rows` holds every other key.
import {COURSE_KEY} from '../js/curriculum/model.js';
export function fakeDb(initial,extra={}){
 let rows={...extra,...(initial===undefined?{}:{[COURSE_KEY]:initial})};
 return {get saved(){return rows[COURSE_KEY];},get rows(){return rows;},transaction(stores,mode){
  const staged={...rows};let aborted=false,pending=0;
  const tx={abort(){aborted=true;queueMicrotask(()=>tx.onabort?.());},objectStore(){return {
   get(key){const req={};pending++;queueMicrotask(()=>{if(aborted)return;req.result=structuredClone(staged[key]);req.onsuccess?.();if(--pending===0&&!aborted){if(mode==='readwrite')rows=staged;tx.oncomplete?.();}});return req;},
   put(value,key){staged[key]=structuredClone(value);}
  };}};
  return tx;
 }};
}
