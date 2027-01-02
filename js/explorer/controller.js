import {createAudio} from '../release/ear.js';
import {SCALES,CHORDS} from '../theory/index.js';
import {ROOTS,STRING_ORDER,defaultExplorer,updateExplorer,buildExplorerView,displaySpelling} from './model.js';
import {createBoardView} from './board.js';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const options=(select,entries)=>{select.replaceChildren(...entries.map(([value,label])=>{const o=node('option',label);o.value=value;return o;}));};
export function connectExplorer(root,{compactQuery='(max-width: 760px)'}={}){
 const $=id=>root.querySelector('#'+id),controls=[...root.querySelectorAll('[data-explore]')];
 let state=defaultExplorer(),guitar={fretCount:24,orientation:'right'};
 const mq=matchMedia(compactQuery),board=createBoardView($('ex-board'),{onSelect:location=>dispatch({type:'select',...location}),onString:string=>dispatch({type:'toggle-string',string})});
 options($('ex-root'),ROOTS.map(r=>[r,displaySpelling(r)]));
 options($('ex-scale'),Object.entries(SCALES).map(([id,s])=>[id,s.name]));
 options($('ex-chord'),Object.entries(CHORDS).map(([id,c])=>[id,c.name]));
 const stringButtons=new Map();
 for(const n of STRING_ORDER){
  const b=node('button',String(n),'ex-string');b.type='button';b.setAttribute('aria-label','String '+n);b.addEventListener('click',()=>dispatch({type:'toggle-string',string:n}));$('ex-strings').append(b);stringButtons.set(n,b);
 }
 function dispatch(action){
  try{state=updateExplorer(state,action,guitar.fretCount,mq.matches);render();}
  catch(e){$('ex-feedback').textContent=e.message||'Could not update the fretboard.';}
 }
 const audio=createAudio();let silent=true,selectedMidi=null;
 $('ex-play-note').addEventListener('click',async()=>{if(!silent&&selectedMidi!==null)try{await audio.play([selectedMidi]);}catch(e){$('ex-feedback').textContent=e.message;}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.stop();});
 function render(){
  const v=buildExplorerView(state,{...guitar,compact:mq.matches});
  // Every string stays on the board, so a hidden one can be tapped back.
  const shown=state.strings.length===STRING_ORDER.length?v:buildExplorerView({...state,strings:[...STRING_ORDER]},{...guitar,compact:mq.matches});
  const rows=shown.rows.map(r=>state.strings.includes(r.string)?r:{...r,off:true,cells:r.cells.map(c=>({...c,visible:false,match:false,selected:false,label:'',role:'outside'}))});
  $('ex-feedback').textContent='';
  for(const input of controls){const val=state[input.dataset.explore];if(input.type==='checkbox')input.checked=val;else input.value=val;}
  $('ex-scale-field').hidden=state.mode!=='scale';$('ex-chord-field').hidden=!['chord','arpeggio'].includes(state.mode);
  $('ex-outside-field').hidden=state.mode==='notes';$('ex-preference-field').hidden=state.mode!=='notes'||state.labels!=='notes';
  $('ex-tonic-field').hidden=state.mode!=='scale';$('ex-tonic-field').title=v.triad?'Highlights '+v.triad.symbol:'Highlight tonic chord tones when the scale contains a complete triad';
  for(const [n,b] of stringButtons){const active=state.strings.includes(n);b.setAttribute('aria-pressed',String(active));b.disabled=active&&state.strings.length===1;}
  $('ex-all').disabled=state.strings.length===6;
  const range=v.range;
  $('ex-range-detail').textContent=range.start===0?(range.maxStart===0?'Swipe to see the whole neck':'Open to fret '+range.end):'Frets '+range.start+' to '+range.end;
  $('ex-prev').hidden=$('ex-next').hidden=range.maxStart===0;
  $('ex-prev').disabled=range.start===0;$('ex-next').disabled=range.start===range.maxStart;
  const start=$('ex-start');if(start.options.length!==range.maxStart+1)options(start,Array.from({length:range.maxStart+1},(_,i)=>[String(i),i===0?'Open':String(i)]));start.value=String(range.start);
  const pattern=v.pattern;
  $('ex-pattern-title').textContent=state.mode==='notes'?displaySpelling(state.root)+' · Note map':state.mode==='scale'?displaySpelling(state.root)+' '+pattern.name:displaySpelling(pattern.symbol)+(state.mode==='arpeggio'?' arpeggio':' chord tones');
  $('ex-pattern-note').textContent=state.mode==='arpeggio'?'All available arpeggio tones, not a single fingering.':state.mode==='chord'?'All available chord tones, not a single voicing.':state.mode==='scale'&&state.chordHighlight?(v.triad?'Tonic triad: '+displaySpelling(v.triad.symbol):'No complete tonic triad in this scale.'):'';
  $('ex-pattern-note').hidden=!$('ex-pattern-note').textContent;
  $('ex-notes').textContent=pattern?pattern.tones.map(t=>displaySpelling(t.note.spelling)).join(' '):'';
  $('ex-formula').replaceChildren();
  if(pattern){
   for(const tone of pattern.tones){
    const chip=node('span',undefined,'ex-tone');chip.dataset.root=String(tone.degree===1);
    chip.append(node('strong',displaySpelling(tone.note.spelling)),node('small',displaySpelling(tone.label)));$('ex-formula').append(chip);
   }
  }
  $('ex-formula').hidden=!pattern||state.labels==='pattern';
  $('ex-legend-chord').hidden=state.mode==='notes'||state.mode==='scale'&&!v.triad;
  $('ex-legend-tone').hidden=state.mode==='chord'||state.mode==='arpeggio';
  $('ex-legend-outside').hidden=state.mode==='notes'||!state.outside;
  board.render({...v,rows},guitar.orientation);
  const p=v.selectedPosition;
  selectedMidi=p?p.midi:null;$('ex-play-note').disabled=silent||selectedMidi===null;
  $('ex-selection-empty').hidden=!!p;$('ex-selection').hidden=!p;
  if(p){
   $('ex-selected-name').textContent=displaySpelling(p.note.name);
   $('ex-selected-location').textContent='String '+p.string+' · '+(p.fret?'Fret '+p.fret:'Open');
   $('ex-selected-degree').textContent=displaySpelling(p.tone.label)+' · '+p.tone.interval.name+' from '+displaySpelling(state.root);
   $('ex-selected-matches').textContent=v.matchingCount+' matching '+(v.matchingCount===1?'position':'positions')+' in view'+(p.inPattern?'':' · Outside pattern');
  }
 }
 for(const c of controls)c.addEventListener('change',()=>dispatch({type:'set',key:c.dataset.explore,value:c.type==='checkbox'?c.checked:c.value}));
 $('ex-start').addEventListener('change',e=>dispatch({type:'start',value:Number(e.target.value)}));
 $('ex-prev').addEventListener('click',()=>dispatch({type:'step',direction:-1}));$('ex-next').addEventListener('click',()=>dispatch({type:'step',direction:1}));
 $('ex-all').addEventListener('click',()=>dispatch({type:'all-strings'}));$('ex-clear').addEventListener('click',()=>dispatch({type:'clear'}));$('ex-reset').addEventListener('click',()=>dispatch({type:'reset'}));
 mq.addEventListener?.('change',render);
 render();
 return {stopAudio:()=>audio.stop(),setSilent(value){silent=value;if(value)audio.stop();$('ex-play-note').disabled=silent||selectedMidi===null;},refresh:render,open(options={}){
  let next={...state,selected:null,strings:[...STRING_ORDER],start:0};
  for(const key of ['mode','root','scale','chord','labels','range'])if(options[key]!==undefined)next=updateExplorer(next,{type:'set',key,value:options[key]},guitar.fretCount,mq.matches);
  state=next;render();
 },setGuitar(settings){const next={fretCount:settings.fretCount,orientation:settings.orientation};if(guitar.fretCount===next.fretCount&&guitar.orientation===next.orientation)return;guitar=next;if(state.selected?.fret>guitar.fretCount)state={...state,selected:null};render();}};
}
