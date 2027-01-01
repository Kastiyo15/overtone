import {lessonById} from '../curriculum/catalog.js';
import {NEXT_CONTENT} from '../curriculum/next-content.js';
import {pick} from './first-lessons.js';
import {seeded,shuffle} from '../practice/questions.js';
function see(diagram,teaches=[]){return {kind:'show',...diagram,teaches};}
export function nextLesson(id){
 const content=NEXT_CONTENT.find(l=>l.id===id);if(!content)return null;
 const ids=lessonById(id).items,steps=[],groups=[];
 // Shared diagrams (e.g. a three-string box) are taught only once.
 for(const [i,entry] of content.facts.entries()){
  const last=groups.at(-1);if(last?.diagram===entry.diagram)last.indices.push(i);else groups.push({diagram:entry.diagram,indices:[i]});
 }
 const ask=(i,recall)=>{
  const {diagram,fact}=content.facts[i],key=ids[i],mode=recall?{recall:true}:{practice:true};
  if(fact.kind==='pick'){
   const step=pick(key,{...mode,text:recall?'From memory now.':'Think about the idea you just saw.'});
   const seed=[...key].reduce((n,ch)=>Math.imul(n^ch.charCodeAt(0),16777619)>>>0,2166136261);step.choices=shuffle([...step.choices],seeded(seed+(recall?1:0)));
   return step;
  }
  return {kind:'place',...mode,title:fact.prompt,text:recall?'From memory now.':'Find the position you just saw.',frets:diagram.frets,marks:recall?fact.given:diagram.marks.filter(m=>m.string!==fact.target.string||m.fret!==fact.target.fret),targets:[{...fact.target,fact:key}],where:'use the named string and the shape you learned.',done:['Yes, '+fact.target.label,fact.explain]};
 };
 // Notes on the neck say what the chord is; the chord box says how to hold it.
 const fingers=(title,more={})=>({kind:'show',box:content.box.id,title,text:content.box.text,...more});
 for(const group of groups){steps.push(see(group.diagram,group.indices.map(i=>ids[i])),...(content.box&&!steps.length?[fingers('Where your fingers go')]:[]),...group.indices.map(i=>ask(i,false)));}
 const order=ids.map((_,i)=>i);order.push(order.shift());steps.push(...order.map(i=>ask(i,true)));
 if(content.use){
  const d=content.use;
  if(/^solo-box/.test(id))steps.push({kind:'place',...d,marks:[],targets:d.marks,use:true,where:'use the three taught strings.',done:['That’s the shape','Try it on your guitar when you can.']});
  else steps.push(content.box?fingers('Try it on your guitar',{sounds:d.marks,listen:d.listen,use:true,text:content.box.text+' It’s waiting in Guitar time.'}):{...see(d),text:id.startsWith('arp-')?d.text+' Guitar time has it on a beat.':d.text,use:true});
 }else{
  const d=content.facts.at(-1).diagram;
  if(d.marks.length){const text=id.startsWith('modes-')?'Play up and back down, then rest on the green note. Guitar time has it on a beat, with home underneath.':id.startsWith('caged-')?'Find the green roots, then pick the other notes one at a time. It is the same G chord in a new place.':'Try the marked notes on your guitar when you can.';steps.push({...see({...d,title:'Use the shape on your guitar',text}),use:true});}
  else if(id.startsWith('caged-')){const d=content.facts.find(x=>x.diagram.marks.length)?.diagram;if(d)steps.push({...see({...d,title:'Find G in another shape',text:'Pick the marked notes one at a time. They are still G, B and D, with the green roots in a new place.'}),use:true});}
 }
 return steps;
}
