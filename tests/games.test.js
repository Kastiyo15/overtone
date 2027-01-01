import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/games/engine.js';
import {bestFor,record,KEY} from '../js/games/best.js';
import {createFretboard,positionAt} from '../js/theory/index.js';
const board=createFretboard({fretCount:15}),pc=(s,f)=>positionAt(board,s,f).pitchClass;
const parts=k=>k.split(':').map(Number);

test('Fret Hunt targets are every position of the note and nothing else',()=>{
 for(const note of G.HUNT_NOTES){
  let s=G.startHunt(note);const want=pc(...parts(s.targets[0]));
  let count=0;for(let string=1;string<=6;string++)for(let f=0;f<=12;f++)if(pc(string,f)===want)count++;
  assert.equal(s.targets.length,count);
  for(const k of s.targets)s=G.huntTap(s,...parts(k)).state;
  assert(G.huntDone(s));assert.equal(s.misses,0);
 }
});
test('Fret Hunt counts a miss and ignores a repeat tap',()=>{
 let s=G.startHunt('C');const wrong=G.huntTap(s,6,0);assert.equal(wrong.result,'wrong');assert.equal(wrong.state.misses,1);
 s=G.huntTap(wrong.state,2,1).state;assert.equal(G.huntTap(s,2,1).result,'ignored');assert(G.huntReveal(s).helped);
});
test('every Shape Builder chord has a playable shape that the rules accept',()=>{
 for(const symbol of [...G.CHORD_SETS.known,...G.CHORD_SETS.all]){
  let s=G.startBuild(symbol);
  for(const n of G.exampleShape(s.chord))s=G.buildTap(s,n.string,n.fret).state;
  assert(G.buildDone(s),symbol);assert.equal(s.misses,0);assert.match(G.inversionName(s.placed),/position|inversion/);
 }
});
test('Shape Builder rejects outside notes, refuses far notes and lifts a repeat tap',()=>{
 let s=G.startBuild('C');
 assert.equal(G.buildTap(s,3,6).result,'wrong');
 s=G.buildTap(s,3,5).state;assert.equal(s.placed[0].role,'root');
 assert.equal(G.buildTap(s,6,0).result,'far');
 assert.equal(G.buildTap(s,3,5).state.placed.length,0);
});
test('Closest Chord: every route has a reachable closest answer at every change',()=>{
 for(const route of G.ROUTES){
  let s=G.startClosest(route);
  while(!s.finished){
   assert(s.closest.every(n=>s.frets.includes(n.fret)),route.join(' '));
   assert(s.best<=8,route.join(' ')+' moves '+s.best);
   for(const n of s.closest)s=G.closestTap(s,n.string,n.fret).state;
   assert(G.closestSolved(s));s=G.closestNext(s);
  }
  assert.equal(s.clean,route.length-1);
 }
});
test('Closest Chord does not accept a longer move',()=>{
 let s=G.startClosest(['C','F']);
 const longer=G.shapesOf(s.chord,G.TOP,s.frets).find(x=>G.movement(s.from,x)>s.best);
 let r;for(const n of longer){r=G.closestTap(s,n.string,n.fret);s=r.state;}
 assert.equal(r.result,'longer');assert(!G.closestSolved(s));assert.equal(G.closestNext(s),s);
 assert(G.closestSolved(G.closestReveal(s)));
});
const memory=(data={})=>({getItem:k=>k in data?data[k]:null,setItem:(k,v)=>{data[k]=v;},data});
test('bests keep the better score and never overwrite unreadable data',()=>{
 const m=memory();
 assert(record('a',5,{},m).improved);assert(!record('a',7,{},m).improved);assert(record('a',3,{},m).improved);assert.equal(bestFor('a',m),3);
 record('b',2,{higher:true},m);assert.equal(record('b',1,{higher:true},m).best,2);
 const bad=memory({[KEY]:'{"version":9}'});assert(!record('a',1,{},bad).saved);assert.equal(bad.data[KEY],'{"version":9}');
 assert(!record('a',1,{},null).saved);
});
