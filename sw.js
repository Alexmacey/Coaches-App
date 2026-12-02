// Offline support.
// The app page itself: get the newest version from the network first (skipping the browser's HTTP cache),
// and fall back to the saved copy when offline or when the network takes longer than 4 seconds.
// Everything else (icons, fonts): serve the saved copy right away and refresh it in the background.
const CACHE='coaches-app-v2';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const isPage=req.mode==='navigate'||/\/(index\.html)?$/.test(new URL(req.url).pathname);
  if(isPage){
    e.respondWith(caches.open(CACHE).then(async c=>{
      const saved=await c.match(req,{ignoreSearch:true})||await c.match('./index.html');
      const net=fetch(req,{cache:'no-store'}).then(r=>{if(r&&r.ok)c.put(req,r.clone());return r});
      const timeout=new Promise(res=>setTimeout(()=>res(null),4000));
      try{const r=await Promise.race([net,saved?timeout:new Promise(()=>{})]);if(r)return r}catch(err){}
      return saved||net;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(req,{ignoreSearch:true});
    const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(()=>hit);
    return hit||net;
  }));
});
