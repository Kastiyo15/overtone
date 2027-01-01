// Fretboard lesson: C major on the top three strings. Pure model; no DOM or storage.
import {triadShapes,buildChord,createFretboard,positionAt,pitchClassName} from '../theory/index.js';
import {showNote,STRING_NAMES} from '../curriculum/catalog.js';
export const ROLES=Object.freeze(['root','third','fifth']);
export const FRETS=Object.freeze([3,4,5,6,7]);
export const STRINGS=Object.freeze([1,2,3,4,5,6]);
export const LESSON_ID='triad-c-major';
export const FACTS=Object.freeze({third:'triad-c-major:0',fifth:'triad-c-major:1'});
export const MAX_ROUNDS=3;
const board=createFretboard({fretCount:12});
// Root-position shape on strings 3, 2 and 1, taken from the theory engine.
function shape(root,quality){
 const chord=buildChord(root,quality),found=triadShapes(root,quality,0,3,12).find(s=>s.locations.every(p=>FRETS.includes(p.fret)));
 if(!found)throw Error('This chord does not fit the lesson neck.');
 return Object.freeze(Object.fromEntries(ROLES.map((role,i)=>{const p=found.locations.find(x=>x.pitchClass===chord.notes[i].pitchClass);return [role,Object.freeze({role,string:p.string,fret:p.fret,pitchClass:p.pitchClass,note:showNote(chord.notes[i].spelling)})];})));
}
export const SHAPES=Object.freeze({C:shape('C','major'),D:shape('D','major'),Dm:shape('D','minor')});
export const fretsText=s=>ROLES.map(r=>s[r].fret).join(', ');
const show=(title,text,roles)=>({kind:'show',shape:'C',title,text,given:roles,targets:[]});
const place=(shape,title,text,given,targets,done,more={})=>({kind:'place',shape,title,text,given,targets,done,...more});
const TEACH=[
 show('Every chord starts with a root','C major is named after its root, C. Here it is on the G string, fret 5.',['root']),
 show('Add the third: E','Next string, same fret. This note decides whether the chord is major or minor.',['root','third']),
 show('Add the fifth: G','Top string, two frets back. Those three notes together are C major.',ROLES),
 place('C','Where does the third go?','The third of C major is E.',['root'],['third'],['Yes, E','Same fret as the root, on the next string.'],{practice:true}),
 place('C','Now find the fifth','The fifth of C major is G.',['root','third'],['fifth'],['Yes, G','Two frets back, on the top string.'],{practice:true})
];
const RECALL=place('C','Build C major from memory','Tap its three notes on the top three strings.',[],ROLES,['That’s C major','C, E and G, from memory.'],{recall:true});
const USE=[
 place('D','Slide it up two frets','Same shape, starting from D. Tap the other two notes.',['root'],['third','fifth'],['That’s D major','D, F♯ and A. One shape gives you any major chord.']),
 place('Dm','Turn it into D minor','Lower the third by one fret. Tap its new spot.',['root','fifth'],['third'],['That’s D minor','F♯ became F. Only one note changed.'],{ghost:SHAPES.D.third})
];
export const startLesson=(review=false)=>({review,steps:[...(review?[]:TEACH),RECALL,...USE],index:0,placed:[],missed:[],rounds:1});
export const currentStep=s=>s.steps[s.index]||null;
export const isDone=s=>!currentStep(s);
export const stepComplete=s=>{const step=currentStep(s);return !!step&&step.targets.every(r=>s.placed.includes(r));};
export const visibleRoles=s=>{const step=currentStep(s);return step?ROLES.filter(r=>step.given.includes(r)||s.placed.includes(r)):[];};
const pending=s=>currentStep(s).targets.filter(r=>!s.placed.includes(r));
// Events describe evidence; the recorder decides whether saved progress may change.
function put(s,role,helped){
 const step=currentStep(s),missed=s.missed.includes(role);
 const events=FACTS[role]&&(step.practice||step.recall)?[{id:FACTS[role],type:helped?'missed':null},{id:FACTS[role],type:step.recall&&!missed&&!helped?'recalled':'guided'}].filter(e=>e.type):[];
 return {state:{...s,placed:[...s.placed,role],missed:helped&&!missed?[...s.missed,role]:s.missed},events:step.recall?events:events.filter(e=>e.type==='guided')};
}
export function tap(s,string,fret){
 const step=currentStep(s);if(!step||step.kind!=='place'||stepComplete(s)||!FRETS.includes(fret)||!STRINGS.includes(string))return {state:s,events:[],result:'ignored',message:''};
 const shape=SHAPES[step.shape],hit=pending(s).find(r=>shape[r].string===string&&shape[r].fret===fret);
 if(hit)return {...put(s,hit,false),result:'right',role:hit,message:''};
 if(visibleRoles(s).some(r=>shape[r].string===string&&shape[r].fret===fret))return {state:s,events:[],result:'ignored',message:''};
 const pitch=positionAt(board,string,fret).pitchClass,name=showNote(pitchClassName(pitch)),same=pending(s).find(r=>shape[r].pitchClass===pitch);
 // Right note, wrong place: useful knowledge, so never a miss.
 if(same)return {state:s,events:[],result:'elsewhere',message:name+' is right, but this shape uses the top three strings.'};
 const role=pending(s).find(r=>shape[r].string===string);
 if(!role)return {state:s,events:[],result:'wrong',message:'That’s '+name+'. Try '+(string>3?'the top three strings.':'one of the other strings.')};
 const first=step.recall&&!s.missed.includes(role),events=first&&FACTS[role]?[{id:FACTS[role],type:'missed'}]:[];
 return {state:first?{...s,missed:[...s.missed,role]}:s,events,result:'wrong',message:'That’s '+name+'. Try a '+(fret<shape[role].fret?'higher':'lower')+' fret on this string.'};
}
export function reveal(s){const step=currentStep(s);if(!step||step.kind!=='place'||stepComplete(s))return {state:s,events:[],role:null};const role=pending(s)[0];return {...put(s,role,true),role};}
// A missed recall is repeated from an empty neck until it is clean, up to MAX_ROUNDS.
export function next(s){
 const step=currentStep(s);if(!step||step.kind==='place'&&!stepComplete(s))return s;
 const again=step.recall&&s.missed.length>0&&s.rounds<MAX_ROUNDS;
 return again?{...s,placed:[],missed:[],rounds:s.rounds+1}:{...s,index:s.index+1,placed:[],missed:[]};
}
export const willRepeat=s=>!!currentStep(s)?.recall&&stepComplete(s)&&s.missed.length>0&&s.rounds<MAX_ROUNDS;
export const seenFacts=s=>{const step=currentStep(s);return step?.kind==='show'?step.given.filter(r=>FACTS[r]).map(r=>({id:FACTS[r],type:'seen'})):[];};
export const cellName=(string,fret)=>STRING_NAMES[string]+' string, fret '+fret;
