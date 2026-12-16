/* Sealfall offline cache for the web app (not used inside the Android app).
   Pages: network first, saved copy when offline. Pictures, fonts and the rest: saved copy first, refreshed in the background. */
const CACHE='sealfall-v46';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==CACHE&&k.startsWith('sealfall-'))await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
  const page=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html');
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),hit=await c.match(r,{ignoreSearch:page});
    const net=fetch(r).then(x=>{if(x.status===200)c.put(r,x.clone());return x;});
    if(page){try{return await net;}catch(err){if(hit)return hit;throw err;}}
    if(hit){net.catch(()=>{});return hit;}
    return net;
  })());
});
