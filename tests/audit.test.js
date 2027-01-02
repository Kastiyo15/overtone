import {RETIRED} from '../js/curriculum/catalog.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {blankCourse,GUIDED_PATH,PATH,recommend,applyCourse,itemProgress,questionFor,DAY,validCourse} from '../js/curriculum/model.js';
import {ITEMS} from '../js/curriculum/catalog.js';
import {NEXT_CONTENT} from '../js/curriculum/next-content.js';
import {buildDeck} from '../js/cards/deck.js';
import {planSession} from '../js/session/plan.js';
import {cardFor} from '../js/session/card.js';
import {createNeck} from '../js/lessons/neck.js';
import {createWakeGuard} from '../js/guitar/wake.js';
import {connectRun} from '../js/rewards/run.js';
import {watchOffline} from '../js/pwa.js';
import {connectViewer} from '../js/viewer.js';
const at=Date.parse('2027-01-01T12:00:00Z');
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
function learn(s,ids){for(const id of ids)for(let i=0;i<3;i++){const q=questionFor(id,itemProgress(s,id),at);s=applyCourse(s,{id,type:q.stage==='discover'?'introduce':'answer',answer:q.answer,at,expectedRevision:s.revision,elapsedMs:0});}return s;}
test('guided path ends without introducing supplemental lessons; existing supplemental reviews remain eligible',()=>{
 const first=recommend(blankCourse());assert.deepEqual(buildDeck(blankCourse(),'all',at),GUIDED_PATH.find(l=>l.items.some(id=>!RETIRED.has(id))).items.slice(0,4));
 const guide=new Set(GUIDED_PATH.map(l=>l.id)),legacy=PATH.find(l=>!guide.has(l.id));
 const state=learn(blankCourse(),GUIDED_PATH.flatMap(l=>l.items));
 assert(validCourse(state));assert.equal(recommend(state),null);assert.equal(planSession(state,at).lesson,null);assert(planSession(state,at).minutes>0);
 const withLegacy=learn(state,[legacy.items[0]]);assert.equal(recommend(withLegacy),null);assert(planSession(withLegacy,at+DAY).due>planSession(state,at+DAY).due);
 assert(buildDeck(state,'all',at).every(id=>guide.has(ITEMS[id].lesson)));
});
test('new shape cards use the exact taught fret windows and CSS supports every column count',async()=>{
 const counts=new Set();
 for(const l of NEXT_CONTENT)for(const [i,f] of l.facts.entries())if(f.fact.kind==='spot'){
  const card=cardFor(blankCourse(),l.id+':'+i,at);assert.deepEqual(card.neck.frets,f.diagram.frets);counts.add(card.neck.frets.length);
 }
 assert(counts.has(3));assert(counts.has(6));
 const css=await readFile(new URL('../css/lesson.css',import.meta.url),'utf8');
 for(let i=1;i<=13;i++)assert(css.includes('[data-frets="'+i+'"]'),String(i));
});
function fakeElement(tag='div'){
 const cls=new Set();
 return {tag,children:[],attrs:{},dataset:{},listeners:{},style:{},hidden:false,open:false,tabIndex:0,classList:{add(...c){c.forEach(v=>cls.add(v));},remove(...c){c.forEach(v=>cls.delete(v));},toggle(c,on){on?cls.add(c):cls.delete(c);}},append(...n){this.children.push(...n);},replaceChildren(...n){this.children=n;},get firstChild(){return this.children[0];},get firstElementChild(){return this.children[0];},setAttribute(k,v){this.attrs[k]=String(v);},addEventListener(k,fn){this.listeners[k]=fn;},focus(){this.focused=true;},showModal(){this.open=true;},close(){this.open=false;this.listeners.close?.();}};
}
test('read-only necks expose the diagram and no answer tab stops; active necks have one roving stop',()=>{
 const previous=globalThis.document;globalThis.document={createElement:fakeElement};
 try{
  const host=fakeElement(),taps=[],neck=createNeck(host,{onTap:(s,f)=>taps.push([s,f])});
  const data={frets:[1,2],marks:[{string:3,fret:2,label:'A',role:'root'}],label:'Practice shape'};
  neck.render(data);const grid=host.firstChild,cells=grid.children.filter(c=>c.tag==='button');assert.equal(cells.length,12);assert.equal(host.attrs.role,'img');assert.match(host.attrs['aria-label'],/fret 2, A, root/);assert(cells.every(c=>c.tabIndex===-1));cells[0].listeners.click();assert.equal(taps.length,0);
  neck.render({...data,interactive:true,left:true});const active=host.firstChild.children.filter(c=>c.tag==='button');assert.equal(active.filter(c=>c.tabIndex===0).length,1);assert.equal(active[0].dataset.fret,'2');active[0].listeners.click();assert.deepEqual(taps,[[1,2]]);assert.equal(active[0].tabIndex,0);
 }finally{globalThis.document=previous;}
});
test('wake lock arriving after stop is released and cannot replace the next round lock',async()=>{
 const a=deferred(),b=deferred(),requests=[a,b],released=[],guard=createWakeGuard(()=>requests.shift().promise);
 const x=guard.start();await guard.stop();const y=guard.start();
 b.resolve({release(){released.push('new');}});await y;a.resolve({release(){released.push('old');}});await x;assert.deepEqual(released,['old']);
 await guard.stop();assert.deepEqual(released,['old','new']);await guard.stop();assert.equal(released.length,2);
});
test('dismissing finish cannot cancel step saving or leak delayed XP into a new activity',async()=>{
 const prev={document:globalThis.document,matchMedia:globalThis.matchMedia},map=new Map(),counter=fakeElement(),steps=[];
 const $=id=>{if(!map.has(id))map.set(id,fakeElement());return map.get(id);};$('finish-bar').append(fakeElement());
 globalThis.document={getElementById:$,createElement:fakeElement,querySelectorAll:()=>[counter],querySelector:()=>null,documentElement:fakeElement()};globalThis.matchMedia=()=>({matches:true});
 try{
  const run=connectRun({complete:async id=>{steps.push(id);return {gain:5};}});
  run.begin();const oldGain=run.scopedGain(),save=deferred();run.track(save.promise.then(oldGain));const finish=run.finish({title:'Lesson done',step:'learn'});
  run.close();run.begin();run.gain(3);save.resolve(10);await finish;
  assert.deepEqual(steps,['learn']);assert.equal(counter.textContent,'3 XP');assert(!$('finish-screen').open);
 }finally{Object.assign(globalThis,prev);}
});
test('offline registration reports waiting update without activating or reloading',async()=>{
 const messages=[],listeners={},reg={waiting:{},addEventListener(k,fn){listeners[k]=fn;},installing:null};
 const sw={controller:{},register:async(url,opts)=>{assert.equal(url,'./sw.js');assert.equal(opts.scope,'./');return reg;},ready:Promise.resolve(reg)};
 assert(await watchOffline(sw,m=>messages.push(m)));assert.match(messages[0],/Ready to use offline/);assert.match(messages.at(-1),/Update ready/);
 reg.waiting=null;let change;reg.installing={state:'installing',addEventListener(k,f){change=f;}};listeners.updatefound();reg.installing.state='installed';change();assert.match(messages.at(-1),/Update ready/);
 assert.equal(await watchOffline(null,m=>messages.push(m)),false);
});
test('MySpace navigation accepts only a verified parent, session and internal route',()=>{
 const messages=[],parent={postMessage(m){messages.push(m);}},location={origin:'https://example.test',protocol:'https:',hostname:'example.test',hash:'#home'};let handle;
 const win={location,parent,addEventListener(k,f){handle=f;},removeEventListener(){}},doc={documentElement:fakeElement()};
 const id='a8d923ca-7af0-4acf-95a7-ff3ca89454ab',wrong='a8d923ca-7af0-4acf-95a7-ff3ca89454ac';
 const send=(type,extra={},origin=location.origin,source=parent)=>handle({origin,source,data:{contractVersion:1,appId:'overtone',sessionId:id,type,...extra}});
 const viewer=connectViewer({win,doc});send('myspace:navigate',{routeId:'learn'});assert.equal(location.hash,'#home');send('myspace:init');assert.equal(messages[0].type,'myspace:ready');
 send('myspace:navigate',{routeId:'learn'},'https://untrusted.test');send('myspace:navigate',{routeId:'learn'},location.origin,{});send('myspace:navigate',{routeId:'learn',sessionId:wrong});send('myspace:navigate',{routeId:'external'});assert.equal(location.hash,'#home');
 send('myspace:navigate',{routeId:'learn'});assert.equal(location.hash,'#learn');viewer.destroy();
});
