// Tappable neck. Strings run top (high E) to bottom (low E), as in tab.
import {FRETS,STRINGS,ROLES,cellName} from './triad-lesson.js';
import {STRING_NAMES} from '../curriculum/catalog.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
export function createNeck(host,{onTap=()=>{}}={}){
 const cells=new Map();let order=FRETS,focus='3:5',layout='';
 function build(left){
  order=left?[...FRETS].reverse():[...FRETS];cells.clear();host.replaceChildren();host.dataset.left=String(left);
  const grid=el('div','neck-grid');
  for(const s of STRINGS){
   const name=el('span','neck-name',STRING_NAMES[s].slice(-1));name.setAttribute('aria-hidden','true');grid.append(name);
   for(const f of order){const b=el('button','neck-cell');b.type='button';b.dataset.string=String(s);b.dataset.fret=String(f);b.append(el('span','neck-chip'));
    b.addEventListener('click',()=>{focus=s+':'+f;rove();onTap(s,f);});
    b.addEventListener('keydown',e=>{const c=order.indexOf(f),to={ArrowUp:[s-1,c],ArrowDown:[s+1,c],ArrowLeft:[s,c-1],ArrowRight:[s,c+1]}[e.key],target=to&&cells.get(to[0]+':'+order[to[1]]);if(!target)return;e.preventDefault();focus=to[0]+':'+order[to[1]];rove();target.focus();});
    cells.set(s+':'+f,b);grid.append(b);}
  }
  grid.append(el('span'));for(const f of order){const n=el('span','neck-fret',String(f));n.dataset.marker=String([3,5,7].includes(f));n.setAttribute('aria-hidden','true');grid.append(n);}
  host.append(grid);
 }
 function rove(){for(const [k,b] of cells)b.tabIndex=k===focus?0:-1;}
 return {
  render({shape,roles,ghost=null,interactive=false,left=false,label=''}){
   if(layout!==String(left)){layout=String(left);build(left);}
   host.dataset.interactive=String(interactive);host.setAttribute('role','group');host.setAttribute('aria-label',label);
   const marks=new Map(roles.map(r=>[shape[r].string+':'+shape[r].fret,shape[r]])),ghostKey=ghost&&ghost.string+':'+ghost.fret;
   for(const [key,b] of cells){
    const m=marks.get(key),chip=b.firstChild,faded=!m&&key===ghostKey;
    chip.textContent=m?m.note:faded?ghost.note:'';b.dataset.role=m?m.role:faded?'ghost':'';delete b.dataset.wrong;
    b.setAttribute('aria-disabled',String(!interactive));b.setAttribute('aria-label',cellName(b.dataset.string,b.dataset.fret)+(m?', '+m.note+', '+m.role:faded?', '+ghost.note+', old third':''));
   }
   rove();
  },
  flash(string,fret){const b=cells.get(string+':'+fret);if(!b)return;delete b.dataset.wrong;void b.offsetWidth;b.dataset.wrong='true';}
 };
}
export function legend(host,roles){host.replaceChildren(...ROLES.map(r=>{const s=el('span','neck-key',r[0].toUpperCase()+r.slice(1));s.dataset.role=r;s.dataset.on=String(roles.includes(r));return s;}));}
