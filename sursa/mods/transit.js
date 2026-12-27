/* 🚏 Transport public: stații apropiate și următoarele plecări.
   Orare: Transitous (MOTIS 2), fără cheie. Termeni (transitous.org/api, verificați la 26.12.2026): numai aplicații open-source necomerciale;
   din browser, identificarea se face prin Referer plus date de contact pe site; link vizibil la transitous.org/sources; fără scraping.
   De aceea: cereri doar la acțiunea utilizatorului, cache 60 s, nimic din file:// (nu are Referer).
   Unde nu există orare: stațiile din OpenStreetMap (osmNear), cu linkuri. */
const transit_API='https://api.transitous.org/api/v6/stoptimes';
const transit_CACHE=new Map();
let transit_pause=0; /* după HTTP 429 nu mai cerem 5 minute */
const transit_MODE={TRAM:['🚊','Tramvai'],BUS:['🚌','Autobuz'],TROLLEYBUS:['🚎','Troleibuz'],COACH:['🚍','Autocar'],SUBWAY:['Ⓜ️','Metrou'],
 SUBURBAN:['🚆','Tren suburban'],METRO:['🚆','Tren suburban'],RAIL:['🚆','Tren'],REGIONAL_RAIL:['🚆','Tren regional'],REGIONAL_FAST_RAIL:['🚆','Tren regional rapid'],
 LONG_DISTANCE:['🚆','Tren de lung parcurs'],HIGHSPEED_RAIL:['🚄','Tren de mare viteză'],NIGHT_RAIL:['🌙','Tren de noapte'],FERRY:['⛴️','Vapor'],AIRPLANE:['✈️','Avion'],
 CABLE_CAR:['🚋','Tramvai pe cablu'],FUNICULAR:['🚞','Funicular'],AERIAL_LIFT:['🚡','Telecabină'],AREAL_LIFT:['🚡','Telecabină'],ODM:['🚐','Transport la cerere']};
const transit_OSM=['["highway"="bus_stop"]','["railway"="tram_stop"]','["railway"~"^(station|halt)$"]','["amenity"="bus_station"]','["amenity"="ferry_terminal"]','["aerialway"="station"]'];

function transit_clean(j){const s=v=>typeof v==='string'?v:'';
 return j.stopTimes.map(x=>{const p=x?.place||{},t=Date.parse(p.departure||p.scheduledDeparture),cancel=!!(x?.cancelled||x?.tripCancelled||p.cancelled);
  if(!Number.isFinite(t)||(!cancel&&(x.pickupDropoffType==='NOT_ALLOWED'||p.pickupType==='NOT_ALLOWED')))return null;
  const geo=Number.isFinite(p.lat)&&Number.isFinite(p.lon);
  return{t,cancel,sched:Date.parse(p.scheduledDeparture),rt:x.realTime===true,mode:s(x.mode),line:s(x.displayName)||s(x.routeShortName)||s(x.tripShortName),
   head:s(x.headsign)||s(x.tripTo?.name),agency:s(x.agencyName),color:s(x.routeColor),track:s(p.track)||s(p.scheduledTrack),stop:s(p.name),id:s(p.stopId),tz:s(p.tz),la:geo?p.lat:null,lo:geo?p.lon:null}}).filter(Boolean)}
/* cache 60 s; un răspuns HTTP nereușit devine Error(cod) */
async function transit_get(params){
 const u=transit_API+'?'+new URLSearchParams({...params,withAlerts:'false',language:'ro'}),old=transit_CACHE.get(u);
 if(old&&Date.now()-old.at<6e4)return old;
 if(Date.now()<transit_pause)throw Error('429');
 const r=await fetch(u,{referrerPolicy:'strict-origin-when-cross-origin',signal:AbortSignal.timeout(20000)});
 if(r.status===429)transit_pause=Date.now()+3e5;
 if(!r.ok)throw Error(r.status);
 const j=await r.json();if(!Array.isArray(j?.stopTimes))throw Error('format');
 if(transit_CACHE.size>30)transit_CACHE.clear();
 const v={at:Date.now(),deps:transit_clean(j)};transit_CACHE.set(u,v);return v}
