import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ITEMS,GROUPS,lessonById} from '../js/curriculum/catalog.js';
import {DAY,blankCourse,applyCourse,itemProgress,questionFor} from '../js/curriculum/model.js';
import {buildDeck,deckInfo,afterCard,groupOf,DECK_SIZE,NEW_SIZE} from '../js/cards/deck.js';
import {cardFor} from '../js/session/card.js';
import * as G from '../js/games/engine.js';
import {seedRewards,rewardStep,rewardGame,stepsDone,recalledToday,rewardDay,validRewards,XP} from '../js/rewards/model.js';
import {createSound,pluckSamples,hertz,midiAt,pressSamples,pressKind} from '../js/sound.js';
import {bestLine} from '../js/play/page.js';
import {routeFromHash} from '../js/router.js';
import {fakeDb} from './fake-db.js';
import {saveStep,readRewards} from '../js/rewards/store.js';
const at=Date.parse('2027-01-01T12:00:00Z');
function learn(s,ids,when=at){for(const id of ids)for(let i=0;i<3;i++){const q=questionFor(id,itemProgress(s,id),when);s=applyCourse(s,{type:q.stage==='discover'?'introduce':'answer',id,answer:q.answer,at:when,expectedRevision:s.revision,elapsedMs:0});}return s;}
test('decks revise what is known, put due cards first and only teach new facts when a topic is thin',()=>{
 const fresh=buildDeck(blankCourse(),'all',at);assert.equal(fresh.length,NEW_SIZE);assert(fresh.every(id=>cardFor(blankCourse(),id,at).teach));
 let s=learn(blankCourse(),lessonById('tune-up').items);
 s=learn(s,lessonById('chord-box').items);
 s=learn(s,lessonById('string-6-landmarks').items,at+DAY);const deck=buildDeck(s,'all',at+DAY);
 assert(deck.length<=DECK_SIZE);assert(deck.slice(0,8).every(id=>s.items[id].dueAt<=at+DAY));assert(deck.every(id=>s.items[id]));
 for(const g of GROUPS){const d=buildDeck(s,g,at);assert(d.length>0);assert(d.every(id=>groupOf(id)===g));assert.equal(new Set(d).size,d.length);}
 assert.equal(deckInfo(s,'Guitar basics',at+DAY).due,8);
 const shown=learn(blankCourse(),lessonById('open-low').items);assert.deepEqual(buildDeck(shown,'Fretboard',at+DAY).filter(id=>lessonById('open-low').items.includes(id)),[]);assert.equal(deckInfo(shown,'all',at+DAY).due,0);
});
test('a missed early card comes round again without touching its review date',()=>{
 const s=learn(blankCourse(),lessonById('string-6-landmarks').items),[a,b,c]=lessonById('string-6-landmarks').items,q=cardFor(s,a,at).q;assert(q.practice);
 assert.deepEqual(afterCard([a,b,c],a,s,q,true),[b,c]);assert.deepEqual(afterCard([a,b,c],a,s,q,false),[b,c,a]);
});
test('Name That Note: correct names, ten rounds, and missed notes return',()=>{
 const pool=G.namePool('low',false);assert(pool.every(p=>p.fret<=5));assert(G.namePool('full',true).length===72);assert(G.namePool('full',true).every(p=>p.fret>0));
 let s=G.startName(pool,{random:()=>.3});assert.deepEqual(s.options,G.HUNT_NOTES);
 const first=s.spot,wrong=s.options.find(n=>n!==G.nameOf(s));let r=G.nameAnswer(s,wrong);assert.equal(r.result,'wrong');assert.equal(G.nameAnswer(r.state,wrong).result,'ignored');s=G.nameNext(r.state,()=>.3);
 let back=0;while(!s.over){if(s.spot===first)back=s.asked;r=G.nameAnswer(s,G.nameOf(s));assert.equal(r.result,'right');const last=r.state.spot;s=G.nameNext(r.state,()=>.3);if(!s.over)assert.notEqual(s.spot,last);}
 assert.equal(back,3);assert.equal(s.asked,G.NAME_ROUNDS);assert.equal(s.right,9);assert.equal(s.bestCombo,9);
 assert.equal(G.nameOf({spot:{string:5,fret:3}}),'C');assert.equal(G.startName(G.namePool('low',true)).options.length,12);
});
test('today’s steps pay one bonus, once, and are not counted as recall',async()=>{
 let r=seedRewards(null,at),x;for(const [step,gain] of [['learn',0],['cards',0],['game',XP.day],['game',0]]){x=rewardStep(r,{step,at});assert.equal(x.gain,gain);r=x.rewards;assert(validRewards(r));}
 assert.deepEqual(stepsDone(r,at),['learn','cards','game']);assert.deepEqual(stepsDone(r,at+DAY),[]);assert.deepEqual(recalledToday(rewardDay(r,'2027-01-01')),[]);
 x=rewardGame(r,{item:'name:5:3',amount:XP.name,at});assert.equal(x.gain,XP.name);assert.equal(recalledToday(rewardDay(x.rewards,'2027-01-01')).length,1);
 const db=fakeDb();assert.equal((await saveStep(db,'cards',['cards','game'],at)).dayDone,false);assert.equal((await saveStep(db,'game',['cards','game'],at)).gain,XP.day);assert.deepEqual(stepsDone(await readRewards(db),at),['cards','game']);
});
test('sounds are in tune, stay quiet when muted, and never throw without audio',()=>{
 assert.equal(midiAt(5,0),45);assert.equal(Math.round(hertz(midiAt(5,0))),110);
 for(const midi of [40,55,76]){const {samples,speed}=pluckSamples(midi,44100);assert(samples.every(v=>Math.abs(v)<=1));assert(Math.max(...samples.slice(0,2000))>.05);assert(Math.abs(samples.at(-1))<.01);assert(Math.abs(speed-1)<.01);}
 const mute=createSound({});mute.setOn(true);mute.unlock();assert.equal(mute.right(),false);
 let made=0;const quiet=createSound({AudioContext:class{constructor(){made++;}}});quiet.unlock();assert.equal(made,0);assert.equal(quiet.wrong(),false);
});
test('Play and Settings are pages, and every control the new screens use exists once',async()=>{
 for(const r of ['play','settings'])assert.equal(routeFromHash('#'+r),r);
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert(!/<dialog[^>]*id="settings"/.test(html));assert(html.includes('data-page="settings"'));
 for(const f of ['cards/player','play/page','rewards/run','games/player']){const js=await readFile(new URL('../js/'+f+'.js',import.meta.url),'utf8');for(const [,id] of js.matchAll(/\$\('([^'+]+)'\)/g))assert.equal(html.split('id="'+id+'"').length,2,id);}
 assert.equal(bestLine('name',{}),'Not played');assert.equal(bestLine('name',{'name:low':8,'name:low:sprint':21}),'Best 8 of 10');assert.equal(bestLine('hunt',{'hunt:calm:C':0,'hunt:timed:C':9}),'1 of 7 notes');
});
test('button presses are short and click-free, and answers never get a second sound',()=>{
 for(const kind of ['main','tap','flip']){const s=pressSamples(kind,48000),peak=Math.max(...s.map(Math.abs));assert(s.length<48000*.16);assert(peak>.1&&peak<=1,kind+peak);assert(Math.abs(s[0])<.01&&Math.abs(s.at(-1))<.01);}
 const control=(hits,o={})=>{const c={disabled:false,dataset:{},getAttribute:()=>o.off?'true':null,matches:q=>q.split(',').some(s=>hits.includes(s)),closest:q=>q.startsWith('button')?c:o.options&&q==='.game-options'?{}:null};return {closest:()=>c};};
 assert.equal(pressKind(control(['.ms-button--primary'])),'main');assert.equal(pressKind(control([])),'tap');assert.equal(pressKind(control(['#cards-turn','.ms-button--primary'])),'flip');
 for(const quiet of ['.neck-cell','.session-choice','#cards-got','[data-sound]'])assert.equal(pressKind(control([quiet])),null);
 assert.equal(pressKind(control(['.session-choice'],{options:true})),'tap');assert.equal(pressKind(control([],{off:true})),null);assert.equal(pressKind({closest:()=>null}),null);
});
