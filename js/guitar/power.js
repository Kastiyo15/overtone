// Two-note power chords on the low E and A strings. The named root and perfect fifth
// share the same physical form; the optional doubled octave is not needed.
import {createFretboard,positionAt,pitchClassName} from '../theory/index.js';
const board=createFretboard({fretCount:12});
const note=(string,fret,role)=>Object.freeze({string,fret,role,label:pitchClassName(positionAt(board,string,fret).pitchClass)});
function power(string,fret){
 const root=note(string,fret,'root'),fifth=note(string-1,fret+2,'fifth');
 return Object.freeze({id:root.label+'5',marks:Object.freeze([root,fifth])});
}
export const POWER_FRETS=Object.freeze([3,4,5,6,7]);
export const POWER_SETS=Object.freeze({
 'power-low-e':Object.freeze([power(6,3),power(6,5)]),
 'power-a-string':Object.freeze([power(5,3),power(5,5)])
});
