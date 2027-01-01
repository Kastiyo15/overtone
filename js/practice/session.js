import {GENERATOR_VERSION,validConfig,generateQuestions,scoreQuestion,validateResponse} from './questions.js';
export const SESSION_SCHEMA=1;
const iso=s=>typeof s==='string'&&Number.isFinite(Date.parse(s));
const idOK=s=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
export function createSession(config,seed,id,now){
 if(!idOK(id)||!iso(now))throw new TypeError('Invalid session identity.');
 generateQuestions(config,seed);
 return {schemaVersion:SESSION_SCHEMA,generatorVersion:GENERATOR_VERSION,id,config:{...config,strings:[...config.strings]},seed,startedAt:now,endedAt:null,revision:0,index:0,phase:'question',hint:false,results:[]};
}
export function questionsFor(s){return generateQuestions(s.config,s.seed,s.generatorVersion);}
export function validSession(s){
 try{
  if(!s||s.schemaVersion!==SESSION_SCHEMA||s.generatorVersion!==GENERATOR_VERSION||!idOK(s.id)||!validConfig(s.config)||!iso(s.startedAt)||!['question','feedback','complete','ended'].includes(s.phase)||!Number.isSafeInteger(s.revision)||s.revision<0||!Number.isInteger(s.index)||s.index<0||s.index>=s.config.count||typeof s.hint!=='boolean'||!Array.isArray(s.results))return false;
  if(s.config.game&&(s.hint||s.results.some(a=>a?.hinted)))return false;
  const terminal=['complete','ended'].includes(s.phase);
  if(terminal?!iso(s.endedAt):s.endedAt!==null)return false;
  const length=s.results.length;
  if(s.phase==='question'&&length!==s.index||s.phase==='feedback'&&length!==s.index+1||s.phase==='complete'&&(length!==s.config.count||s.index!==s.config.count-1)||s.phase==='ended'&&![s.index,s.index+1].includes(length))return false;
  const q=questionsFor(s);
  return s.results.every((a,i)=>a&&a.id===s.id+':'+i&&a.sessionId===s.id&&a.questionId===q[i]?.id&&a.topic===q[i]?.topic&&iso(a.answeredAt)&&Number.isFinite(a.elapsedMs)&&a.elapsedMs>=0&&a.elapsedMs<=86400000&&typeof a.hinted==='boolean'&&['correct','incorrect','skipped'].includes(a.outcome)&&Array.isArray(a.response)&&(a.outcome==='skipped'?a.response.length===0:validateResponse(q[i],a.response)&&scoreQuestion(q[i],a.response)===(a.outcome==='correct')));
 }catch{return false;}
}
export function applySession(s,action){
 if(!validSession(s)||['complete','ended'].includes(s.phase))throw Error('Session is unavailable or finished.');
 if(action.expectedRevision!==s.revision)throw Error('Session changed in another tab. Resume the latest saved state.');
 const q=questionsFor(s)[s.index],next={...s,revision:s.revision+1};
 if(action.type==='hint'){
  if(s.config.game)throw Error('Hints are unavailable in mini-games.');
  if(s.phase!=='question')throw Error('Question already answered.');
  next.hint=true;
 }else if(action.type==='answer'||action.type==='skip'){
  if(s.phase!=='question'||!iso(action.now)||!Number.isFinite(action.elapsedMs)||action.elapsedMs<0||action.elapsedMs>86400000)throw Error('Invalid answer state.');
  const response=action.type==='skip'?[]:action.response;
  if(q.kind==='position'&&action.type==='answer'){
   const [string,fret]=String(response?.[0]).split(':').map(Number);
   if(!s.config.strings.includes(string)||!Number.isInteger(fret)||fret<q.region.minFret||fret>q.region.maxFret)throw Error('Position outside practice range.');
  }
  const outcome=action.type==='skip'?'skipped':scoreQuestion(q,response)?'correct':'incorrect';
  const result={id:s.id+':'+s.index,sessionId:s.id,questionId:q.id,topic:q.topic,response:[...response],outcome,hinted:s.hint,elapsedMs:Math.round(action.elapsedMs),answeredAt:action.now};
  next.results=[...s.results,result];next.phase='feedback';
 }else if(action.type==='next'){
  if(s.phase!=='feedback'||!iso(action.now))throw Error('No feedback to continue from.');
  if(s.index===s.config.count-1){next.phase='complete';next.endedAt=action.now;}else{next.index++;next.phase='question';next.hint=false;}
 }else if(action.type==='end'){
  if(!iso(action.now))throw Error('Invalid end time.');
  next.phase='ended';next.endedAt=action.now;
 }else throw Error('Unknown practice action.');
 if(!validSession(next))throw Error('Invalid practice state.');
 return next;
}
export function summarise(s){
 const correct=s.results.filter(a=>a.outcome==='correct').length,incorrect=s.results.filter(a=>a.outcome==='incorrect').length,skipped=s.results.filter(a=>a.outcome==='skipped').length;
 return {correct,incorrect,skipped,answered:correct+incorrect,accuracy:correct+incorrect?Math.round(correct/(correct+incorrect)*100):null,elapsedMs:s.results.reduce((sum,a)=>sum+a.elapsedMs,0),total:s.config.count};
}
