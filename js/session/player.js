// Runs a session: warm up, learn, quick mix. One question per screen; one tap answers.
import {lessonAvailable} from '../curriculum/availability.js';
import {ITEMS,lessonById,showNote} from '../curriculum/catalog.js';
import {itemProgress} from '../curriculum/model.js';
import {readCourse,saveCourse} from '../curriculum/store.js';
import {queueAfter} from '../curriculum/study-model.js';
import {olderFacts} from '../curriculum/older.js';
import {structureDiagram} from '../curriculum/visual.js';
import {lockPage,unlockPage} from '../lessons/screen.js';
import {sound,midiAt} from '../sound.js';
import {createNeck,legend} from '../lessons/neck.js';
import {hasPlayer} from '../lessons/player.js';
import {cardFor,gradeChoice,gradeTap} from './card.js';
import {planSession,mixItems,stepsLeft,returning,fullName,lessonName} from './plan.js';
const $=id=>document.getElementById(id);
const NAMES={warm:'Warm up',mix:'Quick mix'},STEP_LIMIT=60,LOOK_BACK=3,RETRY_GAP=2;
const plural=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
export function connectSession({run:xp,openFretboard=async()=>false,onCommit=()=>{}}={}){
 const dialog=$('session-player'),neck=createNeck($('session-neck'),{onTap:(s,f)=>answerTap(s,f)});
 let db=null,left=false,course=null,run=null,card=null,verdict=null,hint='',busy=false,since=0,token=0;
 const part=()=>run?.parts[0]||null;
 function remaining(){return run.parts.reduce((n,p)=>n+(p.kind==='board'?3:p.kind==='mix'&&!p.queue?2:p.queue.reduce((m,id)=>m+(p.kind==='mix'?1:stepsLeft(course,id)),0)),0);}
 function progress(){const gone=1-remaining()/run.total;run.shown=Math.max(run.shown,Math.min(1,gone));$('session-bar').value=run.shown;}
 async function begin(parts,name,prefer=''){
  if(!parts.length)return false;
  run={parts,name,prefer,combo:0,total:1,shown:0,steps:0,reviewed:new Set(),learned:new Set(),mixRight:0,mixTotal:0,board:[],asked:new Set(),fresh:[],last:null};run.total=Math.max(1,remaining());
  if(!dialog.open){run.opener=document.activeElement;dialog.showModal();lockPage();}
  xp.begin();await step();return true;
 }
 async function load(){if(!db)throw Error('Local learning storage is unavailable.');course=await readCourse(db);}
 async function launch(make){
  if(dialog.open||busy)return false;busy=true;$('course-status').textContent='';
  try{await load();busy=false;return await make();}catch(e){$('course-status').textContent=e.message;return false;}finally{busy=false;}
 }
 const sessionParts=()=>{const p=planSession(course),parts=[];if(p.warm.length)parts.push({kind:'warm',queue:p.warm});if(p.lesson)parts.push(hasPlayer(p.lesson.id)?{kind:'board',lesson:p.lesson}:{kind:'learn',lesson:p.lesson,queue:p.lesson.items.filter(id=>itemProgress(course,id).stage<3)});if(p.mix)parts.push({kind:'mix'});return parts;};
 // Moves to the next card, part or the finish screen.
 async function step(){
  verdict=null;hint='';card=null;const mine=token;
  while(part()){
   const p=part();
   if(p.kind==='board'){
    progress();blank(fullName(p.lesson));
    const opened=await openFretboard(p.lesson.id,{exitLabel:run.parts.length>1?'Continue':'Done',nested:true,onExit:async (done,asked=[])=>{if(mine!==token||!dialog.open)return;if(!done){dialog.close();return;}lockPage();run.board.push(fullName(p.lesson));run.fresh.push(...p.lesson.items);asked.forEach(id=>run.asked.add(id));run.parts.shift();try{await load();}catch{}await step();}});
    if(!opened)dialog.close();return;
   }
   if(p.kind==='mix'&&!p.queue)p.queue=mixItems(course,Date.now(),{fresh:run.fresh,skip:run.asked});
   if(!p.queue.length||run.steps>=STEP_LIMIT){run.parts.shift();continue;}
   leaveGap(p);card=cardFor(course,p.queue[0]);since=performance.now();render(true);return;
  }
  progress();finish();
 }
 // Puts older questions before a recall that would otherwise follow straight after its own answer.
 function leaveGap(p){
  const id=p.queue[0];if(p.kind==='mix'||itemProgress(course,id).stage!==2)return;
  const count=run.last===id?RETRY_GAP:p.kind==='learn'&&!p.gap?LOOK_BACK:0;if(!count)return;p.gap=true;
  const back=olderFacts(course,{exclude:[...p.queue,...run.asked,...(p.lesson?.items||[])]}).slice(0,count);
  p.back=new Set([...(p.back||[]),...back]);p.queue=[...back,...p.queue];
 }
 function blank(title){$('session-work').hidden=$('session-foot').hidden=true;$('session-part').textContent=title;}
 function render(focus=false){
  if(!card)return;$('session-work').hidden=$('session-foot').hidden=false;progress();
  const p=part();$('session-part').textContent=p.back?.has(card.id)?'Look back':NAMES[p.kind]||lessonName(p.lesson).title;$('session-title').textContent=card.title;$('session-text').textContent=card.text;$('session-text').hidden=!card.text;
  const visual=$('session-visual'),item=ITEMS[card.id];$('session-neck').hidden=!card.neck;$('session-legend').hidden=!card.legend;
  visual.hidden=!!card.neck&&!item.tab||!structureDiagram(visual,item,{reveal:card.teach||!!verdict,selected:null});
  if(card.neck){
   const marks=verdict?card.neck.full:card.neck.marks;
   neck.render({frets:card.neck.frets,marks,interactive:card.kind==='neck'&&!verdict&&!busy,left,small:card.kind==='choice',label:'Guitar neck, frets '+card.neck.frets[0]+' to '+card.neck.frets.at(-1)});
   if(card.legend)legend($('session-legend'),marks.map(m=>m.role));
  }
  const choices=$('session-choices');choices.hidden=card.kind!=='choice';choices.dataset.long=String(card.choices.some(c=>c.length>5));
  choices.replaceChildren(...(card.kind==='choice'?card.choices:[]).map(value=>{const b=document.createElement('button');b.type='button';b.className='session-choice';b.textContent=showNote(value);b.setAttribute('aria-disabled',String(!!verdict||busy));if(verdict)b.dataset.state=value===card.q.answer?'right':value===verdict.answer?'wrong':'';b.addEventListener('click',()=>answerChoice(value));return b;}));
  const foot=$('session-foot');foot.dataset.state=verdict?(verdict.right?'right':'wrong'):'';
  $('session-result').textContent=verdict?(verdict.right?'Yes. ':verdict.note?verdict.note+' ':'')+card.answer:hint;$('session-detail').textContent=verdict?card.reason:'';
  $('session-next').hidden=!card.teach&&!verdict;$('session-next').textContent=card.teach?'Got it':'Next';$('session-help').hidden=card.teach||!!verdict;
  if(verdict)$('session-next').focus({preventScroll:true});else if(focus){$('session-work').scrollTop=0;$('session-title').focus({preventScroll:true});}
 }
 async function save(type,answer){
  const at=Math.max(Date.now(),itemProgress(course,card.id).lastAt),elapsedMs=Math.round(Math.min(120000,Math.max(0,performance.now()-since)));
  course=await saveCourse(db,{type,id:card.id,at,answer,elapsedMs,expectedRevision:course.revision},{onXP:xp.scopedGain?.()??xp.gain});try{onCommit();}catch{}
 }
 // Saves first, then shows the verdict, so the screen never claims progress that was lost.
 async function settle(type,answer,outcome){
  if(busy||verdict||!card)return;busy=true;const mine=token,p=part(),current=card,was=itemProgress(course,card.id).stage;
  try{
   if(!current.q.practice)await save(type,answer);if(mine!==token)return;
   run.steps++;run.last=current.id;run.asked.add(current.id);const now=itemProgress(course,current.id).stage;
   if(p.kind==='mix'){run.mixTotal++;if(outcome.right)run.mixRight++;}
   else if(p.kind==='warm')run.reviewed.add(current.id);
   if(was<3&&now>=3)run.learned.add(current.id);
   p.queue=p.kind==='mix'?p.queue.slice(1):queueAfter(p.queue,current.id,course,current.q);
   busy=false;if(current.teach){await step();return;}
   verdict=outcome;run.combo=outcome.right?run.combo+1:0;
   if(!outcome.right)sound.wrong();else if(current.legend&&current.neck?.full.length>2)sound.chord(current.neck.full.map(m=>midiAt(m.string,m.fret)));else sound.right({midi:current.target?midiAt(current.target.string,current.target.fret):null,combo:run.combo});
   render();
  }catch(e){
   busy=false;if(mine!==token)return;try{await load();card=cardFor(course,current.id);}catch{}
   verdict=null;hint=e.message;render();
  }finally{busy=false;}
 }
 function answerChoice(value){if(!card||verdict||busy)return;const g=gradeChoice(card,value);settle('answer',value,{right:g.result==='right',answer:value,note:'Not quite.'});}
 function answerTap(string,fret){
  if(!card||card.kind!=='neck'||verdict||busy)return;const g=gradeTap(card,string,fret);if(g.result==='ignored')return;
  if(g.result==='elsewhere'){hint=g.message;render();neck.flash(string,fret);return;}
  const right=g.result==='right';settle(right?'answer':'hint',right?g.answer:undefined,{right,note:g.message}).then(()=>{if(!right&&verdict)neck.flash(string,fret);});
 }
 function finish(){
  const rows=[];if(run.reviewed.size)rows.push(['Warm up',plural(run.reviewed.size,'fact')+' revisited']);
  for(const name of run.board)rows.push(['Lesson',name]);if(run.learned.size)rows.push(['Learned',plural(run.learned.size,'new fact')]);
  if(run.mixTotal)rows.push(['Quick mix',run.mixRight+' of '+run.mixTotal+' right']);
  const back=returning(course);
  xp.finish({title:run.name?run.name+', done':'Lesson done',step:'learn',rows,prefer:run.prefer,note:back?plural(back,'fact')+' will come back by tomorrow, so you remember '+(back===1?'it.':'them.'):'Your progress is saved on this device.'});
  dialog.close();
 }
 $('session-next').addEventListener('click',()=>{if(busy||!card)return;if(card.teach)settle('introduce',undefined,{right:true});else if(verdict)step();});
 $('session-help').addEventListener('click',()=>settle('hint',undefined,{right:false,note:''}));
 $('session-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{token++;const back=run?.opener;run=null;card=null;verdict=null;unlockPage();onCommit();if(back?.isConnected)back.focus({preventScroll:true});});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)since=performance.now();});
 return {
  setDb(v){db=v;},setGuitar(s){left=s.orientation==='left';if(dialog.open&&card)render();},
  start(){return launch(()=>begin(sessionParts(),''));},
  openLesson(id,prefer='lesson'){
   const lesson=lessonById(id);if(!lesson)return Promise.resolve(false);if(hasPlayer(id))return launch(()=>lessonAvailable(course,id)?openFretboard(id):false);
   return launch(()=>{if(!lessonAvailable(course,id))return false;const open=lesson.items.filter(i=>itemProgress(course,i).stage<3);return begin([open.length?{kind:'learn',lesson,queue:open}:{kind:'mix',queue:[...lesson.items]}],lessonName(lesson).title,prefer);});
  },
  close(){if(dialog.open)dialog.close();}
 };
}
