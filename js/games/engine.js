// Rules for the three neck games. Pure: no DOM, storage or clock.
// Games are play, not evidence: they never change saved lesson progress.
import {createFretboard,positionAt,fretboardPositions,buildChord,pitchClassName,parseNote} from '../theory/index.js';
import {showNote} from '../curriculum/catalog.js';
const board=createFretboard({fretCount:15});
const STRINGS=[1,2,3,4,5,6];
const keyOf=p=>p.string+':'+p.fret;
const at=(string,fret)=>positionAt(board,string,fret);
const named=pc=>showNote(pitchClassName(pc));
export const ROLES=Object.freeze(['root','third','fifth']);
const range=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i);
export function chordOf(symbol){
 const minor=symbol.endsWith('m'),root=minor?symbol.slice(0,-1):symbol,chord=buildChord(root,minor?'minor':'major');
 const tones=chord.notes.map((n,i)=>Object.freeze({role:ROLES[i],pitchClass:n.pitchClass,note:showNote(n.spelling)}));
 return Object.freeze({symbol,name:showNote(root)+(minor?' minor':' major'),tones:Object.freeze(tones)});
}
const toneAt=(chord,string,fret)=>chord.tones.find(t=>t.pitchClass===at(string,fret).pitchClass);

// ---- Fret Hunt: find every position of one note from the open strings to fret 12.
export const HUNT_NOTES=Object.freeze(['C','D','E','F','G','A','B']);
export const HUNT_HALVES=Object.freeze([Object.freeze(range(0,5)),Object.freeze(range(6,12))]);
export function startHunt(note){
 if(!HUNT_NOTES.includes(note))throw new RangeError('Unknown note: '+note);
 const pc=parseNote(note).pitchClass;
 const targets=fretboardPositions(board,{minFret:0,maxFret:12}).filter(p=>p.pitchClass===pc).map(keyOf);
 return {note,targets,found:[],misses:0,helped:false};
}
export const huntDone=s=>s.found.length===s.targets.length;
export function huntTap(s,string,fret){
 const key=string+':'+fret;
 if(huntDone(s)||s.found.includes(key)||!STRINGS.includes(string)||!(fret>=0&&fret<=12))return {state:s,result:'ignored',message:''};
 if(s.targets.includes(key))return {state:{...s,found:[...s.found,key]},result:'right',message:''};
 return {state:{...s,misses:s.misses+1},result:'wrong',message:'That’s '+named(at(string,fret).pitchClass)+'.'};
}
export const huntReveal=s=>({...s,found:[...s.targets],helped:true});

