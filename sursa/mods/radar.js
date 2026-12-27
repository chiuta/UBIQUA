/* 🌧 Radar de precipitații pe hartă: RainViewer (radar, ultimele 2 ore; uz personal și educativ) sau NASA GIBS IMERG (estimare din satelit) */
const radar_RV='https://api.rainviewer.com/public/weather-maps.json';
const radar_GIBS='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
const radar_LAYER='IMERG_Precipitation_Rate_30min';
const radar_N=13,radar_OP=.7;
/* RainViewer admite 100 de cereri pe minut de la o adresă IP; rămânem sub limită */
const radar_MAX=90,radar_hits=[],radar_seen=new Set();
const radar_free=(n,now=Date.now())=>{while(radar_hits.length&&radar_hits[0]<=now-60000)radar_hits.shift();return radar_hits.length+n<=radar_MAX};
const radar_SRC={
 rv:{btn:'📡 Radar (ultimele 2 ore)',kind:'Radar',refresh:3e5,credit:['Weather data by RainViewer','https://www.rainviewer.com/'],
  warn:'⚠ Radarul arată ce s-a întâmplat în ultimele 2 ore, nu o prognoză. Cel mai nou cadru are de obicei câteva minute întârziere, iar ora este cea la care a fost generat cadrul. Unde nu există radar, harta rămâne goală chiar dacă plouă.',
  note:'RainViewer oferă datele gratuit pentru uz personal și educativ. Imaginile radar provin de la serviciile meteorologice naționale (în România: ANM).',
  leg:[['Ploaie (mm/h, orientativ)',[['#88ddee','0,3 burniță'],['#00a3e0','0,6 slabă'],['#005588','3 moderată'],['#ffee00','6'],['#ffaa00','12 puternică'],['#ff4400','24'],['#c10000','50 torențială'],['#ffaaff','peste 100 / grindină']]],
   ['Ninsoare (intensitate)',[['#9fdfff','slabă'],['#4f8fff','moderată'],['#1f5fff','puternică']]]]},
 gibs:{btn:'🛰 Satelit global (întârziat)',kind:'Satelit',refresh:9e5,credit:['NASA GIBS · GPM IMERG','https://earthdata.nasa.gov/gibs'],
  warn:'⚠ Nu este radar și nu arată ce plouă acum: este o estimare din sateliți (NASA GPM IMERG), disponibilă cu circa 6–7 ore întârziere, cu detaliu de aproximativ 10 km.',
  note:'Imagini oferite de NASA Global Imagery Browse Services (GIBS), parte a NASA ESDIS.',
  leg:[['Ploaie (mm/h)',[['rgb(0,118,78)','0,1'],['rgb(16,173,0)','0,3'],['rgb(195,228,0)','1'],['rgb(255,115,28)','3'],['rgb(255,38,38)','6'],['rgb(231,0,0)','10'],['rgb(169,0,0)','18'],['rgb(51,0,0)','peste 50']]],
   ['Ninsoare (mm/h)',[['rgb(177,250,238)','0,1'],['rgb(118,201,230)','0,3'],['rgb(79,115,196)','1'],['rgb(74,55,219)','3'],['rgb(119,11,209)','10']]]]}};
function radar_rvFrames(j){const h=String(j?.host||'');
 if(!/^https:\/\/([a-z0-9-]+\.)*rainviewer\.com$/.test(h)||!Array.isArray(j.radar?.past))return[];
 return j.radar.past.filter(f=>Number.isFinite(f?.time)&&/^\/[\w\/.-]+$/.test(f.path)&&!f.path.includes('..')).sort((a,b)=>a.time-b.time).slice(-radar_N)
  .map(f=>({t:f.time*1000,host:h,url:`${h}${f.path}/512/{z}/{x}/{y}/2/1_1.png`}))}
