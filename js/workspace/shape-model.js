import {createFretboard,positionAt,contextualNote,buildScale,buildChord,cagedShapes,pentatonicShapes,threeNoteShapes,triadShapes,arpeggioPaths,sharedLocations} from '../theory/index.js';
import {displaySpelling} from '../explorer/model.js';
const coord=p=>p.string+':'+p.fret;
export const SHAPE_TYPES=Object.freeze({caged:'CAGED major chords',pentatonic:'Pentatonic boxes',three:'Three notes per string',triads:'Triad inversions',arpeggio:'Arpeggio routes'});
export const defaultShape=()=>({type:'caged',root:'C',pentatonic:'minor-pentatonic',scale:'major',triad:'major',inversion:0,group:3,arpeggio:'major',octaves:1,labels:'notes',context:false,connect:true,index:0});
export function listShapes(state,fretCount){
 switch(state.type){
  case 'caged':return cagedShapes(state.root,fretCount);
  case 'pentatonic':return pentatonicShapes(state.root,state.pentatonic,fretCount);
  case 'three':return threeNoteShapes(state.root,state.scale,fretCount);
  case 'triads':return triadShapes(state.root,state.triad,state.inversion,state.group,fretCount);
  case 'arpeggio':return arpeggioPaths(state.root,state.arpeggio,state.octaves,fretCount);
  default:throw Error('Unknown shape type.');
 }
}
export function shapePattern(state){
 if(state.type==='caged')return state.context?buildScale(state.root,'major'):buildChord(state.root,'major');
 if(state.type==='pentatonic')return buildScale(state.root,state.pentatonic);
 if(state.type==='three')return buildScale(state.root,state.scale);
 return buildChord(state.root,state.type==='triads'?state.triad:state.arpeggio);
}
export function shapeBoard(state,shapes,{fretCount=24,orientation='right'}={},selected=null){
 const shape=shapes[state.index];if(!shape)return null;
 const next=shapes[state.index+1],prev=shapes[state.index-1],pattern=shapePattern(state),tones=new Map(pattern.tones.map(t=>[t.note.pitchClass,t]));
 const board=createFretboard({fretCount}),primary=new Map(shape.locations.map((p,i)=>[coord(p),i+1]));
 // Show a compact window around exact locations; preserve open fret and all sounding notes.
 const min=Math.max(0,Math.min(shape.minFret-(state.context?1:0),fretCount-4)),max=Math.min(fretCount,Math.max(shape.maxFret+(state.context?1:0),min+4));
 const frets=Array.from({length:max-min+1},(_,i)=>min+i);if(orientation==='left')frets.reverse();
 const overlap=new Set(state.connect?sharedLocations(shape,next||prev).map(coord):[]);
 const rows=[1,2,3,4,5,6].map(string=>({string,open:board.strings[6-string].open,cells:frets.map(fret=>{
  const p=positionAt(board,string,fret),key=coord(p),isShape=primary.has(key),tone=tones.get(p.pitchClass),isRoot=tone?.degree===1,chosen=selected?.string===string&&selected?.fret===fret,context=state.context&&!!tone,visible=isShape||context||chosen;
  const note=tone?contextualNote(p,tone.note):p.note;
  let label=visible?displaySpelling(note.spelling):'';
  if(visible&&state.labels==='degrees'&&tone)label=displaySpelling(tone.label);
  if(visible&&state.labels==='order'&&isShape)label=String(primary.get(key));
  const role=isShape?(isRoot?'root':'chord'):context?'tone':'outside';
  return {...p,note,role,label,visible,selected:chosen,match:overlap.has(key),inPattern:isShape||context,annotation:isShape?'Shape note'+(overlap.has(key)?', shared with adjacent position':''):context?'Surrounding tone':'Outside shape'};
 })}));
 const sequence=shape.locations.map((p,i)=>{const tone=tones.get(p.pitchClass);return {order:i+1,string:p.string,fret:p.fret,note:tone?contextualNote(p,tone.note):p.note,degree:tone?.label||''};});
 return {rows,frets,shape,sequence,overlap:overlap.size,next:next||null,previous:prev||null,pattern,selected:rows.flatMap(r=>r.cells).find(p=>p.selected)||null};
}
