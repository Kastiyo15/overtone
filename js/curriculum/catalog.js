// REF-4: stable, explicit facts. IDs are durable storage keys; never reassign them.
import {OPEN_CHORDS,FINGERS,fretted} from '../guitar/chords.js';
import {tabColumns} from '../guitar/tab.js';
import {POWER_SETS} from '../guitar/power.js';
import {NEXT_CONTENT} from './next-content.js';
import {createFretboard,positionAt,buildChord,buildScale,buildKey,pitchClassName} from '../theory/index.js';
const board=createFretboard({fretCount:12});
export const NATURAL=['C','D','E','F','G','A','B'];
const chromatic=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const STRING_NAMES={6:'Low E',5:'A',4:'D',3:'G',2:'B',1:'High E'};
// The same names inside a sentence.
export const stringName=s=>STRING_NAMES[s].replace(/^(Low|High)/,w=>w.toLowerCase());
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
  prompt:openOnly?'What is the open note of string '+s+'?':'What note is at fret '+f+' on the '+stringName(s)+' string?',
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
// Units 1 to 3: facts answered by tapping one position on the neck. Appended only.
// A mark is [string, fret, label, role].
const mark=([string,fret,label,role])=>Object.freeze({string,fret,label,role});
function spotLesson(id,group,title,description,facts){
 add(id,group,title,description,facts.map(([prompt,say,explain,given,target])=>{
  const t=mark(target),answer=t.string+':'+t.fret;
  return {kind:'spot',prompt,say,explain,answer,options:[answer],given:Object.freeze(given.map(mark)),target:t};
 }));
}
const octave=(low,high,fret,note)=>['Tap the higher '+note+' on the '+stringName(high)+' string.','The octave of '+note+' is two strings thinner, two frets higher','From the '+stringName(low)+' string, move two strings towards the floor and two frets up.',[[low,fret,note,'root']],[high,fret+2,note,'note']];
spotLesson('octave-e','Fretboard','Octave shape · from the low E string','One shape links the low E string to the D string.',[octave(6,4,3,'G'),octave(6,4,5,'A'),octave(6,4,7,'B')]);
spotLesson('octave-a','Fretboard','Octave shape · from the A string','The same shape links the A string to the G string.',[octave(5,3,3,'C'),octave(5,3,5,'D'),octave(5,3,7,'E')]);
const interval=(name,role,rule,from,root,to,note)=>['Tap the '+name+' above '+root+'.','The '+name+' above '+root+' is '+note,rule,[[from[0],from[1],root,'root']],[to[0],to[1],note,role]];
const M3='Major third: next string, one fret back.',m3='Minor third: next string, two frets back.';
spotLesson('shape-thirds','Intervals','Thirds as shapes','A third sits on the next string, a little way back.',[
 interval('major third','third',M3,[6,5],'A',[5,4],'C♯'),interval('minor third','third',m3,[6,5],'A',[5,3],'C'),
 interval('major third','third',M3,[5,3],'C',[4,2],'E'),interval('minor third','third',m3,[5,5],'D',[4,3],'F')]);
const P4='Perfect fourth: next string, same fret.',P5='Perfect fifth: next string, two frets up.';
spotLesson('shape-fourths-fifths','Intervals','Fourths and fifths as shapes','The fifth is the power chord shape.',[
 interval('fourth','note',P4,[6,3],'G',[5,3],'C'),interval('fifth','fifth',P5,[6,3],'G',[5,5],'D'),
 interval('fourth','note',P4,[5,5],'D',[4,5],'G'),interval('fifth','fifth',P5,[5,3],'C',[4,5],'G')]);
const shift=' From G to B, every shape moves up one fret.';
spotLesson('shape-b-string','Intervals','Crossing to the B string','The B string is tuned differently, so shapes shift by one fret.',[
 interval('major third','third','Same fret.'+shift,[3,5],'C',[2,5],'E'),interval('minor third','third','One fret back.'+shift,[3,5],'C',[2,4],'E♭'),
 interval('fourth','note','One fret up.'+shift,[3,5],'C',[2,6],'F'),interval('fifth','fifth','Three frets up.'+shift,[3,5],'C',[2,8],'G')]);
