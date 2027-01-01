// Educational isolated intervals and triads, no backing tracks or downloaded audio.
import {transact} from '../storage.js';
export const EAR_KEY='ear:v1';
export const MODES={
 intervals:{label:'Intervals',answers:['Minor 2nd','Major 2nd','Minor 3rd','Major 3rd','Perfect 4th','Tritone','Perfect 5th','Minor 6th','Major 6th','Minor 7th','Major 7th','Octave'],steps:[1,2,3,4,5,6,7,8,9,10,11,12]},
 triads:{label:'Triad quality',answers:['Major','Minor','Diminished','Augmented'],steps:[[0,4,7],[0,3,7],[0,3,6],[0,4,8]]},
 match:{label:'Pitch comparison',answers:['Lower','Same','Higher'],steps:[-2,0,2]}
};
export function question(mode,random=Math.random){
 const m=MODES[mode];if(!m)throw Error('Unknown listening drill.');
 const root=48+Math.floor(random()*13),correct=Math.floor(random()*m.answers.length);
 const step=m.steps[correct],notes=mode==='triads'?step.map(n=>root+n):[root,root+step];
 return {mode,correct,notes,simultaneous:mode==='triads'};
}
export const validEar=v=>!!v&&v.schemaVersion===1&&Array.isArray(v.attempts)&&v.attempts.every(a=>a&&typeof a.id==='string'&&/^[a-f0-9-]{36}$/i.test(a.id)&&Object.hasOwn(MODES,a.mode)&&Number.isInteger(a.correct)&&a.correct>=0&&a.correct<MODES[a.mode].answers.length&&Number.isInteger(a.answer)&&a.answer>=0&&a.answer<MODES[a.mode].answers.length&&Number.isSafeInteger(a.at)&&a.at>=0)&&new Set(v.attempts.map(a=>a.id)).size===v.attempts.length;
export function earStats(v){const a=v.attempts;return {total:a.length,correct:a.filter(x=>x.answer===x.correct).length};}
export function readEar(db){return transact(db,['settings'],'readonly',(tx,done,fail)=>{const r=tx.objectStore('settings').get(EAR_KEY);r.onsuccess=()=>{const v=r.result??{schemaVersion:1,attempts:[]};validEar(v)?done(v):fail(Error('Listening history is unreadable.'));};});}
export function recordEar(db,attempt){return transact(db,['settings'],'readwrite',(tx,done,fail)=>{const s=tx.objectStore('settings'),r=s.get(EAR_KEY);r.onsuccess=()=>{try{const v=r.result??{schemaVersion:1,attempts:[]};if(!validEar(v))throw Error('Listening history is unreadable.');const next={schemaVersion:1,attempts:[...v.attempts,attempt]};if(!validEar(next))throw Error('Invalid listening attempt.');s.put(next,EAR_KEY);done(next);}catch(e){fail(e);}};});}
export const frequency=midi=>440*2**((midi-69)/12);
export function createAudio(){
 let ctx=null,voices=[],generation=0;
 function stop(){generation++;for(const o of voices){try{o.stop();}catch{}}voices=[];}
 async function play(notes,simultaneous=false){
  stop();const epoch=generation,C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('Audio is not available in this browser.');
  try{if(globalThis.navigator?.audioSession)globalThis.navigator.audioSession.type='ambient';}catch{}
  ctx??=new C();await ctx.resume();if(epoch!==generation)return false;if(ctx.state!=='running')throw Error('Tap Play to enable audio.');
  notes.forEach((n,i)=>{const t=ctx.currentTime+.035+(simultaneous?0:i*.65),o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=frequency(n);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.095/(simultaneous?notes.length:1),t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.52);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.55);voices.push(o);o.onended=()=>{o.disconnect();g.disconnect();voices=voices.filter(v=>v!==o);};});return true;
 }
 return {play,stop};
}
export function connectEar(){
 const $=id=>document.getElementById(id),audio=createAudio(),msg=s=>$('ear-status').textContent=s;let db=null,silent=true,q=null,listened=false,busy=false,answered=false,epoch=0,practiceActive=false;
 function reset(){epoch++;audio.stop();q=question($('ear-mode').value);listened=false;answered=false;$('ear-feedback').textContent='';render();}
 function render(){const enabled=!!db&&!silent&&!busy&&!practiceActive;$('ear-play').disabled=!enabled;$('ear-next').disabled=!enabled||!answered;$('ear-mode').disabled=busy;$('ear-answers').replaceChildren(...MODES[q.mode].answers.map((label,i)=>{const b=document.createElement('button');b.type='button';b.className='ms-button';b.textContent=label;b.disabled=!enabled||!listened||answered;b.addEventListener('click',()=>answer(i));return b;}));$('ear-lock').hidden=!silent;$('ear-practice-lock').hidden=!practiceActive;}
 function stats(v){const s=earStats(v);$('ear-stats').textContent=s.total?s.correct+' / '+s.total+' correct · '+Math.round(s.correct/s.total*100)+'% lifetime listening accuracy':'No listening attempts yet';}
 async function refresh(){if(!db)return;try{stats(await readEar(db));}catch(e){msg(e.message);}}
 async function answer(i){if(silent||busy||answered||!listened||practiceActive)return;busy=true;render();try{const current=q,v=await recordEar(db,{id:crypto.randomUUID(),mode:current.mode,correct:current.correct,answer:i,at:Date.now()});answered=true;stats(v);$('ear-feedback').textContent=(i===q.correct?'Correct. ':'Not quite. ')+'Answer: '+MODES[q.mode].answers[q.correct]+'.';msg('Listening attempt saved locally.');}catch(e){msg(e.message);}finally{busy=false;render();}}
 $('ear-mode').addEventListener('change',reset);$('ear-next').addEventListener('click',reset);$('ear-play').addEventListener('click',async()=>{if(silent||practiceActive)return;const stamp=epoch;try{if(await audio.play(q.notes,q.simultaneous)&&stamp===epoch&&!silent){listened=true;render();msg('Listen, then choose your answer.');}}catch(e){msg(e.message);}});$('ear-stop').addEventListener('click',()=>audio.stop());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.stop();else refresh();});window.addEventListener('pagehide',()=>audio.stop());$('ear-studio').addEventListener('toggle',()=>{if(!$('ear-studio').open)audio.stop();});
 reset();return {setDb(v){db=v;render();refresh();},setPracticeActive(v){practiceActive=v;if(v)audio.stop();render();},setSilent(v){silent=v;if(v)audio.stop();render();},route(route){if(route!=='train')audio.stop();else refresh();}};
}
