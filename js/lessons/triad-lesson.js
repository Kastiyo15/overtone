// Unit 3: triads on the top three strings. Shapes come from the theory engine.
import {triadShapes,buildChord} from '../theory/index.js';
import {showNote,ITEMS} from '../curriculum/catalog.js';
export const ROLES=Object.freeze(['root','third','fifth']);
export const FRETS=Object.freeze([3,4,5,6,7]);
export const LESSON_ID='triad-c-major';
export const FACTS=Object.freeze({third:'triad-c-major:0',fifth:'triad-c-major:1'});
const range=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i);
export function shape(root,quality,frets=FRETS,inversion=0){
 const chord=buildChord(root,quality),found=triadShapes(root,quality,inversion,3,12).find(s=>s.locations.every(p=>frets.includes(p.fret)));
 if(!found)throw Error('This chord does not fit the lesson neck.');
 return Object.freeze(Object.fromEntries(ROLES.map((role,i)=>{const p=found.locations.find(x=>x.pitchClass===chord.notes[i].pitchClass),note=showNote(chord.notes[i].spelling);return [role,Object.freeze({role,string:p.string,fret:p.fret,pitchClass:p.pitchClass,note,label:note})];})));
}
export const SHAPES=Object.freeze({C:shape('C','major'),D:shape('D','major'),Dm:shape('D','minor')});
export const fretsText=s=>ROLES.map(r=>s[r].fret).join(', ');
const TOP='this shape uses the top three strings.';
export function triadSteps(frets){
 const withFact=(s,facts,roles)=>roles.map(r=>facts[r]?{...s[r],fact:facts[r]}:s[r]);
 return {
  show:(s,facts,title,text,roles)=>({kind:'show',frets,title,text,marks:roles.map(r=>s[r]),teaches:roles.map(r=>facts[r]).filter(Boolean)}),
  place:(s,facts,title,text,given,targets,done,more={})=>({kind:'place',frets,title,text,marks:given.map(r=>s[r]),targets:withFact(s,facts,targets),done,where:TOP,...more})
 };
}
function cMajor(){
 const {show,place}=triadSteps(FRETS),C=SHAPES.C,D=SHAPES.D,Dm=SHAPES.Dm;
 return [
  show(C,FACTS,'Every chord starts with a root','C major is named after its root, C. Here it is on the G string, fret 5.',['root']),
  show(C,FACTS,'Add the third: E','Next string, same fret. This note decides whether the chord is major or minor.',['root','third']),
  show(C,FACTS,'Add the fifth: G','Top string, two frets back. Those three notes together are C major.',ROLES),
  place(C,FACTS,'Where does the third go?','The third of C major is E.',['root'],['third'],['Yes, E','Same fret as the root, on the next string.'],{practice:true}),
  place(C,FACTS,'Now find the fifth','The fifth of C major is G.',['root','third'],['fifth'],['Yes, G','Two frets back, on the top string.'],{practice:true}),
  place(C,FACTS,'Build C major from memory','Tap its three notes on the top three strings.',[],ROLES,['That’s C major','C, E and G, from memory.'],{recall:true}),
  place(D,{},'Slide it up two frets','Same shape, starting from D. Tap the other two notes.',['root'],['third','fifth'],['That’s D major','D, F♯ and A. One shape gives you any major chord.'],{use:true}),
  place(Dm,{},'Turn it into D minor','Lower the third by one fret. Tap its new spot.',['root','fifth'],['third'],['That’s D minor','F♯ became F. Only one note changed.'],{use:true,ghost:D.third})
 ];
}
const LESSON={
 'triad-g-major':['G','major',range(8,12),'The same shape as C major, seven frets higher.'],
 'triad-f-major':['F','major',range(7,11),'The C major shape again, now starting on F.'],
 'triad-a-minor':['A','minor',range(0,4),'A minor is A, C and E. Its third is one fret lower than in A major.'],
 'triad-d-minor':['D','minor',FRETS,'D minor is D, F and A. You met it at the end of the C major lesson.']
};
function plain(id){
 const [root,quality,frets,idea]=LESSON[id],s=shape(root,quality,frets),facts={third:id+':0',fifth:id+':1'},{show,place}=triadSteps(frets),name=showNote(root)+' '+quality,[r,t,f]=ROLES.map(k=>s[k].note);
 const ask=(role,note,extra)=>({kind:'choose',frets,title:'What is the '+role+' of '+name+'?',text:'No shape this time. Just the note.',choices:[...new Set([r,t,f,...extra])].sort(),answer:note,use:true,done:['Yes, '+note,name+' = '+r+', '+t+', '+f+'.']});
 return [
  show(s,facts,'Meet '+name,idea,['root']),
  show(s,facts,'Third '+t+', fifth '+f,'Root, third, fifth. Look at where each one sits.',ROLES),
  place(s,facts,'Where does the third go?','The third of '+name+' is '+t+'.',['root'],['third'],['Yes, '+t,'Check it against the root.'],{practice:true}),
  place(s,facts,'Now the fifth','The fifth of '+name+' is '+f+'.',['root','third'],['fifth'],['Yes, '+f,'That completes the chord.'],{practice:true}),
  place(s,facts,'Build '+name+' from memory','Tap its three notes on the top three strings.',[],ROLES,['That’s '+name,r+', '+t+' and '+f+', from memory.'],{recall:true}),
  ask('third',t,['C','E','G'].filter(n=>n!==t).slice(0,2))
 ];
}
// Inversion and C-F-G facts are stored one position each; a lesson shows and then asks for the whole shape.
const marksOf=id=>{const item=ITEMS[id];return [...item.given,item.target].sort((a,b)=>b.string-a.string);};
const slot=id=>({...ITEMS[id].target,fact:id});
function inversion(id,word,low,frets){
 const a=id+':0',b=id+':1',all=marksOf(a),names=all.map(m=>m.label).join(', '),where=TOP;
 const gap=(fact,title,extra)=>({kind:'place',frets,title,text:'Two notes are in place. Tap the third one.',marks:ITEMS[fact].given,targets:[slot(fact)],done:['Yes, '+ITEMS[fact].target.label,ITEMS[fact].explain],where,...extra});
 const targets=all.map(m=>{const fact=[a,b].find(f=>ITEMS[f].target.string===m.string);return fact?slot(fact):m;});
 return [
  {kind:'show',frets,title:'Same chord, new bottom note',text:'C major is still C, E and G. Here '+low+' is the lowest. That is the '+word+' inversion.',marks:all,teaches:[a,b]},
  gap(a,'Fill the gap',{practice:true}),gap(b,'And this one',{practice:true}),
  {kind:'place',frets,title:'Build the '+word+' inversion',text:'C major with '+low+' at the bottom, on the top three strings.',marks:[],targets,done:['That’s C major',names+', from the G string up.'],recall:true,where}
 ];
}
function cfg(){
 const frets=FRETS,[fa,fr,gb]=[0,1,2].map(i=>'triad-cfg:'+i),C=ROLES.map(r=>SHAPES.C[r]),F=marksOf(fa),G=marksOf(gb),where=TOP;
 const look=(title,text,marks,teaches=[])=>({kind:'show',frets,title,text,marks,teaches});
 const gap=(fact,name)=>({kind:'place',frets,title:'Complete '+name,text:'Tap the missing note.',marks:ITEMS[fact].given,targets:[slot(fact)],done:['Yes, '+ITEMS[fact].target.label,ITEMS[fact].explain],practice:true,where});
 const build=(name,marks,facts)=>({kind:'place',frets,title:'Play '+name,text:'From memory, without leaving frets 3 to 7.',marks:[],targets:marks.map(m=>{const fact=facts.find(f=>ITEMS[f].target.string===m.string);return fact?slot(fact):m;}),done:['That’s '+name,marks.map(m=>m.label).join(', ')+'.'],recall:true,where});
 return [
  look('Start on C','The C major shape you know, at frets 5 and 3.',C),
  look('F is right next door','Keep C where it is. Move the other two up to reach F and A.',F,[fa,fr]),
  look('G is just behind','Keep the top G. Move the other two down to B and D.',G,[gb]),
  gap(fa,'F major'),gap(fr,'F major'),gap(gb,'G major'),
  build('F major',F,[fa,fr]),build('G major',G,[gb]),
  {...build('C major',C,[]),recall:false,use:true}
 ];
}
export function triadLesson(id){
 if(id===LESSON_ID)return cMajor();
 if(LESSON[id])return plain(id);
 if(id==='triad-c-first')return inversion(id,'first','E',range(6,10));
 if(id==='triad-c-second')return inversion(id,'second','G',range(0,4));
 return id==='triad-cfg'?cfg():null;
}
