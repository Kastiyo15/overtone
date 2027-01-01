import {TOPICS} from '../practice/questions.js';
import {GAMES,gameBest} from '../practice/game.js';
import {plainConfig,routineProgress} from './model.js';
import {readToolbox,saveToolbox} from './store.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn,disabled=false,cls='ms-button')=>{const b=el('button',text,cls);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;};
const opt=(value,label)=>{const o=el('option',label);o.value=value;return o;};
const detail=c=>TOPICS[c.topic]+' · '+c.difficulty+' · '+c.count+' questions · frets '+c.minFret+'–'+c.maxFret+' · strings '+c.strings.join(', ');
export function connectToolbox({practice,reviewCollection,openExercise=()=>{},onCollections=()=>{}}){
 let db=null,state=null,sessions=[],cards=[],busy=false,reading=false,pending=false,failed=false,channel=null;
 let ps=practice.getState(),editingPreset=null,editingRoutine=null,draft=[],selectedCollection='',search='',membersOnly=false,page=0,confirmKey='';
 const report=(s,area='train')=>{$(area==='learn'?'tb-collection-status':'tb-train-status').textContent=s;};
 const disabled=()=>!state||busy||reading||failed,unavailable=()=>disabled()||ps.active||ps.busy;
 const uid=()=>crypto.randomUUID();
 function confirmButton(group,id,area){
  const key=group+':'+id;
  return button(confirmKey===key?'Confirm delete':'Delete',()=>{
   if(confirmKey!==key){confirmKey=key;render();return;}
   change({type:'delete',group,id},area,()=>{confirmKey='';if(group==='collections'&&selectedCollection===id)selectedCollection='';});
  },disabled(),'text-button tb-delete');
 }
 function renderGames(){
  const host=$('tb-games');host.replaceChildren();
  for(const [id,g] of Object.entries(GAMES)){
   const card=el('article',undefined,'panel tb-game'),top=el('div',undefined,'tb-game-top');
   top.append(el('h3',g.name),el('span',state&&!failed?'Best '+gameBest(sessions,id).toLocaleString()+' pts':'—','tb-score'));
   card.append(top,el('p',g.description,'muted small'),button('Play',async()=>{
    if(unavailable())return;
    const ok=await practice.launch({game:id});if(!ok)report('Game could not start. Check the practice status above.');else $('pr-session').scrollIntoView({block:'start',behavior:'auto'});
   },unavailable(),'ms-button ms-button--primary'));
   host.append(card);
  }
 }
 function renderPresets(){
  const host=$('tb-presets');host.replaceChildren();
  $('tb-preset-save').disabled=unavailable();$('tb-preset-cancel').hidden=!editingPreset;
  $('tb-preset-save').textContent=editingPreset?'Update saved exercise':'Save current exercise';
  $('tb-preset-empty').hidden=!!state?.presets.length;
  for(const p of state?.presets||[]){
   const row=el('article',undefined,'tb-item'),copy=el('div');copy.append(el('strong',p.name),el('p',detail(p.config),'muted small'));
   const actions=el('div',undefined,'tb-actions');
   actions.append(button('Load',()=>{if(practice.applyConfig(p.config)){report('Loaded '+p.name+'.');openExercise();$('pr-setup').scrollIntoView({block:'start',behavior:'auto'});}},unavailable()),button('Edit',()=>{if(practice.applyConfig(p.config)){editingPreset=p.id;$('tb-preset-name').value=p.name;render();}},unavailable(),'text-button'),confirmButton('presets',p.id,'train'));
   row.append(copy,actions);host.append(row);
  }
  const select=$('tb-step-preset'),old=select.value;select.replaceChildren(opt('','Choose saved exercise'),...(state?.presets||[]).map(p=>opt(p.id,p.name)));
  if([...select.options].some(o=>o.value===old))select.value=old;
  $('tb-step-add').disabled=disabled()||!state?.presets.length||draft.length>=12;
 }
 function renderRoutines(){
  const list=$('tb-draft-steps');list.replaceChildren();
  draft.forEach((step,i)=>{
   const row=el('div',undefined,'tb-item'),copy=el('div');copy.append(el('strong',(i+1)+'. '+step.name),el('p',detail(step.config),'muted small'));
   const actions=el('div',undefined,'tb-actions');
   const move=delta=>{const n=i+delta;[draft[i],draft[n]]=[draft[n],draft[i]];renderRoutines();};
   const up=button('↑',()=>move(-1),i===0||busy),down=button('↓',()=>move(1),i===draft.length-1||busy);up.setAttribute('aria-label','Move step '+(i+1)+' up');down.setAttribute('aria-label','Move step '+(i+1)+' down');
   actions.append(up,down,button('Remove',()=>{draft.splice(i,1);renderRoutines();},busy,'text-button'));row.append(copy,actions);list.append(row);
  });
  $('tb-routine-save').disabled=disabled()||draft.length===0;$('tb-routine-save').textContent=editingRoutine?'Update routine':'Save routine';
  $('tb-routine-reset').hidden=!editingRoutine&&!draft.length;$('tb-step-add').disabled=disabled()||!state?.presets.length||draft.length>=12;
  const host=$('tb-routines');host.replaceChildren();
  $('tb-routine-empty').hidden=!!state?.routines.length;
  for(const r of state?.routines||[]){
   const row=el('article',undefined,'tb-item'),copy=el('div');copy.append(el('strong',r.name),el('p',r.steps.map(x=>x.name).join(' → '),'muted small'));
   const actions=el('div',undefined,'tb-actions');
   actions.append(button('Start routine',()=>change({type:'start-run',routineId:r.id,id:uid()},'train',()=>report('Routine ready. Start the first step below.')),unavailable()||!!state.run,'ms-button ms-button--primary'),
    button('Edit',()=>{editingRoutine=r.id;draft=r.steps.map(x=>({name:x.name,config:plainConfig(x.config)}));$('tb-routine-name').value=r.name;render();},disabled(),'text-button'),confirmButton('routines',r.id,'train'));
   row.append(copy,actions);host.append(row);
  }
  const run=state?.run,progress=routineProgress(run,sessions);
  $('tb-run').hidden=!run;
  if(run){
   $('tb-run-name').textContent=run.name;$('tb-run-progress').textContent=progress.index+' / '+progress.total+' steps complete';
   $('tb-run-step').textContent=progress.complete?'Routine complete.':(progress.index+1)+'. '+progress.step.name+' · '+detail(progress.step.config);
   $('tb-run-bar').max=progress.total;$('tb-run-bar').value=progress.index;
   $('tb-run-next').hidden=progress.complete;$('tb-run-next').disabled=unavailable();
   $('tb-run-stop').textContent=progress.complete?'Finish routine':'End routine run';$('tb-run-stop').disabled=disabled()||ps.active;
  }
 }
 function renderCollections(){
  const options=state?.collections||[],select=$('tb-collection-select');
  if(selectedCollection&&!options.some(x=>x.id===selectedCollection))selectedCollection='';
  select.replaceChildren(opt('','New collection'),...options.map(c=>opt(c.id,c.name)));select.value=selectedCollection;
  const c=options.find(x=>x.id===selectedCollection),keys=new Set(c?.keys||[]);
  $('tb-collection-save').textContent=c?'Rename collection':'Create collection';$('tb-collection-save').disabled=disabled();
  $('tb-collection-delete').hidden=!c;$('tb-collection-delete').disabled=disabled();$('tb-collection-delete').textContent=c&&confirmKey==='collections:'+c.id?'Confirm delete':'Delete collection';
  $('tb-collection-body').hidden=!c;
  if(!c)return;
  const matching=cards.filter(x=>keys.has(x.key)),due=matching.filter(x=>x.dueAt<=Date.now());
  $('tb-collection-count').textContent=keys.size+' cards · '+due.length+' due';$('tb-collection-review').disabled=disabled()||!due.length;
  const query=search.trim().toLowerCase(),filtered=cards.filter(x=>(!membersOnly||keys.has(x.key))&&(!query||(x.prompt+' '+TOPICS[x.topic]).toLowerCase().includes(query)));
  const n=Math.max(1,Math.ceil(filtered.length/20));page=Math.max(0,Math.min(page,n-1));
  const host=$('tb-card-list');host.replaceChildren();
  $('tb-card-empty').hidden=filtered.length>0;
  for(const card of filtered.slice(page*20,page*20+20)){
   const row=el('article',undefined,'tb-item'),copy=el('div');
   copy.append(el('span',TOPICS[card.topic],'muted small'),el('strong',card.prompt,'tb-card-prompt'));
   // On-demand reference only. This does not grade or reschedule the flashcard.
   const answer=el('details'),summary=el('summary','Show answer');answer.append(summary,el('p',card.answer,'muted small'));copy.append(answer);
   const present=keys.has(card.key);row.append(copy,button(present?'Remove':'Add',()=>change({type:'membership',id:c.id,key:card.key,include:!present},'learn'),disabled()));host.append(row);
  }
  $('tb-card-page').textContent='Page '+(page+1)+' of '+n+' · '+filtered.length+' cards';
  $('tb-card-prev').disabled=page===0;$('tb-card-next').disabled=page>=n-1;
 }
 function render(){
  $('tb-train').hidden=ps.screen==='session';$('tb-library-blocked').hidden=!ps.active;
  $('tb-train-loading').textContent=failed?'Library could not be loaded. Saved practice is unchanged.':state?'':'Loading your library…';
  $('tb-collection-loading').textContent=failed?'Library could not be loaded. Saved flashcards are unchanged.':state?'':'Loading your library…';
  renderGames();renderPresets();renderRoutines();renderCollections();
 }
 async function refresh(){
  if(!db)return;if(busy||reading){pending=true;return;}reading=true;
  try{const data=await readToolbox(db);state=data.state;sessions=data.sessions;failed=false;if(editingPreset&&!state.presets.some(p=>p.id===editingPreset)){editingPreset=null;report('The preset being edited was removed in another tab. Save as a new preset if needed.');}if(editingRoutine&&!state.routines.some(r=>r.id===editingRoutine)){editingRoutine=null;report('The routine being edited was removed. The draft can be saved as a new routine.');}try{onCollections(state.collections);}catch{}}
  catch(e){failed=true;report(e.message);report(e.message,'learn');}
  finally{reading=false;render();if(pending){pending=false;refresh();}}
 }
 async function change(action,area='train',after=()=>{}){
  if(disabled()||!db)return;busy=true;render();report('Saving…',area);
  try{state=await saveToolbox(db,{...action,expectedRevision:state.revision});try{onCollections(state.collections);}catch{}report('Saved on this device.',area);after();try{channel?.postMessage('library-changed');}catch{}}
  catch(e){report(e.message||'Could not save library.',area);}
  finally{busy=false;render();await refresh();}
 }
 $('tb-preset-save').addEventListener('click',()=>{
  const name=$('tb-preset-name').value,config=practice.getConfig(),id=editingPreset||uid();
  change({type:'preset',id,name,config},'train',()=>{editingPreset=null;$('tb-preset-name').value='';});
 });
 $('tb-preset-cancel').addEventListener('click',()=>{editingPreset=null;$('tb-preset-name').value='';render();});
 $('tb-step-add').addEventListener('click',()=>{const p=state?.presets.find(x=>x.id===$('tb-step-preset').value);if(p&&draft.length<12){draft.push({name:p.name,config:plainConfig(p.config)});renderRoutines();}});
 $('tb-routine-save').addEventListener('click',()=>change({type:'routine',id:editingRoutine||uid(),name:$('tb-routine-name').value,steps:draft},'train',()=>{editingRoutine=null;draft=[];$('tb-routine-name').value='';}));
 $('tb-routine-reset').addEventListener('click',()=>{editingRoutine=null;draft=[];$('tb-routine-name').value='';render();});
 $('tb-run-next').addEventListener('click',async()=>{
  if(unavailable())return;const run=state.run,p=routineProgress(run,sessions);if(!p?.step)return;
  const ok=await practice.launch({...p.step.config,routine:{runId:run.id,step:p.index}});if(!ok)report('Could not start routine step. Check practice status above.');else $('pr-session').scrollIntoView({block:'start',behavior:'auto'});
 });
 $('tb-run-stop').addEventListener('click',()=>{if(state?.run&&!ps.active)change({type:'stop-run',id:state.run.id});});
 $('tb-collection-select').addEventListener('change',()=>{selectedCollection=$('tb-collection-select').value;$('tb-collection-name').value=state?.collections.find(x=>x.id===selectedCollection)?.name||'';confirmKey='';page=0;renderCollections();});
 $('tb-collection-save').addEventListener('click',()=>{const id=selectedCollection||uid();change({type:'collection',id,name:$('tb-collection-name').value},'learn',()=>{selectedCollection=id;page=0;});});
 $('tb-collection-delete').addEventListener('click',()=>{const id=selectedCollection,key='collections:'+id;if(!id)return;if(confirmKey!==key){confirmKey=key;renderCollections();return;}change({type:'delete',group:'collections',id},'learn',()=>{selectedCollection='';$('tb-collection-name').value='';confirmKey='';});});
 $('tb-collection-search').addEventListener('input',()=>{search=$('tb-collection-search').value;page=0;renderCollections();});
 $('tb-members-only').addEventListener('change',()=>{membersOnly=$('tb-members-only').checked;page=0;renderCollections();});
 $('tb-card-prev').addEventListener('click',()=>{page--;renderCollections();});$('tb-card-next').addEventListener('click',()=>{page++;renderCollections();});
 $('tb-collection-review').addEventListener('click',()=>{const c=state?.collections.find(x=>x.id===selectedCollection);if(c&&reviewCollection(c.id,c.name,c.keys))$('lr-setup').scrollIntoView({block:'start',behavior:'auto'});});
 window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 render();
 return {setDb(value){db=value;if(db&&'BroadcastChannel' in window&&!channel){channel=new BroadcastChannel('myspace-app-overtone-toolbox');channel.onmessage=refresh;}if(db)refresh();else{failed=true;render();}},route(value){if(value==='train'||value==='learn')refresh();},practiceChanged:refresh,setPracticeState(value){if(JSON.stringify(ps)!==JSON.stringify(value)){ps=value;render();}},setCards(value){cards=value;renderCollections();}};
}
