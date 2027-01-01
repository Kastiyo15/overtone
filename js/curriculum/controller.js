// Today, Path and the learning summary. Questions themselves run in js/session/ and js/lessons/.
import {LESSONS,GROUPS,lessonById} from './catalog.js';
import {UNITS} from './units.js';
import {courseSummary,lessonProgress,recommend,itemProgress} from './model.js';
import {readCourse} from './store.js';
import {planSession,lessonName,fullName} from '../session/plan.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const facts=n=>n+(n===1?' fact':' facts');
export function connectCurriculum({startSession=()=>{},openLesson=()=>{}}={}){
 let db=null,state=null,failed=false,loading=false,pending=false,timer=null,channel=null;
 function renderToday(){
  const plan=planSession(state),name=plan.lesson&&lessonName(plan.lesson),idle=!plan.warm.length&&!plan.lesson;
  $('today-title').textContent=plan.lesson?name.title:plan.warm.length?'Keep it fresh':'All caught up';
  $('today-copy').textContent=idle?'You know every lesson so far. Facts come back here when they’re due.':'About '+plan.minutes+' minutes, silent.';
  const rows=[];if(plan.warm.length)rows.push(['Warm up',facts(plan.warm.length)+' to revisit']);
  if(plan.lesson)rows.push(['Learn',fullName(plan.lesson)]);if(plan.mix&&!idle)rows.push(['Quick mix','From what you know']);
  $('today-plan').replaceChildren(...rows.map(([a,b])=>{const li=el('li');li.append(el('strong',a),el('span',b));return li;}));
  $('today-start').disabled=idle;$('today-start').hidden=idle;
 }
 function renderPath(){
  const host=$('course-path'),next=recommend(state),seen=new Set([...host.querySelectorAll('details')].map(d=>d.dataset.group)),open=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.group)),sum=courseSummary(state);
  $('path-summary').textContent=sum.completed?sum.completed+' of '+sum.lessons+' lessons learned.':sum.lessons+' short lessons. Start anywhere.';host.replaceChildren();
  const inUnits=new Set(UNITS.flatMap(u=>u.lessons));
  const sections=[...UNITS.map(u=>({id:u.id,name:u.name,goal:u.goal,rows:u.lessons.map(lessonById)})),...GROUPS.map(g=>({id:g,name:g==='Fretboard'?'More fretboard':'More '+g.toLowerCase(),rows:LESSONS.filter(l=>l.group===g&&!inUnits.has(l.id))})).filter(v=>v.rows.length)];
  for(const {id,name,goal,rows} of sections){
   const details=el('details',undefined,'path-group');details.dataset.group=id;details.open=seen.size?open.has(id):rows.some(l=>l.id===next?.id);
   const summary=el('summary'),done=rows.filter(l=>lessonProgress(state,l).complete).length,bar=el('progress');bar.max=rows.length;bar.value=done;bar.setAttribute('aria-label',name+' lessons learned');
   summary.append(el('strong',name),el('span',done+' of '+rows.length),bar);details.append(summary);if(goal)details.append(el('p','Goal: '+goal+'.','path-goal'));
   for(const lesson of rows){
    const p=lessonProgress(state,lesson),isNext=lesson.id===next?.id,b=el('button',undefined,'path-lesson');b.type='button';b.dataset.state=p.complete?'done':isNext?'next':p.started?'started':'new';
    b.append(el('span',fullName(lesson)),el('small',p.complete?'Learned':isNext?'Next':p.started?p.recalled+' of '+p.total:''));b.addEventListener('click',()=>openLesson(lesson.id));details.append(b);
   }
   host.append(details);
  }
 }
 function renderSummary(){
  const sum=courseSummary(state),groups=$('course-group-progress');$('course-progress-summary').textContent=sum.learned+' of '+sum.total+' facts learned';$('course-progress-detail').textContent=sum.retained+' still remembered a day or more later.';
  $('course-progress-bar').max=sum.total;$('course-progress-bar').value=sum.learned;groups.replaceChildren();
  for(const group of GROUPS){const ids=LESSONS.filter(l=>l.group===group).flatMap(l=>l.items),known=ids.filter(id=>itemProgress(state,id).stage>=3).length,row=el('div',undefined,'study-group-row'),bar=el('progress');bar.max=ids.length;bar.value=known;bar.setAttribute('aria-label',group+' facts learned');row.append(el('strong',group),bar,el('small',known+' of '+ids.length,'muted'));groups.append(row);}
 }
 function schedule(){clearTimeout(timer);if(!state||document.hidden)return;const now=Date.now(),future=Object.values(state.items).filter(v=>v.stage>=3&&v.dueAt>now).map(v=>v.dueAt);if(future.length)timer=setTimeout(render,Math.min(2147483647,Math.max(50,Math.min(...future)-now+10)));}
 function render(){
  $('today-start').disabled=!state||failed;
  if(!state||failed){$('today-title').textContent='Today';$('today-copy').textContent=failed?'Your learning progress could not be opened. Nothing has been changed.':'Opening your progress…';$('today-plan').replaceChildren();return;}
  renderToday();renderPath();renderSummary();schedule();
 }
 async function refresh(){
  if(!db)return;if(loading){pending=true;return;}loading=true;
  try{const old=state?.revision;state=await readCourse(db);const changed=failed||old!==state.revision;failed=false;if(changed)$('course-status').textContent='';render();}catch(e){failed=true;$('course-status').textContent=e.message;render();}
  finally{loading=false;if(pending){pending=false;refresh();}}
 }
 $('today-start').addEventListener('click',()=>startSession());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else refresh();});window.addEventListener('focus',refresh);
 return {refresh,setDb(v){db=v;if(db&&'BroadcastChannel'in window&&!channel){channel=new BroadcastChannel('myspace-app-overtone-curriculum');channel.onmessage=refresh;}if(db)refresh();else{failed=true;$('course-status').textContent='Local learning storage is unavailable.';render();}},route(route){if(['home','learn','progress'].includes(route))refresh();}};
}
