import {isId,shape,parseBounded,bytes,dateUtc} from '../platform/contracts.js';
// Only caller-selected, redacted data. The core cannot infer which arbitrary fields are secrets.
export function createBackup({appId,schemaVersion,data,select,validate,now=new Date(),maxBytes=2*1024*1024}) {
  if(!isId(appId)||!Number.isSafeInteger(schemaVersion)||schemaVersion<1||typeof select!=='function'||typeof validate!=='function')throw new TypeError('Invalid backup configuration');
  const picked=select(data);
  if(!validate(picked)) throw new Error('Invalid backup data');
  const raw=JSON.stringify({appId,schemaVersion,exportedAt:now.toISOString(),data:picked});
  if(bytes(raw)>maxBytes)throw new Error('Backup too large');
  const result=previewBackup(raw,{appId,schemaVersion,validate,maxBytes});
  if(!result.ok)throw new Error('Invalid backup data');
  return raw;
}
// Preview only. No writes, upload or replacement. Caller owns confirmation, snapshot and atomic restore.
export function previewBackup(raw,{appId,schemaVersion,validate,maxBytes=2*1024*1024}) {
  const r=parseBounded(raw,maxBytes);if(!r.ok)return r;
  const e=r.value;
  if(!shape(e,['appId','schemaVersion','exportedAt','data'])||e.appId!==appId||!Number.isFinite(dateUtc(e.exportedAt)))return {ok:false,reason:'invalid-envelope'};
  if(e.schemaVersion!==schemaVersion)return {ok:false,reason:'unsupported-version'};
  try{if(!validate(e.data))return {ok:false,reason:'invalid-data'};}catch{return {ok:false,reason:'invalid-data'};}
  return {ok:true,value:e.data,exportedAt:e.exportedAt};
}
