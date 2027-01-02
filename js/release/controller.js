import {capture,parseBundle,summary,fingerprint,restore,recovery,LIMIT} from './backup.js';
export function connectRelease({onRestore,syncing=()=>false}){
 const $=id=>document.getElementById(id),status=text=>$('full-status').textContent=text;
 let db=null,busy=false,preview=null;
 const ids=['full-export','full-import','full-recovery','full-confirm','full-cancel'];
 function paint(){for(const id of ids)$(id).disabled=!db||busy;$('full-preview').hidden=!preview;}
 function clear(){preview=null;paint();}
 async function run(fn,report=status){if(!db||busy)return;busy=true;paint();try{await fn();}catch(e){report(e.message||'Operation failed.');}finally{busy=false;paint();}}
 async function show(b,source,expected){preview={b,source,expected:expected??fingerprint(await capture(db))};$('full-preview-text').textContent='Replace all local learning data and settings with '+source+'? '+summary(b)+'. '+(syncing()?'Sync is on, so it will then be combined with your synced progress. ':'')+'Close any other Overtone tabs before restoring. Current local data will be kept as a recovery copy.';paint();}
 function download(b){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(b)],{type:'application/json'}));a.href=url;a.download='overtone-full-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
 $('full-export').addEventListener('click',()=>run(async()=>{download(await capture(db));status('Full backup exported. Keep this private.');}));
 $('full-import').addEventListener('click',()=>$('full-file').click());
 $('full-file').addEventListener('change',()=>{const f=$('full-file').files[0];$('full-file').value='';clear();if(f)run(async()=>{if(f.size>LIMIT)throw Error('Backup exceeds 20 MB.');await show(parseBundle(await f.text()),'the selected backup');status('Review before restoring.');});});
 $('full-recovery').addEventListener('click',()=>run(async()=>{const b=await recovery(db);if(!b)throw Error('No full recovery copy exists yet.');await show(b,'the previous recovery copy');}));
 $('full-cancel').addEventListener('click',clear);
 $('full-confirm').addEventListener('click',()=>run(async()=>{if(!preview)return;const p=preview;clear();await restore(db,p.b,p.expected);status('Restored. Reloading Overtone…');onRestore(p.b);}));
 return {leave(){if(!busy)clear();},setDb(v){db=v;paint();}};
}
