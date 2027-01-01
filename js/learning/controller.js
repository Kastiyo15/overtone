// Quiz recall by topic and what to practise next, worked out from saved quiz answers.
// Flashcards live on Play. Earlier quiz-card ratings stay saved and backed up.
import {TOPICS} from '../practice/questions.js';
import {mastery,recommendation} from './model.js';
import {syncLearning} from './store.js';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const $=id=>document.getElementById(id);
const title=s=>s[0].toUpperCase()+s.slice(1);
export function connectLearning({applyPractice,onData=()=>{}}){
 let db=null,data=null,refreshing=false,pending=false,failed=false;
 function skillList(host,summaries){
  host.replaceChildren();
  for(const s of summaries){
   const row=el('article',undefined,'panel lr-skill');
   const top=el('div',undefined,'lr-skill-top');top.append(el('strong',TOPICS[s.topic]),el('span',s.level,'lr-level'));
   const bar=el('progress');bar.max=100;bar.value=s.accuracy??0;bar.setAttribute('aria-label',TOPICS[s.topic]+' unaided recall');bar.setAttribute('aria-valuetext',s.accuracy===null?'No attempts':s.accuracy+' percent');
   const bottom=el('div',undefined,'lr-skill-bottom');bottom.append(el('span',s.accuracy===null?'No attempts':s.accuracy+'% unaided','muted small'),el('span',s.total+' '+(s.total===1?'attempt':'attempts'),'muted small'));
   const button=el('button','Practise','text-button');button.type='button';button.addEventListener('click',()=>applyPractice({topic:s.topic,difficulty:s.level==='Steady'||s.level==='Strong recall'?'developing':'foundation'}));
   row.append(top,bar,bottom,button);host.append(row);
  }
 }
 function render(){
  const loaded=!!data&&!failed;
  $('lr-mastery-status').textContent=failed?'Learning data could not be loaded. Your practice history has not been changed.':data?'':'Loading learning history…';
  $('lr-train-recommend').disabled=!loaded||refreshing;
  if(!loaded){$('lr-recommend-title').textContent='—';$('lr-recommend-reason').textContent='Learning data unavailable.';$('lr-skills').replaceChildren();return;}
  const rec=recommendation(data.meta);
  $('lr-recommend-title').textContent=TOPICS[rec.topic]+' · '+title(rec.difficulty);
  $('lr-recommend-reason').textContent=rec.reason;
  skillList($('lr-skills'),mastery(data.meta));
 }
 async function refresh(){
  if(!db)return;
  if(refreshing){pending=true;return;}
  refreshing=true;render();
  try{data=await syncLearning(db);failed=false;try{onData(data.meta);}catch{}}
  catch{failed=true;try{onData(null);}catch{}}
  finally{refreshing=false;render();if(pending){pending=false;refresh();}}
 }
 $('lr-train-recommend').addEventListener('click',()=>{if(data&&!failed)applyPractice(recommendation(data.meta));});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 window.addEventListener('focus',()=>refresh());
 render();
 return {setDb(value){db=value;if(db)refresh();else{failed=true;render();}},route(value){if(value==='train'||value==='progress')refresh();},practiceChanged(){refresh();}};
}
