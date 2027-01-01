import {TOPICS} from '../practice/questions.js';
import {TOPIC_IDS,RATINGS,dueCards,mastery,recommendation,intervalFor,intervalLabel} from './model.js';
import {syncLearning,saveRating} from './store.js';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const $=id=>document.getElementById(id);
const title=s=>s[0].toUpperCase()+s.slice(1);
export function connectLearning({applyPractice,onCommit=()=>{},onData=()=>{}}){
 let db=null,data=null,busy=false,refreshing=false,pending=false,queue=[],current=null,revealed=false,reviewed=0,initial=0,channel=null,timer=null,route='',failed=false;
 for(const topic of TOPIC_IDS){const o=el('option',TOPICS[topic]);o.value=topic;$('lr-topic').append(o);}
 let clockKey='',elapsed=0,since=null,collection=null;
 function syncClock(){
  if(since!==null){elapsed+=Math.max(0,performance.now()-since);since=null;}
  const key=current?current.key+':'+current.revision:'';
  if(key!==clockKey){clockKey=key;elapsed=0;}
  if(key&&route==='learn'&&!document.hidden&&!busy&&!refreshing&&!failed)since=performance.now();
 }
 function elapsedNow(){return Math.round(Math.min(86400000,elapsed+(since===null?0:Math.max(0,performance.now()-since))));}
 const report=s=>{$('lr-status').textContent=s;};
 function reviewCounts(){
  const now=Date.now(),all=dueCards(data?.cards||[],now),filtered=dueCards((data?.cards||[]).filter(c=>!collection||collection.keys.has(c.key)),now,$('lr-topic').value);
  return {all,filtered};
 }
 function skillList(host,summaries){
  host.replaceChildren();
  for(const s of summaries){
   const row=el('article',undefined,'panel lr-skill');
   const top=el('div',undefined,'lr-skill-top');top.append(el('strong',TOPICS[s.topic]),el('span',s.level,'lr-level'));
   const bar=el('progress');bar.max=100;bar.value=s.accuracy??0;bar.setAttribute('aria-label',TOPICS[s.topic]+' unaided recall');bar.setAttribute('aria-valuetext',s.accuracy===null?'No attempts':s.accuracy+' percent');
   const bottom=el('div',undefined,'lr-skill-bottom');bottom.append(el('span',s.accuracy===null?'No attempts':s.accuracy+'% unaided','muted small'),el('span',s.total+' '+(s.total===1?'attempt':'attempts'),'muted small'));
   const button=el('button','Practise','text-button');button.type='button';button.disabled=busy||failed;button.addEventListener('click',()=>applyPractice({topic:s.topic,difficulty:s.level==='Steady'||s.level==='Strong recall'?'developing':'foundation'}));
   row.append(top,bar,bottom,button);host.append(row);
  }
 }
 function renderCard(){
  $('lr-session').hidden=!current;$('lr-setup').hidden=!!current;
  if(!current)return;
  $('lr-counter').textContent='Card '+(reviewed+1)+' of '+initial;
  $('lr-card-topic').textContent=TOPICS[current.topic];$('lr-prompt').textContent=current.prompt;
  $('lr-context').textContent=current.context;$('lr-context').hidden=!current.context;
  $('lr-answer-wrap').hidden=!revealed;
  // Do not populate the answer in the DOM until the user reveals it.
  $('lr-answer').textContent=revealed?current.answer:'';
  $('lr-explanation').textContent=revealed?current.explanation:'';
  $('lr-explanation').hidden=!revealed||!current.explanation||current.explanation===current.answer;
  $('lr-reveal').hidden=revealed;$('lr-reveal').disabled=busy||refreshing||failed;
  $('lr-ratings').hidden=!revealed;
  for(const rating of RATINGS){const b=$('lr-'+rating);b.disabled=busy||refreshing||failed;b.querySelector('small').textContent=intervalLabel(intervalFor(current,rating));}
  $('lr-stop').disabled=busy;
 }
 function scheduleRefresh(){
  clearTimeout(timer);if(!data||document.hidden)return;
  const now=Date.now(),next=data.cards.reduce((min,c)=>c.dueAt>now?Math.min(min,c.dueAt):min,Infinity);
  // Recalculate labels when the next card becomes due, even without navigation.
  if(Number.isFinite(next))timer=setTimeout(()=>{render();try{onData(data.cards,data.meta);}catch{}},Math.min(2147483647,Math.max(50,next-now+20)));
 }
 function render(){
  const {all,filtered}=reviewCounts(),loaded=!!data&&!failed;
  $('lr-mastery-status').textContent=failed?'Learning data could not be loaded. Your practice history has not been changed.':data?'':'Loading learning history…';
  $('lr-home-due').textContent=loaded?String(all.length):'—';
  $('lr-home-detail').textContent=!loaded?'Review data unavailable':all.length?'Ready for review':data.cards.length?'You’re caught up':'Start building your deck';
  $('lr-collection-filter').hidden=!collection;$('lr-collection-name').textContent=collection?.name||'';$('lr-count-due').textContent=loaded?String(filtered.length):'—';$('lr-count-total').textContent=loaded?String(collection?data.cards.filter(c=>collection.keys.has(c.key)).length:data.cards.length):'—';
  $('lr-start').disabled=!loaded||busy||refreshing||!filtered.length;
  $('lr-starter').hidden=!!data?.meta.starter;$('lr-starter').disabled=!loaded||busy||refreshing;
  $('lr-topic').disabled=busy||!!current;$('lr-size').disabled=busy||!!current;
  $('lr-empty').textContent=!loaded?'Learning data is not available yet.':filtered.length?'Recall the answer before revealing it.':data.cards.length?'No cards due for this selection. Try a practice session or return later.':'Your deck will grow as you practise. Add starter cards to begin now.';
  if(data&&!failed){
   const rec=recommendation(data.meta),summaries=mastery(data.meta);
   $('lr-recommend-title').textContent=TOPICS[rec.topic]+' · '+title(rec.difficulty);
   $('lr-recommend-reason').textContent=rec.reason;
   $('lr-recommend-button').disabled=!loaded||busy||refreshing;
   $('lr-train-reason').textContent=rec.reason;$('lr-train-recommend').disabled=!loaded||busy||refreshing;
   skillList($('lr-skills'),summaries);
  }else{$('lr-recommend-title').textContent='—';$('lr-recommend-reason').textContent='Learning data unavailable.';$('lr-recommend-button').disabled=true;$('lr-train-reason').textContent='Learning data unavailable.';$('lr-train-recommend').disabled=true;$('lr-skills').replaceChildren();}
  renderCard();scheduleRefresh();syncClock();
 }
 function advance(focus=false){
  current=null;revealed=false;
  while(queue.length){const key=queue.shift(),c=data?.cards.find(c=>c.key===key);if(c&&c.dueAt<=Date.now()){current=c;break;}}
  if(!current){initial=reviewed;report(reviewed?reviewed+' '+(reviewed===1?'card':'cards')+' reviewed. Your schedule is saved.':'No cards remaining in this review.');}
  render();if(focus&&current&&!document.querySelector('[data-page="learn"]').hidden)$('lr-reveal').focus({preventScroll:true});
 }
 async function refresh({starter=false}={}){
  if(!db)return;
  if(busy||refreshing){pending=true;return;}
  refreshing=true;render();
  try{
   const wasFailed=failed;const next=await syncLearning(db,{starter});data=next;failed=false;try{onData(data.cards,data.meta);}catch{}if(wasFailed)report('Learning data is available again.');
   if(current){
    const updated=data.cards.find(c=>c.key===current.key);
    if(!updated||updated.revision!==current.revision){revealed=false;if(updated&&updated.dueAt<=Date.now()){current=updated;report('Card updated. Reveal the answer again before rating.');}else{advance();report('A card changed in another tab. Remaining cards are up to date.');}}
   }
   if(starter){report('Starter flashcards added.');try{channel?.postMessage('learning-changed');}catch{}}
  }catch(e){failed=true;try{onData([],null);}catch{}report(e.message||'Learning data could not be read.');}
  finally{refreshing=false;render();if(pending){pending=false;refresh();}}
 }
 async function rate(rating){
  if(!db||!current||!revealed||busy||refreshing||failed)return;
  const snapshot=current,measured=elapsedNow();busy=true;render();report('Saving review…');
  try{
   const next=await saveRating(db,snapshot.key,rating,Date.now(),snapshot.revision,measured);
   data={...data,cards:data.cards.map(c=>c.key===next.key?next:c)};try{onData(data.cards,data.meta);}catch{}
   reviewed++;try{onCommit();}catch{}report('Saved · next review in '+intervalLabel(next.intervalMs)+'.');
   try{channel?.postMessage('learning-changed');}catch{}
   advance();
  }catch(e){report(e.message||'Review could not be saved.');revealed=false;}
  finally{busy=false;render();await refresh();if(current&&route==='learn')$('lr-reveal').focus({preventScroll:true});}
 }
 $('lr-start').addEventListener('click',()=>{
  if(!data||busy||refreshing||failed)return;
  queue=reviewCounts().filtered.slice(0,Number($('lr-size').value)).map(c=>c.key);if(!queue.length)return;
  reviewed=0;initial=queue.length;report('');advance(true);
 });
 $('lr-reveal').addEventListener('click',()=>{if(current&&!busy&&!refreshing&&!failed){revealed=true;renderCard();$('lr-answer').focus({preventScroll:true});}});
 $('lr-stop').addEventListener('click',()=>{if(!busy){queue=[];current=null;revealed=false;report('Review paused. Rated cards are saved; unrated cards remain due.');render();$('lr-start').focus({preventScroll:true});}});
 for(const rating of RATINGS)$('lr-'+rating).addEventListener('click',()=>rate(rating));
 $('lr-topic').addEventListener('change',render);$('lr-starter').addEventListener('click',()=>refresh({starter:true}));
 const useRec=()=>{if(data&&!failed)applyPractice(recommendation(data.meta));};
 $('lr-recommend-button').addEventListener('click',useRec);$('lr-train-recommend').addEventListener('click',useRec);
 $('lr-collection-clear').addEventListener('click',()=>{if(!current&&!busy){collection=null;render();}});
 document.addEventListener('visibilitychange',()=>{syncClock();if(!document.hidden)refresh();else clearTimeout(timer);});
 window.addEventListener('focus',()=>refresh());
 render();
 return {syncCollections(collections){
  if(!collection)return;const c=collections.find(c=>c.id===collection.id);collection=c?{id:c.id,name:c.name,keys:new Set(c.keys)}:null;render();
 },useCollection(id,name,keys){
  if(current||busy){report('Pause the current review before changing collections.');return false;}
  collection={id,name,keys:new Set(keys)};$('lr-topic').value='all';render();report('Collection filter applied. Review the cards that are due.');return true;
 },setDb(value){db=value;if(db&&'BroadcastChannel' in window&&!channel){channel=new BroadcastChannel('myspace-app-overtone-learning');channel.onmessage=()=>{refresh();onCommit();};}if(db)refresh();else{failed=true;render();report('Local learning storage unavailable.');}},
  route(value){route=value;syncClock();if(['home','learn','train','progress'].includes(value))refresh();},practiceChanged(){refresh();}};
}
