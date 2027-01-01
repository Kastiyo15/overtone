// REF-4: stable, explicit facts. IDs are durable storage keys; never reassign them.
import {createFretboard,positionAt,buildChord,buildScale,buildKey,pitchClassName} from '../theory/index.js';
const board=createFretboard({fretCount:12});
export const NATURAL=['C','D','E','F','G','A','B'];
const chromatic=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const STRING_NAMES={6:'Low E',5:'A',4:'D',3:'G',2:'B',1:'High E'};
const lessons=[],items={};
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
const fact=(prompt,answer,options,explain)=>({kind:'fact',prompt,answer,options,explain});
add('distances','Intervals','Fret distances','One fret is one semitone. Learn a few intervals before building chords.',[
 fact('How many frets are in a whole tone?','2',['1','2','3','4'],'A whole tone equals two semitones or two frets on the same string.'),
 fact('How many semitones make a minor third?','3',['2','3','4','5'],'A minor third is three semitones above the root.'),
 fact('How many semitones make a major third?','4',['2','3','4','5'],'A major third is four semitones above the root.'),
 fact('How many semitones make a perfect fifth?','7',['5','6','7','8'],'A perfect fifth is seven semitones above the root.'),
 fact('How many frets make an octave?','12',['7','10','12','14'],'An octave repeats the pitch class 12 semitones higher.')
],{kind:'sequence',labels:['0','2','3','4','7','12'],caption:'Semitones from the root'});
function chordLesson(root,quality){
 const chord=buildChord(root,quality),name=root+' '+quality,notes=chord.notes.map(n=>n.spelling),formula=quality==='major'?'1 · 3 · 5':'1 · ♭3 · 5';
 add('triad-'+root.toLowerCase()+'-'+quality,'Triads',name+' triad','Build the chord from its root, third and fifth.',[1,2].map(i=>fact('What is the '+(i===1?'third':'fifth')+' of '+name+'?',notes[i],chromatic.concat(notes.filter(n=>!chromatic.includes(n))),name+' = '+notes.join(' – ')+'. '+formula+'.')),{kind:'sequence',labels:notes,caption:formula});
}
chordLesson('C','major');chordLesson('A','minor');chordLesson('G','major');chordLesson('D','minor');chordLesson('F','major');
function scaleLesson(root,quality,indices,id,title){
 const sc=buildScale(root,quality),notes=sc.notes.map(n=>n.spelling),name=root+' '+sc.name.toLowerCase();
 add(id,'Scales',title,'Learn the notes in small groups and connect their scale-degree positions.',indices.map(i=>fact('Which note is degree '+sc.tones[i].label+' of '+name+'?',notes[i],chromatic.concat(notes.filter(n=>!chromatic.includes(n))),name+' = '+notes.join(' – ')+'. Degree '+sc.tones[i].label+' is '+notes[i]+'.')),{kind:'sequence',labels:notes,caption:name+' · degrees 1–'+notes.length});
}
scaleLesson('C','major',[1,2,3],'c-scale-1','C major scale · degrees 2–4');
scaleLesson('C','major',[4,5,6],'c-scale-2','C major scale · degrees 5–7');
scaleLesson('G','major',[1,2,3,4],'g-scale-1','G major scale · first half');
scaleLesson('G','major',[5,6],'g-scale-2','G major scale · F♯');
scaleLesson('A','natural-minor',[1,2,3],'am-scale-1','A natural minor · first half');
scaleLesson('A','natural-minor',[4,5,6],'am-scale-2','A natural minor · second half');
function keyLesson(root,degrees,id,title){
 const chords=buildKey(root,'major').triads,labels=chords.map(c=>c.symbol);
 add(id,'Keys',title,'Stack every other note from the scale. Match the Roman numeral to its chord.',degrees.map(i=>fact('Which chord is '+chords[i].roman+' in '+root+' major?',chords[i].symbol,labels,chords[i].roman+' = '+chords[i].symbol+' ('+chords[i].notes.map(n=>n.spelling).join(' – ')+').')),{kind:'sequence',labels:degrees.map(i=>chords[i].roman+' '+chords[i].symbol),caption:root+' major · selected diatonic chords'});
}
keyLesson('C',[0,3,4],'c-key-primary','C major · I, IV, V');
keyLesson('C',[1,2,5,6],'c-key-other','C major · remaining chords');
keyLesson('G',[0,3,4],'g-key-primary','G major · I, IV, V');
export const LESSONS=Object.freeze(lessons);
export const ITEMS=Object.freeze(items);
export const GROUPS=Object.freeze([...new Set(LESSONS.map(l=>l.group))]);
export const lessonById=id=>LESSONS.find(l=>l.id===id)||null;
export function showNote(s){return String(s).replaceAll('#','♯').replace(/([A-G])b/g,'$1♭');}
export const noteAt=nameAt;
