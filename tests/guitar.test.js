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
  const want=new Set(buildChord(c.id[0],c.id.endsWith('m')?'minor':'major').notes.map(n=>n.pitchClass)),got=sounding(c).map(([s,f])=>positionAt(board,s,f).pitchClass);
  assert.deepEqual(new Set(got),want,c.id);assert.equal(got[0],buildChord(c.id[0],c.id.endsWith('m')?'minor':'major').notes[0].pitchClass);
  assert.equal(new Set(fretted(c).map(n=>n.finger)).size,fretted(c).length);assert(c.frets.every((f,i)=>!!f===!!c.fingers[i]));
 }
 assert.match(spoken(OPEN_CHORDS.Am),/Don’t play the low E string/);
 assert.match(spoken(OPEN_CHORDS.D),/Don’t play the low E and A strings/);
 assert.deepEqual(OPEN_CHORDS.D.frets,[null,null,0,2,3,2]);
 assert.deepEqual(OPEN_CHORDS.A.frets,[null,0,2,2,2,0]);
 assert.deepEqual(OPEN_CHORDS.E.frets,[0,2,2,1,0,0]);
 assert.deepEqual(OPEN_CHORDS.D.fingers,[0,0,0,1,3,2]);
});
test('the tuning facts name frets that really match the next string',()=>{
 for(const id of lessonById('tune-up').items.slice(2)){const {target,given:[open]}=ITEMS[id];assert.equal(midiAt(target.string,target.fret),midiAt(open.string,open.fret));}
});
test('each new lesson teaches every fact, then recalls it, in one clean run',()=>{
 assert.deepEqual(UNITS[0].lessons,['open-low','open-high','tune-up','chord-box','open-em','open-am']);
 for(const id of [...UNITS[0].lessons,...UNITS[1].lessons]){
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
test('First changes follows First sounds and precedes the notes unit, with recall in every lesson',()=>{
 assert.deepEqual(UNITS[1].lessons,['open-d','open-a','open-e','count-beats','up-strums','first-progression-a']);
 assert.equal(UNITS[2].id,'unit-1');
 assert.equal(ITEMS['open-d:3'].answer,'D string');assert.match(ITEMS['open-d:3'].explain,/Low E and A strings/);
 assert.equal(ITEMS['open-a:3'].answer,'A string');assert.equal(ITEMS['open-e:3'].answer,'Low E string');
 for(const id of UNITS[1].lessons){
  const lesson=buildLesson(id);
  for(const fact of lesson.facts){
   const intro=lesson.steps.findIndex(s=>s.teaches?.includes(fact)),guide=lesson.steps.findIndex(s=>s.practice&&(s.fact===fact||s.targets?.some(t=>t.fact===fact))),recall=lesson.steps.findIndex(s=>s.recall&&(s.fact===fact||s.targets?.some(t=>t.fact===fact)));
   assert(intro>=0&&guide>intro&&recall>guide,id+' '+fact);
  }
 }
});
test('Guitar time practises only the skills learned; the finished progression is two passes in A',()=>{
 const steps=(chords,options)=>S.guitarSteps(chords,options);
 assert(!steps(['A','D'],{progression:true}).some(s=>s.id==='progression-a'));
 assert(!steps(['A','D','E']).some(s=>s.id==='progression-a'));
 const all=steps(['Em','Am','D','A','E'],{upStrums:true,progression:true});
 assert.equal(all.at(-1).id,'progression-a');
 assert.deepEqual(all.at(-1).bars.map(b=>b.chord),['A','D','E','A','A','D','E','A']);
 const up=all.find(s=>s.id==='up-strums');assert.equal(up.subdivisions,2);
 assert.deepEqual(up.bars.map(b=>b.chord),['A','A','A','A']);
 assert.deepEqual(all.find(s=>s.kind==='changes').pair,['A','D']);
 assert.deepEqual(steps(['Em','Am','D','A']).find(s=>s.kind==='changes').pair,['D','A']);
 assert.deepEqual(S.guitarSkills(blankCourse()),{chords:[],upStrums:false,progression:false});
 let c=blankCourse();for(const id of ['open-d','open-a','open-e','up-strums','first-progression-a']){
  for(const fact of lessonById(id).items)for(const type of ['seen','guided','recalled']){
   const action=planAction(c,{id:fact,type},{at});assert(action);c=applyCourse(c,{...action,elapsedMs:0});
  }
 }
 assert.deepEqual(S.guitarSkills(c),{chords:['D','A','E'],upStrums:true,progression:true});
});
test('down-up cues preserve four count-in beats, then alternate every half-beat',()=>{
 assert.deepEqual(S.strokeCues(2),['1 ↓','& ↑','2 ↓','& ↑','3 ↓','& ↑','4 ↓','& ↑']);
 assert.equal(S.strokeAt(500,60,4,2).slot,0);
 assert.equal(S.strokeAt(3500,60,4,2).slot,6);
 assert.equal(S.strokeAt(4000,60,4,2).slot,0);
 assert.equal(S.strokeAt(4499,60,4,2).slot,0);
 assert.equal(S.strokeAt(4500,60,4,2).slot,1);
 assert.equal(S.strokeAt(5000,60,4,2).slot,2);
 assert.equal(S.strokeAt(7500,60,4,2).slot,7);
 assert.equal(S.strokeAt(8000,60,4,2).slot,0);
 assert.equal(S.strokeAt(19999,60,4,2).over,false);
 assert.equal(S.strokeAt(20000,60,4,2).over,true);
});
test('new Guitar time rewards pay only once per distinct part, and keep old change bests',()=>{
 let r=seedRewards(null,at);const old=S.guitarSteps(['Em','Am']),now=S.guitarSteps(['Em','Am','D','A','E'],{upStrums:true,progression:true});
 for(const step of old)r=rewardGame(r,{item:'guitar:'+step.id,amount:XP.guitar,at}).rewards;
 let total=0;for(let n=0;n<2;n++)for(const step of now){const x=rewardGame(r,{item:'guitar:'+step.id,amount:XP.guitar,at});total+=x.gain;r=x.rewards;}
 assert.equal(total,5*XP.guitar);assert(validRewards(r));
 assert.deepEqual(mergeBests({'changes:Em-Am':21},{'changes:A-D':12}),{'changes:Em-Am':21,'changes:A-D':12});
});
test('Guitar time controller shows silent half-beat cues and changes chord diagrams at the right bar',async()=>{
 const {connectGuitar}=await import('../js/guitar/player.js');
 const elements=new Map(),listeners={},old={document:globalThis.document,performance:globalThis.performance,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval};
 let now=0,frame=null,finish=null;
 function el(tag='div'){
  return {tag,children:[],dataset:{},attrs:{},listeners:{},style:{setProperty(){}},hidden:false,open:false,textContent:'',
   append(...v){this.children.push(...v);},prepend(...v){this.children.unshift(...v);},replaceChildren(...v){this.children=v;this.textContent='';},
   setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){this.listeners[k]=fn;},click(){this.listeners.click?.();},
   focus(){},showModal(){this.open=true;},close(){this.open=false;this.listeners.close?.();},querySelector(){return null;}};
 }
 const $=id=>{if(!elements.has(id))elements.set(id,el());return elements.get(id);};
 const rewards=[];
 try{
  globalThis.document={getElementById:$,createElement:el,createElementNS:(_ns,tag)=>el(tag),documentElement:{classList:{add(){},remove(){}}},querySelector:()=>null,addEventListener:(k,fn)=>{listeners[k]=fn;}};
  globalThis.performance={now:()=>now};globalThis.setInterval=fn=>{frame=fn;return 1;};globalThis.clearInterval=()=>{frame=null;};
  const guitar=connectGuitar({run:{begin(){},gain(){},track(p){return p;},finish(s){finish=s;}},skills:()=>({chords:['D','A','E'],upStrums:true,progression:true}),onReward:r=>{rewards.push(r.item);return 0;}});
  const go=()=>$('guitar-go').click(),skip=()=>$('guitar-other').click();
  guitar.open();assert.equal($('guitar-title').textContent,'Tune up');
  skip();for(let i=0;i<3;i++){skip();skip();}
  assert.equal($('guitar-title').textContent,'Down-up strumming');go();
  assert.equal($('guitar-beats').children.length,8);assert(!$('guitar-beats').hidden);
  now=4080;frame();assert.equal($('guitar-now').textContent,'A · 1 ↓');
  now=4580;frame();assert.equal($('guitar-now').textContent,'A · & ↑');assert.equal($('guitar-beats').children[1].dataset.on,'true');
  now=20080;frame();assert.equal($('guitar-result').textContent,'That’s the whole round');go();
  assert.equal($('guitar-title').textContent,'One-minute changes');skip();
  assert.equal($('guitar-title').textContent,'Your progression in A');
  const began=now+80;go();assert.equal($('guitar-beats').children.length,4);
  for(const [bar,chord] of ['A','D','E','A','A','D','E','A'].entries()){
   now=began+4000+bar*4000;frame();assert.equal($('guitar-now').textContent,chord);
   assert.match($('guitar-box').children[0].children[0].attrs['aria-label'],new RegExp(OPEN_CHORDS[chord].name));
  }
  now=began+36000;frame();assert.equal($('guitar-go').textContent,'Finish');go();
  assert.deepEqual(rewards,['guitar:up-strums','guitar:progression-a']);assert.equal(finish.step,'game');assert.equal(finish.title,'Guitar time done');
 }finally{
  for(const [key,value] of Object.entries(old))globalThis[key]=value;
 }
});
