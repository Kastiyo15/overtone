// Persistent actionable notifications avoid disappearing while a user is trying to undo.
export function createToast(host,{duration=3600}={}){
  const doc=host.ownerDocument;
  const status=doc.createElement('span');status.className='ms-toast-text';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const action=doc.createElement('button');action.type='button';action.className='ms-button';action.hidden=true;
  const dismiss=doc.createElement('button');dismiss.type='button';dismiss.className='ms-button';dismiss.textContent='Dismiss';
  host.replaceChildren(status,action,dismiss);host.hidden=true;
  let timer,callback=null,returnFocus=null;
  function hide(){clearTimeout(timer);timer=null;callback=null;const hadFocus=host.contains(doc.activeElement);host.hidden=true;if(hadFocus&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});}
  function show(message,{actionLabel,onAction,timeout=duration}={}){
    clearTimeout(timer);returnFocus=doc.activeElement;callback=typeof onAction==='function'&&actionLabel?onAction:null;
    host.hidden=false;status.textContent=String(message);action.textContent=String(actionLabel??'');action.hidden=!callback;
    if(!callback&&timeout>0)timer=setTimeout(()=>{if(!host.contains(doc.activeElement))hide();},timeout);
  }
  action.addEventListener('click',()=>{const fn=callback;hide();fn?.();});
  dismiss.addEventListener('click',hide);
  return {show,hide,destroy(){hide();host.replaceChildren();}};
}
