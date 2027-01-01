// Short, focused real-guitar routines. All note positions are the shapes already taught
// on the Path. The metronome and rewards are handled by the existing Guitar time player.
import {SOLO_BOXES,SOLO_FRETS,SOLO_LINK} from './solo.js';
import {POWER_SETS,POWER_FRETS} from './power.js';
import {scaleShape,keyChords,SCALE_FRETS} from '../lessons/key-lessons.js';
import {FRETS} from '../lessons/triad-lesson.js';
const chunk4=notes=>Array.from({length:notes.length/4},(_,i)=>({beats:notes.slice(i*4,i*4+4)}));
export function guitarFocuses(skills){
 const available=[['open','Open chords']];
 if(skills.powerLow||skills.powerA)available.push(['power','Power chords']);
 if(skills.cScale||skills.cKey)available.push(['c','C major']);
 if(skills.gScale||skills.gKey)available.push(['g','G major']);
 if(skills.solo1)available.push(['solo','First solo']);
 return available;
}
export function preferredGuitarFocus(skills,requested){
 const options=guitarFocuses(skills);
 return options.some(([id])=>id===requested)?requested:options.at(-1)[0];
}
export function practicalSteps(skills,focus){
 if(focus==='power'){
  const shapes=[...(skills.powerLow?POWER_SETS['power-low-e']:[]),...(skills.powerA?POWER_SETS['power-a-string']:[])];
  if(!shapes.length)return [];
  return [{id:'power-chords',kind:'beat',title:'Move your power chords',text:'Use index and ring (or little) finger. Strum only the two marked strings, four downstrokes per chord. Slide to the next shape on beat 1.',
   summary:shapes.map(c=>c.id).join(' · '),board:{frets:POWER_FRETS},bars:[...shapes,...shapes].map(c=>({label:c.id,marks:c.marks}))}];
 }
 if(focus==='solo'&&skills.solo1){
  const exercises=[],practice=(id,title,shape,frets)=>({id,kind:'beat',title,text:'Pick the outlined note once per beat. Go up the shape, repeat the top note, and return. Listen for the A pedal underneath.',summary:title,backing:true,board:{frets,context:shape},bars:chunk4([...shape,...[...shape].reverse()].map(m=>({label:m.label,marks:[m]})))});
  exercises.push(practice('solo-box1','A minor pentatonic · box 1',SOLO_BOXES[0],SOLO_FRETS[0]));
  if(skills.solo2)exercises.push(practice('solo-box2','A minor pentatonic · box 2',SOLO_BOXES[1],SOLO_FRETS[1]));
  const shape=skills.soloLink?SOLO_LINK:SOLO_BOXES[0],frets=skills.soloLink?SOLO_FRETS[2]:SOLO_FRETS[0];
  exercises.push({id:'solo-free',kind:'beat',title:'Make your own phrase',text:(skills.soloLink?'Move between the two boxes. ':'Stay in box 1. ')+'Pick two or three marked notes, leave space, then answer. Land on a green A when you want to resolve. The beat continues even if you pause.',summary:'A minor · your own phrase',backing:true,board:{frets,context:shape,free:true},bars:Array.from({length:4},()=>({label:'Your phrase',marks:shape}))});
  return exercises;
 }
 if(!['c','g'].includes(focus))return [];
 const key=focus.toUpperCase(),steps=[];
 if(skills[focus+'Scale']){
  const shape=scaleShape(key),notes=[...shape,...[...shape].reverse()].map(m=>({label:m.label,marks:[m]}));
  steps.push({id:'scale-'+focus,kind:'beat',title:key+' major · up and down',text:'Pick the outlined note once on every beat. Go up the scale, repeat the top note, then come back down. Use only the marked positions.',summary:key+' major scale',board:{frets:SCALE_FRETS,context:shape},bars:chunk4(notes)});
 }
 if(skills[focus+'Key']){
  const chords=keyChords(key),loop=[0,4,5,3].map(i=>chords[i]);
  steps.push({id:'key-'+focus,kind:'beat',title:'Triad loop in '+key,text:'Play just the three marked top strings together, four downstrokes per chord. Change on beat 1 and keep counting.',
   summary:loop.map(c=>c.symbol).join(' · '),board:{frets:FRETS},bars:[...loop,...loop].map(c=>({label:c.symbol,marks:c.marks}))});
 }
 return steps;
}
// The active scale position is highlighted on its context; chord shapes draw only the
// current two or three sounding notes. Ready and count-in preview the first cue.
export function guitarBoardAt(step,at){
 const index=Math.max(0,Math.min(at.bar,step.bars.length-1)),beat=Math.max(0,Math.min(at.bar<0?0:at.beat,3)),bar=step.bars[index];
 const current=bar.beats?bar.beats[beat]:bar;
 const next=bar.beats?(bar.beats[beat+1]||step.bars[index+1]?.beats?.[0]):beat>=2?step.bars[index+1]:null;
 const marks=step.board.free?step.board.context:step.board.context?step.board.context.map(m=>({...m,active:current.marks.some(n=>n.string===m.string&&n.fret===m.fret)})):current.marks;
 return {current,next,marks};
}
