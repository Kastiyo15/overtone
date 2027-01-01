// Keep the old complete shell until all open tabs close; never reload mid-lesson.
export async function watchOffline(serviceWorker,report){
 if(!serviceWorker){report('Offline installation unavailable. Use HTTPS or localhost.');return false;}
 const ready='Offline shell ready · Data stays on this device',update='Update ready. Close all Overtone tabs, then reopen.';
 try{
  const registration=await serviceWorker.register('./sw.js',{scope:'./'});
  let installedUpdate=false;
  const paint=()=>{if(serviceWorker.controller&&(registration.waiting||installedUpdate))report(update);};
  const watch=()=>{const worker=registration.installing;if(!worker)return;const state=()=>{if(worker.state==='installed'&&serviceWorker.controller){installedUpdate=true;paint();}};worker.addEventListener('statechange',state);state();};
  registration.addEventListener('updatefound',watch);watch();
  await serviceWorker.ready;report(ready);paint();return true;
 }catch{report('Offline installation unavailable. Use HTTPS or localhost.');return false;}
}
