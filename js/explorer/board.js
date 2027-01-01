// Reusable accessible fretboard DOM view. No music calculations or persistent state.
import {displaySpelling,moveFocus} from './model.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const coord=p=>p.string+':'+p.fret;
const marker=f=>f>0&&[0,3,5,7,9].includes(f%12);
export function createBoardView(host,{onSelect=()=>{}}={}){
 let view=null,focus=null,buttons=new Map(),lastLayout='';
 const wrap=el('div','fret-scroll');wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Scrollable fretboard');host.append(wrap);
 function setFocus(p,move=false){
  if(!p||!buttons.has(coord(p)))return;
  for(const b of buttons.values())b.tabIndex=-1;
  focus=p;const button=buttons.get(coord(p));button.tabIndex=0;if(move)button.focus();
 }
 function render(next,orientation,{concealPitches=false,interactive=true}={}){
  const previousOffset=wrap.scrollLeft,hadFocus=wrap.contains(document.activeElement);
  const layout=orientation+':'+next.frets.join(',')+':'+next.rows.map(r=>r.string).join(',');
  view=next;buttons=new Map();
  const table=el('table','fret-table');table.setAttribute('aria-label','Guitar fretboard');table.dataset.orientation=orientation;
  const thead=el('thead'),header=el('tr'),corner=el('th','fret-string-head','String');corner.scope='col';header.append(corner);
  for(const f of view.frets){const th=el('th','fret-number',String(f));th.scope='col';if(marker(f)){const dot=el('span','fret-inlay',f%12===0?'••':'•');dot.setAttribute('aria-hidden','true');th.append(dot);}header.append(th);}
  thead.append(header);table.append(thead);
  const tbody=el('tbody');
  for(const row of view.rows){
   const tr=el('tr');tr.dataset.string=String(row.string);
   const th=el('th','fret-string-head');th.scope='row';th.append(el('span','fret-string-name',displaySpelling(row.open.spelling)),el('span','fret-string-number',String(row.string)));tr.append(th);
   for(const cell of row.cells){
    const td=el('td','fret-cell');if(cell.fret===0)td.classList.add('fret-nut');
    const button=el(interactive?'button':'span','fret-hit');if(interactive)button.type='button';button.dataset.string=String(cell.string);button.dataset.fret=String(cell.fret);
    button.dataset.role=cell.role;button.dataset.visible=String(cell.visible);button.dataset.match=String(cell.match);button.dataset.selected=String(cell.selected);
    button.setAttribute('aria-label','String '+cell.string+', '+(cell.fret===0?'open':'fret '+cell.fret)+(concealPitches?(cell.selected?', marked':''): ', '+displaySpelling(cell.note.name)+(cell.annotation?', '+cell.annotation:cell.inPattern?', in pattern':', outside pattern')));
    if(interactive){button.setAttribute('aria-pressed',String(cell.selected));button.tabIndex=-1;}
    const chip=el('span','fret-chip',cell.label);chip.setAttribute('aria-hidden','true');button.append(chip);
    if(interactive){button.addEventListener('focus',()=>{setFocus(cell);});
    button.addEventListener('click',()=>{focus=cell;onSelect({string:cell.string,fret:cell.fret});});
    button.addEventListener('keydown',e=>{const target=moveFocus(view,cell.string,cell.fret,e.key);if(target){e.preventDefault();setFocus(target,true);}});
    buttons.set(coord(cell),button);}td.append(button);tr.append(td);
   }
   tbody.append(tr);
  }
  table.append(tbody);wrap.replaceChildren(table);
  if(!focus||!buttons.has(coord(focus)))focus={string:view.rows[0].string,fret:view.frets[0]};
  if(interactive)setFocus(focus,hadFocus);
  if(layout===lastLayout)wrap.scrollLeft=previousOffset;
  else wrap.scrollLeft=orientation==='left'?wrap.scrollWidth:0;
  lastLayout=wrap.clientWidth?layout:'';
 }
 return {render};
}
