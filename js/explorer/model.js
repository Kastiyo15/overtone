// Pure explorer state and view model. Musical calculations are delegated to GTR-3.
import {SCALES,CHORDS,buildScale,buildChord,createFretboard,scalePositions,chordPositions,contextualNote,spellDegree,intervalFromDegree,simpleInterval,degreeLabel,pitchClassOf,positionAt,mod} from '../theory/index.js';
export const ROOTS=Object.freeze(['C','C#','Db','D','D#','Eb','E','E#','Fb','F','F#','Gb','G','G#','Ab','A','A#','Bb','B','B#','Cb']);
export const MODES=Object.freeze(['notes','scale','chord','arpeggio']);
export const LABELS=Object.freeze(['notes','intervals','degrees','pattern']);
export const STRING_ORDER=Object.freeze([1,2,3,4,5,6]);
export const defaultExplorer=()=>({mode:'scale',root:'C',scale:'major',chord:'major',labels:'notes',range:'auto',start:0,strings:[...STRING_ORDER],outside:false,chordHighlight:true,preference:'sharps',selected:null});
const oneOf=(v,choices)=>choices.includes(v);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function rangeFor(state,fretCount,compact=false){
 const count=state.range==='full'||state.range==='auto'&&!compact?fretCount+1:Math.min(fretCount+1,state.range==='seven'?7:state.range==='five'?5:6);
 const maxStart=fretCount-count+1,start=clamp(state.start,0,maxStart);
 return {start,end:start+count-1,count,maxStart};
}
export function updateExplorer(state,action,fretCount,compact=false){
 let next={...state};
 switch(action.type){
  case 'set': {
   const allowed={mode:MODES,root:ROOTS,scale:Object.keys(SCALES),chord:Object.keys(CHORDS),labels:LABELS,range:['auto','full','five','seven'],preference:['sharps','flats']};
   if(Object.hasOwn(allowed,action.key)&&oneOf(action.value,allowed[action.key]))next[action.key]=action.value;
   else if(['outside','chordHighlight'].includes(action.key)&&typeof action.value==='boolean')next[action.key]=action.value;
   else throw new TypeError('Invalid explorer setting.');
   break;
  }
  case 'toggle-string': {
   const n=action.string;if(!STRING_ORDER.includes(n))throw new RangeError('Invalid string.');
   if(next.strings.includes(n)){if(next.strings.length>1)next.strings=next.strings.filter(x=>x!==n);}
   else next.strings=STRING_ORDER.filter(x=>x===n||next.strings.includes(x));
   break;
  }
  case 'all-strings':next.strings=[...STRING_ORDER];break;
  case 'start':if(!Number.isInteger(action.value))throw new RangeError('Invalid fret.');next.start=action.value;break;
  case 'step':if(![-1,1].includes(action.direction))throw new RangeError('Invalid window direction.');next.start=rangeFor(state,fretCount,compact).start+action.direction*rangeFor(state,fretCount,compact).count;break;
  case 'select': {
   const {string,fret}=action;
   if(!next.strings.includes(string)||!Number.isInteger(fret)||fret<0||fret>fretCount)throw new RangeError('Invalid position.');
   next.selected=next.selected?.string===string&&next.selected.fret===fret?null:{string,fret};
   break;
  }
  case 'clear':next.selected=null;break;
  case 'reset':next=defaultExplorer();break;
  default:throw new TypeError('Unknown explorer action.');
 }
 if(next.selected&&(!next.strings.includes(next.selected.string)||next.selected.fret>fretCount))next.selected=null;
 return next;
}
// Chromatic labels use a conventional ascending interval spelling relative to the selected root.
const CHROMATIC_DEGREES=[1,2,2,3,3,4,5,5,6,6,7,7];
function chromaticTone(root,pc){
 const semitones=mod(pc-pitchClassOf(root)),degree=CHROMATIC_DEGREES[semitones];
 return {note:spellDegree(root,degree,semitones),degree,semitones,label:degreeLabel(degree,semitones),interval:intervalFromDegree(degree,semitones)};
}
export function tonicTriad(root,pattern){
 const pcs=new Set(pattern.tones.map(t=>t.note.pitchClass));
 // Where both thirds occur (blues), prefer the major/minor identity indicated by the scale.
 const orders=pattern.id==='minor-blues'?['minor','major','diminished','augmented']:['major','minor','diminished','augmented'];
 return orders.map(id=>buildChord(root,id)).find(c=>c.tones.every(t=>pcs.has(t.note.pitchClass)))??null;
}
export const displaySpelling=s=>s.replaceAll('#','♯').replaceAll('b','♭');
export function buildExplorerView(state,{fretCount=24,orientation='right',compact=false}={}){
 const board=createFretboard({fretCount,preference:state.preference});
 const range=rangeFor(state,fretCount,compact);
 const pattern=state.mode==='scale'?buildScale(state.root,state.scale):['chord','arpeggio'].includes(state.mode)?buildChord(state.root,state.chord):null;
 const rootPC=pitchClassOf(state.root);
 const overlay=state.mode==='scale'?scalePositions(board,state.root,state.scale):pattern?chordPositions(board,state.root,state.chord):[];
 const byPitch=new Map(overlay.map(p=>[p.pitchClass,p.tone]));
 const triad=state.mode==='scale'&&state.chordHighlight?tonicTriad(state.root,pattern):null;
 const chordPitches=new Set(triad?.tones.map(t=>t.note.pitchClass)??[]);
 const frets=Array.from({length:range.count},(_,i)=>range.start+i);
 if(orientation==='left')frets.reverse();
 const positionModel=p=>{
  const inPattern=!pattern||byPitch.has(p.pitchClass),isRoot=p.pitchClass===rootPC;
  let tone=byPitch.get(p.pitchClass)??chromaticTone(state.root,p.pitchClass);
  const note=pattern||isRoot||state.labels!=='notes'?contextualNote(p,tone.note):p.note;
  if(!pattern&&!isRoot&&state.labels==='notes'){const interval=simpleInterval(state.root,note);tone={note,degree:interval.degree,semitones:interval.semitones,label:degreeLabel(interval.degree,interval.semitones),interval};}
  const selected=state.selected?.string===p.string&&state.selected?.fret===p.fret;
  const visible=inPattern||state.outside||selected;
  const role=isRoot?'root':chordPitches.has(p.pitchClass)||pattern&&state.mode!=='scale'&&inPattern?'chord':inPattern?'tone':'outside';
  const label=state.labels==='pattern'?'':state.labels==='notes'?displaySpelling(note.spelling):state.labels==='degrees'?displaySpelling(tone.label):tone.interval.code;
  return {...p,note,tone,inPattern,role,selected,visible,label};
 };
 const selectedPosition=state.selected&&state.selected.fret<=fretCount&&state.strings.includes(state.selected.string)?positionModel(positionAt(board,state.selected.string,state.selected.fret)):null;
 const rows=state.strings.map(string=>({string,open:board.strings[6-string].open,cells:frets.map(f=>{
  const pos=positionModel(positionAt(board,string,f));
  return {...pos,match:!!selectedPosition&&selectedPosition.pitchClass===pos.pitchClass};
 })}));
 return {board,range,frets,rows,pattern,triad,selectedPosition,matchingCount:selectedPosition?rows.flatMap(r=>r.cells).filter(p=>p.match).length:0};
}
// Navigate in VISUAL column order, independent of handedness or physical string number.
export function moveFocus(view,string,fret,key){
 const r=view.rows.findIndex(row=>row.string===string),c=view.frets.indexOf(fret);
 if(r<0||c<0)return null;
 let rr=r,cc=c;
 if(key==='ArrowLeft')cc--;else if(key==='ArrowRight')cc++;else if(key==='ArrowUp')rr--;else if(key==='ArrowDown')rr++;else if(key==='Home')cc=0;else if(key==='End')cc=view.frets.length-1;else return null;
 return {string:view.rows[clamp(rr,0,view.rows.length-1)].string,fret:view.frets[clamp(cc,0,view.frets.length-1)]};
}
