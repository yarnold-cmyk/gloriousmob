/* Versioned shell cache. Large media is fetched on demand: no 260 MB
   installation download or unbounded Cache Storage. Internet recommended. */
const CACHE='glorious-web-6.5.1-shell';
const SHELL=['./','./index.html','./game.js','./mobile.css','./launch.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./Assets/thumbs/title.webp','./Assets/font/glorious-display.ttf'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('glorious-web-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 const inScope=new URL(r.url).pathname.startsWith(new URL(self.registration.scope).pathname);
 if(!inScope)return;
 const isShell=SHELL.some(p=>new URL(p,self.registration.scope).href===r.url);
 if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match('./index.html')));return;}
 if(isShell)e.respondWith(caches.match(r).then(cached=>cached||fetch(r)));
 // Audio, images and videos use normal HTTP/browser caching and range requests.
});
