import test from 'node:test';
import assert from 'node:assert/strict';
import * as t from '../js/theory/index.js';
const names=a=>a.map(n=>n.name);
const roots=['C','C#','Db','D','D#','Eb','E','E#','Fb','F','F#','Gb','G','G#','Ab','A','A#','Bb','B','B#','Cb'];
const canonical=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];

test('GTR-3 note primitives: exact written spelling, absolute pitch, Unicode accidentals',()=>{
 assert.deepEqual(t.parseNote('C4'),{letter:'C',accidental:0,octave:4,spelling:'C',name:'C4',pitchClass:0,midi:60});
 for(const [n,midi,spelling] of [['B#3',60,'B#'],['Cb4',59,'Cb'],['E♯4',65,'E#'],['G𝄪4',69,'G##'],['D𝄫4',60,'Dbb'],['Fx4',67,'F##'],['F♮4',65,'F']]){
  const r=t.parseNote(n);assert.equal(r.midi,midi,n);assert.equal(r.spelling,spelling);
 }
 assert.equal(t.parseNote('Ab').midi,null);
 assert(t.samePitchClass('Db','C#'));assert(t.samePitchClass('C4','C5'));assert(!t.sameAbsolutePitch('C4','C5'));
 assert(t.sameAbsolutePitch('B#3','C4'));assert.equal(t.noteFromMidi(61,'flats').name,'Db4');
 assert.equal(t.pitchClassName(10,'flats'),'Bb');assert.equal(t.pitchClassName(10),'A#');
 for(let midi=0;midi<=127;midi++)for(const pref of ['sharps','flats'])assert.equal(t.noteFromMidi(midi,pref).midi,midi);
});
test('GTR-3 notes: reject malformed and out-of-range inputs, recompute untrusted derived fields',()=>{
 for(const n of ['','H4','C#b4','C♮#4','C4x','C100','C-2','C999','A#-2','Z','C#####','C 4','C♮♮4'])assert.throws(()=>t.parseNote(n),undefined,n);
 for(const p of [-1,12,0.5,Infinity,NaN])assert.throws(()=>t.pitchClassOf(p));
 assert.throws(()=>t.absoluteNote('A'));assert.throws(()=>t.noteFromMidi(128));assert.throws(()=>t.pitchClassName(3,'mixed'));
 assert.equal(t.asNote({letter:'A',accidental:0,octave:4,midi:1,pitchClass:2}).midi,69);
 assert.throws(()=>t.createNote('C',5));assert.throws(()=>t.createNote('H'));
});
test('GTR-3 intervals: all standard simple intervals, compound and directed intervals',()=>{
 const expected=[['C4','C4','P1'],['C4','Db4','m2'],['C4','D4','M2'],['C4','Eb4','m3'],['C4','E4','M3'],['C4','F4','P4'],['C4','F#4','A4'],['C4','Gb4','d5'],['C4','G4','P5'],['C4','Ab4','m6'],['C4','A4','M6'],['C4','Bb4','m7'],['C4','B4','M7'],['C4','C5','P8'],['C4','D5','M9'],['C4','Eb5','m10'],['C4','F#5','A11'],['C4','G5','P12'],['C4','A5','M13'],['C4','Bbb4','d7'],['C4','B#4','A7']];
 for(const [a,b,code] of expected){assert.equal(t.intervalBetween(a,b).code,code,a+' '+b);assert.equal(t.intervalBetween(b,a).code,code);}
 assert.equal(t.intervalBetween('G4','C4').direction,'descending');assert.equal(t.intervalBetween('G4','C4').signedSemitones,-7);
 assert.equal(t.intervalBetween('C#4','Db4').code,'d2');assert.equal(t.intervalBetween('C4','C4').direction,'unison');
 assert.equal(t.simpleInterval('C','B#').code,'A7');assert.equal(t.simpleInterval('B#','C').code,'d2');assert.equal(t.simpleInterval('C','Cb').code,'d1');
 assert.equal(t.simpleInterval('G','B').code,'M3');assert.equal(t.simpleInterval('C#','F').code,'d4');
 assert.equal(t.intervalBetween('C-1','G9').semitones,127);
 assert.equal(t.transposeInterval('B3',3,4).name,'D#4');
 assert.throws(()=>t.intervalBetween('C','G'));
});
test('GTR-3 scales: independently specified musical fixtures',()=>{
 const cases=[
 ['C','major','C D E F G A B'],['F#','major','F# G# A# B C# D# E#'],['C#','major','C# D# E# F# G# A# B#'],['Gb','major','Gb Ab Bb Cb Db Eb F'],['Cb','major','Cb Db Eb Fb Gb Ab Bb'],
 ['G#','harmonic-minor','G# A# B C# D# E F##'],['A','melodic-minor','A B C D E F# G#'],
 ['D','dorian','D E F G A B C'],['E','phrygian','E F G A B C D'],['F','lydian','F G A B C D E'],['G','mixolydian','G A B C D E F'],['B','locrian','B C D E F G A'],
 ['A','minor-pentatonic','A C D E G'],['C','major-pentatonic','C D E G A'],['A','minor-blues','A C D Eb E G'],['C','major-blues','C D Eb E G A']
 ];
 for(const [root,id,notes] of cases)assert.equal(names(t.buildScale(root,id).notes).join(' '),notes,root+' '+id);
 assert.deepEqual(names(t.buildScale('B3','major').notes),['B3','C#4','D#4','E4','F#4','G#4','A#4']);
 assert.equal(t.buildScale('C','ionian').id,'major');assert.equal(t.buildScale('A','aeolian').id,'natural-minor');
 assert(t.scaleContains('F#','major','F'));assert(t.scaleContains('F#','major',5));assert(!t.scaleContains('C','major','F#'));
 assert.throws(()=>t.buildScale('C','toString'));
});
test('GTR-3 scale formulas: all 21 root spellings across every scale',()=>{
 for(const root of roots)for(const [id,def] of Object.entries(t.SCALES)){
  const s=t.buildScale(root,id),r=t.parseNote(root);
  assert.equal(s.tones.length,def.steps.length);assert.equal(new Set(s.notes.map(n=>n.pitchClass)).size,s.notes.length,root+' '+id);
  for(let i=0;i<def.steps.length;i++){
   const tone=s.tones[i];assert.equal(tone.note.pitchClass,(r.pitchClass+def.steps[i])%12);assert.equal(tone.degree,def.degrees[i]);
   assert.equal(t.simpleInterval(r,tone.note).semitones,def.steps[i]);
   const actualLetter=t.LETTERS.indexOf(tone.note.letter);assert.equal(actualLetter,(t.LETTERS.indexOf(r.letter)+tone.degree-1)%7);
  }
 }
 assert(Object.isFrozen(t.SCALES.major.steps));assert(Object.isFrozen(t.buildScale('C').notes));
});
test('GTR-3 chords: exact spellings and chord labels',()=>{
 const cases=[['C','major','C E G','C'],['D','minor','D F A','Dm'],['B','diminished','B D F','Bdim'],['C','augmented','C E G#','Caug'],['F#','major7','F# A# C# E#','F#maj7'],['B','diminished7','B D F Ab','Bdim7'],['B','half-diminished7','B D F A','Bm7b5'],['D','dominant7','D F# A C','D7'],['C','sus4','C F G','Csus4'],['C','add9','C E G D','Cadd9'],['C#','major9','C# E# G# B# D#','C#maj9']];
 for(const [root,id,notes,symbol] of cases){const c=t.buildChord(root,id);assert.equal(names(c.notes).join(' '),notes);assert.equal(c.symbol,symbol);}
 assert.deepEqual(names(t.buildChord('B3','major').notes),['B3','D#4','F#4']);
 assert.throws(()=>t.buildChord('C','constructor'));
});
test('GTR-3 chord construction and inversions: all roots and chord qualities',()=>{
 for(const root of roots)for(const [id,def] of Object.entries(t.CHORDS)){
  const c=t.buildChord(root,id),r=t.parseNote(root);
  for(let i=0;i<c.tones.length;i++){
   assert.equal(c.tones[i].note.pitchClass,(r.pitchClass+def.steps[i])%12);
   assert.equal(c.tones[i].note.letter,t.LETTERS[(t.LETTERS.indexOf(r.letter)+def.degrees[i]-1)%7]);
  }
  for(let i=0;i<c.tones.length;i++){
   const inv=t.invertChord(root+'3',id,i);
   assert.equal(inv.bass.pitchClass,c.tones[i].note.pitchClass);
   assert(inv.notes.every((n,j)=>j===0||n.midi>inv.notes[j-1].midi));
   const a=t.analyzeVoicing(root,id,inv.notes);
   assert(a.complete,root+' '+id+' '+i);assert.equal(a.inversion,i);
  }
 }
 assert.deepEqual(names(t.invertChord('C4','major',1).notes),['E4','G4','C5']);
 assert.deepEqual(names(t.invertChord('C4','major',2).notes),['G4','C5','E5']);
 assert.equal(t.analyzeVoicing('C','major',['G4','E3','C4','E4']).inversion,1);
 const partial=t.analyzeVoicing('C','major',['C3','G3']);assert(!partial.complete);assert.equal(partial.inversion,null);assert.deepEqual(names(partial.missing),['E']);
 const wrong=t.analyzeVoicing('C','major',['C3','E3','G3','Bb3']);assert(!wrong.complete);assert.deepEqual(names(wrong.outside),['Bb3']);
 assert.throws(()=>t.invertChord('C4','major',3));assert.throws(()=>t.analyzeVoicing('C','major',[]));
});
test('GTR-3 arpeggios: ascending chord tones, octave loops and optional top root',()=>{
 assert.deepEqual(names(t.buildArpeggio('A3','minor',{octaves:2}).notes),['A3','C4','E4','A4','C5','E5','A5']);
 assert.deepEqual(names(t.buildArpeggio('C4','major9').notes),['C4','D4','E4','G4','B4','C5']);
 assert.deepEqual(names(t.buildArpeggio('A3','minor',{includeTopRoot:false}).notes),['A3','C4','E4']);
 assert.throws(()=>t.buildArpeggio('A','minor'));assert.throws(()=>t.buildArpeggio('A3','minor',{octaves:0}));
 for(const root of canonical)for(const id of Object.keys(t.CHORDS)){
  const a=t.buildArpeggio(root+'3',id,{octaves:2});
  assert(a.notes.every((n,j)=>j===0||n.midi>a.notes[j-1].midi));
  const pcs=new Set(t.buildChord(root,id).notes.map(n=>n.pitchClass));
  assert(a.notes.every(n=>pcs.has(n.pitchClass)));
  assert.equal(a.notes.at(-1).midi-a.notes[0].midi,24);
 }
});
test('GTR-3 harmony: major/minor keys, Roman numerals and relative keys',()=>{
 const g=t.buildKey('G');assert.deepEqual(g.triads.map(c=>c.symbol),['G','Am','Bm','C','D','Em','F#dim']);
 assert.deepEqual(g.triads.map(c=>c.roman),['I','ii','iii','IV','V','vi','vii°']);
 assert.deepEqual(g.sevenths.map(c=>c.symbol),['Gmaj7','Am7','Bm7','Cmaj7','D7','Em7','F#m7b5']);
 assert.equal(g.relative.root.name,'E');assert.equal(g.relative.mode,'natural-minor');assert.equal(g.parallel.root.name,'G');
 const a=t.buildKey('A','minor');assert.deepEqual(a.triads.map(c=>c.symbol),['Am','Bdim','C','Dm','Em','F','G']);
 assert.deepEqual(a.triads.map(c=>c.roman),['i','ii°','III','iv','v','VI','VII']);
 assert.equal(a.relative.root.name,'C');assert.equal(a.relative.mode,'major');
 const h=t.diatonicHarmony('A','harmonic-minor');assert.deepEqual(h.chords.map(c=>c.symbol),['Am','Bdim','Caug','Dm','E','F','G#dim']);
 assert.throws(()=>t.diatonicHarmony('C','major-pentatonic'));assert.throws(()=>t.buildKey('C','dorian'));
});
test('GTR-3 all major/minor and modal diatonic thirds agree with scale spelling',()=>{
 const major=['major','minor','minor','major','major','minor','diminished'];
 const minor=['minor','diminished','major','minor','minor','major','major'];
 for(const root of roots){
  assert.deepEqual(t.buildKey(root).triads.map(c=>c.quality),major);
  assert.deepEqual(t.buildKey(root,'minor').triads.map(c=>c.quality),minor);
  for(const [id,def] of Object.entries(t.SCALES))if(def.steps.length===7)for(const n of [3,4]){
   const harmony=t.diatonicHarmony(root,id,n);
   for(const c of harmony.chords){
    const expected=Array.from({length:n},(_,i)=>harmony.scale.notes[(c.degree-1+i*2)%7].name);
    assert.deepEqual(names(c.notes),expected);
    if(c.chord)assert.deepEqual(names(c.chord.notes),expected,root+' '+id+' '+c.degree);
   }
  }
 }
});
test('GTR-3 fretboard: standard tuning, B-string offset and full 24-fret map',()=>{
 const b=t.createFretboard();assert.equal(b.fretCount,24);assert.equal(t.fretboardPositions(b).length,150);
 assert.deepEqual(b.strings.map(s=>s.number),[6,5,4,3,2,1]);assert.deepEqual(names(b.tuning),['E2','A2','D3','G3','B3','E4']);
 assert.equal(t.positionAt(b,6,0).midi,40);assert.equal(t.positionAt(b,1,24).note.name,'E6');
 for(const s of b.strings)for(const p of s.positions){assert.equal(p.midi,s.open.midi+p.fret);assert.equal(p.pitchClass,p.midi%12);}
 for(const s of b.strings)assert.equal(t.positionAt(b,s.number,12).midi,s.open.midi+12);
 assert.equal(t.positionAt(b,3,4).note.name,'B3');assert.equal(t.positionAt(b,4,5).note.name,'G3');assert.equal(t.positionAt(b,2,5).note.name,'E4');
 const region={strings:[3,2,1],minFret:3,maxFret:7};assert.equal(t.fretboardPositions(b,region).length,15);assert(t.findPitchClass(b,'C',region).every(p=>p.pitchClass===0&&p.fret>=3&&p.fret<=7&&p.string<=3));
 const pitch=t.findAbsolutePitch(b,'E4');assert.equal(pitch.length,6);assert(pitch.every(p=>p.midi===64));
 const oct=t.findOctaves(b,t.positionAt(b,1,0));assert(oct.every(p=>p.pitchClass===4&&p.midi!==64));
});
test('GTR-3 fretboard: filters, contextual spelling and actual selected voicings',()=>{
 const b=t.createFretboard({fretCount:22,preference:'flats'});assert.equal(t.positionAt(b,6,1).note.name,'F2');assert.equal(t.positionAt(b,6,2).note.name,'Gb2');
 const drop=t.createFretboard({tuning:t.TUNINGS['drop-d'],fretCount:12});assert.equal(t.positionAt(drop,6,0).note.name,'D2');assert.equal(t.positionAt(drop,6,12).note.name,'D3');
 const s=t.scalePositions(b,'C#','major');const c=s.find(p=>p.midi===60);assert.equal(c.note.name,'B#3');assert.equal(c.label,'7');assert.equal(c.root,false);
 assert.equal(t.scalePositions(b,'Cb','major').find(p=>p.midi===59).note.name,'Cb4');
 const scale=t.scalePositions(b,'A','minor-pentatonic');assert(scale.every(p=>[9,0,2,4,7].includes(p.pitchClass)));assert(scale.filter(p=>p.root).every(p=>p.note.spelling==='A'));
 const chord=t.chordPositions(b,'D','minor');assert(chord.every(p=>[2,5,9].includes(p.pitchClass)));
 const a=t.analyzeFretVoicing(b,'C','major',[{string:5,fret:3},{string:4,fret:2},{string:3,fret:0},{string:2,fret:1},{string:1,fret:0}]);assert(a.complete);assert.equal(a.inversion,0);
 assert.throws(()=>t.analyzeFretVoicing(b,'C','major',[{string:6,fret:1},{string:6,fret:2}]));
 for(const f of [()=>t.positionAt(b,0,0),()=>t.positionAt(b,1,23),()=>t.fretboardPositions(b,{minFret:8,maxFret:2}),()=>t.fretboardPositions(b,{strings:[1,1]}),()=>t.createFretboard({fretCount:-1}),()=>t.createFretboard({tuning:['E2']}),()=>t.createFretboard({tuning:['C9','C9','C9','C9','C9','C9']}),()=>t.findPitchClass(b,'invalid',{strings:[]})])assert.throws(f);
});
