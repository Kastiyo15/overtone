// GTR-5 deterministic, versioned question generation; no DOM or storage.
import {validExerciseMeta} from './game.js';
import {createFretboard,fretboardPositions,buildScale,buildChord,buildKey,invertChord,intervalFromDegree,pitchClassName,spellDegree} from '../theory/index.js';
export const GENERATOR_VERSION=1;
export const TOPICS=Object.freeze({mixed:'Mixed practice',notes:'Note identification',locate:'Find the note',intervals:'Intervals',scales:'Scales',keys:'Keys and harmony',triads:'Triads and inversions',arpeggios:'Arpeggios'});
export const DIFFICULTIES=['foundation','developing','advanced'];
export const ROOTS=['C','D','E','F','G','A','B','Db','Eb','F#','Ab','Bb'];
const natural=[0,2,4,5,7,9,11],all=Array.from({length:12},(_,i)=>i);
export const defaultConfig=(fretCount=24)=>({topic:'mixed',difficulty:'foundation',count:10,fretCount,minFret:0,maxFret:Math.min(5,fretCount),strings:[1,2,3,4,5,6]});
export function validConfig(c){
 return !!c&&Object.hasOwn(TOPICS,c.topic)&&DIFFICULTIES.includes(c.difficulty)&&[5,10,15,20].includes(c.count)&&[12,22,24].includes(c.fretCount)&&Number.isInteger(c.minFret)&&Number.isInteger(c.maxFret)&&c.minFret>=0&&c.maxFret<=c.fretCount&&c.minFret<=c.maxFret&&Array.isArray(c.strings)&&c.strings.length>=1&&c.strings.length<=6&&new Set(c.strings).size===c.strings.length&&c.strings.every(s=>Number.isInteger(s)&&s>=1&&s<=6)&&validExerciseMeta(c);
}
export const display=s=>String(s).replaceAll('#','♯').replaceAll('b','♭');
const showNote=n=>display(n.spelling);
const choose=(a,r)=>a[Math.floor(r()*a.length)];
export function seeded(seed){
 let x=seed>>>0;return ()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
export function shuffle(values,r){
 const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
const opt=(id,label)=>({id:String(id),label:String(label)});
const location=p=>p.string+':'+p.fret;
const locText=p=>'string '+p.string+', '+(p.fret===0?'open':'fret '+p.fret);
const ordinal=n=>['','1st','2nd','3rd','4th','5th','6th','7th'][n];
const triadTypes=['major','minor','diminished','augmented'];
const seventhTypes=['major7','minor7','dominant7','half-diminished7','diminished7'];
const rootPool=d=>d==='foundation'?['C','G','D','A','E','F']:d==='developing'?ROOTS.slice(0,9):ROOTS;
const scalePool=d=>d==='foundation'?['major','natural-minor','minor-pentatonic']:d==='developing'?['major','natural-minor','major-pentatonic','minor-pentatonic','dorian','mixolydian']:['major','natural-minor','dorian','phrygian','lydian','mixolydian','locrian','harmonic-minor','melodic-minor','major-pentatonic','minor-pentatonic'];
function mc(topic,prompt,correct,candidates,hint,explanation,r,extra={}){
 const unique=[...new Map(candidates.filter(o=>o.id!==correct.id).map(o=>[o.id,o])).values()].filter(o=>o.label!==correct.label);
 return {topic,kind:'choice',prompt,options:shuffle([correct,...shuffle(unique,r).slice(0,3)],r),correct:[correct.id],hint,explanation,...extra};
}
function multi(topic,prompt,pattern,r){
 const correct=pattern.notes.map(n=>String(n.pitchClass));
 const opts=all.map(pc=>{
  const n=pattern.notes.find(n=>n.pitchClass===pc);
  return opt(pc,n?showNote(n):display(pitchClassName(pc)));
 });
 // Supply all twelve pitch classes; correct spelling for target tones; no duplicate enharmonic pitches.
 return {topic,kind:'multi',prompt,options:shuffle(opts,r),correct,hint:'Recall the formula: '+pattern.tones.map(t=>display(t.label)).join(' · '),explanation:pattern.notes.map(showNote).join(' – ')+' · '+pattern.tones.map(t=>display(t.label)).join(' – ')};
}
function make(topic,c,r,positions){
 const d=c.difficulty,root=choose(rootPool(d),r);
 if(topic==='notes'||topic==='locate'){
  const candidates=d==='foundation'?positions.filter(p=>natural.includes(p.pitchClass)):positions;
  const p=choose(candidates.length?candidates:positions,r);
  const pool=d==='foundation'&&natural.includes(p.pitchClass)?natural:all;
  const name=display(pitchClassName(p.pitchClass));
  const width=Math.min(5,c.maxFret-c.minFret+1),start=Math.min(c.maxFret-width+1,Math.max(c.minFret,p.fret-Math.floor(r()*width)));
  const region={minFret:start,maxFret:start+width-1},window=positions.filter(x=>x.fret>=region.minFret&&x.fret<=region.maxFret);
  if(topic==='notes')return mc(topic,'Which note is at '+locText(p)+'?',opt(p.pitchClass,name),pool.map(n=>opt(n,display(pitchClassName(n)))),'Count semitones from the open string. Each fret is one semitone.', 'The '+locText(p)+' is '+display(p.note.name)+'.',r,{target:{string:p.string,fret:p.fret},region,board:true});
  return {topic,kind:'position',prompt:'Find any '+name+' in frets '+region.minFret+'–'+region.maxFret+'.',options:[],available:window.map(location),correct:window.filter(x=>x.pitchClass===p.pitchClass).map(location),hint:'Look for the same pitch class on every selected string; notes repeat every 12 frets.',explanation:name+' occurs at '+window.filter(x=>x.pitchClass===p.pitchClass).map(locText).join('; ')+'.',region,board:true};
 }
 if(topic==='intervals'){
  const definitions=[[1,0],[2,1],[2,2],[3,3],[3,4],[4,5],[5,6],[5,7],[6,8],[6,9],[7,10],[7,11],[8,12]];
  const pool=d==='foundation'?definitions.filter(([n,s])=>[0,2,3,4,5,7,12].includes(s)):definitions;
  const [degree,semitones]=choose(pool,r),interval=intervalFromDegree(degree,semitones);
  if(d!=='foundation'&&r()<0.5){
   const target=spellDegree(root+'3',degree,semitones);
   return mc(topic,'What is the ascending interval from '+display(root)+'3 to '+display(target.name)+'?',opt(interval.code,interval.name),pool.map(([dg,st])=>{const i=intervalFromDegree(dg,st);return opt(i.code,i.name);}), 'Count the written letter distance, then the semitones.',interval.name+' · '+semitones+' semitones.',r);
  }
  return mc(topic,'How many semitones are in a '+interval.name+'?',opt(semitones,semitones+' semitones'),all.concat(12).map(n=>opt(n,n+' semitones')),'Every fret is one semitone. An octave is 12.','A '+interval.name+' spans '+semitones+' semitones.',r);
 }
 if(topic==='scales'){
  const id=choose(scalePool(d),r),scale=buildScale(root,id),tone=choose(scale.tones.filter(t=>t.degree!==1),r);
  if(d==='advanced'&&r()<0.45)return multi(topic,'Select all notes of '+display(root)+' '+scale.name+'.',scale,r);
  return mc(topic,'Which note is degree '+display(tone.label)+' of '+display(root)+' '+scale.name+'?',opt(tone.note.pitchClass,showNote(tone.note)),all.map(pc=>opt(pc,display(pitchClassName(pc)))),'Use the scale’s interval formula.',''+display(root)+' '+scale.name+': '+scale.notes.map(showNote).join(' – ')+'.',r);
 }
 if(topic==='keys'){
  const minor=d!=='foundation'&&r()<0.45,key=buildKey(root,minor?'natural-minor':'major'),use7=d==='advanced'&&r()<0.5;
  const chords=use7?key.sevenths:key.triads,allowed=chords.filter(c=>c.symbol),chord=choose(allowed,r);
  return mc(topic,'What is the '+ordinal(chord.degree)+' '+(use7?'seventh chord':'triad')+' in '+display(root)+' '+(minor?'natural minor':'major')+'?',opt(chord.symbol,display(chord.symbol)),allowed.map(c=>opt(c.symbol,display(c.symbol))),'Stack diatonic thirds from the requested scale degree.',chord.roman+' is '+display(chord.symbol)+': '+chord.notes.map(showNote).join(' – ')+'.',r);
 }
 const types=topic==='triads'?(d==='foundation'?triadTypes.slice(0,2):triadTypes):(d==='foundation'?triadTypes.slice(0,2):d==='developing'?triadTypes:triadTypes.concat(seventhTypes));
 const chord=buildChord(root,choose(types,r));
 if(topic==='triads'&&d!=='foundation'&&r()<0.45){
  const inversion=choose([0,1,2],r),voicing=invertChord(root+'3',chord.id,inversion),labels=['Root position','First inversion','Second inversion'];
  // Use sounding bass and chord symbol to avoid ambiguous identification of symmetrical triads.
  return mc(topic,'Which inversion of '+display(chord.symbol)+' has '+showNote(voicing.bass)+' in the bass?',opt(inversion,labels[inversion]),labels.map((l,i)=>opt(i,l)),'The lowest sounding chord tone determines inversion.',''+showNote(voicing.bass)+' is chord tone '+display(chord.tones[inversion].label)+' · '+labels[inversion]+'.',r);
 }
 if(topic==='triads')return multi(topic,'Select all notes in the '+display(chord.symbol)+' triad.',chord,r);
 const tone=choose(chord.tones.filter(t=>t.degree!==1),r);
 return mc(topic,'Which note is the '+display(tone.label)+' of the '+display(chord.symbol)+' arpeggio?',opt(tone.note.pitchClass,showNote(tone.note)),all.map(pc=>opt(pc,display(pitchClassName(pc)))),'An arpeggio contains the notes of its chord.',''+display(chord.symbol)+': '+chord.notes.map(showNote).join(' – ')+'.',r);
}
export function generateQuestions(config,seed,version=GENERATOR_VERSION){
 if(!validConfig(config)||!Number.isInteger(seed)||seed<0||seed>0xffffffff||version!==GENERATOR_VERSION)throw new TypeError('Unsupported practice configuration.');
 const r=seeded(seed),positions=fretboardPositions(createFretboard({fretCount:config.fretCount}),config);
 // fretboardPositions expects minFret/maxFret/strings; config is intentionally compatible.
 const topics=Object.keys(TOPICS).filter(k=>k!=='mixed'),questions=[],seen=new Set();
 let cycle=[];
 for(let i=0;i<config.count;i++){
  if(config.topic==='mixed'&&!cycle.length)cycle=shuffle(topics,r);
  const topic=config.topic==='mixed'?cycle.pop():config.topic;
  let q,key;
  for(let trial=0;trial<24;trial++){
   q=make(topic,config,r,positions);key=q.topic+'|'+q.prompt;
   if(!seen.has(key))break;
  }
  seen.add(key);questions.push({...q,id:'q'+i,answerLabel:q.kind==='position'?q.explanation:q.correct.map(id=>q.options.find(o=>o.id===id)?.label).join(' · ')});
 }
 return questions;
}
export function validateResponse(question,response){
 if(!Array.isArray(response)||!response.every(v=>typeof v==='string')||new Set(response).size!==response.length)return false;
 if(question.kind==='position')return response.length===1&&question.available.includes(response[0]);
 const allowed=new Set(question.options.map(o=>o.id));
 return response.length>0&&(question.kind==='multi'||response.length===1)&&response.every(v=>allowed.has(v));
}
export function scoreQuestion(q,response){
 if(!validateResponse(q,response))throw new TypeError('Invalid answer.');
 if(q.kind==='position')return q.correct.includes(response[0]);
 return q.correct.length===response.length&&response.every(id=>q.correct.includes(id));
}
