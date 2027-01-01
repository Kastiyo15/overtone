// What a Guitar time run contains, and how its beat is counted. Pure: no DOM, sound or storage.
import {OPEN_CHORDS} from './chords.js';
export const BEATS=4,COUNT_IN=4,CHANGE_SECONDS=60,CHANGE_TARGET=30,SPEEDS=Object.freeze([[50,'Slow'],[60,'Steady'],[80,'Quick']]);
export const OPEN_STRINGS=Object.freeze([[6,'Low E'],[5,'A'],[4,'D'],[3,'G'],[2,'B'],[1,'High E']]);
// Only chords already learned on the Path appear. Before that, the open strings keep the beat.
export function guitarSteps(learned){
 const chords=Object.keys(OPEN_CHORDS).filter(id=>learned.includes(id)),steps=[{id:'tune',kind:'tune'}];
 if(!chords.length)return [...steps,{id:'open',kind:'beat',bars:OPEN_STRINGS.map(([string])=>({string}))}];
 steps.push(...chords.map(chord=>({id:chord,kind:'chord',chord})));
 // Two bars on each chord, eight bars in all.
 steps.push({id:'strum',kind:'beat',bars:Array.from({length:8},(_,i)=>({chord:chords[Math.floor(i/2)%chords.length]}))});
 if(chords.length>1)steps.push({id:'changes',kind:'changes',pair:chords.slice(0,2)});
 return steps;
}
export const beatLength=bpm=>60000/bpm;
// Where the music is after so many milliseconds. Bar -1 is the count-in.
export function beatAt(ms,bpm,bars){
 const n=Math.max(0,Math.floor(ms/beatLength(bpm)+1e-6)),over=n>=COUNT_IN+bars*BEATS;
 return {n,over,bar:Math.floor((n-COUNT_IN)/BEATS),beat:n%BEATS};
}
export const changesId=pair=>'changes:'+pair.join('-');
export const clampChanges=n=>Math.max(0,Math.min(200,Math.round(n)));
