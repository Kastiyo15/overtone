import {asNote,spellDegree,pitchClassOf} from './notes.js';
import {degreeLabel,intervalFromDegree} from './intervals.js';
const define=(name,degrees,steps)=>Object.freeze({name,degrees:Object.freeze(degrees),steps:Object.freeze(steps)});
const hept=(name,steps)=>define(name,[1,2,3,4,5,6,7],steps);
export const SCALES=Object.freeze({
 major:hept('Major',[0,2,4,5,7,9,11]),
 'natural-minor':hept('Natural minor',[0,2,3,5,7,8,10]),
 dorian:hept('Dorian',[0,2,3,5,7,9,10]),
 phrygian:hept('Phrygian',[0,1,3,5,7,8,10]),
 lydian:hept('Lydian',[0,2,4,6,7,9,11]),
 mixolydian:hept('Mixolydian',[0,2,4,5,7,9,10]),
 locrian:hept('Locrian',[0,1,3,5,6,8,10]),
 'harmonic-minor':hept('Harmonic minor',[0,2,3,5,7,8,11]),
 'melodic-minor':hept('Melodic minor (ascending / jazz)',[0,2,3,5,7,9,11]),
 'major-pentatonic':define('Major pentatonic',[1,2,3,5,6],[0,2,4,7,9]),
 'minor-pentatonic':define('Minor pentatonic',[1,3,4,5,7],[0,3,5,7,10]),
 'major-blues':define('Major blues',[1,2,3,3,5,6],[0,2,3,4,7,9]),
 'minor-blues':define('Minor blues',[1,3,4,5,5,7],[0,3,5,6,7,10])
});
const ALIASES=Object.freeze({ionian:'major',aeolian:'natural-minor',minor:'natural-minor'});
export function scaleDefinition(id){
 if(typeof id!=='string')throw new TypeError('Scale ID must be a string.');
 const key=Object.hasOwn(ALIASES,id)?ALIASES[id]:id;
 if(!Object.hasOwn(SCALES,key))throw new RangeError('Unknown scale: '+id);
 return {id:key,...SCALES[key]};
}
export function buildScale(root,id='major'){
 const r=asNote(root),def=scaleDefinition(id);
 const tones=def.steps.map((semitones,i)=> {
  const degree=def.degrees[i],note=spellDegree(r,degree,semitones);
  return Object.freeze({index:i,degree,semitones,label:degreeLabel(degree,semitones),note,interval:intervalFromDegree(degree,semitones)});
 });
 return Object.freeze({id:def.id,name:def.name,root:r,tones:Object.freeze(tones),notes:Object.freeze(tones.map(t=>t.note))});
}
export function scaleContains(root,id,note){
 const pc=pitchClassOf(note);
 return buildScale(root,id).tones.some(t=>t.note.pitchClass===pc);
}
