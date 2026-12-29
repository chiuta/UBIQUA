// Doar aplicația și bibliotecile; fluxurile și datele live nu se păstrează.
// Fără async/await, „?.” și ignoreSearch: televizoarele din 2018–2021 au motoare mai vechi.
const C='ubiqua-v100';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./index.html','./manifest.webmanifest','./icon-192.png'].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ubiqua-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),mine=u.origin===location.origin&&/(\/|index\.html|manifest\.webmanifest|icon-\d+\.png)$/.test(u.pathname),lib=/\/(leaflet|hls\.js|fflate|satellite\.js)[\/@]/.test(u.pathname);
 if(e.request.method!=='GET'||!(mine||lib))return;
 const key=mine?u.origin+u.pathname:e.request,box=caches.open(C),hit=box.then(c=>c.match(key).then(m=>m||(e.request.mode==='navigate'?c.match('./index.html'):undefined)));
 const keep=r=>box.then(c=>c.match(key).then(old=>{const tag=r.headers.get('etag');if(!tag||!old||old.headers.get('etag')!==tag){const p=c.put(key,r.clone()).catch(()=>{});try{e.waitUntil(p)}catch(x){}}return r}));
 const net=()=>fetch(mine?e.request.url:e.request,mine?{cache:'no-cache'}:undefined).then(r=>r.ok?keep(r):r);
 const fresh=hit.then(h=>h&&lib?h:net());e.waitUntil(fresh.catch(()=>{}));
 const late=new Promise(ok=>setTimeout(()=>ok(hit),5000)).then(h=>h||fresh);
 e.respondWith((lib?hit.then(h=>h||fresh):Promise.race([fresh.then(r=>r.ok?r:hit.then(h=>h||r)),late]).catch(()=>hit)).then(r=>r||Response.error()))});
