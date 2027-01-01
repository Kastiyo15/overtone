// Short, focused real-guitar routines. All note positions are the shapes already taught
// on the Path. The metronome and rewards are handled by the existing Guitar time player.
import {SOLO_BOXES,SOLO_FRETS,SOLO_LINK} from './solo.js';
import {POWER_SETS,POWER_FRETS} from './power.js';
import {scaleShape,keyChords,SCALE_FRETS} from '../lessons/key-lessons.js';
import {FRETS} from '../lessons/triad-lesson.js';
import {NEXT_CONTENT} from '../curriculum/next-content.js';
import {midiAt} from '../sound.js';
const chunk4=notes=>Array.from({length:notes.length/4},(_,i)=>({beats:notes.slice(i*4,i*4+4)}));
// Units 9 to 11. Every shape comes from its lesson, so what you play is what you were taught.
export const BARRE_SKILLS=Object.freeze([['barreE','F'],['barreA','Bm']]);
export const ARPEGGIO_SKILLS=Object.freeze([['arpC','arp-c','C major'],['arpA','arp-a','A minor']]);
export const MODE_SETS=Object.freeze(['modes-home','modes-colour','modes-bright-dark','modes-locrian']);
const learnedBarres=skills=>BARRE_SKILLS.filter(([skill])=>skills[skill]).map(([,chord])=>chord);
const diagrams=id=>[...new Set(NEXT_CONTENT.find(l=>l.id===id).facts.map(f=>f.diagram))];
const upAndDown=shape=>[...shape,...[...shape].reverse()].map(m=>({label:m.label,marks:[m]}));
const twice=list=>[...list,...list];
// A held chord (or a few), two bars each, eight bars in all.
const chordBars=chords=>Array.from({length:8},(_,i)=>({chord:chords[Math.floor(i/2)%chords.length]}));
function barreSteps(skills){
 const chords=learnedBarres(skills);if(!chords.length)return [];
 const both=chords.length>1;
 return [...chords.map(chord=>({id:chord,kind:'chord',chord,barre:true})),
  {id:both?'barre-moves':'barre-hold-'+chords[0],kind:'beat',title:both?'Move the barre':'Hold the barre',
   text:both?'F to B minor, two bars each. Let go a little, slide, then press again on beat 1.':'Four downstrums a bar. Ease your grip on beat 4, then press again on beat 1.',
   summary:chords.join(' · '),bars:chordBars(chords)}];
}
function arpeggioSteps(skills){
 const steps=ARPEGGIO_SKILLS.filter(([skill])=>skills[skill]).map(([,id,name])=>{
  const d=diagrams(id)[0],bars=chunk4(upAndDown(d.marks));
  return {id,kind:'beat',title:name+' arpeggio',text:'Pick one note on each beat, up and back down. Let each one ring.',summary:name+' arpeggio',board:{frets:d.frets,context:d.marks},bars:twice(bars)};
 });
 const sevenths=skills.sevenths||[];
 if(sevenths.length)steps.push({id:'sevenths',kind:'beat',title:sevenths.length>1?'Add the sevenths':'Add the seventh',
  text:'Four slow downstrums a bar. Listen for the extra note in each chord.',summary:sevenths.join(' · '),bars:chordBars(sevenths)});
 return steps;
}
// A pair of modes in one run, so you can hear the difference. The low note underneath is home.
function modeSteps(skills){
 return MODE_SETS.filter(id=>skills.modes?.includes(id)).map(id=>{
  const modes=diagrams(id),bars=modes.flatMap(d=>{
   const root=d.marks[0];let drone=midiAt(root.string,root.fret);if(drone<45)drone+=12;
   return chunk4(upAndDown(d.marks)).map(bar=>({...bar,context:d.marks,drone,caption:d.title+'. Green is home, '+root.label+'.'}));
  });
  const frets=modes.flatMap(d=>d.frets),lo=Math.min(...frets),names=modes.map(d=>d.title);
  return {id,kind:'beat',title:names.map(n=>n.split(' ')[1]).join(' and '),
   text:'Play '+names.join(', then ')+', up and down. The low note is home.',
   summary:names.join(' · '),backing:true,board:{frets:Array.from({length:Math.max(...frets)-lo+1},(_,i)=>lo+i),context:modes[0].marks},bars};
 });
}
const ADVANCED={barre:barreSteps,arp:arpeggioSteps,modes:modeSteps};
export function guitarFocuses(skills){
 const available=[['open','Open chords']];
 if(skills.powerLow||skills.powerA)available.push(['power','Power chords']);
 if(skills.cScale||skills.cKey)available.push(['c','C major']);
 if(skills.gScale||skills.gKey)available.push(['g','G major']);
 if(skills.solo1)available.push(['solo','First solo']);
 if(learnedBarres(skills).length)available.push(['barre','Barre chords']);
 if(ARPEGGIO_SKILLS.some(([skill])=>skills[skill])||skills.sevenths?.length)available.push(['arp','Arpeggios']);
 if(skills.modes?.length)available.push(['modes','Modes']);
 return available;
}
export function preferredGuitarFocus(skills,requested){
 const options=guitarFocuses(skills);
 return options.some(([id])=>id===requested)?requested:options.at(-1)[0];
}
export function practicalSteps(skills,focus){
 if(Object.hasOwn(ADVANCED,focus))return ADVANCED[focus](skills);
 if(focus==='power'){
  const shapes=[...(skills.powerLow?POWER_SETS['power-low-e']:[]),...(skills.powerA?POWER_SETS['power-a-string']:[])];
  if(!shapes.length)return [];
  return [{id:'power-chords',kind:'beat',title:'Move your power chords',text:'Use index and ring (or little) finger. Strum only the two marked strings, four downstrokes per chord. Slide to the next shape on beat 1.',
   summary:shapes.map(c=>c.id).join(' · '),board:{frets:POWER_FRETS},bars:[...shapes,...shapes].map(c=>({label:c.id,marks:c.marks}))}];
 }
 if(focus==='solo'&&skills.solo1){
  const exercises=[],practice=(id,title,shape,frets)=>({id,kind:'beat',title,text:'Pick the outlined note on each beat, up the shape and back down.',summary:title,backing:true,board:{frets,context:shape},bars:chunk4([...shape,...[...shape].reverse()].map(m=>({label:m.label,marks:[m]})))});
  exercises.push(practice('solo-box1','A minor pentatonic · box 1',SOLO_BOXES[0],SOLO_FRETS[0]));
  if(skills.solo2)exercises.push(practice('solo-box2','A minor pentatonic · box 2',SOLO_BOXES[1],SOLO_FRETS[1]));
  const shape=skills.soloLink?SOLO_LINK:SOLO_BOXES[0],frets=skills.soloLink?SOLO_FRETS[2]:SOLO_FRETS[0];
  exercises.push({id:'solo-free',kind:'beat',title:'Make your own phrase',text:(skills.soloLink?'Use both boxes. ':'Stay in box 1. ')+'Play two or three notes, leave a gap, then answer. End on a green A.',summary:'A minor · your own phrase',backing:true,board:{frets,context:shape,free:true},bars:Array.from({length:4},()=>({label:'Your phrase',marks:shape}))});
  return exercises;
 }
 if(!['c','g'].includes(focus))return [];
 const key=focus.toUpperCase(),steps=[];
 if(skills[focus+'Scale']){
  const shape=scaleShape(key),notes=[...shape,...[...shape].reverse()].map(m=>({label:m.label,marks:[m]}));
  steps.push({id:'scale-'+focus,kind:'beat',title:key+' major · up and down',text:'Pick the outlined note on each beat, up the scale and back down.',summary:key+' major scale',board:{frets:SCALE_FRETS,context:shape},bars:chunk4(notes)});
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
 const context=bar.context||step.board.context;
 const marks=step.board.free?context:context?context.map(m=>({...m,active:current.marks.some(n=>n.string===m.string&&n.fret===m.fret)})):current.marks;
 return {current,next,marks};
}
