// Today, Path and the learning summary. Questions themselves run in js/session/ and js/lessons/.
import {LESSONS,GROUPS,lessonById,RETIRED} from './catalog.js';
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
const EXTRA={Fretboard:'The other four strings, then sharps',Intervals:'More distances between notes',Triads:'More three-note chords',Scales:'Minor, D, F and pentatonic scales',Keys:'The chords in more keys'};
export function connectCurriculum({startSession=()=>{},openLesson=()=>{},openCards=()=>{},openGame=()=>{},openPlay=()=>openGame('name',true),onState=()=>{}}={}){
 let db=null,state=null,rewards=null,failed=false,loading=false,pending=false,timer=null,channel=null,pathRevision=null,previousNext=null;
 // Today is always the same three steps, in the same order.
 function steps(){
  const plan=planSession(state),done=stepsDone(rewards,Date.now()),due=deckInfo(state).due,list=[];
  list.push({id:'learn',name:plan.lesson?lessonName(plan.lesson).title:plan.warm.length?'Warm up':'Quick recall',title:plan.lesson?'Learn something new':plan.warm.length?'Warm up':'Quick recall',detail:plan.lesson?fullName(plan.lesson):plan.warm.length?facts(plan.warm.length)+' to revisit':'Remember a few learned notes and shapes',minutes:Math.max(2,plan.minutes),run:startSession});
  list.push({id:'cards',name:'Flashcards',title:'Flip your flashcards',detail:due?due+(due===1?' card due':' cards due'):'Remember what you’ve learned',minutes:2,run:()=>openCards('all',true)});
  list.push({id:'game',name:'Play',title:'Play',detail:'Guitar time, or a silent game',minutes:5,run:()=>openPlay(true)});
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
  $('path-count').textContent='All '+UNITS.length+' units';
  $('path-summary').textContent=completed===visible.length?'Guided path learned. Keep reviewing what you know.':completed+' of '+visible.length+' lessons learned. Tap a unit to open it.';
  const c=$('path-continue');c.hidden=!next;
  if(next){
   const started=completed||lessonProgress(state,next).started,unit=UNITS.findIndex(u=>u.lessons.includes(next.id));
   c.replaceChildren(el('small','Next lesson'+(unit<0?'':' · Unit '+(unit+1))),el('strong',fullName(next)),el('span',started?'Continue':'Start','path-go'));
  }
  $('path-ear').hidden=!earUnlocked(state);
  const inUnits=new Set(GUIDED_PATH.map(l=>l.id)),extra=LESSONS.filter(l=>!inUnits.has(l.id)),open=u=>!u.advanced||advancedUnlocked(state);
  const numbered=UNITS.map((u,i)=>({id:u.id,mark:String(i+1),name:u.name.split(' · ')[1],goal:u.goal,rows:u.lessons.map(lessonById),unit:u}));
  const sections=numbered.filter(s=>open(s.unit));
  const supplements=GROUPS.map(g=>{const rows=extra.filter(l=>l.group===g);return {id:g,mark:String(rows.length),name:g==='Fretboard'?'More fretboard':'More '+g.toLowerCase(),goal:EXTRA[g]||'',rows};}).filter(v=>v.rows.length);
  $('extra-summary').textContent=supplements.reduce((n,s)=>n+s.rows.length,0)+' more lessons. Do them in any order, whenever you like.';
  const face=(host,mark,name,goal,count)=>{const copy=el('span',undefined,'unit-copy');copy.append(el('strong',name),el('small',goal));const m=el('span',mark,'unit-mark');m.setAttribute('aria-hidden','true');host.append(m,copy,el('span',count,'unit-count'));};
  $('course-locked').replaceChildren(...numbered.filter(s=>!open(s.unit)).map(({mark,name,goal})=>{const row=el('div',undefined,'unit-locked');face(row,mark,name,goal,'After Unit 8');return row;}));
  function draw(host,sections){
   const seen=new Set([...host.querySelectorAll('details')].map(d=>d.dataset.group)),opened=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.group)),focused=document.activeElement?.dataset?.lesson;
   host.replaceChildren();
   for(const {id,mark,name,goal,rows} of sections){
    const details=el('details',undefined,'path-group');details.dataset.group=id;
    const hasNext=rows.some(l=>l.id===next?.id);
    details.open=hasNext&&previousNext!==next?.id||seen.has(id)&&opened.has(id)||!seen.has(id)&&hasNext;
    const summary=el('summary'),done=rows.filter(l=>lessonLearned(state,l.id)).length;
    face(summary,mark,name,goal,done===rows.length?'✓ Done':done+' of '+rows.length);
    details.dataset.state=done===rows.length?'done':hasNext?'next':done?'started':'new';details.append(summary);
    for(const [i,lesson] of rows.entries()){
     const p=lessonProgress(state,lesson),learned=lessonLearned(state,lesson.id),isNext=lesson.id===next?.id,b=el('button',undefined,'path-lesson');b.type='button';b.dataset.lesson=lesson.id;b.dataset.state=learned?'done':isNext?'next':p.started?'started':'new';if(isNext)b.setAttribute('aria-current','step');
     const node=el('span',learned?'✓':String(i+1),'path-node'),copy=el('span',undefined,'path-what');node.setAttribute('aria-hidden','true');
     copy.append(el('strong',fullName(lesson)),el('small',p.complete?'Learned':learned?(p.total-p.recalled)+' to refresh':p.started?p.recalled+' of '+p.total+' learned':''));b.append(node,copy);if(isNext)b.append(el('span','Next','path-tag'));b.addEventListener('click',()=>openLesson(lesson.id));details.append(b);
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
  for(const group of GROUPS){const ids=visible.filter(l=>l.group===group).flatMap(l=>l.items).filter(id=>!RETIRED.has(id)),known=ids.filter(id=>itemProgress(state,id).stage>=3).length,row=el('div',undefined,'study-group-row'),bar=el('progress');bar.max=ids.length;bar.value=known;bar.setAttribute('aria-label',group+' facts learned');row.append(el('strong',group),bar,el('small',known+' of '+ids.length,'muted'));groups.append(row);}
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
 return {refresh,reload(){pathRevision=null;return refresh();},state:()=>state,stepIds:()=>steps().map(s=>s.id),
  // What the finish screen offers next: the rest of today, or the next lesson when working along the path.
 // A game or quiz picked by hand offers nothing new ('none').
  async next(prefer){if(!db||prefer==='none')return null;[state,rewards]=await Promise.all([readCourse(db),readRewards(db)]);const open=steps().find(s=>!s.done),lesson=recommend(state);
   if(lesson&&(prefer==='lesson'||!open&&prefer!=='today'))return {label:'Next: '+fullName(lesson),run:()=>openLesson(lesson.id)};
   return open?{label:'Next: '+open.name,run:open.run}:null;},setDb(v){db=v;if(db&&'BroadcastChannel'in window&&!channel){channel=new BroadcastChannel('myspace-app-overtone-curriculum');channel.onmessage=refresh;}if(db)refresh();else{failed=true;$('course-status').textContent='Local learning storage is unavailable.';render();}},route(route){if(['home','learn','progress'].includes(route))refresh();}};
}
