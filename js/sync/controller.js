// Decides when to sync, and shows it in Settings. Practice never waits for any of this.
import {createCloud,SIGNIN_KEY} from '../release/cloud.js';
import {onWrite} from '../storage.js';
import {syncOnce,lastSync} from './engine.js';
import {PROJECT} from './project.js';
const $=id=>document.getElementById(id);
const SETTLE=6000,RETRY=60000;
// `isBusy` is true while an activity is open; `onApplied` redraws after another device's progress arrives.
export function connectSync({isBusy=()=>false,onApplied=()=>{},onAccount=()=>{}}){
 const cloud=createCloud(PROJECT);
 let db=null,running=false,again=false,signing=false,timer=null,waiting=false,dirty=false,problem=null,syncedAt=null;
 const when=at=>{const d=new Date(at),time=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});return d.toDateString()===new Date().toDateString()?'today at '+time:d.toLocaleDateString([],{day:'numeric',month:'short'})+' at '+time;};
 function paint(){
  const account=cloud.account(),on=!!account;
  $('sync-off').hidden=on;$('sync-on').hidden=!on;$('sync-account').textContent=on?account.email:'';
  for(const id of ['sync-email','sync-password','sync-signin'])$(id).disabled=!db||signing;
  $('sync-now').disabled=!db||running;
  $('sync-state').textContent=!on?'':running?'Syncing…':waiting?'New progress from your other device will appear when you finish this activity.':problem?.kind==='offline'?'Offline. Your progress is saved here and will sync when you’re back online.':problem?problem.message:syncedAt?'Up to date. Last synced '+when(syncedAt)+'.':'Not synced yet.';
  // Only problems that need a person reach the Today page.
  const notice=$('sync-notice'),needs=problem&&['auth','newer'].includes(problem.kind);notice.hidden=!needs;
  if(needs)notice.textContent=problem.kind==='auth'?'Sync has stopped. Sign in again':'Sync needs an update. See why';
 }
 function later(ms){clearTimeout(timer);timer=setTimeout(()=>sync(),ms);}
 async function work(){
  const before=dirty;dirty=false;
  try{
   const r=await syncOnce({db,cloud,canApply:()=>!isBusy()});
   waiting=r.status==='waiting';if(waiting)dirty=before;problem=null;if(!waiting)syncedAt=Date.now();
   if(r.changed)onApplied();
  }catch(e){dirty=true;problem=e.kind?e:{kind:'data',message:e.message||'Sync failed. Your progress is saved on this device.'};
   if(['offline','server','busy','conflict'].includes(problem.kind)&&!document.hidden)later(RETRY);}
 }
 async function sync(){
  clearTimeout(timer);
  if(!db||!cloud.account()){paint();return;}
  if(running){again=true;return;}
  running=true;paint();
  try{
   // One tab at a time; the others pick the result up from the message it sends.
   if(navigator.locks)await navigator.locks.request('myspace-app-overtone-sync',{ifAvailable:true},lock=>lock?work():later(5000));else await work();
  }finally{running=false;paint();if(again){again=false;later(1000);}}
 }
 onWrite(()=>{dirty=true;if(cloud.account()&&!running)later(SETTLE);else if(running)again=true;});
 $('sync-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!db||signing)return;
  const email=$('sync-email').value.trim(),password=$('sync-password').value;$('sync-password').value='';
  if(!email.includes('@')||!password){$('sync-message').textContent='Enter your email and password.';return;}
  signing=true;paint();$('sync-message').textContent='Signing in…';
  try{
   const last=await lastSync(db),id=await cloud.signIn(email,password);
   if(last?.user&&last.user!==id&&!window.confirm('This device has progress synced to a different account. Combine it with this account?')){await cloud.signOut();$('sync-message').textContent='Not signed in. Nothing was changed.';return;}
   problem=null;syncedAt=null;$('sync-message').textContent='';onAccount();
  }catch(err){$('sync-message').textContent=err.message;return;}
  finally{signing=false;paint();}
  await sync();
 });
 $('sync-now').addEventListener('click',()=>sync());
 $('sync-signout').addEventListener('click',async()=>{clearTimeout(timer);problem=null;waiting=false;const done=cloud.signOut();onAccount();paint();$('sync-message').textContent='Sync is off. Your progress is still on this device.';await done;});
 window.addEventListener('online',()=>sync());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden||dirty)sync();});
 window.addEventListener('pageshow',e=>{if(e.persisted)sync();});
 window.addEventListener('storage',e=>{if(e.key===SIGNIN_KEY)paint();});
 // Closing a lesson or game is the moment to bring in what was held back.
 document.addEventListener('close',()=>{if(waiting||dirty)later(400);},true);
 paint();
 return {async setDb(v){db=v;if(db)syncedAt=(await lastSync(db).catch(()=>null))?.syncedAt??null;paint();await sync();},signedIn:()=>!!cloud.account()};
}
