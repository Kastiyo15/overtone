import test from 'node:test';
import assert from 'node:assert/strict';
import {scaleShape,keyChords} from '../js/lessons/key-lessons.js';
import {UNITS} from '../js/curriculum/units.js';
import {lessonById,ITEMS,noteAt,showNote} from '../js/curriculum/catalog.js';
import {buildLesson} from '../js/lessons/index.js';

const heard=m=>showNote(noteAt(m.string,m.fret));
test('the scale shape spells C and G major on the neck, within five frets',()=>{
 for(const [key,notes] of [['C','C D E F G A B C'],['G','G A B C D E F♯ G']]){
  const shape=scaleShape(key);assert.equal(shape.map(m=>m.label).join(' '),notes);assert.deepEqual(shape.map(heard),notes.split(' '));
  assert(shape.every(m=>m.fret>=2&&m.fret<=6));
 }
});
test('every chord in C and G is playable on the top three strings between frets 3 and 7',()=>{
 for(const [key,symbols] of [['C','C Dm Em F G Am B°'],['G','G Am Bm C D Em F♯°']]){
  const chords=keyChords(key);assert.equal(chords.length,7);
  assert.equal(chords.map(c=>c.symbol.replace('dim','°')).join(' '),symbols);
  for(const c of chords){assert.deepEqual(c.marks.map(heard),c.notes);assert.deepEqual(c.marks.map(m=>m.string).sort(),[1,2,3]);assert(c.marks.every(m=>m.fret>=3&&m.fret<=7));}
 }
});
test('Unit 4 adds no new facts and asks each one again from memory',()=>{
 const unit=UNITS.find(u=>u.id==='unit-4');assert.equal(unit.lessons.length,8);
 for(const id of unit.lessons){
  const lesson=buildLesson(id);assert.deepEqual(lesson.facts,lessonById(id).items);
  const recalled=lesson.steps.filter(s=>s.recall).map(s=>s.fact);assert.deepEqual([...recalled].sort(),[...lesson.facts].sort(),id);
  for(const s of lesson.steps.filter(s=>s.kind==='choose'))assert.equal(s.answer,showNote(ITEMS[s.fact].answer),id);
 }
});
