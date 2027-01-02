import {ROOTS,displaySpelling} from '../explorer/model.js';
import {SCALES,CHORDS,buildScale,buildChord,spellDegree,fifthsEntries,keySignature,keyRelations,HARMONY_SCALES,harmonyReference,secondaryDominants,borrowedChords,progressionExamples,INTERVAL_REFERENCE} from '../theory/index.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const show=displaySpelling;
const opts=(id,entries)=>$(id).replaceChildren(...entries.map(([v,l])=>{const o=el('option',l);o.value=v;return o;}));
const action=(text,fn)=>{const b=el('button',text,'ms-button');b.type='button';b.addEventListener('click',fn);return b;};
const spell=notes=>notes.map(n=>show(n.spelling)).join(' · ');
export function connectReference({openPattern}){
 const entries=fifthsEntries();let circle=0,minor=false,alternate=false,root='C',scale='major',refRoot='C',family='scale',definition='major';
 opts('rf-harmony-root',ROOTS.map(r=>[r,show(r)]));opts('rf-harmony-scale',HARMONY_SCALES.map(id=>[id,SCALES[id].name]));opts('rf-root',ROOTS.map(r=>[r,show(r)]));
 const wheel=$('rf-wheel'),buttons=[];
 for(const [i,entry] of entries.entries()){
  const b=el('button',undefined,'rf-wheel-key');b.type='button';const angle=i*Math.PI/6;
  b.style.left=(50+40*Math.sin(angle))+'%';b.style.top=(50-40*Math.cos(angle))+'%';
  b.append(el('strong',show(entry.major)),el('small',show(entry.minor)+'m'));
  b.setAttribute('aria-label',show(entry.major)+' major, relative '+show(entry.minor)+' minor');
  b.addEventListener('click',()=>{circle=i;alternate=false;selectCircle();});
  b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();circle=(circle+(['ArrowLeft','ArrowUp'].includes(e.key)?11:1))%12;alternate=false;selectCircle();buttons[circle].focus();});
  wheel.append(b);buttons.push(b);
 }
 function circleKey(){const e=entries[circle],major=alternate&&e.alternate?e.alternate:e.major,relative=keySignature(major).key.relative.root.spelling;return minor?relative:major;}
 function selectCircle(){
  root=circleKey();scale=minor?'natural-minor':'major';refRoot=root;family='scale';definition=scale;fillDefinitions();renderCircle();renderHarmony();renderFormula();
 }
 function renderCircle(){
  const e=entries[circle],selected=circleKey(),mode=minor?'natural-minor':'major',sig=keySignature(selected,mode),relations=keyRelations(selected,mode);
  for(const [i,b] of buttons.entries()){
   const active=i===circle,entry=entries[i],written=active&&alternate&&entry.alternate?entry.alternate:entry.major,rel=keySignature(written).key.relative.root.spelling;b.querySelector('strong').textContent=show(written);b.querySelector('small').textContent=show(rel)+'m';b.setAttribute('aria-label',show(written)+' major, relative '+show(rel)+' minor');b.setAttribute('aria-pressed',String(active));b.dataset.mode=minor?'minor':'major';b.dataset.neighbor=String((i+1)%12===circle||(i+11)%12===circle);
  }
  $('rf-key-mode').value=minor?'minor':'major';$('rf-enharmonic').hidden=!e.alternate;
  $('rf-enharmonic').textContent=alternate?'Use '+show(e.major)+' spelling':'Use '+show(e.alternate||e.major)+' spelling';
  $('rf-center-key').textContent=show(selected)+(minor?'m':'');$('rf-center-mode').textContent=minor?'Minor':'Major';
  $('rf-key-title').textContent=show(selected)+' '+(minor?'minor':'major');
  $('rf-signature').textContent=sig.count===0?'No sharps or flats':sig.count+' '+(sig.count===1?sig.kind.replace(/s$/,''):sig.kind)+' · '+spell(sig.altered);
  $('rf-key-notes').textContent=spell(sig.key.scale.notes);
  $('rf-relative').textContent=show(relations.relative.root.spelling)+(relations.relative.mode==='major'?' major':' minor');
  $('rf-parallel').textContent=show(relations.parallel.root.spelling)+(relations.parallel.mode==='major'?' major':' minor');
  $('rf-neighbors').textContent=show(relations.counterclockwise.spelling)+(minor?'m':'')+' / '+show(relations.clockwise.spelling)+(minor?'m':'');
 }
 function chordCard(label,chord,extra=''){
  const item=el('article',undefined,'rf-chord');item.append(el('span',label,'rf-roman'),el('strong',show(chord.symbol)),el('p',spell(chord.notes),'muted small'));
  if(extra)item.append(el('p',extra,'muted small'));
  if(ROOTS.includes(chord.root.spelling))item.append(action('On fretboard',()=>openPattern({mode:'chord',root:chord.root.spelling,chord:chord.id})));
  return item;
 }
 // One tap on a chord shows it on the neck.
 function chordTiles(host,harmony){
  host.replaceChildren(...harmony.chords.map(c=>{
   const b=el('button',undefined,'rf-tile');b.type='button';
   b.append(el('strong',c.chord?show(c.chord.symbol):'Degree '+c.degree),el('span',c.chord?c.roman:spell(c.notes)));
   const playable=!!c.chord&&ROOTS.includes(c.chord.root.spelling);b.disabled=!playable;
   if(playable)b.addEventListener('click',()=>openPattern({mode:'chord',root:c.chord.root.spelling,chord:c.chord.id}));
   return b;}));
 }
 function renderHarmony(){
  $('rf-harmony-root').value=root;$('rf-harmony-scale').value=scale;
  const harmony=harmonyReference(root,scale,3);
  $('rf-harmony-title').textContent='Chords in '+show(root)+' '+harmony.scale.name.toLowerCase();
  $('rf-harmony-notes').textContent=spell(harmony.scale.notes);
  chordTiles($('rf-diatonic'),harmony);chordTiles($('rf-sevenths'),harmonyReference(root,scale,4));
  const keyMode=['major','natural-minor'].includes(scale);
  $('rf-key-extensions').hidden=!keyMode;
  if(!keyMode)return;
  const dom=$('rf-secondary');dom.replaceChildren();for(const d of secondaryDominants(root,scale))dom.append(chordCard(d.label,d.chord,'Resolves to '+show(d.target.symbol)+(d.outside.length?' · Outside key: '+spell(d.outside):'')));
  const mixture=$('rf-borrowed');mixture.replaceChildren();for(const d of borrowedChords(root,scale))mixture.append(chordCard(show(d.label),d.chord,'From parallel '+(d.from==='major'?'major':'minor')));
  const progressions=$('rf-progressions');progressions.replaceChildren();
  for(const p of progressionExamples(root,scale)){
   const card=el('article',undefined,'rf-progression');card.append(el('strong',p.label),el('p',p.description,'muted small'));
   const row=el('div',undefined,'rf-progression-pills');for(const c of p.chords){const b=action(show(c.chord.symbol),()=>openPattern({mode:'chord',root:c.chord.root.spelling,chord:c.chord.id}));b.disabled=!ROOTS.includes(c.chord.root.spelling);b.title=c.label;row.append(b);}card.append(row);progressions.append(card);
  }
 }
 function fillDefinitions(){
  if(family==='scale')opts('rf-definition',Object.entries(SCALES).map(([id,x])=>[id,x.name]));
  else if(family==='chord')opts('rf-definition',Object.entries(CHORDS).map(([id,x])=>[id,x.name]));
  $('rf-definition-field').hidden=family==='intervals';
  if(family!=='intervals')$('rf-definition').value=definition;
 }
 function renderFormula(){
  $('rf-root').value=refRoot;$('rf-family').value=family;$('rf-definition').value=definition;
  $('rf-pattern').hidden=family==='intervals';$('rf-interval-table').hidden=family!=='intervals';
  if(family==='intervals'){
   const t=$('rf-interval-body');t.replaceChildren();
   for(const i of INTERVAL_REFERENCE){const tr=el('tr'),target=spellDegree(refRoot,i.degree,i.semitones);tr.append(el('td',i.name),el('td',i.code),el('td',String(i.semitones)),el('td',show(target.spelling)));t.append(tr);}return;
  }
  const p=family==='scale'?buildScale(refRoot,definition):buildChord(refRoot,definition);
  $('rf-formula-name').textContent=family==='scale'?show(refRoot)+' '+p.name:show(p.symbol)+' · '+p.name;
  $('rf-formula-steps').textContent='Semitones from root: '+p.tones.map(t=>t.semitones).join(' · ');
  const host=$('rf-formula-tones');host.replaceChildren();
  for(const t of p.tones){const item=el('span',undefined,'ex-tone');item.dataset.root=String(t.degree===1);item.append(el('strong',show(t.note.spelling)),el('small',show(t.label)));host.append(item);}
 }
 $('rf-key-mode').addEventListener('change',()=>{minor=$('rf-key-mode').value==='minor';selectCircle();});
 $('rf-enharmonic').addEventListener('click',()=>{alternate=!alternate;selectCircle();});
 $('rf-harmony-root').addEventListener('change',()=>{root=$('rf-harmony-root').value;renderHarmony();});
 $('rf-harmony-scale').addEventListener('change',()=>{scale=$('rf-harmony-scale').value;renderHarmony();});
 $('rf-harmony-explore').addEventListener('click',()=>openPattern({mode:'scale',root,scale}));
 $('rf-root').addEventListener('change',()=>{refRoot=$('rf-root').value;renderFormula();});
 $('rf-family').addEventListener('change',()=>{family=$('rf-family').value;definition='major';fillDefinitions();renderFormula();});
 $('rf-definition').addEventListener('change',()=>{definition=$('rf-definition').value;renderFormula();});
 $('rf-formula-explore').addEventListener('click',()=>openPattern({mode:family,root:refRoot,[family]:definition}));
 fillDefinitions();renderCircle();renderHarmony();renderFormula();
 return {open(options={}){if(options.root&&ROOTS.includes(options.root)){root=refRoot=options.root;}if(options.scale&&HARMONY_SCALES.includes(options.scale))scale=options.scale;renderHarmony();renderFormula();}};
}
