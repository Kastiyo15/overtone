// Unit 3: reading tab, a six-strum pattern, and four open chords played continuously.
import {ITEMS,lessonById} from '../curriculum/catalog.js';
import {pick} from './first-lessons.js';
import {strokeCues} from '../guitar/rhythm.js';
const FRETS=[0,1,2,3,4];
function tabLesson([top,zero,direction,stack,...positions]){
 const see=(id,title,text)=>({kind:'show',title,text,tab:ITEMS[id].tab,teaches:[id]});
 const ask=(id,practice)=>pick(id,{tab:ITEMS[id].tab,...(practice?{practice:true}:{recall:true})});
 const find=(id,practice)=>{
  const item=ITEMS[id];return {kind:'place',title:'Find the note in the tab',text:practice?item.say+'. Tap that position on the neck.':'Read the line and fret number. Tap that spot.',tab:item.tab,frets:FRETS,marks:[],targets:[{...item.target,fact:id}],where:'use the exact tab position.',done:['Yes',item.say+'.'],...(practice?{practice:true}:{recall:true})};
 };
 return [
  see(top,'Six strings, six lines','High E (the thinnest string) is the top line. Low E (the thickest) is at the bottom, just like our fretboard diagrams.'),
  see(zero,'Numbers are frets','This 0 on the D line means play the open D string. A 3 would mean fret 3, not finger 3.'),
  ask(top,true),ask(zero,true),
  see(direction,'Read from left to right','Start with the leftmost column, then move across. Basic tab tells you positions; by itself it does not necessarily say how long to hold each note.'),
  ask(direction,true),
  see(stack,'Notes at the same time','When numbers are directly above one another, play those strings together. Here, play open G and fret 1 on B together.'),
  ask(stack,true),
  ...positions.flatMap(id=>[{...see(id,'Tab to fretboard',ITEMS[id].say+'. Find the matching dot on the neck.'),frets:FRETS,marks:[ITEMS[id].target]},find(id,true)]),
  ...[top,zero,direction,stack].map(id=>ask(id,false)),...positions.map(id=>find(id,false)),
  {kind:'show',title:'Use tab anywhere',text:'Read the string line and fret number one note at a time. With your guitar, try the two positions you just found.'}
 ];
}
function commonStrum(facts){
 const rhythm=strokeCues(2,'common');
 return [
  {kind:'show',title:'Six strokes, four beats',text:'Count 1 & 2 & 3 & 4 &. Strike the strings on the arrows. A dash means an air stroke: move your hand but miss the strings.',rhythm,teaches:facts.slice(0,2)},
  ...facts.slice(0,2).map(id=>pick(id,{practice:true,rhythm})),
  {kind:'show',title:'Never stop your hand',text:'The upstroke after beat 1 and downstroke on beat 3 are silent. Let the chord ring while your hand moves in time.',rhythm,teaches:[facts[2]]},
  pick(facts[2],{practice:true}),
  ...facts.map(id=>pick(id,{recall:true})),
  {kind:'show',title:'Try the motion',text:'Tap your foot on the numbers and practise the air strokes. Guitar time has the pattern on one familiar chord, at a slow tempo.'}
 ];
}
function fourChords(facts){
 return [
  {kind:'show',title:'Four chords in G',text:'One bar per chord. Start on G, then D, E minor and C. After C, go back to G.',rhythm:['G','D','Em','C'],teaches:facts.slice(0,3)},
  ...facts.slice(0,3).map(id=>pick(id,{practice:true,text:'Follow the four-bar order: G → D → Em → C.'})),
  {kind:'show',title:'Keep the pulse',text:'Change on the next beat 1. A slow, steady loop is better than a fast one with gaps. If a change is late, keep counting and rejoin on the beat.',teaches:[facts[3]]},
  pick(facts[3],{practice:true}),
  ...facts.map(id=>pick(id,{recall:true})),
  {kind:'show',title:'Play without stopping',text:'In Guitar time, repeat G, D, Em, C twice. Start slowly, keep the rhythm going and use the new strum pattern if you feel ready. You can also practise downstrums first.'}
 ];
}
export function eightLesson(id){
 const lesson=lessonById(id);if(!lesson)return null;
 if(id==='reading-tab')return tabLesson(lesson.items);
 if(id==='common-strum')return commonStrum(lesson.items);
 if(id==='first-progression-g')return fourChords(lesson.items);
 return null;
}
