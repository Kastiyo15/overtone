// A question board deliberately contains no pitch labels until feedback.
import {createFretboard,positionAt} from '../theory/index.js';
export function practiceBoard(q,config,orientation,selected=[],feedback=false){
 const board=createFretboard({fretCount:config.fretCount});
 const frets=Array.from({length:q.region.maxFret-q.region.minFret+1},(_,i)=>q.region.minFret+i);
 if(orientation==='left')frets.reverse();
 const rows=[...config.strings].sort((a,b)=>a-b).map(string=>({string,open:board.strings[6-string].open,cells:frets.map(fret=>{
  const p=positionAt(board,string,fret),id=string+':'+fret,target=q.target?.string===string&&q.target?.fret===fret,chosen=selected.includes(id);
  const correct=feedback&&(q.kind==='position'?q.correct.includes(id):target);
  return {...p,label:feedback&&(correct||chosen)?p.note.spelling:'',role:correct?'root':target||chosen?'chord':'outside',selected:target||chosen,visible:correct||target||chosen,match:false,inPattern:correct};
 })}));
 return {rows,frets};
}
