import {integer,mod,withoutOctave} from './notes.js';
import {buildScale,scaleDefinition} from './scales.js';
import {CHORDS,buildChord} from './chords.js';
const ROMAN=['I','II','III','IV','V','VI','VII'];
const TRIAD_IDS=['major','minor','diminished','augmented'];
const SEVENTH_IDS=['major7','minor7','dominant7','diminished7','half-diminished7','minor-major7','augmented-major7','augmented7'];
function romanNumeral(index,quality){
 const n=ROMAN[index],lower=['minor','minor7','minor-major7','diminished','diminished7','half-diminished7'].includes(quality);
 const mark={diminished:'°',augmented:'+',major7:'maj7',minor7:'7',dominant7:'7',diminished7:'°7','half-diminished7':'ø7','minor-major7':'(maj7)','augmented-major7':'+maj7',augmented7:'+7'}[quality]||'';
 return (lower?n.toLowerCase():n)+mark;
}
// Stacked diatonic thirds across any seven-note scale with distinct written degrees.
export function diatonicHarmony(root,scaleId='major',voiceCount=3){
 integer(voiceCount,3,4,'Voice count');
 const def=scaleDefinition(scaleId);
 if(def.degrees.length!==7||!def.degrees.every((d,i)=>d===i+1))throw new RangeError('Diatonic thirds require seven distinct scale degrees.');
 const scale=buildScale(withoutOctave(root),scaleId),ids=voiceCount===3?TRIAD_IDS:SEVENTH_IDS;
 const chords=scale.tones.map((tone,i)=>{
  const indexes=Array.from({length:voiceCount},(_,j)=>i+2*j);
  const offsets=indexes.map(n=>def.steps[mod(n,7)]+12*Math.floor(n/7)-def.steps[i]);
  const quality=ids.find(id=>CHORDS[id].steps.every((step,j)=>step===offsets[j]));
  // Some heptatonic scales produce unusual tertian sonorities. Keep their exact notes/formula,
  // but never silently mislabel them as a conventional chord.
  const notes=indexes.map(n=>scale.tones[mod(n,7)].note);
  const chord=quality?buildChord(tone.note,quality):null;
  return Object.freeze({degree:i+1,roman:quality?romanNumeral(i,quality):ROMAN[i]+'?',quality:quality??null,symbol:chord?.symbol??null,root:tone.note,notes:Object.freeze(notes),semitones:Object.freeze(offsets),chord});
 });
 return Object.freeze({root:scale.root,scale,voiceCount,chords:Object.freeze(chords)});
}
export function buildKey(root,mode='major'){
 const r=withoutOctave(root);
 if(!['major','natural-minor','minor','ionian','aeolian'].includes(mode))throw new RangeError('Key mode must be major or natural minor.');
 const scale=buildScale(r,mode),triads=diatonicHarmony(r,scale.id,3),sevenths=diatonicHarmony(r,scale.id,4);
 const relative=scale.id==='major'?scale.notes[5]:scale.notes[2];
 const relativeMode=scale.id==='major'?'natural-minor':'major';
 const parallelMode=relativeMode;
 return Object.freeze({root:r,mode:scale.id,scale,triads:triads.chords,sevenths:sevenths.chords,relative:Object.freeze({root:relative,mode:relativeMode}),parallel:Object.freeze({root:r,mode:parallelMode})});
}
