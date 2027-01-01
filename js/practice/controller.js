import {TOPICS,defaultConfig,validConfig} from './questions.js';
import {createSession,questionsFor,summarise} from './session.js';
import {readActive,readRecent,startSession,commitSession} from './store.js';
import {practiceBoard} from './board.js';
import {createBoardView} from '../explorer/board.js';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const setOptions=(s,options)=>s.replaceChildren(...options.map(([value,label])=>{const o=el('option',label);o.value=value;return o;}));
const clock=()=>performance.now();
const now=()=>new Date().toISOString();
const dateLabel=s=>new Date(s).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const duration=ms=>{const n=Math.round(ms/1000);return Math.floor(n/60)+'m '+n%60+'s';};
export function connectPractice(root,progress,{onCommit=()=>{}}={}){
 const $=id=>root.querySelector('#'+id);
 let db=null,active=null,recent=[],guitar={fretCount:24,orientation:'right'},screen='setup',currentRoute='',busy=false,selected=[],finished=null,readSeq=0,channel=null,confirmEnd=false;
 let timerKey='',elapsed=0,since=null;
 const board=createBoardView($('pr-board'),{onSelect:p=>{if(!busy&&active?.phase==='question'&&question()?.kind==='position'){selected=[p.string+':'+p.fret];renderQuestion();}}});
 setOptions($('pr-topic'),Object.entries(TOPICS));
 function question(){return active?questionsFor(active)[active.index]:null;}
 function syncClock(){
  if(since!==null){elapsed+=Math.max(0,clock()-since);since=null;}
  const key=active?.phase==='question'?active.id+':'+active.index:'';
  if(key!==timerKey){timerKey=key;elapsed=0;}
  if(key&&screen==='session'&&currentRoute==='train'&&!document.hidden&&!busy)since=clock();
 }
 function elapsedNow(){return Math.min(86400000,elapsed+(since===null?0:Math.max(0,clock()-since)));}
 function configureFrets(reset=false){
  const min=$('pr-min'),max=$('pr-max'),oldMin=Number(min.value),oldMax=Number(max.value);
  const values=Array.from({length:guitar.fretCount+1},(_,i)=>[String(i),i===0?'Open (0)':String(i)]);
  setOptions(min,values);setOptions(max,values);
  min.value=String(reset?0:Math.min(oldMin,guitar.fretCount));
  max.value=String(reset?Math.min(5,guitar.fretCount):Math.max(Number(min.value),Math.min(oldMax,guitar.fretCount)));
 }
 configureFrets(true);
 $('pr-min').addEventListener('change',()=>{if(Number($('pr-min').value)>Number($('pr-max').value))$('pr-max').value=$('pr-min').value;});
 $('pr-max').addEventListener('change',()=>{if(Number($('pr-min').value)>Number($('pr-max').value))$('pr-min').value=$('pr-max').value;});
 function config(){
  const group=$('pr-strings').value,strings=group==='all'?[1,2,3,4,5,6]:group==='top'?[1,2,3]:group==='bottom'?[4,5,6]:[Number(group)];
  return {...defaultConfig(guitar.fretCount),topic:$('pr-topic').value,difficulty:$('pr-difficulty').value,count:Number($('pr-count').value),minFret:Number($('pr-min').value),maxFret:Number($('pr-max').value),strings};
 }
 function renderHistory(){
  const host=progress.querySelector('#pr-history');host.replaceChildren();
  progress.querySelector('#pr-history-empty').hidden=recent.length>0;
  for(const s of recent){
   const m=summarise(s),row=el('article',undefined,'panel pr-history-item');
   const details=el('div'),heading=el('strong',TOPICS[s.config.topic]),sub=el('p',dateLabel(s.endedAt)+' · '+(s.phase==='ended'?'Ended early':'Completed')+' · '+m.answered+'/'+m.total+' answered','muted small');
   details.append(heading,sub);
   const result=el('strong',m.accuracy===null?'—':m.accuracy+'%','pr-score');row.append(details,result);host.append(row);
  }
 }
 function renderQuestion(){
  if(!active)return;
  const q=question(),feedback=active.phase==='feedback',a=feedback?active.results[active.index]:null,answer=feedback?a.response:selected;
  $('pr-counter').textContent='Question '+(active.index+1)+' of '+active.config.count;
  $('pr-progress').max=active.config.count;$('pr-progress').value=active.results.length;
  $('pr-topic-label').textContent=TOPICS[q.topic];$('pr-prompt').textContent=q.prompt;
  $('pr-instruction').textContent=q.kind==='multi'?'Select every correct pitch, then check your answer.':q.kind==='position'?'Tap any matching fret, then check your answer.':'Choose one answer, then check it.';
  $('pr-board-holder').hidden=!q.board;
  if(q.board)board.render(practiceBoard(q,active.config,guitar.orientation,answer,feedback),guitar.orientation,{concealPitches:!feedback,interactive:q.kind==='position'&&!feedback});
  const choices=$('pr-choices'),focusId=choices.contains(document.activeElement)?document.activeElement.dataset.choice:null;
  choices.replaceChildren();choices.hidden=q.kind==='position';
  for(const o of q.options){
   const b=el('button',o.label,'pr-choice');b.type='button';b.dataset.choice=o.id;b.setAttribute('aria-pressed',String(answer.includes(o.id)));
   b.dataset.result=feedback?(q.correct.includes(o.id)?'correct':answer.includes(o.id)?'incorrect':'neutral'):'neutral';
   b.disabled=feedback||busy;
   b.addEventListener('click',()=>{if(busy||active?.phase!=='question')return;selected=q.kind==='multi'?(selected.includes(o.id)?selected.filter(x=>x!==o.id):[...selected,o.id]):[o.id];renderQuestion();});
   choices.append(b);
  }
  if(focusId&&!feedback){const b=[...choices.children].find(x=>x.dataset.choice===focusId);b?.focus({preventScroll:true});}
  $('pr-hint-text').hidden=!active.hint;$('pr-hint-text').textContent=active.hint?q.hint:'';
  $('pr-feedback').hidden=!feedback;
  if(feedback){
   $('pr-feedback').dataset.outcome=a.outcome;
   $('pr-feedback-title').textContent=a.outcome==='correct'?'Correct!':a.outcome==='skipped'?'Skipped':'Not quite';
   $('pr-feedback-answer').textContent=q.kind==='position'?q.explanation:'Answer: '+q.answerLabel;
   $('pr-feedback-explanation').textContent=q.kind==='position'?'':q.explanation;
  }
  $('pr-submit').hidden=feedback;$('pr-submit').disabled=busy||!selected.length;
  $('pr-skip').hidden=feedback;$('pr-skip').disabled=busy;
  $('pr-hint').hidden=feedback||active.hint;$('pr-hint').disabled=busy;
  $('pr-next').hidden=!feedback;$('pr-next').disabled=busy;$('pr-next').textContent=active.index===active.config.count-1?'View results':'Next question';
  $('pr-pause').disabled=busy;$('pr-end').disabled=busy;
  $('pr-end-confirm').hidden=!confirmEnd;$('pr-end-yes').disabled=busy;
 }
 function renderResults(){
  if(!finished)return;
  const m=summarise(finished);
  $('pr-results-title').textContent=finished.phase==='complete'?'Practice complete':'Session ended';
  $('pr-accuracy').textContent=m.accuracy===null?'—':m.accuracy+'%';
  $('pr-result-correct').textContent=m.correct;
  $('pr-result-incorrect').textContent=m.incorrect;
  $('pr-result-skipped').textContent=m.skipped;
  $('pr-result-time').textContent=duration(m.elapsedMs);
  $('pr-result-total').textContent=finished.results.length+' of '+m.total+' questions attempted';
  const list=$('pr-mistakes');list.replaceChildren();const qs=questionsFor(finished);
  for(const [i,a] of finished.results.entries()){
   if(a.outcome==='correct')continue;
   const q=qs[i],r=el('li');r.append(el('strong',q.prompt),el('p',q.explanation,'muted small'));list.append(r);
  }
  $('pr-mistakes-empty').hidden=list.children.length>0;
 }
 function render(){
  $('pr-setup').hidden=screen!=='setup';$('pr-session').hidden=screen!=='session';$('pr-results').hidden=screen!=='results';
  $('pr-resume-box').hidden=!active;
  $('pr-resume-detail').textContent=active?TOPICS[active.config.topic]+' · '+active.results.length+'/'+active.config.count+' recorded':'';
  $('pr-config').hidden=!!active;
  $('pr-start').disabled=busy||!db||!!active;$('pr-resume').disabled=busy||!db;
  if(screen==='session')renderQuestion();else if(screen==='results')renderResults();
  renderHistory();syncClock();
 }
 const report=s=>{$('pr-status').textContent=s;};
 async function refresh(){
  if(!db||busy)return;const seq=++readSeq;
  try{
   const [saved,hist]=await Promise.all([readActive(db),readRecent(db)]);
   if(seq!==readSeq||busy)return;
   if(saved?.id!==active?.id||saved?.revision!==active?.revision){selected=[];confirmEnd=false;if(!saved&&screen==='session')screen='setup';}
   active=saved;recent=hist;render();
  }catch(e){if(seq===readSeq)report(e.message||'Practice data could not be read.');}
 }
 async function run(work,{keepSelection=false}={}){
  if(busy||!db)return;
  const previous=active;busy=true;++readSeq;syncClock();render();report('Saving…');
  try{
   const result=await work();
   if(['complete','ended'].includes(result.phase)){finished=result;active=null;screen='results';}
   else{active=result;screen='session';}
   if(!keepSelection)selected=[];confirmEnd=false;
   try{recent=await readRecent(db);}catch{}
   try{channel?.postMessage('practice-committed');}catch{}
   report('Saved on this device.');
   if(result.results.length>(previous?.id===result.id?previous.results.length:0)||result.phase==='complete'||result.phase==='ended')try{onCommit();}catch{}
  }catch(e){report(e.message||'Practice could not be saved.');}
  finally{busy=false;render();await refresh();}
 }
 function action(type,extra={}){
  if(!active||busy)return;
  const snapshot=active,details={type,expectedRevision:snapshot.revision,now:now(),elapsedMs:elapsedNow(),...extra};
  run(()=>commitSession(db,snapshot.id,details),{keepSelection:type==='hint'});
 }
 $('pr-start').addEventListener('click',()=>{
  const c=config();if(!validConfig(c)){report('Choose a valid practice range.');return;}
  try{
   const session=createSession(c,crypto.getRandomValues(new Uint32Array(1))[0],crypto.randomUUID(),now());
   run(()=>startSession(db,session));
  }catch(e){report(e.message);}
 });
 $('pr-resume').addEventListener('click',()=>{if(active&&!busy){screen='session';selected=[];render();}});
 $('pr-submit').addEventListener('click',()=>{if(selected.length)action('answer',{response:[...selected]});});
 $('pr-skip').addEventListener('click',()=>action('skip'));
 $('pr-hint').addEventListener('click',()=>action('hint'));
 $('pr-next').addEventListener('click',()=>action('next'));
 $('pr-pause').addEventListener('click',()=>{if(!busy){screen='setup';selected=[];confirmEnd=false;render();}});
 $('pr-end').addEventListener('click',()=>{confirmEnd=true;renderQuestion();});
 $('pr-end-no').addEventListener('click',()=>{confirmEnd=false;renderQuestion();});
 $('pr-end-yes').addEventListener('click',()=>action('end'));
 $('pr-again').addEventListener('click',()=>{screen='setup';finished=null;render();});
 document.addEventListener('visibilitychange',()=>{syncClock();if(!document.hidden)refresh();});window.addEventListener('focus',refresh);
 render();
 return {recommend({topic,difficulty,challenge=false}){
  if(!Object.hasOwn(TOPICS,topic)||!['foundation','developing','advanced'].includes(difficulty))return;
  if(active){report('Resume or end your current session before starting a new recommendation.');return;}
  screen='setup';finished=null;$('pr-topic').value=topic;$('pr-difficulty').value=difficulty;if(challenge){$('pr-count').value='10';$('pr-strings').value='all';$('pr-min').value='0';$('pr-max').value=String(Math.min(12,guitar.fretCount));}render();report(challenge?'Daily challenge selected. Complete five distinct questions without hints.':'Recommended practice selected. Adjust the settings or start.');
 },setDb(value){db=value;if(!db)report('Local storage unavailable. Practice cannot be saved.');if(db&&'BroadcastChannel' in window&&!channel){channel=new BroadcastChannel('myspace-app-overtone-practice');channel.onmessage=()=>{refresh();onCommit();};}render();refresh();},
  setGuitar(s){if(s.fretCount!==guitar.fretCount||s.orientation!==guitar.orientation){const changed=s.fretCount!==guitar.fretCount;guitar={fretCount:s.fretCount,orientation:s.orientation};if(changed)configureFrets();if(screen==='session')renderQuestion();}},
  route(route){currentRoute=route;syncClock();if(route==='train'||route==='progress'){render();refresh();}}};
}
