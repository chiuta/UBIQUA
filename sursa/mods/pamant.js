/* SPDX-License-Identifier: Apache-2.0
   Pământul viu: vulcani, râuri și inundații, maree și ocean, gheață, climă și calitatea apei, din date deschise, fără cheie.
   USGS și NOAA (domeniu public), JMA (Public Data License 1.0), GeoNet (CC BY 3.0 NZ), NASA GIBS și POWER (liber, cu menționare),
   IOOS (redistribuire liberă), Environment Agency (OGL v3), PEGELONLINE (DL-DE Zero 2.0), Hub'Eau (Licence Ouverte 2.0),
   Open-Meteo (CC BY 4.0), Wikidata (CC0), Wikimedia Commons (licență pe fiecare fișier). Atlasul are deja listele statice. */
const pamant_CSS='.pamant-chart{display:block;width:100%;height:150px;margin:6px 0;background:rgba(128,128,128,.12);border-radius:6px}.pamant-x{margin:8px 0}';
const pamant_MEM=new Map(),pamant_PIC=new Map();
let pamant_BOX=null;
/* ---------- unelte ---------- */
/* cereri cu cache în memorie (minute); una eșuată nu se păstrează */
function pamant_get(u,min=10,opt){const h=pamant_MEM.get(u);if(h&&Date.now()-h.t<min*6e4)return h.p;
 /* serverul de vulcani USGS răspunde uneori cu 522: încă o încercare */
 const p=hub_json(u,opt).catch(e=>{if(u.startsWith('https://volcanoes.usgs.gov/'))return hub_json(u,opt);throw e});pamant_MEM.set(u,{t:Date.now(),p});p.catch(()=>pamant_MEM.delete(u));return p}
