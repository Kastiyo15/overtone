// One sync: read the synced copy, combine it with this device, save here, then send.
//
// Safe to interrupt anywhere. `base` is the last copy this device and the cloud agreed on and is
// saved in the same transaction as the progress it belongs to. A send is written down as `pending`
// before it leaves; the cloud row keeps the number of each device's last send (`acks`), so a send
// whose reply was lost is recognised later instead of being counted twice.
import {transact} from '../storage.js';
import {NAMES,SYNC_KEY,gather,validateBundle,fingerprint} from '../release/backup.js';
import {CloudError} from '../release/cloud.js';
import {mergeBundles,forCloud,forDevice} from './merge.js';
const isInt=v=>Number.isSafeInteger(v)&&v>=0;
const ID=/^[a-f0-9-]{36}$/i;
export const validSync=s=>!!s&&s.schemaVersion===1&&ID.test(s.device)&&(s.user===null||ID.test(s.user))&&isInt(s.seq)&&isInt(s.revision)&&(s.syncedAt===null||isInt(s.syncedAt))&&
 (s.base===null||validateBundle(s.base))&&(s.pending===null||!!s.pending&&isInt(s.pending.seq)&&isInt(s.pending.expected)&&validateBundle(s.pending.bundle));
const fresh=(user,uuid)=>({schemaVersion:1,device:uuid(),user,seq:0,revision:0,syncedAt:null,base:null,pending:null});
const readSync=db=>transact(db,['recovery'],'readonly',(tx,done)=>{const r=tx.objectStore('recovery').get(SYNC_KEY);r.onsuccess=()=>done(validSync(r.result)?r.result:null);});
const writeSync=(db,s)=>transact(db,['recovery'],'readwrite',(tx,done)=>{tx.objectStore('recovery').put(s,SYNC_KEY);done(s);},{quiet:true});
export const lastSync=async db=>{const s=await readSync(db);return s&&{user:s.user,syncedAt:s.syncedAt};};
const capture=db=>transact(db,NAMES,'readonly',gather);

// Saves the combined progress and its base together. Anything practised since `seen` was read is kept.
function apply(db,seen,merged,before,after){
 return transact(db,[...NAMES,'recovery'],'readwrite',(tx,done,fail)=>gather(tx,current=>{try{
  const now=forCloud(current),bundle=fingerprint(now)===fingerprint(seen)?merged:mergeBundles(seen,now,merged),device=forDevice(bundle,current);
  if(!validateBundle(device))throw Error('The synced progress could not be saved. Nothing was changed.');
  const changed=fingerprint(device)!==fingerprint(current),safe=tx.objectStore('recovery');
  // First sync on this device: keep what was here as the recovery copy.
  if(changed&&!before.base)safe.put(current,'full:v1');
  if(changed)for(const name of NAMES){const store=tx.objectStore(name);store.clear();for(const [k,v] of device.stores[name])store.put(v,k);}
  safe.put(after,SYNC_KEY);done({bundle,changed});
 }catch(e){fail(e);}},fail),{quiet:true});
}
// `canApply` is false while something is open that must not have its data changed underneath.
export async function syncOnce({db,cloud,canApply=()=>true,now=Date.now,uuid=()=>crypto.randomUUID()}){
 const account=cloud.account();if(!account)throw new CloudError('auth','Sign in to sync.');
 let state=await readSync(db),changed=false;
 if(!state||state.user!==account.id)state=await writeSync(db,fresh(account.id,uuid));
 const agreed=(s,p)=>({...s,base:p.bundle,revision:p.expected+1,pending:null,syncedAt:now()});
 const send=(p,acks)=>cloud.write(p.bundle,{...acks,[state.device]:p.seq},p.expected);
 for(let attempt=0;attempt<6;attempt++){
  let row=await cloud.head();
  if(state.pending){
   const p=state.pending;
   // It arrived although its reply never did. Another device may have built on it since.
   if(row?.acks[state.device]===p.seq)state=await writeSync(db,agreed(state,p));
   // It could still arrive, so send that very copy again rather than a second one.
   else if((row?.revision??0)===p.expected){
    if(!await send(p,row?.acks))continue;
    state=await writeSync(db,agreed(state,p));row={revision:state.revision,acks:{...row?.acks,[state.device]:p.seq}};
   }
   // The copy has moved past it, so it can never arrive.
   else state=await writeSync(db,{...state,pending:null});
  }
  let theirs=null;
  if(row){
   if(state.base&&row.revision===state.revision)theirs=state.base;
   else{
    row=await cloud.read();if(!row)continue;
    if(!validateBundle(row.data))throw new CloudError('newer','Your synced progress is from a newer Overtone. Close the app fully, then open it again to update.');
    theirs=row.data;
   }
  }
  const mine=forCloud(await capture(db)),merged=theirs?mergeBundles(state.base,mine,theirs):mine;
  const next={...state,base:theirs,revision:row?.revision??0};let bundle=merged;
  if(fingerprint(merged)!==fingerprint(mine)){
   if(!canApply())return {status:'waiting',changed};
   const result=await apply(db,mine,merged,state,next);bundle=result.bundle;changed||=result.changed;state=next;
  }else if(theirs!==state.base)state=await writeSync(db,next);
  if(theirs&&fingerprint(bundle)===fingerprint(theirs)){await writeSync(db,{...state,syncedAt:now()});return {status:'synced',changed};}
  const pending={seq:state.seq+1,expected:state.revision,bundle};
  state=await writeSync(db,{...state,seq:pending.seq,pending});
  if(await send(pending,row?.acks)){await writeSync(db,agreed(state,pending));return {status:'synced',changed};}
 }
 throw new CloudError('busy','Another device is syncing. Overtone will try again shortly.');
}
