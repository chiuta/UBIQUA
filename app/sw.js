// Doar aplicația și bibliotecile; fluxurile și datele live nu se păstrează.
const C='ubiqua-v14';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./index.html','./manifest.webmanifest','./icon-192.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ubiqua-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),mine=u.origin===location.origin&&/(\/|index\.html|manifest\.webmanifest|icon-\d+\.png)$/.test(u.pathname),lib=/\/(leaflet|hls\.js|satellite\.js)[\/@]/.test(u.pathname);
 if(e.request.method!=='GET'||!(mine||lib))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
