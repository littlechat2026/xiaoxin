const CACHE="xiaoxin-v33";
const CORE=["./","./index.html","./style.css?v=restore-20261230-1","./app.js?v=restore-20261230-1","./manifest.json","./icon.svg"];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("xiaoxin-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==self.location.origin)return;
  const refresh=request.mode==="navigate"||/\\.(?:html|js|css)$/.test(url.pathname);
  if(refresh){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const response=await fetch(request,{cache:"no-store"});
        if(response&&response.ok)await cache.put(request,response.clone());
        return response;
      }catch(error){
        const cached=await cache.match(request)||await cache.match("./index.html");
        if(cached)return cached;
        throw error;
      }
    })());
  }else{
    event.respondWith(caches.match(request).then(cached=>cached||fetch(request)));
  }
});
