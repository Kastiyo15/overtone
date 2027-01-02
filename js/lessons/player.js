// Full-screen lesson player: one idea or question per screen, controls within thumb reach.
import {startLesson,currentStep,isDone,stepComplete,visibleMarks,tap,choose,reveal,next,willRepeat,seenFacts} from './engine.js';
import {lessonAvailable,lessonLearned} from '../curriculum/availability.js';
import {buildLesson,hasPlayer} from './index.js';
import {createNeck,legend} from './neck.js';
import {createRecorder} from './recorder.js';
import {lookBack,stepFacts} from './look-back.js';
import {itemProgress} from '../curriculum/model.js';
import {RETIRED} from '../curriculum/catalog.js';
import {drawChordBox} from '../guitar/chord-box.js';
import {drawTab} from '../guitar/tab.js';
import {OPEN_CHORDS,MORE_CHORDS} from '../guitar/chords.js';
import {lockPage,unlockPage} from './screen.js';
import {sound,midiAt} from '../sound.js';
export {hasPlayer};
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
export function dueText(due,now=Date.now()){
 if(due<=now)return 'This is ready to review now.';
 const day=ms=>{const d=new Date(ms);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5;},gap=day(due)-day(now);
 return 'This comes back '+(gap<=0?'later today':gap===1?'tomorrow':'on '+new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(due))+' for a quick check.';
}
export function connectPlayer({run,onReward=async()=>0,onCommit=()=>{},onClose=()=>{}}={}){
 const dialog=$('lesson-player'),recorder=createRecorder({onCommit,onXP:run.gain}),neck=createNeck($('lesson-neck'),{onTap:press});
 let lesson=buildLesson('triad-c-major'),state=startLesson(lesson),left=false,since=0,opener=null,opening=false,message='',onExit=null,picked=null,nested=false,older={},shown=0,asked=new Set();
 // From memory in a review is stronger evidence than a guided tap, so it also repairs a fact that had slipped.
 const evidence=events=>state.review?events.flatMap(e=>e.type==='recalled'?[{id:e.id,type:'guided'},e]:[e]):events;
 const save=found=>{const events=evidence(found),now=performance.now(),spent=now-since;if(events.length)since=now;recorder.record(events,{review:state.review||!!currentStep(state)?.back},spent,run.scopedGain?.()??run.gain);};
 function render(focus=false){
  const step=currentStep(state);if(isDone(state)){done();return;}
  // A retry makes the lesson longer; the bar waits instead of moving back.
  shown=Math.max(shown,(state.index+(stepComplete(state)?1:0))/state.steps.length);$('lesson-bar').value=shown;if(step.back)stepFacts(step).forEach(id=>asked.add(id));
  const keys=step.keys||lesson.keys;$('lesson-part').hidden=!step.back;$('lesson-part').textContent=step.back?'Look back: '+step.back:'';
  const complete=step.kind==='show'||stepComplete(state),repeat=willRepeat(state);
  $('lesson-title').textContent=step.title;$('lesson-text').textContent=state.rounds>1?'Once more from memory.':step.text||'';
  const marks=visibleMarks(state).map(m=>m.role==='ask'&&complete?{...m,role:'note',label:step.answer}:m);
  if(step.ghost&&!complete)marks.push({...step.ghost,role:'ghost'});
  $('lesson-neck').hidden=!step.frets||step.kind==='choose'&&!step.marks;
  if(!$('lesson-neck').hidden)neck.render({frets:step.frets,marks,interactive:step.kind==='place'&&!complete,left,small:step.kind==='choose',label:'Guitar neck, frets '+step.frets[0]+' to '+step.frets.at(-1)});
  $('lesson-box').hidden=!step.box;if(step.box)drawChordBox($('lesson-box'),OPEN_CHORDS[step.box]||MORE_CHORDS[step.box],{left});
  const rhythm=$('lesson-rhythm');rhythm.hidden=!step.rhythm;rhythm.dataset.long=String((step.rhythm?.length||0)>5);rhythm.replaceChildren(...(step.rhythm||[]).map(cue=>el('span',cue)));
  const tab=$('lesson-tab');tab.hidden=!step.tab;if(step.tab)drawTab(tab,step.tab);
  $('lesson-legend').hidden=!keys.length||$('lesson-neck').hidden;if(keys.length)legend($('lesson-legend'),marks.map(m=>m.role),keys);
  const hearButton=$('lesson-hear');hearButton.hidden=!step.listen||step.kind!=='show';hearButton.textContent=step.listen==='chord'?'Hear chord':'Hear notes';
  const choices=$('lesson-choices');choices.hidden=step.kind!=='choose';choices.dataset.many=String(step.choices?.length>6);choices.dataset.long=String(!!step.choices?.some(c=>c.length>5));
  choices.replaceChildren(...(step.kind==='choose'?step.choices:[]).map(value=>{const b=el('button',value);b.type='button';b.className='session-choice';b.setAttribute('aria-disabled',String(complete));if(complete&&value===step.answer)b.dataset.state='right';else if(value===picked)b.dataset.state='wrong';b.addEventListener('click',()=>answer(value));return b;}));
  // With nothing else left to ask in between, the retry follows straight on.
  const following=(repeat?next(state):state).steps[state.index+1],again=repeat&&!!following.round&&following.title===step.title;
  const won=step.kind!=='show'&&complete;$('lesson-foot').dataset.state=won?'right':message?'wrong':'';
  $('lesson-result').textContent=won?step.done[0]:message;
  $('lesson-detail').textContent=won?(repeat?'You needed a little help, so we’ll ask it again'+(again?'.':' in a moment.'):step.recall&&!step.back&&state.missed.length?'We’ll come back to this one soon.':step.done[1]):'';
  $('lesson-next').hidden=!complete;$('lesson-next').textContent=again?'Try again':!following?'Finish':step.kind==='show'&&following.kind!=='show'?'Try it':'Next';
  $('lesson-help').hidden=complete;
  if(focus)$('lesson-title').focus({preventScroll:true});
 }
 // Inside a daily session the next part follows straight on; on its own the lesson ends on the finish screen.
 function done(){
  const about=lesson,title=about.title.replace(' · ',', '),asks=about.facts.filter(id=>!RETIRED.has(id));
  // A lesson that only shows has nothing to recall, so finishing it is what pays.
  if(!asks.length)run.track(Promise.resolve(onReward({round:'read'})).then(run.scopedGain?.()??run.gain).catch(()=>{}));
  if(nested){dialog.close();return;}
  const note=run.track(recorder.settled().then(async ok=>{
   if(ok===false)return 'Your progress could not be saved on this device.';
   const course=await recorder.read(),rows=asks.map(id=>itemProgress(course,id));if(!rows.length)return '';return rows.every(r=>r.stage>=3)?dueText(Math.min(...rows.map(r=>r.dueAt))):'This needs another go. Open the lesson again when you’re ready.';
  }).catch(()=>''));
  run.finish({title:'Lesson done',step:'learn',prefer:'lesson',rows:[[title,asks.length?asks.length+(asks.length===1?' fact':' facts'):'Read']],note,again:{label:'Replay',run:()=>api.open(about.id)}});
  dialog.close();
 }
 // Each note found sounds at its own pitch; a finished shape is strummed.
 function hear(r){
  const step=currentStep(state);
  if(r.result==='wrong')sound.wrong();
  else if(r.result==='right'){
   const notes=visibleMarks(state).filter(m=>m.role!=='ask'),last=step.targets?.[state.placed.at(-1)];
   if(!stepComplete(state))sound.note(midiAt(last.string,last.fret));
   else if(step.strum)sound.strum(step.strum.map(([s,f])=>midiAt(s,f)));
   else if((step.back?step.legend:lesson.legend)&&notes.length===3&&step.kind==='place')sound.chord(notes.map(m=>midiAt(m.string,m.fret)));
   else sound.right({midi:last?midiAt(last.string,last.fret):null,combo:state.index+1});
  }
 }
 function apply(r){
  if(r.result==='ignored')return false;
  state=r.state;message=r.message;save(r.events);hear(r);render();if(stepComplete(state))$('lesson-next').focus({preventScroll:true});return true;
 }
 function press(string,fret){if(apply(tap(state,string,fret))&&message)neck.flash(string,fret);}
 function answer(value){picked=value;apply(choose(state,value));}
 function begin(review){state=startLesson(lesson,review,older);message='';picked=null;shown=0;asked.clear();since=performance.now();render(true);save(seenFacts(state));}
 function advance(){if(isDone(state))return;sound.stopPreview();state=next(state);message='';picked=null;render(true);save(seenFacts(state));$('lesson-work').scrollTop=0;}
 $('lesson-hear').addEventListener('click',()=>{const s=currentStep(state);if(!sound.isOn()){$('lesson-result').textContent='Sound is off. Tap the speaker to turn it on.';return;}if(s?.listen)sound.preview((s.sounds||s.marks).map(m=>midiAt(m.string,m.fret)),s.listen==='sequence');});
 $('lesson-next').addEventListener('click',advance);
 $('lesson-help').addEventListener('click',()=>{const r=reveal(state);if(!r.role)return;state=r.state;message='';picked=null;save(r.events);render();if(stepComplete(state))$('lesson-next').focus({preventScroll:true});});
 $('lesson-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{sound.stopPreview();unlockPage();const back=opener,exit=onExit,finished=isDone(state);opener=onExit=null;recorder.settled().then(()=>{onClose();exit?.(finished,[...asked]);});if(back?.isConnected)back.focus({preventScroll:true});});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sound.stopPreview();else since=performance.now();});
 const api={
  setDb(v){recorder.setDb(v);},setGuitar(s){left=s.orientation==='left';if(dialog.open)render();},
  async open(id,{nested:inside=false,onExit:leave=null}={}){
   if(!hasPlayer(id)||dialog.open||opening)return false;opening=true;opener=document.activeElement;recorder.reset();let review=false;lesson=buildLesson(id);
   // Once learned, start from recall so that a review is real recall.
   try{const course=await recorder.read();if(!lessonAvailable(course,id)){opening=false;opener=null;return false;}review=lessonLearned(course,id);older=lookBack(course,lesson);}catch{opening=false;opener=null;return false;}
   opening=false;onExit=leave;nested=inside;if(!nested)run.begin();dialog.setAttribute('aria-label',lesson.title.replace(' · ',', '));dialog.showModal();lockPage();begin(review);return true;
  },
  close(){if(dialog.open)dialog.close();}
 };
 return api;
}
