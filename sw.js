const CACHE="xiaoxin-v13";
self.addEventListener("install",event=>{
  event.waitUntil(
    caches.open(CACHE)
      .then(cache=>cache.addAll(["./","./index.html","./style.css","./app.js","./manifest.json","./icon.svg"]))
      .then(()=>self.skipWaiting())
  );
});
self.addEventListener("activate",event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key.startsWith("xiaoxin-")&&key!==CACHE).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  const url=new URL(request.url);
  // Only cache same-origin GET requests. Never pass POST or API requests to Cache.match.
  if(request.method!=="GET" || url.origin!==self.location.origin) return;
  event.respondWith(
    caches.match(request).then(cached=>cached || fetch(request))
  );
});
