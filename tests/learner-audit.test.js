import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,lessonById,showNote} from '../js/curriculum/catalog.js';
import {UNITS} from '../js/curriculum/units.js';
import {blankCourse,applyCourse,itemProgress,recommend,questionFor,lessonProgress,DAY} from '../js/curriculum/model.js';
import {onceLearned,lessonLearned,advancedUnlocked,earUnlocked} from '../js/curriculum/availability.js';
import {planSession} from '../js/session/plan.js';
import {statement} from '../js/session/card.js';
import {cardPrompt} from '../js/cards/player.js';
import {buildLesson} from '../js/lessons/index.js';
import {createRecorder} from '../js/lessons/recorder.js';
import {guitarSkills,preferredGuitarFocus} from '../js/guitar/session.js';
import {OPEN_CHORDS,MORE_CHORDS} from '../js/guitar/chords.js';
import {SOLO_IDS} from '../js/guitar/solo.js';
import {NEXT_CONTENT} from '../js/curriculum/next-content.js';
import {fakeDb} from './fake-db.js';
const at=Date.now()-3*DAY;
const act=(c,id,type,when=at)=>applyCourse(c,{type,id,at:when,elapsedMs:10,expectedRevision:c.revision,answer:type==='answer'?questionFor(id,itemProgress(c,id),when).answer:undefined});
const learn=(c,lesson)=>lessonById(lesson).items.reduce((s,id)=>['introduce','answer','answer'].reduce((v,t)=>act(v,id,t),s),c);
const units=n=>UNITS.slice(0,n).flatMap(u=>u.lessons).reduce(learn,blankCourse());

test('one missed review never sends the learner back, hides a chord or closes a unit',()=>{
 let c=units(4);const next=recommend(c).id;
 c=act(c,'open-em:0','hint',at+2*DAY);
 assert.equal(recommend(c).id,next);assert(lessonLearned(c,'open-em'));assert(!lessonProgress(c,lessonById('open-em')).complete);
 assert(guitarSkills(c).chords.includes('Em'));assert(planSession(act(learn(blankCourse(),'open-em'),'open-em:0','hint',at+2*DAY),at+2*DAY).warm.includes('open-em:0'));
 c=units(UNITS.length);assert(earUnlocked(c));
 for(const id of [SOLO_IDS[0]+':0','modes-home:0'])c=act(c,id,'hint',at+2*DAY);
 assert(advancedUnlocked(c));assert(earUnlocked(c));assert.equal(recommend(c),null);assert.equal(preferredGuitarFocus(guitarSkills(c),'solo'),'solo');assert(guitarSkills(c).modes.includes('modes-home'));
});
test('a fact that was never recalled does not count as learned, however it was missed',()=>{
 const id='open-em:0',run=types=>types.reduce((c,t)=>act(c,id,t),blankCourse()).items[id];
 for(const types of [['introduce'],['introduce','answer'],['introduce','hint'],['introduce','answer','hint'],['introduce','answer','hint','answer'],['introduce','hint','answer','hint','answer']])assert(!onceLearned(run(types)),types.join());
 for(const types of [['introduce','answer','answer'],['introduce','answer','answer','hint'],['introduce','answer','hint','answer','answer','hint']])assert(onceLearned(types.reduce((c,t,i)=>act(c,id,t,at+i*2*DAY),blankCourse()).items[id]),types.join());
 assert(!onceLearned(undefined));
});
test('reviewing a slipped lesson from memory repairs it and leaves facts that are not due alone',async()=>{
 let c=learn(blankCourse(),'open-em');c=act(c,'open-em:0','hint',at+2*DAY);
 const db=fakeDb(c),r=createRecorder();r.setDb(db);
 for(const id of ['open-em:0'])r.record([{id,type:'guided'},{id,type:'recalled'}],{review:true},5);
 assert(await r.settled());assert.equal(db.saved.items['open-em:0'].stage,3);assert.equal(db.saved.items['open-em:1'].stage,3);
});
test('flashcards answer their question in plain words, and are not told to be tapped',()=>{
 for(const item of Object.values(ITEMS)){
  const say=statement(item),ask=cardPrompt(item.prompt);
  assert.match(say,/^[^a-hj-u]/,say);assert(!/fret 0|\bb\d| (Low|High) E/.test(say+showNote(item.explain)+ask),item.id+': '+say);assert(!/\b[Tt]ap\b/.test(ask),ask);
 }
 assert.match(statement(ITEMS['seventh-major:2']),/major triad \+ major 7th/);assert.match(statement(ITEMS['caged-ge:2']),/root and notes change/);
});
test('no two questions in the newer units read the same',()=>{
 const prompts=NEXT_CONTENT.flatMap(l=>l.facts.map(f=>f.fact.prompt));assert.equal(new Set(prompts).size,prompts.length);
});
test('barre and seventh chord boxes match the notes taught on the neck, and colours are always named',()=>{
 for(const [lesson,id] of [['barre-e','F'],['barre-a','Bm'],['seventh-major','Cmaj7'],['seventh-minor','Am7'],['seventh-dominant','G7']]){
  const built=buildLesson(lesson),marks=built.steps[0].marks,chord=MORE_CHORDS[id];
  assert(!OPEN_CHORDS[id]);assert(built.steps.some(s=>s.box===id));
  assert.deepEqual(chord.frets.flatMap((f,i)=>f===null?[]:[(6-i)+':'+f]).sort(),marks.map(m=>m.string+':'+m.fret).sort(),id);
  chord.frets.forEach((f,i)=>assert.equal(!!f,!!chord.fingers[i],id));
 }
 for(const u of UNITS)for(const id of u.lessons){const l=buildLesson(id);if(!/^shape-/.test(id)&&l.steps.some(s=>[...(s.marks||[]),...(s.targets||[])].some(m=>m.role==='fifth')))assert(l.keys.length>=2,id);}
});
