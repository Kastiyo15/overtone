import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {OPEN_CHORDS,fretted,sounding,spoken} from '../js/guitar/chords.js';
import * as S from '../js/guitar/session.js';
import {ITEMS,lessonById} from '../js/curriculum/catalog.js';
import {UNITS} from '../js/curriculum/units.js';
import {blankCourse,applyCourse,itemProgress,validCourse} from '../js/curriculum/model.js';
import {buildLesson} from '../js/lessons/index.js';
import {startLesson,currentStep,isDone,tap,choose,next,seenFacts} from '../js/lessons/engine.js';
import {planAction} from '../js/lessons/recorder.js';
import {buildChord,createFretboard,positionAt} from '../js/theory/index.js';
import {midiAt} from '../js/sound.js';
import {seedRewards,rewardGame,recalledToday,rewardDay,validRewards,mergeBests,XP} from '../js/rewards/model.js';
const at=Date.parse('2027-01-01T12:00:00Z');
test('open chords contain exactly the notes of their chord, with the root lowest',()=>{
 const board=createFretboard({fretCount:12});
 for(const c of Object.values(OPEN_CHORDS)){
  const want=new Set(buildChord(c.id[0],'minor').notes.map(n=>n.pitchClass)),got=sounding(c).map(([s,f])=>positionAt(board,s,f).pitchClass);
  assert.deepEqual(new Set(got),want,c.id);assert.equal(got[0],buildChord(c.id[0],'minor').notes[0].pitchClass);
  assert.equal(new Set(fretted(c).map(n=>n.finger)).size,fretted(c).length);assert(c.frets.every((f,i)=>!!f===!!c.fingers[i]));
 }
 assert.match(spoken(OPEN_CHORDS.Am),/Don’t play the low E string/);
});
test('the tuning facts name frets that really match the next string',()=>{
 for(const id of lessonById('tune-up').items.slice(2)){const {target,given:[open]}=ITEMS[id];assert.equal(midiAt(target.string,target.fret),midiAt(open.string,open.fret));}
});
test('each new lesson teaches every fact, then recalls it, in one clean run',()=>{
 assert.deepEqual(UNITS[0].lessons,['open-low','open-high','tune-up','chord-box','open-em','open-am']);
 for(const id of UNITS[0].lessons){
  const lesson=buildLesson(id);let c=blankCourse(),s=startLesson(lesson),guard=0;
  const save=events=>{for(const e of events){const a=planAction(c,e,{at});if(a)c=applyCourse(c,{...a,elapsedMs:0});}};save(seenFacts(s));
  while(!isDone(s)&&guard++<60){
   const step=currentStep(s);assert(step.title&&!/undefined|#/.test(step.title+step.text+(step.done||[]).join('')),id);
   if(step.kind==='place')for(const t of step.targets){const r=tap(s,t.string,t.fret);assert.equal(r.result,'right',id);s=r.state;save(r.events);}
   if(step.kind==='choose'){assert(step.choices.includes(step.answer));const r=choose(s,step.answer);s=r.state;save(r.events);}
   s=next(s);save(seenFacts(s));
  }
  assert(isDone(s));assert(validCourse(c));assert(lesson.facts.every(f=>itemProgress(c,f).stage===3),id);
  assert(!isDone(startLesson(lesson,true)),'review has questions');
 }
});
test('Guitar time only asks for chords already learned',()=>{
 assert.deepEqual(S.guitarSteps([]).map(s=>s.id),['tune','open']);
 assert.deepEqual(S.guitarSteps(['Em']).map(s=>s.id),['tune','Em','strum']);
 const all=S.guitarSteps(['Am','Em']);assert.deepEqual(all.map(s=>s.id),['tune','Em','Am','strum','changes']);
 assert.deepEqual(all[3].bars.map(b=>b.chord),['Em','Em','Am','Am','Em','Em','Am','Am']);assert.equal(S.changesId(all[4].pair),'changes:Em-Am');
});
test('the beat counts in for one bar, then lands on the right bar and stops',()=>{
 assert.deepEqual(S.beatAt(0,60,8),{n:0,over:false,bar:-1,beat:0});assert.deepEqual(S.beatAt(4000,60,8),{n:4,over:false,bar:0,beat:0});
 assert.deepEqual(S.beatAt(5*750,80,8),{n:5,over:false,bar:0,beat:1});assert.equal(S.beatAt(35999,60,8).over,false);assert.equal(S.beatAt(36000,60,8).over,true);
 assert.equal(S.clampChanges(-4),0);assert.equal(S.clampChanges(999),200);
});
test('a full Guitar time counts as a practice day, pays once, and keeps the higher best',()=>{
 let r=seedRewards(null,at),total=0;for(let n=0;n<2;n++)for(const s of S.guitarSteps(['Em','Am'])){const x=rewardGame(r,{item:'guitar:'+s.id,amount:XP.guitar,at});r=x.rewards;total+=x.gain;}
 assert.equal(total,5*XP.guitar);assert(validRewards(r));assert.equal(recalledToday(rewardDay(r,'2027-01-01')).length,5);
 assert.deepEqual(mergeBests({'changes:Em-Am':20},{'changes:Em-Am':14}),{'changes:Em-Am':20});
});
test('Guitar time markup matches its controller',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),js=await readFile(new URL('../js/guitar/player.js',import.meta.url),'utf8');
 const ids=new Set([...js.matchAll(/(?:\$|show)\('([^']+)'/g)].map(m=>m[1]));ids.delete('guitar-total');for(const id of ids)assert.equal(html.split('id="'+id+'"').length,2,id);
});
