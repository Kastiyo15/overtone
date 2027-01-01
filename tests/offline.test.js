import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { APP } from '../js/config.js';
const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
function fixture(){
 const scope='https://example.test/'+APP.id+'/',handlers={},deleted=[],added=[];
 const cache={addAll:async reqs=>added.push(...reqs.map(r=>r.url)),match:async url=>({url,cached:true})};
 const prefix='myspace-app:'+APP.id+':'+scope+':';
 const ctx={URL,Request,Set,self:{registration:{scope},addEventListener:(k,f)=>handlers[k]=f,clients:{claim:async()=>{}}},caches:{open:async()=>cache,keys:async()=>[prefix+'old','stubs-old','myspace-app:other:'+scope+':old',prefix.slice(0,-1)+'other:old'],delete:async k=>deleted.push(k)},fetch:async r=>r};
 vm.runInNewContext(sw,ctx);
 async function lifecycle(name){let p;handlers[name]({waitUntil:v=>p=v});await p;}
 function fetch(url,options){let p;handlers.fetch({request:new Request(url,options),respondWith:v=>p=v});return p;}
 return {scope,prefix,added,deleted,lifecycle,fetch};
}
test('offline shell contains generated assets and relative core; activation prunes only own old release',async()=>{
 const f=fixture();await f.lifecycle('install');assert(f.added.includes(f.scope+'index.html'));assert(f.added.includes(f.scope+'app.json'));assert(f.added.includes(f.scope+'vendor/dashboard-core-1.0.0/js/index.js'));assert(f.added.every(x=>x.startsWith(f.scope)));
 await f.lifecycle('activate');assert.deepEqual(f.deleted,[f.prefix+'old']);
});
test('offline fetch handles only public exact shell URLs; leaves private and authorized requests alone',async()=>{
 const f=fixture();assert.equal((await f.fetch(f.scope)).url,f.scope+'index.html');assert.equal((await f.fetch(f.scope+'js/app.js')).cached,true);
 assert.equal(f.fetch(f.scope+'private.json'),undefined);assert.equal(f.fetch('https://example.test/stubs/index.html'),undefined);assert.equal(f.fetch(f.scope+'index.html?secret=1'),undefined);assert.equal(f.fetch(f.scope+'index.html',{headers:{Authorization:'Bearer synthetic'}}),undefined);assert.equal(f.fetch(f.scope+'index.html',{method:'POST'}),undefined);
});
test('GTR-3 theory modules are included in the public offline shell',async()=>{
 const f=fixture();await f.lifecycle('install');
 for(const name of ['index','notes','intervals','scales','chords','harmony','fretboard']){
  const url=f.scope+'js/theory/'+name+'.js';
  assert(f.added.includes(url),name+' not cached');
  assert.equal((await f.fetch(url)).cached,true);
 }
});
test('GTR-4 explorer modules and CSS are in offline shell',async()=>{
 const f=fixture();await f.lifecycle('install');
 for(const path of ['js/explorer/model.js','js/explorer/board.js','js/explorer/controller.js','css/explorer.css']){
  const url=f.scope+path;assert(f.added.includes(url),path+' not cached');assert.equal((await f.fetch(url)).cached,true);
 }
});
test('GTR-5 practice code and styling are cached offline',async()=>{
 const f=fixture();await f.lifecycle('install');
 for(const path of ['js/practice/questions.js','js/practice/session.js','js/practice/store.js','js/practice/board.js','js/practice/controller.js','css/practice.css']){
  const url=f.scope+path;assert(f.added.includes(url),path+' not cached');assert.equal((await f.fetch(url)).cached,true);
 }
});
test('GTR-6 learning assets are cached under the app scope',async()=>{
 const f=fixture();await f.lifecycle('install');
 for(const path of ['js/learning/model.js','js/learning/store.js','js/learning/controller.js','css/learning.css']){
  const url=f.scope+path;assert(f.added.includes(url),path+' not cached');assert.equal((await f.fetch(url)).cached,true);
 }
});
test('GTR-7 engagement assets are cached under the app scope',async()=>{
 const f=fixture();await f.lifecycle('install');
 for(const path of ['js/engagement/model.js','js/engagement/store.js','js/engagement/controller.js','css/engagement.css']){
  const url=f.scope+path;assert(f.added.includes(url),path+' not cached');assert.equal((await f.fetch(url)).cached,true);
 }
});
test('GTR-8 game and toolbox assets are cached offline',async()=>{
 const f=fixture();await f.lifecycle('install');
 for(const path of ['js/practice/game.js','js/toolbox/model.js','js/toolbox/store.js','js/toolbox/controller.js','css/toolbox.css']){
  const url=f.scope+path;assert(f.added.includes(url),path+' not cached');assert.equal((await f.fetch(url)).cached,true);
 }
});
test('GTR-9/10 shape, theory and guided learning assets are cached offline',async()=>{
 const f=fixture();await f.lifecycle('install');
 for(const path of ['js/theory/shapes.js','js/theory/reference.js','js/workspace/shape-model.js','js/workspace/shape-controller.js','js/workspace/reference-controller.js','js/workspace/guide.js','css/workspace.css']){
  const url=f.scope+path;assert(f.added.includes(url),path+' not cached');assert.equal((await f.fetch(url)).cached,true);
 }
});
