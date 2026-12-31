// Pure 12-tone equal temperament primitives. Written pitch and pitch class are distinct.
export const LETTERS=Object.freeze(['C','D','E','F','G','A','B']);
const NATURAL=[0,2,4,5,7,9,11];
const SHARPS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const FLATS=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
export const mod=(n,m=12)=>((n%m)+m)%m;
export function integer(n,min,max,label='Value'){
 if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(label+' must be an integer from '+min+' to '+max+'.');
 return n;
}
export function createNote(letter,accidental=0,octave=null){
 const li=LETTERS.indexOf(letter);
 if(li<0)throw new TypeError('Invalid note letter.');
 integer(accidental,-4,4,'Accidental');
 if(octave!==null)integer(octave,-2,10,'Octave');
 const spelling=letter+(accidental>=0?'#'.repeat(accidental):'b'.repeat(-accidental));
 const midi=octave===null?null:12*(octave+1)+NATURAL[li]+accidental;
 if(midi!==null)integer(midi,0,127,'MIDI note');
 return Object.freeze({letter,accidental,octave,spelling,name:spelling+(octave===null?'':octave),pitchClass:mod(NATURAL[li]+accidental),midi});
}
// Accept ASCII and Unicode accidentals, including double-sharp x and double-flat glyph.
export function parseNote(value){
 if(typeof value!=='string')throw new TypeError('A note name is required.');
 const s=value.trim().replaceAll('♯','#').replaceAll('♭','b').replaceAll('𝄪','##').replaceAll('𝄫','bb').replaceAll('♮','');
 const m=/^([A-Ga-g])((?:#{1,4}|b{1,4}|x)?)(-?\d{1,2})?$/.exec(s);
 if(!m||value.includes('♮')&& !/^[A-Ga-g]♮(?:-?\d{1,2})?$/.test(value.trim()))throw new TypeError('Invalid note name: '+value);
 const a=m[2]==='x'?2:m[2].startsWith('b')?-m[2].length:m[2].length;
 return createNote(m[1].toUpperCase(),a,m[3]===undefined?null:Number(m[3]));
}
// Recompute object fields instead of trusting caller-provided pitchClass/MIDI.
export function asNote(value){
 if(typeof value==='string')return parseNote(value);
 if(!value||typeof value!=='object')throw new TypeError('A note is required.');
 return createNote(value.letter,value.accidental,value.octave);
}
export function pitchClassOf(value){
 return typeof value==='number'?integer(value,0,11,'Pitch class'):asNote(value).pitchClass;
}
export function absoluteNote(value){
 if(typeof value==='number')return noteFromMidi(value);
 const n=asNote(value);
 if(n.midi===null)throw new TypeError('An octave is required for an absolute note.');
 return n;
}
export function noteFromMidi(midi,preference='sharps'){
 integer(midi,0,127,'MIDI note');
 if(preference!=='sharps'&&preference!=='flats')throw new TypeError('Unknown spelling preference.');
 return parseNote((preference==='flats'?FLATS:SHARPS)[mod(midi)]+(Math.floor(midi/12)-1));
}
export function pitchClassName(pc,preference='sharps'){
 integer(pc,0,11,'Pitch class');
 if(preference!=='sharps'&&preference!=='flats')throw new TypeError('Unknown spelling preference.');
 return (preference==='flats'?FLATS:SHARPS)[pc];
}
export const samePitchClass=(a,b)=>pitchClassOf(a)===pitchClassOf(b);
export const sameAbsolutePitch=(a,b)=>absoluteNote(a).midi===absoluteNote(b).midi;
export function diatonicIndex(note){
 const n=absoluteNote(note);return n.octave*7+LETTERS.indexOf(n.letter);
}
// Spell an ascending or altered interval relative to a root. Without octave, retain pitch-class-only output.
// Degree counts written letters (1=unison, 8=octave). Semitones can include altered degrees.
export function spellDegree(root,degree,semitones){
 const r=asNote(root);
 integer(degree,1,80,'Degree');integer(semitones,-8,140,'Semitones');
 const startOct=r.octave??4, start=LETTERS.indexOf(r.letter), target=start+degree-1;
 const li=mod(target,7),oct=startOct+Math.floor(target/7);
 const naturalTarget=12*(oct+1)+NATURAL[li];
 const rootMidi=12*(startOct+1)+NATURAL[start]+r.accidental;
 return createNote(LETTERS[li],rootMidi+semitones-naturalTarget,r.octave===null?null:oct);
}
export function withoutOctave(note){const n=asNote(note);return createNote(n.letter,n.accidental);}
