// Open chords as real chord boxes: frets and fingers from the low E string to the high E string.
// null means don't play that string; 0 is an open string.
export const OPEN_CHORDS=Object.freeze({
 Em:Object.freeze({id:'Em',lesson:'open-em',name:'E minor',frets:Object.freeze([0,2,2,0,0,0]),fingers:Object.freeze([0,2,3,0,0,0])}),
 Am:Object.freeze({id:'Am',lesson:'open-am',name:'A minor',frets:Object.freeze([null,0,2,2,1,0]),fingers:Object.freeze([0,0,2,3,1,0])}),
 D:Object.freeze({id:'D',lesson:'open-d',name:'D major',frets:Object.freeze([null,null,0,2,3,2]),fingers:Object.freeze([0,0,0,1,3,2])}),
 A:Object.freeze({id:'A',lesson:'open-a',name:'A major',frets:Object.freeze([null,0,2,2,2,0]),fingers:Object.freeze([0,0,1,2,3,0])}),
 E:Object.freeze({id:'E',lesson:'open-e',name:'E major',frets:Object.freeze([0,2,2,1,0,0]),fingers:Object.freeze([0,2,3,1,0,0])}),
 C:Object.freeze({id:'C',lesson:'open-c',name:'C major',frets:Object.freeze([null,3,2,0,1,0]),fingers:Object.freeze([0,3,2,0,1,0])}),
 G:Object.freeze({id:'G',lesson:'open-g',name:'G major',frets:Object.freeze([3,2,0,0,0,3]),fingers:Object.freeze([2,1,0,0,0,3])}),
 Dm:Object.freeze({id:'Dm',lesson:'open-dm',name:'D minor',frets:Object.freeze([null,null,0,2,3,1]),fingers:Object.freeze([0,0,0,2,3,1])})
});
// Barre and seventh chords. Kept apart from OPEN_CHORDS, which Guitar time and the chord lessons run through.
// One finger on several strings is a barre.
export const MORE_CHORDS=Object.freeze({
 F:Object.freeze({id:'F',name:'F major barre',frets:Object.freeze([1,3,3,2,1,1]),fingers:Object.freeze([1,3,4,2,1,1])}),
 Bm:Object.freeze({id:'Bm',name:'B minor barre',frets:Object.freeze([null,2,4,4,3,2]),fingers:Object.freeze([0,1,3,4,2,1])}),
 Cmaj7:Object.freeze({id:'Cmaj7',name:'C major seventh',frets:Object.freeze([null,3,2,0,0,0]),fingers:Object.freeze([0,3,2,0,0,0])}),
 Am7:Object.freeze({id:'Am7',name:'A minor seventh',frets:Object.freeze([null,0,2,0,1,0]),fingers:Object.freeze([0,0,2,0,1,0])}),
 G7:Object.freeze({id:'G7',name:'G seventh',frets:Object.freeze([3,2,0,0,0,1]),fingers:Object.freeze([3,2,0,0,0,1])})
});
export const FINGERS=Object.freeze({1:'index',2:'middle',3:'ring',4:'little'});
// Fretted notes only: [{string,fret,finger}], thickest string first.
export const fretted=chord=>chord.frets.flatMap((fret,i)=>fret?[{string:6-i,fret,finger:chord.fingers[i]}]:[]);
// Every string that sounds, as [string, fret], thickest first.
export const sounding=chord=>chord.frets.flatMap((fret,i)=>fret===null?[]:[[6-i,fret]]);
const STRING={6:'low E',5:'A',4:'D',3:'G',2:'B',1:'high E'};
export function spoken(chord){
 const muted=chord.frets.flatMap((f,i)=>f===null?[STRING[6-i]]:[]);
 return chord.name+' chord box. '+fretted(chord).map(n=>'Finger '+n.finger+' on the '+STRING[n.string]+' string, fret '+n.fret).join('. ')+'.'+(muted.length?' Don’t play the '+muted.join(' and ')+' '+(muted.length===1?'string':'strings')+'.':' Play all six strings.');
}
