// One fact as one full-screen card. Pure: no DOM or storage.
import {ITEMS,NATURAL,STRING_NAMES,lessonById,noteAt,showNote} from '../curriculum/catalog.js';
import {isRight} from '../curriculum/model.js';
import {studyQuestion} from '../curriculum/study-model.js';
import {NEXT_CONTENT} from '../curriculum/next-content.js';
import {POWER_FRETS} from '../guitar/power.js';
import {triadShapes} from '../theory/index.js';
const ROLES=['root','third','fifth'];
const taught=new Map(NEXT_CONTENT.flatMap(l=>l.facts.map((f,i)=>[l.id+':'+i,f.diagram.frets])));
const range=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i);
const sentence=s=>s[0].toUpperCase()+s.slice(1);
const ORDER=['C','C#','Db','D','D#','Eb','E','F','F#','Gb','G','G#','Ab','A','A#','Bb','B'];
// Turns each stored question into the statement it teaches.
export function statement(item){
 if(item.say)return showNote(item.say);
 const a=showNote(item.answer);
 if(item.kind==='fret')return item.openOnly?'String '+item.string+' is '+a:'Fret '+item.fret+' is '+a;
 const forms=[[/^What is the (.+)\?$/,m=>'The '+m[1]+' is '+a],[/^Which note is degree (.+)\?$/,m=>'Degree '+m[1]+' is '+a],[/^Which chord is (.+)\?$/,m=>m[1]+' is '+a],[/^How many frets are in a (.+)\?$/,m=>'A '+m[1]+' is '+a+' frets'],[/^How many (semitones|frets) make an? (.+)\?$/,m=>(m[2]==='octave'?'An ':'A ')+m[2]+' is '+a+' '+m[1]]];
 for(const [pattern,write] of forms){const m=item.prompt.match(pattern);if(m)return showNote(write(m));}
 throw Error('No lesson wording for '+item.id);
}
// A way to work the note out, not just the note.
export function reason(item){
 if(item.kind!=='fret')return showNote(item.explain);
 const {string,fret}=item,name=STRING_NAMES[string]+' string';
 if(item.openOnly)return string>=4?'Thickest first, the low strings are E, A, D. Think “Eddie Ate Dynamite”.':'The thinner strings are G, B, E. Think “Good Bye Eddie”.';
 if(fret===12)return 'Fret 12 is the open '+name+' again, one octave higher.';
 if(string>1&&noteAt(string,fret)===noteAt(string-1,0)&&fret<=5)return 'This is the same note as the next string played open.';
 if(!NATURAL.includes(item.answer))return showNote(item.answer)+' is one fret above '+item.answer[0]+'. Sharp means one fret higher.';
 let back=fret-1;while(!NATURAL.includes(noteAt(string,back)))back--;
 const from=noteAt(string,back);return fret-back===1?item.answer+' is right next to '+from+'. Only E–F and B–C sit one fret apart.':item.answer+' is two frets above '+from+'. Most neighbouring letters are two frets apart.';
}
export function triadShape(item){
 const m=item.lesson.match(/^triad-([a-g])-(major|minor|diminished)$/);if(!m)return null;
 const [found]=triadShapes(m[1].toUpperCase(),m[2],0,3,12);
 return found.locations.map((p,i)=>({string:p.string,fret:p.fret,role:ROLES[i],label:showNote(item.visual.notes[i])}));
}
function windowFor(marks){
 const lo=Math.min(...marks.map(m=>m.fret)),hi=Math.max(...marks.map(m=>m.fret)),from=Math.max(0,Math.min(lo-1,8));
 return range(from,Math.min(12,Math.max(from+4,hi)));
}
export function cardFor(course,id,now=Date.now()){
 const item=ITEMS[id],q=studyQuestion(course,id,now),teach=q.stage==='discover',shape=item.kind==='fact'?triadShape(item):null;
 const card={id,q,teach,title:teach?statement(item):showNote(q.prompt),text:teach?reason(item):'',answer:statement(item),reason:reason(item),neck:null,choices:[],target:null,legend:!!shape};
 if(item.kind==='spot'){
  const full=[...item.given,item.target];card.spot=true;card.target=item.target;card.legend=item.lesson.startsWith('triad-');
  card.neck={frets:taught.get(id)||(item.lesson.startsWith('power-')?POWER_FRETS:windowFor(full)),marks:teach?full:item.given,full};
 }else if(item.kind==='fret'){
  const mark={string:item.string,fret:item.fret,role:'note',label:showNote(item.answer)};
  card.neck={frets:item.fret<=6?range(0,6):range(6,12),marks:teach?[mark]:q.reverse?[]:[{...mark,role:'ask',label:'?'}],full:[mark]};
  card.target=mark;
 }else if(shape){
  const target=shape[item.visual.target];card.target=target;
  card.neck={frets:windowFor(shape),marks:teach?shape:shape.filter(m=>m!==target),full:shape};
  if(!teach)card.title='Tap the '+item.prompt.match(/^What is the (.+)\?$/)[1];
 }
 card.kind=teach?'teach':q.reverse||shape||item.kind==='spot'?'neck':'choice';
 if(card.kind==='choice')card.choices=[...q.options].sort((a,b)=>ORDER.includes(a)&&ORDER.includes(b)?ORDER.indexOf(a)-ORDER.indexOf(b):item.visual?.kind==='key'?item.visual.notes.indexOf(a)-item.visual.notes.indexOf(b):Number(a)-Number(b)||0);
 return card;
}
export const gradeChoice=(card,value)=>({result:isRight(card.q,value)?'right':'wrong',message:'',answer:value});
export function gradeTap(card,string,fret){
 const t=card.target;
 if(card.spot&&ITEMS[card.id].tab&&string!==t.string)return {result:'wrong',message:'Check the line in the tab.'};
 if(string!==t.string)return card.neck.marks.some(m=>m.string===string&&m.fret===fret)?{result:'ignored',message:''}:{result:'elsewhere',message:'Use the '+STRING_NAMES[t.string]+' string for this one.'};
 const right=card.legend||card.spot?fret===t.fret:isRight(card.q,String(fret));
 return {result:right?'right':'wrong',message:right?'':'That’s '+showNote(noteAt(string,fret))+'.',answer:card.legend||card.spot?card.q.answer:String(fret)};
}
export const lessonOf=id=>lessonById(ITEMS[id].lesson);