const pamant_slow=()=>({signal:AbortSignal.timeout(50000)});
const pamant_nr=(v,d=1)=>v==null||v===''||!isFinite(v)?'—':(+v).toLocaleString('ro-RO',{maximumFractionDigits:d});
const pamant_zi=t=>{const x=new Date(t);return isNaN(x)?'':x.toLocaleString('ro-RO',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const pamant_data=s=>new Date(s+'T12:00:00Z').toLocaleDateString('ro-RO',{day:'numeric',month:'long',year:'numeric'});
const pamant_ymd=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
async function pamant_pool(a,f,n=4){let i=0;const r=[];const w=async()=>{while(i<a.length){const k=i++;r[k]=await f(a[k]).catch(()=>null)}};
 await Promise.all(Array.from({length:Math.min(n,a.length)},w));return r}
function pamant_loc(){const p=placeNow(),la=p?+p.la:NaN,lo=p?+p.lo:NaN;return isFinite(la)&&isFinite(lo)&&(la||lo)?{la,lo,n:p.n||'locul ales'}:{la:44.43,lo:26.1,n:'București'}}
const pamant_km=(x,p)=>hav(p.la,p.lo,x.la,x.lo);
const pamant_page=(l,page,n=24)=>({items:l.slice(page*n,(page+1)*n),more:l.length>(page+1)*n});
const pamant_has=(q,...s)=>!q||norm(s.join(' ')).includes(norm(q));
const pamant_trimite=s=>`Coordonatele locului ales (${s.n}) pleacă spre `;
/* grafic simplu (linie) din perechi [etichetă, valoare] */
function pamant_chart(pts,unit,dec=1){const v=pts.filter(p=>p[1]!=null&&isFinite(p[1]));if(v.length<2)return P('Prea puține valori pentru un grafic.');
 const ys=v.map(p=>+p[1]),a=Math.min(...ys),b=Math.max(...ys),NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg'),l=document.createElementNS(NS,'polyline');
 const set=(e,o)=>{for(const k in o)e.setAttribute(k,o[k])};
 set(s,{viewBox:'0 0 600 150',preserveAspectRatio:'none',class:'pamant-chart',role:'img','aria-label':`Grafic de la ${pamant_nr(a,dec)} la ${pamant_nr(b,dec)} ${unit}`});
 set(l,{points:ys.map((y,i)=>(i*600/(ys.length-1)).toFixed(1)+','+(144-(y-a)/((b-a)||1)*138).toFixed(1)).join(' '),fill:'none',stroke:'#ffb703','stroke-width':'2.5','vector-effect':'non-scaling-stroke'});
 s.appendChild(l);return el('div',{},s,el('small',{textContent:`${v[0][0]} → ${v[v.length-1][0]} · minim ${pamant_nr(a,dec)} ${unit} · maxim ${pamant_nr(b,dec)} ${unit}`}))}
/* buton pe fișă care adaugă în detaliu un grafic, un rezumat etc. */
const pamant_act=(t,f)=>[t,async()=>{const d=pamant_BOX&&pamant_BOX.querySelector('.hub-detail');if(!d)return;
 let w=d.querySelector('.pamant-x');if(!w){w=el('div',{className:'pamant-x'});d.appendChild(w)}w.replaceChildren(P('Încarc…'));
 try{const k=await f();w.replaceChildren(...k)}catch{w.replaceChildren(P('Nu am putut încărca datele acum.'))}w.scrollIntoView({block:'nearest'})}];
/* hărți NASA GIBS (imagini gata desenate) */
const pamant_gibs=(layers,box,time,w,h,ep=4326,extra='')=>`https://gibs.earthdata.nasa.gov/wms/epsg${ep}/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG:${ep}&STYLES=&FORMAT=image/jpeg&LAYERS=${layers}&BBOX=${box}&WIDTH=${w}&HEIGHT=${h}&TIME=${time}${extra}`;
const pamant_sat=(la,lo,w=400,h=260)=>pamant_gibs('VIIRS_NOAA20_CorrectedReflectance_TrueColor,Coastlines_15m',[la-.45,Math.max(-180,lo-.7),la+.45,Math.min(180,lo+.7)].map(v=>v.toFixed(3)).join(','),pamant_ymd(1),w,h);
const pamant_SATL='Imagine din satelit de ieri: NASA GIBS (VIIRS)';
const pamant_leg=n=>pamant_act('🎨 Legenda culorilor',async()=>[el('img',{src:`https://gibs.earthdata.nasa.gov/legends/${n}.png`,alt:'Legenda culorilor'})]);

/* ---------- 🌋 vulcani ---------- */
const pamant_HANS='https://volcanoes.usgs.gov/hans-public/api/';
const pamant_NIVEL={NORMAL:'normal',ADVISORY:'atenție',WATCH:'veghe',WARNING:'avertizare'};
const pamant_COD={GREEN:'verde',YELLOW:'galben',ORANGE:'portocaliu',RED:'roșu'};
const pamant_utc=s=>String(s||'').replace(' ','T')+'Z';
async function pamant_alerts(){
 const l=await pamant_get(pamant_HANS+'volcano/getElevatedVolcanoes',10),rank={WARNING:0,WATCH:1,ADVISORY:2};
 const items=await pamant_pool(l.slice().sort((a,b)=>(rank[a.alert_level]??9)-(rank[b.alert_level]??9)),async v=>{
  const n=await pamant_get(v.notice_data,30).catch(()=>null),s=((n&&n.notice_sections)||[]).find(x=>x.vnum===v.vnum)||{},la=+s.lat,lo=+s.lng,ok=!!s.lat&&isFinite(la)&&isFinite(lo);
  const d=[s.synopsis,s.summary].map(x=>hub_text(x||'')).filter(Boolean).join('\n\n');
  return{t:`${v.volcano_name}: ${pamant_NIVEL[v.alert_level]||v.alert_level}`,s:`Cod pentru aviație: ${pamant_COD[v.color_code]||v.color_code} · buletin din ${pamant_zi(pamant_utc(v.sent_utc))}`,
   d:d?'Din buletin (în engleză):\n'+d:'',ic:'🌋',img:ok?pamant_sat(la,lo):'',big:ok?pamant_sat(la,lo,800,520):'',la:ok?la:null,lo:ok?lo:null,
   href:v.notice_url,hrefText:'📄 Buletinul USGS',lic:'USGS (domeniu public)'+(ok?' · '+pamant_SATL:''),
   actions:v.vnum==='332010'?[pamant_act('📷 Camera live',async()=>[el('img',{src:pamant_camSrc('V1cam'),alt:'Camera V1 la Kīlauea'})])]:[]}});
 return{items,note:items.length?'Vulcani din SUA cu nivel de alertă peste normal.':'Acum nu există alerte peste nivelul normal.'}}
const pamant_JMA='https://www.jma.go.jp/bosai/volcano/';
const pamant_JML={11:'nivel 1, fii atent',12:'nivel 2: nu te apropia de crater',13:'nivel 3: nu urca pe munte',14:'nivel 4: pregătiri de evacuare',15:'nivel 5: evacuare',21:'fii atent',22:'pericol lângă crater',23:'pericol pe munte',31:'atenție pe mare',36:'avertizare pe mare în jur'};
const pamant_JMO=['15','14','13','23','22','12','36','31','11','21'];
const pamant_JMC={'継続':'menținut','引上げ':'ridicat','引下げ':'coborât','発表':'emis','切替':'modificat','解除':'anulat'};
async function pamant_japan(){
 const [w,l]=await Promise.all([pamant_get(pamant_JMA+'data/warning.json',15),pamant_get(pamant_JMA+'const/volcano_list.json',1440)]);
 const by=new Map(l.map(v=>[v.code,v])),rows=[];
 for(const r of w){const vi=(r.volcanoInfos||[])[0];for(const it of vi&&vi.items||[])for(const a of it.areas||[])rows.push({c:it.code,cond:it.condition,at:r.reportDatetime,a,v:by.get(a.code)||{}})}
 rows.sort((a,b)=>(pamant_JMO.indexOf(a.c)+99)%99-(pamant_JMO.indexOf(b.c)+99)%99);
 return{note:'Avertizările în vigoare ale Agenției Meteorologice a Japoniei.',items:rows.map(r=>{const ll=r.v.latlon||[],la=+ll[0],lo=+ll[1],ok=!!ll[0];
  return{t:`${r.v.name_en||r.a.name}: ${pamant_JML[r.c]||'avertizare'}`,s:`${pamant_JMC[r.cond]||'în vigoare'} · din ${pamant_zi(r.at)}`,d:'Nume japonez: '+r.a.name,ic:'🌋',
   img:ok?pamant_sat(la,lo):'',big:ok?pamant_sat(la,lo,800,520):'',la:ok?la:null,lo:ok?lo:null,href:'https://www.jma.go.jp/bosai/map.html',hrefText:'🗾 Harta JMA',lic:'Sursa: JMA, prelucrat (Public Data License 1.0) · '+pamant_SATL}})}}
async function pamant_nz(){const j=await pamant_get('https://api.geonet.org.nz/volcano/val',15);
 return{note:'Nivelurile de activitate GeoNet: 0 = liniște, 5 = erupție mare.',items:j.features.slice().sort((a,b)=>b.properties.level-a.properties.level).map(f=>{const p=f.properties,[lo,la]=f.geometry.coordinates;
  return{t:`${p.volcanoTitle}: nivel ${p.level}`,s:`Cod pentru aviație: ${pamant_COD[String(p.acc).toUpperCase()]||p.acc}`,d:[p.activity,p.hazards].map(x=>hub_text(x||'')).filter(Boolean).join('\n'),ic:'🌋',
   img:pamant_sat(la,lo),big:pamant_sat(la,lo,800,520),la,lo,href:'https://www.geonet.org.nz/volcano/'+encodeURIComponent(p.volcanoID),hrefText:'🌐 Pagina GeoNet',lic:'GeoNet (CC BY 3.0 NZ) · '+pamant_SATL}})}}
const pamant_CAM='https://volcanoes.usgs.gov/observatories/hvo/cams/';
const pamant_camSrc=c=>`${pamant_CAM}${c}/images/M.jpg?t=${Math.floor(Date.now()/6e5)}`;
const pamant_CAMS=[['V1cam','Craterul Halemaʻumaʻu, marginea de vest'],['KWcam','Panoramă: Halemaʻumaʻu și caldera, de la vest'],['B1cam','Partea prăbușită a calderei și Halemaʻumaʻu'],['K2cam','Caldera Kaluapele, de pe faleza Uēkahuna'],['F1cam','Cameră termică îndreptată spre Halemaʻumaʻu'],['KPcam','Vârful Kīlauea, văzut de pe Mauna Loa'],['PWcam','Conul Puʻuʻōʻō, dinspre vest'],['PEcam','Conul Puʻuʻōʻō, dinspre est'],['MUcam','Scutul de lavă Maunaulu'],['MLcam','Caldera Mokuʻāweoweo de pe Mauna Loa']];
function pamant_cams(){return{note:`În Hawaii e ora ${new Date(Date.now()-36e6).toISOString().slice(11,16)}. Noaptea imaginile sunt întunecate, dar lava fierbinte se vede. Se înnoiesc la câteva minute.`,
 items:pamant_CAMS.map(([c,n])=>({t:n,s:'Camera '+c+' · observatorul vulcanologic din Hawaii',img:pamant_camSrc(c),ic:'📷',la:c==='V1cam'?19.421:c==='MLcam'?19.475:null,lo:c==='V1cam'?-155.287:c==='MLcam'?-155.608:null,
  href:`${pamant_CAM}panorama.php?cam=${c}`,hrefText:'📷 Pagina camerei (USGS)',lic:'USGS/HVO (domeniu public)',
  actions:[['🔄 Imagine nouă',()=>{const i=pamant_BOX&&pamant_BOX.querySelector('.hub-detail img');if(i)i.src=`${pamant_CAM}${c}/images/M.jpg?t=${Date.now()}`}]]}))}}
async function pamant_notices({page}){const l=await pamant_get(pamant_HANS+'notice/getRecentNotices',15),{items,more}=pamant_page(l,page,20);
 return{more,note:'Buletinele recente ale observatoarelor vulcanologice USGS (în engleză).',items:items.map(n=>({t:n.volcanoes||n.obs_fullname,s:`${n.notice_type_title} · ${pamant_zi(pamant_utc(n.sent_utc))}`,d:n.obs_fullname,ic:'📰',href:n.notice_url,hrefText:'📄 Buletinul întreg',lic:'USGS (domeniu public)',
  actions:[pamant_act('📝 Rezumat',async()=>{const j=await pamant_get(n.notice_data,60);return(j.notice_sections||[]).slice(0,8).map(s=>P((s.vName?s.vName+': ':'')+hub_text(s.summary||s.synopsis||s.sectionHtml||'').slice(0,1500)))})]}))}}
const pamant_AM={'Very High Threat':['foarte mare',0],'High Threat':['mare',1],'Moderate Threat':['moderată',2],'Low Threat':['mică',3],'Very Low Threat':['foarte mică',4]};
async function pamant_usv({q,page}){const l=await pamant_get(pamant_HANS+'volcano/getUSVolcanoes',1440),r=v=>(pamant_AM[v.nvews_threat]||['necunoscută',9]);
 const {items,more}=pamant_page(l.filter(v=>pamant_has(q,v.volcano_name,v.region)).sort((a,b)=>r(a)[1]-r(b)[1]||a.volcano_name.localeCompare(b.volcano_name)),page);
 return{more,items:items.map(v=>{const la=+v.latitude,lo=+v.longitude;return{t:v.volcano_name,s:`${v.region||''} · ${pamant_nr(v.elevation_meters,0)} m · amenințare ${r(v)[0]}`,ic:'🌋',big:pamant_sat(la,lo,800,520),la,lo,href:v.volcano_url,hrefText:'🌐 Pagina USGS',lic:'USGS (domeniu public) · '+pamant_SATL}})}}
/* erupții și vulcani noroioși din Wikidata, fotografii libere din Commons */
const pamant_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
const pamant_PFX='PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/> ';
async function pamant_wd(q){const opt={headers:Object.assign({Accept:'application/sparql-results+json'},pamant_UA)},u='?query='+encodeURIComponent(pamant_PFX+q);
 try{return(await pamant_get('https://query-next.wikidata.org/sparql'+u,720,Object.assign({signal:AbortSignal.timeout(20000)},opt))).results.bindings}
 catch(e){if(/^(403|429)$/.test(e.message))throw e;return(await pamant_get('https://query.wikidata.org/sparql'+u,720,Object.assign(pamant_slow(),opt))).results.bindings}}
const pamant_Q=(where,date)=>`SELECT ?v (SAMPLE(?lro) AS ?ro) (SAMPLE(?len) AS ?en) (SAMPLE(?dro) AS ?desc) (SAMPLE(?c0) AS ?c) (SAMPLE(?c1) AS ?cl) (SAMPLE(?i) AS ?img) (SAMPLE(?cn) AS ?country) (SAMPLE(?ar) AS ?wro) (SAMPLE(?ae) AS ?wen) (MAX(?sl) AS ?n)${date?' (MIN(?d0) AS ?d)':''} WHERE{ ${where} ?v wikibase:sitelinks ?sl. ${date?'FILTER(?sl>=3) OPTIONAL{?v wdt:P585|wdt:P580 ?d0}':''}
 OPTIONAL{?v wdt:P625 ?c0} OPTIONAL{?v wdt:P276/wdt:P625 ?c1} OPTIONAL{?v wdt:P18 ?i} OPTIONAL{?v wdt:P17/rdfs:label ?cn. FILTER(LANG(?cn)="ro")} OPTIONAL{?v schema:description ?dro. FILTER(LANG(?dro)="ro")}
 OPTIONAL{?ar schema:about ?v; schema:isPartOf <https://ro.wikipedia.org/>} OPTIONAL{?ae schema:about ?v; schema:isPartOf <https://en.wikipedia.org/>}
 OPTIONAL{?v rdfs:label ?lro. FILTER(LANG(?lro)="ro")} OPTIONAL{?v rdfs:label ?len. FILTER(LANG(?len) IN("en","mul"))} } GROUP BY ?v`;
function pamant_row(b){const v=k=>b[k]?b[k].value:'',m=/point\(([-\d.]+) ([-\d.]+)\)/i.exec(v('c')||v('cl')),f=v('img'),d=/^(-?)0*(\d+)-(\d\d)-(\d\d)/.exec(v('d'));
 return{id:v('v').split('/').pop(),name:v('ro')||v('en'),ro:!!v('ro'),desc:v('desc'),lo:m?+m[1]:null,la:m?+m[2]:null,file:f?decodeURIComponent(f.split('/').pop()):'',n:+v('n')||0,country:v('country'),wiki:v('wro')||v('wen'),
  an:d?d[2]+(d[1]?' î.Hr.':''):'',key:d?(d[1]?-1:1)*(d[2]*372+d[3]*31+ +d[4]):-1e12}}
async function pamant_photos(files){const need=files.filter(f=>f&&!pamant_PIC.has(f));if(!need.length)return;
 const j=await hub_json('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=500&iiextmetadatafilter=Artist%7CLicenseShortName%7CNonFree&titles='+encodeURIComponent(need.map(f=>'File:'+f).join('|')),{headers:pamant_UA,signal:AbortSignal.timeout(20000)});
 const back=new Map((j.query.normalized||[]).map(x=>[x.to,x.from]));
 for(const g of j.query.pages){const f=String(back.get(g.title)||g.title).replace(/^File:/,''),ii=g.imageinfo&&g.imageinfo[0],m=ii&&ii.extmetadata||{},lic=hub_text(m.LicenseShortName&&m.LicenseShortName.value);
  const free=/^(cc0|cc[ -]zero|public domain|pd\b|cc[ -]by([ -]sa)?($|[ -]\d)|gfdl|fal\b|attribution|no restrictions|copyrighted free use)/i.test(lic)&&!m.NonFree;
  pamant_PIC.set(f,ii&&free?{img:ii.thumburl,lic,by:(hub_text(m.Artist&&m.Artist.value)||'autor nespecificat').slice(0,70)}:null)}}
async function pamant_wdCards(rows,page){const {items,more}=pamant_page(rows,page,12);
 await pamant_photos(items.map(r=>r.file)).catch(()=>{});
 return{more,items:items.map(r=>{const p=pamant_PIC.get(r.file);return{t:r.name,s:[r.an,r.country,r.desc].filter(Boolean).join(' · '),img:p?p.img:'',ic:'🌋',la:r.la,lo:r.lo,
  href:r.wiki||'https://www.wikidata.org/wiki/'+r.id,hrefText:r.wiki?'📖 Wikipedia':'🌐 Wikidata',lic:'Wikidata (CC0)'+(p?` · Foto: ${p.by}, ${p.lic}, Wikimedia Commons`:'')}})}}
async function pamant_erupt(cmp,{page,q}){const rows=(await pamant_wd(pamant_Q('?v wdt:P31/wdt:P279* wd:Q7692360.',true))).map(pamant_row).filter(r=>r.name&&pamant_has(q,r.name,r.country));
 return pamant_wdCards(rows.sort(cmp),page)}
async function pamant_mud({page}){const rows=(await pamant_wd(pamant_Q('{?v wdt:P31/wdt:P279* wd:Q193457.} UNION {VALUES ?v{wd:Q18549837 wd:Q1540631}}',false))).map(pamant_row).filter(r=>r.name);
 rows.sort((a,b)=>(b.country==='România')-(a.country==='România')||!!b.file-!!a.file||b.n-a.n);
 const r=await pamant_wdCards(rows,page);r.note='Noroi și gaze care ies la suprafață, nu lavă. Cei din România sunt lângă Berca, în județul Buzău.';return r}

/* ---------- 🏞 râuri și inundații ---------- */
const pamant_RO=[['Dunărea la Baziaș',44.76,21.49],['Dunărea la Drobeta-Turnu Severin',44.57,22.56],['Dunărea la Calafat',43.94,22.84],['Dunărea la Giurgiu',43.93,26.02],['Dunărea la Oltenița',44.06,26.64],['Dunărea la Călărași',44.13,27.38],['Dunărea la Brăila',45.27,27.94],['Dunărea la Galați',45.43,28.1],['Dunărea la Tulcea',45.29,28.85],['Oltul la Slatina',44.33,24.3],['Mureșul la Arad',46.12,21.21],['Siretul la Lungoci',45.45,27.6],['Prutul la Oancea',45.81,28.11],['Someșul la Satu Mare',47.79,22.97],['Argeșul la Budești',44.13,26.57],['Ialomița la Slobozia',44.61,27.47],['Bistrița la Bacău',46.54,26.95],['Timișul la Șag',45.65,21.28],['Jiul la Craiova',44.25,23.78],['Râul Buzău, aval de Buzău',45.08,26.93],['Crișul Repede la Oradea',47.05,21.92]];
const pamant_WR=[['Amazonul la Óbidos, Brazilia',-1.88,-55.6],['Congo la Kinshasa',-4.3,15.25],['Orinoco la Ciudad Bolívar',8.15,-63.5],['Yangtze la Datong, China',30.82,117.67],['Brahmaputra în Bangladesh',25.08,89.7],['Gangele la Farakka, India',24.8,87.87],['Mekong în Cambodgia',13.43,105.9],['Paraná la Corrientes',-27.57,-58.89],['Enisei la Igarka, Siberia',67.45,86.45],['Lena în Siberia',70.73,127.32],['Obi la Salehard',66.62,66.7],['Mississippi la Vicksburg',32.31,-90.96],['Volga la Volgograd',48.75,44.55],['Nilul la Aswan',23.95,32.82],['Niger la Lokoja',7.7,6.69],['Zambezi la cascada Victoria',-17.87,25.75],['Indus la Sukkur',27.65,68.75],['Dunărea la Viena',48.18,16.44],['Rinul la Köln',51.04,6.87],['Sfântul Laurențiu la Québec',46.8,-71.25]];
async function pamant_flow(l){const j=await pamant_get(`https://flood-api.open-meteo.com/v1/flood?latitude=${l.map(x=>x[1])}&longitude=${l.map(x=>x[2])}&daily=river_discharge&past_days=30&forecast_days=16`,60);return Array.isArray(j)?j:[j]}
function pamant_river([n,la,lo],j){const t=j.daily.time,v=j.daily.river_discharge,i=Math.max(0,t.indexOf(pamant_ymd(0))),now=v[i],w=v[i-7];
 const trend=now==null||w==null?'':now>w*1.1?' ↗ crește':now<w*.9?' ↘ scade':' → stabil',fut=v.slice(i).filter(x=>x!=null),mx=fut.length?Math.max(...fut):null;
 return{t:n,s:`${pamant_nr(now,0)} m³/s azi${trend}`,d:`Acum o săptămână: ${pamant_nr(w,0)} m³/s.\nVârful prognozat în următoarele 16 zile: ${pamant_nr(mx,0)} m³/s${mx==null?'':', pe '+pamant_data(t[v.indexOf(mx,i)])}.`,ic:'🏞',la,lo,
  href:'https://open-meteo.com/en/docs/flood-api',hrefText:'🌐 Despre model',lic:'Model GloFAS (Copernicus) prin Open-Meteo, CC BY 4.0: valori calculate, nu măsurate',
  actions:[pamant_act('📈 Grafic',async()=>[pamant_chart(t.map((x,k)=>[x.slice(8)+'.'+x.slice(5,7),v[k]]),'m³/s',0),P('30 de zile în urmă și 16 zile de prognoză.')])]}}
async function pamant_rivers(l){const j=await pamant_flow(l);return{note:'Debit: câtă apă trece într-o secundă (metri cubi).',items:l.map((r,i)=>pamant_river(r,j[i]))}}
async function pamant_riverNear(){const p=pamant_loc(),g=[];for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++)g.push(['',+(p.la+i*.05).toFixed(3),+(p.lo+k*.05).toFixed(3)]);
 const j=await pamant_flow(g);let best=-1,bm=0;j.forEach((x,i)=>{const v=x.daily.river_discharge.filter(y=>y!=null),m=v.reduce((a,b)=>a+b,0)/(v.length||1);if(m>bm){bm=m;best=i}});
 const note=pamant_trimite(p)+'Open-Meteo. Modelul are celule de circa 5 km; pentru râurile mici valorile pot fi imprecise.';
 return best<0?{items:[],note}:{note,items:[pamant_river([`Cel mai mare râu de lângă ${p.n}`,g[best][1],g[best][2]],j[best])]}}
const pamant_EA='https://environment.data.gov.uk/flood-monitoring/';
const pamant_EAL='Environment Agency (Open Government Licence v3.0)';
const pamant_SEV={1:'⛔ Avertizare severă: pericol de moarte',2:'🔴 Avertizare de inundație',3:'🟠 Alertă: se pot produce inundații',4:'✅ Avertizarea nu mai e în vigoare'};
async function pamant_floods({page}){const j=await pamant_get(pamant_EA+'id/floods',10,pamant_slow()),{items,more}=pamant_page(j.items.slice().sort((a,b)=>a.severityLevel-b.severityLevel||String(b.timeRaised).localeCompare(a.timeRaised)),page,12);
 const cards=await pamant_pool(items,async f=>{const a=await pamant_get(pamant_EA+'id/floodAreas/'+encodeURIComponent(f.floodAreaID),1440,pamant_slow()).catch(()=>null),g=a&&a.items||{},r=f.floodArea||{};
  return{t:f.description,s:`${pamant_SEV[f.severityLevel]||f.severity}${r.riverOrSea?' · '+r.riverOrSea:''}`,d:`Emisă: ${pamant_zi(String(f.timeRaised)+'Z')}.\n${r.county||''}\n\nMesaj (în engleză): ${f.message||''}`,ic:f.severityLevel<3?'🔴':f.severityLevel<4?'🟠':'✅',
   la:g.lat,lo:g.long,href:'https://check-for-flooding.service.gov.uk/target-area/'+encodeURIComponent(f.floodAreaID),hrefText:'🌐 Pagina oficială',lic:pamant_EAL}});
 return{items:cards,more,note:items.length?'Avertizări de inundație din Anglia, cele mai grave întâi.':'Acum nu sunt avertizări de inundații în Anglia.'}}
const pamant_1=v=>[].concat(v)[0];
function pamant_eaChart(ref,m,unit){return pamant_act('📈 Grafic',async()=>{const j=await pamant_get(`${pamant_EA}id/stations/${encodeURIComponent(ref)}/readings?_sorted&_limit=300`,10,pamant_slow());
 return[pamant_chart(j.items.filter(x=>x.measure===m).reverse().map(x=>[pamant_zi(x.dateTime),x.value]),unit,2)]})}
async function pamant_levels({page}){let p=pamant_loc(),def='';
 if(!(p.la>49.8&&p.la<55.9&&p.lo>-6.5&&p.lo<1.8)){def=`${p.n} nu e în Anglia: arăt stațiile de lângă Londra. `;p={la:51.5,lo:-.12,n:'Londra'}}
 const j=await pamant_get(`${pamant_EA}id/stations?parameter=level&lat=${p.la.toFixed(2)}&long=${p.lo.toFixed(2)}&dist=20&_view=full`,60,pamant_slow());
 const st=j.items.filter(s=>s.lat&&!/^DIFF/.test(s.notation)).map(s=>({s,la:+pamant_1(s.lat),lo:+pamant_1(s.long)})).map(x=>Object.assign(x,{km:pamant_km(x,p)})).sort((a,b)=>a.km-b.km);
 const {items,more}=pamant_page(st,page,12),note=def+(def?'':pamant_trimite(p)+'Environment Agency. ')+'Stații pe o rază de 20 km, cele mai apropiate întâi.';
 if(!items.length)return{items,note};
 const r=await pamant_get(pamant_EA+'data/readings?latest&parameter=level&'+items.map(x=>'stationReference='+encodeURIComponent(x.s.stationReference)).join('&'),5,pamant_slow()),rd=new Map(r.items.map(x=>[x.measure,x]));
 return{more,note,items:items.map(({s,la,lo,km})=>{const ms=[].concat(s.measures||[]),m=ms.find(x=>/-level-stage-.*mASD$/.test(x['@id']))||ms.find(x=>/-level-(stage|tidal_level)-/.test(x['@id']))||ms[0]||{},v=rd.get(m['@id']),sc=s.stageScale||{};
  const st=v&&sc.typicalRangeHigh!=null&&/stage/.test(m['@id'])?(v.value>sc.typicalRangeHigh?'peste nivelul obișnuit':v.value<sc.typicalRangeLow?'sub nivelul obișnuit':'în limite obișnuite'):'',u=m.unitName==='mASD'?'m':m.unitName||'m';
  return{t:[pamant_1(s.riverName),pamant_1(s.label)].filter(Boolean).join(' · '),s:v?`${pamant_nr(v.value,2)} ${u}${st?' · '+st:''}`:'Fără citiri recente',d:(v?'Măsurat '+pamant_zi(v.dateTime)+'. ':'')+`La ${pamant_nr(km,1)} km.`+(sc.typicalRangeHigh!=null?`\nInterval obișnuit: ${pamant_nr(sc.typicalRangeLow,2)}–${pamant_nr(sc.typicalRangeHigh,2)} ${u}.`:''),ic:'💧',la,lo,
   href:s.RLOIid?'https://check-for-flooding.service.gov.uk/station/'+encodeURIComponent(pamant_1(s.RLOIid)):'',hrefText:'🌐 Pagina stației',lic:pamant_EAL,actions:v?[pamant_eaChart(s.stationReference,m['@id'],u)]:[]}})}}
const pamant_PO='https://www.pegelonline.wsv.de/webservices/rest-api/v2/';
const pamant_pegel=()=>pamant_get(pamant_PO+'stations.json?includeTimeseries=true&includeCurrentMeasurement=true',10,pamant_slow());
const pamant_DEF=['KONSTANZ','MAINZ','KAUB','KÖLN','DÜSSELDORF','BONN','EMMERICH','PASSAU DONAU','PFELLING','HOFKIRCHEN','REGENSBURG EISERNE BRÜCKE','FRANKFURT OSTHAFEN','DRESDEN','MAGDEBURG-STROMBRÜCKE','HAMBURG ST. PAULI','CUXHAVEN STEUBENHÖFT','WARNEMÜNDE'];
const pamant_up=t=>t==='pH'?t:t[0].toUpperCase()+t.slice(1);
const pamant_cap=s=>String(s||'').toLowerCase().replace(/(^|[\s\-.(\/])(\S)/g,(m,a,b)=>a+b.toUpperCase());
const pamant_deName=s=>`${pamant_cap(s.longname)} · ${pamant_cap(s.water.longname||s.water.shortname)}`;
const pamant_deLink=s=>({href:'https://www.pegelonline.wsv.de/gast/stammdaten?pegelnr='+encodeURIComponent(s.number),hrefText:'🌐 Pagina stației',la:s.latitude,lo:s.longitude,lic:'PEGELONLINE, WSV Germania (DL-DE Zero 2.0)'});
const pamant_deChart=(s,k,unit,t,dec=0)=>pamant_act(t,async()=>[pamant_chart((await pamant_get(`${pamant_PO}stations/${s.uuid}/${k}/measurements.json?start=P3D`,10)).map(x=>[pamant_zi(x.timestamp),x.value]),unit,dec),P('Ultimele 3 zile.')]);
async function pamant_de({q,page}){const l=await pamant_pegel(),pick=q?l.filter(s=>pamant_has(q,s.shortname,s.longname,s.water.shortname,s.water.longname)):pamant_DEF.map(n=>l.find(s=>s.shortname===n)).filter(Boolean),{items,more}=pamant_page(pick,page);
 return{more,note:q?'':'Stații cunoscute pe Rin, Dunăre, Elba și pe coastă. Caută pentru toate cele aproape 800.',items:items.map(s=>{const ts={};for(const t of s.timeseries||[])ts[t.shortname]=t;const w=ts.W,c=w&&w.currentMeasurement,f=ts.Q&&ts.Q.currentMeasurement;
  return Object.assign({t:pamant_deName(s),s:[c?`nivel ${pamant_nr(c.value,0)} ${w.unit}`:'',c&&{low:'scăzut',normal:'obișnuit',high:'ridicat'}[c.stateMnwMhw],f?`debit ${pamant_nr(f.value,0)} m³/s`:''].filter(Boolean).join(' · ')||'Fără date',d:(c?'Măsurat '+pamant_zi(c.timestamp)+'. ':'')+'Nivelul e față de reperul stației, nu adâncimea.',ic:'🏞',actions:c?[pamant_deChart(s,'W',w.unit,'📈 Grafic')]:[]},pamant_deLink(s))})}}
const pamant_FR=[['F700000103','Sena la Paris',48.845,2.366],['K435001010','Loara la Orléans',47.898,1.905],['M800001010','Loara la Nantes',47.209,-1.567],['V300002001','Ronul la Lyon',45.768,4.838],['U472002001','Saône la Lyon',45.766,4.831],['V401001002','Ronul la Valence',44.932,4.884],['V720001002','Ronul la Tarascon',43.787,4.652],['O200004001','Garonne la Toulouse',43.598,1.44],['O972001001','Garonne la Bordeaux',44.86,-.553],['P514001001','Dordogne la Bergerac',44.85,.482],['A061005051','Rinul la Strasbourg',48.593,7.803],['B502001001','Meuse la Sedan',49.701,4.936]];
const pamant_HE='https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?sort=desc&fields=code_station,date_obs,grandeur_hydro,resultat_obs';
async function pamant_fr(){const j=await pamant_get(`${pamant_HE}&code_entite=${pamant_FR.map(x=>x[0])}&size=600`,10,pamant_slow()),last={};
 for(const o of j.data){const k=o.code_station+o.grandeur_hydro;if(!last[k])last[k]=o}
 return{items:pamant_FR.map(([c,n,la,lo])=>{const h=last[c+'H'],f=last[c+'Q'],o=h||f;return{t:n,s:o?[h?`nivel ${pamant_nr(h.resultat_obs/1000,2)} m`:'',f?`debit ${pamant_nr(f.resultat_obs/1000,0)} m³/s`:''].filter(Boolean).join(' · '):'Fără date recente',d:(o?'Măsurat '+pamant_zi(o.date_obs)+'. ':'')+'Nivelul e față de reperul stației, nu adâncimea.',ic:'🏞',la,lo,
  href:'https://www.vigicrues.gouv.fr/station/'+c,hrefText:'🌐 Vigicrues',lic:'Hub’Eau / Vigicrues (Licence Ouverte 2.0)',actions:h?[pamant_act('📈 Grafic',async()=>{const s=await pamant_get(`${pamant_HE}&code_entite=${c}&grandeur_hydro=H&size=1500&date_debut_obs=${pamant_ymd(3)}`,10,pamant_slow());return[pamant_chart(s.data.slice().reverse().map(x=>[pamant_zi(x.date_obs),x.resultat_obs/1000]),'m',2)]})]:[]}})}}
/* USGS: API-ul nou (OGC), fără cheie */
const pamant_WD='https://api.waterdata.usgs.gov/ogcapi/v0/collections/';
const pamant_US=[['07010000','Mississippi la St. Louis',38.629,-90.18],['07374000','Mississippi la Baton Rouge',30.446,-91.192],['06934500','Missouri la Hermann',38.71,-91.439],['03612600','Ohio la Olmsted',37.179,-89.058],['03294500','Ohio la Louisville',38.28,-85.799],['14105700','Columbia la The Dalles',45.608,-121.19],['14211720','Willamette la Portland',45.517,-122.669],['09402500','Colorado în Marele Canion',36.101,-112.086],['09380000','Colorado la Lees Ferry',36.864,-111.588],['01646500','Potomac la Washington',38.95,-77.128],['01358000','Hudson la Green Island, New York',42.752,-73.689],['01463500','Delaware la Trenton',40.222,-74.778],['01184000','Connecticut la Thompsonville',41.987,-72.605],['11425500','Sacramento la Verona, California',38.774,-121.598],['06191500','Yellowstone la Corwin Springs',45.112,-110.794],['04157005','Saginaw, Michigan',43.422,-83.952]];
const pamant_P={'00060':['debit',.0283168,'m³/s',0],'00065':['nivel',.3048,'m',2],'00010':['apă',1,'°C',1],'00300':['oxigen',1,'mg/l',1],'00400':['pH',1,'',1],'00095':['conductivitate',1,'µS/cm',0],'63680':['turbiditate',1,'FNU',1]};
const pamant_val=(pc,v)=>{const [n,k,u,d]=pamant_P[pc];return`${n} ${pamant_nr(v*k,d)} ${u}`.trim()};
async function pamant_latest(q){const j=await pamant_get(`${pamant_WD}latest-continuous/items?f=json&limit=2000&properties=monitoring_location_id,parameter_code,value,time&${q}`,10,pamant_slow()),by=new Map(),min=Date.now()-3*864e5;
 for(const f of j.features){const p=f.properties;if(Date.parse(p.time)<min||p.value==null||+p.value<=-999999)continue;let s=by.get(p.monitoring_location_id);if(!s)by.set(p.monitoring_location_id,s={id:p.monitoring_location_id,v:{},g:f.geometry&&f.geometry.coordinates});if(!s.v[p.parameter_code]||s.v[p.parameter_code].time<p.time)s.v[p.parameter_code]=p}return by}
const pamant_usChart=(id,pc,t)=>pamant_act(t,async()=>{const j=await pamant_get(`${pamant_WD}continuous/items?f=json&monitoring_location_id=${id}&parameter_code=${pc}&datetime=${pamant_ymd(3)}T00:00:00Z/..&limit=1000&properties=time,value&skipGeometry=true`,10,pamant_slow()),[n,k,u,d]=pamant_P[pc];
 return[pamant_chart(j.features.map(f=>f.properties).filter(p=>+p.value>-999999).sort((a,b)=>a.time.localeCompare(b.time)).map(p=>[pamant_zi(p.time),p.value*k]),u,d),P(pamant_up(n)+', ultimele 3 zile.')]});
function pamant_usCard(id,name,s,la,lo,pcs){const have=s?pcs.filter(p=>s.v[p]):[],first=have[0];
 return{t:name,s:have.length?have.map(p=>pamant_val(p,s.v[p].value)).join(' · '):'Fără date recente',d:first?'Măsurat '+pamant_zi(s.v[first].time)+'. Valori provizorii, încă neverificate.':'',ic:'🏞',la,lo,
  href:`https://waterdata.usgs.gov/monitoring-location/${id}/`,hrefText:'🌐 Pagina USGS',lic:'USGS Water Data (domeniu public)',actions:have.filter(p=>p!=='00065'||!s.v['00060']).slice(0,3).map(p=>pamant_usChart(id,p,'📈 '+pamant_up(pamant_P[p][0])))}}
const pamant_FLOW=['00060','00065'],pamant_WQP=['00010','00300','00400','00095','63680'];
async function pamant_usBig(){const by=await pamant_latest(`monitoring_location_id=${pamant_US.map(x=>'USGS-'+x[0])}&parameter_code=00060,00065`);
 return{items:pamant_US.map(([c,n,la,lo])=>pamant_usCard('USGS-'+c,n,by.get('USGS-'+c),la,lo,pamant_FLOW))}}
async function pamant_usAround(pcs,r,page){let p=pamant_loc(),def='';
 if(!(p.la>17&&p.la<72&&p.lo>-180&&p.lo<-64)){def=`${p.n} nu e în SUA: arăt stațiile de lângă Washington. `;p={la:38.9,lo:-77.04,n:'Washington'}}
 const by=await pamant_latest(`bbox=${[p.lo-r,p.la-r,p.lo+r,p.la+r].map(v=>v.toFixed(2))}&parameter_code=${pcs}`);
 const l=Array.from(by.values()).filter(s=>s.g).map(s=>Object.assign(s,{la:s.g[1],lo:s.g[0]})).map(s=>Object.assign(s,{km:pamant_km(s,p)})).sort((a,b)=>a.km-b.km),{items,more}=pamant_page(l,page,12);
 const note=def+(def?'':pamant_trimite(p)+'USGS. ')+'Cele mai apropiate stații întâi.';
 if(!items.length)return{items,note};
 const names=await pamant_get(`${pamant_WD}monitoring-locations/items?f=json&id=${items.map(s=>s.id)}&properties=monitoring_location_name&limit=100&skipGeometry=true`,1440,pamant_slow()).catch(()=>({features:[]})),nm=new Map(names.features.map(f=>[f.id,f.properties.monitoring_location_name]));
 return{more,note,items:items.map(s=>{const c=pamant_usCard(s.id,nm.get(s.id)||s.id,s,s.la,s.lo,pcs);c.d=`La ${pamant_nr(s.km,1)} km. `+c.d;return c})}}

/* ---------- 🌊 maree și ocean ---------- */
const pamant_CO='https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?format=json&units=metric&application=UBIQUA';
const pamant_tst=()=>pamant_get('https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=waterlevels',1440,pamant_slow()).then(j=>j.stations);
const pamant_PORTS=[['8518750','New York (Battery)'],['8443970','Boston'],['8410140','Eastport, Maine: maree uriașe'],['8418150','Portland, Maine'],['8723214','Miami'],['8724580','Key West, Florida'],['8771450','Galveston, Texas'],['9410170','San Diego'],['9414290','San Francisco'],['9447130','Seattle'],['9455920','Anchorage, Alaska'],['1612340','Honolulu, Hawaii'],['9751364','Christiansted, Insulele Virgine']];
/* ora locală a stației: decalajul din listă plus ora de vară din SUA */
function pamant_local(st,ms){let o=st.timezonecorr||0;if(st.observedst){const y=new Date(ms).getUTCFullYear(),sun=(m,n)=>Date.UTC(y,m,1+(7-new Date(Date.UTC(y,m,1)).getUTCDay())%7+7*(n-1),7);if(ms>=sun(2,2)&&ms<sun(10,1))o++}return new Date(ms+o*36e5).toISOString().slice(11,16)}
const pamant_gmt=s=>Date.parse(s.replace(' ','T')+':00Z');
async function pamant_hilo(st){const j=await pamant_get(`${pamant_CO}&station=${st.id}&product=predictions&datum=MLLW&time_zone=gmt&interval=hilo&begin_date=${pamant_ymd(1).replace(/-/g,'')}&range=72`,60);
 if(!j.predictions)throw Error('fără');return j.predictions.map(p=>({ms:pamant_gmt(p.t),v:+p.v,h:p.type==='H'})).filter(p=>p.ms>Date.now()).slice(0,6)}
const pamant_tideList=(st,pr)=>'Următoarele maree (ora locală a stației):\n'+pr.map(p=>`${p.h?'▲ flux':'▼ reflux'} ${pamant_local(st,p.ms)} · ${pamant_nr(p.v,2)} m`).join('\n')+'\nÎnălțimi față de nivelul mediu al celui mai jos reflux din zi.';
const pamant_tideActs=st=>[pamant_act('📈 Grafic 48 h',async()=>{const j=await pamant_get(`${pamant_CO}&station=${st.id}&product=predictions&datum=MLLW&time_zone=gmt&interval=h&begin_date=${pamant_ymd(0).replace(/-/g,'')}&range=48`,60);return[pamant_chart((j.predictions||[]).map(p=>[pamant_local(st,pamant_gmt(p.t)),+p.v]),'m',2),P('Predicția de azi și mâine, ora locală.')]}),
 pamant_act('📏 Măsurat acum',async()=>{const j=await pamant_get(`${pamant_CO}&station=${st.id}&product=water_level&date=latest&datum=MLLW&time_zone=gmt`,5),o=j.data&&j.data[0];return[P(o&&o.v?`Nivelul măsurat la ${pamant_local(st,pamant_gmt(o.t))} (ora locală): ${pamant_nr(o.v,2)} m.`:'Stația nu trimite acum măsurători.')]})];
const pamant_coLink=st=>({href:'https://tidesandcurrents.noaa.gov/stationhome.html?id='+st.id,hrefText:'🌐 Stația NOAA',la:st.lat,lo:st.lng,lic:'NOAA CO-OPS (domeniu public); mareele sunt predicții'});
async function pamant_tideCards(list){return pamant_pool(list,async([st,name])=>{const pr=await pamant_hilo(st);
 return Object.assign({t:name,s:pr.slice(0,2).map(p=>`${p.h?'flux':'reflux'} la ${pamant_local(st,p.ms)} (${pamant_nr(p.v,2)} m)`).join(' · '),d:pamant_tideList(st,pr),ic:'🌊',actions:pamant_tideActs(st)},pamant_coLink(st))})}
async function pamant_ports(){const by=new Map((await pamant_tst()).map(s=>[s.id,s]));return{note:'Următorul flux și reflux, în ora locală a fiecărui port.',items:await pamant_tideCards(pamant_PORTS.filter(([i])=>by.has(i)).map(([i,n])=>[by.get(i),n]))}}
async function pamant_tideNear(){const p=pamant_loc(),l=(await pamant_tst()).filter(s=>s.tidal&&!s.greatlakes).map(s=>[s,pamant_km({la:s.lat,lo:s.lng},p)]).sort((a,b)=>a[1]-b[1]).slice(0,6);
 return{note:(l[0]&&l[0][1]>1500?`NOAA acoperă coastele SUA; cea mai apropiată stație de ${p.n} e la ${pamant_nr(l[0][1],0)} km. `:'')+'Stațiile se aleg pe dispozitivul tău; poziția nu se trimite.',items:await pamant_tideCards(l.map(([s,d])=>[s,`${s.name}${s.state?', '+s.state:''} · ${pamant_nr(d,0)} km`]))}}
async function pamant_tideAll({q,page}){const {items,more}=pamant_page((await pamant_tst()).filter(s=>s.tidal&&!s.greatlakes&&pamant_has(q,s.name,s.state,s.id)).sort((a,b)=>a.name.localeCompare(b.name)),page);
 return{more,items:items.map(st=>Object.assign({t:st.name,s:`${st.state||'SUA'} · stația ${st.id}`,ic:'🌊',actions:[pamant_act('🌊 Mareele',async()=>[el('p',{textContent:pamant_tideList(st,await pamant_hilo(st))})])].concat(pamant_tideActs(st))},pamant_coLink(st)))}}
const pamant_WT=['8518750','8410140','8418150','8534720','8638610','8665530','8723214','8724580','8771450','9410230','9410170','1612340','9751364'];
async function pamant_wtemp(){const by=new Map((await pamant_tst()).map(s=>[s.id,s])),nm=new Map(pamant_PORTS);
 const l=(await pamant_pool(pamant_WT,async id=>{const j=await pamant_get(`${pamant_CO}&station=${id}&product=water_temperature&date=latest&time_zone=gmt`,30),o=j.data&&j.data[0],st=by.get(id);return o&&o.v&&st?{st,v:+o.v,ms:pamant_gmt(o.t)}:null})).filter(Boolean).sort((a,b)=>b.v-a.v);
 return{note:'Temperatura mării măsurată la stațiile de coastă din SUA.',items:l.map(({st,v,ms})=>Object.assign({t:`${pamant_nr(v)} °C · ${nm.get(st.id)||st.name}`,s:'Măsurat '+pamant_zi(ms),ic:v>20?'🏖':'🌊'},pamant_coLink(st),{lic:'NOAA CO-OPS (domeniu public)'}))}}
async function pamant_ukTide({q,page}){const [a,b]=await Promise.all([pamant_get(pamant_EA+'id/stations?type=TideGauge',1440,pamant_slow()),pamant_get(pamant_EA+'data/readings?latest&stationType=TideGauge',10,pamant_slow())]);
 const rd=new Map(b.items.map(x=>[x.measure,x])),by=new Map();
 for(const s of a.items){const ms=[].concat(s.measures||[]),m=ms.find(x=>x.unitName==='mAOD')||ms[0],k=pamant_1(s.label);if(m&&(!by.has(k)||m.unitName==='mAOD'))by.set(k,{s,m:m['@id'],aod:m.unitName==='mAOD'})}
 const {items,more}=pamant_page(Array.from(by.keys()).filter(k=>pamant_has(q,k)).sort(),page);
 return{more,note:'Maregrafe din Anglia: nivelul mării măsurat, din 15 în 15 minute.',items:items.map(k=>{const {s,m,aod}=by.get(k),v=rd.get(m);return{t:k,s:v?`${pamant_nr(v.value,2)} m · ${pamant_zi(v.dateTime)}`:'Fără citiri recente',d:aod?'Înălțimea față de nivelul de referință al Marii Britanii (Ordnance Datum).':'Înălțimea față de reperul stației.',ic:'⚓',la:+pamant_1(s.lat),lo:+pamant_1(s.long),
  href:s.RLOIid?'https://check-for-flooding.service.gov.uk/station/'+encodeURIComponent(pamant_1(s.RLOIid)):'',hrefText:'🌐 Pagina stației',lic:pamant_EAL,actions:[pamant_eaChart(s.stationReference,m,'m')]}})}}
const pamant_ERD='https://erddap.sensors.ioos.us/erddap/tabledap/';
const pamant_buoyList=()=>pamant_get(`${pamant_ERD}allDatasets.json?datasetID,title,maxTime,minLatitude,minLongitude&datasetID=~%22gov-ndbc-.*%22&maxTime%3E=${pamant_ymd(1)}T00:00:00Z`,30,pamant_slow()).then(j=>j.table.rows.map(([id,title,t,la,lo])=>({id,la,lo,dart:/-dart-/.test(id),code:id.replace(/^gov-ndbc-(dart-)?/,''),name:String(title).replace(/\s*\(LLNR[^)]*\)/,'').replace(/^\w+ - /,'')})));
async function pamant_tab(id,vars,days){const j=await pamant_get(`${pamant_ERD}${id}.json?${vars}&time%3E=now-${days}days`,15,pamant_slow()),c=j.table.columnNames;
 return j.table.rows.map(r=>{const o={};c.forEach((n,i)=>{if(!/_qc/.test(n)&&r[i]!=null&&r[i]!=='NaN')o[n]=r[i]});return o})}
const pamant_tabChart=(id,v,t,unit,dec)=>pamant_act(t,async()=>[pamant_chart((await pamant_tab(id,'time,'+v,3)).map(o=>[pamant_zi(o.time),o[v]]),unit,dec),P('Ultimele 3 zile.')]);
async function pamant_buoys(dart,{q,page}){const p=pamant_loc(),l=(await pamant_buoyList()).filter(b=>b.dart===dart&&pamant_has(q,b.name,b.code)).map(b=>Object.assign(b,{km:pamant_km(b,p)})).sort((a,b)=>a.km-b.km),{items,more}=pamant_page(l,page,12);
 const cards=await pamant_pool(items,async b=>{const o={};(await pamant_tab(b.id,'',2).catch(()=>[])).forEach(r=>Object.assign(o,r));
  const sst=o.sea_surface_temperature,wh=o.sea_surface_wave_significant_height,ws=o.wind_speed,depth=o.sea_floor_depth_below_sea_surface,acts=[];
  if(sst!=null)acts.push(pamant_tabChart(b.id,'sea_surface_temperature','🌡 Apa, 3 zile','°C',1));
  if(wh!=null)acts.push(pamant_tabChart(b.id,'sea_surface_wave_significant_height','🌊 Valuri, 3 zile','m',1));
  if(depth!=null)acts.push(pamant_tabChart(b.id,'sea_floor_depth_below_sea_surface','📈 Coloana de apă','m',2));
  const s=dart?(depth!=null?`coloana de apă de deasupra: ${pamant_nr(depth,1)} m`:''):[sst!=null?`apă ${pamant_nr(sst)} °C`:'',o.air_temperature!=null?`aer ${pamant_nr(o.air_temperature)} °C`:'',ws!=null?`vânt ${pamant_nr(ws*3.6,0)} km/h`:'',wh!=null?`valuri ${pamant_nr(wh)} m`:''].filter(Boolean).join(' · ');
  return{t:b.name,s:s||'Fără măsurători recente',d:`Geamandura ${b.code}, la ${pamant_nr(b.km,0)} km de ${p.n}.`+(o.time?' Măsurat '+pamant_zi(o.time)+'.':'')+(o.wind_speed_of_gust!=null?`\nRafale: ${pamant_nr(o.wind_speed_of_gust*3.6,0)} km/h.`:'')+(o.air_pressure_at_mean_sea_level!=null?`\nPresiune: ${pamant_nr(o.air_pressure_at_mean_sea_level,0)} hPa.`:''),
   ic:dart?'🌊':'🛟',la:b.la,lo:b.lo,href:'https://www.ndbc.noaa.gov/station_page.php?station='+b.code,hrefText:'🌐 Pagina NDBC',lic:'NOAA NDBC prin IOOS (redistribuire liberă; nu pentru navigație)',actions:acts}});
 return{items:cards,more,note:(dart?'Senzori pe fundul oceanului: un tsunami apare ca o schimbare bruscă de câțiva centimetri sau mai mult; mareele, ca o undă lentă. ':'')+'Cele mai apropiate de locul ales întâi; ordinea se face pe dispozitiv.'}}
/* hărți globale din satelit: temperatura mării, anomalii, gheață */
const pamant_SST='GHRSST_L4_MUR_Sea_Surface_Temperature',pamant_ANOM='GHRSST_L4_MUR_Sea_Surface_Temperature_Anomalies';
const pamant_OCEAN=[['Planeta: temperatura apei',pamant_SST,'-90,-180,90,180','Violet: aproape de îngheț; roșu închis: peste 30 °C.','GHRSST_Sea_Surface_Temperature_H'],
 ['Planeta: apa față de normal',pamant_ANOM,'-90,-180,90,180','Roșu: mai cald ca de obicei pentru data asta; albastru: mai rece.','GHRSST_Sea_Surface_Temperature_Anomalies_H'],
 ['Pacificul de la Ecuator: El Niño / La Niña',pamant_ANOM,'-30,-180,30,-70','Fâșie roșie lungă de-a lungul Ecuatorului: semnul unui El Niño. Albastră: La Niña.','GHRSST_Sea_Surface_Temperature_Anomalies_H'],
 ['Mediterana și Marea Neagră',pamant_SST,'29,-6,48,42','','GHRSST_Sea_Surface_Temperature_H'],
 ['Atlanticul de Nord',pamant_SST,'0,-80,70,0','Curentul cald Gulf Stream pornește de lângă Florida spre Europa.','GHRSST_Sea_Surface_Temperature_H'],
 ['Oceanul Indian',pamant_SST,'-45,30,30,120','','GHRSST_Sea_Surface_Temperature_H'],
 ['Gheața mării pe tot globul','GHRSST_L4_MUR_Sea_Ice_Concentration','-90,-180,90,180','Unde e gheață pe mare acum.','GHRSST_Sea_Ice_Concentration_H']];
const pamant_ocean=([t,layer,box,d,leg])=>{const [a,b,c,e]=box.split(',').map(Number),day=pamant_ymd(2),img=w=>pamant_gibs(layer+',OSM_Land_Mask,Coastlines_15m',box,day,w,Math.round(w*(c-a)/(e-b)));
 return{t,s:'Date din '+pamant_data(day),d,img:img(480),big:img(1200),ic:'🛰',lic:'NASA GIBS · GHRSST MUR (NASA JPL)',actions:[pamant_leg(leg)]}};

/* ---------- 🧊 gheață și zăpadă ---------- */
const pamant_WELD='Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual',pamant_HLS=n=>`HLS_${n}_Nadir_BRDF_Adjusted_Reflectance`;
const pamant_GL=[['Ghețarul Columbia, Alaska',61.1,-147.02,.22,.6,'2000-12-01','L30','2025-09-17','Urmărește limba de gheață care coboară spre golf.'],
 ['Ghețarul Aletsch, Elveția',46.47,8.04,.12,.2,'1989-12-01','S30','2026-09-20','Cel mai mare ghețar din Alpi.'],
 ['Breiðamerkurjökull, Islanda',64.1,-16.35,.22,.7,'1989-12-01','L30','2026-09-08','La marginea gheții e laguna cu aisberguri Jökulsárlón.'],
 ['Kilimanjaro, Tanzania',-3.07,37.36,.08,.11,'2000-12-01','L30','2025-09-13','Gheață aproape de Ecuator, pe vârful Africii.'],
 ['Ghețarul Upsala, Patagonia',-49.95,-73.28,.3,.55,'2000-12-01','S30','2026-03-22','Un ghețar care se termină într-un lac.'],
 ['Ghețarul Jakobshavn, Groenlanda',69.17,-49.8,.3,1,'1989-12-01','L30','2026-08-05','Unul dintre cei mai rapizi ghețari din lume.']];
function pamant_glaciers(){const items=[];for(const [n,la,lo,h,w,old,sen,day,d] of pamant_GL){
  const box=[la-h,lo-w,la+h,lo+w].map(v=>v.toFixed(3)).join(','),H=v=>Math.round(v*h/(w*Math.cos(la*Math.PI/180))),url=(layer,t,v)=>pamant_gibs(layer,box,t,v,H(v));
  const then=old<'1995'?'circa 1990':'circa 2000',now=day.slice(0,4),A=url(pamant_WELD,old,1000),Z=url(pamant_HLS(sen),day,1000);
  const flip=['⇄ Atunci / acum',()=>{const i=pamant_BOX&&pamant_BOX.querySelector('.hub-detail img'),dt=pamant_BOX&&pamant_BOX.querySelector('.hub-detail');if(!i)return;const toOld=i.getAttribute('src')!==A;i.src=toOld?A:Z;
   let c=dt.querySelector('.pamant-x');if(!c){c=el('div',{className:'pamant-x'});dt.appendChild(c)}c.replaceChildren(P(`Acum vezi: ${toOld?then:pamant_data(day)}.`))}];
  for(const [when,layer,t,big] of [[then,pamant_WELD,old,A],[now,pamant_HLS(sen),day,Z]])items.push({t:`${n} · ${when}`,s:d,d:(layer===pamant_WELD?'Mozaic anual Landsat.':'Imagine Landsat/Sentinel-2 din '+pamant_data(day)+'.')+' Apasă „Atunci / acum” ca să compari.',img:url(layer,t,400),big,la,lo,ic:'🧊',lic:'NASA GIBS: Landsat WELD și HLS (domeniu public); Sentinel-2: Copernicus',actions:[flip]})}
 return{items,note:'Aceeași zonă din satelit, la distanță de zeci de ani. Culorile diferă puțin între sateliți.'}}
const pamant_ICE=[['Septembrie 1990','SSMIS_Sea_Ice_Concentration','1990-09-15','Cercul negru din mijloc e o zonă fără date.','AMSR_Sea_Ice_Concentration_H'],['Septembrie 2005','AMSRE_Sea_Ice_Concentration_12km','2005-09-10','','AMSRE_Sea_Ice_Concentration_12km_H'],['Septembrie 2012: recordul de minim','AMSRU2_Sea_Ice_Concentration_12km','2012-09-16','Cea mai mică întindere din epoca sateliților (din 1979).','AMSR_Sea_Ice_Concentration_H'],['Septembrie 2024','AMSRU2_Sea_Ice_Concentration_12km','2024-09-10','','AMSR_Sea_Ice_Concentration_H'],['Martie 2025: maximul iernii','AMSRU2_Sea_Ice_Concentration_12km','2025-03-15','Iarna, gheața ajunge la întinderea cea mai mare.','AMSR_Sea_Ice_Concentration_H']];
function pamant_arctic(){return{note:'Gheața de pe Oceanul Arctic văzută de sus (Polul Nord în mijloc). Septembrie e luna cu cea mai puțină gheață.',items:pamant_ICE.map(([t,layer,day,d,leg])=>{const u=w=>pamant_gibs(`OSM_Land_Mask,${layer},Coastlines`,'-3500000,-3500000,3500000,3500000',day,w,w,3413,'&TRANSPARENT=FALSE&BGCOLOR=0x0b1e3c');
  return{t,s:'Oceanul Arctic · '+pamant_data(day),d,img:u(400),big:u(900),ic:'🧊',lic:'NASA GIBS · NSIDC/JAXA',actions:layer.startsWith('SSMIS')?[]:[pamant_leg(leg)]}})}}
const pamant_SNOW=[['Europa','35,-12,72,45'],['America de Nord','35,-170,75,-50'],['Asia','25,60,75,150']];
function pamant_snow(){const items=[];for(const [n,box] of pamant_SNOW)for(const y of [2026,2005]){const [a,b,c,e]=box.split(',').map(Number),u=w=>pamant_gibs('BlueMarble_ShadedRelief,MODIS_Terra_L3_Snow_Cover_Monthly_Average_Pct,Coastlines_15m',box,y+'-11-01',w,Math.round(w*(c-a)/(e-b)));
  items.push({t:`${n} · noiembrie ${y}`,s:'Stratul mediu de zăpadă în toată luna',d:'Galben: zăpadă rar în lună; roșu: aproape mereu. Norii lungi de iarnă pot ascunde zone.',img:u(480),big:u(1100),ic:'❄',lic:'NASA GIBS · MODIS Terra (NSIDC)',actions:[pamant_leg('MODIS_NDSI_Snow_Cover_H')]})}
 return{items,note:'Zăpada din noiembrie, comparată între 2026 și 2005.'}}

/* ---------- 🌡 climă și temperaturi ---------- */
const pamant_COLD=[['Oimiakon, Siberia',63.46,142.77],['Verhoiansk, Siberia',67.55,133.39],['Iakutsk',62.03,129.73],['Norilsk',69.35,88.2],['Stația Vostok, Antarctica',-78.46,106.84],['Dome Fuji, Antarctica',-77.32,39.7],['Polul Sud',-90,0],['Dome A, Antarctica',-80.37,77.35],['Summit, Groenlanda',72.58,-38.46],['Eureka, Canada',79.99,-85.94],['Snag, Yukon',62.4,-140.37],['Utqiagvik, Alaska',71.29,-156.79],['Ulan Bator',47.92,106.92],['Astana',51.17,71.43],['Fairbanks, Alaska',64.84,-147.72],['Longyearbyen, Svalbard',78.22,15.65]];
const pamant_HOT=[['Valea Morții, California',36.46,-116.87],['Mitribah, Kuweit',29.83,47.6],['Basra, Irak',30.5,47.8],['Ahvaz, Iran',31.32,48.67],['Dallol, Etiopia',14.24,40.3],['Deșertul Lut, Iran',30.6,59],['Timbuktu, Mali',16.77,-3],['Khartoum, Sudan',15.5,32.56],['Marble Bar, Australia',-21.17,119.75],['Oodnadatta, Australia',-27.55,135.45],['Birdsville, Australia',-25.9,139.35],['Upington, Africa de Sud',-28.45,21.25],['Santiago del Estero, Argentina',-27.8,-64.27],['Jacobabad, Pakistan',28.28,68.44],['Mecca',21.42,39.83]];
const pamant_ROT=[['Vârful Omu',45.45,25.46],['Întorsura Buzăului',45.67,26.03],['Miercurea Ciuc',46.36,25.8],['Joseni',46.7,25.53],['Bod',45.77,25.65],['Suceava',47.65,26.25],['Iași',47.16,27.58],['Cluj-Napoca',46.77,23.6],['Timișoara',45.75,21.23],['Craiova',44.32,23.8],['Calafat',43.99,22.94],['Giurgiu',43.9,25.97],['București',44.43,26.1],['Constanța',44.17,28.63],['Galați',45.43,28.05],['Brașov',45.65,25.6],['Oradea',47.05,21.92],['Predeal',45.5,25.58],['Păltiniș',45.65,23.93]];
async function pamant_temps(l,dir){let j=await pamant_get(`https://api.open-meteo.com/v1/forecast?latitude=${l.map(x=>x[1])}&longitude=${l.map(x=>x[2])}&current=temperature_2m,apparent_temperature&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`,15);
 if(!Array.isArray(j))j=[j];
 return{note:'Acum, din modelul meteo Open-Meteo (nu sunt măsurători de stație).',items:l.map(([n,la,lo],i)=>{const c=j[i].current,d=j[i].daily,t=c.temperature_2m;return{v:t,t:`${pamant_nr(t)} °C · ${n}`,s:`se simte ${pamant_nr(c.apparent_temperature)} °C · azi ${pamant_nr(d.temperature_2m_min[0],0)}…${pamant_nr(d.temperature_2m_max[0],0)} °C`,d:'Ora locală: '+c.time.slice(11)+'.',ic:t<0?'🥶':t>30?'🥵':'🌡',la,lo,href:'https://open-meteo.com/',hrefText:'🌐 Open-Meteo',lic:'Open-Meteo (CC BY 4.0)'}}).sort((a,b)=>dir*(a.v-b.v))}}
const pamant_p2=m=>(m<10?'0':'')+m;
const pamant_LUNI=['ian.','feb.','mar.','apr.','mai','iun.','iul.','aug.','sept.','oct.','nov.','dec.'];
async function pamant_climate(){const p=pamant_loc(),j=await pamant_get(`https://power.larc.nasa.gov/api/temporal/monthly/point?parameters=T2M,T2M_MAX,T2M_MIN,PRECTOTCORR&community=RE&longitude=${p.lo.toFixed(2)}&latitude=${p.la.toFixed(2)}&start=1981&end=2025&format=JSON`,1440,pamant_slow());
 const q=j.properties.parameter,ys=[];for(let y=1981;y<=2025;y++)if(q.T2M[y+'13']>-900)ys.push(y);
 const T=ys.map(y=>[y,q.T2M[y+'13']]),R=ys.map(y=>[y,q.PRECTOTCORR[y+'13']*(y%4?365:366)]),avg=a=>a.reduce((s,x)=>s+x[1],0)/a.length,span=(a,x,z)=>a.filter(v=>v[0]>=x&&v[0]<=z);
 const d0=avg(span(T,1981,1990)),d1=avg(span(T,2016,2025)),top=(a,s)=>a.slice().sort((x,z)=>s*(z[1]-x[1]))[0];
 const ext=(k,s)=>{let b=null;for(const y of ys)for(let m=1;m<13;m++){const v=q[k][y+pamant_p2(m)];if(v>-900&&(!b||s*(v-b[0])>0))b=[v,m,y]}return b};
 const mon=(x,z,m)=>avg(span(ys.map(y=>[y,q.T2M[y+pamant_p2(m)]]),x,z)),hi=ext('T2M_MAX',1),lo=ext('T2M_MIN',-1),warm=top(T,1),cold=top(T,-1),wet=top(R,1),dry=top(R,-1);
 const sign=v=>(v>0?'+':'')+pamant_nr(v),card=(t,s,d,ic,chart)=>({t,s,d,ic,la:p.la,lo:p.lo,href:'https://power.larc.nasa.gov/data-access-viewer/',hrefText:'🌐 NASA POWER',lic:'NASA POWER (MERRA-2); liber, cu menționarea sursei',actions:chart?[pamant_act('📈 Grafic',async()=>chart())]:[]});
 const years=a=>()=>[pamant_chart(a.map(x=>[x[0],x[1]]),a===R?'mm':'°C',a===R?0:1)];
 return{note:pamant_trimite(p)+'NASA POWER. Model pe celule de circa 50 km.',items:[
  card(`Încălzire: ${sign(d1-d0)} °C`,`media anuală: ${pamant_nr(d0)} °C (1981–1990) → ${pamant_nr(d1)} °C (2016–2025)`,[[1981,1990],[1991,2000],[2001,2010],[2011,2020],[2016,2025]].map(([x,z])=>`${x}–${z}: ${pamant_nr(avg(span(T,x,z)))} °C`).join('\n'),'🌡',years(T)),
  card(`Cel mai cald an: ${warm[0]}`,`media ${pamant_nr(warm[1])} °C; cel mai rece: ${cold[0]} (${pamant_nr(cold[1])} °C)`,'','🔥',years(T)),
  card(`Recordul de căldură: ${pamant_nr(hi[0])} °C`,`${pamant_LUNI[hi[1]-1]} ${hi[2]} · recordul de frig: ${pamant_nr(lo[0])} °C (${pamant_LUNI[lo[1]-1]} ${lo[2]})`,'Extreme pe 1981–2025, din model; stațiile meteo pot arăta altceva.','🌡'),
  card('Lună cu lună: atunci și acum','temperatura medie 1981–1990 → 2016–2025',pamant_LUNI.map((n,i)=>`${n}: ${pamant_nr(mon(1981,1990,i+1))} → ${pamant_nr(mon(2016,2025,i+1))} °C (${sign(mon(2016,2025,i+1)-mon(1981,1990,i+1))})`).join('\n'),'📅'),
  card(`Precipitații: ${pamant_nr(avg(R),0)} mm pe an`,`cel mai ploios: ${wet[0]} (${pamant_nr(wet[1],0)} mm); cel mai secetos: ${dry[0]} (${pamant_nr(dry[1],0)} mm)`,'Ploaie și zăpadă topită, media 1981–2025.','🌧',years(R))]}}
/* serviciul NOAA răspunde uneori doar cu o parte din stații (din SUA): se mai cere o dată, cu altă adresă */
const pamant_SLU='https://api.tidesandcurrents.noaa.gov/dpapi/prod/webapi/product/sealvltrends.json?';
let pamant_SL=null;
async function pamant_trends(){let best=[];for(let i=0;i<5&&!pamant_SL;i++){const l=(await hub_json(pamant_SLU+'units=metric'+(i?'&_='+Date.now():''),pamant_slow())).SeaLvlTrends||[];if(l.length>best.length)best=l;if(l.length>400)pamant_SL=l}return pamant_SL||best}
async function pamant_sea(europe,{q,page}){const all=await pamant_trends(),p=pamant_loc();
 if(europe&&!all.some(s=>s.affil==='Global'))throw Error('parțial');
 let l=all.filter(s=>pamant_has(q,s.stationName));
 if(europe)l=l.filter(s=>s.latitude>34&&s.latitude<72&&s.longitude>-25&&s.longitude<43);
 l=europe?l.map(s=>[s,pamant_km({la:s.latitude,lo:s.longitude},p)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]):l.slice().sort((a,b)=>b.trend-a.trend);
 const {items,more}=pamant_page(l,page);
 return{more,note:(all.length>400?'':'NOAA a trimis acum doar o parte din stații. ')+(europe?'Cele mai apropiate de locul ales întâi. ':'De la cea mai rapidă creștere la scădere. ')+'Nivelul e față de uscat: unde pământul se ridică (ca în Scandinavia), marea pare să scadă.',items:items.map(s=>({t:s.stationName,s:`${s.trend>0?'+':''}${pamant_nr(s.trend,2)} mm pe an (≈ ${pamant_nr(s.trend*10,0)} cm pe secol)`,d:`Măsurători ${String(s.startDate).slice(-4)}–${String(s.endDate).slice(-4)}, eroare ±${pamant_nr(s.trendError,2)} mm/an.`,ic:s.trend>0?'📈':'📉',la:s.latitude,lo:s.longitude,
  href:`https://tidesandcurrents.noaa.gov/trends-and-extremes/main-product.html?tab=trends&plot=relative-sea-level-change&station-id=${encodeURIComponent(s.stationId)}`,hrefText:'🌐 Graficul NOAA',lic:'NOAA Tides & Currents; date din afara SUA: PSMSL',
  actions:[pamant_act('📈 În timp',async()=>{const u=`${pamant_SLU}station=${encodeURIComponent(s.stationId)}&details=monthlymeans&units=metric&trendType=${encodeURIComponent(s.trendType||'SINGLE')}`,g=new Map();
   let m={};for(let i=0;i<4&&m.stationID!==s.stationId;i++)m=await hub_json(u+(i?'&_='+Date.now():''),pamant_slow());
   if(m.stationID!==s.stationId)throw Error('parțial');
   for(const x of m.data||[]){const v=x.mslDeseasonalized;if(v==null)continue;(g.get(x.year)||g.set(x.year,[]).get(x.year)).push(v)}
   const a=Array.from(g).filter(x=>x[1].length>7).map(([y,v])=>[y,v.reduce((s,z)=>s+z,0)/v.length]);
   return[pamant_chart(a.map(([y,v])=>[y,(v-a[0][1])*100]),'cm',1),P('Media pe an, față de primul an din grafic.')]})]}))}}

/* ---------- 🧪 calitatea apei ---------- */
const pamant_WQ={WT:['apă','°C',1],O2:['oxigen','mg/l',1],PH:['pH','',1],LF:['conductivitate','µS/cm',0],TR:['turbiditate','',1]};
async function pamant_wqde({q,page}){const min=Date.now()-2*864e5,l=(await pamant_pegel()).map(s=>({s,ts:(s.timeseries||[]).filter(t=>pamant_WQ[t.shortname]&&t.currentMeasurement&&Date.parse(t.currentMeasurement.timestamp)>min)})).filter(r=>r.ts.length&&pamant_has(q,r.s.longname,r.s.water.shortname,r.s.water.longname));
 const {items,more}=pamant_page(l.sort((a,b)=>b.ts.length-a.ts.length||a.s.longname.localeCompare(b.s.longname)),page);
 return{more,note:'Râuri, canale și estuare din Germania; stațiile cu cei mai mulți parametri întâi. Valori brute de la senzori: pot exista erori.',items:items.map(({s,ts})=>{const u=t=>t.unit&&t.unit!=='--'?t.unit:pamant_WQ[t.shortname][1];
  return Object.assign({t:pamant_deName(s),s:ts.map(t=>`${pamant_WQ[t.shortname][0]} ${pamant_nr(t.currentMeasurement.value,pamant_WQ[t.shortname][2])} ${u(t)}`.trim()).join(' · '),d:'Măsurat '+pamant_zi(ts[0].currentMeasurement.timestamp)+'.',ic:'🧪',actions:ts.slice(0,3).map(t=>pamant_deChart(s,t.shortname,u(t),'📈 '+pamant_up(pamant_WQ[t.shortname][0]),pamant_WQ[t.shortname][2]))},pamant_deLink(s))})}}
const pamant_USQ=['01463500','01477050','01646500','01184000','03612600','06934500','07374000','09380000','14211720','04157005'];
async function pamant_wqus(){const by=await pamant_latest(`monitoring_location_id=${pamant_USQ.map(x=>'USGS-'+x)}&parameter_code=${pamant_WQP}`);
 const info=new Map(pamant_US.concat([['01477050','Delaware la Chester, Pennsylvania',39.837,-75.366]]).map(x=>[x[0],x]));
 return{note:'Senzorii USGS din râuri mari: temperatură, oxigen dizolvat, pH, conductivitate, turbiditate.',items:pamant_USQ.map(c=>{const [,n,la,lo]=info.get(c),x=pamant_usCard('USGS-'+c,n,by.get('USGS-'+c),la,lo,pamant_WQP);x.ic='🧪';return x})}}

/* ---------- rubrica ---------- */
const pamant_cats=()=>[
 {id:'vulcani',ic:'🌋',n:'Vulcani',subs:[
  {id:'alerte',ic:'🚨',n:'Alerte în SUA',load:pamant_alerts},{id:'japonia',ic:'🇯🇵',n:'Japonia',load:pamant_japan},{id:'nz',ic:'🇳🇿',n:'Noua Zeelandă',load:pamant_nz},
  {id:'camere',ic:'📷',n:'Camere în Hawaii',load:pamant_cams},{id:'buletine',ic:'📰',n:'Buletine USGS',load:pamant_notices},{id:'sua',ic:'🗺',n:'Toți din SUA',ph:'Caută un vulcan sau o regiune…',load:pamant_usv},
  {id:'celebre',ic:'🏛',n:'Erupții celebre',ph:'Caută o erupție sau o țară…',load:a=>pamant_erupt((x,y)=>y.n-x.n,a)},{id:'recente',ic:'🕒',n:'Cele mai noi erupții',load:a=>pamant_erupt((x,y)=>y.key-x.key,a)},
  {id:'noroi',ic:'♨',n:'Vulcani noroioși',load:pamant_mud}]},
 {id:'rauri',ic:'🏞',n:'Râuri și inundații',subs:[
  {id:'ro',ic:'🇷🇴',n:'România',load:()=>pamant_rivers(pamant_RO)},{id:'lume',ic:'🌍',n:'Marile fluvii',load:()=>pamant_rivers(pamant_WR)},{id:'langa',ic:'📌',n:'Lângă locul ales',load:pamant_riverNear},
  {id:'avert',ic:'⚠',n:'Inundații în Anglia',load:pamant_floods},{id:'anglia',ic:'🇬🇧',n:'Niveluri în Anglia',load:pamant_levels},{id:'germania',ic:'🇩🇪',n:'Germania',ph:'Caută un râu sau un oraș…',load:pamant_de},
  {id:'franta',ic:'🇫🇷',n:'Franța',load:pamant_fr},{id:'sua',ic:'🇺🇸',n:'Râuri mari din SUA',load:pamant_usBig},{id:'sualanga',ic:'📍',n:'SUA, lângă locul ales',load:a=>pamant_usAround(pamant_FLOW,.3,a.page)}]},
 {id:'maree',ic:'🌊',n:'Maree și ocean',subs:[
  {id:'porturi',ic:'⚓',n:'Maree în porturi',load:pamant_ports},{id:'langa',ic:'📌',n:'Maree lângă locul ales',load:pamant_tideNear},{id:'toate',ic:'🔎',n:'Toate stațiile SUA',ph:'Caută un port sau un stat (ex.: WA)…',load:pamant_tideAll},
  {id:'anglia',ic:'🇬🇧',n:'Maregrafe în Anglia',ph:'Caută un port…',load:pamant_ukTide},{id:'geamanduri',ic:'🛟',n:'Geamanduri',ph:'Caută după loc sau număr (engleză)…',load:a=>pamant_buoys(false,a)},{id:'tsunami',ic:'📡',n:'Senzori de tsunami',load:a=>pamant_buoys(true,a)},
  {id:'apa',ic:'🌡',n:'Apa la coastă',load:pamant_wtemp},{id:'satelit',ic:'🛰',n:'Oceanul din satelit',load:()=>pamant_OCEAN.map(pamant_ocean)}]},
 {id:'gheata',ic:'🧊',n:'Gheață și zăpadă',subs:[
  {id:'ghetari',ic:'🏔',n:'Ghețari atunci și acum',load:pamant_glaciers},{id:'arctica',ic:'⛄',n:'Gheața Arcticii',load:pamant_arctic},{id:'zapada',ic:'❄',n:'Zăpada din noiembrie',load:pamant_snow}]},
 {id:'clima',ic:'🌡',n:'Climă și temperaturi',subs:[
  {id:'frig',ic:'🥶',n:'Cele mai reci locuri',load:()=>pamant_temps(pamant_COLD,1)},{id:'cald',ic:'🥵',n:'Cele mai calde locuri',load:()=>pamant_temps(pamant_HOT,-1)},{id:'ro',ic:'🇷🇴',n:'România acum',load:()=>pamant_temps(pamant_ROT,1)},
  {id:'istorie',ic:'📈',n:'Clima locului ales',load:pamant_climate},{id:'mareeuropa',ic:'🌊',n:'Nivelul mării în Europa',load:a=>pamant_sea(true,a)},{id:'marelume',ic:'🌐',n:'Nivelul mării în lume',ph:'Caută o stație (engleză)…',load:a=>pamant_sea(false,a)}]},
 {id:'apa',ic:'🧪',n:'Calitatea apei',subs:[
  {id:'germania',ic:'🇩🇪',n:'Germania',ph:'Caută un râu sau un oraș…',load:pamant_wqde},{id:'sua',ic:'🇺🇸',n:'Râuri mari din SUA',load:pamant_wqus},{id:'langa',ic:'📍',n:'SUA, lângă locul ales',load:a=>pamant_usAround(pamant_WQP,.5,a.page)}]}];
const pamant_foot=()=>[['USGS (domeniu public)','https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits'],['JMA (PDL 1.0)','https://www.jma.go.jp/jma/en/copyright.html'],['GeoNet (CC BY 3.0 NZ)','https://www.geonet.org.nz/policy'],['NASA GIBS','https://nasa-gibs.github.io/gibs-api-docs/'],['NASA POWER','https://power.larc.nasa.gov/docs/referencing/'],['NOAA Tides & Currents','https://tidesandcurrents.noaa.gov/disclaimers.html'],['IOOS','https://ioos.noaa.gov/data/data-standards/'],['This uses Environment Agency flood and river level data from the real-time data API (Beta), OGL v3','https://environment.data.gov.uk/flood-monitoring/doc/reference'],['PEGELONLINE (DL-DE Zero)','https://www.govdata.de/dl-de/zero-2-0'],['Hub’Eau (Licence Ouverte)','https://www.etalab.gouv.fr/licence-ouverte-open-licence/'],['Open-Meteo (CC BY 4.0)','https://open-meteo.com/en/licence'],['PSMSL','https://psmsl.org/data/obtaining/'],['Wikidata (CC0)','https://www.wikidata.org/wiki/Wikidata:Licensing'],['Wikimedia Commons','https://commons.wikimedia.org/wiki/Commons:Licensing']].map(([t,u])=>hub_link(t,u,''));
function mod_pamant(){start();hub_css();
 if(!document.getElementById('pamantcss'))document.head.append(el('style',{id:'pamantcss',textContent:pamant_CSS}));
 const box=el('div');pamant_BOX=box;
 const draw=()=>{if(xL)xL.clearLayers();box.replaceChildren(hub({key:'ubq_pamant',layer:()=>xL,cats:pamant_cats(),foot:pamant_foot()}))};
 panel('🌋 Pământul viu',P('Vulcani, râuri și inundații, maree, gheață, climă și calitatea apei: date deschise, multe în direct.'),el('div',{className:'bar'},B('🔄 Actualizează locul ales',draw)),box,
  el('small',{textContent:'Datele se cer direct serviciilor publice, care îți văd adresa IP. „Lângă locul ales” folosește locul de pe hartă sau din player, nu GPS-ul.'}));
 draw()}
