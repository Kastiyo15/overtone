// Full-screen lesson player: one idea or question per screen, controls within thumb reach.
import {startLesson,currentStep,isDone,stepComplete,visibleMarks,tap,choose,reveal,next,willRepeat,seenFacts} from './engine.js';
import {buildLesson,hasPlayer} from './index.js';
import {createNeck,legend} from './neck.js';
import {createRecorder} from './recorder.js';
import {itemProgress} from '../curriculum/model.js';
import {ITEMS} from '../curriculum/catalog.js';
import {statement} from '../session/card.js';
export {hasPlayer};
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
export function dueText(due,now=Date.now()){
 if(due<=now)return 'This is ready to review now.';
 const day=ms=>{const d=new Date(ms);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5;},gap=day(due)-day(now);
 return 'This comes back '+(gap<=0?'later today':gap===1?'tomorrow':'on '+new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(due))+' for a quick check.';
}
export function connectPlayer({onCommit=()=>{},onClose=()=>{}}={}){
 const dialog=$('lesson-player'),recorder=createRecorder({onCommit}),neck=createNeck($('lesson-neck'),{onTap:press});
 let lesson=buildLesson('triad-c-major'),state=startLesson(lesson),left=false,since=0,opener=null,opening=false,message='',onExit=null,picked=null;
 const save=events=>{const now=performance.now(),spent=now-since;if(events.length)since=now;recorder.record(events,{review:state.review},spent);};
 function render(focus=false){
  const step=currentStep(state),done=isDone(state);$('lesson-work').hidden=done;$('lesson-done').hidden=!done;$('lesson-foot').hidden=done;
  $('lesson-bar').max=state.steps.length;$('lesson-bar').value=state.index+(stepComplete(state)?1:0);
  if(done){renderDone(focus);return;}
  const complete=step.kind==='show'||stepComplete(state),repeat=willRepeat(state);
  $('lesson-title').textContent=step.title;$('lesson-text').textContent=state.rounds>1?'Once more from memory.':step.text||'';
  const marks=visibleMarks(state).map(m=>m.role==='ask'&&complete?{...m,role:'note',label:step.answer}:m);
  if(step.ghost&&!complete)marks.push({...step.ghost,role:'ghost'});
  $('lesson-neck').hidden=!step.frets||step.kind==='choose'&&!step.marks;
  if(!$('lesson-neck').hidden)neck.render({frets:step.frets,marks,interactive:step.kind==='place'&&!complete,left,small:step.kind==='choose',label:'Guitar neck, frets '+step.frets[0]+' to '+step.frets.at(-1)});
  $('lesson-legend').hidden=!lesson.legend;if(lesson.legend)legend($('lesson-legend'),marks.map(m=>m.role));
  const choices=$('lesson-choices');choices.hidden=step.kind!=='choose';choices.dataset.many=String(step.choices?.length>6);
  choices.replaceChildren(...(step.kind==='choose'?step.choices:[]).map(value=>{const b=el('button',value);b.type='button';b.className='session-choice';b.setAttribute('aria-disabled',String(complete));if(complete&&value===step.answer)b.dataset.state='right';else if(value===picked)b.dataset.state='wrong';b.addEventListener('click',()=>answer(value));return b;}));
  const won=step.kind!=='show'&&complete;$('lesson-foot').dataset.state=won?'right':message?'wrong':'';
  $('lesson-result').textContent=won?step.done[0]:message;
  $('lesson-detail').textContent=won?(repeat?'You needed a little help, so try it once more.':step.recall&&state.missed.length?'We’ll come back to this one soon.':step.done[1]):'';
  const following=state.steps[state.index+1];
  $('lesson-next').hidden=!complete;$('lesson-next').textContent=repeat?'Try again':!following?'Finish':step.kind==='show'&&following.kind!=='show'?'Try it':'Next';
  $('lesson-help').hidden=complete;
  if(focus)$('lesson-title').focus({preventScroll:true});
 }
 async function renderDone(focus){
  $('lesson-done-title').textContent=lesson.title.replace(' · ',', ');
  $('lesson-chords').replaceChildren(...lesson.facts.map(id=>el('li',statement(ITEMS[id]))));
  $('lesson-saved').textContent='Saving…';if(focus)$('lesson-done-title').focus({preventScroll:true});
  const ok=await recorder.settled(),finished=state;let text='Your progress could not be saved on this device.';
  if(ok!==false)try{const course=await recorder.read(),rows=lesson.facts.map(id=>itemProgress(course,id));text=rows.every(r=>r.stage>=3)?dueText(Math.min(...rows.map(r=>r.dueAt))):'This needs another go. Open the lesson again when you’re ready.';}catch{}
  if(ok!==false&&recorder.earned())text='+'+recorder.earned()+' XP. '+text;
  if(isDone(state)&&state===finished)$('lesson-saved').textContent=text;
 }
 function apply(r){
  if(r.result==='ignored')return false;
  state=r.state;message=r.message;save(r.events);render();if(stepComplete(state))$('lesson-next').focus({preventScroll:true});return true;
 }
 function press(string,fret){if(apply(tap(state,string,fret))&&message)neck.flash(string,fret);}
 function answer(value){picked=value;apply(choose(state,value));}
 function begin(review){state=startLesson(lesson,review);message='';picked=null;since=performance.now();render(true);save(seenFacts(state));}
 function advance(){if(isDone(state))return;state=next(state);message='';picked=null;render(true);save(seenFacts(state));$('lesson-work').scrollTop=0;}
 $('lesson-next').addEventListener('click',advance);
 $('lesson-help').addEventListener('click',()=>{const r=reveal(state);if(!r.role)return;state=r.state;message='';picked=null;save(r.events);render();if(stepComplete(state))$('lesson-next').focus({preventScroll:true});});
 $('lesson-again').addEventListener('click',()=>begin(false));
 for(const id of ['lesson-close','lesson-exit'])$(id).addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{document.documentElement.classList.remove('lesson-open');const back=opener,exit=onExit,done=isDone(state);opener=onExit=null;recorder.settled().then(()=>{onClose();exit?.(done,recorder.earned());});if(back?.isConnected)back.focus({preventScroll:true});});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)since=performance.now();});
 return {
  setDb(v){recorder.setDb(v);},setGuitar(s){left=s.orientation==='left';if(dialog.open)render();},
  async open(id,{exitLabel='Done',onExit:leave=null}={}){
   if(!hasPlayer(id)||dialog.open||opening)return false;opening=true;opener=document.activeElement;recorder.reset();let review=false;lesson=buildLesson(id);
   // Once learned, start from recall so that a review is real recall.
   try{const course=await recorder.read();review=lesson.facts.every(f=>itemProgress(course,f).stage>=3);}catch{}
   opening=false;onExit=leave;$('lesson-exit').textContent=exitLabel;dialog.setAttribute('aria-label',lesson.title.replace(' · ',', '));dialog.showModal();document.documentElement.classList.add('lesson-open');begin(review);return true;
  },
  close(){if(dialog.open)dialog.close();}
 };
}
