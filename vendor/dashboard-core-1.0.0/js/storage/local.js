import {isId,shape,parseBounded,bytes} from '../platform/contracts.js';
export function appKey(appId,purpose,major=1) {
  if(!isId(appId)||!isId(purpose)||!Number.isSafeInteger(major)||major<1) throw new TypeError('Invalid storage namespace');
  return `myspace.app.${appId}.${purpose}.v${major}`;
}
const err = reason=>({ok:false,reason});
const access = store => typeof store==='function'?store():store;
// For small JSON preferences; no implicit default, no silent overwrite, no cross-app clearing.
export function createLocalStore({appId,purpose,major=1,storage=()=>globalThis.localStorage,validate=()=>true,maxBytes=32768}={}) {
  const key=appKey(appId,purpose,major);
  function read() {
    try {
      const raw=access(storage).getItem(key);
      if(raw===null)return {ok:true,missing:true};
      const r=parseBounded(raw,maxBytes);
      if(!r.ok)return r;
      if(!shape(r.value,['schemaVersion','data'])||!Number.isSafeInteger(r.value.schemaVersion))return err('invalid-envelope');
      if(r.value.schemaVersion!==major)return err('unsupported-version');
      if(!validate(r.value.data))return err('invalid-data');
      return {ok:true,missing:false,value:r.value.data,raw};
    } catch {return err('storage-unavailable');}
  }
  function write(value,{expectedRaw}={}) {
    try {
      if(!validate(value))return err('invalid-data');
      const json=JSON.stringify({schemaVersion:major,data:value});
      if(bytes(json)>maxBytes)return err('size-limit');
      const decoded=JSON.parse(json);
      if(!Object.hasOwn(decoded,'data')||!validate(decoded.data))return err('invalid-data');
      const before=read();
      if(!before.ok)return before;
      if(expectedRaw!==undefined && (before.raw??null)!==expectedRaw)return err('conflict');
      access(storage).setItem(key,json);
      return {ok:true,raw:json};
    } catch(e){return err(e?.name==='QuotaExceededError'?'quota':'write-failed');}
  }
  function remove({expectedRaw}={}) {
    try {
      const before=read();
      if(!before.ok)return before;
      if(expectedRaw!==undefined&&(before.raw??null)!==expectedRaw)return err('conflict');
      access(storage).removeItem(key);return {ok:true};
    } catch{return err('remove-failed');}
  }
  return Object.freeze({key,read,write,remove});
}
// Web Locks is the safe localStorage read-modify-write option. No unsafe lease fallback.
export async function withAppLock(appId,purpose,fn,{locks=globalThis.navigator?.locks}={}) {
  if(!isId(appId)||!isId(purpose)||typeof fn!=='function') throw new TypeError('Invalid lock');
  if(!locks?.request)return err('coordination-unavailable');
  return locks.request(`myspace-app-${appId}-${purpose}`,{mode:'exclusive'},async lock=>lock?fn():err('coordination-unavailable'));
}
