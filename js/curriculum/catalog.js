// REF-4: stable, explicit facts. IDs are durable storage keys; never reassign them.
import {createFretboard,positionAt,buildChord,buildScale,buildKey,pitchClassName} from '../theory/index.js';
const board=createFretboard({fretCount:12});
export const NATURAL=['C','D','E','F','G','A','B'];
const chromatic=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const STRING_NAMES={6:'Low E',5:'A',4:'D',3:'G',2:'B',1:'High E'};
const lessons=[],items={};
// Offer one spelling per pitch: a wrong-looking twin (A# beside Bb) tests notation, not the chord or scale.
const letterPitch={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const pitchOf=n=>(letterPitch[n[0]]+(n[1]==='#'?1:n[1]==='b'?11:0))%12;
const noteOptions=notes=>{const spelled=new Map(notes.map(n=>[pitchOf(n),n]));return chromatic.map(n=>spelled.get(pitchOf(n))??n);};
const flatReason=(note,rule)=>note[1]==='b'?' It is written '+note+', not '+chromatic[pitchOf(note)]+', because '+rule+'.':'';
const nameAt=(s,f)=>pitchClassName(positionAt(board,s,f).pitchClass);
function add(id,group,title,description,facts,diagram=null){
 if(!facts.length||lessons.some(l=>l.id===id))throw Error('Invalid curriculum lesson');
 const lesson={id,group,title,description,diagram,items:facts.map((fact,index)=>{
  const key=id+':'+index;if(items[key])throw Error('Duplicate curriculum item');
  const item={...fact,id:key,lesson:id};items[key]=Object.freeze(item);return key;
 })};lessons.push(Object.freeze(lesson));
}
function fretFact(s,f,openOnly=false){
 const note=nameAt(s,f),natural=NATURAL.includes(note),label=STRING_NAMES[s]+' string';
 return {kind:'fret',string:s,fret:f,answer:note,options:natural?NATURAL:chromatic,openOnly,
  prompt:openOnly?'What is the open note of string '+s+'?':'What note is at fret '+f+' on the '+label+'?',
  explain:label+' · '+(f===0?'open':('fret '+f))+' = '+note+'.'+(f===12?' The 12th fret repeats the open-string note one octave higher.':f===0?'':' Each fret raises the pitch by one semitone.')};
}
add('open-low','Fretboard','Open strings · low three','Start with the three lower-pitched strings: E, A and D.',[6,5,4].map(s=>fretFact(s,0,true)),{kind:'open',strings:[6,5,4]});
add('open-high','Fretboard','Open strings · high three','The remaining open strings are G, B and E. The two E strings are two octaves apart.',[3,2,1].map(s=>fretFact(s,0,true)),{kind:'open',strings:[3,2,1]});
for(const s of [6,5,4,3,2,1]){
 const naturalFrets=Array.from({length:13},(_,f)=>f).filter(f=>NATURAL.includes(nameAt(s,f)));
 const landmarks=[0,...[3,5,7].filter(f=>naturalFrets.includes(f)),12];
 const remaining=naturalFrets.filter(f=>!landmarks.includes(f));
 add('string-'+s+'-landmarks','Fretboard',STRING_NAMES[s]+' string · landmarks','Learn the anchor notes first, then find them by memory.',landmarks.filter(f=>f!==0).map(f=>fretFact(s,f)),{kind:'string',string:s,frets:landmarks});
 add('string-'+s+'-naturals','Fretboard',STRING_NAMES[s]+' string · fill the gaps','Connect the remaining natural notes between your landmarks.',remaining.map(f=>fretFact(s,f)),{kind:'string',string:s,frets:naturalFrets});
}
// A small, transferable accidental unit instead of testing all 12 notes immediately.
for(const s of [6,5]){const frets=Array.from({length:12},(_,f)=>f).filter(f=>!NATURAL.includes(nameAt(s,f)));add('string-'+s+'-sharps','Fretboard',STRING_NAMES[s]+' string · sharps','A sharp is one semitone above its natural note. F♯ and G♭ name the same pitch in standard equal temperament.',frets.map(f=>fretFact(s,f)),{kind:'string',string:s,frets:[0,...frets,12]});}
const fact=(prompt,answer,options,explain,visual=null)=>({kind:'fact',prompt,answer,options,explain,visual});
add('distances','Intervals','Fret distances','One fret is one semitone. Learn a few intervals before building chords.',[
 fact('How many frets are in a whole tone?','2',['1','2','3','4'],'A whole tone equals two semitones or two frets on the same string.'),
 fact('How many semitones make a minor third?','3',['2','3','4','5'],'A minor third is three semitones above the root.'),
 fact('How many semitones make a major third?','4',['2','3','4','5'],'A major third is four semitones above the root.'),
 fact('How many semitones make a perfect fifth?','7',['5','6','7','8'],'A perfect fifth is seven semitones above the root.'),
 fact('How many frets make an octave?','12',['7','10','12','14'],'An octave repeats the pitch class 12 semitones higher.')
],{kind:'sequence',labels:['0','2','3','4','7','12'],caption:'Semitones from the root'});
function chordLesson(root,quality){
 const chord=buildChord(root,quality),name=root+' '+quality,notes=chord.notes.map(n=>n.spelling),formula=quality==='major'?'1 · 3 · 5':'1 · ♭3 · 5';
 add('triad-'+root.toLowerCase()+'-'+quality,'Triads',name+' triad','Build the chord from its root, third and fifth.',[1,2].map(i=>fact('What is the '+(i===1?'third':'fifth')+' of '+name+'?',notes[i],noteOptions(notes),name+' = '+notes.join(' – ')+'. '+formula+'.'+flatReason(notes[i],'a triad skips one letter between each note'),{kind:'triad',labels:chord.tones.map(t=>t.label),notes,target:i})),{kind:'sequence',labels:notes,caption:formula});
}
chordLesson('C','major');chordLesson('A','minor');chordLesson('G','major');chordLesson('D','minor');chordLesson('F','major');
function scaleLesson(root,quality,indices,id,title){
 const sc=buildScale(root,quality),notes=sc.notes.map(n=>n.spelling),name=root+' '+sc.name.toLowerCase();
 add(id,'Scales',title,'Learn the notes in small groups and connect their scale-degree positions.',indices.map(i=>fact('Which note is degree '+sc.tones[i].label+' of '+name+'?',notes[i],noteOptions(notes),name+' = '+notes.join(' – ')+'. Degree '+sc.tones[i].label+' is '+notes[i]+'.'+flatReason(notes[i],notes.length===7?'a seven-note scale uses each letter once':'of its place in the scale'),{kind:'scale',labels:sc.tones.map(t=>t.label),notes,target:i,steps:sc.tones.map(t=>t.semitones)})),{kind:'sequence',labels:notes,caption:name+' · scale degrees '+sc.tones.map(t=>t.label).join(', ')});
}
scaleLesson('C','major',[1,2,3],'c-scale-1','C major scale · degrees 2–4');
scaleLesson('C','major',[4,5,6],'c-scale-2','C major scale · degrees 5–7');
scaleLesson('G','major',[1,2,3,4],'g-scale-1','G major scale · first half');
scaleLesson('G','major',[5,6],'g-scale-2','G major scale · F♯');
scaleLesson('A','natural-minor',[1,2,3],'am-scale-1','A natural minor · first half');
scaleLesson('A','natural-minor',[4,5,6],'am-scale-2','A natural minor · second half');
function keyLesson(root,degrees,id,title){
 const chords=buildKey(root,'major').triads,labels=chords.map(c=>c.symbol);
 add(id,'Keys',title,'Stack every other note from the scale. Match the Roman numeral to its chord.',degrees.map(i=>fact('Which chord is '+chords[i].roman+' in '+root+' major?',chords[i].symbol,labels,chords[i].roman+' = '+chords[i].symbol+' ('+chords[i].notes.map(n=>n.spelling).join(' – ')+').',{kind:'key',labels:chords.map(c=>c.roman),notes:labels,target:i})),{kind:'sequence',labels:degrees.map(i=>chords[i].roman+' '+chords[i].symbol),caption:root+' major · selected diatonic chords'});
}
keyLesson('C',[0,3,4],'c-key-primary','C major · I, IV, V');
keyLesson('C',[1,2,5,6],'c-key-other','C major · remaining chords');
keyLesson('G',[0,3,4],'g-key-primary','G major · I, IV, V');
// REF-5 extensions: retain the exact original fact IDs and append new lessons.
for(const s of [4,3,2,1]){
 const frets=Array.from({length:12},(_,f)=>f).filter(f=>!NATURAL.includes(nameAt(s,f)));
 add('string-'+s+'-sharps','Fretboard',STRING_NAMES[s]+' string · sharps','Connect each accidental to the natural note one fret below it.',frets.map(f=>fretFact(s,f)),{kind:'string',string:s,frets:[0,...frets,12]});
}
for(const [root,quality] of [['D','major'],['E','major'],['A','major'],['B','minor'],['E','minor'],['G','minor'],['B','diminished']]){
 if(quality==='diminished'){
  const c=buildChord(root,quality),notes=c.notes.map(n=>n.spelling);
  add('triad-b-diminished','Triads','B diminished triad','A diminished fifth is six semitones from the root.',[1,2].map(i=>fact('What is the '+(i===1?'minor third':'diminished fifth')+' of B diminished?',notes[i],chromatic,'B diminished = '+notes.join(' – ')+'. Formula 1 · ♭3 · ♭5.',{kind:'triad',labels:c.tones.map(t=>t.label),notes,target:i})),{kind:'sequence',labels:notes,caption:'1 · ♭3 · ♭5'});
 }else chordLesson(root,quality);
}
for(const [root,quality,prefix,title] of [['D','major','d-scale','D major'],['F','major','f-scale','F major'],['E','natural-minor','em-scale','E natural minor'],['A','minor-pentatonic','am-penta','A minor pentatonic'],['C','major-pentatonic','c-penta','C major pentatonic']]){
 const total=buildScale(root,quality).tones.length;
 scaleLesson(root,quality,[1,2],prefix+'-1',title+' · first notes');
 scaleLesson(root,quality,Array.from({length:total-3},(_,i)=>i+3),prefix+'-2',title+' · remaining notes');
}
keyLesson('G',[1,2,5,6],'g-key-other','G major · remaining chords');
keyLesson('D',[0,3,4],'d-key-primary','D major · I, IV, V');
keyLesson('D',[1,2,5,6],'d-key-other','D major · remaining chords');
keyLesson('F',[0,3,4],'f-key-primary','F major · I, IV, V');
keyLesson('F',[1,2,5,6],'f-key-other','F major · remaining chords');
export const LESSONS=Object.freeze(lessons);
export const ITEMS=Object.freeze(items);
export const GROUPS=Object.freeze([...new Set(LESSONS.map(l=>l.group))]);
export const lessonById=id=>LESSONS.find(l=>l.id===id)||null;
export function showNote(s){return String(s).replaceAll('#','♯').replace(/([A-G])b/g,'$1♭');}
export const noteAt=nameAt;
