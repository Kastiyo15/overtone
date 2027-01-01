// Unit 4: named fretboard roots become movable two-note power chords.
import {lessonById,STRING_NAMES} from '../curriculum/catalog.js';
import {POWER_SETS,POWER_FRETS} from '../guitar/power.js';
import {pick} from './first-lessons.js';
export function powerLesson(id){
 const shapes=POWER_SETS[id];if(!shapes)return null;
 const [concept,...facts]=lessonById(id).items,low=id==='power-low-e',frets=POWER_FRETS;
 const steps=[{kind:'show',title:low?'Two notes, one shape':'Move to the A string',text:low?'The named note is the root. Add its fifth (seven semitones higher) to make a power chord. With no third, it is neither major nor minor.':'Use exactly the same shape one string thinner. Your index finger starts on A; your ring finger sits two frets up on D. Play only these two strings.',frets,marks:shapes[0].marks,teaches:[concept]},pick(concept,{practice:true})];
 for(const [i,chord] of shapes.entries()){
  const [root,fifth]=chord.marks,[rootFact,fifthFact]=facts.slice(i*2,i*2+2),targets=[{...root,fact:rootFact},{...fifth,fact:fifthFact}],strum=chord.marks.map(m=>[m.string,m.fret]),where='use the two neighbouring strings shown by this shape.';
  steps.push(
   {kind:'show',frets,title:'Meet '+chord.id,text:root.label+' is the root (index finger). '+fifth.label+' is the fifth (ring or little finger), one string thinner and two frets higher.',marks:chord.marks,teaches:[rootFact,fifthFact]},
   {kind:'place',frets,title:'Find the root of '+chord.id,text:'Tap '+root.label+' on the '+STRING_NAMES[root.string]+' string, fret '+root.fret+'.',marks:[],targets:[targets[0]],where,practice:true,done:['Yes, '+root.label,'This note names the chord.']},
   {kind:'place',frets,title:'Add the fifth',text:'Move one string thinner and two frets higher.',marks:[root],targets:[targets[1]],where,practice:true,strum,done:['That’s '+chord.id,'Play just these two strings together.']}
  );
 }
 steps.push(pick(concept,{recall:true}));
 for(const [i,chord] of shapes.entries()){
  const targets=chord.marks.map((m,j)=>({...m,fact:facts[i*2+j]}));
  steps.push({kind:'place',frets,title:'Build '+chord.id+' from memory',text:'Tap both notes on the '+(low?'low E and A':'A and D')+' strings.',marks:[],targets,where:'use the root and fifth positions for '+chord.id+'.',recall:true,strum:chord.marks.map(m=>[m.string,m.fret]),done:['That’s '+chord.id,chord.marks.map(m=>m.label).join(' and ')+'.']});
 }
 steps.push({kind:'show',title:'Slide the whole shape',text:'Keep your two fingers in the same shape and move between '+shapes.map(c=>c.id).join(' and ')+'. Strike only those two strings. Practise on the beat in Guitar time whenever you have your guitar.',frets,marks:shapes[1].marks,use:true});
 return steps;
}
