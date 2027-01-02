// Five-question beginner listening rounds using the existing ear history and
// audio engine. Answers are optional, earned through listening, and never needed
// to complete the Path or the silent daily session.
import {MODES,question,createAudio,recordEar} from './ear.js';
import {earUnlocked} from '../curriculum/availability.js';
import {readCourse} from '../curriculum/store.js';
import {XP} from '../rewards/model.js';
import {sound} from '../sound.js';
import {lockPage,unlockPage} from '../lessons/screen.js';
const MODES_FOR_ROUND={
 match:{label:'Pitch comparison',indices:[0,1,2],teach:'Listen to the second note. Is it lower, the same, or higher? This example goes up.',example:[60,62],simultaneous:false,prompt:'Is the second note lower, the same, or higher?'},
 triads:{label:'Major or minor?',indices:[0,1],teach:'Listen to how the third changes the chord. This is a major chord, followed by a minor chord with the same root.',example:[60,64,67],example2:[60,63,67],simultaneous:true,prompt:'Is this chord major or minor?'},
 intervals:{label:'Intervals',indices:[2,3,6,11],teach:'Listen to the distance between two notes. The choices are minor third (3), major third (4), perfect fifth (7) and octave (12 semitones). This example is an octave.',example:[60,72],simultaneous:false,prompt:'How far apart are the two notes?'}
};
export const ROUND_LENGTH=5;
export const listeningModes=Object.freeze(MODES_FOR_ROUND);
export function listeningQuestion(mode,random=Math.random){
 const m=MODES_FOR_ROUND[mode];if(!m)throw Error('Unknown listening mode.');
 // Reuse legacy exact mode indices, so recorded attempts and backups are compatible.
 let i=0;const q=question(mode,()=>i++===0?random():(m.indices[Math.floor(random()*m.indices.length)]+.5)/MODES[mode].answers.length);
 return {...q,options:m.indices.map(i=>({index:i,label:MODES[mode].answers[i]}))};
}
const $=id=>document.getElementById(id);
export function connectListening({run,onReward=async()=>0,openSilent=()=>{},onCommit=()=>{}}){
 const dialog=$('listen-player'),audio=createAudio();let db=null,mode='match',phase='teach',q=null,count=0,right=0,listened=false,busy=false,ticket=0,opener=null,choice=null,silent=true,exampleSecond=false;
 function render(){
  const m=MODES_FOR_ROUND[mode],teach=phase==='teach',after=phase==='after';
  $('listen-bar').value=count;$('listen-mode').hidden=!teach;$('listen-title').textContent=teach?m.label:m.prompt;
  $('listen-text').textContent=teach?m.teach:after?'':silent?'Sound is off. Turn it on to listen, or use a silent game.':'Listen, then choose your answer.';
  $('listen-play').disabled=silent||busy||after;$('listen-play').hidden=after;$('listen-play').textContent=teach&&m.example2?(exampleSecond?'Play minor example':'Play major example'):teach?'Play example':listened?'Listen again':'Play sound';
  $('listen-next').hidden=!(teach||after);$('listen-next').disabled=busy||(teach&&!listened);$('listen-next').textContent=teach?'Start round':count===ROUND_LENGTH?'Finish':'Next';
  $('listen-silent').hidden=!silent;$('listen-choices').hidden=teach;$('listen-choices').replaceChildren(...(teach?[]:q.options.map(o=>{
   const b=document.createElement('button');b.type='button';b.className='session-choice';b.textContent=o.label;
   b.disabled=busy||!listened||silent||after;if(after)b.dataset.state=o.index===q.correct?'right':o.index===choice?'wrong':'';b.addEventListener('click',()=>answer(o.index));return b;
  })));
 }
 function fresh(){audio.stop();ticket++;phase='question';q=listeningQuestion(mode);listened=false;choice=null;$('listen-result').textContent='';$('listen-foot').dataset.state='';render();$('listen-title').focus({preventScroll:true});}
 async function play(){if(silent||busy||phase==='after')return;const t=++ticket,m=MODES_FOR_ROUND[mode],teach=phase==='teach';
  try{const second=teach&&exampleSecond&&m.example2;const heard=await audio.play(teach?(second?m.example2:m.example):q.notes,teach?m.simultaneous:q.simultaneous);
   if(t!==ticket||silent||!dialog.open||!heard)return;
   if(teach&&m.example2&&!exampleSecond){exampleSecond=true;}else listened=true;
   $('listen-result').textContent=teach&&m.example2&&!listened?'Now listen to minor.':'';render();
  }catch(e){$('listen-result').textContent=e.message;}
 }
 async function answer(i){if(busy||silent||!listened||phase!=='question')return;const t=ticket;busy=true;render();
  try{
   const correct=i===q.correct;await recordEar(db,{id:crypto.randomUUID(),mode,correct:q.correct,answer:i,at:Date.now()});
   if(t!==ticket||!dialog.open)return;audio.stop();choice=i;count++;if(correct){right++;sound.right();run.track(Promise.resolve(onReward({item:'ear:'+mode+':'+q.correct,amount:XP.name})).then(run.scopedGain?.()??run.gain).catch(()=>{}));}else sound.wrong();
   phase='after';$('listen-result').textContent=(correct?'Yes. ':'Not quite. ')+MODES[mode].answers[q.correct]+'.';$('listen-foot').dataset.state=correct?'right':'wrong';onCommit();
  }catch(e){$('listen-result').textContent=e.message;}finally{if(t===ticket){busy=false;render();if(phase==='after')$('listen-next').focus({preventScroll:true});}}
 }
 function teach(){ticket++;audio.stop();phase='teach';listened=false;exampleSecond=false;count=right=0;choice=null;$('listen-result').textContent='';$('listen-foot').dataset.state='';render();}
 $('listen-mode').addEventListener('change',()=>{mode=$('listen-mode').value;teach();});
 $('listen-play').addEventListener('click',play);
 $('listen-next').addEventListener('click',()=>{
  if(busy)return;if(phase==='after'&&count===ROUND_LENGTH){run.track(Promise.resolve(onReward({round:'ear'})).then(run.scopedGain?.()??run.gain).catch(()=>{}));run.finish({title:'Listening round done',rows:[['Correct',right+' of '+ROUND_LENGTH]],note:'Listening history is saved on this device.',prefer:'none',again:{label:'Listen again',run:()=>api.open()}});dialog.close();}
  else if(phase==='after'||phase==='teach'&&listened)fresh();
 });
 $('listen-close').addEventListener('click',()=>dialog.close());
 $('listen-silent').addEventListener('click',()=>{dialog.close();openSilent();});
 dialog.addEventListener('close',()=>{ticket++;audio.stop();busy=false;unlockPage();const back=opener;opener=null;if(back?.isConnected)back.focus({preventScroll:true});});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){audio.stop();if(!busy)ticket++;if(!busy&&phase==='question'){listened=false;if(dialog.open)render();}}});
 const api={setDb(v){db=v;},setSilent(v){silent=!!v;if(silent){audio.stop();if(!busy){ticket++;if(phase==='question')listened=false;}}if(dialog.open)render();},
  async open(){if(!db||dialog.open)return false;try{if(!earUnlocked(await readCourse(db))||dialog.open)return false;}catch{return false;}
   opener=document.activeElement;run.begin();dialog.showModal();lockPage();teach();$('listen-title').focus({preventScroll:true});return true;},
  close(){if(dialog.open)dialog.close();}};
 return api;
}
