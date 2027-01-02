// Play: five clear choices, then one screen each for Guitar time, flashcards and games.
import {earUnlocked} from '../curriculum/availability.js';
import {GROUPS,ITEMS} from '../curriculum/catalog.js';
import {deckInfo,buildDeck} from '../cards/deck.js';
import {deckName,cardPrompt} from '../cards/player.js';
import {GAMES} from '../games/player.js';
import {allBests} from '../games/best.js';
import {guitarSkills,guitarSteps,guitarFocuses,changesId,preferredGuitarFocus} from '../guitar/session.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
export function bestLine(id,bests){
 const rows=Object.entries(bests).filter(([k])=>k.startsWith(id+':'));if(!rows.length)return 'Not played';
 if(id==='hunt'){const notes=new Set(rows.map(([k])=>k.split(':').at(-1)));return notes.size+' of 7 notes';}
 const plain=rows.filter(([k])=>!k.endsWith(':sprint'));
 if(id==='name')return plain.length?'Best '+Math.max(...plain.map(r=>r[1]))+' of 10':'Best '+Math.max(...rows.map(r=>r[1]))+' in 60 s';
 return id==='build'?'Best '+Math.max(...rows.map(r=>r[1]))+' of 5':rows.length+' of 6 routes';
}
// Each Guitar time focus, and the unit that opens it.
export const FOCUS_ROWS=Object.freeze([['open','Open chords','Play your chords in time',0],['power','Power chords','Move one shape along the neck',4],['c','C major','Scale and chords',7],['g','G major','Scale and chords',7],['solo','First solo','Pentatonic shapes over a beat',8],['barre','Barre chords','E and A minor forms',9],['arp','Arpeggios','Chord notes, one at a time',10],['modes','Modes','Hear each mode over a low note',11]]);
export function connectPlay({openCards,openGame,openGuitar=()=>{},openListening=()=>{}}){
 const button=(cls,onClick)=>{const b=el('button',undefined,cls);b.type='button';b.addEventListener('click',onClick);return b;};
 function picture(id){const t=$('pic-'+id);return t?.content?t.content.firstElementChild.cloneNode(true):el('span');}
 let heard='',earOpen=false;
 const earFoot=()=>earOpen?heard||'5 questions':'Opens after Unit 11';
 $('play-all').addEventListener('click',()=>openCards('all'));
 $('play-tune').addEventListener('click',()=>openGuitar());
 $('play-listening').addEventListener('click',()=>{if(earOpen)openListening();else $('play-note').textContent='Ear training opens when you finish Unit 11.';});
 return {setQuiz(active){$('play-quiz-state').textContent=active?'Resume your quiz':'Build your own';},
 setEar({total,correct}){heard=total?correct+' of '+total+' right':'';$('play-ear-foot').textContent=earFoot();},
 render(course){
  const ready=!!course;$('play-all').disabled=!ready;if(!ready)return;
  const all=deckInfo(course),deck=buildDeck(course),bests=allBests();
  const due=all.due?all.due+(all.due===1?' card due':' cards due'):all.started?'Nothing due, so flip for practice':'New cards, taught first';
  $('play-due').textContent=due;$('play-cards-foot').textContent=all.due?due:deck.length+(deck.length===1?' card ready':' cards ready');
  $('play-decks').replaceChildren(...GROUPS.map(g=>{
   const d=deckInfo(course,g),b=button('deck',()=>openCards(g)),bar=el('progress');bar.max=Math.max(1,d.total);bar.value=d.known;bar.setAttribute('aria-label',deckName(g)+' cards learned');
   b.append(el('strong',deckName(g)),el('small',d.known+' of '+d.total+' learned'+(d.due?' · '+d.due+' due':'')),bar);return b;}));
  const skills=guitarSkills(course),unlocked=new Set(guitarFocuses(skills).map(([id])=>id)),steps=guitarSteps(skills.chords,{...skills,focus:'open'});
  const pair=guitarSteps(skills.chords,skills).find(s=>s.kind==='changes')?.pair,changes=pair?bests[changesId(pair)]:undefined;
  $('play-best').textContent=changes===undefined?'':'Best '+changes+' changes';
  const openLine=steps.some(s=>s.id==='progression-g')?'Play G, D, Em and C in time':steps.some(s=>s.id==='progression-a')?'Play your A, D and E progression':skills.chords.length?'Play your chords in time':'Open strings to a steady beat';
  const current=preferredGuitarFocus(skills);
  $('play-guitar').replaceChildren(...FOCUS_ROWS.map(([id,name,detail,unit])=>{
   const on=unlocked.has(id),b=button('choice',()=>{if(on)openGuitar(id);else $('play-guitar-note').textContent=name+' opens in Unit '+unit+'.';}),copy=el('span',undefined,'choice-copy');
   b.dataset.locked=String(!on);if(id===current)b.dataset.current='true';copy.append(el('strong',name),el('small',id==='open'?openLine:detail));b.append(copy,el('span',on?'Play':'Unit '+unit,'choice-tag'));return b;}));
  const games=Object.entries(GAMES);$('play-games-foot').textContent=games.length+' games';
  $('play-games').replaceChildren(...games.map(([id,g])=>{const b=button('choice choice--game',()=>openGame(id)),copy=el('span',undefined,'choice-copy');copy.append(el('strong',g.name),el('small',g.short),el('span',bestLine(id,bests),'choice-best'));b.append(picture(id),copy);return b;}));
  earOpen=earUnlocked(course);$('play-listening').dataset.locked=String(!earOpen);$('play-ear-foot').textContent=earFoot();
 }};
}
