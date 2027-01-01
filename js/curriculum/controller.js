// Today, Path and the learning summary. Questions themselves run in js/session/ and js/lessons/.
import {LESSONS,GROUPS,lessonById} from './catalog.js';
import {UNITS} from './units.js';
import {lessonAvailable,lessonLearned,advancedUnlocked,earUnlocked} from './availability.js';
import {courseSummary,lessonProgress,recommend,itemProgress,GUIDED_PATH} from './model.js';
import {readCourse} from './store.js';
import {planSession,lessonName,fullName} from '../session/plan.js';
import {readRewards} from '../rewards/store.js';
import {stepsDone} from '../rewards/model.js';
import {deckInfo} from '../cards/deck.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const facts=n=>n+(n===1?' fact':' facts');
export function connectCurriculum({startSession=()=>{},openLesson=()=>{},openCards=()=>{},openGame=()=>{},openPlay=()=>openGame('name',true),onState=()=>{}}={}){
 let db=null,state=null,rewards=null,failed=false,loading=false,pending=false,timer=null,channel=null,pathRevision=null,previousNext=null;
 // Today is always the same three steps, in the same order.
 function steps(){
  const plan=planSession(state),done=stepsDone(rewards,Date.now()),due=deckInfo(state).due,list=[];
  list.push({id:'learn',name:plan.lesson?lessonName(plan.lesson).title:plan.warm.length?'Warm up':'Quick recall',title:plan.lesson?'Learn something new':plan.warm.length?'Warm up':'Quick recall',detail:plan.lesson?fullName(plan.lesson):plan.warm.length?facts(plan.warm.length)+' to revisit':'Remember a few learned notes and shapes',minutes:Math.max(2,plan.minutes),run:startSession});
  list.push({id:'cards',name:'Flashcards',title:'Flip your flashcards',detail:due?due+(due===1?' card due':' cards due'):'Remember what you’ve learned',minutes:2,run:()=>openCards('all')});
  list.push({id:'game',name:'Play',title:'Play',detail:'Guitar time, or a silent game',minutes:5,run:openPlay});
  return list.map(s=>({...s,done:done.includes(s.id)}));
 }
 function renderToday(){
  const list=steps(),open=list.filter(s=>!s.done),now=open[0],focused=document.activeElement?.dataset?.today;
  $('today-title').textContent=!now?'Done for today':open.length===list.length?'Today':open.length===1?'One step left':'Two steps left';
  $('today-copy').textContent=now?'About '+open.reduce((n,s)=>n+s.minutes,0)+' minutes.':'Everything from here is extra.';
  $('today-plan').replaceChildren(...list.map((s,i)=>{
   const li=el('li'),b=el('button',undefined,'today-step'),mark=el('span',s.done?'✓':String(i+1),'today-mark'),copy=el('span',undefined,'today-what');b.type='button';
   b.dataset.today=s.id;b.dataset.state=s.done?'done':s===now?'next':'later';if(s===now)b.setAttribute('aria-current','step');mark.setAttribute('aria-hidden','true');
   copy.append(el('strong',s.title),el('small',s.done?'Done':s.detail));b.append(mark,copy);b.addEventListener('click',()=>s.run());li.append(b);return li;}));
  if(focused)$('today-plan').querySelector?.('[data-today="'+focused+'"]')?.focus({preventScroll:true});
  $('today-start').textContent=!now?'Keep going':open.length===list.length?'Start':'Continue';$('today-start').disabled=false;
 }
 function renderPath(){
  if(pathRevision===state.revision)return;pathRevision=state.revision;
  const next=recommend(state),visible=GUIDED_PATH.filter(l=>lessonAvailable(state,l.id)),completed=visible.filter(l=>lessonLearned(state,l.id)).length;
  $('path-summary').textContent=completed===visible.length?'Guided path learned. Keep reviewing what you know.':completed+' of '+visible.length+' guided lessons learned.';
  const c=$('path-continue');c.hidden=!next;if(next)c.textContent=(completed||lessonProgress(state,next).started?'Continue: ':'Start: ')+fullName(next);
  $('path-ear').hidden=!earUnlocked(state);$('path-more').hidden=advancedUnlocked(state);
  const inUnits=new Set(GUIDED_PATH.map(l=>l.id)),extra=LESSONS.filter(l=>!inUnits.has(l.id));
  const sections=UNITS.filter(u=>!u.advanced||advancedUnlocked(state)).map(u=>({id:u.id,name:u.name,goal:u.goal,rows:u.lessons.map(lessonById)}));
  const supplements=GROUPS.map(g=>({id:g,name:g==='Fretboard'?'More fretboard':'More '+g.toLowerCase(),rows:extra.filter(l=>l.group===g)})).filter(v=>v.rows.length);
  function draw(host,sections){
   const seen=new Set([...host.querySelectorAll('details')].map(d=>d.dataset.group)),open=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.group)),focused=document.activeElement?.dataset?.lesson;
   host.replaceChildren();
   for(const {id,name,goal,rows} of sections){
    const details=el('details',undefined,'path-group');details.dataset.group=id;
    const hasNext=rows.some(l=>l.id===next?.id);
    details.open=hasNext&&previousNext!==next?.id||seen.has(id)&&open.has(id)||!seen.has(id)&&hasNext;
    const summary=el('summary'),done=rows.filter(l=>lessonLearned(state,l.id)).length,bar=el('progress');bar.max=rows.length;bar.value=done;bar.setAttribute('aria-label',name+' lessons learned');
    summary.append(el('strong',name),el('span',done+' of '+rows.length),bar);details.append(summary);if(goal)details.append(el('p','Goal: '+goal+'.','path-goal'));
    for(const [i,lesson] of rows.entries()){
     const p=lessonProgress(state,lesson),learned=lessonLearned(state,lesson.id),isNext=lesson.id===next?.id,b=el('button',undefined,'path-lesson');b.type='button';b.dataset.lesson=lesson.id;b.dataset.state=learned?'done':isNext?'next':p.started?'started':'new';if(isNext)b.setAttribute('aria-current','step');
     const mark=el('span',learned?'✓':String(i+1),'path-node'),copy=el('span',undefined,'path-what');mark.setAttribute('aria-hidden','true');b.dataset.bend=String(i%8);
     copy.append(el('strong',fullName(lesson)),el('small',p.complete?'Learned':learned?(p.total-p.recalled)+' to refresh':isNext?'Start here':p.started?p.recalled+' of '+p.total+' learned':''));b.append(mark,copy);b.addEventListener('click',()=>openLesson(lesson.id));details.append(b);
    }
    host.append(details);
   }
   if(focused)host.querySelector?.('[data-lesson="'+focused+'"]')?.focus({preventScroll:true});
  }
  draw($('course-path'),sections);draw($('course-extra'),supplements);previousNext=next?.id;
 }

 function renderSummary(){
  const sum=courseSummary(state),groups=$('course-group-progress'),visible=LESSONS.filter(l=>lessonAvailable(state,l.id)),total=visible.reduce((n,l)=>n+l.items.length,0);$('course-progress-summary').textContent=sum.learned+' of '+total+' facts learned';$('course-progress-detail').textContent=sum.retained+' still remembered a day or more later.';
  $('course-progress-bar').max=total;$('course-progress-bar').value=sum.learned;groups.replaceChildren();
  for(const group of GROUPS){const ids=visible.filter(l=>l.group===group).flatMap(l=>l.items),known=ids.filter(id=>itemProgress(state,id).stage>=3).length,row=el('div',undefined,'study-group-row'),bar=el('progress');bar.max=ids.length;bar.value=known;bar.setAttribute('aria-label',group+' facts learned');row.append(el('strong',group),bar,el('small',known+' of '+ids.length,'muted'));groups.append(row);}
 }
 function schedule(){clearTimeout(timer);if(!state||document.hidden)return;const now=Date.now(),future=Object.values(state.items).filter(v=>v.stage>=3&&v.dueAt>now).map(v=>v.dueAt);if(future.length)timer=setTimeout(render,Math.min(2147483647,Math.max(50,Math.min(...future)-now+10)));}
 function render(){
  $('today-start').disabled=!state||failed;
  if(!state||failed){pathRevision=null;$('path-continue').hidden=true;$('today-title').textContent='Today';$('today-copy').textContent=failed?'Your learning progress could not be opened. Nothing has been changed.':'Opening your progress…';$('today-plan').replaceChildren();return;}
  renderToday();renderPath();renderSummary();onState(state);schedule();
 }
 async function refresh(){
  if(!db)return;if(loading){pending=true;return;}loading=true;
  try{const old=state?.revision;[state,rewards]=await Promise.all([readCourse(db),readRewards(db)]);const changed=failed||old!==state.revision;failed=false;if(changed)$('course-status').textContent='';render();}catch(e){failed=true;$('course-status').textContent=e.message;render();}
  finally{loading=false;if(pending){pending=false;refresh();}}
 }
 $('path-continue').addEventListener('click',()=>{const l=state&&recommend(state);if(l&&!failed)openLesson(l.id);});
 $('today-start').addEventListener('click',()=>(steps().find(s=>!s.done)||{run:startSession}).run());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else refresh();});window.addEventListener('focus',refresh);
 return {refresh,state:()=>state,stepIds:()=>steps().map(s=>s.id),
  // What the finish screen offers next: the rest of today, or the next lesson when working along the path.
  async next(prefer){if(!db)return null;[state,rewards]=await Promise.all([readCourse(db),readRewards(db)]);const open=steps().find(s=>!s.done),lesson=recommend(state);
   if(lesson&&(prefer==='lesson'||!open))return {label:'Next: '+fullName(lesson),run:()=>openLesson(lesson.id)};
   return open?{label:'Next: '+open.name,run:open.run}:null;},setDb(v){db=v;if(db&&'BroadcastChannel'in window&&!channel){channel=new BroadcastChannel('myspace-app-overtone-curriculum');channel.onmessage=refresh;}if(db)refresh();else{failed=true;$('course-status').textContent='Local learning storage is unavailable.';render();}},route(route){if(['home','learn','progress'].includes(route))refresh();}};
}
