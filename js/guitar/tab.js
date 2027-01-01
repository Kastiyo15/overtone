// Standard guitar tablature. Columns run left to right; string 1 is always the top line.
const STRINGS=Object.freeze(['High E','B','G','D','A','Low E']);
const LABELS=Object.freeze(['e','B','G','D','A','E']);
export const tabColumns=columns=>Object.freeze(columns.map(column=>Object.freeze(column.map(note=>Object.freeze([...note])))));
export function describeTab(columns){
 const notes=columns.map((column,i)=>'Column '+(i+1)+': '+column.map(([s,f])=>STRINGS[s-1]+' string, '+(f===0?'open (0)':'fret '+f)).join(' and '));
 return 'Six-line guitar tab.'+(notes.length?' '+notes.join('. ')+'.':' Lines labelled e, B, G, D, A, E.');
}
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
export function drawTab(host,columns){
 const table=el('table'),body=el('tbody');table.className='guitar-tab';table.setAttribute('role','img');table.setAttribute('aria-label',describeTab(columns));
 // Empty staff is useful when teaching line order.
 const bars=columns.length?columns:[[]];
 for(let s=1;s<=6;s++){
  const row=el('tr'),label=el('th',LABELS[s-1]);label.setAttribute('scope','row');row.append(label);
  for(const column of bars){
   const note=column.find(([string])=>string===s),cell=el('td');
   if(note)cell.append(el('span',String(note[1])));row.append(cell);
  }
  body.append(row);
 }
 table.append(body);host.replaceChildren(table);
}
