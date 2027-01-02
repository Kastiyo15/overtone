// One run of anything: the XP counter at the top while you play, and the same finish screen afterwards.
import {xpLevel} from '../engagement/model.js';
import {sound} from '../sound.js';
import {lockPage,unlockPage} from '../lessons/screen.js';
const $=id=>document.getElementById(id);
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export function connectRun({complete=async()=>({gain:0,dayDone:false}),next=async()=>null}={}){
 const dialog=$('finish-screen');
 let total=null,start=null,gained=0,shown=0,waiting=[],badges=new Set(),latest=[],options=null,onward=null,token=0,generation=0;
 const counters=()=>document.querySelectorAll('[data-run-xp]');
 function paint(gain=0){
  for(const n of counters()){n.textContent=gained+' XP';if(!gain){n.classList.remove('run-xp-pop');continue;}n.dataset.gain='+'+gain;n.classList.remove('run-xp-pop');void n.offsetWidth;n.classList.add('run-xp-pop');}
 }
 function bar(xp,animate=true){const l=xpLevel(xp),fill=$('finish-bar').firstElementChild;fill.classList.toggle('finish-still',!animate);fill.style.transform='scaleX('+l.progress/l.span+')';if(!animate)void fill.offsetWidth;return l;}
 function paintBadges(){const fresh=latest.filter(b=>!badges.has(b));$('finish-badge').hidden=!fresh.length;$('finish-badge').textContent=fresh.length?'Unlocked: '+fresh.join(', '):'';}
 function labels(level){$('finish-level').textContent='Level '+level.level;$('finish-next').textContent=(level.next-level.xp)+' XP to level '+(level.level+1);}
 function reveal(){
  const mine=token,from=shown,to=gained,base=start??0,before=xpLevel(base+from),after=xpLevel(base+to);shown=to;
  const write=n=>{$('finish-xp').textContent='+'+n+' XP';};
  $('finish-progress').hidden=start===null;
  if(calm()||to===from){write(to);if(start!==null)labels(bar(base+to));}
  else{
   if(start!==null){bar(base+from,false);labels(before);
    if(after.level>before.level){$('finish-bar').firstElementChild.style.transform='scaleX(1)';setTimeout(()=>{if(mine!==token)return;bar(after.floor,false);labels(bar(base+to));},620);}
    else labels(bar(base+to));}
   const t0=performance.now();(function tick(t){if(mine!==token)return;const p=Math.min(1,Math.max(0,(t-t0)/600));write(Math.round(from+(to-from)*(1-(1-p)**3)));if(p<1)requestAnimationFrame(tick);})(t0);
  }
  if(after.level>before.level){$('finish-level').dataset.up='true';$('finish-title').textContent='Level '+after.level;sound.level();}else if(!from)sound.done();
 }
 async function finish(o){
  const mine=++token,gen=generation,pending=[...waiting],current=()=>mine===token&&gen===generation&&dialog.open;options=o;shown=0;onward=null;
  $('finish-title').textContent=o.title;delete $('finish-level').dataset.up;$('finish-xp').textContent='+0 XP';$('finish-badge').hidden=true;
  $('finish-rows').replaceChildren(...(o.rows||[]).map(([a,b])=>{const li=document.createElement('li'),s=document.createElement('strong'),t=document.createElement('span');s.textContent=a;t.textContent=b;li.append(s,t);return li;}));
  $('finish-note').textContent=typeof o.note==='string'?o.note:'';$('finish-go').hidden=true;$('finish-again').hidden=!o.again;lead(!!o.again&&o.prefer==='none');if(o.again)$('finish-again').textContent=o.again.label;
  if(start!==null)labels(bar(start,false));$('finish-progress').hidden=start===null;
  if(!dialog.open)dialog.showModal();lockPage();$('finish-title').focus({preventScroll:true});
  await Promise.allSettled(pending);
  let day=null,note='';try{note=await o.note||'';}catch{note='Some progress could not be saved.';}
  // Persist completion even if the finish screen was dismissed immediately.
  if(o.step)try{day=await complete(o.step);if(gen===generation&&day?.gain)gain(day.gain);}catch{note+=' Today’s step could not be saved.';}
  if(!current())return;
  $('finish-note').textContent=day?.dayDone&&day.gain?'That’s all of today’s steps, worth '+day.gain+' extra XP. '+note:note;
  reveal();paintBadges();
  let suggestion=null;try{suggestion=await next(o.prefer);}catch{}
  if(!current())return;onward=suggestion;
  lead(!!o.again&&!onward);$('finish-go').hidden=!onward;if(onward)$('finish-go').textContent=onward.label;
 }
 // With nothing new to offer, playing again is the big button.
 function lead(again){$('finish-again').classList.toggle('ms-button--primary',again);}
 function gain(n){if(!n)return;gained+=n;paint(n);}
 function leave(then){if(dialog.open){token++;dialog.close();unlockPage();}then?.();}
 $('finish-go').addEventListener('click',()=>{const go=onward;leave(go?.run);});
 $('finish-again').addEventListener('click',()=>{const go=options?.again;leave(go?.run);});
 for(const id of ['finish-close','finish-done'])$(id).addEventListener('click',()=>leave());
 dialog.addEventListener('close',()=>{if(!dialog.open){token++;unlockPage();}});
 return {
  begin(){generation++;token++;start=total===null?null:Math.max(total,start===null?0:start+gained);gained=0;waiting=[];badges=new Set(latest);paint();},
  gain,finish,scopedGain(){const gen=generation;return n=>{if(gen===generation)gain(n);};},
  // XP that is still being saved; the finish screen waits for it.
  track(promise){waiting.push(promise);return promise;},
  setTotals({level,achievements}){total=level.xp;latest=achievements.filter(a=>a.unlocked).map(a=>a.name);if(dialog.open)paintBadges();},
  close(){leave();}
 };
}
