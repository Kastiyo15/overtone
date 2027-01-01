import {TOPICS} from '../practice/questions.js';
import {collectActivity,summarizeActivity,formatDuration,STREAK_TARGET,CHALLENGE_TARGET,CHALLENGE_XP} from './model.js';
import {readActivity} from './store.js';
import {ITEMS} from '../curriculum/catalog.js';
import {neckMastery} from '../rewards/model.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const number=n=>n.toLocaleString();
export function connectEngagement({applyPractice,onTotals=()=>{}}){
 let db=null,goal=10,activity=null,snapshot=null,busy=false,pending=false,failed=false,route='',announce=false,midnight=null,toast=null,left=false;
 const cache=new Map();
 function set(id,text){$(id).textContent=text;}
 function bar(id,value,max){const b=$(id);b.max=Math.max(1,max);b.value=Math.min(value,max);}
 function announceXP(msg){
  // Full-screen activities show their own XP.
  if(document.querySelector('dialog.lesson[open]'))return;
  const n=$('gm-notice');n.textContent=msg;n.classList.remove('gm-show');n.hidden=false;
  // Deliberate reflow only for reward feedback, no layout shift.
  void n.offsetWidth;n.classList.add('gm-show');clearTimeout(toast);toast=setTimeout(()=>{n.hidden=true;},4200);
 }
 function drawHistory(list){
  const host=$('gm-history-chart');host.replaceChildren();
  const max=Math.max(60000,...list.map(d=>d.ms));
  set('gm-history-scale','Scale '+formatDuration(max));
  for(const d of list){
   const col=el('div',undefined,'gm-day');
   col.title=d.key+' · '+formatDuration(d.ms)+' · '+d.engaged+' recalls and answers';
   col.setAttribute('role','img');col.setAttribute('aria-label',col.title);
   const track=el('div',undefined,'gm-day-track'),fill=el('i');
   fill.style.height=Math.max(d.ms?3:0,100*d.ms/max)+'%';
   if(d.qualified)fill.classList.add('gm-qualified');
   if(d.key===snapshot.today.key)col.classList.add('gm-today');
   track.append(fill);col.append(track,el('span',String(Number(d.key.slice(-2)))));host.append(col);
  }
 }
 function drawAchievements(all){
  // Quiz-card reviews have ended, so that badge shows only to whoever already earned it.
  const list=all.filter(a=>a.id!=='review25'||a.unlocked);
  const host=$('gm-achievements');host.replaceChildren();
  for(const a of list){
   const card=el('article',undefined,'panel gm-badge');card.dataset.unlocked=String(a.unlocked);
   const icon=el('span',a.unlocked?'✓':'·','gm-badge-symbol');icon.setAttribute('aria-hidden','true');
   const main=el('div',undefined,'gm-badge-main'),name=el('strong',a.name),description=el('p',a.description,'muted small');
   const state=el('span',a.unlocked?'Unlocked':number(a.value)+' / '+number(a.target),'gm-badge-state');
   main.append(name,description,state);const b=el('progress');b.max=a.target;b.value=Math.min(a.value,a.target);b.setAttribute('aria-label',a.name+' progress');main.append(b);card.append(icon,main);host.append(card);
  }
  set('gm-achievement-count',list.filter(a=>a.unlocked).length+' / '+list.length+' unlocked');
 }
 const LEVELS=['new','learning','learned','retained'],STRINGS=['E','B','G','D','A','E'];
 function drawMap(){
  const host=$('gm-map'),grid=neckMastery(activity.course,ITEMS),frets=[...grid[0].keys()],order=left?[...frets].reverse():frets;
  const label=el('span','','gm-map-name'),head=[label,...order.map(f=>el('span',[0,3,5,7,9,12].includes(f)?String(f):'','gm-map-fret'))];
  const cells=grid.flatMap((row,s)=>[el('span',STRINGS[s],'gm-map-name'),...order.map(f=>{const c=el('i');c.dataset.level=LEVELS[row[f]];return c;})]);
  if(left){head.push(head.shift());for(let s=0;s<6;s++){const i=s*14;cells.splice(i,14,...cells.slice(i+1,i+14),cells[i]);}}
  host.dataset.left=String(left);host.replaceChildren(...head,...cells);
  const all=grid.flat();host.setAttribute('aria-label',all.filter(v=>v>=2).length+' of '+all.length+' positions from open to fret 12 learned');
 }
 function render(){
  const loaded=activity&&!failed;
  $('gm-challenge-start').disabled=!loaded;
  $('gm-home-content').hidden=!loaded;$('gm-progress-content').hidden=!loaded;
  set('gm-home-status',failed?'Activity data could not be loaded. Your saved practice has not changed.':loaded?'':'Loading activity…');
  set('gm-progress-status',failed?'Activity data could not be loaded. Your saved practice has not changed.':loaded?'':'Loading activity…');
  if(!loaded)return;
  snapshot=summarizeActivity(activity,Date.now(),goal);
  const {today,level,streak,stats,achievements,history,goalMs,goalMet}=snapshot;
  set('gm-level','Level '+level.level);set('gm-xp',number(level.xp)+' XP');
  set('gm-next-level',number(level.next-level.xp)+' XP to level '+(level.level+1));
  bar('gm-level-bar',level.progress,level.span);
  set('gm-home-level','Level '+level.level);set('gm-home-xp',number(level.progress)+' / '+number(level.span)+' XP');bar('gm-home-bar',level.progress,level.span);
  set('gm-home-streak',streak.current?streak.current+'-day streak'+(today.qualified?'':', '+(STREAK_TARGET-today.engaged)+' answers to keep it'):today.engaged?(STREAK_TARGET-today.engaged)+' answers to start a streak':'Five answers start a streak');
  set('gm-goal-time',goalMet?'Daily goal reached':Math.floor(today.ms/60000)+' of '+goal+' min');
  set('gm-chip-level','Level '+level.level);set('gm-chip-xp',number(level.xp)+' XP');bar('gm-chip-bar',level.progress,level.span);$('gm-chip').hidden=false;
  onTotals(snapshot);
  set('gm-streak',streak.current+' '+(streak.current===1?'day':'days'));
  set('gm-streak-detail',today.qualified?'Today counted':Math.min(today.engaged,STREAK_TARGET)+' / '+STREAK_TARGET+' recalls today');
  set('gm-challenge-topic',TOPICS[today.topic]);set('gm-challenge-description','Recall '+CHALLENGE_TARGET+' different questions in this topic without hints.');
  set('gm-challenge-count',Math.min(today.challenge,CHALLENGE_TARGET)+' / '+CHALLENGE_TARGET);
  set('gm-challenge-reward',today.challengeDone?'Completed · +'+CHALLENGE_XP+' XP':'+'+CHALLENGE_XP+' XP on completion');
  $('gm-challenge-start').textContent=today.challengeDone?'Practise again':'Start challenge';
  bar('gm-challenge-bar',today.challenge,CHALLENGE_TARGET);
  set('gm-total-xp',number(level.xp));set('gm-best-streak',number(streak.best)+'d');set('gm-total-time',formatDuration(stats.ms));
  set('gm-total-answers',number(stats.answered));set('gm-total-reviews',number(stats.reviewed));$('gm-total-reviews').parentElement.hidden=!stats.reviewed;set('gm-total-sessions',number(stats.completed));
  set('gm-accuracy',stats.accuracy===null?'—':stats.accuracy+'%');set('gm-challenges',number(stats.challenges));
  drawHistory(history);drawAchievements(achievements);drawMap();
 }
 function schedule(){
  clearTimeout(midnight);if(document.hidden)return;
  const now=new Date(),next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
  midnight=setTimeout(()=>{render();schedule();},Math.max(50,next.getTime()-now.getTime()+50));
 }
 async function refresh({reward=false}={}){
  if(!db)return;
  announce=announce||reward;
  if(busy){pending=true;return;}
  busy=true;const notify=announce;announce=false;
  try{
   const raw=await readActivity(db),before=snapshot;
   activity={...collectActivity(raw.sessions,raw.ratings,cache),courseDays:raw.courseDays,course:raw.course,rewards:raw.rewards};failed=false;render();
   if(notify&&before&&snapshot.level.xp>before.level.xp){
    const gain=snapshot.level.xp-before.level.xp,unlocked=snapshot.achievements.filter(a=>a.unlocked&&!before.achievements.find(b=>b.id===a.id)?.unlocked);
    announceXP('+'+number(gain)+' XP'+(snapshot.level.level>before.level.level?' · Level '+snapshot.level.level:unlocked.length?' · '+unlocked[0].name+' unlocked':''));
   }
  }catch(e){failed=true;render();}
  finally{busy=false;schedule();if(pending){pending=false;refresh();}}
 }
 $('gm-challenge-start').addEventListener('click',()=>{if(snapshot&&!failed)applyPractice({topic:snapshot.today.topic,difficulty:'foundation',challenge:true});});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(midnight);else{refresh();schedule();}});
 window.addEventListener('focus',()=>refresh());
 render();
 return {setDb(value){db=value;if(db)refresh();else{failed=true;render();}},setGoal(value){goal=value;render();},setGuitar(s){left=s.orientation==='left';render();},route(value){route=value;if(['home','progress','train','learn'].includes(route))refresh();},activityChanged(){refresh({reward:true});}};
}
