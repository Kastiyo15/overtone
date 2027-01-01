import {structureDiagram,fretChoices} from './visual.js';
import {LESSONS,GROUPS,ITEMS,lessonById,showNote,noteAt,STRING_NAMES} from './catalog.js';
import {courseSummary,lessonProgress,recommend,dueItems,nextItem,itemProgress,questionFor,isRight} from './model.js';
import {readCourse,saveCourse} from './store.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const stageNames={discover:'Learn',guided:'Guided practice',recall:'Independent recall',review:'Spaced review'};
function renderDiagram(host,lesson,{reveal=true,item=null,q=null,left=false}={}){
 host.replaceChildren();if(!lesson?.diagram)return;
 const d=lesson.diagram,figure=el('figure',undefined,'course-figure');
 if(d.kind==='sequence'){
  if(!reveal)return;const row=el('div',undefined,'course-sequence');
  for(const label of d.labels){const n=el('span',showNote(label));row.append(n);}figure.append(row,el('figcaption',showNote(d.caption),'muted small'));
 }else if(d.kind==='open'){
  const row=el('div',undefined,'course-open');
  for(const s of d.strings){const cell=el('div',undefined,'course-open-cell');cell.append(el('span','String '+s,'muted small'),el('strong',reveal?noteAt(s,0):s===item?.string?'?':'—'));if(!reveal&&s===item?.string)cell.dataset.target='true';row.append(cell);}figure.append(row,el('figcaption','Standard tuning · strings numbered 6 (low) to 1 (high)','muted small'));
 }else{
  const frets=Array.from({length:13},(_,i)=>left?12-i:i),grid=el('div',undefined,'course-string');
  grid.setAttribute('role','img');grid.setAttribute('aria-label',STRING_NAMES[d.string]+' string, frets 0 to 12'+(reveal?'. '+d.frets.map(f=>noteAt(d.string,f)+' at fret '+f).join(', '):!q?.reverse&&item?' · target fret '+item.fret:''));
  for(const f of frets){const cell=el('div',undefined,'course-fret'),mark=el('span',reveal&&d.frets.includes(f)?showNote(noteAt(d.string,f)):!reveal&&!q?.reverse&&item?.fret===f?'?':'','course-note');if(mark.textContent)mark.dataset.visible='true';if(item?.fret===f&&reveal)mark.dataset.target='true';cell.append(mark,el('small',String(f)));grid.append(cell);}
  figure.append(grid,el('figcaption',STRING_NAMES[d.string]+' string · frets 0–12','muted small'));
 }
 host.append(figure);
}
export function connectCurriculum({openLearn,openReview,openPlayer=()=>false,onCommit=()=>{}}){
 let db=null,state=null,lessonId=null,mode='lesson',repairId=null,feedback=null,busy=false,loading=false,pending=false,failed=false,selected=null,left=false,route='home',channel=null,dueTimer=null,clockKey='',elapsed=0,since=null;
 function syncClock(){if(since!==null){elapsed+=Math.max(0,performance.now()-since);since=null;}const id=currentId(),key=id&&!feedback?id+':'+itemProgress(state,id).stage:'';if(key!==clockKey){clockKey=key;elapsed=0;}if(key&&route==='learn'&&!document.hidden&&!busy&&!failed)since=performance.now();}
 function say(s){$('course-status').textContent=s;}
 function currentId(){if(!state)return null;if(mode==='review'){if(repairId&&itemProgress(state,repairId).stage<3)return repairId;return dueItems(state)[0]||null;}return nextItem(state,lessonId);}
 function selectLesson(id){if(!lessonById(id)||busy||!state)return;mode='lesson';lessonId=id;repairId=null;feedback=null;selected=null;render();if(route==='learn')$('course-title').focus({preventScroll:true});}
 function startRecommended(){if(!state||busy)return;const l=recommend(state);if(l){selectLesson(l.id);openLearn();openPlayer(l.id);}else startReview();}
 function startReview(){if(!state||busy)return;mode='review';feedback=null;repairId=null;selected=null;render();openLearn();}
 function renderPath(active){const host=$('course-path');const openGroups=new Set([...host.querySelectorAll('details[open]')].map(d=>d.dataset.group));host.replaceChildren();
  for(const group of GROUPS){const rows=LESSONS.filter(l=>l.group===group),details=el('details',undefined,'course-group');details.dataset.group=group;details.open=openGroups.has(group)||rows.some(l=>l.id===active);const summary=el('summary'),count=rows.filter(l=>lessonProgress(state,l).complete).length;summary.append(el('strong',group),el('span',count+'/'+rows.length,'muted small'));details.append(summary);
   for(const lesson of rows){const p=lessonProgress(state,lesson),b=el('button',undefined,'course-path-item');b.type='button';b.disabled=busy;b.setAttribute('aria-current',lesson.id===active?'step':'false');const dot=el('span',p.complete?'✓':'','course-path-dot');dot.dataset.state=p.complete?'complete':p.started?'started':'new';dot.setAttribute('aria-hidden','true');b.append(dot,el('span',lesson.title),el('small',p.recalled+'/'+p.total,'muted'));b.addEventListener('click',()=>{selectLesson(lesson.id);openPlayer(lesson.id);});details.append(b);}host.append(details);
  }
 }
 function schedule(){clearTimeout(dueTimer);if(!state||document.hidden)return;const now=Date.now(),future=Object.values(state.items).filter(v=>v.stage>=3&&v.dueAt>now).map(v=>v.dueAt);if(future.length)dueTimer=setTimeout(()=>{if(!busy)render();},Math.min(2147483647,Math.max(50,Math.min(...future)-now+10)));}
 function render(){
  if(state&&!lessonId)lessonId=recommend(state)?.id||LESSONS.at(-1).id;syncClock();const loaded=!!state&&!failed,button=$('course-home-start'),review=$('course-home-review');
  button.disabled=!loaded||busy;review.disabled=!loaded||busy;$('course-review').disabled=!loaded||busy;
  if(!loaded){$('course-home-title').textContent=failed?'Learning unavailable':'Your next lesson';$('course-home-copy').textContent=failed?'Saved progress has not been changed.':'Opening your learning progress…';$('course-home-progress').textContent='—';$('course-home-due').textContent='—';$('course-progress-summary').textContent='Learning progress unavailable.';$('course-content').hidden=true;return;}
  $('course-content').hidden=false;const sum=courseSummary(state),rec=recommend(state);
  $('course-home-title').textContent=rec?rec.title:'Build lasting recall';$('course-home-copy').textContent=rec?rec.description:'You have recalled every fact in the current curriculum. Revisit due facts to strengthen retention.';
  $('course-home-progress').textContent=sum.completed+' of '+sum.lessons+' lessons recalled';$('course-home-due').textContent=sum.due+' due';$('course-home-start').textContent=rec?'Continue learning':'Review learning';button.disabled=busy||!rec&&!sum.due;review.disabled=busy||!sum.due&&!Object.values(state.items).some(p=>p.stage<3);$('course-review').disabled=busy||!sum.due;
  $('course-progress-summary').textContent=sum.learned+' / '+sum.total+' facts recalled · '+sum.retained+' confirmed by spaced review';
  $('course-progress-bar').max=sum.total;$('course-progress-bar').value=sum.learned;
  const groups=$('course-group-progress');groups.replaceChildren();
  for(const group of GROUPS){const ids=LESSONS.filter(l=>l.group===group).flatMap(l=>l.items),recalled=ids.filter(id=>itemProgress(state,id).stage>=3).length,retained=ids.filter(id=>itemProgress(state,id).stage===4).length,row=el('div',undefined,'study-group-row'),bar=el('progress');bar.max=ids.length;bar.value=recalled;bar.setAttribute('aria-label',group+' recalled facts');row.append(el('strong',group),bar,el('small',recalled+'/'+ids.length+' recalled · '+retained+' retained','muted'));groups.append(row);}
  renderDiagram($('course-home-diagram'),rec||LESSONS[0],{left});
  if(!lessonId)lessonId=rec?.id||LESSONS.at(-1).id;
  const id=feedback?.id||currentId(),item=id?ITEMS[id]:null,lesson=item?lessonById(item.lesson):lessonById(lessonId),p=item?itemProgress(state,id):null,q=feedback?.q||(item?questionFor(id,p):null);
  renderPath(lesson?.id);$('course-title').textContent=mode==='review'?'Spaced review':lesson.title;$('course-description').textContent=mode==='review'?'Recall previously learned facts. Missed facts return to guided learning.':lesson.description;
  const lp=lessonProgress(state,lesson);$('course-lesson-progress').textContent=mode==='review'?sum.due+' due':lp.recalled+' of '+lp.total+' facts recalled';$('course-lesson-bar').max=lp.total;$('course-lesson-bar').value=lp.recalled;
  const panel=$('course-question');panel.hidden=!q;$('course-finish').hidden=!!q;
  if(!q){
   $('course-finish-title').textContent=mode==='review'?'All caught up':'Lesson recalled';$('course-finish-copy').textContent=mode==='review'?'Return when another fact is due, or continue learning.':'Your independent answers are recorded. These facts will return for spaced review.';
   $('course-finish-next').textContent=rec?'Continue to next lesson':'Back to learning path';$('course-finish-next').disabled=busy||!rec;renderDiagram($('course-finish-diagram'),lesson,{left});schedule();return;
  }
  const reveal=q.stage==='discover'||q.stage==='guided'||!!feedback;
  $('course-stage').textContent=stageNames[q.stage];$('course-prompt').textContent=q.stage==='discover'?(item.kind==='fret'?'Remember this note':'Learn the relationship'):q.prompt;
  $('course-explain').hidden=!reveal;$('course-explain').textContent=reveal?showNote(item.explain):'';
  if(!structureDiagram($('course-visual'),item,{reveal,selected}))renderDiagram($('course-visual'),lesson,{reveal,item,q,left});
  $('course-answer').hidden=q.stage==='discover'||!!feedback;$('course-choices').replaceChildren();
  if(q.stage!=='discover'&&!feedback){
   $('course-choices').classList.toggle('course-fret-choices',q.reverse);
   const choose=option=>{selected=option;render();$('course-choices').querySelector?.('[aria-pressed=true]')?.focus({preventScroll:true});};
   if(q.reverse)fretChoices($('course-choices'),item,q,{left,selected,disabled:busy,onSelect:choose});
   else for(const option of q.options){const b=el('button',showNote(option),'course-choice');b.type='button';b.disabled=busy;b.setAttribute('aria-pressed',String(selected===option));b.addEventListener('click',()=>{selected=option;for(const c of $('course-choices').children)c.setAttribute('aria-pressed',String(c===b));structureDiagram($('course-visual'),item,{reveal,selected});$('course-check').disabled=false;});$('course-choices').append(b);}
  }
  $('course-hint').hidden=!!feedback||!['recall','review'].includes(q.stage);$('course-hint').disabled=busy;
  $('course-check').hidden=q.stage==='discover'||!!feedback;$('course-check').disabled=busy||selected===null;
  $('course-continue').hidden=q.stage!=='discover'&&!feedback;$('course-continue').disabled=busy;$('course-continue').textContent=feedback?'Continue': 'Got it';
  $('course-feedback').hidden=!feedback;$('course-feedback').textContent=feedback?(feedback.correct?'Correct. '+showNote(item.explain):'Not quite. '+showNote(item.explain)):'';
  if(feedback)$('course-feedback').dataset.correct=String(feedback.correct);
  schedule();
 }
 async function refresh(){if(!db)return;if(busy||loading){pending=true;return;}loading=true;try{const old=state?.revision;state=await readCourse(db);if(old===undefined||failed)say('');failed=false;if(old!==undefined&&old!==state.revision){feedback=null;selected=null;}render();}catch(e){failed=true;say(e.message);render();}finally{loading=false;if(pending){pending=false;refresh();}}}
 async function commit(type){
  if(!db||!state||busy||failed)return;const id=currentId(),p=id?itemProgress(state,id):null,at=Math.max(Date.now(),p?.lastAt||0),q=id?questionFor(id,p,at):null;if(!q)return;
  if(type==='answer'&&(selected===null||!q.options.includes(selected)))return;const wasAnswer=selected;
  syncClock();const elapsedMs=Math.round(Math.min(120000,elapsed));busy=true;render();try{const next=await saveCourse(db,{type,id,at,answer:wasAnswer,elapsedMs,expectedRevision:state.revision});state=next;selected=null;
   if(type==='answer'||type==='hint'){feedback={id,q,correct:type==='answer'&&isRight(q,wasAnswer)};if(mode==='review'&&!feedback.correct)repairId=id;else if(repairId===id&&itemProgress(state,id).stage>=3)repairId=null;}
   say('Progress saved on this device.');try{channel?.postMessage('course-changed');onCommit();}catch{}
  }catch(e){say(e.message);failed=true;pending=true;}
  finally{busy=false;render();if(pending){pending=false;refresh();}if(route==='learn'&&(type==='answer'||type==='hint')&&feedback)$('course-continue').focus({preventScroll:true});}
 }
 $('course-home-start').addEventListener('click',startRecommended);$('course-home-review').addEventListener('click',openReview||startReview);$('course-review').addEventListener('click',startReview);
 $('course-finish-next').addEventListener('click',()=>{const l=state&&recommend(state);if(l){selectLesson(l.id);openPlayer(l.id);}});
 $('course-check').addEventListener('click',()=>commit('answer'));$('course-hint').addEventListener('click',()=>commit('hint'));
 $('course-continue').addEventListener('click',()=>{if(feedback){feedback=null;selected=null;render();$('course-title').focus({preventScroll:true});}else commit('introduce');});
 document.addEventListener('visibilitychange',()=>{syncClock();if(document.hidden)clearTimeout(dueTimer);else refresh();});window.addEventListener('focus',refresh);
 return {refresh,setDb(v){db=v;if(db&&'BroadcastChannel'in window&&!channel){channel=new BroadcastChannel('myspace-app-overtone-curriculum');channel.onmessage=refresh;}if(db){if(!state)say('Loading learning progress…');refresh();}else {failed=true;say('Local learning storage is unavailable.');render();}},setGuitar(s){left=s.orientation==='left';if(state)render();},route(v){route=v;syncClock();if(v==='home'||v==='learn'||v==='progress')refresh();}};
}