const C1=[[3,9,'E','third'],[2,8,'G','fifth'],[1,8,'C','root']],C2=[[3,0,'G','fifth'],[2,1,'C','root'],[1,0,'E','third']];
const F2=[[3,5,'C','fifth'],[2,6,'F','root'],[1,5,'A','third']],G1=[[3,4,'B','third'],[2,3,'D','fifth'],[1,3,'G','root']];
const missing=(shape,i,name,explain)=>['Tap the '+shape[i][2]+' that completes '+name+'.',name+': '+shape[i][2]+' on the '+stringName(shape[i][0])+' string',explain,shape.filter((_,n)=>n!==i),shape[i]];
const first='First inversion: the third, E, is the lowest note.',second='Second inversion: the fifth, G, is the lowest note.';
spotLesson('triad-c-first','Triads','C major · first inversion','The same three notes, with the third at the bottom.',[missing(C1,0,'C major with E at the bottom',first),missing(C1,2,'C major with C on top',first)]);
spotLesson('triad-c-second','Triads','C major · second inversion','The same three notes, with the fifth at the bottom.',[missing(C2,0,'C major with G at the bottom',second),missing(C2,1,'C major with G at the bottom',second)]);
spotLesson('triad-cfg','Triads','C, F and G in one place','Three chords without moving your hand.',[
 missing(F2,2,'F major near fret 5','F, A and C. This is F with its fifth at the bottom.'),
 missing(F2,1,'F major near fret 5','The root, F, sits in the middle on the B string.'),
 missing(G1,0,'G major near fret 3','G, B and D. This is G with its third at the bottom.')]);
// Guitar basics: taught full screen, then played for real in Guitar time. Appended only.
const choice=(prompt,answer,options,say,explain,cue='')=>({kind:'pick',prompt,answer,options:Object.freeze(options),say,explain,cue});
const tap=([prompt,say,explain,given,target])=>{const t=mark(target);return {kind:'spot',prompt,say,explain,answer:t.string+':'+t.fret,options:[t.string+':'+t.fret],given:Object.freeze(given.map(mark)),target:t};};
const PEG=['Tighten it','Loosen it','Press harder'];
add('tune-up','Guitar basics','Tuning up','How to get every string to the right note.',[
 choice('A string sounds too low. What do you do?','Tighten it',PEG,'Tighten a string that sounds too low','A tighter string gives a higher note.'),
 choice('A string sounds too high. What do you do?','Loosen it',PEG,'Loosen a string that sounds too high','Go a little below the note, then tighten up to it, so the string stays put.'),
 tap(['Tap the fret on the low E string that matches the open A string.','Fret 5 on the low E string matches the open A string','Fret 5 is the same note as the next string played open. If they differ, one is out of tune.',[[5,0,'A','root']],[6,5,'A','note']]),
 tap(['Tap the fret on the G string that matches the open B string.','Fret 4 on the G string matches the open B string','From G to B it is fret 4. Every other pair of strings uses fret 5.',[[2,0,'B','root']],[3,4,'B','note']])]);
add('chord-box','Guitar basics','Reading a chord box','The little grid that shows any chord.',[
 choice('What does ○ above a string mean?','Play it open',['Play it open','Don’t play it','Press fret 1'],'○ means play the string open','Play the string without pressing it.'),
 choice('What does × above a string mean?','Don’t play it',['Play it open','Don’t play it','Play it twice'],'× means don’t play that string','Start your strum on the next string along.'),
 choice('What is the number on a dot?','Which finger',['Which finger','Which fret','Which string'],'The number on a dot is the finger to use','The dot’s position shows the string and the fret.'),
 choice('Which finger is number 1?','Index',['Thumb','Index','Middle','Ring'],'Finger 1 is your index finger','1 index, 2 middle, 3 ring, 4 little.')]);
