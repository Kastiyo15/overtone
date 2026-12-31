const scope=self.registration.scope;
const prefix='myspace-app:'+APP_ID+':'+scope+':';
const cacheName=prefix+RELEASE;
const paths=new Set(FILES.map(f=>new URL(f,scope).href));
paths.add(scope);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    // Cache the complete public shell. A failed install never retires the current release.
    await cache.addAll(FILES.map(f=>new Request(new URL(f,scope),{cache:'reload',credentials:'same-origin'})));
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.headers.has('Authorization')||!paths.has(request.url))return;
  const url=request.url===scope?new URL('index.html',scope).href:request.url;
  // Release-consistent cache-first shell; unknown/private paths never get cached or served by us.
  event.respondWith((async()=>{const cache=await caches.open(cacheName);const response=await cache.match(url);return response||fetch(request);})());
});
