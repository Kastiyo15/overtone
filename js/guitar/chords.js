// Open chords as real chord boxes: frets and fingers from the low E string to the high E string.
// null means don't play that string; 0 is an open string.
export const OPEN_CHORDS=Object.freeze({
 Em:Object.freeze({id:'Em',lesson:'open-em',name:'E minor',frets:Object.freeze([0,2,2,0,0,0]),fingers:Object.freeze([0,2,3,0,0,0])}),
 Am:Object.freeze({id:'Am',lesson:'open-am',name:'A minor',frets:Object.freeze([null,0,2,2,1,0]),fingers:Object.freeze([0,0,2,3,1,0])})
});
export const FINGERS=Object.freeze({1:'index',2:'middle',3:'ring',4:'little'});
// Fretted notes only: [{string,fret,finger}], thickest string first.
export const fretted=chord=>chord.frets.flatMap((fret,i)=>fret?[{string:6-i,fret,finger:chord.fingers[i]}]:[]);
// Every string that sounds, as [string, fret], thickest first.
export const sounding=chord=>chord.frets.flatMap((fret,i)=>fret===null?[]:[[6-i,fret]]);
const STRING={6:'low E',5:'A',4:'D',3:'G',2:'B',1:'high E'};
export function spoken(chord){
 const muted=chord.frets.flatMap((f,i)=>f===null?[STRING[6-i]]:[]);
 return chord.name+' chord box. '+fretted(chord).map(n=>'Finger '+n.finger+' on the '+STRING[n.string]+' string, fret '+n.fret).join('. ')+'.'+(muted.length?' Don’t play the '+muted.join(' or ')+' string.':' Play all six strings.');
}
