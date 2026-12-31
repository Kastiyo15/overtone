// Adapted from Stubs' origin geometry; no globals or storage writes on import.
export function originPoint(surface,trigger) {
  const x=trigger?trigger.left+trigger.width/2:surface.left+surface.width/2;
  const y=trigger?trigger.top+trigger.height/2:surface.top+surface.height/2;
  return {x:Math.max(0,Math.min(x-surface.left,surface.width)),y:Math.max(0,Math.min(y-surface.top,surface.height))};
}
export function motionAllowed(node) {
  const preference=node.closest?.('[data-ms-motion]')?.dataset.msMotion;
  return !['off','reduced'].includes(preference)&&!node.ownerDocument?.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}
export function enter(node,trigger,{duration=160}={}) {
  if(!motionAllowed(node)||!node.animate)return null;
  const p=originPoint(node.getBoundingClientRect(),trigger?.getBoundingClientRect?.()??trigger);
  const before=node.style.transformOrigin;
  node.style.transformOrigin=`${p.x}px ${p.y}px`;
  const animation=node.animate([{opacity:0,scale:0.97},{opacity:1,scale:1}],{duration,easing:'cubic-bezier(.16,1,.3,1)'});
  const media=node.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const stop=()=>{if(media.matches)animation.cancel();};
  media?.addEventListener?.('change',stop);
  const finish=()=>{node.style.transformOrigin=before;media?.removeEventListener?.('change',stop);};
  animation.finished.then(finish,finish);
  return animation;
}
// A bounded resistance curve for app-authored drags; does not attach pointer listeners.
export function rubberBand(distance,limit=48) {
  if(!Number.isFinite(distance)||!Number.isFinite(limit)||limit<=0)return 0;
  return Math.sign(distance)*limit*(1-1/(1+Math.abs(distance)/limit));
}
