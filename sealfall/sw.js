/* Sealfall offline cache for the web app (not used inside the Android app).
   Pages: network first, saved copy when offline. Pictures, fonts and the rest: saved copy first; a new cache name brings new files. */
const CACHE='sealfall-v60';
const CORE=['./','manifest.webmanifest','art/index.json','fonts/Merienda.woff2','fonts/SealfallInk.woff2',...['title_l.svg','title.svg','mark_1.svg','mark_2.svg','mark_3.svg','b1_r.webp','b2_k.webp','blot_k.webp','drop.webp','set_1.webp','set_2.webp','coin.webp','fade.webp','sidefade.webp'].map(x=>'ui/'+x)];
const keep=async(l,k=4)=>{const c=await caches.open(CACHE),q=[...l];await Promise.all(Array.from({length:k},async()=>{for(let u;(u=q.shift());)try{if(!await c.match(u)){const x=await fetch(u,{cache:'no-cache'});if(x.status===200)await c.put(u,x);}}catch(e){}}));};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(keep(CORE,6).then(async()=>{if(!await (await caches.open(CACHE)).match('./'))throw new Error('the page was not saved');}));});
self.addEventListener('message',e=>{const l=e.data&&e.data.keep;if(Array.isArray(l))e.waitUntil(keep(l.filter(u=>typeof u==='string'&&!/^[a-z]+:|^\/\//i.test(u))));});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==CACHE&&k.startsWith('sealfall-'))await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
  const page=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html');
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),hit=await c.match(r,{ignoreSearch:page})||(page&&!u.pathname.endsWith('/get.html')?await c.match('./'):undefined);
    if(hit&&!page)return hit;
    const net=fetch(r,page?undefined:{cache:'no-cache'}).then(x=>{if(x.status===200)c.put(r,x.clone());return x;});
    try{return await net;}catch(err){if(hit)return hit;throw err;}
  })());
});
