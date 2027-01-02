// Visible buttons in place of dropdowns. The hidden <select> or checkbox stays the source of truth,
// so each screen keeps its own logic and this only mirrors it.
const button=(text,onClick)=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=text;b.addEventListener('click',onClick);return b;};
const choose=(select,value)=>{if(select.value===value)return;select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));};
export function connectChips(root=document){
 const byId=id=>document.getElementById(id);
 function draw(host){
  const select=byId(host.dataset.chips),only=host.dataset.only?.split(','),names=host.dataset.names?.split(',');
  const limit=Number(host.dataset.limit)||0,all=host.dataset.all==='true';
  // A spelling outside the twelve everyday roots (say, D♯) still shows while it is chosen.
  const options=[...select.options].filter(o=>!only||only.includes(o.value)||!names&&o.value===select.value);
  const shown=limit&&!all?options.filter((o,i)=>i<limit||o.value===select.value):options;
  const key=JSON.stringify([shown.map(o=>[o.value,o.textContent]),all]);
  if(host.dataset.key!==key){
   host.dataset.key=key;
   const buttons=shown.map((o,i)=>{const b=button(names?.[i]??o.textContent,()=>{choose(select,o.value);draw(host);});b.dataset.value=o.value;return b;});
   if(limit&&options.length>limit){
    const more=button(all?'Show fewer':host.dataset.more||'Show all',()=>{host.dataset.all=String(!all);draw(host);host.querySelector('.chip-more')?.focus({preventScroll:true});});
    more.classList.add('chip-more');buttons.push(more);
   }
   host.replaceChildren(...buttons);
  }
  for(const b of host.children)if(b.dataset.value!==undefined){b.setAttribute('aria-pressed',String(b.dataset.value===select.value));b.disabled=select.disabled;}
 }
 const hosts=[...root.querySelectorAll('[data-chips]')],toggles=[...root.querySelectorAll('[data-toggle]')],swaps=[...root.querySelectorAll('[data-swap]')];
 function sync(){
  hosts.forEach(draw);
  for(const b of toggles)b.setAttribute('aria-pressed',String(byId(b.dataset.toggle).checked));
  for(const b of swaps)b.setAttribute('aria-pressed',String(byId(b.dataset.swap).value===b.dataset.on));
 }
 for(const b of toggles)b.addEventListener('click',()=>byId(b.dataset.toggle).click());
 for(const b of swaps)b.addEventListener('click',()=>{const s=byId(b.dataset.swap);choose(s,s.value===b.dataset.on?b.dataset.off:b.dataset.on);});
 // Any tap or change may have moved a value, so mirror again once the screen has finished reacting.
 for(const type of ['click','change'])document.addEventListener(type,()=>setTimeout(sync,0));
 sync();
 return {sync};
}
// A row of tabs that shows one panel at a time.
export function connectTabs(tabs,panels,key){
 const open=id=>{for(const t of tabs)t.setAttribute('aria-pressed',String(t.dataset[key+'Tab']===id));for(const p of panels)p.hidden=p.dataset[key+'Panel']!==id;};
 for(const t of tabs)t.addEventListener('click',()=>open(t.dataset[key+'Tab']));
 return {open};
}
