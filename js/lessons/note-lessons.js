// Units 1 and 2: note names, octave shapes and intervals as shapes.
import {ITEMS,lessonById,showNote,noteAt,STRING_NAMES,stringName,NATURAL} from '../curriculum/catalog.js';
const range=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i);
const LOW=range(0,7),HIGH=range(5,12);
const mark=(string,fret,label,role='note')=>({string,fret,label,role});
const note=(s,f)=>showNote(noteAt(s,f));
// Ask in a different order from the one just shown.
const mixed=list=>list.length<3?[...list].reverse():[...list.slice(1).filter((_,i)=>i%2===0),list[0],...list.slice(1).filter((_,i)=>i%2===1)];
const naturalChoices=NATURAL.slice();
function openStrings(id,ids){
 const strings=ids.map(i=>ITEMS[i].string),low=strings.includes(6),saying=low?'Eddie Ate Dynamite':'Good Bye Eddie';
 const names=ids.map(i=>ITEMS[i].answer);
 const ask=(i,more)=>{const {string,answer}=ITEMS[i];return {kind:'choose',frets:LOW,title:'Which note is this open string?',marks:[mark(string,0,'?','ask')],choices:naturalChoices,answer,fact:i,done:['Yes, '+answer,STRING_NAMES[string]+' string, played open.'],...more};};
 return [
  {kind:'show',frets:LOW,title:low?'The three thick strings':'The three thin strings',text:'From thicker to thinner: '+names.join(', ')+'. Say “'+saying+'”.',marks:ids.map(i=>mark(ITEMS[i].string,0,ITEMS[i].answer)),teaches:ids},
  ...mixed(ids).map(i=>ask(i,{practice:true,text:'Think “'+saying+'”.',hint:'Say “'+saying+'”.'})),
  ...ids.slice().reverse().map(i=>ask(i,{recall:true,text:'From memory now.'}))
 ];
}
function stringNotes(id,ids){
 const facts=ids.map(i=>ITEMS[i]),s=facts[0].string,name=stringName(s)+' string',landmarks=id.endsWith('landmarks');
 const anchors=lessonById('string-'+s+'-landmarks').items.map(i=>ITEMS[i]),window=f=>f<=7?LOW:HIGH;
 const markOf=f=>mark(s,f.fret,note(s,f.fret));
 const shown=[LOW,HIGH].map(frets=>({frets,facts:facts.filter(f=>window(f.fret)===frets)})).filter(g=>g.facts.length);
 // Landmarks already learned stay visible while the gaps are introduced.
 const known=frets=>(landmarks?[]:anchors).filter(a=>frets.includes(a.fret)).map(a=>mark(s,a.fret,note(s,a.fret),'root'));
 const text=landmarks?['Your guitar has dots at frets 3, 5, 7 and 12. Learn those notes first.','Fret 12 is the open string again, one octave higher.']:['The gaps fill in between your landmarks. Only E–F and B–C are one fret apart.','Same rule higher up: two frets per letter, except E–F and B–C.'];
 const find=(f,more)=>{const n=note(s,f.fret),frets=window(f.fret);return {kind:'place',frets,title:'Find '+n+' on the '+name,marks:more.practice?known(frets):[],targets:[{...markOf(f),fact:f.id}],done:['Yes, '+n,'Fret '+f.fret+' on the '+name+'.'],where:'stay on the '+name+'.',...more};};
 return [
  ...shown.map((g,i)=>({kind:'show',frets:g.frets,title:i?'Higher up the '+name:'Notes on the '+name,text:text[g.frets===LOW?0:1],marks:[...known(g.frets),...g.facts.map(markOf)],teaches:g.facts.map(f=>f.id)})),
  ...facts.map(f=>find(f,{practice:true,text:landmarks?'Use the fret numbers and dots.':'Count from the nearest green landmark.'})),
  ...mixed(facts).map(f=>find(f,{recall:true,text:'From memory now.'})),
  ...mixed(facts).slice(0,2).reverse().map(f=>({kind:'choose',frets:window(f.fret),title:'Now name this one',text:'Same string, the other way round.',marks:[mark(s,f.fret,'?','ask')],choices:naturalChoices,answer:f.answer,use:true,done:['Yes, '+f.answer,'Fret '+f.fret+'.']}))
 ];
}
// Neck-tap facts: see the shapes, try each one, then do them again without the explanation.
const WORDS={
 'octave-e':['The octave shape','Two strings towards the floor, two frets up. It is the same note, higher.'],
 'octave-a':['The same shape from the A string','It lands on the G string. Now you can name notes there too.'],
 'shape-thirds':['Two kinds of third','Major: next string, one fret back. Minor: two frets back.'],
 'shape-fourths-fifths':['Fourth and fifth','Fourth: next string, same fret. Fifth: next string, two frets up.'],
 'shape-b-string':['The B string shift','Crossing from G to B, every shape moves up one fret.']
};
function spots(id,ids){
 const [title,text]=WORDS[id],facts=ids.map(i=>ITEMS[i]);
 const used=facts.flatMap(f=>[...f.given,f.target].map(m=>m.fret)),lo=Math.max(0,Math.min(...used)-1),frets=range(lo,Math.max(lo+7,...used));
 const ask=(f,more)=>({kind:'place',frets,title:showNote(f.prompt).replace(/\.$/,''),marks:f.given,targets:[{...f.target,fact:f.id}],done:['Yes, '+f.target.label,f.explain],...more});
 const steps=[
  ...facts.slice(0,2).map((f,i)=>({kind:'show',frets,title:i?showNote(f.say):title,text:i?f.explain:text,marks:[...f.given,f.target],teaches:i?facts.slice(1).map(x=>x.id):[f.id]})),
  ...facts.map(f=>ask(f,{practice:true,text:f.explain})),
  ...mixed(facts).map(f=>ask(f,{recall:true,text:'From memory now.'}))
 ];
 if(id.startsWith('octave'))steps.push(...mixed(facts).slice(0,2).map(f=>({kind:'choose',frets,title:'Name this note',text:'Find its partner on the thick strings.',marks:[mark(f.target.string,f.target.fret,'?','ask')],choices:naturalChoices,answer:f.target.label,use:true,hint:'Go two strings down and two frets back.',done:['Yes, '+f.target.label,'The octave shape works in both directions.']})));
 return steps;
}
// The five fret counts, walked up one string from G, then used from C.
function distances(id,ids){
 const NAMES=['whole tone','minor third','major third','perfect fifth','octave'],counts=ids.map(i=>ITEMS[i].answer),frets=range(3,10),root=mark(6,3,'G','root');
 const up=(i,from=root,more={})=>{const fret=from.fret+Number(counts[i]),n=note(from.string,fret);return {kind:'place',frets,title:'Go up a '+NAMES[i]+' from '+from.label,text:counts[i]+' frets higher on the same string.',marks:[from],targets:[mark(from.string,fret,n,i===3?'fifth':i?'third':'note')],done:['Yes, '+n,'A '+NAMES[i]+' is '+counts[i]+' frets.'],where:'stay on the same string.',...more};};
 const ask=(i,more)=>({kind:'choose',title:i===4?'How many frets is an octave?':'How many frets is a '+NAMES[i]+'?',choices:['2','3','4','5','7','12'],answer:counts[i],fact:ids[i],done:['Yes, '+counts[i],'A'+(i===4?'n ':' ')+NAMES[i]+' is '+counts[i]+' frets.'],...more});
 const teach=(i,title,text)=>({kind:'show',frets,title,text,marks:[root,...(i<4?[mark(6,3+Number(counts[i]),note(6,3+Number(counts[i])),i===3?'fifth':i?'third':'note')]:[])],teaches:[ids[i]]});
 return [
  teach(0,'One fret, one semitone','A whole tone is two frets. From G, that lands on A.'),
  teach(1,'Minor third: 3 frets','It gives a chord its minor sound.'),
  teach(2,'Major third: 4 frets','One fret more than minor. It sounds brighter.'),
  teach(3,'Perfect fifth: 7 frets','The sturdy partner in almost every chord.'),
  teach(4,'Octave: 12 frets','Twelve frets up, the same note comes round again.'),
  ...[0,1,2,3,4].map(i=>ask(i,{practice:true,text:'You have just seen it.'})),
  ...[2,0,4,1,3].map(i=>ask(i,{recall:true,text:'From memory now.'})),
  ...[2,1,3].map(i=>up(i,mark(5,3,'C','root'),{use:true}))
 ];
}
export function noteLesson(id){
 const lesson=lessonById(id);if(!lesson)return null;
 if(id==='open-low'||id==='open-high')return openStrings(id,lesson.items);
 if(/^string-[65]-(landmarks|naturals)$/.test(id))return stringNotes(id,lesson.items);
 if(WORDS[id])return spots(id,lesson.items);
 return id==='distances'?distances(id,lesson.items):null;
}
