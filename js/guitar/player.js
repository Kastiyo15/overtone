// Guitar time: a short run with the guitar in hand. The app can't hear you, so you judge and count yourself.
import {OPEN_CHORDS,MORE_CHORDS,sounding} from './chords.js';
import {drawChordBox} from './chord-box.js';
import {createNeck} from '../lessons/neck.js';
import * as S from './session.js';
import {bestFor,record,allBests} from '../games/best.js';
import {XP} from '../rewards/model.js';
import {lockPage,unlockPage} from '../lessons/screen.js';
import {sound,midiAt} from '../sound.js';
import {createWakeGuard} from './wake.js';
const CHORDS={...OPEN_CHORDS,...MORE_CHORDS};
const $=id=>document.getElementById(id);
const button=(text,cls='session-choice')=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;return b;};
const BUZZ='Move each finger right up to the fret and press with the tip. Then pluck one string at a time.';
const BARRE_BUZZ='Keep your index finger close to the fret, thumb behind the neck, and roll it slightly onto its side.';
export function connectGuitar({run,skills=()=>({chords:[]}),onReward=async()=>0,onBests=()=>{},openGame=()=>{}}={}){
 const dialog=$('guitar-player'),neck=createNeck($('guitar-neck'));
 // phase: 'ask' (got your guitar?), 'ready', 'going', or 'after' a timed step.
 let steps=[],index=0,phase='ready',left=false,bpm=60,tip='',done=[],count=10,rows=[],began=0,ticked=0,ticker=null,opener=null,drawn='',drawnNeck='',currentSkills={chords:[]},focusId='open',fromToday=false;
 const step=()=>steps[index];
 const wake=createWakeGuard();
 function stop(){clearInterval(ticker);ticker=null;sound.stopBacking();sound.stopPreview();wake.stop();}
 const show=(id,on)=>{$(id).hidden=!on;};
 // One chord, or the two you are changing between.
 function box(...chords){
  const key=chords.join()+':'+left;if(drawn===key)return;drawn=key;const host=$('guitar-box');host.dataset.pair=String(chords.length>1);
  host.replaceChildren(...chords.map(c=>{const d=document.createElement('div');drawChordBox(d,CHORDS[c],{left});if(chords.length>1)d.prepend(Object.assign(document.createElement('strong'),{textContent:c}));return d;}));
 }
 const barName=bar=>bar.chord||S.OPEN_STRINGS.find(([s])=>s===bar.string)[1];
 // Draws the moving part of a timed step.
 function paint(){
  const s=step(),ms=performance.now()-began;
  if(s.kind==='changes'){$('guitar-now').textContent=Math.max(0,Math.ceil(S.CHANGE_SECONDS-ms/1000))+' s';return;}
  const going=phase==='going',subdivisions=s.subdivisions||1,at=going?S.strokeAt(ms,bpm,s.bars.length,subdivisions):{bar:0,beat:-1,slot:-1},bar=s.bars[Math.max(0,Math.min(at.bar,s.bars.length-1))],next=s.bars[at.bar+1];
  let label;
  if(s.board){
   const frame=S.guitarBoardAt(s,at),key=s.id+':'+left+':'+(frame.current.caption||'')+':'+frame.current.marks.map(m=>m.string+'/'+m.fret).join(',');
   if(key!==drawnNeck){
    drawnNeck=key;neck.render({frets:s.board.frets,marks:frame.marks,left,label:'Practice fretboard, '+frame.current.label});
   }
   // A run through two modes says which one you are in.
   const caption=going&&s.bars[Math.max(0,at.bar)]?.caption;if(caption&&$('guitar-text').textContent!==caption)$('guitar-text').textContent=caption;
   label=at.bar<0?'Ready: '+(at.beat+1):frame.current.label+(going&&frame.next&&frame.next.label!==frame.current.label?' → '+frame.next.label:'');
  }else{
   label=at.bar<0?'Ready: '+(at.beat+1):barName(bar)+(subdivisions===2&&going?' · '+S.strokeCues(2,s.pattern)[at.slot]:'')+(next&&at.beat>1&&barName(next)!==barName(bar)?' → '+barName(next):'');
   if(bar.chord)box(bar.chord);
  }
  if($('guitar-now').textContent!==label)$('guitar-now').textContent=label;
  [...$('guitar-beats').children].forEach((dot,i)=>{dot.dataset.on=String(i===at.slot);});
 }
 function frame(){
  const s=step(),ms=performance.now()-began;
  if(s.kind==='changes'){if(ms>=S.CHANGE_SECONDS*1000){stop();phase='after';sound.done();render(true);return;}paint();return;}
  const subdivisions=s.subdivisions||1,total=S.COUNT_IN+s.bars.length*S.BEATS*subdivisions,gap=S.beatLength(bpm);
  // Clicks are booked slightly ahead on the audio clock, so a busy phone doesn't make them wobble.
  while(ticked<total){
   const countIn=ticked<S.COUNT_IN,slot=ticked-S.COUNT_IN,when=countIn?ticked*gap:(S.COUNT_IN+slot/subdivisions)*gap;
   if(when-ms>=120)break;
   // Skip stale clicks after a delayed frame rather than firing them all together.
   if(when-ms>-gap/2){
    const delay=Math.max(0,when-ms)/1000;
    if(!countIn&&s.backing)sound.backingBeat(slot%S.BEATS,delay,s.bars[Math.floor(slot/S.BEATS)]?.drone);else sound.tick(countIn?ticked===0:slot%(S.BEATS*subdivisions)===0,delay);
   }
   ticked++;
  }
  if(S.beatAt(ms,bpm,s.bars.length).over){stop();complete();phase='after';render(true);return;}
  paint();
 }
 function begin(){phase='going';began=performance.now()+80;ticked=0;wake.start();render();ticker=setInterval(frame,25);}
 const TITLES={tune:'Tune up',changes:'One-minute changes',open:'Pick on the beat','up-strums':'Down-up strumming','common-strum':'Your six-strum pattern','progression-a':'Your progression in A','progression-g':'Four chords without stopping',strum:'Strum on the beat'};
 function render(focus=false){
  const ask=phase==='ask',s=ask?null:step(),going=phase==='going',after=phase==='after';
  $('guitar-bar').max=Math.max(1,steps.length);$('guitar-bar').value=ask?0:index+(after?1:0);
  let title='Got your guitar?',text='Either one counts for today.',result='',detail='',go='Yes, Guitar time',other='No, silent game';
  if(s){
   title=s.kind==='chord'?'Play '+CHORDS[s.chord].name:s.kind==='beat'?(s.title||TITLES[s.id]):TITLES[s.kind];
   if(s.kind==='tune'){text='Tap a string, play the same one, and turn its peg until they match.';detail=sound.isOn()?'No sound? Check your phone’s mute switch.':'Sound is off. Tap the speaker at the top to hear the notes.';go='In tune';other='Skip';}
   if(s.kind==='chord'){text='Pluck the strings one at a time and listen to each.';result=tip;detail=tip?(s.barre?BARRE_BUZZ:BUZZ):s.barre?'Barres take weeks to ring cleanly. Rest if your hand hurts.':'Sore fingertips are normal at first. Rest if it really hurts.';go=tip?'Carry on':'It rings clearly';other=tip?'Skip':'Some strings buzz';}
   if(s.kind==='beat'){text=after?'':s.text?s.text:s.id==='open'?'Four gentle picks on each string, thickest first.':s.id==='up-strums'?'Down on the numbers, up on each &. Keep one chord and move your hand evenly.':s.id==='common-strum'?'Follow the arrows. A dash means an air stroke: keep moving but miss the strings.':s.id==='progression-a'?'A → D → E → A, twice. Play four downstrums per chord. Change on beat 1 and keep going.':s.id==='progression-g'?'G → D → Em → C, twice. Change on beat 1 and keep going. '+(s.pattern==='common'?'Keep moving through the dashed air strokes.':'One downstrum per beat.'):'One strum down on every beat. Keep your hand moving, even if a chord is late.';result=after?'That’s the whole round':'';detail=after?'Go again a little faster, or carry on.':going?'':'You get four beats to get ready.';go=after?'Next':'Start';other=after?'Again':going?'Stop':'Skip';}
   if(s.kind==='changes'){const best=bestFor(S.changesId(s.pair));text=after?'How many changes did you make?':s.pair.join(' to ')+', strum once, then back. Each switch counts as one.';detail=after?'Aim for '+S.CHANGE_TARGET+' before adding more chords.':going?'Count in your head.':best===null?'Clean and slow beats fast and messy.':'Your best is '+best+'.';go=after?'Save':'Start';other=going?'Stop':'Skip';}
  }
  $('guitar-title').textContent=title;$('guitar-text').textContent=text;$('guitar-result').textContent=result;$('guitar-detail').textContent=detail;
  $('guitar-go').textContent=go==='Next'&&index===steps.length-1?'Finish':go;$('guitar-go').hidden=going;$('guitar-other').textContent=other;
  $('guitar-foot').dataset.state=s?.kind==='beat'&&after?'right':'';
  const focuses=S.guitarFocuses(currentSkills),canChoose=s?.kind==='tune'&&focuses.length>1;
  show('guitar-focus',canChoose);
  if(canChoose){
   const group=$('guitar-focus-options');group.style.setProperty('--n',focuses.length>4?'1':'2');
   const choose=id=>{if(focusId===id)return;focusId=id;steps=S.guitarSteps(currentSkills.chords,{...currentSkills,focus:id});render();group.querySelector('select,[aria-pressed=true]')?.focus({preventScroll:true});};
   // A long list becomes one picker, so tuning stays in view on a small phone.
   if(focuses.length>4){
    const pick=document.createElement('select');pick.setAttribute('aria-labelledby','guitar-focus-label');
    pick.append(...focuses.map(([id,name])=>Object.assign(document.createElement('option'),{value:id,textContent:name})));
    pick.value=focusId;pick.addEventListener('change',()=>choose(pick.value));group.replaceChildren(pick);
   }else group.replaceChildren(...focuses.map(([id,name])=>{const b=button(name);b.setAttribute('aria-pressed',String(id===focusId));b.addEventListener('click',()=>choose(id));return b;}));
  }
  show('guitar-neck',s?.kind==='beat'&&!!s.board&&!after);
  show('guitar-strings',s?.kind==='tune');show('guitar-beats',going&&s.kind==='beat');show('guitar-speed',s?.kind==='beat'&&phase==='ready');
  show('guitar-now',!!s&&(s.kind==='beat'&&!after||s.kind==='changes'&&going));show('guitar-count',s?.kind==='changes'&&after);
  show('guitar-box',s?.kind==='chord'||s?.kind==='beat'&&!!s.bars[0].chord&&!after||s?.kind==='changes'&&!after);
  if(s?.kind==='beat'){
   const subdivisions=s.subdivisions||1,beats=$('guitar-beats');
   $('guitar-now').dataset.subdivisions=String(subdivisions);
   if(beats.dataset.subdivisions!==String(subdivisions)||beats.dataset.pattern!==(s.pattern||'')){
    beats.dataset.subdivisions=String(subdivisions);beats.dataset.pattern=s.pattern||'';
    beats.replaceChildren(...S.strokeCues(subdivisions,s.pattern).map(cue=>{
     const dot=Object.assign(document.createElement('i'),{textContent:subdivisions===2?cue:''});dot.dataset.air=String(cue.endsWith('–'));return dot;
    }));
   }
  }
  if(s?.kind!=='beat')$('guitar-now').dataset.subdivisions='1';
  if(s?.kind==='chord'){box(s.chord);$('guitar-now').hidden=false;$('guitar-now').replaceChildren(hear);}
  else if(s&&(s.kind==='beat'||going))paint();
  if(s?.kind==='changes'&&!after)box(...s.pair);
  if(s?.kind==='beat'&&phase==='ready'){
   const options=(name,values,current,change)=>{
    const group=document.createElement('div');group.className='game-options';group.setAttribute('role','group');group.setAttribute('aria-label',name);group.style.setProperty('--n',String(values.length));
    group.append(...values.map(([v,label])=>{const b=button(label);b.setAttribute('aria-pressed',String(v===current));b.addEventListener('click',()=>{change(v);render();$('guitar-speed').querySelector('[aria-label="'+name+'"] [aria-pressed=true]')?.focus({preventScroll:true});});return b;}));
    return group;
   };
   const groups=[options('Speed',S.SPEEDS,bpm,v=>{bpm=v;})];
   if(s.patternChoice)groups.push(options('Strum pattern',[['','Downstrums'],['common','Six strums']],s.pattern||'',v=>{s.pattern=v;s.subdivisions=v==='common'?2:1;}));
   $('guitar-speed').replaceChildren(...groups);
  }
  if(s?.kind==='changes'&&after)$('guitar-total').textContent=String(count);
  if(focus){$('guitar-work').scrollTop=0;$('guitar-title').focus({preventScroll:true});}
 }
 // XP once a day for each part, and only for parts that were played.
 function complete(){const id=step().id;if(done.includes(id))return;done.push(id);run.track(Promise.resolve(onReward({item:'guitar:'+id,amount:XP.guitar})).then(run.scopedGain?.()??run.gain).catch(()=>{}));}
 function forward(){sound.stopPreview();tip='';phase='ready';index++;if(index<steps.length){if(step().kind==='changes')count=bestFor(S.changesId(step().pair))??10;render(true);return;}finish();}
 function finish(){
  const today=fromToday;
  const chords=steps.filter(s=>s.kind==='chord'&&done.includes(s.id)).map(s=>s.chord);
  if(done.includes('progression-g'))rows.unshift(['Progression','G · D · Em · C']);if(done.includes('progression-a'))rows.unshift(['Progression','A · D · E · A']);if(done.includes('common-strum'))rows.unshift(['Rhythm','Six-strum pattern']);if(done.includes('up-strums'))rows.unshift(['Rhythm','Down-up strumming']);
  for(const s of steps.filter(s=>s.summary&&done.includes(s.id)))rows.unshift(['Played',s.summary]);
  if(chords.length)rows.unshift(['Chords played',chords.join(', ')]);if(done.includes('tune'))rows.unshift(['Guitar','Tuned']);
  if(done.length)run.track(Promise.resolve(onReward({round:'guitar'})).then(run.scopedGain?.()??run.gain).catch(()=>{}));
  run.finish({title:done.length?'Guitar time done':'Skipped for now',step:done.length?'game':undefined,rows,note:focusId!=='open'||currentSkills.chords.length?'':'Learn E minor on the Path and it will be waiting here next time.',prefer:fromToday?'today':'none',again:{label:'Play again',run:()=>api.open({daily:today})}});
  dialog.close();
 }
 function start(focus){currentSkills=skills();focusId=S.preferredGuitarFocus(currentSkills,focus);steps=S.guitarSteps(currentSkills.chords,{...currentSkills,focus:focusId});index=0;done=[];rows=[];tip='';phase='ready';run.begin();render(true);}
 $('guitar-go').addEventListener('click',()=>{
  if(phase==='ask'){start();return;}
  const s=step();
  if(s.kind==='tune'||s.kind==='chord'){complete();forward();}
  else if(phase==='ready')begin();
  else if(s.kind==='beat')forward();
  else{const r=record(S.changesId(s.pair),count,{higher:true});onBests(allBests());complete();rows.push(['Changes in a minute',count+(r.improved&&r.previous!==null?', new best':'')]);forward();}
 });
 $('guitar-other').addEventListener('click',()=>{
  if(phase==='ask'){dialog.close();openGame(fromToday);return;}
  const s=step();
  if(phase==='going'){stop();phase='ready';render(true);}
  else if(phase==='after'&&s.kind==='beat'){begin();}
  else if(s.kind==='chord'&&!tip){tip='Try this';render();}
  else forward();
 });
 const hear=button('Hear it');hear.addEventListener('click',()=>sound.preview(sounding(CHORDS[step().chord]).map(([s,f])=>midiAt(s,f)),false));
 $('guitar-strings').append(...S.OPEN_STRINGS.map(([string,name])=>{const b=button(name);b.addEventListener('click',()=>sound.tone(midiAt(string,0)));return b;}));
 const total=document.createElement('strong');total.id='guitar-total';total.setAttribute('role','status');
 const nudge=(text,by)=>{const b=button(text);b.setAttribute('aria-label',(by>0?'Add ':'Take away ')+Math.abs(by));b.addEventListener('click',()=>{count=S.clampChanges(count+by);total.textContent=String(count);});return b;};
 $('guitar-count').append(nudge('−5',-5),nudge('−1',-1),total,nudge('+1',1),nudge('+5',5));
 $('guitar-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{stop();phase='ready';unlockPage();const back=opener;opener=null;if(back?.isConnected)back.focus({preventScroll:true});});
 // Leaving the app stops the beat; a half-heard minute would not be a fair count.
 const pause=()=>{if(!dialog.open)return;stop();if(phase==='going'){phase='ready';render();}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 globalThis.addEventListener?.('pagehide',pause);
 const api={
  setGuitar(s){left=s.orientation==='left';if(dialog.open)render();},
  open({ask=false,focus,daily=false}={}){
   fromToday=daily;
   if(dialog.open)return false;opener=document.activeElement;drawn=drawnNeck='';dialog.showModal();lockPage();
   if(ask){phase='ask';steps=[];render(true);}else start(focus);return true;
  },
  close(){if(dialog.open)dialog.close();}
 };
 return api;
}
