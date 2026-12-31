import {enter} from './motion.js';
export function menuPosition(anchor,panel,viewport,{gap=6,edge=8}={}){
  const maxX=Math.max(edge,viewport.width-edge-panel.width);
  const left=Math.max(edge,Math.min(maxX,anchor.right-panel.width));
  const bottom=Math.min(viewport.height-edge,Math.max(edge,anchor.bottom+gap)),topAnchor=Math.min(viewport.height-edge,Math.max(edge,anchor.top-gap));
  const below=viewport.height-edge-bottom,above=topAnchor-edge;
  const flip=below<panel.height&&above>below;
  const maxHeight=Math.max(0,flip?above:below);
  const top=Math.max(edge,flip?topAnchor-Math.min(panel.height,maxHeight):bottom);
  return {left,top,maxHeight,placement:flip?'above':'below'};
}
// Menu is an action list, not a filter form. Use a dialog for controls/selects.
export function bindMenu(trigger,menu) {
  const doc=trigger.ownerDocument,win=doc.defaultView;
  const original={hidden:menu.hidden,role:menu.getAttribute('role'),expanded:trigger.getAttribute('aria-expanded'),popup:trigger.getAttribute('aria-haspopup'),controls:trigger.getAttribute('aria-controls')};
  const abort=new AbortController(),options={signal:abort.signal};
  const native=typeof menu.showPopover==='function';
  if(native)menu.setAttribute('popover','manual');
  menu.hidden=true;menu.setAttribute('role','menu');trigger.setAttribute('aria-haspopup','menu');trigger.setAttribute('aria-expanded','false');
  if(menu.id)trigger.setAttribute('aria-controls',menu.id);
  let open=false,animation=null;
  const items=()=>Array.from(menu.querySelectorAll('[role=menuitem]')).filter(x=>!x.disabled&&x.getAttribute('aria-disabled')!=='true'&&!x.hidden);
  function position(){
    const a=trigger.getBoundingClientRect();
    const viewport={width:doc.documentElement.clientWidth,height:doc.documentElement.clientHeight};
    menu.style.maxHeight='none';
    const p=menuPosition(a,menu.getBoundingClientRect(),viewport);
    menu.style.left=p.left+'px';menu.style.top=p.top+'px';menu.style.maxHeight=p.maxHeight+'px';
  }
  function show({last=false}={}){
    if(open)return;menu.hidden=false;
    if(native)menu.showPopover();
    open=true;trigger.setAttribute('aria-expanded','true');position();
    animation=enter(menu,trigger);
    const list=items();(last?list.at(-1):list[0])?.focus({preventScroll:true});
  }
  function close({restore=true}={}){
    if(!open)return;open=false;animation?.cancel();animation=null;
    if(native)menu.hidePopover();
    menu.hidden=true;trigger.setAttribute('aria-expanded','false');
    if(restore&&trigger.isConnected)trigger.focus({preventScroll:true});
  }
  trigger.addEventListener('click',()=>open?close():show(),options);
  trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();show({last:e.key==='ArrowUp'});}},options);
  menu.addEventListener('keydown',e=>{
    const list=items(),idx=list.indexOf(doc.activeElement);
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
    if(e.key==='Tab'){close();return;}
    if(!list.length)return;
    let next;
    if(e.key==='ArrowDown')next=(idx+1)%list.length;
    if(e.key==='ArrowUp')next=(idx-1+list.length)%list.length;
    if(e.key==='Home')next=0;if(e.key==='End')next=list.length-1;
    if(next!==undefined){e.preventDefault();list[next]?.focus();}
  },options);
  menu.addEventListener('click',e=>{if(items().some(x=>x===e.target||x.contains(e.target)))close({restore:menu.contains(doc.activeElement)});},options);
  doc.addEventListener('pointerdown',e=>{if(open&&!menu.contains(e.target)&&!trigger.contains(e.target))close({restore:false});},options);
  win.addEventListener('resize',()=>{if(open)position();},options);
  doc.addEventListener('scroll',e=>{if(open&&!menu.contains(e.target))position();},{...options,capture:true});
  return {show,close,destroy(){close({restore:false});abort.abort();if(native)menu.removeAttribute('popover');menu.hidden=original.hidden;
    for(const [el,k,v] of [[menu,'role',original.role],[trigger,'aria-expanded',original.expanded],[trigger,'aria-haspopup',original.popup],[trigger,'aria-controls',original.controls]])v===null?el.removeAttribute(k):el.setAttribute(k,v);}};
}