/* ordonate după oră, fără dubluri (aceeași cursă din două surse sau de pe două peroane) */
function transit_uniq(a){const seen=new Set();return[...a].sort((x,y)=>x.t-y.t).filter(d=>{const k=[d.line,d.head,d.t].join('|');return!seen.has(k)&&!!seen.add(k)})}
/* plecările grupate pe stații (același nume, la sub 300 m), cele mai apropiate primele */
function transit_group(deps,la,lo){const g=[];
 for(const d of deps){const n=norm(d.stop);
  let s=g.find(v=>v.n===n&&(d.la==null||v.la==null||km([v.la,v.lo],[d.la,d.lo])<0.3));
  if(!s)g.push(s={n,name:d.stop||'Stație fără nume',la:d.la,lo:d.lo,id:d.id,km:null,deps:[]});
  if(d.la!=null){const q=km([la,lo],[d.la,d.lo]);if(s.km==null||q<s.km)Object.assign(s,{km:q,la:d.la,lo:d.lo,id:d.id})}
  s.deps.push(d)}
 for(const s of g)s.deps=transit_uniq(s.deps);
 return g.sort((a,b)=>(a.km??1e9)-(b.km??1e9))}
function transit_in(t,now){const m=Math.round((t-now)/60000);return m<0?'a plecat':m===0?'acum':m<60?`în ${m} min`:`în ${Math.floor(m/60)} h ${m%60} min`}
/* ora în fusul stației, dacă e cunoscut; cu ziua, dacă nu e azi */
function transit_clock(t,tz,now){
 const f=(v,o)=>{try{return new Date(v).toLocaleString('ro',{...o,timeZone:tz||undefined})}catch{return new Date(v).toLocaleString('ro',o)}};
 const day={year:'numeric',month:'numeric',day:'numeric'},o={hour:'2-digit',minute:'2-digit'};
 if(f(t,day)!==f(now,day))o.weekday='short';return f(t,o)}
function transit_delay(d){if(d.cancel||!d.rt||!Number.isFinite(d.sched))return'';const m=Math.round((d.t-d.sched)/60000);return m>0?`întârziere ${m} min`:m<0?`cu ${-m} min mai devreme`:'la timp'}
function transit_badge(d){const e=el('b',{textContent:d.line||'•'});e.style.cssText='display:inline-block;padding:1px 7px;border-radius:5px;border:1px solid #8886';
 if(/^[0-9a-f]{6}$/i.test(d.color)){const n=parseInt(d.color,16),light=.299*(n>>16)+.587*(n>>8&255)+.114*(n&255)>140;e.style.background='#'+d.color;e.style.color=light?'#000':'#fff'}
 return e}
