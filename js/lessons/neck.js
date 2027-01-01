// Tappable neck. Strings run top (high E) to bottom (low E), as in tab.
import {STRING_NAMES} from '../curriculum/catalog.js';
const STRINGS=[1,2,3,4,5,6],ROLES=['root','third','fifth'];
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
export const cellName=(string,fret)=>STRING_NAMES[string]+' string, '+(Number(fret)===0?'open':'fret '+fret);
const spoken={root:', root',third:', third',fifth:', fifth',ghost:', previous third',ask:', marked',mute:', don’t play'};
export function createNeck(host,{onTap=()=>{}}={}){
 const cells=new Map();let order=[],focus='',layout='',enabled=false,grid=null;
 function build(frets,left){
  order=left?[...frets].reverse():[...frets];cells.clear();host.replaceChildren();host.dataset.left=String(left);
  grid=el('div','neck-grid');grid.dataset.frets=String(frets.length);
  for(const s of STRINGS){
   const name=el('span','neck-name',STRING_NAMES[s].slice(-1));name.setAttribute('aria-hidden','true');grid.append(name);
   for(const f of order){const b=el('button','neck-cell');b.type='button';b.dataset.string=String(s);b.dataset.fret=String(f);b.append(el('span','neck-chip'));
    b.addEventListener('click',()=>{if(!enabled)return;focus=s+':'+f;rove();onTap(s,f);});
    b.addEventListener('keydown',e=>{if(!enabled)return;const c=order.indexOf(f),to={ArrowUp:[s-1,c],ArrowDown:[s+1,c],ArrowLeft:[s,c-1],ArrowRight:[s,c+1]}[e.key],target=to&&cells.get(to[0]+':'+order[to[1]]);if(!target)return;e.preventDefault();focus=to[0]+':'+order[to[1]];rove();target.focus();});
    cells.set(s+':'+f,b);grid.append(b);}
  }
  grid.append(el('span'));for(const f of order){const n=el('span','neck-fret',String(f));n.dataset.marker=String([3,5,7,9,12].includes(f));n.setAttribute('aria-hidden','true');grid.append(n);}
  host.append(grid);focus='3:'+frets[Math.floor(frets.length/2)];
 }
 function rove(){for(const [k,b] of cells)b.tabIndex=enabled&&k===focus?0:-1;}
 return {
  // marks: {string,fret,label,role}, role being root, third, fifth, note, ask or ghost.
  render({frets,marks,interactive=false,left=false,small=false,label=''}){
   const key=left+':'+frets.join();if(layout!==key){layout=key;build(frets,left);}
   enabled=interactive;host.dataset.interactive=String(interactive);host.dataset.small=String(small);host.setAttribute('role',interactive?'group':'img');grid.setAttribute('aria-hidden',String(!interactive));
   const visible=marks.filter(m=>frets.includes(m.fret));const description=visible.map(m=>cellName(m.string,m.fret)+(m.role==='ask'?', marked':', '+m.label+(spoken[m.role]||''))+(m.active?', play now':'')).join('; ');
   host.setAttribute('aria-label',interactive?label:([label,description].filter(Boolean).join('. ')||'Empty fretboard'));
   const byCell=new Map(marks.map(m=>[m.string+':'+m.fret,m]));
   for(const [at,b] of cells){
    const m=byCell.get(at);b.firstChild.textContent=m?m.label:'';b.dataset.role=m?m.role:'';delete b.dataset.wrong;if(m&&typeof m.active==='boolean')b.dataset.active=String(m.active);else delete b.dataset.active;
    b.setAttribute('aria-disabled',String(!interactive));b.setAttribute('aria-label',cellName(b.dataset.string,b.dataset.fret)+(m?(m.role==='ask'?'':', '+m.label)+(spoken[m.role]||'')+(m.active?', play now':''):''));
   }
   rove();
  },
  flash(string,fret){const b=cells.get(string+':'+fret);if(!b)return;delete b.dataset.wrong;void b.offsetWidth;b.dataset.wrong='true';}
 };
}
// `names` can list fewer roles, or give a plain note a name, such as the seventh of a chord.
export function legend(host,roles,names=ROLES.map(r=>[r,r[0].toUpperCase()+r.slice(1)])){host.replaceChildren(...names.map(([r,name])=>{const s=el('span','neck-key',name);s.dataset.role=r;s.dataset.on=String(roles.includes(r));return s;}));}
