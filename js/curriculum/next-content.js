// Append-only guided content. Each fact owns a teaching screen, a guided tap/choice
// and a later recall; the same fact is used in cards and spaced review.
import {SOLO_BOXES,SOLO_FRETS,SOLO_IDS,SOLO_LINK} from '../guitar/solo.js';
import {cagedShapes,arpeggioPaths,buildChord,buildScale,createFretboard,positionAt} from '../theory/index.js';
const names={6:'low E',5:'A',4:'D',3:'G',2:'B',1:'high E'};
const pretty=s=>String(s).replaceAll('#','♯').replace(/([A-G])b/g,'$1♭');
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
const board=createFretboard({fretCount:12});
const lessons=[];
const add=(id,group,title,description,facts,use=null)=>lessons.push({id,group,title,description,facts,use});
const view=(title,text,marks=[],frets=null)=>({title,text,marks,frets:frets|| (marks.length?range(Math.min(...marks.map(m=>m.fret)),Math.max(...marks.map(m=>m.fret))):null)});
const pick=(diagram,prompt,answer,options,say,explain)=>({diagram,fact:{kind:'pick',prompt,answer,options,say,explain,cue:''}});
function spot(diagram,target,what,given=[],explain='Find the note on the named string.'){
 return {diagram,fact:{kind:'spot',prompt:'Tap '+what+' on the '+names[target.string]+' string.',say:what+': '+names[target.string]+' string, fret '+target.fret,explain,answer:target.string+':'+target.fret,options:[target.string+':'+target.fret],given,target}};
}
const at=(marks,s,f)=>{const m=marks.find(m=>m.string===s&&m.fret===f);if(!m)throw Error('Missing taught position');return m;};
for(const [i,box] of SOLO_BOXES.entries()){
 for(const [j,strings] of [[6,5,4],[3,2,1]].entries()){
  const marks=box.filter(m=>strings.includes(m.string)),frets=SOLO_FRETS[i],label='Box '+(i+1),part=j?'high strings':'low strings';
  const diagram={...view(label+' · '+part,(i?'Same five notes: A, C, D, E and G. Box 2 sits further up the neck. ':'A minor pentatonic has five notes: A, C, D, E and G. ')+'Two notes on each string. Citron marks A, the root.',marks,frets),listen:'sequence'};
  const targets=marks.filter((_,k)=>[0,3,4,5].includes(k));
  add(SOLO_IDS[i*2+j],'Scales',label+' · '+part,'Learn two notes on each of three strings.',targets.map(m=>spot(diagram,m,m.role==='root'?'the root A':pretty(m.label),[],label+': '+pretty(m.label)+' is at fret '+m.fret+' on this string.')),view('Put the six notes together','Tap all six positions from memory. On guitar, pick one note at a time.',marks,frets));
 }
}
const joinView=view('The boxes overlap','The higher-fret note on each string in box 1 is also the lower-fret note in box 2. Move your hand along the neck, not to a different scale.',SOLO_LINK,SOLO_FRETS[2]);
add('solo-connect','Scales','Connect the boxes','Move from box 1 into box 2, then land on A.',[
 pick(joinView,'What do boxes 1 and 2 share?','One note per string',['One note per string','No notes','Only open strings'],'They share one note on each string','Both boxes contain A, C, D, E and G in different positions.'),
 spot(joinView,at(SOLO_LINK,3,7),'the shared D',[],'D at fret 7 is in both boxes.'),
 spot(joinView,at(SOLO_LINK,2,10),'the higher A root',[],'A at B-string fret 10 is the root in box 2.'),
 pick(view('Make a short phrase','Play two or three notes, pause, then answer with a few more. Ending on A often feels settled.',SOLO_LINK,SOLO_FRETS[2]),'Which note is home over an A-minor backing beat?','A',['C','G','A','D'],'A is home over A minor','Try a few notes, leave space, and end a phrase on A.')
],view('Your first solo','Guitar time offers guided notes, then room to improvise over a simple beat with an A pedal. You can finish this lesson silently.',SOLO_LINK,SOLO_FRETS[2]));

