import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ROOTS,defaultExplorer,rangeFor,updateExplorer,buildExplorerView,moveFocus,displaySpelling} from '../js/explorer/model.js';
import {SCALES,CHORDS,buildScale,buildChord,pitchClassOf} from '../js/theory/index.js';
const cells=v=>v.rows.flatMap(r=>r.cells);
test('explorer defaults and adaptive windows (12, 22, 24 frets)',()=>{
 for(const fretCount of [12,22,24]){
  const s=defaultExplorer();
  const desktop=buildExplorerView(s,{fretCount}),mobile=buildExplorerView(s,{fretCount,compact:true});
  assert.equal(cells(desktop).length,6*(fretCount+1));
  assert.equal(cells(mobile).length,36);
  assert.deepEqual(mobile.frets,[0,1,2,3,4,5]);
  for(const range of ['auto','full','five','seven']){
   const x={...s,range,start:999},r=rangeFor(x,fretCount,true);
   assert(r.start>=0&&r.end===fretCount);
   assert.equal(r.end-r.start+1,r.count);
  }
 }
});
test('range navigation clamps, includes open and final frets, and tolerates changed guitar size',()=>{
 let s=defaultExplorer();
 for(let i=0;i<8;i++)s=updateExplorer(s,{type:'step',direction:1},24,true);
 assert.deepEqual(rangeFor(s,24,true),{start:19,end:24,count:6,maxStart:19});
 assert.equal(rangeFor(s,12,true).end,12);
 for(let i=0;i<8;i++)s=updateExplorer(s,{type:'step',direction:-1},24,true);
 assert.equal(rangeFor(s,24,true).start,0);
 s=updateExplorer(s,{type:'start',value:10},24,true);assert.equal(rangeFor(s,24,true).start,10);
 const full=updateExplorer(s,{type:'set',key:'range',value:'full'},24,true);
 assert.equal(rangeFor(full,24,true).start,0);
});
test('string filtering keeps at least one string and clears inaccessible selected notes',()=>{
 let s=defaultExplorer();
 s=updateExplorer(s,{type:'select',string:3,fret:2},24);
 s=updateExplorer(s,{type:'toggle-string',string:3},24);assert.equal(s.selected,null);
 for(const string of [1,2,4,5,6])s=updateExplorer(s,{type:'toggle-string',string},24);
 assert.equal(s.strings.length,1);assert.equal(buildExplorerView(s).rows.length,1);
 s=updateExplorer(s,{type:'all-strings'},24);assert.equal(s.strings.length,6);
 assert.throws(()=>updateExplorer(s,{type:'toggle-string',string:7},24));
 assert.throws(()=>updateExplorer(s,{type:'select',string:1,fret:25},24));
 assert.throws(()=>updateExplorer(s,{type:'set',key:'mode',value:'constructor'},24));
});
test('scales and chords match theory engine pitch classes and contextual spelling',()=>{
 const s=defaultExplorer(),v=buildExplorerView({...s,root:'C#'});
 const inside=cells(v).filter(c=>c.inPattern),pcs=buildScale('C#','major').notes.map(n=>n.pitchClass);
 assert(inside.every(c=>pcs.includes(c.pitchClass)));
 assert(inside.some(c=>c.note.name==='B#3'));
 assert.equal(v.triad.symbol,'C#');assert(inside.some(c=>c.role==='chord'&&c.note.spelling==='E#'));
 const chord=buildExplorerView({...s,mode:'chord',root:'B',chord:'diminished7'});
 assert.equal(chord.pattern.symbol,'Bdim7');assert(chord.rows.flatMap(r=>r.cells).some(c=>c.inPattern&&c.note.spelling==='Ab'));
 const arpeggio=buildExplorerView({...s,mode:'arpeggio',chord:'minor7'});
 assert.deepEqual(cells(arpeggio).map(c=>c.inPattern),cells(buildExplorerView({...s,mode:'chord',chord:'minor7'})).map(c=>c.inPattern));
 for(const scale of Object.keys(SCALES)){
  const view=buildExplorerView({...s,scale});
  if(view.triad)assert(view.triad.notes.every(n=>view.pattern.notes.some(p=>p.pitchClass===n.pitchClass)));
 }
});
test('selection reveals outside notes, matches octave-equivalent positions, and clears',()=>{
 let s=defaultExplorer();
 s=updateExplorer(s,{type:'select',string:6,fret:2},24);
 const v=buildExplorerView(s);
 assert.equal(v.selectedPosition.note.name,'Gb2');assert.equal(v.selectedPosition.inPattern,false);assert(v.selectedPosition.visible);
 assert(cells(v).filter(c=>c.match).every(c=>c.pitchClass===6));
 assert.equal(v.matchingCount,cells(v).filter(c=>c.pitchClass===6).length);
 assert.equal(cells(v).filter(c=>c.selected).length,1);
 s=updateExplorer(s,{type:'select',string:6,fret:2},24);assert.equal(s.selected,null);
});
test('label options, note mode, enharmonic reference, and root note consistency',()=>{
 const s=defaultExplorer(),loc=(v,fret)=>v.rows.find(r=>r.string===1).cells.find(c=>c.fret===fret);
 assert.equal(displaySpelling('F##'),'F♯♯');
 assert.equal(loc(buildExplorerView({...s,root:'E'}),0).label,'E');
 assert.equal(loc(buildExplorerView({...s,root:'E',labels:'degrees'}),0).label,'1');
 assert.equal(loc(buildExplorerView({...s,root:'E',labels:'intervals'}),0).label,'P1');
 assert.equal(loc(buildExplorerView({...s,labels:'pattern'}),0).label,'');
 const notes=buildExplorerView({...s,mode:'notes',preference:'flats'});
 assert(cells(notes).every(c=>c.visible&&c.inPattern));
 assert.equal(loc(notes,2).label,'G♭');
});
test('handedness reverses visual fret order, arrows use visual grid, string numbers unchanged',()=>{
 const s={...defaultExplorer(),range:'five',strings:[1,3,6]},l=buildExplorerView(s,{orientation:'left'});
 assert.deepEqual(l.frets,[4,3,2,1,0]);assert.deepEqual(l.rows.map(r=>r.string),[1,3,6]);
 assert.deepEqual(moveFocus(l,1,3,'ArrowLeft'),{string:1,fret:4});
 assert.deepEqual(moveFocus(l,1,3,'ArrowRight'),{string:1,fret:2});
 assert.deepEqual(moveFocus(l,1,3,'ArrowDown'),{string:3,fret:3});
 assert.deepEqual(moveFocus(l,6,0,'ArrowDown'),{string:6,fret:0});
 assert.deepEqual(moveFocus(l,1,3,'Home'),{string:1,fret:4});
 assert.equal(moveFocus(l,1,3,'Enter'),null);
});
test('all root spellings and scale/chord definitions render in compact layout',()=>{
 const s={...defaultExplorer(),range:'five'};
 for(const root of ROOTS)for(const labels of ['notes','intervals','degrees','pattern']){
  for(const [mode,ids] of [['notes',['major']],['scale',Object.keys(SCALES)],['chord',Object.keys(CHORDS)],['arpeggio',Object.keys(CHORDS)]]){
   for(const id of ids){const v=buildExplorerView({...s,mode,root,labels,scale:id,chord:id});assert.equal(cells(v).length,30);assert(cells(v).filter(c=>c.role==='root').every(c=>c.pitchClass===pitchClassOf(root)));}
  }
 }
});
test('explorer HTML controls and static assets wired into shell',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),controller=await readFile(new URL('../js/explorer/controller.js',import.meta.url),'utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const m of controller.matchAll(/\$\('([^']+)'\)/g))assert(ids.includes(m[1]),m[1]+' missing');
 assert(html.includes('href="./css/explorer.css"'));assert(!html.includes('fret-placeholder'));
});
