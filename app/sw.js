// Doar aplicația și bibliotecile; fluxurile și datele live nu se păstrează.
const C='ubiqua-v54';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./index.html','./manifest.webmanifest','./icon-192.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ubiqua-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),mine=u.origin===location.origin&&/(\/|index\.html|manifest\.webmanifest|icon-\d+\.png)$/.test(u.pathname),lib=/\/(leaflet|hls\.js|satellite\.js)[\/@]/.test(u.pathname);
 if(e.request.method!=='GET'||!(mine||lib))return;
 const box=caches.open(C),hit=box.then(async c=>await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?c.match('./index.html'):undefined));
 const net=()=>fetch(mine?e.request.url:e.request,mine?{cache:'no-cache'}:undefined).then(async r=>{if(r.ok){const c=await box,old=await c.match(e.request),tag=r.headers.get('etag');if(!tag||old?.headers.get('etag')!==tag){const copy=r.clone();e.waitUntil(c.put(e.request,copy).catch(()=>{}))}}return r});
 const fresh=hit.then(h=>h&&lib?h:net());e.waitUntil(fresh.catch(()=>{}));
 const late=new Promise(ok=>setTimeout(()=>ok(hit),5000)).then(h=>h||fresh);
 e.respondWith((lib?hit.then(h=>h||fresh):Promise.race([fresh.then(r=>r.ok?r:hit.then(h=>h||r)),late]).catch(()=>hit)).then(r=>r||Response.error()))});
