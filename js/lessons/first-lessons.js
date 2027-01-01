// Guitar basics: tuning, chord boxes, open chords and initial rhythm lessons.
import {ITEMS,lessonById,showNote,STRING_NAMES,stringName} from '../curriculum/catalog.js';
import {OPEN_CHORDS,FINGERS,fretted,sounding} from '../guitar/chords.js';
const TUNE=[0,1,2,3,4,5],HAND=[0,1,2,3];
export const pick=(id,more={})=>{const f=ITEMS[id];return {kind:'choose',title:f.prompt,text:f.cue||'',choices:f.options,answer:f.answer,fact:id,hint:'Think it through once more.',done:['Yes',f.explain],...more};};
function tuneUp([low,high,five,four]){
 const match=(id,more)=>{const f=ITEMS[id];return {kind:'place',frets:TUNE,title:showNote(f.prompt).replace(/\.$/,''),marks:f.given,targets:[{...f.target,fact:id}],where:'stay on the '+stringName(f.target.string)+' string.',done:['Yes, '+f.target.label,f.explain],...more};};
 const see=(id,title)=>{const f=ITEMS[id];return {kind:'show',frets:TUNE,title,text:f.explain,marks:[...f.given,f.target],teaches:[id]};};
 return [
  {kind:'show',title:'Tune before you play',text:'Even a perfect chord sounds wrong on an untuned guitar. Each string has a peg. Tightening it raises the note, loosening it lowers the note.',teaches:[low,high]},
  pick(low,{practice:true}),pick(high,{practice:true}),
  see(five,'Fret 5 matches the next string'),see(four,'One exception: fret 4'),
  match(five,{practice:true,text:'You have just seen it.'}),match(four,{practice:true,text:'This is the odd one out.'}),
  pick(high,{recall:true}),match(five,{recall:true,text:'From memory now.'}),pick(low,{recall:true}),match(four,{recall:true,text:'From memory now.'})
 ];
}
function chordBox([open,mute,number,index]){
 return [
  {kind:'show',box:'Am',title:'This is a chord box',text:'It is the top of the neck, stood upright. The thick line is the end nearest the pegs.'},
  {kind:'show',box:'Am',title:'○ and ×',text:'○ means play the string open. × means leave that string out.',teaches:[open,mute]},
  pick(open,{practice:true,box:'Am'}),pick(mute,{practice:true,box:'Am'}),
  {kind:'show',box:'Am',title:'Numbers are fingers',text:'1 is your index finger, 2 middle, 3 ring, 4 little. The thumb stays behind the neck.',teaches:[number,index]},
  pick(number,{practice:true,box:'Am'}),pick(index,{practice:true}),
  pick(mute,{recall:true}),pick(index,{recall:true}),pick(open,{recall:true}),pick(number,{recall:true})
 ];
}
const STORY={Em:['Your first chord: E minor','Two fingers, both at fret 2. Everything else rings open.'],Am:['Next chord: A minor','Three fingers. The low E string stays out of this one.'],D:['D major','A small triangle on the three thinnest strings. Strum from the open D string.'],A:['A major','Three fingers side by side at fret 2. Start your strum on the open A string.'],E:['E major','Keep the two fingers of E minor and add your index finger on the G string, fret 1. Strum all six strings.'],C:['C major','Spread three fingers over frets 1, 2 and 3. Start your strum on the A string.'],G:['G major','Two fingers on the thickest strings, and one on the high E at fret 3. Strum all six strings.'],Dm:['D minor','Like D major, with a different finger arrangement and the high E string at fret 1. Strum from the open D string.']};
function openChord(id,facts){
 const chord=OPEN_CHORDS[id],notes=fretted(chord),strings=facts.at(-1),places=facts.slice(0,-1);
 const muted=chord.frets.flatMap((f,i)=>f===null?[{string:6-i,fret:0,label:'×',role:'mute'}]:[]);
 const dot=(n,i)=>({string:n.string,fret:n.fret,label:String(n.finger),role:'note',fact:places[i]}),all=notes.map(dot);
 const spot=n=>'Finger '+n.finger+' ('+FINGERS[n.finger]+') goes on the '+stringName(n.string)+' string, fret '+n.fret+'.';
 return [
  {kind:'show',box:id,title:STORY[id][0],text:STORY[id][1],teaches:facts},
  {kind:'show',frets:HAND,title:'The same chord on the neck',text:'This is the chord box lying on its side. Dots show finger numbers.',marks:[...muted,...all]},
  ...all.map((t,i)=>({kind:'place',frets:HAND,title:'Place finger '+t.label,text:spot(notes[i]),marks:[...muted,...all.slice(0,i)],targets:[t],where:'put this finger on the '+stringName(t.string)+' string.',practice:true,strum:i===all.length-1&&sounding(chord),done:['Yes, finger '+t.label,i===all.length-1?'That’s all of '+chord.name+'.':'Next finger.']})),
  pick(strings,{practice:true,box:id}),
  {kind:'place',frets:HAND,title:'Build '+chord.name,text:'From memory now. Tap '+(all.length===2?'both':'all '+['','','','three','four'][all.length])+' spots.',marks:[],targets:all,where:'this chord uses it on another string.',recall:true,strum:sounding(chord),done:['That’s '+chord.name,notes.map(n=>'finger '+n.finger+' '+STRING_NAMES[n.string]).join(', ').replace(/^f/,'F')+'.']},
  pick(strings,{recall:true}),
  {kind:'show',box:id,title:'Now it needs your hands',text:id+' is ready in Guitar time. Open it from Today or Play when your guitar is nearby.'}
 ];
}
// Short rhythm lessons work silently; Guitar time is the optional hands-on application.
function changesLesson(id,facts){
 const drill=(fact,text)=>pick(fact,{practice:true,text});
 const recall=fact=>pick(fact,{recall:true});
 if(id==='count-beats')return [
  {kind:'show',title:'Find the pulse',text:'Count four evenly spaced beats. A bar is one group of four in 4/4 time.',rhythm:['1 ↓','2 ↓','3 ↓','4 ↓'],teaches:[facts[0]]},
  drill(facts[0],'Count the four beats in a bar.'),
  {kind:'show',title:'Keep counting',text:'After 4, go straight back to 1. Beat 1 starts a new bar.',rhythm:['1','2','3','4','1'],teaches:[facts[1]]},
  drill(facts[1],'After four beats the next bar begins.'),
  recall(facts[0]),recall(facts[1]),
  {kind:'show',title:'Try it anywhere',text:'Tap your foot four times, then count another bar without pausing. With your guitar, strum down once per beat.'}
 ];
 if(id==='up-strums')return [
  {kind:'show',title:'Down on the beat',text:'Move your strumming hand towards the floor on each number.',rhythm:['1 ↓','2 ↓','3 ↓','4 ↓'],teaches:[facts[0]]},
  drill(facts[0],'Follow the numbered beats.'),
  {kind:'show',title:'Up between the beats',text:'Bring your hand back up on each “and” (&). Keep counting the numbers at the same speed.',rhythm:['1 ↓','& ↑','2 ↓','& ↑','3 ↓','& ↑','4 ↓','& ↑'],teaches:[facts[1]]},
  drill(facts[1],'Say “one and two and three and four and”.'),
  recall(facts[0]),recall(facts[1]),
  {kind:'show',title:'Keep your hand loose',text:'Try the motion without a guitar. In Guitar time, start slowly on one familiar chord. A down-up pair takes one beat.'}
 ];
 if(id==='first-progression-a')return [
  {kind:'show',title:'Three chords in A',text:'A major is home. Play one bar of each chord: A, then D, then E, then back to A.',rhythm:['A','D','E','A'],teaches:facts},
  ...facts.map(f=>drill(f,'Think of the four-bar order: A → D → E → A.')),
  ...facts.map(recall),
  {kind:'show',title:'Put it together',text:'With your guitar, strum down on all four beats of each bar. Change on the next beat 1. Play slowly and keep going. The progression is waiting in Guitar time.'}
 ];
 return null;
}
export function firstLesson(id){
 const lesson=lessonById(id);if(!lesson)return null;
 if(id==='tune-up')return tuneUp(lesson.items);
 if(id==='chord-box')return chordBox(lesson.items);
 const chord=Object.values(OPEN_CHORDS).find(c=>c.lesson===id);return chord?openChord(chord.id,lesson.items):changesLesson(id,lesson.items);
}
