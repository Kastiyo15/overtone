import {RETIRED} from '../js/curriculum/catalog.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ITEMS,lessonById,showNote,noteAt} from '../js/curriculum/catalog.js';
import {NEXT_CONTENT,ADVANCED_IDS} from '../js/curriculum/next-content.js';
import {SOLO_IDS,SOLO_BOXES,SOLO_LINK,SOLO_FRETS} from '../js/guitar/solo.js';
import {blankCourse,applyCourse,itemProgress,validCourse,lessonProgress,recommend} from '../js/curriculum/model.js';
import {soloLearned,lessonAvailable,advancedUnlocked,earUnlocked} from '../js/curriculum/availability.js';
import {buildDeck,deckInfo} from '../js/cards/deck.js';
import {buildLesson} from '../js/lessons/index.js';
import {startLesson,currentStep,isDone,tap,choose,next,seenFacts} from '../js/lessons/engine.js';
import {planAction} from '../js/lessons/recorder.js';
import {createSound,midiAt} from '../js/sound.js';
import * as S from '../js/guitar/session.js';
import {listeningQuestion,ROUND_LENGTH,connectListening} from '../js/release/listening.js';
import {MODES,validEar,EAR_KEY} from '../js/release/ear.js';
import {makeBundle,parseBundle,validateBundle} from '../js/release/backup.js';
import {seedRewards,rewardGame,XP,validRewards} from '../js/rewards/model.js';
import {fakeDb} from './fake-db.js';
const at=Date.parse('2027-01-01T12:00:00Z');
const save=(c,events)=>{for(const e of events){const a=planAction(c,e,{at});if(a)c=applyCourse(c,{...a,elapsedMs:0});}return c;};
function learn(c,id){for(const f of lessonById(id).items)c=save(c,['seen','guided','recalled'].map(type=>({id:f,type})));return c;}
const learned=ids=>ids.reduce(learn,blankCourse());
test('all sixty-two appended facts have accurate marks and silent teach → guide → recall → use lessons',()=>{
 assert.equal(NEXT_CONTENT.length,18);assert.equal(NEXT_CONTENT.reduce((n,l)=>n+l.facts.length,0),62);
 for(const content of NEXT_CONTENT){
  const lesson=buildLesson(content.id);let c=blankCourse(),s=startLesson(lesson),guard=0;c=save(c,seenFacts(s));
  for(const step of lesson.steps){
   for(const m of [...(step.marks||[]),...(step.targets||[])]){assert(step.frets.includes(m.fret),content.id);assert.equal(showNote(noteAt(m.string,m.fret)),m.label,content.id);}
  }
  for(const f of lesson.facts){
   const teach=lesson.steps.findIndex(x=>x.teaches?.includes(f)),practice=lesson.steps.findIndex(x=>x.practice&&(x.fact===f||x.targets?.some(t=>t.fact===f))),recall=lesson.steps.findIndex(x=>x.recall&&(x.fact===f||x.targets?.some(t=>t.fact===f)));
   assert(teach>=0&&practice>teach&&recall>practice,f);
  }
  while(!isDone(s)&&guard++<60){
   const step=currentStep(s);
   if(step.kind==='place')for(const t of step.targets){const r=tap(s,t.string,t.fret);assert.equal(r.result,'right',content.id);s=r.state;c=save(c,r.events);}
   if(step.kind==='choose'){const r=choose(s,step.answer);assert.equal(r.result,'right');s=r.state;c=save(c,r.events);}
   s=next(s);c=save(c,seenFacts(s));
  }
  assert(isDone(s));assert(validCourse(c));assert(lessonProgress(c,lessonById(content.id)).complete,content.id);
  assert(lesson.steps.some(x=>x.use),content.id);
 }
});
test('A minor pentatonic boxes are the exact standard positions, share one note per string, and roots are A',()=>{
 const expected=[[[5,8],[5,7],[5,7],[5,7],[5,8],[5,8]],[[8,10],[7,10],[7,10],[7,9],[8,10],[8,10]]];
 for(const [i,box] of SOLO_BOXES.entries()){
  assert.deepEqual([6,5,4,3,2,1].map(s=>box.filter(m=>m.string===s).map(m=>m.fret)),expected[i]);
  assert.deepEqual([...new Set(box.map(m=>m.label))].sort(),['A','C','D','E','G']);assert(box.every(m=>(m.role==='root')===(m.label==='A')));
 }
 assert.equal(SOLO_LINK.length,18);
 for(let s=1;s<=6;s++)assert.equal(SOLO_BOXES[0].filter(m=>m.string===s&&SOLO_BOXES[1].some(n=>n.string===s&&n.fret===m.fret)).length,1);
});
test('advanced content is absent from recommendation and new cards before solo; prior progress stays available; ear follows modes',()=>{
 let c=blankCourse();
 assert(!advancedUnlocked(c));assert(!earUnlocked(c));assert(ADVANCED_IDS.every(id=>!lessonAvailable(c,id)));
 const total=deckInfo(c).total;assert.equal(total,335-42-RETIRED.size);
 // Completing the old guided path and first four solo lessons still locks later content.
 c=learned(SOLO_IDS.slice(0,4));assert(!soloLearned(c));assert(!advancedUnlocked(c));assert.equal(deckInfo(c).total,total);
 c=learn(c,SOLO_IDS.at(-1));assert(soloLearned(c));assert(advancedUnlocked(c));assert(!earUnlocked(c));assert.equal(deckInfo(c).total,335-RETIRED.size);
 assert(ADVANCED_IDS.every(id=>lessonAvailable(c,id)));
 c=learn(c,ADVANCED_IDS[0]);const broken=structuredClone(c);broken.items[lessonById(SOLO_IDS[0]).items[0]].stage=1;assert(advancedUnlocked(broken));
 c=ADVANCED_IDS.slice(1,-1).reduce(learn,c);assert(!earUnlocked(c));c=learn(c,ADVANCED_IDS.at(-1));assert(earUnlocked(c));assert(validCourse(c));
 assert(!buildDeck(blankCourse(),'Triads').some(id=>ADVANCED_IDS.includes(ITEMS[id].lesson)));
 assert.equal(recommend(blankCourse()).id,'open-low');
});
test('solo practical routines unlock both boxes only after their lessons, use exact note order and preserve silent free practice',()=>{
 let c=learned(SOLO_IDS.slice(0,1));assert(!S.guitarSkills(c).solo1);
 c=learn(c,SOLO_IDS[1]);let skills=S.guitarSkills(c);assert.equal(S.preferredGuitarFocus(skills),'solo');
 let steps=S.guitarSteps([],skills);assert.deepEqual(steps.map(s=>s.id),['tune','solo-box1','solo-free']);
 assert.deepEqual(steps[2].board.context,SOLO_BOXES[0]);
 c=SOLO_IDS.slice(2).reduce(learn,c);skills=S.guitarSkills(c);steps=S.guitarSteps([],skills);assert.deepEqual(steps.map(s=>s.id),['tune','solo-box1','solo-box2','solo-free']);
 for(const [i,s] of steps.slice(1,3).entries()){
  const expected=[...SOLO_BOXES[i],...[...SOLO_BOXES[i]].reverse()];
  assert.equal(s.bars.length,6);assert(s.backing);
  for(let j=0;j<24;j++){const frame=S.guitarBoardAt(s,{bar:Math.floor(j/4),beat:j%4});assert.deepEqual(frame.current.marks,[expected[j]]);assert.equal(frame.marks.filter(m=>m.active).length,1);}
 }
 const free=steps.at(-1);assert.deepEqual(free.board.frets,SOLO_FRETS[2]);assert.deepEqual(S.guitarBoardAt(free,{bar:0,beat:0}).marks,SOLO_LINK);assert(free.bars.every(b=>b.label==='Your phrase'));
});
test('barres, seventh chord voicings, arpeggio routes and seven relative modes match independent pitch fixtures',()=>{
 const shape=id=>NEXT_CONTENT.find(l=>l.id===id).facts[0].diagram.marks;
 const frets=id=>shape(id).map(m=>[m.string,m.fret]);
 assert.deepEqual(frets('barre-e'),[[6,1],[5,3],[4,3],[3,2],[2,1],[1,1]]);
 assert.deepEqual(frets('barre-a'),[[5,2],[4,4],[3,4],[2,3],[1,2]]);
 for(const [id,wanted] of [['seventh-major',['C','E','G','B']],['seventh-minor',['A','C','E','G']],['seventh-dominant',['G','B','D','F']]])assert.deepEqual(new Set(shape(id).map(x=>x.label)),new Set(wanted));
 for(const [id,steps] of [['arp-c',[0,4,7,12]],['arp-a',[0,3,7,12]]]){const midi=shape(id).map(m=>midiAt(m.string,m.fret));assert.deepEqual(midi.map(n=>n-midi[0]),steps);}
 const patterns={C:[0,2,4,5,7,9,11,12],D:[0,2,3,5,7,9,10,12],E:[0,1,3,5,7,8,10,12],F:[0,2,4,6,7,9,11,12],G:[0,2,4,5,7,9,10,12],A:[0,2,3,5,7,8,10,12],B:[0,1,3,5,6,8,10,12]};
 for(const l of NEXT_CONTENT.filter(l=>l.id.startsWith('modes-')))for(const f of l.facts.filter(f=>f.fact.kind==='spot')){
  const marks=f.diagram.marks,ns=marks.map(m=>midiAt(m.string,m.fret));assert.deepEqual(ns.map(n=>n-ns[0]),patterns[marks[0].label]);assert.equal(marks[0].label,marks.at(-1).label);
 }
});
test('listening questions stay in legacy history indices and reward same-day answers once',()=>{
 let ledger=seedRewards(null,at),total=0;
 for(const [mode,wanted] of [['match',[0,1,2]],['triads',[0,1]],['intervals',[2,3,6,11]]]){
  for(let i=0;i<wanted.length;i++){
   const draws=[0,(i+.1)/wanted.length],q=listeningQuestion(mode,()=>draws.shift());assert.equal(q.correct,wanted[i]);assert.deepEqual(q.options.map(o=>o.index),wanted);
   const span=MODES[mode].steps[q.correct];assert.deepEqual(q.notes,q.simultaneous?span.map(n=>48+n):[48,48+span]);
   for(let repeat=0;repeat<2;repeat++){const r=rewardGame(ledger,{item:'ear:'+mode+':'+q.correct,amount:XP.name,at});ledger=r.rewards;total+=r.gain;}
  }
 }
 assert.equal(total,9*XP.name);assert(validRewards(ledger));assert.equal(ROUND_LENGTH,5);
});
function audioStub(){
 const voices=[],param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({frequency:param(),gain:param(),playbackRate:param(),connect(){},disconnect(){},start(t){this.started=t;},stop(){this.stops=(this.stops||0)+1;}});
 class Audio{constructor(){this.currentTime=10;this.state='running';this.sampleRate=44100;this.destination={};}resume(){this.state='running';return Promise.resolve();}suspend(){this.state='suspended';return Promise.resolve();}createGain(){return node();}createOscillator(){const n=node();voices.push(n);return n;}createBuffer(){return {getChannelData:()=>new Float32Array(50000)};}createBufferSource(){const n=node();voices.push(n);return n;}}
 return {Audio,voices};
}
test('training beat and shape preview schedule audio locally and cancel on mute or stop',()=>{
 const {Audio,voices}=audioStub(),sound=createSound({AudioContext:Audio});
 assert.equal(sound.backingBeat(0),false);sound.setOn(true);sound.unlock();
 assert(sound.backingBeat(0,.1));assert.equal(voices.length,2);assert(voices.every(v=>v.started===10.1));assert.equal(voices[1].frequency.value,110);
 sound.stopBacking();assert(voices.every(v=>v.stops===2));assert(sound.backingBeat(1,.2));assert(sound.preview([57,60,62],true));assert.equal(voices.length,6);
 sound.setOn(false);assert(voices.slice(2).every(v=>v.stops>=1));assert.equal(sound.preview([57],true),false);
});
test('full-screen listening controller gates access, teaches, records five answers and preserves history',async()=>{
 const old={document:globalThis.document,AudioContext:globalThis.AudioContext},elements=new Map(),listeners={},audio=audioStub(),rewards=[];let completion,starts=0,silentGame=0;
 const el=()=>({dataset:{},children:[],listeners:{},hidden:false,disabled:false,open:false,textContent:'',value:'match',setAttribute(){},focus(){},addEventListener(k,fn){this.listeners[k]=fn;},replaceChildren(...n){this.children=n;},showModal(){this.open=true;},close(){this.open=false;this.listeners.close?.();},click(){if(!this.disabled&&!this.hidden)this.listeners.click?.();}});
 const $=id=>{if(!elements.has(id))elements.set(id,el());return elements.get(id);},tick=()=>new Promise(r=>setImmediate(r));
 globalThis.AudioContext=audio.Audio;globalThis.document={createElement:el,getElementById:$,documentElement:{classList:{add(){},remove(){}}},querySelector:()=>null,addEventListener(k,fn){listeners[k]=fn;}};
 try{
  const ui=connectListening({run:{begin(){starts++;},gain(){},track(p){return p;},finish(o){completion=o;}},onReward:r=>{rewards.push(r);return 0;},openSilent:()=>silentGame++});
  ui.setDb(fakeDb(blankCourse()));assert.equal(await ui.open(),false);
  const db=fakeDb(learned([...SOLO_IDS,...ADVANCED_IDS]),{[EAR_KEY]:{schemaVersion:1,attempts:[{id:'00000000-0000-0000-0000-000000000000',mode:'match',correct:1,answer:1,at:1}]}});
  ui.setDb(db);assert(await ui.open());assert($('listen-play').disabled);assert(!$('listen-silent').hidden);
  $('listen-silent').click();assert.equal(silentGame,1);assert(await ui.open());ui.setSilent(false);
  $('listen-play').click();await tick();assert(!$('listen-next').disabled);$('listen-next').click();
  for(let i=0;i<ROUND_LENGTH;i++){
   assert($('listen-choices').children.every(b=>b.disabled));$('listen-play').click();await tick();
   assert($('listen-choices').children.every(b=>!b.disabled));$('listen-choices').children[0].click();await tick();
   assert($('listen-choices').children.every(b=>b.disabled));$('listen-next').click();
  }
  assert.equal(completion.title,'Listening round done');assert.equal(db.rows[EAR_KEY].attempts.length,6);assert(validEar(db.rows[EAR_KEY]));assert.equal(starts,2);
 }finally{globalThis.document=old.document;globalThis.AudioContext=old.AudioContext;}
});
test('listening markup matches its controller and still has four main navigation tabs',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),js=await readFile(new URL('../js/release/listening.js',import.meta.url),'utf8');
 for(const [,id] of js.matchAll(/\$\('([^']+)'\)/g))assert(html.includes('id="'+id+'"'),id);
 assert.equal((html.match(/data-route="/g)||[]).length,4);
});

test('new facts, listening history and earned XP round-trip through the unchanged full-backup format',()=>{
 const course=learned([...SOLO_IDS,...ADVANCED_IDS]),history={schemaVersion:1,attempts:[{id:'00000000-0000-0000-0000-000000000001',mode:'intervals',correct:6,answer:6,at}]};
 const r=rewardGame(seedRewards(course,at),{item:'ear:intervals:6',amount:XP.name,at}).rewards;
 const bundle=makeBundle({settings:[['curriculum:v1',course],['ear:v1',history],['rewards:v1',r]],sessions:[],attempts:[],reviews:[]});
 assert(validateBundle(bundle));assert.deepEqual(parseBundle(JSON.stringify(bundle)),bundle);
});

test('stopping timed practice cancels scheduled clicks and changing tuning string cancels old plucks',()=>{
 const {Audio,voices}=audioStub(),sound=createSound({AudioContext:Audio});sound.setOn(true);sound.unlock();
 assert(sound.tick(true,.1));assert.equal(voices[0].started,10.1);sound.stopBacking();assert.equal(voices[0].stops,2);
 assert(sound.tone(40));assert.deepEqual(voices.slice(1).map(v=>v.started),[10,11.3,12.6]);assert(sound.tone(45));
 assert(voices.slice(1,4).every(v=>v.stops===1));sound.stopPreview();assert(voices.slice(4).every(v=>v.stops===1));
});
