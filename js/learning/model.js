// GTR-6 learning projection: pure, versioned scheduling and mastery.
import {TOPICS,defaultConfig,generateQuestions} from '../practice/questions.js';
export const VERSION=1;
export const TOPIC_IDS=Object.freeze(Object.keys(TOPICS).filter(t=>t!=='mixed'));
export const RATINGS=Object.freeze(['again','hard','good','easy']);
const MIN=60000,DAY=86400000,MAX=90*DAY;
const int=n=>Number.isSafeInteger(n)&&n>=0;
const time=n=>int(n)&&n<=8640000000000000;
const own=(obj,k)=>Object.hasOwn(obj,k);
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const string=(x,n=2048)=>typeof x==='string'&&x.length>0&&x.length<=n;
export const emptyTopic=()=>({total:0,recent:[]});
export const blankLearning=()=>({schemaVersion:VERSION,revision:0,starter:false,sources:{},topics:Object.fromEntries(TOPIC_IDS.map(t=>[t,emptyTopic()]))});
function validEvidence(e){return plain(e)&&string(e.key,4096)&&time(e.at)&&typeof e.unaided==='boolean'&&['correct','incorrect','skipped'].includes(e.outcome)&&typeof e.hinted==='boolean'&&['foundation','developing','advanced'].includes(e.difficulty)&&e.unaided===(e.outcome==='correct'&&!e.hinted);}
export function validLearning(m){
 return plain(m)&&m.schemaVersion===VERSION&&int(m.revision)&&typeof m.starter==='boolean'&&plain(m.sources)&&Object.entries(m.sources).every(([k,v])=>/^[a-f0-9-]{36}$/i.test(k)&&int(v)&&v<=20)&&plain(m.topics)&&Object.keys(m.topics).length===TOPIC_IDS.length&&TOPIC_IDS.every(t=>{const s=m.topics[t];return plain(s)&&int(s.total)&&Array.isArray(s.recent)&&s.recent.length===Math.min(20,s.total)&&s.recent.every(validEvidence);});
}
export function cardSpec(q,config){
 const context=q.kind==='position'?'Strings '+[...config.strings].sort((a,b)=>a-b).join(', ')+' · Standard tuning':'';
 const prompt=q.prompt,answer=q.kind==='position'?q.explanation:q.answerLabel;
 // Identity is based on recall task, not randomized option order, session, or difficulty.
 const key=JSON.stringify([q.topic,prompt,answer,context]);
 return {key,topic:q.topic,prompt,context,answer,explanation:q.kind==='position'?'':q.explanation};
}
export function validCard(c){
 return plain(c)&&c.schemaVersion===VERSION&&TOPIC_IDS.includes(c.topic)&&string(c.key,4096)&&string(c.prompt)&&typeof c.context==='string'&&c.context.length<=256&&string(c.answer)&&typeof c.explanation==='string'&&c.explanation.length<=2048&&c.key===JSON.stringify([c.topic,c.prompt,c.answer,c.context])&&int(c.revision)&&time(c.dueAt)&&time(c.updatedAt)&&int(c.intervalMs)&&c.intervalMs<=MAX&&c.dueAt===c.updatedAt+c.intervalMs&&int(c.practiceCount)&&int(c.reviewCount)&&int(c.lapses)&&c.lapses<=c.reviewCount+c.practiceCount&&['new','again','hard','good','easy','correct','incorrect','skipped','hinted'].includes(c.last);
}
export function freshCard(spec,at){
 if(!time(at))throw Error('Invalid review date.');
 const c={...spec,schemaVersion:VERSION,revision:0,dueAt:at,updatedAt:at,intervalMs:0,practiceCount:0,reviewCount:0,lapses:0,last:'new'};
 if(!validCard(c))throw Error('Invalid flashcard.');return c;
}
const schedule=(c,at,interval,last)=>({...c,revision:c.revision+1,updatedAt:at,dueAt:at+interval,intervalMs:interval,last});
export function recordPractice(c,a){
 if(!validCard(c)||!validEvidence(a)||a.key!==c.key)throw Error('Invalid practice evidence.');
 const at=a.at,failed=!a.unaided;
 let next={...c,revision:c.revision+1,practiceCount:c.practiceCount+1,lapses:c.lapses+(failed?1:0)};
 // Late-imported attempts contribute evidence without rewinding a newer schedule.
 if(at<c.updatedAt)return next;
 const interval=a.unaided?Math.max(DAY,c.intervalMs):a.outcome==='correct'?10*MIN:0;
 next={...schedule(next,at,interval,a.outcome==='correct'&&a.hinted?'hinted':a.outcome),revision:c.revision+1};
 return next;
}
export function intervalFor(c,rating){
 if(!RATINGS.includes(rating))throw Error('Invalid review rating.');
 if(rating==='again')return 10*MIN;
 if(rating==='hard')return Math.min(7*DAY,Math.max(30*MIN,Math.round(c.intervalMs*.75)));
 if(rating==='good')return Math.min(MAX,Math.max(DAY,Math.round(c.intervalMs*2)));
 return Math.min(MAX,Math.max(3*DAY,Math.round(c.intervalMs*3)));
}
export function gradeCard(c,rating,at,expectedRevision){
 if(!validCard(c)||!time(at)||!RATINGS.includes(rating))throw Error('Invalid review.');
 if(c.revision!==expectedRevision)throw Error('This card changed in another tab. Refresh and review it again.');
 if(c.dueAt>at)throw Error('This card is not due yet.');
 const next=schedule(c,Math.max(at,c.updatedAt),intervalFor(c,rating),rating);
 next.reviewCount++;if(rating==='again')next.lapses++;
 if(!validCard(next))throw Error('Invalid review schedule.');return next;
}
// Immutable review event for future statistics, separate from objective practice attempts.
export function reviewEvent(before,after,rating,at,elapsedMs=0){
 const event={schemaVersion:VERSION,cardKey:before.key,topic:before.topic,rating,ratedAt:at,elapsedMs,cardRevision:after.revision,intervalMs:after.intervalMs,dueAt:after.dueAt};
 if(!validReviewEvent(event))throw Error('Invalid review event.');return event;
}
export function validReviewEvent(e){
 return plain(e)&&e.schemaVersion===VERSION&&string(e.cardKey,4096)&&TOPIC_IDS.includes(e.topic)&&RATINGS.includes(e.rating)&&time(e.ratedAt)&&(e.elapsedMs===undefined||int(e.elapsedMs)&&e.elapsedMs<=86400000)&&int(e.cardRevision)&&e.cardRevision>0&&int(e.intervalMs)&&e.intervalMs<=MAX&&time(e.dueAt)&&e.dueAt===e.ratedAt+e.intervalMs;
}
export function evidenceFor(q,session,a){
 return {key:cardSpec(q,session.config).key,at:Date.parse(a.answeredAt),unaided:a.outcome==='correct'&&!a.hinted,outcome:a.outcome,hinted:a.hinted,difficulty:session.config.difficulty};
}
export function addEvidence(meta,topic,evidence){
 if(!validEvidence(evidence)||!TOPIC_IDS.includes(topic))throw Error('Invalid mastery evidence.');
 const before=meta.topics[topic];
 // Keep the most recent twenty attempts, even with late-arriving historical records.
 meta.topics[topic]={total:before.total+1,recent:[...before.recent,evidence].sort((a,b)=>a.at-b.at).slice(-20)};
}
export function topicSummary(topic,state){
 const {total,recent}=state,attempts=recent.length,correct=recent.filter(a=>a.unaided).length;
 const accuracy=attempts?Math.round(100*correct/attempts):null,distinct=new Set(recent.map(a=>a.key)).size;
 const days=new Set(recent.map(a=>new Date(a.at).toISOString().slice(0,10))).size;
 const level=!attempts?'Unstarted':attempts<5?'Exploring':attempts>=15&&accuracy>=85&&distinct>=5&&days>=2?'Strong recall':attempts>=10&&accuracy>=70&&distinct>=3?'Steady':'Building';
 return {topic,total,attempts,accuracy,distinct,days,level};
}
export function mastery(meta){return TOPIC_IDS.map(t=>topicSummary(t,meta.topics[t]));}
export function recommendation(meta){
 const rows=mastery(meta);
 if(!rows.some(r=>r.total))return {topic:'notes',difficulty:'foundation',reason:'Start with note identification when you are ready, or use the guided lessons first.'};
 const weak=rows.filter(r=>r.attempts>=3&&r.accuracy<70).sort((a,b)=>a.accuracy-b.accuracy||b.attempts-a.attempts);
 const unstarted=rows.find(r=>r.total===0);
 const r=weak[0]||unstarted||[...rows].sort((a,b)=>(a.accuracy??0)-(b.accuracy??0)||a.attempts-b.attempts)[0];
 const sample=meta.topics[r.topic].recent,advanced=sample.filter(a=>a.difficulty==='developing');
 const difficulty=r.level==='Strong recall'&&advanced.length>=5&&advanced.filter(a=>a.unaided).length/advanced.length>=.8?'advanced':r.level==='Strong recall'||r.level==='Steady'?'developing':'foundation';
 const reason=weak.length?'Revisit '+TOPICS[r.topic].toLowerCase()+' — '+r.accuracy+'% unaided recall in recent attempts.':unstarted?'Build a baseline in '+TOPICS[r.topic].toLowerCase()+'.':'Build deeper recall in '+TOPICS[r.topic].toLowerCase()+'.';
 return {topic:r.topic,difficulty,reason};
}
export function dueCards(cards,at,topic='all',limit=Infinity){
 return cards.filter(c=>c.dueAt<=at&&(topic==='all'||c.topic===topic)).sort((a,b)=>a.dueAt-b.dueAt||b.lapses-a.lapses||a.key.localeCompare(b.key)).slice(0,limit);
}
export function starterSpecs(){
 return TOPIC_IDS.flatMap((topic,i)=>{const c={...defaultConfig(),topic,count:5};return generateQuestions(c,0x6f766572+i).slice(0,2).map(q=>cardSpec(q,c));});
}
export function intervalLabel(ms){
 if(ms<DAY)return Math.round(ms/MIN)+' min';
 const days=Math.round(ms/DAY*10)/10;return days+' '+(days===1?'day':'days');
}
