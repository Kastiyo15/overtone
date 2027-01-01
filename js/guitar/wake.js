// A request can resolve after timing has stopped or a new round has begun.
export function createWakeGuard(request=()=>globalThis.navigator?.wakeLock?.request('screen')){
 let generation=0,lock=null;
 const release=async value=>{try{await value?.release();}catch{}};
 function stop(){generation++;const previous=lock;lock=null;return release(previous);}
 async function start(){
  stop();const mine=generation;
  try{const value=await request();if(mine!==generation){await release(value);return;}lock=value;}catch{}
 }
 return {start,stop};
}