function addOpenChord(c){
 const notes=fretted(c).map(n=>[n.string,n.fret,String(n.finger),'note']),muted=c.frets.flatMap((f,i)=>f===null?[stringName(6-i)]:[]),first=STRING_NAMES[6-c.frets.findIndex(f=>f!==null)]+' string';
 add(c.lesson,'Guitar basics',c.name+' · '+c.id,'An open chord you can strum.',[
  ...notes.map((n,i)=>tap(['Tap the spot for finger '+n[2]+' in '+c.name+'.',c.name+': finger '+n[2]+' on the '+stringName(n[0])+' string, fret '+n[1],'Finger '+n[2]+' is your '+FINGERS[n[2]]+' finger.',notes.filter((_,j)=>j!==i),n])),
  choice('Where does your strum start for '+c.name+'?',first,['Low E string','A string','D string'],c.name+': strum from the '+first.replace(/^Low/,'low'),!muted.length?'All six strings belong to this chord.':'Leave out the '+muted.join(' and ')+' '+(muted.length===1?'string.':'strings.'))]);
}
// Preserve the exact order of the existing open-chord facts before appending another batch.
for(const id of ['Em','Am','D','A','E'])addOpenChord(OPEN_CHORDS[id]);
// First changes: rhythm and a first four-bar progression, after the open chord facts.
add('count-beats','Guitar basics','Counting beats','Keep four even beats in each bar.',[
 choice('How many beats are in a bar of 4/4?','4',['2','3','4','8'],'A bar of 4/4 has four beats','Count 1, 2, 3, 4, then start at 1 again.'),
 choice('What comes after beat 4 in 4/4?','1',['1','2','4','5'],'After beat 4, return to beat 1','Beat 1 begins the next bar. Keep the same steady pulse.')
]);
add('up-strums','Guitar basics','Up strums','Keep your strumming hand moving between beats.',[
 choice('When playing eighth notes, which direction is the numbered beat?','Down',['Down','Up'],'Strum down on each numbered beat','Down on 1, 2, 3, 4; your hand comes back up between them.'),
 choice('When do you strum up in a down-up pattern?','On the &',['On the number','On the &','Only on beat 4'],'Strum up on the & between beats','Count 1 & 2 & 3 & 4 &. The up stroke lands halfway between two numbered beats.')
]);
add('first-progression-a','Guitar basics','Your first progression · A, D, E','Play four bars: A, D, E, A.',[
 choice('Which chord follows the first A in your A progression?','D',['A','D','E'],'D follows the first A','Play A for four beats, then D for four.'),
 choice('Which chord comes after D in your A progression?','E',['A','D','E'],'E follows D','The four-bar order is A, D, E, A.'),
 choice('Which chord finishes your A progression?','A',['A','D','E'],'The progression finishes on A','A major is home. Returning to A resolves the phrase.')
]);
// Unit 3: append after every v1.11.0 fact; the Path order is independent of this durable catalog.
for(const id of ['C','G','Dm'])addOpenChord(OPEN_CHORDS[id]);
const tabPick=(cols,...args)=>({...choice(...args),tab:tabColumns(cols)});
const tabSpot=(s,f)=>({...tap(['Which string and fret does this tab show?','Tab: '+stringName(s)+' string, '+(f===0?'open':'fret '+f),'The line tells you the string; the number tells you the fret.',[],[s,f,nameAt(s,f),'note']]),tab:tabColumns([[[s,f]]])});
add('reading-tab','Guitar basics','Reading tab','Read the six lines and find each written fret.',[
 tabPick([], 'Which string is the top line of guitar tab?','High E',['High E','Low E','A'],'The top tab line is high E','The thinnest string is on top; the thick low E string is at the bottom.'),
 tabPick([[[4,0]]], 'What does a 0 on a tab line mean?','Play it open',['Play it open','Skip the string','Fret 1'],'A 0 means play the string open','The number shows the fret, not your finger. Zero needs no fretting finger.'),
 tabPick([[[4,0]],[[2,1]],[[3,2]]], 'Which way do you read guitar tab?','Left to right',['Left to right','Right to left','Bottom to top'],'Read tab from left to right','Each new column comes after the last. Tab alone may not specify note duration.'),
 tabPick([[[3,0],[2,1]]], 'What do numbers stacked in one tab column mean?','Play together',['Play together','Play one by one','Skip them'],'Stacked notes sound together','Notes written at the same horizontal position are played together.'),
 tabSpot(2,3),tabSpot(6,3)
]);
add('common-strum','Guitar basics','A common strum pattern','Six strums in one bar: keep moving on the two silent strokes.',[
 choice('In the six-strum pattern, which stroke comes on the & after beat 1?','Miss the strings',['Miss the strings','Strum up','Strum down'],'Move up without striking after beat 1','The pattern is down, air, down, up, air, up, down, up.'),
 choice('In the six-strum pattern, what happens on beat 3?','Miss the strings',['Miss the strings','Strum up','Strum down'],'Move down without striking on beat 3','Let the chord ring. Your hand still moves down on beat 3, then strum up on the &.'),
 choice('What should your strumming hand do on an air stroke?','Keep moving',['Keep moving','Stop moving','Change tempo'],'Keep moving on every half-beat','Miss the strings but keep the same down-up motion so your pulse stays steady.')
]);
add('first-progression-g','Guitar basics','Four chords without stopping','Loop G, D, Em and C, one bar each.',[
 choice('Which chord follows G in your G progression?','D',['G','D','Em','C'],'D follows G','The first two bars are G and D.'),
 choice('Which chord comes after D in your G progression?','Em',['G','D','Em','C'],'Em follows D','The third bar is E minor.'),
 choice('Which chord comes last, after Em, in your G progression?','C',['G','D','Em','C'],'C follows Em','The fourth bar is C. Start the next loop on G.'),
 choice('If a chord change is late, what should you do?','Keep the beat',['Keep the beat','Restart the bar','Speed up'],'Keep counting even if a change is late','Stay with the pulse and rejoin the rhythm as soon as you can. Slow down on the next attempt.')
]);
// Batch 4: append power-chord facts after every v1.12.0 fact.
const powerFact=(chord,i)=>{
 const target=chord.marks[i],given=i?[chord.marks[0]]:[],tuple=m=>[m.string,m.fret,m.label,m.role];
 return tap(['Tap the '+target.role+' of '+chord.id+(i?' on the next thinner string.':' on the '+stringName(target.string)+' string.'),chord.id+': the '+target.role+', '+target.label+', is on the '+stringName(target.string)+' string, fret '+target.fret,i?'The fifth is one string thinner and two frets higher than the root.':'The root gives the chord its name. Use your index finger.',given.map(tuple),tuple(target)]);
};
for(const [id,shapes] of Object.entries(POWER_SETS)){
 const low=id==='power-low-e';
 const concept=low?choice('Which two tones make a basic power chord?','Root and fifth',['Root and fifth','Root and third','Third and fifth'],'A power chord is root and fifth','There is no third, so this two-note shape is neither major nor minor.')
 :choice('Which two strings sound in the A-string power chord shape?','A and D',['Low E and A','A and D','D and G'],'An A-string power chord uses A and D','Strike only those two strings. The low E and the thinner strings stay quiet.');
 add(id,'Fretboard',low?'Power chords · low E string':'Power chords · A string','Move the same two-note shape along the neck.',[concept,...shapes.flatMap(c=>[powerFact(c,0),powerFact(c,1)])]);
}
// Batches 5–6: only append, preserving all earlier entries and their ordering.
for(const l of NEXT_CONTENT)add(l.id,l.group,l.title,l.description,l.facts.map(x=>x.fact));
export const LESSONS=Object.freeze(lessons);
// Facts that are shown but never asked: open string names (the neck labels them), strumming directions
// and the order of the app's own progressions. Their IDs stay, so saved and synced progress is unchanged.
const ids=(lesson,count)=>lessons.find(l=>l.id===lesson).items.slice(0,count);
export const RETIRED=new Set(['open-low','open-high','up-strums','first-progression-a','common-strum'].flatMap(l=>ids(l)).concat(ids('first-progression-g',3)));
// The saved stage at which a fact counts as learned: seeing it is enough when it is never asked.
export const needed=id=>RETIRED.has(id)?1:3;
export const ITEMS=Object.freeze(items);
export const GROUPS=Object.freeze([...new Set(LESSONS.map(l=>l.group))]);
export const lessonById=id=>LESSONS.find(l=>l.id===id)||null;
export function showNote(s){return String(s).replaceAll('#','♯').replace(/([A-G])b/g,'$1♭').replace(/\bb(?=\d)/g,'♭');}
export const noteAt=nameAt;
