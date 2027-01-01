// Six strums in a four-beat bar. Air strokes keep the same down-up hand movement.
export const COMMON_STRUM=Object.freeze(['↓','–','↓','↑','–','↑','↓','↑']);
export const strokeCues=(subdivisions,pattern='')=>Array.from({length:4*subdivisions},(_,i)=>{
 const half=i%subdivisions,count=half?'&':String(Math.floor(i/subdivisions)+1),direction=pattern==='common'&&subdivisions===2?COMMON_STRUM[i]:half?'↑':'↓';
 return count+' '+direction;
});
