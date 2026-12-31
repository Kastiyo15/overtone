import {absoluteNote,asNote,integer,mod,spellDegree,withoutOctave} from './notes.js';
import {degreeLabel,intervalFromDegree} from './intervals.js';
const define=(name,suffix,degrees,steps)=>Object.freeze({name,suffix,degrees:Object.freeze(degrees),steps:Object.freeze(steps)});
export const CHORDS=Object.freeze({
 major:define('Major','',[1,3,5],[0,4,7]),
 minor:define('Minor','m',[1,3,5],[0,3,7]),
 diminished:define('Diminished','dim',[1,3,5],[0,3,6]),
 augmented:define('Augmented','aug',[1,3,5],[0,4,8]),
 sus2:define('Suspended second','sus2',[1,2,5],[0,2,7]),
 sus4:define('Suspended fourth','sus4',[1,4,5],[0,5,7]),
 power:define('Power chord','5',[1,5],[0,7]),
 major6:define('Major sixth','6',[1,3,5,6],[0,4,7,9]),
 minor6:define('Minor sixth','m6',[1,3,5,6],[0,3,7,9]),
 major7:define('Major seventh','maj7',[1,3,5,7],[0,4,7,11]),
 minor7:define('Minor seventh','m7',[1,3,5,7],[0,3,7,10]),
 dominant7:define('Dominant seventh','7',[1,3,5,7],[0,4,7,10]),
 diminished7:define('Diminished seventh','dim7',[1,3,5,7],[0,3,6,9]),
 'half-diminished7':define('Half-diminished seventh','m7b5',[1,3,5,7],[0,3,6,10]),
 'minor-major7':define('Minor-major seventh','m(maj7)',[1,3,5,7],[0,3,7,11]),
 'augmented-major7':define('Augmented major seventh','aug(maj7)',[1,3,5,7],[0,4,8,11]),
 augmented7:define('Augmented seventh','aug7',[1,3,5,7],[0,4,8,10]),
 add9:define('Added ninth','add9',[1,3,5,9],[0,4,7,14]),
 minorAdd9:define('Minor added ninth','m(add9)',[1,3,5,9],[0,3,7,14]),
 major9:define('Major ninth','maj9',[1,3,5,7,9],[0,4,7,11,14]),
 minor9:define('Minor ninth','m9',[1,3,5,7,9],[0,3,7,10,14]),
 dominant9:define('Dominant ninth','9',[1,3,5,7,9],[0,4,7,10,14])
});
export function chordDefinition(id){
 if(typeof id!=='string'||!Object.hasOwn(CHORDS,id))throw new RangeError('Unknown chord type: '+id);
 return {id,...CHORDS[id]};
}
export function buildChord(root,id='major'){
 const r=asNote(root),def=chordDefinition(id);
 const tones=def.steps.map((semitones,i)=>{
  const degree=def.degrees[i],note=spellDegree(r,degree,semitones);
  return Object.freeze({index:i,degree,semitones,label:degreeLabel(degree,semitones),note,interval:intervalFromDegree(degree,semitones)});
 });
 return Object.freeze({id,name:def.name,symbol:r.spelling+def.suffix,root:r,tones:Object.freeze(tones),notes:Object.freeze(tones.map(t=>t.note))});
}
// Build a theoretical ascending rotated voicing. No assumption about playable guitar fingering.
export function invertChord(root,id,inversion=0){
 const r=absoluteNote(root),chord=buildChord(r,id);
 integer(inversion,0,chord.tones.length-1,'Inversion');
 // Extended chord register can be above the top of the base chord; rotate and lift moved notes
 // by enough octaves to keep the inversion strictly ascending.
 const order=[...chord.tones.slice(inversion),...chord.tones.slice(0,inversion)];
 let previous=-1;
 const tones=order.map(t=>{
  let degree=t.degree,semitones=t.semitones;
  while(r.midi+semitones<=previous){semitones+=12;degree+=7;}
  const note=spellDegree(r,degree,semitones);previous=note.midi;
  return Object.freeze({...t,note,voicingSemitones:semitones,voicingDegree:degree});
 });
 return Object.freeze({chord,inversion,bass:tones[0].note,tones:Object.freeze(tones),notes:Object.freeze(tones.map(t=>t.note))});
}
// Classify complete pitch-class voicings only. Duplicated tones are allowed; missing or foreign
// tones are reported explicitly rather than inferring jazz/rootless/partial voicings.
export function analyzeVoicing(root,id,voicing){
 const chord=buildChord(withoutOctave(root),id);
 if(!Array.isArray(voicing)||voicing.length<1||voicing.length>128)throw new TypeError('A nonempty array of absolute notes is required.');
 const notes=voicing.map(absoluteNote).sort((a,b)=>a.midi-b.midi);
 const expected=new Set(chord.tones.map(t=>t.note.pitchClass)),actual=new Set(notes.map(n=>n.pitchClass));
 const missing=chord.tones.filter(t=>!actual.has(t.note.pitchClass)).map(t=>t.note);
 const outside=notes.filter(n=>!expected.has(n.pitchClass));
 const complete=missing.length===0&&outside.length===0;
 const bass=notes[0],bassTone=chord.tones.find(t=>t.note.pitchClass===bass.pitchClass)??null;
 return Object.freeze({chord,notes:Object.freeze(notes),bass,bassTone,complete,missing:Object.freeze(missing),outside:Object.freeze(outside),inversion:complete?bassTone.index:null});
}
// One or more octave passes across a chord's ordered tones, with optional terminal root.
// For ninth chords, the upper ninth is folded into the octave to avoid an unsorted repeating run.
// Chord spelling and original degree identity are retained for each tone.
export function buildArpeggio(root,id,{octaves=1,includeTopRoot=true}={}){
 const r=absoluteNote(root);integer(octaves,1,4,'Octaves');
 if(typeof includeTopRoot!=='boolean')throw new TypeError('includeTopRoot must be boolean.');
 const chord=buildChord(withoutOctave(r),id);
 const base=chord.tones.map(t=>({...t,offset:mod(t.semitones),simpleDegree:mod(t.degree-1,7)+1})).sort((a,b)=>a.offset-b.offset);
 const tones=[];
 for(let cycle=0;cycle<octaves;cycle++)for(const t of base){
  const semitones=cycle*12+t.offset,degree=cycle*7+t.simpleDegree;
  tones.push(Object.freeze({note:spellDegree(r,degree,semitones),degree:t.degree,label:t.label,semitones,cycle}));
 }
 if(includeTopRoot)tones.push(Object.freeze({note:spellDegree(r,octaves*7+1,octaves*12),degree:1,label:'1',semitones:octaves*12,cycle:octaves}));
 return Object.freeze({chord,root:r,octaves,tones:Object.freeze(tones),notes:Object.freeze(tones.map(t=>t.note))});
}
