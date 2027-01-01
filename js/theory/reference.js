// Written-spelling-aware key reference, signature, secondary dominants and modal mixture.
import {spellDegree,withoutOctave} from './notes.js';
import {SCALES} from './scales.js';
import {buildChord} from './chords.js';
import {buildKey,diatonicHarmony} from './harmony.js';
import {simpleInterval,degreeLabel,intervalFromDegree} from './intervals.js';
export const FIFTHS=Object.freeze(['C','G','D','A','E','B','F#','Db','Ab','Eb','Bb','F']);
const ALTS={B:'Cb','F#':'Gb',Db:'C#'};
export function fifthsEntries(){
 return FIFTHS.map((root,i)=>{const key=buildKey(root);return {index:i,major:root,minor:key.relative.root.spelling,alternate:ALTS[root]||null};});
}
export function keySignature(root,mode='major'){
 const key=buildKey(root,mode),notes=key.scale.notes;
 const byLetter=new Map(notes.map(n=>[n.spelling[0],n]));
 const sharpOrder=['F','C','G','D','A','E','B'],flatOrder=['B','E','A','D','G','C','F'];
 const signs=notes.map(n=>n.spelling.slice(1)),sharp=signs.every(s=>!s||/^#+$/.test(s)),flat=signs.every(s=>!s||/^b+$/.test(s));
 const altered=(sharp?sharpOrder:flat?flatOrder:notes.map(n=>n.spelling[0])).map(x=>byLetter.get(x)).filter(n=>n&&n.spelling.length>1);
 const count=altered.reduce((sum,n)=>sum+n.spelling.length-1,0);
 return {key,kind:count===0?'natural':sharp?'sharps':flat?'flats':'mixed',count,altered};
}
export function keyRelations(root,mode='major'){
 const key=buildKey(root,mode),r=key.root;
 // Written perfect fifth up and perfect fourth up: preserve enharmonic spelling.
 const clockwise=withoutOctave(spellDegree(r,5,7)),counterclockwise=withoutOctave(spellDegree(r,4,5));
 return {key,clockwise,counterclockwise,relative:key.relative,parallel:key.parallel};
}
export const HARMONY_SCALES=Object.freeze(Object.keys(SCALES).filter(id=>SCALES[id].degrees.length===7));
export function harmonyReference(root,scaleId='major',voices=3){
 if(!HARMONY_SCALES.includes(scaleId))throw Error('Choose a seven-note scale.');
 return diatonicHarmony(root,scaleId,voices);
}
const rom=['I','II','III','IV','V','VI','VII'];
export function secondaryDominants(root,mode='major'){
 const key=buildKey(root,mode),scalePitches=new Set(key.scale.notes.map(n=>n.pitchClass));
 return key.triads.filter(c=>c.degree!==1&&['major','minor'].includes(c.quality)).map(target=>{
  const dominant=buildChord(withoutOctave(spellDegree(target.root,5,7)),'dominant7');
  const outside=dominant.notes.filter(n=>!scalePitches.has(n.pitchClass));
  return {label:'V7/'+target.roman,chord:dominant,target,outside};
 });
}
export function borrowedChords(root,mode='major'){
 const key=buildKey(root,mode),parallel=buildKey(root,key.parallel.mode),existing=new Set(key.triads.map(c=>c.notes.map(n=>n.pitchClass).sort((a,b)=>a-b).join(',')));
 return parallel.triads.filter(c=>c.quality&&!existing.has(c.notes.map(n=>n.pitchClass).sort((a,b)=>a-b).join(','))).map(c=>{
  const interval=simpleInterval(root,c.root),degree=interval.degree,acc=degreeLabel(degree,interval.semitones).replace(/\d+$/,'');
  const label=acc+(c.quality==='minor'||c.quality==='diminished'?rom[degree-1].toLowerCase():rom[degree-1])+(c.quality==='diminished'?'°':c.quality==='augmented'?'+':'');
  return {label,chord:c.chord,from:parallel.mode};
 });
}
export function progressionExamples(root,mode='major'){
 const key=buildKey(root,mode),at=i=>key.triads[i-1],piece=(label,chord)=>({label,chord});
 const diatonic=(label,degrees,description)=>({label,description,chords:degrees.map(i=>piece(at(i).roman,at(i).chord))});
 if(key.mode==='major')return [
  diatonic('I – IV – V – I',[1,4,5,1],'Tonic, predominant, dominant, resolution.'),
  {label:'ii – V7 – I',description:'A common predominant–dominant–tonic cadence.',chords:[piece('ii',at(2).chord),piece('V7',buildChord(at(5).root,'dominant7')),piece('I',at(1).chord)]},
  diatonic('I – V – vi – IV',[1,5,6,4],'Practice functional chord movement in any key.')
 ];
 return [
  diatonic('i – iv – v – i',[1,4,5,1],'Natural minor uses a minor dominant.'),
  {label:'i – iv – V7 – i',description:'The major dominant borrows the raised seventh from harmonic minor.',chords:[piece('i',at(1).chord),piece('iv',at(4).chord),piece('V7',buildChord(at(5).root,'dominant7')),piece('i',at(1).chord)]},
  diatonic('i – VI – III – VII',[1,6,3,7],'A sequence drawn from the natural minor scale.')
 ];
}
export const INTERVAL_REFERENCE=Object.freeze([[1,0],[2,1],[2,2],[3,3],[3,4],[4,5],[4,6],[5,6],[5,7],[6,8],[6,9],[7,10],[7,11],[8,12]].map(([d,s])=>intervalFromDegree(d,s)));
