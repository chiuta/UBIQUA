/* Wikimedia și Wikidata refuză rafalele (429): cel mult două cereri o dată pe fiecare gazdă și reîncercare după pauza cerută */
(()=>{const nativ=window.fetch,busy={},wait={},RX=/^https:\/\/([a-z0-9-]+\.)*(wikimedia|wikipedia|wikidata|wikisource|wikivoyage|wikibooks|wikiversity|wiktionary)\.org\//;
 const pauza=(ms,sig)=>new Promise((ok,no)=>{if(sig&&sig.aborted)return no(sig.reason||new DOMException('aborted','AbortError'));const t=setTimeout(ok,ms);sig&&sig.addEventListener('abort',()=>{clearTimeout(t);no(sig.reason||new DOMException('aborted','AbortError'))},{once:true})});
 window.fetch=async function(u,o){if(typeof u!=='string'||!RX.test(u)||o&&o.method&&o.method!=='GET')return nativ.call(window,u,o);
  const h=u.split('/')[2],sig=o&&o.signal;while((busy[h]||0)>=2)await new Promise(ok=>(wait[h]||(wait[h]=[])).push(ok));busy[h]=(busy[h]||0)+1;
  try{for(let n=0;;n++){if(sig&&sig.aborted)throw sig.reason||new DOMException('aborted','AbortError');const r=await nativ.call(window,u,o);if(r.status!==429&&r.status!==503||n>=2)return r;
    const s=+r.headers.get('retry-after');if(s>8)return r;await pauza((s||1.5*(n+1))*1000,sig)}}
  finally{busy[h]--;const next=wait[h]&&wait[h].shift();next&&next()}}})();
/* Locul la care te uiți: camera din player, altfel centrul hărții apropiate, altfel cea mai apropiată cameră */
function placeNow(){const c=camSel();if(c)return c;if(map&&map.getZoom()>=8&&(!SEL||inSel(map.getCenter().wrap()))){const m=map.getCenter().wrap();return{la:m.lat,lo:m.lng,n:`Centrul hărții (${m.lat.toFixed(2)}, ${m.lng.toFixed(2)})`,c:''}}return hereCam()}
/* Locul curent: GPS (numai la cerere) sau locul ales în aplicație */
function whereAmI(){return new Promise(ok=>{const alt=()=>{const c=camSel()||(map?hereCam():null);ok(c&&Number.isFinite(+c.la)?{la:+c.la,lo:+c.lo,n:c.n,gps:false}:null)};
 if(!navigator.geolocation)return alt();
 navigator.geolocation.getCurrentPosition(p=>ok({la:p.coords.latitude,lo:p.coords.longitude,acc:p.coords.accuracy,n:'Poziția ta',gps:true}),alt,{enableHighAccuracy:true,timeout:8000,maximumAge:60000})})}
/* Puncte din OpenStreetMap (Overpass), sortate după distanță; spre server pleacă poziția rotunjită la circa 100 m */
const OSM_CACHE=new Map(),OSM_URLS=['https://overpass.private.coffee/api/interpreter'];
async function osmNear(la,lo,radius,filters){
 const a=(+la).toFixed(3),o=(+lo).toFixed(3),q=`[out:json][timeout:25];(${filters.map(f=>`nwr${f}(around:${Math.round(radius)},${a},${o});`).join('')});out center tags 600;`;
 let j=OSM_CACHE.get(q);
 if(!j||Date.now()-j.at>3e5){let err;for(const u of OSM_URLS){try{const r=await fetch(u,{method:'POST',body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(r.status);const d=await r.json();if(/runtime error/i.test(d.remark||''))throw Error('504');j={at:Date.now(),el:d.elements||[]};break}catch(e){err=e;j=null}}if(!j)throw err;OSM_CACHE.set(q,j)}
 return j.el.map(e=>{const y=e.lat??e.center?.lat,x=e.lon??e.center?.lon;return y==null?null:{la:y,lo:x,t:e.tags||{},km:km([+la,+lo],[y,x])}}).filter(Boolean).sort((m,n)=>m.km-n.km)}
const kmText=d=>d<1?`${Math.round(d*1000)} m`:`${d.toFixed(1)} km`;
const dirURL=(from,to)=>`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${(+from.la).toFixed(5)}%2C${(+from.lo).toFixed(5)}%3B${(+to.la).toFixed(5)}%2C${(+to.lo).toFixed(5)}`;

/* Sărbători legale. România: calculate local (Codul muncii, art. 139; Paștele ortodox după algoritmul Meeus).
   Alte țări: OpenHolidays (date ODbL); țările pe care nu le acoperă rămân fără listă. */
function ubqRoHol(y){const d=(y%19*19+15)%30,e=(2*(y%4)+4*(y%7)-d+34)%7,m=Math.floor((d+e+114)/31),z=(d+e+114)%31+1,paste=Date.UTC(y,m-1,z+13);
 const iso=t=>new Date(t).toISOString().slice(0,10),zi=(mm,dd)=>iso(Date.UTC(y,mm-1,dd)),rel=n=>iso(paste+n*864e5);
 return[[zi(1,1),'Anul Nou'],[zi(1,2),'A doua zi de Anul Nou'],[zi(1,6),'Boboteaza'],[zi(1,7),'Sfântul Ioan Botezătorul'],[zi(1,24),'Ziua Unirii Principatelor Române'],
  [rel(-2),'Vinerea Mare'],[rel(0),'Paștele'],[rel(1),'A doua zi de Paște'],[zi(5,1),'Ziua Muncii'],[zi(6,1),'Ziua Copilului'],[rel(49),'Rusaliile'],[rel(50),'A doua zi de Rusalii'],
  [zi(8,15),'Adormirea Maicii Domnului'],[zi(11,30),'Sfântul Andrei'],[zi(12,1),'Ziua Națională a României'],[zi(12,25),'Crăciunul'],[zi(12,26),'A doua zi de Crăciun']]
  .map(([d,n])=>({cc:'RO',d,n,src:'Codul muncii, art. 139 (calculat în aplicație)',u:'https://legislatie.just.ro/'})).sort((a,b)=>a.d<b.d?-1:1)}
async function ubqHol(cc,y){if(cc==='RO')return ubqRoHol(y);
 const r=await fetch(`https://openholidaysapi.org/PublicHolidays?countryIsoCode=${encodeURIComponent(cc)}&languageIsoCode=${cc==='MD'?'RO':'EN'}&validFrom=${y}-01-01&validTo=${y}-12-31`,{signal:AbortSignal.timeout(25000)});
 if(r.status===400||r.status===404)return[];if(!r.ok)throw Error(r.status);
 return(await r.json()).map(h=>({cc,d:h.startDate,e:h.endDate>h.startDate?h.endDate:'',n:h.name&&h.name[0]?h.name[0].text:'Sărbătoare',r:h.nationwide===false?(h.subdivisions||[]).map(x=>x.shortName||x.code).join(', '):'',src:'OpenHolidays API (ODbL)',u:'https://www.openholidaysapi.org/'})).sort((a,b)=>a.d<b.d?-1:1)}
