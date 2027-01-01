import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ROOTS} from '../js/explorer/model.js';
import {buildChord,buildScale,createFretboard,positionAt,analyzeFretVoicing,mod,cagedShapes,pentatonicShapes,threeNoteShapes,triadShapes,arpeggioPaths,TRIAD_QUALITIES,ARPEGGIO_QUALITIES,TRIAD_GROUPS,HARMONY_SCALES,sharedLocations,fifthsEntries,keySignature,keyRelations,harmonyReference,secondaryDominants,borrowedChords,progressionExamples,INTERVAL_REFERENCE} from '../js/theory/index.js';
import {defaultShape,listShapes,shapeBoard} from '../js/workspace/shape-model.js';
import {LESSONS} from '../js/workspace/guide.js';
const roots=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const coords=p=>p.string+':'+p.fret;
function verifyPositions(shape,board,pattern){
 const pcs=new Set(pattern.notes.map(n=>n.pitchClass));
 assert(shape.locations.length>0);
 for(const p of shape.locations){assert(p.fret>=0&&p.fret<=board.fretCount);assert.equal(p.midi,positionAt(board,p.string,p.fret).midi);assert(pcs.has(p.pitchClass));}
 assert.equal(new Set(shape.locations.map(coords)).size,shape.locations.length);
 assert.equal(shape.minFret,Math.min(...shape.locations.map(p=>p.fret)));assert.equal(shape.maxFret,Math.max(...shape.locations.map(p=>p.fret)));
}
test('CAGED exact standard open voicings and movable transpositions; full chord tones only',()=>{
 const fixtures={C:[null,3,2,0,1,0],A:[null,0,2,2,2,0],G:[3,2,0,0,0,3],E:[0,2,2,1,0,0],D:[null,null,0,2,3,2]};
 for(const [root,frets] of Object.entries(fixtures))assert.deepEqual(cagedShapes(root).find(s=>s.form===root&&s.shift===0).frets,frets);
 for(const r of ROOTS)for(const fc of [12,22,24]){
  const board=createFretboard({fretCount:fc}),chord=buildChord(r,'major'),shapes=cagedShapes(r,fc);
  if(fc===24)assert.equal(new Set(shapes.map(s=>s.form)).size,5);
  for(const s of shapes){verifyPositions(s,board,chord);assert.equal(new Set(s.locations.map(p=>p.pitchClass)).size,3);assert.equal(new Set(s.locations.map(p=>p.string)).size,s.locations.length);}
 }
});
test('pentatonic boxes contain correct two notes per string and connect across boundaries',()=>{
 for(const root of roots)for(const id of ['major-pentatonic','minor-pentatonic'])for(const fc of [12,22,24]){
  const b=createFretboard({fretCount:fc}),p=buildScale(root,id),shapes=pentatonicShapes(root,id,fc);
  if(fc===24)assert.equal(new Set(shapes.map(s=>s.position)).size,5);
  for(const s of shapes){verifyPositions(s,b,p);assert.equal(s.locations.length,12);for(let string=1;string<=6;string++)assert.equal(s.locations.filter(x=>x.string===string).length,2);}
  for(let i=0;i<shapes.length-1;i++)assert(sharedLocations(shapes[i],shapes[i+1]).length>0);
 }
 const box=pentatonicShapes('E','minor-pentatonic').find(s=>s.position===1&&s.minFret===0);assert.deepEqual(box.locations.filter(p=>p.string===6).map(p=>p.fret),[0,3]);
 const major=pentatonicShapes('G','major-pentatonic').find(s=>s.position===1);assert.equal(major.locations[0].pitchClass,7);
});
test('three-note scale positions follow consecutive scale pitches, cover seven degrees at 24 frets',()=>{
 for(const root of roots)for(const id of HARMONY_SCALES)for(const fc of [12,24]){
  const b=createFretboard({fretCount:fc}),p=buildScale(root,id),pcs=new Set(p.notes.map(n=>n.pitchClass)),shapes=threeNoteShapes(root,id,fc);
  if(fc===24)assert.equal(new Set(shapes.map(s=>s.degree)).size,7);
  for(const s of shapes){verifyPositions(s,b,p);assert.equal(s.locations.length,18);
   for(let string=1;string<=6;string++)assert.equal(s.locations.filter(x=>x.string===string).length,3);
   for(let i=1;i<s.locations.length;i++){let next=s.locations[i-1].midi+1;while(!pcs.has(mod(next)))next++;assert.equal(s.locations[i].midi,next);}
  }
 }
 assert.throws(()=>threeNoteShapes('C','minor-pentatonic'));
});
test('triad inversion geometry: one pitch per adjacent string, actual bass and span validated',()=>{
 for(const root of roots)for(const quality of TRIAD_QUALITIES)for(let g=0;g<4;g++)for(let inversion=0;inversion<3;inversion++){
  const board=createFretboard(),chord=buildChord(root,quality),shapes=triadShapes(root,quality,inversion,g);assert(shapes.length);
  for(const s of shapes){verifyPositions(s,board,chord);assert.deepEqual(s.locations.map(p=>p.string),TRIAD_GROUPS[g]);assert.equal(s.locations[0].pitchClass,chord.notes[inversion].pitchClass);assert.equal(new Set(s.locations.map(p=>p.pitchClass)).size,3);assert(s.maxFret-s.minFret<=4);assert(s.locations[2].midi-s.locations[0].midi<12);}
 }
});
test('arpeggio routes follow exact chord order through one/two octaves and fit fret range',()=>{
 for(const root of roots)for(const quality of ARPEGGIO_QUALITIES)for(const octaves of [1,2])for(const fc of [12,24]){
  const b=createFretboard({fretCount:fc}),chord=buildChord(root,quality),shapes=arpeggioPaths(root,quality,octaves,fc);
  if(fc===24)assert(shapes.length);
  const expected=Array.from({length:octaves},(_,i)=>chord.tones.map(t=>t.semitones+i*12)).flat().concat(octaves*12);
  for(const s of shapes){verifyPositions(s,b,chord);assert.deepEqual(s.locations.map(p=>p.midi-s.locations[0].midi),expected);assert(s.maxFret-s.minFret<=5);assert(s.locations.every((p,i)=>!i||p.string<=s.locations[i-1].string));}
 }
});
test('shape board exact vs surrounding notes, shared notes, handedness and empty states',()=>{
 let state={...defaultShape(),root:'C',type:'caged'},shapes=listShapes(state,24),board=shapeBoard(state,shapes,{fretCount:24});
 const cells=board.rows.flatMap(r=>r.cells);assert.equal(cells.filter(p=>p.visible).length,shapes[0].locations.length);
 const context=shapeBoard({...state,context:true},shapes,{fretCount:24,orientation:'left'});
 assert(context.rows.flatMap(r=>r.cells).filter(p=>p.visible).length>=cells.filter(p=>p.visible).length);
 assert.deepEqual(context.frets,[...context.frets].sort((a,b)=>b-a));
 assert.equal(context.rows.flatMap(r=>r.cells).filter(p=>p.match).length,context.overlap);
 const order=shapeBoard({...state,labels:'order'},shapes,{fretCount:24});assert(order.sequence.every(p=>order.rows.flatMap(r=>r.cells).find(x=>coords(x)===coords(p)).label===String(p.order)));
 assert.equal(shapeBoard(state,[],{fretCount:12}),null);
});
test('circle of fifths exact signatures including enharmonic and relative major/minor equivalence',()=>{
 const entries=fifthsEntries(),expected=[0,1,2,3,4,5,6,5,4,3,2,1];assert.equal(entries.length,12);
 for(const [i,e] of entries.entries()){
  const signature=keySignature(e.major),relative=keySignature(e.minor,'natural-minor');assert.equal(signature.count,expected[i]);assert.equal(relative.count,signature.count);assert.equal(relative.kind,signature.kind);
  assert.deepEqual(relative.altered.map(n=>n.spelling),signature.altered.map(n=>n.spelling));assert.equal(mod(signature.key.root.pitchClass+7),keySignature(entries[(i+1)%12].major).key.root.pitchClass);
 }
 assert.equal(keySignature('Cb').count,7);assert.equal(keySignature('Gb').kind,'flats');assert.equal(keySignature('C#').kind,'sharps');
 assert.equal(keyRelations('F#').clockwise.spelling,'C#');assert.equal(keyRelations('F#').counterclockwise.spelling,'B');
 assert.deepEqual(keySignature('E').altered.map(n=>n.spelling),['F#','C#','G#','D#']);
 assert.deepEqual(keySignature('Eb').altered.map(n=>n.spelling),['Bb','Eb','Ab']);
});
test('advanced harmony fixtures: C major dominants and borrowing, minor cadence, all written roots',()=>{
 assert.deepEqual(harmonyReference('C','major',4).chords.map(c=>c.symbol),['Cmaj7','Dm7','Em7','Fmaj7','G7','Am7','Bm7b5']);
 const dom=secondaryDominants('C');assert.deepEqual(dom.map(x=>x.chord.symbol),['A7','B7','C7','D7','E7']);assert.equal(dom[0].target.symbol,'Dm');assert.deepEqual(dom[0].outside.map(n=>n.spelling),['C#']);
 assert.deepEqual(borrowedChords('C').map(x=>x.chord.symbol),['Cm','Ddim','Eb','Fm','Gm','Ab','Bb']);
 const minor=progressionExamples('A','natural-minor');assert.deepEqual(minor[1].chords.map(c=>c.chord.symbol),['Am','Dm','E7','Am']);
 for(const r of ROOTS)for(const mode of ['major','natural-minor']){
  for(const d of secondaryDominants(r,mode))assert.equal(mod(d.chord.root.pitchClass+5),d.target.root.pitchClass);
  for(const x of borrowedChords(r,mode))assert(x.chord.notes.length===3);
  assert(progressionExamples(r,mode).every(p=>p.chords.every(c=>c.chord.notes.length>=3)));
 }
 assert(INTERVAL_REFERENCE.some(i=>i.code==='A4'));assert(INTERVAL_REFERENCE.some(i=>i.code==='d5'));
});
test('guide topics, workspace selector IDs and no duplicate markup IDs',async()=>{
 assert.equal(LESSONS.length,8);assert(LESSONS.every(l=>l.steps.length>=3&&l.open.tab&&l.topic));
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
 for(const file of ['../js/workspace/shape-controller.js','../js/workspace/reference-controller.js']){
  const js=await readFile(new URL(file,import.meta.url),'utf8');
  for(const [,id] of js.matchAll(/(?:\$|opts)\('((?:sh-|rf-)[^']+)'/g))assert(ids.includes(id),id);
 }
});