function transit_kind(t){return t.railway==='tram_stop'?['🚊','Tramvai']:t.station==='subway'||t.subway==='yes'?['Ⓜ️','Metrou']:/^(station|halt)$/.test(t.railway||'')?['🚆','Gară sau haltă']:t.amenity==='bus_station'?['🚌','Autogară']:t.amenity==='ferry_terminal'?['⛴️','Debarcader']:t.aerialway==='station'?['🚡','Telecabină']:t.trolleybus==='yes'?['🚎','Stație de troleibuz']:['🚌','Stație de autobuz']}
/* elementele OSM (deja sortate după distanță), unite când au același nume și tip la sub 300 m */
function transit_stops(a){const out=[];
 for(const x of a){const kind=transit_kind(x.t),name=x.t['name:ro']||x.t.name||'',web=x.t.website||x.t.url||'';
  let s=name&&out.find(v=>v.name===name&&v.kind[1]===kind[1]&&km([v.la,v.lo],[x.la,x.lo])<0.3);
  if(!s)out.push(s={name,kind,la:x.la,lo:x.lo,km:x.km,lines:new Set(),site:''});
  for(const l of String(x.t.route_ref||x.t.bus_routes||'').split(/[;,]/))if(l.trim())s.lines.add(l.trim());
  if(!s.site&&/^https:\/\//i.test(web))s.site=web}
 return out}
const transit_walk=(a,b)=>`https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${(+a.la).toFixed(4)}%2C${(+a.lo).toFixed(4)}%3B${(+b.la).toFixed(5)}%2C${(+b.lo).toFixed(5)}`;

function mod_transit(){start();
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const head=el('h3'),st=el('p',{role:'status'}),list=el('div',{className:'hamlist'}),osmBox=el('div',{className:'hamlist'}),tail=el('div',{className:'bar exp'});
 let seq=0,rows=[],last=null;
 const row=(d,now)=>{const m=transit_MODE[d.mode]||['🚏','Transport'],cd=el('b',{textContent:d.cancel?'ANULATĂ':transit_in(d.t,now)});
  const main=[transit_badge(d),' ',el('span',{textContent:m[0],title:m[1],'aria-label':m[1]}),` → ${d.head||'destinație neprecizată'} · ${transit_clock(d.t,d.tz,now)}`];
  const li=el('li',{},d.cancel?el('s',{},...main):el('span',{},...main),' · ',cd,
   el('small',{textContent:[transit_delay(d),d.rt?'🟢 timp real':'după orar',d.track?'peron '+d.track:''].filter(Boolean).join(' · ')}));
  rows.push([li,cd,d]);return li};
 const actions=(bar,name,pt,q)=>{if(pt.la==null)return;
  if(map&&xL){const mk=L.circleMarker([pt.la,pt.lo],{radius:7,color:'#16a34a'}).bindPopup(el('b',{textContent:name})).addTo(xL);
   bar.append(B('🗺 Pe hartă',()=>{map.setView([pt.la,pt.lo],17);mk.openPopup();$('map')?.scrollIntoView({block:'center'})}))}
  if(q.gps)bar.append(link('🚶 Traseu pe jos',transit_walk(q,pt)));
  bar.append(link('🌐 OpenStreetMap',`https://www.openstreetmap.org/?mlat=${pt.la.toFixed(5)}&mlon=${pt.lo.toFixed(5)}#map=18/${pt.la.toFixed(5)}/${pt.lo.toFixed(5)}`))};
 const card=(s,q)=>{const ul=el('ul'),bar=el('div',{className:'bar exp'});
  const fill=a=>{const now=Date.now();ul.replaceChildren(...a.map(d=>row(d,now)))};
  fill(s.deps.slice(0,4));
  if(s.id){let busy=false;const more=B('🕑 Mai multe plecări',async()=>{if(busy)return;busy=true;more.textContent='Încarc…';
    try{const a=transit_uniq((await transit_get({stopId:s.id,n:'25'})).deps.filter(d=>d.t>Date.now()-6e4));
     if(a.length)fill(a);more.textContent=a.length?'🔄 Actualizează stația':'Nu sunt alte plecări'}
    catch(e){more.textContent=e.message==='429'?'Limită atinsă; încearcă peste 5 minute':'Nu am reușit. Încearcă din nou'}
    busy=false});bar.append(more)}
  actions(bar,s.name,s,q);
  const ops=[...new Set(s.deps.map(d=>d.agency).filter(Boolean))].join(', ');
  return el('article',{},el('b',{textContent:'🚏 '+s.name}),el('small',{textContent:[s.km==null?'':kmText(s.km),ops].filter(Boolean).join(' · ')}),ul,bar)};
 const osmCard=(x,q)=>{const name=x.name||x.kind[1]+' (fără nume)',bar=el('div',{className:'bar exp'});
  actions(bar,name,x,q);if(x.site)bar.append(link('ℹ️ Site',x.site));
  return el('article',{},el('b',{textContent:x.kind[0]+' '+name}),el('small',{textContent:[x.kind[1],kmText(x.km),x.lines.size?'linii: '+[...x.lines].join(', '):''].filter(Boolean).join(' · ')}),bar)};
 const osm=async(q,my,why)=>{const alive=()=>my===seq&&osmBox.isConnected;
  if(why)st.textContent=why+' Arăt stațiile din OpenStreetMap, fără orar.';
  osmBox.replaceChildren(P('Caut stațiile în OpenStreetMap…'));
  try{let r=1000,a=await osmNear(q.la,q.lo,r,transit_OSM);if(!alive())return;
   if(!a.length){r=5000;a=await osmNear(q.la,q.lo,r,transit_OSM);if(!alive())return}
   const s=transit_stops(a).slice(0,25);
   if(!s.length)return osmBox.replaceChildren(P(`OpenStreetMap nu are stații în raza de ${kmText(r/1000)}. Alege alt loc.`));
   osmBox.replaceChildren(el('h3',{textContent:`Stații din OpenStreetMap, în raza de ${kmText(r/1000)} (fără orar)`}),...s.map(x=>osmCard(x,q)))}
  catch{if(alive())osmBox.replaceChildren(P('Nu am putut încărca stațiile din OpenStreetMap (rețea sau sursă indisponibilă).'),B('Încearcă din nou',()=>osm(q,my,'')))}};
 const run=async q=>{const my=++seq,alive=()=>my===seq&&list.isConnected;
  last=q;rows=[];list.replaceChildren();osmBox.replaceChildren();tail.replaceChildren();xL?.clearLayers();head.textContent=q.n||'Locul ales';
  if(map&&xL)L.circleMarker([q.la,q.lo],{radius:5,color:'#2563eb',fillOpacity:1}).addTo(xL);
  if(!/^https?:$/.test(location.protocol))return osm(q,my,'Orarele apar numai în versiunea web: Transitous cere ca aplicația să se identifice.');
  st.textContent='Caut plecările…';
  try{let deps=[],r=0;
   for(const radius of[700,2500]){r=radius;
    try{deps=(await transit_get({center:`${q.la.toFixed(3)},${q.lo.toFixed(3)}`,radius:String(r),exactRadius:'true',n:'80'})).deps.filter(d=>d.t>Date.now()-6e4)}
    catch(e){if(e.message!=='404')throw e;deps=[]}
    if(!alive())return;if(deps.length)break}
   if(!deps.length)return osm(q,my,'Transitous nu are plecări aici (probabil nu există date publice pentru zonă).');
   const g=transit_group(deps,q.la,q.lo).slice(0,10);
   st.textContent=`${g.length===1?'O stație':g.length+' stații'} cu plecări, în raza de ${kmText(r/1000)}. Actualizat la ${new Date().toLocaleTimeString('ro',{hour:'2-digit',minute:'2-digit'})}. Ore în ${deps[0].tz?'fusul orar al stației':'fusul orar al dispozitivului'}.`;
   list.replaceChildren(...g.map(s=>card(s,q)));
   tail.replaceChildren(B('🔎 Toate stațiile din zonă (OpenStreetMap)',()=>osm(q,my,'')))}
  catch(e){if(alive())osm(q,my,e.message==='429'?'Limita de cereri Transitous a fost atinsă; încearcă peste 5 minute.':'Nu am primit orare de la Transitous (rețea, serviciu indisponibil sau zonă fără date).')}};
 const fromGPS=async()=>{const my=++seq;st.textContent='Cer poziția…';
  const p=await whereAmI();if(my!==seq||!list.isConnected)return;
  if(!p){st.textContent='Nu am putut afla nicio poziție. Alege un loc din catalog sau de pe hartă.';return}
  run({la:p.la,lo:p.lo,gps:p.gps,n:p.gps?'Poziția ta'+(p.acc?` (precizie circa ${Math.round(p.acc)} m)`:''):`GPS indisponibil. Loc ales: ${p.n}`})};
 const fromPlace=()=>{const c=hereCam();
  if(!c||!Number.isFinite(+c.la)||!Number.isFinite(+c.lo)){st.textContent='Locul ales nu are coordonate. Alege alt loc.';return}
  run({la:+c.la,lo:+c.lo,n:c.n})};
 panel('🚏 Transport public',P('Stațiile din apropiere și următoarele plecări.'),
  el('div',{className:'bar exp'},B('📍 Lângă mine (GPS)',fromGPS),B('📷 Locul ales',fromPlace),
   ...(map?[B('🗺 Centrul hărții',()=>{const c=map.getCenter().wrap();run({la:c.lat,lo:c.lng,n:'Centrul hărții'})})]:[]),
   B('🔄 Reîmprospătează',()=>last?run(last):fromPlace())),
  el('small',{textContent:'GPS-ul este citit numai când apeși „Lângă mine”. Coordonatele locului căutat, rotunjite la circa 100 m, sunt trimise la Transitous și, pentru lista de stații fără orar, la OpenStreetMap (Overpass). „Traseu pe jos” trimite punctul de plecare la openstreetmap.org, doar dacă îl deschizi.'}),
  head,st,list,osmBox,tail,
  P('⏱ Orele sunt orientative și pot diferi: întârzieri, devieri, curse anulate sau date neactualizate. „Timp real” vine din datele operatorului; „după orar” este ora planificată. Verifică afișajul din stație sau operatorul.'),
  P('Acoperire: orele apar numai unde operatorii publică date preluate de Transitous, în multe orașe din lume, dar nu peste tot. În România, lista surselor (consultată în decembrie 2026) cuprinde, între altele, București–Ilfov (STB, metrou), Cluj-Napoca, Iași, Timișoara, Brașov, Constanța, Craiova, Sibiu, Oradea și trenurile de călători. În rest, doar stațiile din OpenStreetMap, care pot fi și ele incomplete.'),
  el('div',{className:'bar exp'},link('Orare: Transitous (surse și licențe)','https://transitous.org/sources/'),link('Stații și hartă: © contribuitorii OpenStreetMap (ODbL)','https://www.openstreetmap.org/copyright'),link('Contact UBIQUA','https://github.com/chiuta/UBIQUA/issues')));
 xT.push(setInterval(()=>{const now=Date.now();rows=rows.filter(x=>x[0].isConnected);
  for(const[li,cd,d]of rows){if(!d.cancel)cd.textContent=transit_in(d.t,now);li.hidden=d.t<now-6e4}},15000));
 fromPlace()}
