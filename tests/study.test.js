import {fakeDb} from './fake-db.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,LESSONS,lessonById} from '../js/curriculum/catalog.js';
import {DAY,blankCourse,itemProgress,applyCourse,questionFor,validCourse,COURSE_KEY} from '../js/curriculum/model.js';
import {GAMES,planRound,reviewQueue,studyQuestion,queueAfter} from '../js/curriculum/study-model.js';
import {structureDiagram,fretChoices} from '../js/curriculum/visual.js';
const at=Date.parse('2027-01-01T12:00:00Z');
function step(s,id,when=at,type=null){
 const q=questionFor(id,itemProgress(s,id),when);assert(q);
 return applyCourse(s,{id,at:when,expectedRevision:s.revision,type:type|| (q.stage==='discover'?'introduce':'answer'),answer:q.answer,elapsedMs:0});
}
test('all expanded lessons have correct visual targets, old stable facts and playable game groups',()=>{
 assert.equal(LESSONS.filter(l=>l.group==='Fretboard').length,24);
 for(const item of Object.values(ITEMS))if(item.visual){assert.equal(item.visual.notes[item.visual.target],item.answer);assert.equal(item.visual.labels.length,item.visual.notes.length);}
 assert.deepEqual(lessonById('f-key-other').items.map(id=>ITEMS[id].answer),['Gm','Am','Dm','Edim']);
 assert.deepEqual(lessonById('am-penta-2').items.map(id=>ITEMS[id].answer),['E','G']);
 for(const g of GAMES){const ids=planRound(blankCourse(),{mode:'game',group:g.group,now:at});assert(ids.length);assert(ids.every(id=>lessonById(ITEMS[id].lesson).group===g.group));assert(ids.every(id=>studyQuestion(blankCourse(),id,at).stage==='discover'));}
});
test('adaptive deck prioritises due facts and repairs, new cards are deliberate and grouped',()=>{
 const a=LESSONS[0].items[0],b=LESSONS[0].items[1],c=LESSONS[0].items[2];let s=blankCourse();
 assert.deepEqual(planRound(s,{mode:'review',now:at}),[]);
 assert.deepEqual(planRound(s,{mode:'new',now:at}),[a,b,c]);
 s=step(s,a);s=step(s,a);s=step(s,a);s=step(s,b);s=step(s,b,at,'hint');s=step(s,c);
 assert.deepEqual(reviewQueue(s,at),[b,c]);assert.deepEqual(reviewQueue(s,at+DAY),[a,b,c]);
 assert.deepEqual(planRound(s,{mode:'review',group:'Triads',now:at+DAY}),[]);
 assert.deepEqual(planRound(s,{mode:'review',limit:1,now:at+DAY}),[a]);
 assert(validCourse(s));
});
test('reveals count as misses; games share exactly the lesson schedule, and early replay does not mutate it',()=>{
 const lesson=lessonById('triad-c-major'),a=lesson.items[0],b=lesson.items[1];let s=blankCourse();
 for(const id of lesson.items)for(let i=0;i<3;i++)s=step(s,id);
 const before=structuredClone(s),ids=planRound(s,{mode:'game',group:'Triads',lessonId:lesson.id,now:at+1});
 assert.deepEqual(ids,[a,b]);const practice=studyQuestion(s,a,at+1);assert(practice.practice);assert.deepEqual(queueAfter(ids,a,s,practice),[b]);assert.deepEqual(s,before);
 assert.throws(()=>step(s,a,at+1));
 const due=studyQuestion(s,a,at+DAY);assert(!due.practice);s=step(s,a,at+DAY,'hint');assert.equal(itemProgress(s,a).stage,1);assert.equal(itemProgress(s,a).reviews,0);
 assert.deepEqual(queueAfter(ids,a,s,due),[b,a]);assert.equal(studyQuestion(s,a,at+DAY).stage,'guided');assert(validCourse(s));
});
function fakeEl(tag='div'){
 return {tag,children:[],dataset:{},attrs:{},listeners:{},hidden:false,disabled:false,textContent:'',value:'',className:'',classList:{toggle(){}},
 append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},setAttribute(k,v){this.attrs[k]=String(v);},addEventListener(k,fn){this.listeners[k]=fn;},focus(){},
 click(){if(!this.disabled&&!this.hidden)this.listeners.click?.();},querySelector(q){return all(this).find(n=>n.tag===q||q==='[aria-pressed=true]'&&n.attrs['aria-pressed']==='true')||null;}};
}
const all=n=>[n,...n.children.flatMap(all)];
test('visuals conceal independent target and direct fret controls respect orientation',()=>{
 const old=globalThis.document;globalThis.document={createElement:fakeEl};try{
  const host=fakeEl(),item=ITEMS['triad-c-major:0'];assert(structureDiagram(host,item,{reveal:false}));assert.deepEqual(all(host).filter(n=>n.tag==='strong').map(n=>n.textContent),['C','—','—']);
  structureDiagram(host,item,{reveal:true});assert.deepEqual(all(host).filter(n=>n.tag==='strong').map(n=>n.textContent),['C','E','G']);
  const fret=ITEMS['string-6-landmarks:0'];let selected=null;fretChoices(host,fret,{reverse:true},{left:true,onSelect:v=>selected=v});
  const buttons=all(host).filter(n=>n.tag==='button');assert.equal(buttons.length,13);assert.equal(buttons[0].attrs['aria-label'],'Fret 12');assert.equal(buttons.at(-1).attrs['aria-label'],'Fret 0');buttons[9].click();assert.equal(selected,'3');
 }finally{globalThis.document=old;}
});

