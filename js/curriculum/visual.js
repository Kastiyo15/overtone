import {showNote,noteAt,STRING_NAMES} from './catalog.js';
import {drawTab} from '../guitar/tab.js';
export const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
// The same diagrams teach, conceal and expose the target in all three activities.
export function structureDiagram(host,item,{reveal=false,selected=null}={}){
 if(item?.tab){drawTab(host,item.tab);return true;}
 const v=item?.visual;if(!v)return false;
 host.replaceChildren();const figure=el('figure',undefined,'course-figure'),row=el('div',undefined,'study-slots study-slots--'+v.kind);
 for(let i=0;i<v.labels.length;i++){
  const slot=el('div',undefined,'study-slot');slot.dataset.target=String(i===v.target);
  const root=i===0&&v.kind!=='key',value=reveal||root?showNote(v.notes[i]):i===v.target&&selected!==null?showNote(selected):'—';
  slot.append(el('small',showNote(v.labels[i])),el('strong',value));if(i===v.target)slot.setAttribute('aria-label',showNote(v.labels[i])+': '+value+' (target)');row.append(slot);
 }
 figure.append(row);
 if(reveal&&v.steps){const steps=el('div',undefined,'study-steps');for(let i=1;i<v.steps.length;i++)steps.append(el('span',(v.steps[i]-v.steps[i-1])+' semitones'));figure.append(steps);}
 figure.append(el('figcaption',v.kind==='triad'?'Chord tones · root, third and fifth':v.kind==='scale'?'Scale degrees · each slot represents a note':'Roman numerals · chords within the key','muted small'));host.append(figure);return true;
}
export function fretChoices(host,item,q,{left=false,reveal=false,selected=null,disabled=false,onSelect}){
 const frets=Array.from({length:13},(_,i)=>left?12-i:i);
 host.replaceChildren();const grid=el('div',undefined,'study-frets');grid.setAttribute('role','group');grid.setAttribute('aria-label',STRING_NAMES[item.string]+' string, select a fret');
 for(const f of frets){const b=el('button',undefined,'study-fret');b.type='button';b.disabled=disabled;b.dataset.marker=String([3,5,7,9,12].includes(f));b.setAttribute('aria-label','Fret '+f+(reveal?' · '+showNote(noteAt(item.string,f)) :''));b.setAttribute('aria-pressed',String(selected===String(f)));b.append(el('strong',reveal?showNote(noteAt(item.string,f)):'·'),el('small',String(f)));b.addEventListener('click',()=>onSelect(String(f)));grid.append(b);}
 host.append(el('p',STRING_NAMES[item.string]+' string · tap a fret','muted small'),grid);
}
