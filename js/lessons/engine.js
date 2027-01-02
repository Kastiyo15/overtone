// Runs any full-screen neck lesson. Pure: no DOM or storage.
// A lesson is {id, steps}. Steps are 'show' (look), 'place' (tap the targets) or 'choose' (tap one answer).
import {createFretboard,positionAt,pitchClassName} from '../theory/index.js';
import {showNote} from '../curriculum/catalog.js';
export const STRINGS=Object.freeze([1,2,3,4,5,6]);
export const MAX_ROUNDS=3,RETRY_GAP=2;
const board=createFretboard({fretCount:12});
const here=(a,s,f)=>a.string===s&&a.fret===f;
const factsOf=step=>step.kind==='choose'?[step.fact]:(step.targets||[]).map(t=>t.fact);
// Older questions go between the last practice and the first recall. The fact practised last is never recalled first.
function withGap(steps,back){
 const at=steps.findIndex(s=>s.recall);if(at<0)return steps;
 const last=steps.slice(0,at).findLast(s=>s.practice),rest=steps.slice(at);
 if(last&&rest[1]?.recall&&factsOf(rest[0]).some(f=>f&&factsOf(last).includes(f)))rest.splice(0,2,rest[1],rest[0]);
 return [...steps.slice(0,at),...back,...rest];
}
// Reviews skip the teaching and practice, and start from recall. Spare older questions fill the gap before a retry.
export function startLesson(lesson,review=false,{back=[],spare=[]}={}){
 // A lesson with nothing to recall is simply read again.
 const recall=lesson.steps.filter(s=>s.recall||s.use),again=review&&recall.length>0;
 return {id:lesson.id,review:again,steps:again?recall:withGap(lesson.steps,back),spare:again?[...back,...spare]:spare,index:0,placed:[],missed:[],rounds:1};
}
export const currentStep=s=>s.steps[s.index]||null;
export const isDone=s=>!currentStep(s);
const count=step=>step.kind==='choose'?1:step.kind==='place'?step.targets.length:0;
export const stepComplete=s=>{const step=currentStep(s);return !!step&&s.placed.length>=count(step);};
export const visibleMarks=s=>{const step=currentStep(s);return step?[...(step.marks||[]),...(step.targets||[]).filter((_,i)=>s.placed.includes(i))]:[];};
const pending=s=>(currentStep(s).targets||[]).map((_,i)=>i).filter(i=>!s.placed.includes(i));
// Events describe evidence; the recorder decides whether saved progress may change.
function put(s,i,fact,helped){
 const step=currentStep(s),missed=s.missed.includes(i);
 const events=!fact||!(step.practice||step.recall)?[]:step.practice?[{id:fact,type:'guided'}]:[...(helped?[{id:fact,type:'missed'}]:[]),{id:fact,type:!missed&&!helped?'recalled':'guided'}];
 return {state:{...s,placed:[...s.placed,i],missed:helped&&!missed?[...s.missed,i]:s.missed},events};
}
function miss(s,i,fact,message){
 const step=currentStep(s),first=step.recall&&!s.missed.includes(i);
 return {state:first?{...s,missed:[...s.missed,i]}:s,events:first&&fact?[{id:fact,type:'missed'}]:[],result:'wrong',message};
}
const ignored=s=>({state:s,events:[],result:'ignored',message:''});
export function tap(s,string,fret){
 const step=currentStep(s);if(!step||step.kind!=='place'||stepComplete(s)||!step.frets.includes(fret)||!STRINGS.includes(string))return ignored(s);
 const open=pending(s),hit=open.find(i=>here(step.targets[i],string,fret));
 if(hit!==undefined)return {...put(s,hit,step.targets[hit].fact,false),result:'right',role:step.targets[hit].role,message:''};
 if(visibleMarks(s).some(m=>here(m,string,fret)))return ignored(s);
 // Tab specifies an exact string as well as a fret. Do not award unaided recall after a wrong string.
 if(step.tab&&open.length===1)return miss(s,open[0],step.targets[open[0]].fact,'Check the tab line and fret number.');
 const pitch=positionAt(board,string,fret).pitchClass,name=showNote(pitchClassName(pitch));
 const same=open.map(i=>step.targets[i]).find(t=>positionAt(board,t.string,t.fret).pitchClass===pitch);
 // Right note, wrong place: useful knowledge, so never a miss.
 if(same)return {state:s,events:[],result:'elsewhere',message:name+' is right, but '+(step.where||'use a different spot for this one.')};
 const i=open.find(i=>step.targets[i].string===string);
 if(i===undefined)return {state:s,events:[],result:'wrong',message:'That’s '+name+'. Try a different string.'};
 return miss(s,i,step.targets[i].fact,'That’s '+name+'. Try a '+(fret<step.targets[i].fret?'higher':'lower')+' fret on this string.');
}
export function choose(s,value){
 const step=currentStep(s);if(!step||step.kind!=='choose'||stepComplete(s)||!step.choices.includes(value))return ignored(s);
 if(value===step.answer)return {...put(s,0,step.fact,false),result:'right',message:''};
 return miss(s,0,step.fact,'Not '+value+'. '+(step.hint||'Try another.'));
}
export function reveal(s){
 const step=currentStep(s);if(!step||step.kind==='show'||stepComplete(s))return {state:s,events:[],role:null};
 if(step.kind==='choose')return {...put(s,0,step.fact,true),role:'answer'};
 const i=pending(s)[0];return {...put(s,i,step.targets[i].fact,true),role:step.targets[i].role};
}
const repeats=s=>!!currentStep(s)?.recall&&!currentStep(s).back&&s.missed.length>0&&s.rounds<MAX_ROUNDS;
// A missed recall is asked again, up to MAX_ROUNDS, after RETRY_GAP other questions where there are any.
// A step that only shows something could give the answer away, so the retry comes before it.
function requeue(s){
 const rest=s.steps.slice(s.index+1);let n=0;while(n<RETRY_GAP&&rest[n]&&rest[n].kind!=='show')n++;
 const fill=s.spare.slice(0,RETRY_GAP-n);
 return {...s,spare:s.spare.slice(fill.length),steps:[...s.steps.slice(0,s.index+1),...rest.slice(0,n),...fill,{...currentStep(s),round:s.rounds+1},...rest.slice(n)]};
}
export function next(s){
 const step=currentStep(s);if(!step||step.kind!=='show'&&!stepComplete(s))return s;
 const from=repeats(s)?requeue(s):s;
 return {...from,index:s.index+1,placed:[],missed:[],rounds:from.steps[s.index+1]?.round||1};
}
export const willRepeat=s=>stepComplete(s)&&repeats(s);
export const seenFacts=s=>{const step=currentStep(s);return step?.kind==='show'?(step.teaches||[]).map(id=>({id,type:'seen'})):[];};
