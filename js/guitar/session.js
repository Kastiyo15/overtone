// What a Guitar time run contains, and how its beat is counted. Pure: no DOM, sound or storage.
import {SOLO_IDS} from './solo.js';
import {OPEN_CHORDS} from './chords.js';
import {lessonLearned} from '../curriculum/availability.js';
export {strokeCues} from './rhythm.js';
import {practicalSteps,preferredGuitarFocus,MODE_SETS} from './playing.js';
export {guitarFocuses,preferredGuitarFocus,guitarBoardAt} from './playing.js';
export const BEATS=4,COUNT_IN=4,CHANGE_SECONDS=60,CHANGE_TARGET=30,SPEEDS=Object.freeze([[50,'Slow'],[60,'Steady'],[80,'Quick']]);
export const OPEN_STRINGS=Object.freeze([[6,'Low E'],[5,'A'],[4,'D'],[3,'G'],[2,'B'],[1,'High E']]);
export const A_PROGRESSION=Object.freeze(['A','D','E','A']);
export const G_PROGRESSION=Object.freeze(['G','D','Em','C']);
// Share availability between Play and Guitar time. An incomplete chord is never requested.
export function guitarSkills(course){
 const learned=id=>!!course&&lessonLearned(course,id);
 return {chords:Object.values(OPEN_CHORDS).filter(c=>learned(c.lesson)).map(c=>c.id),upStrums:learned('up-strums'),progression:learned('first-progression-a'),commonStrum:learned('common-strum'),progressionG:learned('first-progression-g'),powerLow:learned('power-low-e'),powerA:learned('power-a-string'),cScale:learned('c-scale-1')&&learned('c-scale-2'),cKey:learned('c-key-primary')&&learned('c-key-other'),gScale:learned('g-scale-1')&&learned('g-scale-2'),gKey:learned('g-key-primary')&&learned('g-key-other'),solo1:SOLO_IDS.slice(0,2).every(learned),solo2:SOLO_IDS.slice(0,4).every(learned),soloLink:SOLO_IDS.every(learned),barreE:learned('barre-e'),barreA:learned('barre-a'),arpC:learned('arp-c'),arpA:learned('arp-a'),
  sevenths:[['seventh-major','Cmaj7'],['seventh-minor','Am7'],['seventh-dominant','G7']].filter(([id])=>learned(id)).map(([,chord])=>chord),modes:MODE_SETS.filter(learned)};
}
// Only chords already learned on the Path appear. Before that, open strings keep the beat.
export function guitarSteps(learned,skills={}){
 const focus=preferredGuitarFocus(skills,skills.focus),practical=practicalSteps(skills,focus);
 if(practical.length)return [{id:'tune',kind:'tune'},...practical];
 const {upStrums=false,progression=false,commonStrum=false,progressionG=false}=skills;
 const chords=Object.keys(OPEN_CHORDS).filter(id=>learned.includes(id)),steps=[{id:'tune',kind:'tune'}];
 if(!chords.length)return [...steps,{id:'open',kind:'beat',bars:OPEN_STRINGS.map(([string])=>({string}))}];
 steps.push(...chords.map(chord=>({id:chord,kind:'chord',chord})));
 const canProgress=progression&&A_PROGRESSION.every(chord=>chords.includes(chord)),canG=progressionG&&G_PROGRESSION.every(chord=>chords.includes(chord));
 // Down-up practice is on one familiar chord so rhythm can come before changes.
 if(upStrums)steps.push({id:'up-strums',kind:'beat',subdivisions:2,bars:Array.from({length:4},()=>({chord:chords.includes('A')?'A':chords.at(-1)}))});
 if(commonStrum)steps.push({id:'common-strum',kind:'beat',subdivisions:2,pattern:'common',bars:Array.from({length:4},()=>({chord:chords.includes('G')?'G':chords.at(-1)}))});
 if(canProgress||canG){
  steps.push({id:'changes',kind:'changes',pair:canG?['G','C']:['A','D']});
  // Keep the earlier progression available; the newest one is the finale.
  if(canProgress)steps.push({id:'progression-a',kind:'beat',bars:[...A_PROGRESSION,...A_PROGRESSION].map(chord=>({chord}))});
  if(canG)steps.push({id:'progression-g',kind:'beat',patternChoice:commonStrum,bars:[...G_PROGRESSION,...G_PROGRESSION].map(chord=>({chord}))});
 }else{
  // Keep the original two bars per chord, prioritising recently taught chord IDs.
  const focus=chords.slice(-4);
  steps.push({id:'strum',kind:'beat',bars:Array.from({length:8},(_,i)=>({chord:focus[Math.floor(i/2)%focus.length]}))});
 }
 if(chords.length>1&&!canProgress&&!canG)steps.push({id:'changes',kind:'changes',pair:chords.slice(-2)});
 return steps;
}
export const beatLength=bpm=>60000/bpm;
// Where the music is after so many milliseconds. Bar -1 is the count-in.
export function beatAt(ms,bpm,bars){
 const n=Math.max(0,Math.floor(ms/beatLength(bpm)+1e-6)),over=n>=COUNT_IN+bars*BEATS;
 return {n,over,bar:Math.floor((n-COUNT_IN)/BEATS),beat:n%BEATS};
}
// Count-in remains four quarter beats; half-beats only start in the playing bars.
export function strokeAt(ms,bpm,bars,subdivisions=1){
 const at=beatAt(ms,bpm,bars),gap=beatLength(bpm),half=at.bar>=0?Math.max(0,Math.floor(ms/gap*subdivisions+1e-6))%subdivisions:0;
 return {...at,slot:at.beat*subdivisions+half};
}
export const changesId=pair=>'changes:'+pair.join('-');
export const clampChanges=n=>Math.max(0,Math.min(200,Math.round(n)));
