// Full-screen games. Rules live in engine.js; this file only draws and listens.
import * as G from './engine.js';
import {bestFor,record,allBests} from './best.js';
import {XP,huntReward} from '../rewards/model.js';
import {createNeck,legend} from '../lessons/neck.js';
import {lockPage,unlockPage} from '../lessons/screen.js';
import {showNote} from '../curriculum/catalog.js';
import {reason} from '../session/card.js';
import {sound,midiAt} from '../sound.js';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
export const GAMES=Object.freeze({
 name:{name:'Name That Note',short:'A dot lights up. Which note is it?',intro:'A dot lights up on the neck. Tap its name.'},
 hunt:{name:'Fret Hunt',short:'Find every place one note lives',intro:'Find every place one note lives, from the open strings to fret 12. Each miss is counted.'},
 build:{name:'Shape Builder',short:'Tap out a chord from memory',intro:'Tap three notes to build the named chord as a shape you can hold: strings next to each other, within four frets.'},
 closest:{name:'Closest Chord',short:'Change chord, barely moving',intro:'Change to the next chord on the top three strings, moving your fingers as little as you can.'}
});
const MISS_SECONDS=3;
const seconds=ms=>(ms/1000).toFixed(1)+' s';
const misses=n=>n===0?'no misses':n===1?'1 miss':n+' misses';
export function connectGames({random=Math.random,run,learned=()=>[],onReward=async()=>0,onBests=()=>{}}={}){
 const dialog=$('game-player'),necks=[createNeck($('game-neck'),{onTap:press}),createNeck($('game-neck-2'),{onTap:press})];
 let daily=false,game='hunt',phase='setup',state=null,left=false,message='',opener=null;
 let note='C',timed=false,set='known',elapsed=0,since=null,ticker=null,queue=[],round=0,clean=0,routeAt=0,summary=null,area='',sharps=false,sprint=false,auto=null;
 const time=()=>elapsed+(since===null?0:performance.now()-since);
 // XP arrives after the save; the counter at the top shows it.
 const award=reward=>{if(reward)run.track(Promise.resolve(onReward(reward)).then(run.scopedGain?.()??run.gain).catch(()=>{}));};
 const secondsLeft=()=>Math.max(0,Math.ceil(G.NAME_SECONDS-time()/1000));
 function bestReward(r){onBests(allBests());if(r.saved&&r.improved&&r.previous!==null)award({item:'best:'+game,amount:XP.best});}
 function clock(running){
  if(since!==null){elapsed+=performance.now()-since;since=null;}
  clearInterval(ticker);ticker=null;
  if(running&&!document.hidden){since=performance.now();ticker=setInterval(()=>{paintStatus();if(game==='name'&&!secondsLeft())finishName();},200);}
 }
 function paintStatus(){
  const out=$('game-status');
  if(phase!=='play')out.textContent='';
  else if(game==='name')out.textContent=(sprint?secondsLeft()+' s · '+state.right+' right':Math.min(state.asked+(state.answer?0:1),G.NAME_ROUNDS)+' of '+G.NAME_ROUNDS)+(state.combo>1?' · '+state.combo+' in a row':'');
  else if(game==='hunt')out.textContent=state.found.length+' of '+state.targets.length+' · '+misses(state.misses)+(timed?' · '+seconds(time()):'');
  else if(game==='build')out.textContent='Chord '+(round+1)+' of '+queue.length;
  else out.textContent='Change '+(state.step+1)+' of '+(state.route.length-1);
 }
 const nameId=()=>'name:'+area+(sharps&&area!=='learned'?':sharps':'')+(sprint?':sprint':'');
 const bestText=()=>{
  if(game==='name'){const b=bestFor(nameId());return b===null?'No best yet.':'Your best: '+b+(sprint?' in '+G.NAME_SECONDS+' seconds.':' of '+G.NAME_ROUNDS+'.');}
  if(game==='hunt'){const b=bestFor(huntId());return b===null?'No best yet for '+note+'.':'Your best for '+note+': '+(timed?seconds(b):misses(b))+'.';}
  const route=G.ROUTES[routeAt%G.ROUTES.length],b=bestFor(game==='build'?'build:'+set:closestId(route));return b===null?'No best yet.':'Your best: '+b+' of '+(game==='build'?G.BUILD_ROUNDS+' chords':route.length-1+' changes')+' first try.';
 };
 const closestId=route=>'closest:'+route.join('-');
 const huntId=()=>'hunt:'+(timed?'timed:':'calm:')+note;
 function options(label,values,current,pick){
  const group=el('div','game-options');group.setAttribute('role','group');group.setAttribute('aria-label',label);group.style.setProperty('--n',values.length>4?4:values.length);
  group.append(...values.map(([value,text])=>{const b=el('button','session-choice',text);b.type='button';b.setAttribute('aria-pressed',String(value===current));b.addEventListener('click',()=>{pick(value);render();group.isConnected||$('game-setup').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});});return b;}));
  return group;
 }
 function renderSetup(){
  $('game-title').textContent=GAMES[game].name;$('game-text').textContent=GAMES[game].intro;
  const host=$('game-setup');
  if(game==='name'){
   const known=G.namePool('learned',false,learned()).length,areas=Object.entries(G.NAME_AREAS).filter(([id])=>id!=='learned'||known>=G.NAME_MIN);
   if(!areas.some(([id])=>id===area))area=areas[0][0];
   host.replaceChildren(el('h3','','Where'),options('Where',areas,area,v=>area=v),...(area==='learned'?[]:[el('h3','','Notes'),options('Notes',[[false,'Natural notes'],[true,'With sharps']],sharps,v=>sharps=v)]),el('h3','','Round'),options('Round',[[false,G.NAME_ROUNDS+' notes'],[true,G.NAME_SECONDS+' seconds']],sprint,v=>sprint=v),el('p','game-best',bestText()));
  }
  else if(game==='hunt')host.replaceChildren(el('h3','','Note'),options('Note',G.HUNT_NOTES.map(n=>[n,n]),note,v=>note=v),el('h3','','Timer'),options('Timer',[[false,'No timer'],[true,'Time me']],timed,v=>timed=v),el('p','muted',timed?'A miss adds '+MISS_SECONDS+' seconds.':'Your best is the run with the fewest misses.'),el('p','game-best',bestText()));
  else if(game==='build')host.replaceChildren(el('h3','','Chords'),options('Chords',[['known','C G F Am Dm'],['all','All major and minor']],set,v=>set=v),el('p','game-best',bestText()));
  else host.replaceChildren(el('p','muted','The dashed notes show where your fingers are now. Your answer becomes the start of the next change.'),el('h3','','Next up'),el('p','',G.ROUTES[routeAt%G.ROUTES.length].map(s=>G.chordOf(s).name).join(', ')),el('p','game-best',bestText()));
 }
 function renderBoard(){
  const solved=isSolved();
  if(game==='name'){
   const {string,fret}=state.spot,a=state.answer;
   necks[0].render({frets:Array.from({length:7},(_,i)=>i+(fret>6?6:0)),marks:[{string,fret,role:a?'note':'ask',label:a?showNote(G.nameOf(state)):'?'}],left,label:'Guitar neck, one position marked'});
   $('game-title').textContent='Which note is this?';$('game-text').textContent='';
   $('game-choices').replaceChildren(...state.options.map(v=>{const b=el('button','session-choice',showNote(v));b.type='button';b.setAttribute('aria-disabled',String(!!a));if(a)b.dataset.state=v===G.nameOf(state)?'right':v===a.value?'wrong':'';b.addEventListener('click',()=>nameIt(v));return b;}));
  }else if(game==='hunt'){
   const marks=state.found.map(k=>{const [string,fret]=k.split(':').map(Number);return {string,fret,label:note,role:'note'};});
   G.HUNT_HALVES.forEach((frets,i)=>necks[i].render({frets:[...frets],marks,interactive:!solved,left,label:'Guitar neck, frets '+frets[0]+' to '+frets.at(-1)}));
   $('game-title').textContent=solved?(state.helped?'Here are all the '+note+'s':'Every '+note+' found'):'Find every '+note;
   $('game-text').textContent='';
  }else if(game==='build'){
   necks[0].render({frets:[...G.BUILD_FRETS],marks:state.placed,interactive:!solved,left,label:'Guitar neck, open to fret 7'});
   $('game-title').textContent='Build '+state.chord.name;
   $('game-text').textContent=solved?'':'Tap a note again to lift it.';
  }else{
   // Start notes stay dashed until your note replaces them on that string.
   const taken=new Set(state.placed.map(p=>p.string)),marks=[...state.placed,...state.from.filter(p=>!taken.has(p.string)).map(p=>({...p,role:'ghost'}))];
   necks[0].render({frets:state.frets,marks,interactive:!solved,left,label:'Guitar neck, frets '+state.frets[0]+' to '+state.frets.at(-1)});
   $('game-title').textContent=G.chordOf(state.route[state.step]).name+' to '+state.chord.name;
   $('game-text').textContent='You are on '+state.from.slice().sort((a,b)=>b.string-a.string).map(n=>n.label).join(', ')+'. Tap the three notes of '+state.chord.name+'.';
  }
 }
 function isSolved(){return game==='name'?!!state.answer:game==='hunt'?G.huntDone(state):game==='build'?G.buildDone(state):G.closestSolved(state);}
 function footer(){
  const say=$('game-result'),detail=$('game-detail'),next=$('game-next'),help=$('game-help');
  const solved=phase==='play'&&isSolved();let good=solved&&!state.helped;
  say.textContent='';detail.textContent='';next.hidden=false;help.hidden=true;
  if(phase==='setup'){next.textContent='Start';}
  else if(game==='name'){const a=state.answer;next.hidden=!a||a.right||sprint;next.textContent=state.asked>=G.NAME_ROUNDS?'Finish':'Next';
   if(a){good=a.right;const note=showNote(G.nameOf(state));say.textContent=a.right?(state.combo>2?state.combo+' in a row':'Yes, '+note):'It’s '+note;detail.textContent=a.right?'':reason({kind:'fret',string:state.spot.string,fret:state.spot.fret,answer:G.nameOf(state),openOnly:state.spot.fret===0});}
  }
  else if(!solved){next.hidden=true;help.hidden=false;say.textContent=message;}
  else if(game==='hunt'){say.textContent=summary.title;detail.textContent=summary.text;next.textContent='Finish';}
  else if(game==='build'){say.textContent=state.helped?'One way to play it':G.inversionName(state.placed);detail.textContent=state.chord.name+' = '+state.chord.tones.map(t=>t.note).join(', ')+'.';next.textContent=round+1<queue.length?'Next chord':'See score';}
  else{say.textContent=state.helped?'The closest shape':'Closest possible';const moved=G.movement(state.from,state.placed);detail.textContent=moved?'Your fingers moved '+G.frets(moved)+' in total.':'Nothing had to move.';next.textContent=G.closestLast(state)?'See score':'Next chord';}
  $('game-foot').dataset.state=good?'right':message&&!solved||game==='name'&&phase==='play'&&state.answer?'wrong':'';
 }
 function render(){
  const play=phase==='play';$('game-board').dataset.halves=String(game==='hunt');
  $('game-setup').hidden=phase!=='setup';$('game-board').hidden=!play;$('game-neck-2').hidden=!(play&&game==='hunt');
  $('game-legend').hidden=!(play&&['build','closest'].includes(game));$('game-choices').hidden=!(play&&game==='name');
  if(phase==='setup')renderSetup();
  else if(play){renderBoard();if(['build','closest'].includes(game))legend($('game-legend'),state.placed.map(p=>p.role));}
  paintStatus();footer();
 }
 const focusTitle=()=>$('game-title').focus({preventScroll:true});
 function finishHunt(){
  clock(false);
  if(state.helped){summary={title:'Take a good look',text:'A shown run doesn’t count towards your best.'};return;}
  const score=timed?Math.round(elapsed+state.misses*MISS_SECONDS*1000):state.misses,r=record(huntId(),score),fmt=v=>timed?seconds(v):misses(v);
  award(huntReward(note,state.misses));bestReward(r);
  summary={title:(r.improved&&r.previous!==null?'New best: ':'')+(timed?seconds(score):state.misses?misses(score):'Clean run'),
   text:!r.saved?'This best could not be saved on this device.':r.previous===null?'That’s your first score for '+note+'.':r.improved?'You beat '+fmt(r.previous)+'.':'Your best is '+fmt(r.best)+'.'};
 }
 function finishScore(id,score,of,unit){
  const r=record(id,score,{higher:true});bestReward(r);
  leave([[unit==='chords'?'Chords first try':'Changes first try',score+' of '+of]],bestNote(r));
 }
 const bestNote=r=>!r.saved?'This best could not be saved on this device.':r.previous===null?'':r.improved?'That’s a new best.':'Your best is '+r.best+'.';
 // Every game ends on the same finish screen as lessons and flashcards.
 function leave(rows,note){const id=game;const today=daily,played=id==='name'?state.right>0||state.missed.length>0:id!=='hunt'||!state.helped;if(played)award({round:id});run.finish({title:GAMES[id].name+' done',step:'game',rows,note,prefer:today?'today':'none',again:{label:'Play again',run:()=>api.open(id,true,today)}});dialog.close();}
 function nameIt(value){
  if(phase!=='play'||game!=='name')return;const r=G.nameAnswer(state,value);if(r.result==='ignored')return;state=r.state;const right=r.result==='right',{string,fret}=state.spot;
  if(right){sound.right({midi:midiAt(string,fret)});if(!state.missed.includes(state.spot))award({item:'name:'+string+':'+fret,amount:XP.name});}else sound.wrong();
  render();
  // Right answers move on by themselves, so a good run has a rhythm.
  if(right||sprint)auto=setTimeout(nameOn,right?(sprint?380:650):1100);else $('game-next').focus({preventScroll:true});
 }
 function nameOn(){clearTimeout(auto);auto=null;if(phase!=='play'||game!=='name')return;state=G.nameNext(state,random);if(state.over)finishName();else render();}
 function finishName(){
  clearTimeout(auto);clock(false);phase='done';const r=record(nameId(),state.right,{higher:true});bestReward(r);
  const tricky=[...new Set(state.missed.map(p=>showNote(G.nameOf({spot:p}))))];
  leave([[sprint?'Named in '+G.NAME_SECONDS+' seconds':'Right answers',state.right+(sprint?'':' of '+G.NAME_ROUNDS)],...(state.bestCombo>1?[['Best run',state.bestCombo+' in a row']]:[]),...(tricky.length?[['Look again at',tricky.join(', ')]]:[])],bestNote(r));
 }
 function apply(r){
  if(r.result==='ignored')return false;
  state=r.state;message=r.message;
  if(r.result==='right'){const fresh=game==='hunt'?state.found.at(-1).split(':').map(Number):(p=>[p.string,p.fret])(state.placed.at(-1));if(isSolved()&&game!=='hunt')sound.chord(state.placed.map(p=>midiAt(p.string,p.fret)));else if(isSolved())sound.right({midi:midiAt(...fresh)});else sound.note(midiAt(...fresh));}
  else if(['wrong','longer','far'].includes(r.result))sound.wrong();
  if(game==='hunt'&&G.huntDone(state))finishHunt();
  else if(game!=='hunt'&&isSolved()&&!state.helped&&!state.misses)award({item:game==='build'?'build:'+state.chord.symbol:'closest:'+state.route[state.step]+'-'+state.chord.symbol,amount:XP.shape});
  render();if(isSolved())$('game-next').focus({preventScroll:true});return true;
 }
 function press(string,fret){
  if(phase!=='play'||game==='name')return;
  const tap={hunt:G.huntTap,build:G.buildTap,closest:G.closestTap}[game];
  const r=tap(state,string,fret);
  if(apply(r)&&['wrong','far'].includes(r.result))necks[game==='hunt'&&fret>5?1:0].flash(string,fret);
 }
 function start(){
  message='';summary=null;phase='play';run.begin();
  if(game==='name'){if(!area)area=G.namePool('learned',false,learned()).length>=G.NAME_MIN?'learned':'low';state=G.startName(G.namePool(area,sharps,learned()),{timed:sprint,random});elapsed=0;since=null;clock(sprint);}
  else if(game==='hunt'){state=G.startHunt(note);elapsed=0;since=null;clock(timed);}
  else if(game==='build'){queue=G.pickChords(set,random);round=0;clean=0;state=G.startBuild(queue[0]);}
  else{state=G.startClosest(G.ROUTES[routeAt%G.ROUTES.length]);routeAt++;}
  render();$('game-work').scrollTop=0;focusTitle();
 }
 function advance(){
  message='';
  if(phase!=='play'){start();return;}
  if(!isSolved())return;
  if(game==='name'){nameOn();return;}
  if(game==='hunt'){leave([['Note',note],['Result',state.helped?'Shown':summary.title]],summary.text);return;}
  if(game==='build'){
   if(!state.helped&&!state.misses)clean++;
   if(++round<queue.length)state=G.startBuild(queue[round]);else{finishScore('build:'+set,clean,queue.length,'chords');return;}
  }else{
   state=G.closestNext(state);
   if(state.finished){
    finishScore(closestId(state.route),state.clean,state.route.length-1,'changes');return;
   }
  }
  render();focusTitle();
 }
 $('game-next').addEventListener('click',advance);
 $('game-help').addEventListener('click',()=>{
  if(phase!=='play'||game==='name'||isSolved())return;
  const reveal={hunt:G.huntReveal,build:G.buildReveal,closest:G.closestReveal}[game];
  apply({state:reveal(state),result:'shown',message:''});
 });
 $('game-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{clock(false);clearTimeout(auto);phase='setup';unlockPage();const back=opener;opener=null;if(back?.isConnected)back.focus({preventScroll:true});});
 document.addEventListener('visibilitychange',()=>{if(dialog.open&&phase==='play'&&(game==='hunt'&&timed&&!G.huntDone(state)||game==='name'&&sprint))clock(!document.hidden);});
 const api={
  setGuitar(s){left=s.orientation==='left';if(dialog.open)render();},
  open(id,again=false,fromToday=false){
   if(!Object.hasOwn(GAMES,id)||dialog.open)return false;
   opener=document.activeElement;daily=fromToday;game=id;phase='setup';state=null;message='';
   dialog.setAttribute('aria-label',GAMES[id].name);dialog.showModal();lockPage();if(again)start();else{render();focusTitle();}return true;
  },
  close(){if(dialog.open)dialog.close();}
 };
 return api;
}