/* DescribeDomains întoarce intervale „început/sfârșit/PT30M”; ultimele `drop` momente se omit, pot fi încă goale */
function radar_gibsFrames(xml,drop=2){const m=/<(?:\w+:)?Domain>([^<]*)</.exec(String(xml));if(!m)return[];
 const all=new Set();
 for(const part of m[1].split(',')){const[a,b,p]=part.trim().split('/'),from=Date.parse(a),to=Date.parse(b||a),step=6e4*(+/^PT(\d+)M$/.exec(p||'')?.[1]||30);
  if(!Number.isFinite(from)||!Number.isFinite(to))continue;
  for(let t=to,k=0;t>=from&&k<radar_N+drop;t-=step,k++)all.add(t)}
 const list=[...all].sort((x,y)=>x-y);
 return list.slice(0,Math.max(0,list.length-drop)).slice(-radar_N)
  .map(t=>({t,url:`${radar_GIBS}${radar_LAYER}/default/${new Date(t).toISOString().slice(0,19)}Z/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png`}))}
const radar_hm=t=>new Date(t).toLocaleTimeString('ro',{hour:'2-digit',minute:'2-digit'});
const radar_ago=(t,now=Date.now())=>{const m=Math.max(0,Math.round((now-t)/60000));return m<60?`acum ${m} min`:`acum ${Math.floor(m/60)} h ${m%60} min`};
function mod_radar(){start();
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const official=[link('Avertizări ANM','https://www.meteoromania.ro/'),link('Meteoalarm (Europa)','https://meteoalarm.org/')];
 if(!map){panel('🌧 Radar de precipitații',P('Harta nu s-a putut încărca (verifică internetul), așa că radarul nu poate fi desenat aici.'),
   el('div',{className:'bar exp'},link('Radar pe RainViewer','https://www.rainviewer.com/'),link('NASA Worldview','https://worldview.earthdata.nasa.gov/'),...official));return}
 let src='rv',frames=[],cur=-1,shown='',hold=0,seq=0,fetched=0,moving=false,backoff=0,gone=false,cov=null,me=null;
 let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches&&!navigator.connection?.saveData;
 const cache=new Map();
 const when=el('b'),info=el('div'),msg=el('div'),warn=P(''),legend=el('div'),note=el('small'),credit=link('',''),bdg=el('div',{className:'leaflet-bar'});
 msg.setAttribute('role','status');
 when.style.cssText='display:block;font-size:1.5rem';
 bdg.style.cssText='background:#fff;color:#101828;padding:4px 8px;font-weight:700';
 const set=(e,t)=>{if(e.textContent!==t)e.textContent=t};
 const ready=c=>!!c&&(c.ok||Date.now()-c.born>8000);
 const wait='RainViewer limitează numărul de cereri pe minut: celelalte cadre vin treptat.';
 const perFrame=()=>{const s=map.getSize(),px=src==='rv'?512:256;return(Math.ceil(s.x/px)+1)*(Math.ceil(s.y/px)+1)};
 const layer=(url,opacity,zIndex)=>{const rv=src==='rv',[name,home]=radar_SRC[src].credit;
  const l=L.tileLayer(url,{opacity,zIndex,maxZoom:19,keepBuffer:1,updateWhenZooming:false,attribution:`<a href="${home}" target="_blank" rel="noopener noreferrer">${name}</a>`,
   ...(rv?{tileSize:512,zoomOffset:-1,maxNativeZoom:8}:{maxNativeZoom:6})});
  if(rv)l.on('tileloadstart',e=>{const u=e.tile.src;if(!radar_seen.has(u)){radar_seen.add(u);radar_hits.push(Date.now())}});
  l.on('tileerror',()=>{backoff=Date.now()+60000;set(msg,'Unele bucăți de hartă meteo nu s-au încărcat (rețea sau limită de cereri).')});
  return l};
 const make=f=>{let c=cache.get(f.url);if(c)return c;
  c={l:layer(f.url,0,200),ok:false,bad:false,born:Date.now()};cache.set(f.url,c);
  c.l.on('loading',()=>{c.ok=c.bad=false;c.born=Date.now()}).on('tileerror',()=>{c.bad=true}).on('load',()=>{c.ok=true;paint()});
  c.l.addTo(xL);return c};
 const remove=u=>{xL.removeLayer(cache.get(u).l);cache.delete(u)};
 /* ora afișată se schimbă numai odată cu imaginea, ca să corespundă */
 const paint=()=>{const f=frames[cur];if(gone||!f)return;const c=cache.get(f.url),ok=ready(c),rv=src==='rv',end=rv?f.t:f.t+18e5;
  if(ok){shown=f.url;for(const[u,x]of cache){const o=u===shown?radar_OP:0;if(x.l.options.opacity!==o)x.l.setOpacity(o)}}
  const span=rv?radar_hm(f.t):`${radar_hm(f.t)}–${radar_hm(end)}`,kind=radar_SRC[src].kind;
  set(when,ok?`${kind}: ${span}`:`Se încarcă ${span}…`);
  set(info,`${new Date(f.t).toLocaleDateString('ro',{weekday:'long',day:'numeric',month:'long'})} · ${radar_ago(end)} · cadrul ${cur+1} din ${frames.length}${c?.bad?' · ⚠ posibil incomplet':''}`);
  if(ok)set(bdg,`🌧 ${kind} ${span}`)};
 const load=async()=>{const n=++seq,s=src;fetched=Date.now();
  try{let list;
   if(s==='rv')list=radar_rvFrames(await getJSON(radar_RV));
   else{const d=x=>new Date(Date.now()+x*864e5).toISOString().slice(0,10),
     r=await fetch(`${radar_GIBS}1.0.0/${radar_LAYER}/default/GoogleMapsCompatible_Level6/all/${d(-3)}--${d(1)}.xml`,{signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw Error(r.status);list=radar_gibsFrames(await r.text())}
   if(n!==seq||gone)return;
   if(!list.length)throw Error('gol');
   const at=frames[cur]?.t,last=cur<0||cur===frames.length-1;
   frames=list;
   for(const u of[...cache.keys()])if(u!==shown&&!frames.some(f=>f.url===u))remove(u);
   const i=frames.findIndex(f=>f.t>=at);cur=last||i<0?frames.length-1:i;
   msg.replaceChildren();make(frames[cur]);paint()}
  catch(e){if(n!==seq||gone)return;
   const t=e?.message==='gol'?'Sursa nu a trimis niciun cadru acum.':e?.message==='429'?'Sursa cere o pauză (prea multe cereri).':'Nu am putut încărca lista de cadre (rețea sau sursă indisponibilă).';
   msg.replaceChildren(t+(frames.length?' Rămân cadrele vechi. ':' Poți încerca și cealaltă sursă. '),B('Încearcă din nou',load));
   if(!frames.length){set(when,'Fără date');set(info,'')}}};
 const tick=()=>{if(gone||document.hidden)return;
  if(Date.now()-fetched>radar_SRC[src].refresh)return load();
  const n=frames.length;if(!n)return;
  if(playing&&!moving){
   /* preîncărcare: câte un cadru, de la cel mai nou spre cel mai vechi */
   if(Date.now()>backoff&&[...cache.values()].every(ready)){const f=[...frames].reverse().find(x=>!cache.has(x.url));
    if(f){if(src!=='rv'||radar_free(perFrame())){make(f);if(msg.textContent===wait)set(msg,'')}else set(msg,wait)}}
   if(hold>0)hold--;
   else for(let k=1;k<n;k++){const j=(cur+k)%n;if(ready(cache.get(frames[j].url))){cur=j;if(j===n-1)hold=2;break}}}
  paint()};
 const go=i=>{const n=frames.length;if(!n)return;playing=false;i=(i+n)%n;
  if(!cache.has(frames[i].url)&&src==='rv'&&!radar_free(perFrame()))set(msg,wait);
  else{cur=i;make(frames[i]);set(msg,'')}
  ui();paint()};
 const bPlay=B('',()=>{playing=!playing;hold=0;ui()});
 const bCov=B('',()=>{if(cov){xL.removeLayer(cov);cov=null}else{const h=frames[0]?.host;if(!h)return;cov=layer(`${h}/v2/coverage/0/512/{z}/{x}/{y}/0/0_0.png`,.35,199).addTo(xL)}ui()});
 const bSrc=Object.entries(radar_SRC).map(([k,v])=>{const b=B(v.btn,()=>{if(src===k)return;seq++;for(const u of[...cache.keys()])remove(u);if(cov){xL.removeLayer(cov);cov=null}
   src=k;frames=[];cur=-1;shown='';backoff=0;set(when,'Se încarcă…');set(info,'');set(bdg,'🌧 …');msg.replaceChildren();about();ui();load()});b.dataset.src=k;return b});
 const ui=()=>{set(bPlay,playing?'⏸ Pauză':'▶ Redă');when.setAttribute('aria-live',playing?'off':'polite');
  for(const b of bSrc){const on=b.dataset.src===src;b.setAttribute('aria-pressed',String(on));b.className=on?'on':''}
  bCov.hidden=src!=='rv';set(bCov,cov?'⬛ Ascunde zonele fără radar':'⬛ Arată zonele fără radar');bCov.setAttribute('aria-pressed',String(!!cov))};
 const about=()=>{const s=radar_SRC[src];warn.textContent=s.warn;note.textContent=s.note;[credit.textContent,credit.href]=s.credit;
  legend.replaceChildren(...s.leg.map(([title,items])=>{const row=el('div',{className:'bar'},...items.map(([color,t])=>{const sw=el('i');sw.style.cssText=`display:inline-block;width:1.1em;height:1.1em;vertical-align:middle;margin-right:4px;border:1px solid #8886;border-radius:3px;background:${color}`;return el('span',{},sw,t)}));
   return el('div',{},el('b',{textContent:title}),row)}))};
 const showMap=()=>{reveal($('map'));map.invalidateSize();$('map').scrollIntoView({block:'center'})};
 const bMe=B('📍 Lângă mine (GPS)',async()=>{set(msg,'Caut poziția…');const p=await whereAmI();if(gone)return;
  if(!p){set(msg,'Nu am putut afla poziția.');return}
  if(me)xL.removeLayer(me);me=L.circleMarker([p.la,p.lo],{radius:7,color:'#7c3aed',fillOpacity:.9}).addTo(xL);
  set(msg,p.gps?'Harta este centrată pe poziția ta.':`GPS indisponibil: am centrat harta pe locul ales (${p.n}).`);
  showMap();map.setView([p.la,p.lo],8)});
 /* la mutarea hărții păstrăm doar cadrul vizibil, ca să nu reîncărcăm toate cadrele deodată */
 const mv=()=>{moving=true;const keep=[shown,frames[cur]?.url];for(const u of[...cache.keys()])if(!keep.includes(u))remove(u)};
 const mvEnd=()=>{moving=false};
 const badge=L.control({position:'bottomleft'});badge.onAdd=()=>bdg;badge.addTo(map);
 onStop(()=>{gone=true;seq++;map.off('movestart zoomstart',mv).off('moveend',mvEnd);badge.remove()});
 panel('🌧 Radar de precipitații',el('div',{className:'bar exp'},...bSrc),when,info,
  el('div',{className:'bar'},B('⏮ Primul',()=>go(0)),B('◀ Înapoi',()=>go(cur-1)),bPlay,B('Înainte ▶',()=>go(cur+1)),B('Ultimul ⏭',()=>go(frames.length-1))),
  msg,warn,el('div',{className:'bar'},B('🗺 Vezi harta',showMap),bMe,bCov),legend,note,
  P('Orele sunt în fusul orar al dispozitivului. Sursa datelor meteo primește numai cererile pentru zona de hartă afișată, deci află aproximativ la ce zonă te uiți. GPS-ul este folosit numai când apeși butonul. Nu lua decizii de siguranță după această hartă.'),
  el('div',{className:'bar exp'},credit,...official));
 reveal($('map'));map.invalidateSize();
 const c=camAt(cur1());if(c)map.setView([c.la,c.lo],6);else if(map.getZoom()<5)map.setView([45.9,25],6);
 map.on('movestart zoomstart',mv).on('moveend',mvEnd);
 set(when,'Se încarcă…');set(bdg,'🌧 …');about();ui();load();
 xT.push(setInterval(tick,600))}
