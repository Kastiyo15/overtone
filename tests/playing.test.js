import test from 'node:test';
import assert from 'node:assert/strict';
import {POWER_SETS,POWER_FRETS} from '../js/guitar/power.js';
import * as S from '../js/guitar/session.js';
import {midiAt} from '../js/sound.js';
import {ITEMS,LESSONS,lessonById,showNote,noteAt} from '../js/curriculum/catalog.js';
import {UNITS} from '../js/curriculum/units.js';
import {buildLesson} from '../js/lessons/index.js';
import {scaleShape,keyChords} from '../js/lessons/key-lessons.js';
import {blankCourse,applyCourse,itemProgress} from '../js/curriculum/model.js';
import {planAction} from '../js/lessons/recorder.js';
import {seedRewards,rewardGame,XP} from '../js/rewards/model.js';
const at=Date.parse('2027-01-01T12:00:00Z');
test('movable power chords are a named root and seven-semitone fifth on adjacent strings',()=>{
 const shapes=Object.values(POWER_SETS).flat();
 assert.deepEqual(shapes.map(c=>c.id),['G5','A5','C5','D5']);
 assert.deepEqual(shapes.map(c=>c.marks.map(m=>[m.string,m.fret])),[[[6,3],[5,5]],[[6,5],[5,7]],[[5,3],[4,5]],[[5,5],[4,7]]]);
 for(const chord of shapes){
  const [root,fifth]=chord.marks;assert.equal(midiAt(fifth.string,fifth.fret)-midiAt(root.string,root.fret),7);
  assert.equal(chord.id,root.label+'5');assert.equal(root.role,'root');assert.equal(fifth.role,'fifth');
  assert(chord.marks.every(m=>POWER_FRETS.includes(m.fret)&&showNote(noteAt(m.string,m.fret))===m.label));
 }
 assert.deepEqual(UNITS.find(u=>u.id==='unit-1').lessons.slice(-2),['power-low-e','power-a-string']);
 assert.equal(Object.keys(ITEMS)[263],'power-low-e:0');assert.equal(LESSONS.length,101);
 for(const [id,shapes] of Object.entries(POWER_SETS)){
  const l=buildLesson(id);
  for(const fact of l.facts){
   const teach=l.steps.findIndex(s=>s.teaches?.includes(fact)),guide=l.steps.findIndex(s=>s.practice&&(s.fact===fact||s.targets?.some(t=>t.fact===fact))),recall=l.steps.findIndex(s=>s.recall&&(s.fact===fact||s.targets?.some(t=>t.fact===fact)));assert(teach>=0&&guide>teach&&recall>guide);
  }
  for(const [i,shape] of shapes.entries()){
   const root=ITEMS[l.facts[1+i*2]],fifth=ITEMS[l.facts[2+i*2]];
   assert.deepEqual(root.target,shape.marks[0]);assert.deepEqual(fifth.target,shape.marks[1]);
  }
 }
});
test('practice focuses unlock only completed skills and preserve the previous full open-chord run',()=>{
 let c=blankCourse();
 const learn=id=>{for(const fact of lessonById(id).items)for(const type of ['seen','guided','recalled']){
  const action=planAction(c,{id:fact,type},{at});assert(action);c=applyCourse(c,{...action,elapsedMs:0});
 }};
 const skill=()=>S.guitarSkills(c),steps=()=>S.guitarSteps(skill().chords,skill());
 assert.deepEqual(S.guitarFocuses(skill()).map(r=>r[0]),['open']);
 learn('power-low-e');assert.equal(S.preferredGuitarFocus(skill()),'power');
 assert.deepEqual(steps().at(-1).bars.map(b=>b.label),['G5','A5','G5','A5']);
 learn('power-a-string');assert.deepEqual(steps().at(-1).bars.map(b=>b.label),['G5','A5','C5','D5','G5','A5','C5','D5']);
 learn('c-scale-1');assert.equal(S.preferredGuitarFocus(skill()),'power');
 learn('c-scale-2');assert.equal(S.preferredGuitarFocus(skill()),'c');assert.deepEqual(steps().map(s=>s.id),['tune','scale-c']);
 learn('c-key-primary');assert(!skill().cKey);learn('c-key-other');assert.deepEqual(steps().map(s=>s.id),['tune','scale-c','key-c']);
 learn('g-scale-1');learn('g-scale-2');learn('g-key-primary');learn('g-key-other');
 assert.deepEqual(S.guitarFocuses(skill()).map(r=>r[0]),['open','power','c','g']);assert.deepEqual(steps().map(s=>s.id),['tune','scale-g','key-g']);
 assert.deepEqual(S.guitarSteps([], {...skill(),focus:'power'}).map(s=>s.id),['tune','power-chords']);
 assert.deepEqual(S.guitarSteps(['Em','D'],{...skill(),focus:'open'}).map(s=>s.id),['tune','Em','D','strum','changes']);
});
test('the two scale playing routes use exactly the taught octave ascending and descending',()=>{
 for(const key of ['C','G']){
  const focus=key.toLowerCase(),step=S.guitarSteps([],{[focus+'Scale']:true})[1],original=scaleShape(key),expected=[...original,...[...original].reverse()];
  assert.equal(step.bars.length,4);
  for(const [i,m] of expected.entries()){
   const frame=S.guitarBoardAt(step,{bar:Math.floor(i/4),beat:i%4});
   assert.equal(frame.current.label,m.label);assert.deepEqual(frame.current.marks,[m]);assert.equal(frame.marks.filter(m=>m.active).length,1);
   const active=frame.marks.find(m=>m.active);assert.equal(active.string,m.string);assert.equal(active.fret,m.fret);
   if(i+1<expected.length)assert.equal(frame.next.label,expected[i+1].label);
   assert.equal(showNote(noteAt(m.string,m.fret)),m.label);
  }
  assert.deepEqual(S.guitarBoardAt(step,{bar:-1,beat:3}).current.marks,[original[0]]);
  assert.match(buildLesson(focus+'-scale-2').steps.at(-1).text,/Guitar time/);
 }
});
test('key loops use taught top-three-string voicings in I–V–vi–IV and keep old course facts',()=>{
 for(const [key,names] of [['C',['C','G','Am','F']],['G',['G','D','Em','C']]]){
  const focus=key.toLowerCase(),step=S.guitarSteps([],{[focus+'Key']:true})[1],theory=keyChords(key);
  assert.deepEqual(step.bars.map(b=>b.label),[...names,...names]);
  for(const [i,bar] of step.bars.entries()){
   const expected=theory[[0,4,5,3][i%4]];
   assert.deepEqual(bar.marks,expected.marks);assert.deepEqual(bar.marks.map(m=>m.string).sort(),[1,2,3]);
   assert.deepEqual(bar.marks.map(m=>showNote(noteAt(m.string,m.fret))),expected.notes);
  }
  assert.match(buildLesson(focus+'-key-other').steps.at(-1).text,/Guitar time/);
  assert(buildLesson(focus+'-key-other').steps.at(-1).use);
 }
});
test('the new focused real-guitar exercises share the existing once-daily reward ids',()=>{
 const skills={powerLow:true,powerA:true,cScale:true,cKey:true,gScale:true,gKey:true};
 let r=seedRewards(null,at),earned=0;
 for(let pass=0;pass<2;pass++)for(const focus of ['power','c','g']){
  for(const s of S.guitarSteps([], {...skills,focus})){
   const result=rewardGame(r,{item:'guitar:'+s.id,amount:XP.guitar,at});r=result.rewards;earned+=result.gain;if(pass)assert.equal(result.gain,0);
  }
 }
 assert.equal(earned,6*XP.guitar);
});
