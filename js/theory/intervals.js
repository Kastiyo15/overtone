import {absoluteNote,diatonicIndex,integer,LETTERS,mod,spellDegree,withoutOctave} from './notes.js';
const MAJOR=[0,2,4,5,7,9,11];
export function majorDegreeSemitones(degree){
 integer(degree,1,80,'Degree');return MAJOR[mod(degree-1,7)]+12*Math.floor((degree-1)/7);
}
export function degreeLabel(degree,semitones){
 const diff=semitones-majorDegreeSemitones(degree);
 integer(diff,-4,4,'Degree alteration');
 return (diff<0?'b'.repeat(-diff):'#'.repeat(diff))+degree;
}
function ordinal(n){const x=n%100;return n+(x>=11&&x<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'));}
export function intervalFromDegree(degree,semitones){
 integer(semitones,-8,140,'Semitones');
 const baseline=majorDegreeSemitones(degree),delta=semitones-baseline;
 const simpleDegree=mod(degree-1,7)+1,perfect=[1,4,5].includes(simpleDegree);
 let quality,qualityCode;
 if(delta===0){quality=perfect?'perfect':'major';qualityCode=perfect?'P':'M';}
 else if(!perfect&&delta===-1){quality='minor';qualityCode='m';}
 else if(delta>0){quality=(delta===1?'':delta===2?'doubly ':delta===3?'triply ':delta+'× ')+'augmented';qualityCode='A'.repeat(delta);}
 else {const count=-delta-(perfect?0:1);quality=(count===1?'':count===2?'doubly ':count===3?'triply ':count+'× ')+'diminished';qualityCode='d'.repeat(count);}
 const degreeName=degree===1?'unison':degree===8?'octave':ordinal(degree);
 return Object.freeze({degree,semitones,simpleDegree,quality,qualityCode,code:qualityCode+degree,name:quality+' '+degreeName});
}
export function transposeInterval(root,degree,semitones){return spellDegree(root,degree,semitones);}
// Written direction is measured using diatonic staff position, then sounding pitch for same letter.
// Numeric MIDI inputs are canonically spelled using sharps by absoluteNote().
export function intervalBetween(from,to){
 const a=absoluteNote(from),b=absoluteNote(to),written=diatonicIndex(b)-diatonicIndex(a),signedSemitones=b.midi-a.midi;
 const sign=written===0?Math.sign(signedSemitones):Math.sign(written);
 return Object.freeze({...intervalFromDegree(Math.abs(written)+1,sign===0?0:sign*signedSemitones),
  from:a,to:b,direction:sign===0?'unison':sign>0?'ascending':'descending',signedSemitones});
}
// Pitch-class-only comparison: ascending written letter distance, not an octave guess.
export function simpleInterval(from,to){
 const a=withoutOctave(from),b=withoutOctave(to),degree=mod(LETTERS.indexOf(b.letter)-LETTERS.indexOf(a.letter),7)+1;
 // For same-letter spellings preserve alteration rather than aliasing e.g. C to Cb into an eleventh semitone.
 const natural=b.accidental-a.accidental;
 // Pick the written interval's actual distance, disambiguating altered intervals near the octave.
 const an=spellDegree(a,degree,majorDegreeSemitones(degree));
 const semitones=degree===1?natural:majorDegreeSemitones(degree)+b.accidental-an.accidental;
 return intervalFromDegree(degree,semitones);
}
