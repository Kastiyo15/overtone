// Full-screen lesson player: one idea or question per screen, controls within thumb reach.
import {LESSON_ID,FACTS,FRETS,SHAPES,startLesson,currentStep,isDone,stepComplete,visibleRoles,tap,reveal,next,willRepeat,seenFacts,fretsText} from './triad-lesson.js';
import {createNeck,legend} from './neck.js';
import {createRecorder} from './recorder.js';
import {itemProgress} from '../curriculum/model.js';
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
export const hasPlayer=id=>id===LESSON_ID;
export function dueText(due,now=Date.now()){
 if(due<=now)return 'C major is ready to review now.';
 const day=ms=>{const d=new Date(ms);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5;},gap=day(due)-day(now);
 return 'C major comes back '+(gap<=0?'later today':gap===1?'tomorrow':'on '+new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(due))+' for a quick check.';
}
export function connectPlayer({onCommit=()=>{},onClose=()=>{}}={}){
 const dialog=$('lesson-player'),recorder=createRecorder({onCommit}),neck=createNeck($('lesson-neck'),{onTap:press});
 let state=startLesson(),left=false,since=0,opener=null,opening=false,message='',onExit=null;
 const save=events=>{const now=performance.now(),spent=now-since;if(events.length)since=now;recorder.record(events,{review:state.review},spent);};
 function render(focus=false){
  const step=currentStep(state),done=isDone(state);$('lesson-work').hidden=done;$('lesson-done').hidden=!done;$('lesson-foot').hidden=done;
  $('lesson-bar').max=state.steps.length;$('lesson-bar').value=state.index+(stepComplete(state)?1:0);
  if(done){renderDone(focus);return;}
  const complete=step.kind==='show'||stepComplete(state),roles=visibleRoles(state),repeat=willRepeat(state);
  $('lesson-title').textContent=step.recall&&state.rounds>1?'Once more from memory':step.title;$('lesson-text').textContent=step.text;
  const shape=SHAPES[step.shape],marks=roles.map(r=>({...shape[r],label:shape[r].note}));if(step.ghost&&!complete)marks.push({...step.ghost,label:step.ghost.note,role:'ghost'});
  neck.render({frets:FRETS,marks,interactive:!complete,left,label:'Guitar neck, frets 3 to 7'});legend($('lesson-legend'),roles);
  const won=step.kind==='place'&&complete;$('lesson-foot').dataset.state=won?'right':message?'wrong':'';
  $('lesson-result').textContent=won?step.done[0]:message;
  $('lesson-detail').textContent=won?(repeat?'You needed a little help, so build it once more.':step.recall&&state.missed.length?'We’ll come back to this one soon.':step.done[1]):'';
  $('lesson-next').hidden=!complete;$('lesson-next').textContent=step.kind==='show'?(state.index===2?'Try it':'Next'):repeat?'Build it again':state.index===state.steps.length-1?'Finish':'Next';
  $('lesson-help').hidden=complete;
  if(focus)$('lesson-title').focus({preventScroll:true});
 }
 async function renderDone(focus){
  $('lesson-chords').replaceChildren(...[['C major','C'],['D major','D'],['D minor','Dm']].map(([name,key])=>{const li=document.createElement('li');li.append(el('strong',name),el('span','Frets '+fretsText(SHAPES[key])));return li;}));
  $('lesson-saved').textContent='Saving…';if(focus)$('lesson-done-title').focus({preventScroll:true});
  const ok=await recorder.settled();let text='Your progress could not be saved on this device.';
  if(ok!==false)try{const course=await recorder.read(),rows=Object.values(FACTS).map(id=>itemProgress(course,id));text=rows.every(r=>r.stage>=3)?dueText(Math.min(...rows.map(r=>r.dueAt))):'C major needs another go. Open this lesson again when you’re ready.';}catch{}
  if(isDone(state))$('lesson-saved').textContent=text;
 }
 function press(string,fret){
  const step=currentStep(state);if(!step||step.kind!=='place'||stepComplete(state))return;
  const r=tap(state,string,fret);if(r.result==='ignored')return;
  state=r.state;message=r.message;save(r.events);render();
  if(r.result!=='right')neck.flash(string,fret);else if(stepComplete(state))$('lesson-next').focus({preventScroll:true});
 }
 function begin(review){state=startLesson(review);message='';since=performance.now();render(true);save(seenFacts(state));}
 function advance(){if(isDone(state))return;state=next(state);message='';render(true);save(seenFacts(state));$('lesson-work').scrollTop=0;}
 $('lesson-next').addEventListener('click',advance);
 $('lesson-help').addEventListener('click',()=>{const r=reveal(state);if(!r.role)return;state=r.state;message='';save(r.events);render();if(stepComplete(state))$('lesson-next').focus({preventScroll:true});});
 $('lesson-again').addEventListener('click',()=>begin(false));
 for(const id of ['lesson-close','lesson-exit'])$(id).addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{document.documentElement.classList.remove('lesson-open');const back=opener,exit=onExit,done=isDone(state);opener=onExit=null;recorder.settled().then(()=>{onClose();exit?.(done);});if(back?.isConnected)back.focus({preventScroll:true});});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)since=performance.now();});
 return {
  setDb(v){recorder.setDb(v);},setGuitar(s){left=s.orientation==='left';if(dialog.open)render();},
  async open(id,{exitLabel='Done',onExit:leave=null}={}){
   if(!hasPlayer(id)||dialog.open||opening)return false;opening=true;opener=document.activeElement;recorder.reset();let review=false;
   // Once learned, start from an empty neck so that a review is real recall.
   try{const course=await recorder.read();review=Object.values(FACTS).every(f=>itemProgress(course,f).stage>=3);}catch{}
   opening=false;onExit=leave;$('lesson-exit').textContent=exitLabel;dialog.showModal();document.documentElement.classList.add('lesson-open');begin(review);return true;
  },
  close(){if(dialog.open)dialog.close();}
 };
}
