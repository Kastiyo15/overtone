// Full-screen flashcards: think of the answer, flip, then say honestly whether you knew it.
import {ITEMS,showNote} from '../curriculum/catalog.js';
import {itemProgress} from '../curriculum/model.js';
import {readCourse,saveCourse} from '../curriculum/store.js';
import {structureDiagram} from '../curriculum/visual.js';
import {createNeck} from '../lessons/neck.js';
import {lockPage,unlockPage} from '../lessons/screen.js';
import {cardFor} from '../session/card.js';
import {returning} from '../session/plan.js';
import {XP} from '../rewards/model.js';
import {sound,midiAt} from '../sound.js';
import {buildDeck,afterCard,groupOf} from './deck.js';
const $=id=>document.getElementById(id);
const STEP_LIMIT=40;
// A flashcard is flipped, not tapped, so its question asks you to picture the spot.
export const cardPrompt=text=>showNote(text).replace(/^Tap /,'Find ').replace(/^(In .+?), tap /,'$1, find ');
export const deckName=group=>group==='all'?'Flashcards':group==='Fretboard'?'Fretboard notes':group;
export function connectCards({run,onCommit=()=>{},onReward=async()=>0}={}){
 const dialog=$('cards-player'),necks={front:createNeck($('cards-front-neck')),back:createNeck($('cards-back-neck'))};
 let db=null,left=false,course=null,round=null,card=null,flipped=false,busy=false,since=0,token=0,opener=null;
 const say=text=>{$('cards-status').textContent=text;};
 function face(side,marks){
  const host=$('cards-'+side+'-neck'),visual=$('cards-'+side+'-visual'),shown=!!card.neck&&(marks.length>0||!ITEMS[card.id].tab);host.hidden=!shown;
  if(shown)necks[side].render({frets:card.neck.frets,marks,left,small:true,label:'Guitar neck, frets '+card.neck.frets[0]+' to '+card.neck.frets.at(-1)});
  const item=ITEMS[card.id];
  // Tab is the recall prompt. On the reverse, the solved neck and explanation are enough.
  visual.hidden=item.tab?side==='back'||!structureDiagram(visual,item):!!card.neck||!structureDiagram(visual,item,{reveal:side==='back'});
 }
 function render(focus=false){
  const turn=$('cards-flip');turn.dataset.flipped=String(flipped);
  $('cards-front').inert=flipped;$('cards-back').inert=!flipped;
  $('cards-front-topic').textContent=groupOf(card.id);$('cards-front-title').textContent=cardPrompt(card.q.prompt);
  $('cards-back-topic').textContent=card.teach?'New card':'Answer';$('cards-back-title').textContent=card.answer;$('cards-back-text').textContent=card.reason;
  face('front',card.neck?.marks||[]);face('back',card.neck?.full||[]);
  $('cards-turn').hidden=flipped;$('cards-grade').hidden=!flipped||card.teach;$('cards-learn').hidden=!card.teach;
  $('cards-bar').max=round.size;$('cards-bar').value=round.size-round.left.size;
  $('cards-count').textContent=(round.size-round.left.size)+' of '+round.size;
  if(focus)$(flipped?'cards-back-title':'cards-front-title').focus({preventScroll:true});
 }
 function deal(){
  if(!round.queue.length||round.steps>=STEP_LIMIT){done();return;}
  card=cardFor(course,round.queue[0]);flipped=card.teach;since=performance.now();say('');
  const turn=$('cards-flip');turn.classList.add('cards-still');render(true);void turn.offsetWidth;turn.classList.remove('cards-still','cards-deal');void turn.offsetWidth;turn.classList.add('cards-deal');
 }
 function flip(){if(!card||flipped||busy)return;flipped=true;render(true);}
 async function grade(got){
  if(!card||!flipped||busy)return;busy=true;const mine=token,current=card;
  try{
   if(current.q.practice){if(got)run.track(Promise.resolve(onReward({item:'card:'+current.id,amount:XP.card})).then(run.scopedGain?.()??run.gain).catch(()=>{}));}
   else{
    const at=Math.max(Date.now(),itemProgress(course,current.id).lastAt),type=current.teach?'introduce':got?'answer':'hint';
    course=await saveCourse(db,{type,id:current.id,at,answer:type==='answer'?current.q.answer:undefined,elapsedMs:Math.round(Math.min(120000,Math.max(0,performance.now()-since))),expectedRevision:course.revision},{onXP:run.scopedGain?.()??run.gain});
    try{onCommit();}catch{}
   }
   if(mine!==token)return;
   round.steps++;
   if(!current.teach){if(!round.first.has(current.id))round.first.set(current.id,got);if(got){round.combo++;const t=current.target;if(current.legend&&current.neck?.full.length>2)sound.chord(current.neck.full.map(m=>midiAt(m.string,m.fret)));else sound.right({midi:t?midiAt(t.string,t.fret):null,combo:round.combo});}else{round.combo=0;round.missed.add(current.id);sound.wrong();}}
   round.queue=afterCard(round.queue,current.id,course,current.q,got);
   if(!round.queue.includes(current.id))round.left.delete(current.id);
   busy=false;deal();
  }catch(e){busy=false;if(mine!==token)return;try{course=await readCourse(db);card=cardFor(course,current.id);flipped=card.teach;render();}catch{}say(e.message);}
  finally{busy=false;}
 }
 function done(){
  const size=round.size,finished=size-round.left.size,first=[...round.first.values()],group=round.group,daily=round.daily,back=returning(course);card=null;
  if(finished)run.track(Promise.resolve(onReward({round:'cards'})).then(run.scopedGain?.()??run.gain).catch(()=>{}));
  run.finish({title:deckName(group)+' done',step:'cards',rows:[['Cards completed',finished+' of '+size],...(first.length?[['Knew first time',first.filter(Boolean).length+' of '+first.length]]:[])],
   note:(finished<size?'Some cards still need practice. ':'')+(back?back+(back===1?' fact comes':' facts come')+' back by tomorrow.':''),prefer:round.daily?'today':'none',again:{label:'More cards',run:()=>api.open(group,daily)}});
  dialog.close();
 }
 $('cards-flip').addEventListener('click',flip);$('cards-turn').addEventListener('click',flip);
 $('cards-got').addEventListener('click',()=>grade(true));$('cards-missed').addEventListener('click',()=>grade(false));$('cards-learn').addEventListener('click',()=>grade(true));
 $('cards-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{token++;round=null;card=null;unlockPage();onCommit();const back=opener;opener=null;if(back?.isConnected)back.focus({preventScroll:true});});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)since=performance.now();});
 const api={
  setDb(v){db=v;},setGuitar(s){left=s.orientation==='left';if(dialog.open&&card)render();},
  async open(group='all',daily=false){
   if(dialog.open||busy||!db)return false;busy=true;
   try{course=await readCourse(db);}catch(e){$('course-status').textContent=e.message;return false;}finally{busy=false;}
   const queue=buildDeck(course,group);if(!queue.length)return false;
   round={group,daily,queue,size:queue.length,left:new Set(queue),missed:new Set(),first:new Map(),steps:0,combo:0};
   opener=document.activeElement;run.begin();dialog.setAttribute('aria-label',deckName(group));dialog.showModal();lockPage();deal();return true;
  },
  close(){if(dialog.open)dialog.close();}
 };
 return api;
}
