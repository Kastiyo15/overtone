// Draws a standard chord box. SVG attributes only, so the page's security policy allows it.
import {spoken} from './chords.js';
const NS='http://www.w3.org/2000/svg',X=i=>30+i*28,Y=f=>40+f*36,FRETS=4;
function add(parent,tag,attrs,text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;parent.append(n);return n;}
export function drawChordBox(host,chord,{left=false}={}){
 host.replaceChildren();
 const svg=add(host,'svg',{viewBox:'0 0 200 196',role:'img','aria-label':spoken(chord),class:'chord-box'}),col=i=>X(left?5-i:i);
 for(let f=0;f<=FRETS;f++)add(svg,'line',{x1:X(0),x2:X(5),y1:Y(f),y2:Y(f),class:f?'box-line':'box-nut'});
 for(let i=0;i<6;i++)add(svg,'line',{x1:col(i),x2:col(i),y1:Y(0),y2:Y(FRETS),class:'box-line','stroke-width':(3-i*.36).toFixed(2)});
 // A barre is one finger across several strings, so join its dots.
 const first=chord.fingers.indexOf(1),last=chord.fingers.lastIndexOf(1);
 if(last>first&&chord.frets[first]===chord.frets[last])add(svg,'line',{x1:col(first),x2:col(last),y1:Y(chord.frets[first])-18,y2:Y(chord.frets[first])-18,class:'box-barre'});
 chord.frets.forEach((fret,i)=>{
  if(!fret){add(svg,'text',{x:col(i),y:26,class:'box-top'},fret===null?'×':'○');return;}
  add(svg,'circle',{cx:col(i),cy:Y(fret)-18,r:13,class:'box-dot'});add(svg,'text',{x:col(i),y:Y(fret)-12.5,class:'box-finger'},chord.fingers[i]);
 });
}
