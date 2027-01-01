import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/guitar/session.js';
import {OPEN_CHORDS,MORE_CHORDS} from '../js/guitar/chords.js';
import {MODE_SETS} from '../js/guitar/playing.js';
import {lessonById,noteAt,showNote} from '../js/curriculum/catalog.js';
import {blankCourse,applyCourse} from '../js/curriculum/model.js';
import {planAction} from '../js/lessons/recorder.js';
import {buildLesson} from '../js/lessons/index.js';
const at=Date.parse('2027-01-01T12:00:00Z');
const all={barreE:true,barreA:true,arpC:true,arpA:true,sevenths:['Cmaj7','Am7','G7'],modes:[...MODE_SETS]};
const run=(skills,focus)=>S.guitarSteps([], {...skills,focus});
test('Units 9 to 11 each unlock their own Guitar time focus, only once learned',()=>{
 let c=blankCourse();
 const learn=id=>{for(const fact of lessonById(id).items)for(const type of ['seen','guided','recalled']){const a=planAction(c,{id:fact,type},{at});assert(a);c=applyCourse(c,{...a,elapsedMs:0});}};
 const names=()=>S.guitarFocuses(S.guitarSkills(c)).map(f=>f[0]);
 assert.deepEqual(names(),['open']);
 learn('barre-e');assert.deepEqual(names(),['open','barre']);
 assert.deepEqual(run(S.guitarSkills(c),'barre').map(s=>s.id),['tune','F','barre-hold-F']);
 learn('barre-a');assert.deepEqual(run(S.guitarSkills(c),'barre').map(s=>s.id),['tune','F','Bm','barre-moves']);
 learn('arp-c');assert.deepEqual(run(S.guitarSkills(c),'arp').map(s=>s.id),['tune','arp-c']);
 learn('seventh-minor');assert.deepEqual(run(S.guitarSkills(c),'arp').map(s=>s.id),['tune','arp-c','sevenths']);
 assert(!names().includes('modes'));
 learn('modes-colour');assert.deepEqual(run(S.guitarSkills(c),'modes').map(s=>s.id),['tune','modes-colour']);
 assert.equal(S.preferredGuitarFocus(S.guitarSkills(c)),'modes');
});
test('the barre run moves between F and B minor using chord boxes that exist',()=>{
 const move=run(all,'barre').at(-1);
 assert.deepEqual(move.bars.map(b=>b.chord),['F','F','Bm','Bm','F','F','Bm','Bm']);
 for(const s of run(all,'arp').concat(run(all,'barre')))for(const b of s.bars||[])if(b.chord)assert(MORE_CHORDS[b.chord]||OPEN_CHORDS[b.chord]);
});
test('arpeggios and modes go up and back down on positions that name their notes',()=>{
 for(const focus of ['arp','modes'])for(const step of run(all,focus).filter(s=>s.board)){
  const beats=step.bars.flatMap((b,i)=>b.beats.map((n,beat)=>({n,i,beat})));
  assert(beats.length%16===0||step.id.startsWith('arp-'),step.id);
  for(const {n,i,beat} of beats){
   const m=n.marks[0],frame=S.guitarBoardAt(step,{bar:i,beat});
   assert.equal(showNote(noteAt(m.string,m.fret)).length,n.label.length);
   assert(step.board.frets.includes(m.fret),step.id);
   assert.equal(frame.marks.filter(x=>x.active).length,1,step.id);
  }
 }
 const arp=run(all,'arp')[1];
 assert.deepEqual(arp.bars.slice(0,2).flatMap(b=>b.beats.map(n=>n.label)),['C','E','G','C','C','G','E','C']);
});
test('a pair of modes switches shape, caption and low note halfway',()=>{
 const step=run(all,'modes')[1];assert.equal(step.id,'modes-home');assert.equal(step.bars.length,8);assert(step.backing);
 assert.match(step.bars[0].caption,/C Ionian/);assert.match(step.bars[4].caption,/A Aeolian/);
 assert.equal(step.bars[0].drone%12,0);assert.equal(step.bars[4].drone%12,9);
 assert.notDeepEqual(step.bars[0].context,step.bars[4].context);
 assert(step.bars.every(b=>b.drone>=45&&b.drone<57));
});
test('the lessons in Units 9 to 11 say the shape is in Guitar time',()=>{
 for(const id of ['barre-e','barre-a','arp-c','arp-a','seventh-major','modes-home','modes-locrian'])assert(buildLesson(id).steps.some(s=>/Guitar time/.test(s.text||'')),id);
});
