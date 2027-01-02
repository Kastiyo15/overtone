// GTR-7 read-only rewards and statistics. No mutable XP wallet or duplicate award writes.
import {validSession,questionsFor} from '../practice/session.js';
import {cardSpec,TOPIC_IDS,validReviewEvent} from '../learning/model.js';
import {LESSONS,needed} from '../curriculum/catalog.js';
import {seedRewards,recalledToday,PAST_DAY_ACTIONS} from '../rewards/model.js';
const DAY=86400000,MIN=60000,MAX_ITEM=2*MIN;
export const STREAK_TARGET=5,CHALLENGE_TARGET=5,CHALLENGE_XP=25;
export function dayKey(ms){
 const d=new Date(ms);if(!Number.isFinite(d.getTime()))throw Error('Invalid activity date.');
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function dayNumber(key){const [y,m,d]=key.split('-').map(Number);return Math.floor(Date.UTC(y,m-1,d)/DAY);}
export function shiftDay(key,delta){return new Date((dayNumber(key)+delta)*DAY).toISOString().slice(0,10);}
export function dailyTopic(key){const n=dayNumber(key)+Math.floor(dayNumber(key)/7);return TOPIC_IDS[((n%TOPIC_IDS.length)+TOPIC_IDS.length)%TOPIC_IDS.length];}
export const levelThreshold=n=>25*(n-1)*(n+2);
export function xpLevel(xp){
 if(!Number.isFinite(xp)||xp<0)throw Error('Invalid XP.');
 const level=Math.max(1,Math.floor((Math.sqrt(9+4*xp/25)-1)/2));
 return {level,xp,floor:levelThreshold(level),next:levelThreshold(level+1),progress:xp-levelThreshold(level),span:levelThreshold(level+1)-levelThreshold(level)};
}
const validDate=x=>Number.isFinite(x)&&x>=0&&x<=8640000000000000;
function facts(s){
 if(!validSession(s))throw Error('Practice history is unreadable. Nothing was overwritten.');
 const qs=questionsFor(s),events=s.results.map((a,i)=>({id:a.id,key:cardSpec(qs[i],s.config).key,at:Date.parse(a.answeredAt),topic:a.topic,outcome:a.outcome,hinted:a.hinted,elapsedMs:a.elapsedMs}));
 if(events.some(e=>!validDate(e.at)))throw Error('Invalid practice date.');
 return {events,complete:s.phase==='complete'};
}
// Cache immutable session facts between reads; verify exact serialized content, not just revision.
export function collectActivity(sessions,ratings,cache=new Map()){
 const ids=new Set(),attempts=[],reviews=[];let completed=0;
 for(const s of sessions){
  if(!s||typeof s.id!=='string'||ids.has(s.id))throw Error('Duplicate or invalid practice session.');ids.add(s.id);
  const raw=JSON.stringify(s),old=cache.get(s.id),f=old?.raw===raw?old.facts:facts(s);
  cache.set(s.id,{raw,facts:f});attempts.push(...f.events);if(f.complete)completed++;
 }
 for(const key of cache.keys())if(!ids.has(key))cache.delete(key);
 const eventIds=new Set();
 for(const r of ratings){
  if(!validReviewEvent(r))throw Error('Review history is unreadable. Nothing was overwritten.');
  const id=JSON.stringify([r.cardKey,r.cardRevision]);
  if(eventIds.has(id))throw Error('Duplicate review event.');eventIds.add(id);
  reviews.push({id,key:r.cardKey,at:r.ratedAt,topic:r.topic,elapsedMs:r.elapsedMs??0});
 }
 return {attempts,reviews,completed};
}
function makeDay(key){return {key,topic:dailyTopic(key),attempted:0,correct:0,reviewed:0,ms:0,engaged:new Set(),challenge:new Set(),quizXP:new Map(),reviewXP:new Set(),lessonXP:0,past:false};}
function summarizeDay(d){
 const challenge=d.challenge.size,quizXP=[...d.quizXP.values()].reduce((a,b)=>a+b,0);
 return {key:d.key,topic:d.topic,attempted:d.attempted,correct:d.correct,reviewed:d.reviewed,ms:d.ms,engaged:d.engaged.size,challenge,challengeDone:challenge>=CHALLENGE_TARGET,qualified:d.past||d.engaged.size>=STREAK_TARGET,xp:d.lessonXP+quizXP+3*d.reviewXP.size+(challenge>=CHALLENGE_TARGET?CHALLENGE_XP:0)};
}
function streaks(days,today){
 const qualified=new Set(days.filter(d=>d.qualified).map(d=>d.key));
 let run=0,best=0,previous=null;
 for(const key of [...qualified].sort()){run=previous&&shiftDay(previous,1)===key?run+1:1;best=Math.max(best,run);previous=key;}
 let current=0,cursor=qualified.has(today)?today:shiftDay(today,-1);
 while(qualified.has(cursor)){current++;cursor=shiftDay(cursor,-1);}
 return {current,best};
}
const badge=(id,name,description,value,target)=>({id,name,description,value,target,unlocked:value>=target});
export function summarizeActivity(activity,now=Date.now(),goalMinutes=10){
 const today=dayKey(now),map=new Map(),get=key=>{if(!map.has(key))map.set(key,makeDay(key));return map.get(key);};
 const uniqueCorrect=new Set(),uniqueReviewed=new Set();
 let answered=0,correct=0,unaided=0,skipped=0,reviewed=0,ms=0;
 for(const a of activity.attempts){
  const key=dayKey(a.at);if(a.at>now)continue;const d=get(key),spent=Math.min(MAX_ITEM,Math.max(0,a.elapsedMs));d.ms+=spent;ms+=spent;
  if(a.outcome==='skipped'){skipped++;continue;}
  answered++;d.attempted++;d.engaged.add(a.key);
  const independent=a.outcome==='correct'&&!a.hinted;
  if(a.outcome==='correct'){correct++;if(independent){unaided++;uniqueCorrect.add(a.key);d.correct++;if(a.topic===d.topic)d.challenge.add(a.key);}}
  const score=independent?10:a.outcome==='correct'?5:2;d.quizXP.set(a.key,Math.max(d.quizXP.get(a.key)||0,score));
 }
 for(const r of activity.reviews){
  if(r.at>now)continue;const d=get(dayKey(r.at)),spent=Math.min(MAX_ITEM,Math.max(0,r.elapsedMs));ms+=spent;d.ms+=spent;reviewed++;d.reviewed++;d.engaged.add(r.key);d.reviewXP.add(r.key);uniqueReviewed.add(r.key);
 }
 for(const [key,v] of Object.entries(activity.courseDays||{})){if(key>today||!Number.isFinite(v.ms)||v.ms<0)continue;get(key).ms+=v.ms;ms+=v.ms;}
 // Lessons and games. Without a ledger yet, show what the first one will contain.
 const course=activity.course,rewards=activity.rewards||seedRewards(course,now);
 for(const [key,v] of Object.entries(rewards.days)){if(key>today)continue;const d=get(key);d.lessonXP+=v.xp;for(const mark of recalledToday(v))d.engaged.add(mark);}
 // Lesson days from before XP existed still count towards a streak.
 for(const [key,v] of Object.entries(activity.courseDays||{}))if(key<=today&&key<rewards.since&&v.actions>=PAST_DAY_ACTIONS)get(key).past=true;
 const days=[...map.values()].map(summarizeDay).sort((a,b)=>a.key.localeCompare(b.key));
 const current=days.find(d=>d.key===today)||summarizeDay(makeDay(today));
 const xp=rewards.start+days.reduce((sum,d)=>sum+d.xp,0),streak=streaks(days,today),challenges=days.filter(d=>d.challengeDone).length;
 const facts=Object.values(course?.items||{}),learned=facts.filter(p=>p.stage>=3).length,retained=facts.filter(p=>p.stage===4).length;
 const lessonsDone=course?LESSONS.filter(l=>l.items.every(id=>course.items[id]?.stage>=needed(id))).length:0;
 const stats={learned,retained,answered,correct,unaided,skipped,reviewed,ms,completed:activity.completed,accuracy:answered?Math.round(correct/answered*100):null,independentAccuracy:answered?Math.round(unaided/answered*100):null,activeDays:days.filter(d=>d.qualified).length,challenges};
 const achievements=[
  badge('first','First steps','Answer your first question or learn your first fact.',answered+learned,1),
  badge('recall25','Building fluency','Recall 25 distinct questions or facts without hints.',uniqueCorrect.size+learned,25),
  badge('review25','Memory keeper','Review 25 distinct flashcards.',uniqueReviewed.size,25),
  badge('streak3','Finding rhythm','Practise on 3 consecutive qualified days.',streak.best,3),
  badge('streak7','In the groove','Practise on 7 consecutive qualified days.',streak.best,7),
  badge('challenge3','Daily discipline','Complete 3 daily challenges.',challenges,3),
  badge('focus10','Focused practice','Record 10 minutes of active study in one day.',Math.floor(days.reduce((max,d)=>Math.max(max,d.ms),0)/MIN),10),
  badge('xp500','Rising musician','Earn 500 XP.',xp,500),
  badge('lesson1','Off the mark','Learn every fact in one lesson.',lessonsDone,1),
  badge('lesson10','Ten down','Learn ten lessons.',lessonsDone,10),
  badge('facts100','Neck knowledge','Learn 100 facts.',learned,100),
  badge('retain25','It stuck','Remember 25 facts a day or more later.',retained,25),
  badge('streak30','Daily player','Practise on 30 consecutive qualified days.',streak.best,30),
  badge('xp2000','Seasoned','Earn 2,000 XP.',xp,2000)
 ];
 const history=Array.from({length:14},(_,i)=>{const key=shiftDay(today,i-13);return days.find(d=>d.key===key)||summarizeDay(makeDay(key));});
 const goalMs=goalMinutes*MIN;
 return {today:current,level:xpLevel(xp),streak,stats,achievements,history,goalMs,goalMet:current.ms>=goalMs};
}
export function formatDuration(ms){
 const seconds=Math.floor(ms/1000),minutes=Math.floor(seconds/60);
 return minutes>=60?Math.floor(minutes/60)+'h '+minutes%60+'m':minutes+'m '+String(seconds%60).padStart(2,'0')+'s';
}
