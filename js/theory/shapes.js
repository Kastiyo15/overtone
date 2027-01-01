// Standard-tuning, pitch-verified shape and path helpers. Locations are sounding notes,
// not imposed finger numbers. No changes to the version-1 question generator.
import {mod,pitchClassOf,integer} from './notes.js';
import {buildChord} from './chords.js';
import {buildScale} from './scales.js';
import {createFretboard,positionAt,findPitchClass} from './fretboard.js';
export const CAGED_FORMS=Object.freeze([
 {name:'C',root:'C',frets:[null,3,2,0,1,0]},
 {name:'A',root:'A',frets:[null,0,2,2,2,0]},
 {name:'G',root:'G',frets:[3,2,0,0,0,3]},
 {name:'E',root:'E',frets:[0,2,2,1,0,0]},
 {name:'D',root:'D',frets:[null,null,0,2,3,2]}
].map(x=>Object.freeze({...x,frets:Object.freeze(x.frets)})));
export const TRIAD_GROUPS=Object.freeze([[6,5,4],[5,4,3],[4,3,2],[3,2,1]].map(Object.freeze));
export const TRIAD_QUALITIES=Object.freeze(['major','minor','diminished','augmented']);
export const ARPEGGIO_QUALITIES=Object.freeze(['major','minor','diminished','augmented','major7','minor7','dominant7','half-diminished7','diminished7']);
const coord=p=>p.string+':'+p.fret;
const bounds=locations=>({minFret:Math.min(...locations.map(p=>p.fret)),maxFret:Math.max(...locations.map(p=>p.fret))});
function shape(id,name,locations,meta={}){
 return {id,name,locations, ...bounds(locations),...meta};
}
const standard=fretCount=>createFretboard({fretCount});
const sortShapes=a=>a.sort((a,b)=>a.minFret-b.minFret||a.maxFret-b.maxFret||a.id.localeCompare(b.id));
export function cagedShapes(root,fretCount=24){
 const board=standard(fretCount),pc=pitchClassOf(root),result=[];
 for(const form of CAGED_FORMS){
  const delta=mod(pc-pitchClassOf(form.root));
  for(let shift=delta;shift<=fretCount;shift+=12){
   const frets=form.frets.map(f=>f===null?null:f+shift);
   if(frets.some(f=>f!==null&&f>fretCount))continue;
   const locations=frets.flatMap((f,i)=>f===null?[]:[positionAt(board,6-i,f)]);
   result.push(shape('caged-'+form.name+'-'+shift,form.name+' form',locations,{form:form.name,frets,shift}));
  }
 }
 return sortShapes(result);
}
// Five conventional minor pentatonic two-notes-per-string boxes, expressed relative
// to a low-E-string minor tonic. Major uses its relative minor, rotated so box 1 begins on the major tonic.
const PENTA=Object.freeze([
 [[0,3],[0,2],[0,2],[0,2],[0,3],[0,3]],
 [[3,5],[2,5],[2,5],[2,4],[3,5],[3,5]],
 [[5,7],[5,7],[5,7],[4,7],[5,8],[5,7]],
 [[7,10],[7,10],[7,9],[7,9],[8,10],[7,10]],
 [[10,12],[10,12],[9,12],[9,12],[10,12],[10,12]]
]);
export function pentatonicShapes(root,scaleId='minor-pentatonic',fretCount=24){
 if(!['minor-pentatonic','major-pentatonic'].includes(scaleId))throw Error('Use a major or minor pentatonic scale.');
 const board=standard(fretCount),minor=scaleId==='minor-pentatonic',minorPC=mod(pitchClassOf(root)+(minor?0:9)),base=mod(minorPC-4),result=[];
 for(const [i,rows] of PENTA.entries()){
  const index=minor?i+1:mod(i-1,5)+1;
  for(let shift=base-24;shift<=fretCount;shift+=12){
   const frets=rows.map(r=>r.map(f=>f+shift));
   if(frets.flat().some(f=>f<0||f>fretCount))continue;
   const locations=frets.flatMap((r,i)=>r.map(f=>positionAt(board,6-i,f)));
   result.push(shape('pent-'+index+'-'+shift,'Position '+index,locations,{position:index,scaleId}));
  }
 }
 return sortShapes(result);
}
// For seven-note scales, play the next three consecutive scale pitches on each
// successive string. Only full six-string patterns within the configured neck are returned.
export function threeNoteShapes(root,scaleId='major',fretCount=24){
 const scale=buildScale(root,scaleId);if(scale.tones.length!==7)throw Error('Three-note-per-string positions need a seven-note scale.');
 const board=standard(fretCount),pcs=new Set(scale.notes.map(n=>n.pitchClass)),result=[];
 for(const start of board.strings[0].positions.filter(p=>pcs.has(p.pitchClass))){
  let midi=start.midi,locations=[],valid=true;
  for(let string=6;string>=1&&valid;string--){
   for(let i=0;i<3;i++){
    if(locations.length){midi++;while(!pcs.has(mod(midi)))midi++;}
    const f=midi-board.strings[6-string].open.midi;
    if(f<0||f>fretCount){valid=false;break;}
    locations.push(positionAt(board,string,f));
   }
  }
  if(valid){
   const degree=scale.notes.findIndex(n=>n.pitchClass===start.pitchClass)+1;
   result.push(shape('three-'+start.fret,'Degree '+degree+' position',locations,{degree,scaleId}));
  }
 }
 return sortShapes(result);
}
// Three adjacent strings, close ascending voicings; each pitch class occurs exactly once.
export function triadShapes(root,quality='major',inversion=0,group=0,fretCount=24){
 if(!TRIAD_QUALITIES.includes(quality))throw Error('Choose a triad quality.');
 integer(inversion,0,2,'Inversion');integer(group,0,3,'String group');
 const board=standard(fretCount),chord=buildChord(root,quality),pcs=chord.notes.map(n=>n.pitchClass),strings=TRIAD_GROUPS[group],result=[];
 const pools=strings.map(s=>board.strings[6-s].positions.filter(p=>pcs.includes(p.pitchClass)));
 for(const a of pools[0])for(const b of pools[1])for(const c of pools[2]){
  const positions=[a,b,c],{minFret,maxFret}=bounds(positions);
  if(a.pitchClass!==pcs[inversion]||new Set(positions.map(p=>p.pitchClass)).size!==3||!(a.midi<b.midi&&b.midi<c.midi)||c.midi-a.midi>=12||maxFret-minFret>4)continue;
  result.push(shape('triad-'+positions.map(coord).join('-'),['Root position','First inversion','Second inversion'][inversion],positions,{inversion,group,quality,bass:a}));
 }
 return sortShapes(result);
}
// Ascending one/two-octave chord-tone paths. Choose the narrowest reachable sequence
// per starting root, staying on the same or higher physical string and within six frets.
export function arpeggioPaths(root,quality='major',octaves=1,fretCount=24){
 if(!ARPEGGIO_QUALITIES.includes(quality))throw Error('Choose a triad or seventh chord.');
 integer(octaves,1,2,'Octaves');
 const board=standard(fretCount),chord=buildChord(root,quality),steps=chord.tones.map(t=>t.semitones),result=[];
 for(const start of findPitchClass(board,root)){
  const target=Array.from({length:octaves},(_,i)=>steps.map(s=>start.midi+i*12+s)).flat().concat(start.midi+octaves*12);
  if(target.at(-1)>board.strings[5].positions.at(-1).midi)continue;
  const pools=target.slice(1).map(midi=>board.strings.flatMap(s=>{const fret=midi-s.open.midi;return fret>=0&&fret<=fretCount?[s.positions[fret]]:[];}));
  if(pools.some(p=>!p.length))continue;
  let best=null,bestCost=Infinity;
  function visit(path,index,min,max,travel){
   if(index===pools.length){
    const cost=(max-min)*10+travel;
    if(cost<bestCost){best=path;bestCost=cost;}return;
   }
   const previous=path.at(-1);
   for(const p of pools[index]){
    if(p.string>previous.string||p.midi!==target[index+1])continue;
    const lo=Math.min(min,p.fret),hi=Math.max(max,p.fret);
    if(hi-lo>5)continue;
    const nextTravel=travel+Math.abs(previous.fret-p.fret)+Math.max(0,previous.string-p.string-1)*2;
    if((hi-lo)*10+nextTravel>=bestCost)continue;
    visit([...path,p],index+1,lo,hi,nextTravel);
   }
  }
  visit([start],0,start.fret,start.fret,0);
  if(best)result.push(shape('arp-'+coord(start),octaves+'-octave route',best,{quality,octaves}));
 }
 return sortShapes(result);
}
export const sharedLocations=(a,b)=>{const keys=new Set(b?.locations.map(coord)||[]);return a.locations.filter(p=>keys.has(coord(p)));};
