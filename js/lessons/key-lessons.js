// Unit 4: a major scale in one shape, then the chords it makes. Uses the existing
// scale and key facts, so saved progress carries over.
import {buildScale,buildKey} from '../theory/index.js';
import {ITEMS,lessonById,showNote} from '../curriculum/catalog.js';
import {shape,ROLES,FRETS} from './triad-lesson.js';
export const SCALE_FRETS=Object.freeze([2,3,4,5,6]);
// One octave on three neighbouring strings: [strings above the root string, frets from the root].
const STEPS=[[0,0],[0,2],[1,-1],[1,0],[1,2],[2,-1],[2,1],[2,2]];
const ROOT={C:[5,3],G:[6,3]};
const ORDINAL={2:'2nd',3:'3rd',4:'4th',5:'5th',6:'6th',7:'7th'};
export function scaleShape(key){
 const notes=buildScale(key,'major').notes.map(n=>showNote(n.spelling)),[string,fret]=ROOT[key];
 return STEPS.map(([up,by],i)=>Object.freeze({string:string-up,fret:fret+by,label:notes[i%7],role:i%7?'note':'root',degree:i%7+1}));
}
const mixed=list=>list.length<3?[...list].reverse():[...list.slice(1),list[0]];
const WHERE='use the three-string shape from the root.';
function scale(id){
 const key=id[0].toUpperCase(),all=scaleShape(key),root=all[0],name=key+' major';
 const facts=lessonById(id).items.map(fact=>{const degree=ITEMS[fact].visual.target+1;return {fact,degree,mark:all[degree-1]};});
 const first=facts[0].degree,last=facts.at(-1).degree,below=all.slice(0,first-1),here=facts.map(f=>f.mark);
 const list=facts.map(f=>f.mark.label).join(', ');
 const idea=first===2
  ?{title:key==='C'?'A major scale is a recipe':'Same shape, new root',text:key==='C'?'Start on C. Go up 2, 2, 1, 2, 2, 2, 1 frets. These are the first steps.':'Your C major shape, moved to the low E string. Now it spells G major.'}
  :{title:'Finish '+name,text:id==='g-scale-2'?'The 7th is F♯, one fret under G. That keeps the recipe the same as in C.':'The top half of the shape. The last step up is one fret, back to '+key+'.'};
 const play=(title,text,marks,targets,done,more)=>({kind:'place',frets:SCALE_FRETS,title,text,marks,targets,done,where:WHERE,...more});
 const ask=f=>({kind:'choose',title:'Which note is the '+ORDINAL[f.degree]+' of '+name+'?',text:'Count up from '+key+'.',choices:['A','B','C','D','E','F','F♯','G'].filter(n=>key==='G'?n!=='F':n!=='F♯'),answer:f.mark.label,fact:f.fact,recall:true,hint:'Say the letters from '+key+'.',done:['Yes, '+f.mark.label,'It is the '+ORDINAL[f.degree]+' note of '+name+'.']});
 const whole=last===7;
 return [
  {kind:'show',frets:SCALE_FRETS,...idea,marks:[...below,...here,...(whole?[all[7]]:[])],teaches:facts.map(f=>f.fact)},
  ...facts.map((f,i)=>play('Tap the '+ORDINAL[f.degree]+': '+f.mark.label,i?'The next step up.':'Carry on up from the green root.',[...below,...here.slice(0,i)],[{...f.mark,fact:f.fact}],['Yes, '+f.mark.label,'That is note '+f.degree+' of '+name+'.'],{practice:true})),
  ...mixed(facts).map(ask),
  whole?play('Play all of '+name,'From the root up to the next '+key+'.',[root],all.slice(1),['That’s '+name,all.map(n=>n.label).join(' ')+'.'],{use:true})
   :play('Play '+list+' from memory','Only the root is showing.',[root],here,['That’s '+list,'The start of '+name+'.'],{use:true}),
  ...(whole?[{kind:'show',title:'Play the scale on your guitar',text:'Pick one note per beat, from '+key+' up to the next '+key+' and back down. Keep your fingers near the shape. Guitar time uses this same neck once both scale lessons are learned.',frets:SCALE_FRETS,marks:all,use:true}]:[])
 ];
}
export function chordShape(chord){
 for(const inversion of [0,1,2])try{return shape(chord.notes[0].spelling,chord.quality,FRETS,inversion);}catch{}
 throw Error('This chord does not fit the lesson neck.');
}
export function keyChords(key){
 return buildKey(key,'major').triads.map((c,i)=>{const quality=c.quality,s=chordShape({notes:c.notes,quality});return {degree:i,roman:c.roman,symbol:showNote(c.symbol),quality,notes:c.notes.map(n=>showNote(n.spelling)),marks:ROLES.map(r=>s[r])};});
}
const full=c=>c.notes[0]+' '+c.quality;
function chords(id){
 const key=id[0].toUpperCase(),all=keyChords(key),primary=id.endsWith('primary'),name=key+' major';
 const facts=lessonById(id).items.map(fact=>({fact,chord:all[ITEMS[fact].visual.target]}));
 const where='use the top three strings, frets 3 to 7.';
 const ask=({fact,chord},more)=>({kind:'choose',title:'Which chord is '+chord.roman+' in '+name+'?',choices:all.map(c=>c.symbol),answer:chord.symbol,fact,hint:'Count up the scale from '+key+'.',done:['Yes, '+chord.symbol,chord.roman+' = '+chord.notes.join(', ')+'.'],...more});
 const play=(c,title,text,more)=>({kind:'place',frets:FRETS,title,text,marks:[],targets:c.marks,done:['That’s '+full(c),c.roman+' in '+name+': '+c.notes.join(', ')+'.'],where,...more});
 const steps=[
  {kind:'show',frets:FRETS,title:primary?'Chords from the scale':'The other chords in '+key,text:primary?'Take every other note of the scale. From '+key+': '+all[0].notes.join(', ')+'.':(key==='C'?'Every major key runs major, minor, minor, major, major, minor, diminished.':'Same order as in C: ii, iii and vi are minor, vii° is diminished.'),marks:all[primary?0:facts[0].chord.degree].marks},
  ...facts.map(({fact,chord})=>({kind:'show',frets:FRETS,title:chord.roman+' is '+chord.symbol,text:chord.quality==='diminished'?chord.notes.join(', ')+'. Two small thirds, so it sounds tense. This is diminished.':full(chord)+': '+chord.notes.join(', ')+'. '+(chord.quality==='major'?'Capital numerals are major.':'Small numerals are minor.'),marks:chord.marks,teaches:[fact]})),
  ...facts.map(f=>ask(f,{practice:true,text:'You have just seen it.'})),
  ...facts.map(({chord})=>({...play(chord,'Play '+chord.symbol,'Green is the root. Tap the other two.',{practice:true}),marks:[chord.marks[0]],targets:chord.marks.slice(1)})),
  ...mixed(facts).map(f=>ask(f,{recall:true,text:'From memory now.'})),
  ...mixed(facts).map(({chord})=>play(chord,'Play the '+chord.roman+' chord','In '+name+'. Name it in your head, then tap its three notes.',{use:true}))
 ];
 // The unit ends by playing a progression in the key.
 if(!primary){
  steps.push(...[0,4,5,3].map((degree,i)=>play(all[degree],'I V vi IV in '+key+': now '+all[degree].roman,'Chord '+(i+1)+' of 4. This is a useful four-chord loop.',{use:true})));
  steps.push({kind:'show',title:'Use those triads on the guitar',text:'Play '+[0,4,5,3].map(degree=>all[degree].symbol).join(' → ')+' on just the top three strings. Give each chord four beats and change on the next beat 1. Guitar time offers this loop once both chord lessons are learned.',frets:FRETS,marks:all[0].marks,use:true});
 }
 return steps;
}
export function keyLesson(id){
 if(/^[cg]-scale-[12]$/.test(id))return scale(id);
 return /^[cg]-key-(primary|other)$/.test(id)?chords(id):null;
}