// CAGED: five G-major voicings, all within the first 12 frets. Shapes describe
// sounding notes, not mandatory full-chord fingerings.
function chordMarks(root,quality,locations){
 const chord=buildChord(root,quality);
 return locations.map(p=>{const tone=chord.tones.find(t=>t.note.pitchClass===p.pitchClass);if(!tone)throw Error('Out-of-chord position');return {string:p.string,fret:p.fret,label:pretty(tone.note.spelling),role:({1:'root',3:'third',5:'fifth'})[tone.degree]||'note'};});
}
const gForms=cagedShapes('G',12),form=name=>gForms.find(s=>s.form===name);
const formView=name=>{const m=chordMarks('G','major',form(name).locations);return {...view(name+' form of G','The '+name+' open-chord outline moved to G. Every sounding note is G, B or D. Find the root(s) in citron. This is a note map; it need not all be fingered at once.',m),listen:'chord'};};
const rootIn=(m,string)=>m.marks.find(x=>x.role==='root'&&x.string===string);
add('caged-ge','Triads','CAGED · G and E forms','Connect familiar major-chord outlines to the same root.',[
 spot(formView('G'),rootIn(formView('G'),6),'the G root',[],'G-form G is the familiar open G chord.'),
 spot(formView('E'),rootIn(formView('E'),6),'the G root',[],'An E form moved up three frets sounds G major.'),
 pick(formView('E'),'What changes when you move a major chord shape?','Its root and notes',['Its root and notes','Its major quality','Its number of chord tones'],'A movable shape keeps its quality','The same relative intervals create another major chord.')
]);
add('caged-dca','Triads','CAGED · D, C and A forms','Find the three remaining G-major outlines higher up.',[
 ...[['D',4],['C',5],['A',5]].map(([n,s])=>spot(formView(n),rootIn(formView(n),s),'the G root',[],'The '+n+' form is another location for G major.')),
 pick(view('Five connected forms','Starting at G form, the order up the neck is G, E, D, C, A, then G again.'),'Which form follows D as you move up the neck?','C',['A','C','E','G'],'D connects to C','CAGED is a repeating cycle: C, A, G, E, D.')
]);
function voicing(root,quality,frets,title,text){return {...view(title,text,chordMarks(root,quality,frets.flatMap((f,i)=>f===null?[]:[positionAt(board,6-i,f)]))),listen:'chord'};}
const fBar=voicing('F','major',[1,3,3,2,1,1],'F major · E-form barre','Index lies across fret 1; middle on G2, ring on A3, little on D3. Strum all six strings. Start softly and stop if your hand hurts.');
const bmBar=voicing('B','minor',[null,2,4,4,3,2],'B minor · A-minor form','Index across strings 5–1 at fret 2; middle on B3, ring on D4, little on G4. Skip low E.');
add('barre-e','Guitar basics','Barre chords · E form','Use your index finger in place of the nut.',[
 spot(fBar,at(fBar.marks,6,1),'the F root',[],'The thick-string root names this E-form chord.'),
 pick(fBar,'Which fret does your index barre for F major?','1',['1','2','3'],'Barre fret 1','Keep your index just behind the fret and relax between attempts.'),
 pick(fBar,'Which strings do you strum in this F major shape?','All six',['All six','A to high E','D to high E'],'All six strings sound','F major contains F, A and C.')
],fBar);
add('barre-a','Guitar basics','Barre chords · A minor form','Move a familiar A-minor chord to B minor.',[
 spot(bmBar,at(bmBar.marks,5,2),'the B root',[],'The root is on A-string fret 2.'),
 pick(bmBar,'Which string do you leave out of B minor?','Low E',['Low E','A','High E'],'Leave out low E','Strum from the A string, where the root sits.'),
 pick(bmBar,'What quality is this movable A-minor shape?','Minor',['Major','Minor','Power chord'],'It stays minor','The minor third is D, three semitones from B.')
],bmBar);
for(const [root,quality,low] of [['C','major',5],['A','minor',6]]){
 const route=arpeggioPaths(root,quality,1,12).find(r=>r.locations[0].string===low&&r.locations[0].fret===(root==='C'?3:5));
 const marks=chordMarks(root,quality,route.locations),d={...view(root+' '+quality+' arpeggio','Pick the chord notes separately, from the root up to its octave: '+marks.map(m=>m.label).join(' → ')+'.',marks),listen:'sequence'};
 add('arp-'+root.toLowerCase(),'Triads',root+' '+quality+' arpeggio','Play the chord tones one after another.',[
  pick(d,'What is an arpeggio?','Chord tones played separately',['Chord tones played separately','All scale notes together','Only the root'],'An arpeggio separates the chord tones','The notes are the same as the chord, but play one at a time.'),
  spot(d,marks[1],'the '+marks[1].label+' third',[],'The third gives the chord its '+quality+' quality.'),
  spot(d,marks[2],'the '+marks[2].label+' fifth',[],'Skip the missing scale notes to reach the fifth.')
 ],d);
}
// Sevenths: compact, playable open-chord examples. Root, third, fifth and
// seventh labels are derived from the same chord engine used elsewhere.
for(const [id,root,quality,frets,rule,fingering] of [
 ['seventh-major','C','major7',[null,3,2,0,0,0],'a major seventh, 11 semitones above C','Start from open C and lift your index to let B ring open.'],
 ['seventh-minor','A','minor7',[null,0,2,0,1,0],'a minor seventh, 10 semitones above A','Start from open Am and lift the finger on G to let G ring open.'],
 ['seventh-dominant','G','dominant7',[3,2,0,0,0,1],'a minor seventh, 10 semitones above G','Use low E3, A2 and high E1; let D, G and B ring open.']
]){
 const chord=buildChord(root,quality),seventh=pretty(chord.notes[3].spelling),d=voicing(root,quality,frets,chord.symbol,'Add '+seventh+', '+rule+'. The four distinct notes are '+chord.notes.map(n=>pretty(n.spelling)).join(', ')+'. '+fingering);
 add(id,'Triads',chord.symbol+' · seventh chord','Add a seventh to a triad and find it on the neck.',[
  pick(d,'Which extra note turns '+root+(quality==='minor7'?' minor':' major')+' into '+chord.symbol+'?',seventh,[...new Set([seventh,...chord.notes.slice(0,3).map(n=>pretty(n.spelling))])],chord.symbol+' adds '+seventh,'The seventh is '+rule+'.'),
  spot(d,d.marks.find(m=>m.label===seventh),'the seventh '+seventh,[],'This voicing contains '+seventh+' as its seventh.'),
  pick(d,'Which formula describes '+chord.symbol+'?',quality==='major7'?'Major triad + major 7th':quality==='minor7'?'Minor triad + minor 7th':'Major triad + minor 7th',['Major triad + major 7th','Minor triad + minor 7th','Major triad + minor 7th'],chord.symbol+' has four distinct notes','They are root, third, fifth and seventh. '+seventh+' is '+rule+'.')
 ],d);
}
// Relative modes of C major: one octave in a compact shape, with a new tonal centre. Show absolute scale spellings and characteristic degrees.
const modal=[
 ['C','ionian','Ionian','major scale','E','Which mode is the ordinary major scale?','Ionian is the major scale.'],
 ['D','dorian','Dorian','natural sixth','B','Which minor-type mode has a natural sixth?','Dorian has a minor third and natural sixth.'],
 ['E','phrygian','Phrygian','flat second','F','Which minor-type mode has a flat second?','Phrygian has a minor third and flat second.'],
 ['F','lydian','Lydian','sharp fourth','B','Which major-type mode has a sharp fourth?','Lydian has a major third and sharp fourth.'],
 ['G','mixolydian','Mixolydian','flat seventh','F','Which major-type mode has a flat seventh?','Mixolydian has a major third and flat seventh.'],
 ['A','aeolian','Aeolian','natural minor scale','C','Which mode is the natural minor scale?','Aeolian is the natural minor scale.'],
 ['B','locrian','Locrian','flat fifth','F','Which mode has a flat second and a flat fifth?','Locrian has a minor third, flat second and flat fifth.']
];
function modeLesson([root,id,title,character,expected,prompt,explanation]){
 const scale=buildScale(root,id),start=({C:[5,3],D:[5,5],E:[6,0],F:[6,1],G:[6,3],A:[6,5],B:[5,2]})[root],r=positionAt(board,...start);
 // Use nearby pitches rather than an impractical octave on one string.
 const marks=[...scale.tones.map(t=>({midi:r.midi+t.semitones,label:pretty(t.note.spelling),role:t.semitones===0?'root':'note'})),{midi:r.midi+12,label:root,role:'root'}].map(t=>{
  const p=board.strings.flatMap(s=>s.positions).filter(p=>p.midi===t.midi&&p.fret>=Math.max(0,start[1]-1)&&p.fret<=start[1]+3&&p.string<=start[0]).sort((a,b)=>b.string-a.string)[0];if(!p)throw Error('Missing modal note '+title);return {string:p.string,fret:p.fret,label:t.label,role:t.role};
 });
 const d={...view(root+' '+title,'The same notes as C major, but '+root+' is home. '+explanation+' Notes: '+scale.notes.map(n=>pretty(n.spelling)).join(', ')+'. Pick up and back, then pause on '+root+'.',marks),listen:'sequence'};
 const target=marks.find(m=>m.label===expected);
 return [pick(d,prompt,title,[title,...['Ionian','Dorian','Phrygian','Lydian','Mixolydian','Aeolian','Locrian'].filter(n=>n!==title).slice(0,3)],explanation,explanation+' '+root+' is home in this example.'),
  spot(d,target,'the '+(id==='ionian'?'major third':id==='aeolian'?'minor third':character)+' ('+target.label+')',[],'In '+root+' '+title+' this note is '+target.label+'.')];
}
for(const [id,title,indices] of [['modes-home','Modes · Ionian and Aeolian',[0,5]],['modes-colour','Modes · Dorian and Mixolydian',[1,4]],['modes-bright-dark','Modes · Lydian and Phrygian',[3,2]],['modes-locrian','Modes · Locrian',[6]]]){
 add(id,'Scales',title,'Hear or imagine a new tonal centre within the same notes.',indices.flatMap(i=>modeLesson(modal[i])));
}
export const NEXT_CONTENT=Object.freeze(lessons);
export const ADVANCED_IDS=Object.freeze(lessons.slice(SOLO_IDS.length).map(l=>l.id));
