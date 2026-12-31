import {enter} from './motion.js';
// Native dialog supplies modality, Escape, focus trap. Initial focus never lands on a select.
export function bindDialog(dialog,{heading=dialog.querySelector('.ms-dialog-title'),backdrop=true}={}){
  const doc=dialog.ownerDocument,abort=new AbortController(),opt={signal:abort.signal};
  let trigger=null,animation=null;
  const originalTab=heading?.getAttribute('tabindex'),originalAuto=heading?.getAttribute('autofocus');
  if(heading){heading.tabIndex=-1;heading.setAttribute('autofocus','');}
  function open(from=doc.activeElement){
    if(dialog.open)return;trigger=from;dialog.showModal();heading?.focus({preventScroll:true});dialog.scrollTop=0;animation=enter(dialog,from);
  }
  function close(){if(dialog.open){animation?.cancel();dialog.close();}}
  dialog.addEventListener('click',e=>{
    if(e.target.closest?.('[data-ms-close]'))close();
    else if(backdrop&&e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}
  },opt);
  dialog.addEventListener('close',()=>{if(dialog.open)return;animation?.cancel();animation=null;if(trigger?.isConnected)trigger.focus({preventScroll:true});trigger=null;},opt);
  return {open,close,destroy(){close();abort.abort();if(trigger?.isConnected)trigger.focus({preventScroll:true});if(heading){for(const [k,v] of [['tabindex',originalTab],['autofocus',originalAuto]])v===null?heading.removeAttribute(k):heading.setAttribute(k,v);}}};
}
