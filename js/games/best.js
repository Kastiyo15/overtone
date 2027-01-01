// Personal bests only. A small separate key: lesson progress and backups are untouched.
export const KEY='myspace.app.overtone.games.v1';
const safeStorage=()=>{try{return globalThis.localStorage||null;}catch{return null;}};
function read(storage){
 const raw=storage.getItem(KEY);
 if(raw===null)return {version:1,best:{}};
 const data=JSON.parse(raw);
 if(!data||data.version!==1||typeof data.best!=='object'||!data.best||Object.values(data.best).some(v=>!Number.isFinite(v)||v<0))throw Error('Unreadable or newer');
 return data;
}
export function allBests(storage=safeStorage()){try{return read(storage).best;}catch{return {};}}
// Restores bests carried by a backup. Unreadable data is never overwritten.
export function saveBests(best,storage=safeStorage()){try{read(storage);storage.setItem(KEY,JSON.stringify({version:1,best}));}catch{}}
export function bestFor(id,storage=safeStorage()){
 try{const v=read(storage).best[id];return v===undefined?null:v;}catch{return null;}
}
// Returns {best, previous, improved, saved}. Unreadable data is never overwritten.
export function record(id,score,{higher=false}={},storage=safeStorage()){
 let data;
 try{data=read(storage);}catch{return {best:score,previous:null,improved:false,saved:false};}
 const previous=data.best[id]??null,improved=previous===null||(higher?score>previous:score<previous),best=improved?score:previous;
 let saved=true;
 if(improved)try{storage.setItem(KEY,JSON.stringify({version:1,best:{...data.best,[id]:score}}));}catch{saved=false;}
 return {best,previous,improved,saved};
}
