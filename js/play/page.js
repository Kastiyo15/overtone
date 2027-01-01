// The Play tab: flashcard decks first, then the neck games with your bests.
import {earUnlocked} from '../curriculum/availability.js';
import {GROUPS,ITEMS} from '../curriculum/catalog.js';
import {deckInfo,buildDeck} from '../cards/deck.js';
import {deckName,cardPrompt} from '../cards/player.js';
import {GAMES} from '../games/player.js';
import {allBests} from '../games/best.js';
import {guitarSkills,guitarSteps,changesId,preferredGuitarFocus} from '../guitar/session.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
export function bestLine(id,bests){
 const rows=Object.entries(bests).filter(([k])=>k.startsWith(id+':'));if(!rows.length)return 'Not played';
 if(id==='hunt'){const notes=new Set(rows.map(([k])=>k.split(':').at(-1)));return notes.size+' of 7 notes';}
 const plain=rows.filter(([k])=>!k.endsWith(':sprint'));
 if(id==='name')return plain.length?'Best '+Math.max(...plain.map(r=>r[1]))+' of 10':'Best '+Math.max(...rows.map(r=>r[1]))+' in 60 s';
 return id==='build'?'Best '+Math.max(...rows.map(r=>r[1]))+' of 5':rows.length+' of 6 routes';
}
export function connectPlay({openCards,openGame,openGuitar=()=>{},openListening=()=>{}}){
 function row(title,detail,side,onClick){const b=el('button',undefined,'play-row'),copy=el('span');b.type='button';copy.append(el('strong',title),el('small',detail));b.append(copy,el('span',side,'play-side'+(side==='Not played'?' play-side--quiet':'')));b.addEventListener('click',onClick);return b;}
 $('play-all').addEventListener('click',()=>openCards('all'));
 let heard='';
 const earDetail=()=>heard||'Listen and recognise notes, chords and intervals';
 return {setQuiz(active){$('play-quiz-state').textContent=active?'Resume':'';},
 setEar({total,correct}){heard=total?correct+' of '+total+' right so far':'';const small=$('play-listening').querySelector?.('small');if(small)small.textContent=earDetail();},
 render(course){
  const ready=!!course;$('play-all').disabled=!ready;if(!ready)return;
  const all=deckInfo(course),deck=buildDeck(course);
  $('play-prompt').textContent=deck.length?cardPrompt(ITEMS[deck[0]].prompt):'';
  $('play-due').textContent=all.due?all.due+(all.due===1?' card due':' cards due'):all.started?'Nothing due, so flip for practice':'New cards, taught first';
  $('play-decks').replaceChildren(...GROUPS.map(g=>{const d=deckInfo(course,g);return row(deckName(g),d.known+' of '+d.total+' learned',d.due?d.due+' due':'',()=>openCards(g));}));
  const bests=allBests(),skills=guitarSkills(course),focus=preferredGuitarFocus(skills),steps=guitarSteps(skills.chords,skills),pair=steps.find(s=>s.kind==='changes')?.pair,changes=pair?bests[changesId(pair)]:undefined;
  $('play-guitar').replaceChildren(row('Guitar time',focus==='modes'?'Hear your modes, one note at a time':focus==='arp'?'Pick your arpeggios in time':focus==='barre'?'Practise your barre chords':focus==='solo'?'Play your pentatonic shapes over a beat':focus==='power'?'Move your power chords in time':focus==='c'?'Practise your C major shapes':focus==='g'?'Practise your G major shapes':steps.some(s=>s.id==='progression-g')?'Play G, D, Em and C in time':steps.some(s=>s.id==='progression-a')?'Play your A, D and E progression':'Tune up, play your chords, keep the beat',changes===undefined?'':'Best '+changes+' changes',()=>openGuitar()));
  const listening=$('play-listening');listening.hidden=!earUnlocked(course);listening.replaceChildren(...(listening.hidden?[]:[row('Ear training',earDetail(),'5 questions',openListening)]));
  $('play-games').replaceChildren(...Object.entries(GAMES).map(([id,g])=>row(g.name,g.short,bestLine(id,bests),()=>openGame(id))));
 }};
}
