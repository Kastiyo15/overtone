import {absoluteNote,asNote,integer,noteFromMidi,pitchClassOf,withoutOctave} from './notes.js';
import {buildScale} from './scales.js';
import {buildChord,analyzeVoicing} from './chords.js';
// Array order low-to-high physical strings 6..1. Standard tuning is the UI default.
export const STANDARD_TUNING=Object.freeze(['E2','A2','D3','G3','B3','E4']);
export const TUNINGS=Object.freeze({standard:STANDARD_TUNING,'drop-d':Object.freeze(['D2','A2','D3','G3','B3','E4']),'half-step-down':Object.freeze(['Eb2','Ab2','Db3','Gb3','Bb3','Eb4'])});
export function createFretboard({tuning=STANDARD_TUNING,fretCount=24,preference='sharps'}={}){
 integer(fretCount,0,36,'Fret count');
 if(!Array.isArray(tuning)||tuning.length!==6)throw new TypeError('Tuning must contain six absolute pitches, low string to high.');
 if(!['sharps','flats'].includes(preference))throw new TypeError('Unknown spelling preference.');
 const open=tuning.map(absoluteNote);
 for(const n of open)integer(n.midi+fretCount,0,127,'Highest fret MIDI');
 const strings=open.map((note,i)=>Object.freeze({number:6-i,open:note,positions:Object.freeze(Array.from({length:fretCount+1},(_,fret)=>{
  const pitch=fret===0?note:noteFromMidi(note.midi+fret,preference);
  return Object.freeze({string:6-i,fret,midi:pitch.midi,pitchClass:pitch.pitchClass,note:pitch});
 }))}));
 return Object.freeze({fretCount,preference,tuning:Object.freeze(open),strings:Object.freeze(strings)});
}
export function positionAt(board,string,fret){
 integer(string,1,6,'String');integer(fret,0,board.fretCount,'Fret');
 return board.strings[6-string].positions[fret];
}
export function fretboardPositions(board,{strings=[6,5,4,3,2,1],minFret=0,maxFret=board.fretCount}={}){
 integer(minFret,0,board.fretCount,'Minimum fret');integer(maxFret,minFret,board.fretCount,'Maximum fret');
 if(!Array.isArray(strings)||new Set(strings).size!==strings.length)throw new TypeError('Strings must be a unique array.');
 return strings.flatMap(s=>{integer(s,1,6,'String');return board.strings[6-s].positions.slice(minFret,maxFret+1);});
}
export function findPitchClass(board,note,region){const pc=pitchClassOf(note);return fretboardPositions(board,region).filter(p=>p.pitchClass===pc);}
export function findAbsolutePitch(board,note,region){const midi=absoluteNote(note).midi;return fretboardPositions(board,region).filter(p=>p.midi===midi);}
export function findOctaves(board,position,region){const actual=positionAt(board,position?.string,position?.fret);return findPitchClass(board,actual.note,region).filter(p=>p.midi!==actual.midi);}
// Derive the exact written octave from a contextual spelled pitch class and actual position MIDI.
// For example MIDI 60 is B#3 in C# major, not B#4.
export function contextualNote(position,spelling){
 const n=withoutOctave(spelling);
 if(position.pitchClass!==n.pitchClass)throw new RangeError('Note does not match position.');
 const sample=asNote(n.spelling+'4');
 return asNote(n.spelling+(4+(position.midi-sample.midi)/12));
}
function overlay(board,pattern,region){
 const toneByPitch=new Map(pattern.tones.map(t=>[t.note.pitchClass,t]));
 return fretboardPositions(board,region).filter(p=>toneByPitch.has(p.pitchClass)).map(p=>{
  const tone=toneByPitch.get(p.pitchClass);
  return Object.freeze({...p,note:contextualNote(p,tone.note),tone,root:tone.degree===1,label:tone.label});
 });
}
export function scalePositions(board,root,id='major',region){return overlay(board,buildScale(withoutOctave(root),id),region);}
export function chordPositions(board,root,id='major',region){return overlay(board,buildChord(withoutOctave(root),id),region);}
// Validate actual selected fret locations: one sounding fret per string; no invented chord fingering.
export function analyzeFretVoicing(board,root,id,locations){
 if(!Array.isArray(locations)||locations.length<1||locations.length>6)throw new TypeError('Select 1–6 fretted or open strings.');
 const strings=locations.map(p=>p?.string);
 if(new Set(strings).size!==strings.length)throw new RangeError('A voicing cannot sound two frets on one string.');
 return analyzeVoicing(root,id,locations.map(p=>positionAt(board,p.string,p.fret).note));
}
