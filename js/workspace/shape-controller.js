import {ROOTS,displaySpelling} from '../explorer/model.js';
import {SCALES,CHORDS,TRIAD_QUALITIES,ARPEGGIO_QUALITIES,HARMONY_SCALES} from '../theory/index.js';
import {createBoardView} from '../explorer/board.js';
import {SHAPE_TYPES,defaultShape,listShapes,shapeBoard} from './shape-model.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const opts=(id,entries)=>$(id).replaceChildren(...entries.map(([value,label])=>{const o=el('option',label);o.value=value;return o;}));
const show=displaySpelling;
const descriptions={
 caged:'The five movable major chord forms share one chord formula. Select a form to see the exact sounding strings; optional context adds surrounding major-scale tones.',
 pentatonic:'Five conventional two-notes-per-string boxes. Major numbering starts on the major tonic; minor numbering starts on the minor tonic. Adjacent boxes share boundary notes.',
 three:'Seven scale-degree starting positions, three consecutive scale notes per string. They connect up the neck; wide stretches may require shifting.',
 triads:'Three adjacent strings, one note per chord tone. Inversion is determined by the lowest sounding note; only close ascending voicings are shown.',
 arpeggio:'An ascending chord-tone route, not a simultaneous grip. Choose one or two octaves; routes stay within six frets when possible.'
};
export function connectShapes(){
 let state=defaultShape(),guitar={fretCount:24,orientation:'right'},shapes=[],cacheKey='',selected=null;
 const board=createBoardView($('sh-board'),{onSelect:p=>{selected=selected?.string===p.string&&selected?.fret===p.fret?null:p;render();}});
 opts('sh-root',ROOTS.map(r=>[r,show(r)]));opts('sh-type',Object.entries(SHAPE_TYPES));
 opts('sh-scale',HARMONY_SCALES.map(s=>[s,SCALES[s].name]));opts('sh-triad',TRIAD_QUALITIES.map(s=>[s,CHORDS[s].name]));opts('sh-arpeggio',ARPEGGIO_QUALITIES.map(s=>[s,CHORDS[s].name]));
 const controls=[...document.querySelectorAll('[data-shape]')];
 function render(){
  const key=JSON.stringify([state.type,state.root,state.pentatonic,state.scale,state.triad,state.inversion,state.group,state.arpeggio,state.octaves,guitar.fretCount]);
  if(key!==cacheKey){shapes=listShapes(state,guitar.fretCount);cacheKey=key;state.index=Math.min(state.index,Math.max(0,shapes.length-1));selected=null;}
  for(const input of controls){const v=state[input.dataset.shape];if(input.type==='checkbox')input.checked=v;else input.value=String(v);}
  for(const kind of ['pentatonic','three','triads','arpeggio'])document.querySelectorAll('[data-shape-field="'+kind+'"]').forEach(n=>n.hidden=state.type!==kind);
  $('sh-description').textContent=descriptions[state.type];$('sh-count').textContent=shapes.length?'Shape '+(state.index+1)+' of '+shapes.length:'No complete shape';
  const position=$('sh-position'),positionKey=key;
  if(position.dataset.key!==positionKey){opts('sh-position',shapes.map((s,i)=>[String(i),s.name+' · frets '+s.minFret+'–'+s.maxFret]));position.dataset.key=positionKey;}
  position.value=String(state.index);position.disabled=!shapes.length;$('sh-prev').disabled=state.index<=0;$('sh-next').disabled=state.index>=shapes.length-1;
  $('sh-empty').hidden=shapes.length>0;$('sh-content').hidden=!shapes.length;
  if(!shapes.length)return;
  const v=shapeBoard(state,shapes,guitar,selected);
  $('sh-title').textContent=show(state.root)+' · '+v.shape.name;
  $('sh-range').textContent='Frets '+v.shape.minFret+'–'+v.shape.maxFret;
  $('sh-connection').textContent=state.connect?(v.overlap?v.overlap+' shared '+(v.overlap===1?'note':'notes')+' with the '+(v.next?'next':'previous')+' position':'No exact shared fret with adjacent shape.'):'';
  $('sh-connection').hidden=!$('sh-connection').textContent;
  $('sh-voicing').hidden=state.type!=='caged';$('sh-voicing').textContent=state.type==='caged'?'Strings 6 → 1: '+v.shape.frets.map(f=>f===null?'×':f).join(' · '):'';
  $('sh-note-detail').textContent=v.selected?show(v.selected.note.name)+' · String '+v.selected.string+', '+(v.selected.fret?'fret '+v.selected.fret:'open')+' · '+v.selected.annotation:'Tap a location to inspect the exact pitch.';
  const sequence=$('sh-sequence');sequence.replaceChildren();
  for(const p of v.sequence){const item=el('span',undefined,'ws-sequence-item');item.append(el('strong',show(p.note.spelling)),el('small',p.string+':'+p.fret));sequence.append(item);}
  $('sh-sequence-title').textContent=state.type==='caged'||state.type==='triads'?'Sounding notes · bass to treble':'Ascending note sequence · string:fret';
  board.render(v,guitar.orientation);
 }
 controls.forEach(n=>n.addEventListener('change',()=>{const k=n.dataset.shape;state[k]=n.type==='checkbox'?n.checked:['group','inversion','octaves'].includes(k)?Number(n.value):n.value;if(!['labels','context','connect'].includes(k)){state.index=0;selected=null;}render();}));
 $('sh-position').addEventListener('change',()=>{state.index=Number($('sh-position').value);selected=null;render();});
 $('sh-prev').addEventListener('click',()=>{state.index=Math.max(0,state.index-1);selected=null;render();});
 $('sh-next').addEventListener('click',()=>{state.index=Math.min(shapes.length-1,state.index+1);selected=null;render();});
 return {refresh:render,setGuitar(s){guitar={fretCount:s.fretCount,orientation:s.orientation};render();},open(options={}){state={...state,...options,index:0};selected=null;render();}};
}
