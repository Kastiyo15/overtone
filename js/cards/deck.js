// Chooses and orders flashcards from saved progress. Pure: no DOM or storage.
import {ITEMS,lessonById,RETIRED} from '../curriculum/catalog.js';
import {lessonAvailable} from '../curriculum/availability.js';
import {PATH,recommend,itemProgress,dueItems} from '../curriculum/model.js';
import {queueAfter} from '../curriculum/study-model.js';
export const DECK_SIZE=10,NEW_SIZE=4,ENOUGH=5;
export const groupOf=id=>lessonById(ITEMS[id].lesson).group;
// Due first, then facts still being learned, then the shakiest known ones.
// New facts only join when a topic has too little to revise, and they are taught face up first.
export function buildDeck(course,group='all',now=Date.now()){
 const mine=id=>!RETIRED.has(id)&&lessonAvailable(course,ITEMS[id].lesson)&&(group==='all'||groupOf(id)===group),ids=Object.keys(course.items).filter(mine),p=id=>course.items[id];
 const due=dueItems(course,now).filter(mine);
 const learning=ids.filter(id=>p(id).stage<3).sort((a,b)=>p(a).lastAt-p(b).lastAt||a.localeCompare(b));
 const known=ids.filter(id=>p(id).stage>=3&&p(id).dueAt>now).sort((a,b)=>p(b).misses-p(a).misses||p(a).lastAt-p(b).lastAt||a.localeCompare(b));
 const deck=[...due,...learning,...known].slice(0,DECK_SIZE);
 if(deck.length>=ENOUGH)return deck;
 const current=recommend(course),unseen=l=>l.items.filter(id=>mine(id)&&itemProgress(course,id).stage===0);
 // Across all topics, new cards come from the next lesson that has something to ask.
 const fresh=group!=='all'?PATH.flatMap(unseen):current?unseen([current,...PATH].find(l=>unseen(l).length)||current):[];
 return [...deck,...fresh.slice(0,NEW_SIZE)];
}
export function deckInfo(course,group='all',now=Date.now()){
 const all=Object.keys(ITEMS).filter(id=>!RETIRED.has(id)&&lessonAvailable(course,ITEMS[id].lesson)&&(group==='all'||groupOf(id)===group));
 return {total:all.length,known:all.filter(id=>itemProgress(course,id).stage>=3).length,due:dueItems(course,now).filter(id=>group==='all'||groupOf(id)===group).length,started:all.some(id=>itemProgress(course,id).stage>0)};
}
// Flipping early never moves a review date, so a missed early card simply comes round again.
export function afterCard(queue,id,course,question,got){
 const next=queueAfter(queue,id,course,question);
 if(got||!question.practice||next.includes(id))return next;
 return [...next.slice(0,3),id,...next.slice(3)];
}
