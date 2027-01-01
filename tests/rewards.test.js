import test from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS,ITEMS} from '../js/curriculum/catalog.js';
import {blankCourse,questionFor,itemProgress,applyCourse,COURSE_KEY,DAY} from '../js/curriculum/model.js';
import {saveCourse} from '../js/curriculum/store.js';
import {REWARDS_KEY,XP,GAME_DAY_CAP,validRewards,seedRewards,rewardGame,huntReward,mergeBests,neckMastery} from '../js/rewards/model.js';
import {saveGameReward,syncBests} from '../js/rewards/store.js';
import {summarizeActivity} from '../js/engagement/model.js';
import {makeBundle,parseBundle} from '../js/release/backup.js';
import {fakeDb} from './fake-db.js';
const at=Date.parse('2027-03-01T12:00:00Z'),id=LESSONS[0].items[0];
const empty={attempts:[],reviews:[],completed:0};
async function play(db,type,when,factId=id){
 let gain=0;const course=db.saved||blankCourse(),q=questionFor(factId,itemProgress(course,factId),when);
 await saveCourse(db,{id:factId,type,at:when,expectedRevision:course.revision,...(type==='answer'?{answer:q.answer}:{})},{onXP:n=>gain+=n});return gain;
}
test('lesson XP rewards recall and retention, and a looked-up answer pays less',async()=>{
 const db=fakeDb();
 assert.equal(await play(db,'introduce',at),0);assert.equal(await play(db,'answer',at),XP.guided);assert.equal(await play(db,'answer',at),XP.recall);
 assert.equal(await play(db,'answer',at+2*DAY),XP.review);assert.equal(await play(db,'answer',at+10*DAY),XP.review+XP.reviewStep);
 const other=LESSONS[0].items[1];
 await play(db,'introduce',at,other);await play(db,'answer',at,other);assert.equal(await play(db,'hint',at,other),0);
 assert.equal(await play(db,'answer',at,other),0,'guided already paid today');assert.equal(await play(db,'answer',at,other),XP.recallShown);
 assert(validRewards(db.rows[REWARDS_KEY]));
});
test('the first ledger credits earlier learning once and keeps earlier streak days',async()=>{
 let course=blankCourse();const facts=LESSONS.flatMap(l=>l.items).slice(0,5);
 for(const f of facts)for(const type of ['introduce','answer','answer'])course=applyCourse(course,{id:f,type,at,expectedRevision:course.revision,...(type==='answer'?{answer:questionFor(f,itemProgress(course,f),at).answer}:{})});
 const before=summarizeActivity({...empty,courseDays:course.days,course},at+DAY);
 assert.equal(before.level.xp,5*XP.recall);assert.equal(before.streak.current,1);
 const db=fakeDb(course);await play(db,'answer',at+2*DAY,facts[0]);
 const after=summarizeActivity({...empty,courseDays:db.saved.days,course:db.saved,rewards:db.rows[REWARDS_KEY]},at+2*DAY);
 assert.equal(after.level.xp,5*XP.recall+XP.review);
});
test('five recalls count a day; guided steps alone do not',async()=>{
 const db=fakeDb(),facts=LESSONS.flatMap(l=>l.items).slice(0,5),sum=()=>summarizeActivity({...empty,courseDays:db.saved.days,course:db.saved,rewards:db.rows[REWARDS_KEY]},at);
 for(const f of facts){await play(db,'introduce',at,f);await play(db,'answer',at,f);}
 assert.equal(sum().streak.current,0);
 for(const f of facts)await play(db,'answer',at,f);
 assert.equal(sum().streak.current,1);assert.equal(sum().today.xp,5*(XP.guided+XP.recall));
});
test('games pay once a day per item, within a cap, and an unreadable ledger is left alone',async()=>{
 let r=seedRewards(blankCourse(),at),total=0;
 const first=rewardGame(r,{...huntReward('C',0),at});assert.equal(first.gain,XP.hunt+XP.huntClean);assert.equal(rewardGame(first.rewards,{...huntReward('C',0),at}).gain,0);
 assert.equal(huntReward('C',20),null);
 for(let i=0;i<40;i++){const n=rewardGame(r,{item:'build:'+i,amount:XP.shape,at});r=n.rewards;total+=n.gain;}
 assert.equal(total,GAME_DAY_CAP);assert(validRewards(r));
 const newer={schemaVersion:9},db=fakeDb(undefined,{[REWARDS_KEY]:newer});
 assert.equal((await saveGameReward(db,{item:'build:C',amount:3},at)).gain,0);await play(db,'introduce',at);
 assert.deepEqual(db.rows[REWARDS_KEY],newer);assert(db.rows[COURSE_KEY]);
});
test('bests and XP travel in full backups',async()=>{
 const db=fakeDb();await syncBests(db,{'hunt:calm:C':2,'build:known':3},at);const {bests}=await syncBests(db,{'hunt:calm:C':4,'build:known':5},at);
 assert.deepEqual(bests,{'hunt:calm:C':2,'build:known':5});assert.deepEqual(mergeBests({},bests),bests);
 const bundle=makeBundle({settings:[[REWARDS_KEY,db.rows[REWARDS_KEY]]],sessions:[],attempts:[],reviews:[]});
 assert.deepEqual(parseBundle(JSON.stringify(bundle)),bundle);
});
test('the mastery map reflects saved note facts',()=>{
 const fret=Object.keys(ITEMS).find(k=>ITEMS[k].kind==='fret'),{string,fret:f}=ITEMS[fret];
 assert.equal(neckMastery({items:{[fret]:{stage:4}}},ITEMS)[string-1][f],3);assert.equal(neckMastery(undefined,ITEMS).flat().every(v=>v===0),true);
});
