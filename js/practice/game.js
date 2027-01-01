// Mini-game rounds use the existing deterministic practice engine and attempt records.
export const GAMES=Object.freeze({
 'note-rush':{name:'Note Rush',topic:'notes',difficulty:'developing',description:'Name the marked fret in one tap.'},
 'fret-hunt':{name:'Fret Hunt',topic:'locate',difficulty:'developing',description:'Tap the requested note anywhere in the shown fret window.'},
 'interval-relay':{name:'Interval Relay',topic:'intervals',difficulty:'developing',description:'Recognise intervals in a rapid-fire choice round.'},
 'triad-builder':{name:'Triad Builder',topic:'triads',difficulty:'foundation',description:'Build each triad by selecting its three notes.'}
});
export const idOK=s=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
export function gameConfig(id,fretCount){
 if(!Object.hasOwn(GAMES,id)||![12,22,24].includes(fretCount))throw Error('Unknown game or guitar.');
 const g=GAMES[id];return {topic:g.topic,difficulty:g.difficulty,count:10,fretCount,minFret:0,maxFret:12,strings:[1,2,3,4,5,6],game:id};
}
export function validExerciseMeta(c){
 if(c.game!==undefined){
  if(!Object.hasOwn(GAMES,c.game)||c.routine!==undefined)return false;
  const expected=gameConfig(c.game,c.fretCount);
  if(!['topic','difficulty','count','minFret','maxFret'].every(k=>c[k]===expected[k])||c.strings.length!==6)return false;
 }
 if(c.routine!==undefined){
  const r=c.routine;
  if(!r||typeof r!=='object'||!idOK(r.runId)||!Number.isInteger(r.step)||r.step<0||r.step>=12)return false;
 }
 return true;
}
export function gameScore(session){
 let score=0,combo=0,bestCombo=0,correct=0;
 for(const a of session.results){
  if(a.outcome==='correct'&&!a.hinted){combo++;correct++;bestCombo=Math.max(bestCombo,combo);score+=100+25*Math.min(combo-1,4);}
  else combo=0;
 }
 return {score,combo,bestCombo,correct,answered:session.results.length};
}
export function gameBest(sessions,id){
 return sessions.filter(s=>s.phase==='complete'&&s.config.game===id).reduce((best,s)=>Math.max(best,gameScore(s).score),0);
}
