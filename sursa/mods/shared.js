/* Locul la care te uiți: camera din player, altfel centrul hărții apropiate, altfel cea mai apropiată cameră */
function placeNow(){const c=camAt(cur1());if(c)return c;if(map&&map.getZoom()>=8){const m=map.getCenter().wrap();return{la:m.lat,lo:m.lng,n:`Centrul hărții (${m.lat.toFixed(2)}, ${m.lng.toFixed(2)})`,c:''}}return hereCam()}
/* Locul curent: GPS (numai la cerere) sau locul ales în aplicație */
function whereAmI(){return new Promise(ok=>{const alt=()=>{const c=camAt(cur1())||(map?hereCam():null);ok(c&&Number.isFinite(+c.la)?{la:+c.la,lo:+c.lo,n:c.n,gps:false}:null)};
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
