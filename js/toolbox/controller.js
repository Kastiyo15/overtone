import {TOPICS} from '../practice/questions.js';
import {plainConfig,routineProgress} from './model.js';
import {readToolbox,saveToolbox} from './store.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn,disabled=false,cls='ms-button')=>{const b=el('button',text,cls);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;};
const opt=(value,label)=>{const o=el('option',label);o.value=value;return o;};
const detail=c=>TOPICS[c.topic]+' · '+c.difficulty+' · '+c.count+' questions · frets '+c.minFret+'–'+c.maxFret+' · strings '+c.strings.join(', ');
export function connectToolbox({practice,openExercise=()=>{}}){
 let db=null,state=null,sessions=[],busy=false,reading=false,pending=false,failed=false,channel=null;
 let ps=practice.getState(),editingPreset=null,editingRoutine=null,draft=[],confirmKey='';
 const report=s=>{$('tb-train-status').textContent=s;};
 const disabled=()=>!state||busy||reading||failed,unavailable=()=>disabled()||ps.active||ps.busy;
 const uid=()=>crypto.randomUUID();
 function confirmButton(group,id){
  const key=group+':'+id;
  return button(confirmKey===key?'Confirm delete':'Delete',()=>{
   if(confirmKey!==key){confirmKey=key;render();return;}
   change({type:'delete',group,id},()=>{confirmKey='';});
  },disabled(),'text-button tb-delete');
 }
 function renderPresets(){
  const host=$('tb-presets');host.replaceChildren();
  $('tb-preset-save').disabled=unavailable();$('tb-preset-cancel').hidden=!editingPreset;
  $('tb-preset-save').textContent=editingPreset?'Update saved quiz':'Save quiz';
  $('tb-preset-empty').hidden=!!state?.presets.length;
  for(const p of state?.presets||[]){
   const row=el('article',undefined,'tb-item'),copy=el('div');copy.append(el('strong',p.name),el('p',detail(p.config),'muted small'));
   const actions=el('div',undefined,'tb-actions');
   actions.append(button('Load',()=>{if(practice.applyConfig(p.config)){report('Loaded '+p.name+'.');openExercise();$('pr-setup').scrollIntoView({block:'start',behavior:'auto'});}},unavailable()),button('Edit',()=>{if(practice.applyConfig(p.config)){editingPreset=p.id;$('tb-preset-name').value=p.name;render();}},unavailable(),'text-button'),confirmButton('presets',p.id));
   row.append(copy,actions);host.append(row);
  }
  const select=$('tb-step-preset'),old=select.value;select.replaceChildren(opt('','Choose a saved quiz'),...(state?.presets||[]).map(p=>opt(p.id,p.name)));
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
   actions.append(button('Start routine',()=>change({type:'start-run',routineId:r.id,id:uid()},()=>report('Routine ready. Start the first step below.')),unavailable()||!!state.run,'ms-button ms-button--primary'),
    button('Edit',()=>{editingRoutine=r.id;draft=r.steps.map(x=>({name:x.name,config:plainConfig(x.config)}));$('tb-routine-name').value=r.name;render();},disabled(),'text-button'),confirmButton('routines',r.id));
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
 function render(){
  $('tb-train').hidden=ps.screen==='session';$('tb-library-blocked').hidden=!ps.active;
  $('tb-train-loading').textContent=failed?'Library could not be loaded. Saved practice is unchanged.':state?'':'Loading your library…';
  renderPresets();renderRoutines();
 }
 async function refresh(){
  if(!db)return;if(busy||reading){pending=true;return;}reading=true;
  try{const data=await readToolbox(db);state=data.state;sessions=data.sessions;failed=false;if(editingPreset&&!state.presets.some(p=>p.id===editingPreset)){editingPreset=null;report('The preset being edited was removed in another tab. Save as a new preset if needed.');}if(editingRoutine&&!state.routines.some(r=>r.id===editingRoutine)){editingRoutine=null;report('The routine being edited was removed. The draft can be saved as a new routine.');}try{onCollections(state.collections);}catch{}}
  catch(e){failed=true;report(e.message);}
  finally{reading=false;render();if(pending){pending=false;refresh();}}
 }
 async function change(action,after=()=>{}){
  if(disabled()||!db)return;busy=true;render();report('Saving…');
  try{state=await saveToolbox(db,{...action,expectedRevision:state.revision});report('Saved on this device.');after();try{channel?.postMessage('library-changed');}catch{}}
  catch(e){report(e.message||'Could not save library.');}
  finally{busy=false;render();await refresh();}
 }
 $('tb-preset-save').addEventListener('click',()=>{
  const name=$('tb-preset-name').value,config=practice.getConfig(),id=editingPreset||uid();
  change({type:'preset',id,name,config},()=>{editingPreset=null;$('tb-preset-name').value='';});
 });
 $('tb-preset-cancel').addEventListener('click',()=>{editingPreset=null;$('tb-preset-name').value='';render();});
 $('tb-step-add').addEventListener('click',()=>{const p=state?.presets.find(x=>x.id===$('tb-step-preset').value);if(p&&draft.length<12){draft.push({name:p.name,config:plainConfig(p.config)});renderRoutines();}});
 $('tb-routine-save').addEventListener('click',()=>change({type:'routine',id:editingRoutine||uid(),name:$('tb-routine-name').value,steps:draft},()=>{editingRoutine=null;draft=[];$('tb-routine-name').value='';}));
 $('tb-routine-reset').addEventListener('click',()=>{editingRoutine=null;draft=[];$('tb-routine-name').value='';render();});
 $('tb-run-next').addEventListener('click',async()=>{
  if(unavailable())return;const run=state.run,p=routineProgress(run,sessions);if(!p?.step)return;
  const ok=await practice.launch({...p.step.config,routine:{runId:run.id,step:p.index}});if(!ok)report('Could not start routine step. Check practice status above.');else $('pr-session').scrollIntoView({block:'start',behavior:'auto'});
 });
 $('tb-run-stop').addEventListener('click',()=>{if(state?.run&&!ps.active)change({type:'stop-run',id:state.run.id});});
 window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 render();
 return {setDb(value){db=value;if(db&&'BroadcastChannel' in window&&!channel){channel=new BroadcastChannel('myspace-app-overtone-toolbox');channel.onmessage=refresh;}if(db)refresh();else{failed=true;render();}},route(value){if(value==='train')refresh();},practiceChanged:refresh,setPracticeState(value){if(JSON.stringify(ps)!==JSON.stringify(value)){ps=value;render();}},setCards(value){cards=value;renderCollections();}};
}