// ---- Name That Note: a dot lights up on the neck, and you name it.
export const NAME_ROUNDS=10,NAME_SECONDS=60,NAME_MIN=6;
const SHARPS=Object.freeze(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']);
const noteName=(string,fret)=>pitchClassName(at(string,fret).pitchClass);
export const NAME_AREAS=Object.freeze({learned:'What I’ve learned',low:'Frets 1 to 5',full:'Frets 1 to 12'});
// `learned` is a list of {string,fret} already recalled in lessons.
export function namePool(area,sharps,learned=[]){
 if(area==='learned')return [...new Map(learned.filter(p=>p.fret>0).map(p=>[keyOf(p),{string:p.string,fret:p.fret}])).values()];
 return fretboardPositions(board,{minFret:1,maxFret:area==='low'?5:12}).map(p=>({string:p.string,fret:p.fret})).filter(p=>sharps||noteName(p.string,p.fret).length===1);
}
function drawFrom(s,random){
 // A missed note comes back after two others; otherwise every spot is used before any repeats.
 const again=s.again.find(a=>a.after<=s.asked);
 if(again)return {...s,spot:again.spot,again:s.again.filter(a=>a!==again)};
 const last=s.spot&&keyOf(s.spot);let bag=s.bag.length?s.bag:s.pool;
 const choices=bag.filter(p=>keyOf(p)!==last),spot=(choices.length?choices:bag)[Math.floor(random()*(choices.length||bag.length))];
 return {...s,spot,bag:bag.filter(p=>p!==spot)};
}
export function startName(pool,{timed=false,random=Math.random}={}){
 if(!pool.length)throw new RangeError('No notes to ask');
 const options=pool.some(p=>noteName(p.string,p.fret).length>1)?SHARPS:HUNT_NOTES;
 return drawFrom({pool,bag:pool,options,timed,spot:null,again:[],asked:0,right:0,combo:0,bestCombo:0,missed:[],answer:null,over:false},random);
}
export const nameOf=s=>noteName(s.spot.string,s.spot.fret);
export function nameAnswer(s,value){
 if(s.answer||s.over||!s.options.includes(value))return {state:s,result:'ignored'};
 const right=value===nameOf(s),combo=right?s.combo+1:0;
 return {state:{...s,answer:{value,right},asked:s.asked+1,right:s.right+(right?1:0),combo,bestCombo:Math.max(s.bestCombo,combo),missed:right?s.missed:[...s.missed,s.spot],again:right?s.again:[...s.again,{spot:s.spot,after:s.asked+3}]},result:right?'right':'wrong'};
}
export function nameNext(s,random=Math.random){
 if(!s.answer||s.over)return s;
 return !s.timed&&s.asked>=NAME_ROUNDS?{...s,over:true}:drawFrom({...s,answer:null},random);
}

// ---- Shape Builder: a playable three-note shape of the named chord.
export const BUILD_FRETS=Object.freeze(range(0,7));
export const BUILD_ROUNDS=5;
export const CHORD_SETS=Object.freeze({
 known:Object.freeze(['C','G','F','Am','Dm']),
 all:Object.freeze(['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B','Cm','C#m','Dm','Ebm','Em','Fm','F#m','Gm','G#m','Am','Bbm','Bm'])
});
export function pickChords(set,random=Math.random,count=BUILD_ROUNDS){
 const pool=[...CHORD_SETS[set]],out=[];
 while(out.length<count&&pool.length)out.push(pool.splice(Math.floor(random()*pool.length),1)[0]);
 return out;
}
const REACH=4;
const span=notes=>{const frets=notes.map(n=>n.fret);return Math.max(...frets)-Math.min(...frets);};
// Can these notes still grow into a shape on three neighbouring strings, within reach?
function reachable(notes){
 const strings=notes.map(n=>n.string);
 return new Set(strings).size===strings.length&&Math.max(...strings)-Math.min(...strings)<=2&&span(notes)<=REACH;
}
export const startBuild=symbol=>({chord:chordOf(symbol),placed:[],misses:0,helped:false});
export const buildDone=s=>s.placed.length===3;
export function buildTap(s,string,fret){
 const same=(s.placed.find(p=>p.string===string&&p.fret===fret));
 if(buildDone(s)||!STRINGS.includes(string)||!BUILD_FRETS.includes(fret))return {state:s,result:'ignored',message:''};
 if(same)return {state:{...s,placed:s.placed.filter(p=>p!==same)},result:'removed',message:''};
 const tone=toneAt(s.chord,string,fret);
 if(!tone)return {state:{...s,misses:s.misses+1},result:'wrong',message:named(at(string,fret).pitchClass)+' isn’t in '+s.chord.name+'.'};
 const note={string,fret,role:tone.role,label:tone.note};
 // Tapping another fret for a tone or string already used moves that note.
 const rest=s.placed.filter(p=>p.string!==string&&p.role!==tone.role),next=[...rest,note];
 if(!reachable(next))return {state:s,result:'far',message:tone.note+' is in the chord. Use strings next to each other, within four frets.'};
 return {state:{...s,placed:next},result:'right',message:''};
}
export function inversionName(notes){
 const bass=[...notes].sort((a,b)=>at(a.string,a.fret).midi-at(b.string,b.fret).midi)[0];
 return {root:'Root position',third:'First inversion',fifth:'Second inversion'}[bass.role];
}
// Every playable shape of a chord on the given neighbouring strings and frets.
export function shapesOf(chord,strings,frets){
 const pools=strings.map(string=>frets.flatMap(fret=>{const t=toneAt(chord,string,fret);return t?[{string,fret,role:t.role,label:t.note}]:[];}));
 const out=[];
 for(const a of pools[0])for(const b of pools[1])for(const c of pools[2]){
  const notes=[a,b,c];if(new Set(notes.map(n=>n.role)).size===3&&span(notes)<=REACH)out.push(notes);
 }
 return out;
}
// Prefers the shape nearest the nut, starting from the top three strings.
export function exampleShape(chord){
 for(const strings of [[1,2,3],[2,3,4],[3,4,5],[4,5,6]]){
  const found=shapesOf(chord,strings,BUILD_FRETS).sort((a,b)=>span(a)-span(b)||Math.max(...a.map(n=>n.fret))-Math.max(...b.map(n=>n.fret)));
  if(found.length)return found[0];
 }
 throw new Error('No shape for '+chord.name);
}
export const buildReveal=s=>({...s,placed:exampleShape(s.chord),helped:true});

// ---- Closest Chord: change chord on the top three strings with the least movement.
export const TOP=Object.freeze([1,2,3]);
export const ROUTES=Object.freeze([
 Object.freeze(['C','F','G','C']),Object.freeze(['G','C','D','G']),Object.freeze(['C','Am','F','G','C']),
 Object.freeze(['Am','Dm','E','Am']),Object.freeze(['D','G','A','D']),Object.freeze(['G','Em','C','D','G'])
]);
export const movement=(from,to)=>from.reduce((sum,a)=>sum+Math.abs(a.fret-to.find(b=>b.string===a.string).fret),0);
const height=shape=>shape.reduce((sum,n)=>sum+n.fret,0);
// Eight frets around the current shape.
export function windowFor(shape){
 const low=Math.max(0,Math.min(Math.min(...shape.map(n=>n.fret))-3,7));
 return range(low,low+7);
}
export function startShape(symbol){
 const chord=chordOf(symbol);
 // Begin around the third to eighth fret, leaving room to move either way.
 return shapesOf(chord,TOP,range(3,8)).sort((a,b)=>span(a)-span(b)||height(a)-height(b))[0];
}
function moveFrom(route,step,from){
 const chord=chordOf(route[step+1]),frets=windowFor(from),options=shapesOf(chord,TOP,frets);
 const closest=options.sort((a,b)=>movement(from,a)-movement(from,b)||span(a)-span(b))[0];
 return {route,step,from,chord,frets,closest,best:movement(from,closest),placed:[],misses:0,helped:false};
}
export function startClosest(route){return {...moveFrom(route,0,startShape(route[0])),clean:0};}
const complete=s=>s.placed.length===3;
export const closestSolved=s=>complete(s)&&(s.helped||movement(s.from,s.placed)===s.best);
export function closestTap(s,string,fret){
 if(closestSolved(s)||!TOP.includes(string)||!s.frets.includes(fret))return {state:s,result:'ignored',message:''};
 const same=s.placed.find(p=>p.string===string&&p.fret===fret);
 if(same)return {state:{...s,placed:s.placed.filter(p=>p!==same)},result:'removed',message:''};
 const tone=toneAt(s.chord,string,fret);
 if(!tone)return {state:{...s,misses:s.misses+1},result:'wrong',message:named(at(string,fret).pitchClass)+' isn’t in '+s.chord.name+'.'};
 const note={string,fret,role:tone.role,label:tone.note};
 const placed=[...s.placed.filter(p=>p.string!==string&&p.role!==tone.role),note];
 const state={...s,placed};
 if(placed.length<3)return {state,result:'right',message:''};
 if(span(placed)>REACH)return {state,result:'far',message:'Right notes, but too wide to hold. Keep them within four frets.'};
 const moved=movement(s.from,placed);
 if(moved>s.best)return {state:{...state,misses:s.misses+1},result:'longer',message:'That’s '+s.chord.name+', moving '+frets(moved)+'. You can do it in '+s.best+'.'};
 return {state,result:'right',message:''};
}
export const frets=n=>n+(n===1?' fret':' frets');
export const closestReveal=s=>({...s,placed:s.closest,helped:true});
export const closestLast=s=>s.step>=s.route.length-2;
export function closestNext(s){
 if(!closestSolved(s))return s;
 const clean=s.clean+(!s.helped&&!s.misses?1:0);
 return closestLast(s)?{...s,clean,finished:true}:{...moveFrom(s.route,s.step+1,s.placed),clean};
}
