import {sound} from '../sound.js';
import {ITEMS,LESSONS,GROUPS,lessonById,showNote,noteAt,STRING_NAMES} from './catalog.js';
import {itemProgress,dueItems,isRight} from './model.js';
import {readCourse,saveCourse} from './store.js';
import {GAMES,reviewQueue,planRound,studyQuestion,queueAfter} from './study-model.js';
import {el,structureDiagram,fretChoices} from './visual.js';
const $=id=>document.getElementById(id);
const phase={discover:'Learn',guided:'Guided practice',recall:'Independent recall',review:'Spaced review',practice:'Early replay'};
function button(label,fn,cls='ms-button'){const b=el('button',label,cls);b.type='button';b.addEventListener('click',fn);return b;}
export function connectStudy({onCommit=()=>{}}={}){
 let db=null,state=null,visible='',left=false,busy=false,loading=false,pending=false,failed=false,run=null,channel=null,timer=null,since=null,elapsed=0;
 const host=()=>run?$(run.kind==='game'?'study-game-run':'study-deck-run'):null;
 const active=()=>run&&(run.kind==='game'?'games':'flashcards')===visible;
 function stopClock(){if(since!==null){elapsed+=Math.max(0,performance.now()-since);since=null;}}
 function startClock(){stopClock();if(active()&&!document.hidden&&!busy&&!loading&&!failed&&run.queue.length&&!run.feedback)since=performance.now();}
 function resetClock(){stopClock();elapsed=0;startClock();}
 function status(msg){$('study-game-status').textContent=msg;$('study-deck-status').textContent=msg;}
 function schedule(){clearTimeout(timer);if(!state||document.hidden)return;const now=Date.now(),next=Math.min(...Object.values(state.items).filter(r=>r.stage>=3&&r.dueAt>now).map(r=>r.dueAt));if(Number.isFinite(next))timer=setTimeout(()=>{if(!busy)render();},Math.min(2147483647,Math.max(50,next-now+10)));}
 function option(value,label=value){const o=el('option',label);o.value=value;return o;}
 for(const group of GROUPS.filter(g=>LESSONS.some(l=>l.group===g&&!['spot','pick'].includes(ITEMS[l.items[0]].kind))))$('study-deck-topic').append(option(group));
 function gameCards(){
  const h=$('study-games');h.replaceChildren();
  for(const g of GAMES){
   const card=el('article',undefined,'study-game-tile'),title=el('h3',g.name),copy=el('p',g.description,'muted small'),select=el('select',undefined,'ms-input');
   select.setAttribute('aria-label',g.name+' lesson');select.append(option('','Recommended'));
   for(const l of LESSONS.filter(l=>l.group===g.group&&!['spot','pick'].includes(ITEMS[l.items[0]].kind)))select.append(option(l.id,l.title));
   // Keep selection when the model refreshes.
   select.value=gameSelections[g.id]||'';select.addEventListener('change',()=>{gameSelections[g.id]=select.value;});
   const start=button('Play',()=>startRound('game',{mode:'game',group:g.group,lessonId:select.value},g.name),'ms-button ms-button--primary');start.disabled=!state||busy||failed||loading;
   card.append(title,copy,select,start);h.append(card);
  }
 }
 const gameSelections={};
 function startRound(kind,config,name){
  if(!state||busy||failed||loading)return;
  const ids=planRound(state,config);if(!ids.length){status('Nothing in this selection yet. Try learning a new lesson.');return;}
  run={kind,name,queue:ids,initial:ids.length,completed:0,steps:0,hits:0,misses:0,combo:0,best:0,feedback:null,selected:null,choosing:kind==='game',revision:state.revision};
  status('');resetClock();render();host()?.querySelector('h3')?.focus({preventScroll:true});
 }
 function abandon(){if(busy)return;run=null;resetClock();status('Round closed. Any completed learning steps are saved.');render();}
 function renderRun(){
  $('study-game-run').hidden=!(run&&run.kind==='game');$('study-deck-run').hidden=!(run&&run.kind==='deck');
  $('study-game-menu').hidden=!!run&&run.kind==='game';$('study-deck-menu').hidden=!!run&&run.kind==='deck';
  // One teaching activity at a time; switching tabs pauses, starting another replaces only the transient round.
  const target=host();if(!target)return;target.replaceChildren();
  const line=el('div',undefined,'study-run-top'),counter=el('span',run.completed+' / '+run.initial+' facts · '+run.steps+' steps','muted small'),close=button('End round',abandon,'text-button');close.disabled=busy;line.append(counter,close);target.append(line);
  if(!run.queue.length||run.steps>=30&&!run.feedback){const title=el('h3',run.completed===run.initial?'Round complete':'Good stopping point');title.tabIndex=-1;target.append(title,el('p',run.completed+' facts finished · '+run.hits+' correct independent answers · '+run.misses+' missed or revealed. Saved learning progress carries into your lessons.','muted'),button('Back to '+(run.kind==='game'?'games':'flashcards'),abandon,'ms-button ms-button--primary'));return;}
  const now=Date.now(),id=run.feedback?.id||run.queue[0],item=ITEMS[id],q=run.feedback?.q||studyQuestion(state,id,now),reveal=q.stage==='discover'||q.stage==='guided'||!!run.feedback;
  const shown=JSON.stringify([q.stage,q.prompt,q.answer]);if(run.shown&&run.shown!==shown&&!run.feedback){run.selected=null;run.choosing=run.kind==='game';}run.shown=shown;
  const header=el('div',undefined,'study-run-heading'),title=el('h3',q.stage==='discover'?'Learn this fact':q.prompt);title.tabIndex=-1;
  header.append(el('span',run.name+' · '+phase[q.stage],'studio-kicker'),title);
  if(run.kind==='game')header.append(el('p','Recall streak '+run.combo+' · best '+run.best,'muted small'));
  target.append(header);
  const diagram=el('div',undefined,'study-visual');
  if(!structureDiagram(diagram,item,{reveal,selected:run.selected})&&item.kind==='fret'){
   const line=el('div',undefined,'study-note-context');line.append(el('span',STRING_NAMES[item.string]+' string','muted small'),el('strong',q.reverse&&!reveal?'Find '+showNote(item.answer):item.openOnly?'Open string '+item.string:'Fret '+item.fret),el('strong',reveal?showNote(item.answer):'?', 'study-note-dot'));diagram.append(line);
   if(reveal&&!item.openOnly){const around=el('div',undefined,'study-landmarks');for(const f of [0,3,5,7,12])around.append(el('span',f+' · '+showNote(noteAt(item.string,f))));diagram.append(around);}
  }
  if(diagram.children.length)target.append(diagram);
  if(reveal)target.append(el('p',showNote(item.explain),'course-explanation'));
  if(run.feedback){const feedback=el('p',run.feedback.q.stage==='discover'?'Fact introduced.':run.feedback.correct?'Correct.':run.feedback.q.practice?'Study the answer. This early replay does not change the review schedule.':'Not quite — study the answer and try again.','course-feedback');feedback.dataset.correct=String(run.feedback.correct);target.append(feedback,button('Continue',advance,'ms-button ms-button--primary study-continue'));return;}
  if(q.stage==='discover'){const b=button('Got it',()=>commit('introduce'),'ms-button ms-button--primary');b.disabled=busy||failed;target.append(b);return;}
  const actions=el('div',undefined,'study-run-actions'),choose=val=>{run.selected=val;renderRun();host()?.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});};
  if(run.kind==='deck'&&!run.choosing&&q.stage!=='guided'){
   const b=button('I have an answer',()=>{run.choosing=true;renderRun();},'ms-button ms-button--primary');b.disabled=busy||failed;actions.append(b);
  }else{
   const choices=el('div',undefined,'course-choices study-choices');
   if(q.reverse){choices.classList.toggle('course-fret-choices',true);fretChoices(choices,item,q,{left,selected:run.selected,disabled:busy||failed,onSelect:choose});}
   else for(const value of q.options){const b=button(showNote(value),()=>choose(value),'course-choice');b.disabled=busy||failed;b.setAttribute('aria-pressed',String(run.selected===value));choices.append(b);}
   target.append(choices);const check=button('Check answer',()=>commit('answer'),'ms-button ms-button--primary');check.disabled=busy||failed||run.selected===null;actions.append(check);
  }
  const hint=button('Show answer',()=>commit('hint'),'ms-button');hint.disabled=busy||failed;actions.append(hint);target.append(actions);
 }
 function render(){
  const ready=!!state&&!failed&&!loading&&!busy,group=$('study-deck-topic').value||'all',review=state?reviewQueue(state,Date.now(),group):[],due=state?dueItems(state).filter(id=>!['spot','pick'].includes(ITEMS[id].kind)).filter(id=>group==='all'||lessonById(ITEMS[id].lesson).group===group).length:0;
  $('study-deck-due').textContent=state?String(due):'—';$('study-deck-repair').textContent=state?String(review.length-due):'—';
  $('study-deck-review').disabled=!ready||!review.length;
  $('study-deck-new').disabled=!ready||!planRound(state,{mode:'new',group}).length;
  $('study-deck-topic').disabled=busy;
  if(!(run&&run.kind==='game'))gameCards();else if(!state)$('study-games').replaceChildren();
  if(state)renderRun();schedule();startClock();
 }
 function advance(){
  if(busy||!run||!run.feedback)return;
  const f=run.feedback;
  const next=queueAfter(run.queue,f.id,state,f.q);if(!next.includes(f.id))run.completed++;
  run.queue=next;run.feedback=null;run.shown=null;run.selected=null;run.choosing=run.kind==='game';resetClock();render();host()?.querySelector('h3')?.focus({preventScroll:true});
 }
 async function commit(type){
  if(!state||!run||busy||loading||failed||run.feedback||!active())return;
  const id=run.queue[0],at=Math.max(Date.now(),itemProgress(state,id).lastAt),q=studyQuestion(state,id,at),answer=run.selected;
  if(type==='answer'&&!q.options.includes(answer))return;
  if(type==='introduce'&&q.stage!=='discover')return;
  if(type==='hint'&&q.stage==='discover')return;
  // If a future review became due mid-card, do not submit the previously displayed answer under a different question.
  if(run.shown&&JSON.stringify([q.stage,q.prompt,q.answer])!==run.shown){run.selected=null;run.choosing=run.kind==='game';status('This card is now due. Answer the updated prompt.');render();return;}
  stopClock();busy=true;const duration=Math.round(Math.min(120000,elapsed));render();
  try{
   if(!q.practice){state=await saveCourse(db,{id,type,answer,at,elapsedMs:duration,expectedRevision:state.revision});run.revision=state.revision;try{channel?.postMessage('course-changed');onCommit();}catch{}}
   const correct=type==='introduce'||type==='answer'&&isRight(q,answer);run.steps++;
   if(type!=='introduce'&&!correct){run.misses++;run.combo=0;}
   else if(correct&&['recall','review','practice'].includes(q.stage)){run.hits++;run.combo++;run.best=Math.max(run.best,run.combo);}
   if(type!=='introduce')(correct?()=>sound.right({combo:Math.max(1,run.combo)}):sound.wrong)();
   run.feedback={id,q,correct};run.selected=null;
   status(q.practice?'Early replay · schedule unchanged.':'Progress saved.');
  }catch(e){status(e.message||'Could not save learning progress.');pending=true;}
  finally{busy=false;render();if(active()&&run?.feedback)host()?.querySelector('.study-continue')?.focus({preventScroll:true});if(pending){pending=false;refresh();}}
 }
 async function refresh(){
  if(!db)return;if(busy||loading){pending=true;return;}loading=true;stopClock();
  try{const next=await readCourse(db);if(run&&next.revision!==run.revision){run=null;status('Learning changed in another view or tab. Start a fresh round; saved progress is kept.');}state=next;failed=false;}
  catch(e){failed=true;status(e.message);}
  finally{loading=false;render();if(pending){pending=false;refresh();}}
 }
 $('study-deck-topic').addEventListener('change',render);
 $('study-deck-review').addEventListener('click',()=>startRound('deck',{mode:'review',group:$('study-deck-topic').value,limit:5},'Adaptive review'));
 $('study-deck-new').addEventListener('click',()=>startRound('deck',{mode:'new',group:$('study-deck-topic').value,limit:4},'New cards'));
 window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{stopClock();if(!document.hidden)refresh();else clearTimeout(timer);});
 return {setDb(v){db=v;if(db&&'BroadcastChannel'in window){channel=new BroadcastChannel('myspace-app-overtone-curriculum');channel.onmessage=refresh;}if(db)refresh();else{failed=true;status('Local storage unavailable.');render();}},refresh,setGuitar(s){left=s.orientation==='left';if(state)render();},setVisible(v){if(v===visible)return;visible=v;startClock();if(v)refresh();}};
}
