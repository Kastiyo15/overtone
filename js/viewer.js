import { checkViewerEvent } from '../vendor/dashboard-core-1.0.0/js/platform/contracts.js';
import { APP } from './config.js';
import {ROUTES} from './router.js';
export function connectViewer({win=window,doc=document,onReady=()=>{}}={}){
  const origin=win.location.origin;
  const secure=win.location.protocol==='https:'||win.location.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(win.location.hostname);
  let session=null;
  function send(type,extra={}){
    if(!session)return false;
    win.parent.postMessage({contractVersion:1,type,appId:APP.id,sessionId:session,...extra},origin);
    return true;
  }
  const handle=e=>{
    if(e.data?.type==='myspace:init'){
      if(!checkViewerEvent(e,{origin,source:win.parent,appId:APP.id,sessionId:e.data.sessionId,receiver:'child'}))return;
      session=e.data.sessionId;doc.documentElement.classList.add('myspace-embedded');send('myspace:ready');onReady();
    }else if(session&&e.data?.type==='myspace:navigate'&&checkViewerEvent(e,{origin,source:win.parent,appId:APP.id,sessionId:session,receiver:'child',routes:ROUTES})){
      win.location.hash='#'+e.data.routeId;
    }
  };
  if(secure&&win.parent!==win)win.addEventListener('message',handle);
  return {widgetChanged:id=>APP.widgets.includes(id)&&send('myspace:widget-changed',{widgetId:id}),destroy(){win.removeEventListener('message',handle);session=null;doc.documentElement.classList.remove?.('myspace-embedded');}};
}
