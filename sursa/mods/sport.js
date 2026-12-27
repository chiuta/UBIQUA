/* SPDX-License-Identifier: Apache-2.0
   Sport: arene lângă locul ales, sport românesc, olimpism, câștigători de competiții, cifre europene și seturi de date deschise.
   Wikidata (CC0), Wikimedia Commons (licență pe fișier), OpenStreetMap (ODbL), Eurostat, data.europa.eu (metadate CC0, inclusiv catalogul data.gov.ro). */
function mod_sport(){
 const sport_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
 const sport_EP=['https://query.wikidata.org/sparql','https://query-next.wikidata.org/sparql'];
 const sport_PFX='PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX p: <http://www.wikidata.org/prop/> PREFIX ps: <http://www.wikidata.org/prop/statement/> PREFIX pq: <http://www.wikidata.org/prop/qualifier/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX bd: <http://www.bigdata.com/rdf#> PREFIX geo: <http://www.opengis.net/ont/geosparql#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/> ';
 const sport_N=24,sport_PIC=new Map();
 /* al doilea server numai dacă primul nu merge; o limită de cereri nu se ocolește; „local” = interogare specifică Blazegraph, fără rezervă */
 async function sport_q(q,local){let err;for(const ep of sport_EP.slice(0,local?1:2)){
  try{const j=await hub_json(ep+'?format=json&query='+encodeURIComponent(sport_PFX+q),{headers:{Accept:'application/sparql-results+json'},signal:AbortSignal.timeout(40000)});return j.results.bindings}
  catch(e){if(e.message==='429'||e.message==='403')throw e;err=e}}throw err}
 const sport_v=(b,k)=>b[k]?b[k].value:'';
 const sport_id=u=>/Q\d+$/.exec(u)?u.slice(u.lastIndexOf('/')+1):'';
 const sport_lab=(x,v)=>`OPTIONAL{${x} rdfs:label ?${v}_ro FILTER(LANG(?${v}_ro)="ro")} OPTIONAL{${x} rdfs:label ?${v}_mu FILTER(LANG(?${v}_mu)="mul")} OPTIONAL{${x} rdfs:label ?${v}_en FILTER(LANG(?${v}_en)="en")} BIND(COALESCE(?${v}_ro,?${v}_mu,?${v}_en) AS ?${v}) `;
 const sport_pt=v=>{const m=/Point\((-?[\d.]+) (-?[\d.]+)\)/.exec(v);return m?[+m[2],+m[1]]:null};
 const sport_file=u=>{const k=u.indexOf('Special:FilePath/');if(k<0)return'';try{return decodeURIComponent(u.slice(k+17)).replace(/_/g,' ')}catch(e){return''}};
 const sport_wd=q=>'https://www.wikidata.org/wiki/'+q;
 const sport_like=(q,v)=>{const s=String(q||'').toLowerCase().replace(/["\\\n\r]/g,' ').trim();return s?`FILTER(CONTAINS(LCASE(STR(?${v})),"${s}")) `:''};
 const sport_open=u=>window.open(u,'_blank','noopener');
 /* fotografii: numai cele cu licență liberă, cu autor și licență pe fișă */
 async function sport_photos(items){
  const need=[];for(const x of items)if(x.file&&!sport_PIC.has(x.file)&&need.indexOf(x.file)<0)need.push(x.file);
  try{for(let k=0;k<need.length;k+=40){
    const j=await hub_json('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=500&iiextmetadatafilter=LicenseShortName|Artist&titles='+encodeURIComponent(need.slice(k,k+40).map(f=>'File:'+f).join('|')),{headers:sport_UA});
    const q=j.query||{},back=new Map((q.normalized||[]).map(n=>[n.to,n.from]));
    for(const g of q.pages||[]){const i=g.imageinfo&&g.imageinfo[0],m=i&&i.extmetadata||{},l=hub_text(m.LicenseShortName&&m.LicenseShortName.value),ok=/^(cc0|cc[ -]by([ -]sa)?([ -][\d.]+|$)|public domain|pd\b)/i.test(l)&&!/\b(nc|nd)\b/i.test(l);
     sport_PIC.set((back.get(g.title)||g.title).replace(/^File:/,''),ok?{src:i.thumburl,page:i.descriptionurl,lic:'Foto: '+(hub_text(m.Artist&&m.Artist.value).slice(0,80)||'autor pe Wikimedia Commons')+' · '+l}:null)}}}
  catch(e){}
  for(const x of items){const p=sport_PIC.get(x.file);if(!p)continue;x.img=p.src;x.lic=p.lic+' · date: Wikidata (CC0)';x.actions=[['📷 Pagina fotografiei',()=>sport_open(p.page)]]}
  return items}
 const sport_loc=()=>{const p=placeNow();return p&&Number.isFinite(+p.la)?p:{la:44.4268,lo:26.1025,n:'București'}};

 /* ---------- arene lângă loc (Wikidata) ---------- */
 const sport_near=(id,ic,n,cls,r,path)=>({id,ic,n,load:async()=>{const p=sport_loc();
  const rows=await sport_q(`SELECT ?i ?km (SAMPLE(?c) AS ?pt) (SAMPLE(?lb) AS ?name) (SAMPLE(?g) AS ?img) (MAX(?cp) AS ?cap) WHERE{{SELECT ?i (MIN(?d) AS ?km) (SAMPLE(?co) AS ?c) WHERE{SERVICE wikibase:around{?i wdt:P625 ?co. bd:serviceParam wikibase:center "Point(${(+p.lo).toFixed(3)} ${(+p.la).toFixed(3)})"^^geo:wktLiteral. bd:serviceParam wikibase:radius "${r}". bd:serviceParam wikibase:distance ?d.} VALUES ?cl{${cls}} ?i ${path||'wdt:P31/wdt:P279*'} ?cl.} GROUP BY ?i ORDER BY ?km LIMIT 48} ${sport_lab('?i','lb')}OPTIONAL{?i wdt:P18 ?g} OPTIONAL{?i wdt:P1083 ?cp}} GROUP BY ?i ?km ORDER BY ?km`,true);
  const items=rows.map(b=>{const t=sport_v(b,'name'),pt=sport_pt(sport_v(b,'pt')),q=sport_id(sport_v(b,'i')),cap=+sport_v(b,'cap');
   return t&&pt?{t,s:[kmText(+sport_v(b,'km')),cap?cap.toLocaleString('ro-RO')+' locuri':''].filter(Boolean).join(' · '),la:pt[0],lo:pt[1],ic,href:sport_wd(q),hrefText:'🌐 Wikidata',lic:'Wikidata (CC0)',file:sport_file(sport_v(b,'img'))}:null}).filter(Boolean);
  return{items:await sport_photos(items),note:`Față de: ${p.n}, pe o rază de ${r} km.`}}});
 /* ---------- locuri de mișcare (OpenStreetMap) ---------- */
 const sport_osm=(id,ic,n,filters,r)=>({id,ic,n,load:async()=>{const p=sport_loc(),l=await osmNear(p.la,p.lo,r,filters);
  return{note:`Față de: ${p.n}, rază ${r/1000} km. Poziția rotunjită pleacă spre serverul Overpass.`,items:l.slice(0,120).map(e=>({t:e.t['name:ro']||e.t.name||n+' (fără nume)',s:[kmText(e.km),e.t.sport&&e.t.sport.replace(/[_;]/g,' '),e.t.opening_hours].filter(Boolean).join(' · '),d:[e.t['addr:street']&&e.t['addr:street']+' '+(e.t['addr:housenumber']||''),e.t.fee==='no'?'Acces gratuit.':e.t.fee==='yes'?'Cu plată.':'',e.t.access==='private'?'Acces privat.':''].filter(Boolean).join('\n'),la:e.la,lo:e.lo,ic,href:hub_url(e.t.website)||`https://www.openstreetmap.org/?mlat=${e.la}&mlon=${e.lo}#map=18/${e.la}/${e.lo}`,hrefText:hub_url(e.t.website)?'🌐 Sit':'🗺 OpenStreetMap',lic:'© OpenStreetMap (ODbL)',actions:[['🧭 Traseu',()=>sport_open(dirURL(p,e))]]}))}}});

 /* ---------- cluburi și sportivi români ---------- */
 const sport_clubs=(id,ic,n,cls)=>({id,ic,n,ph:'Caută un club…',load:async({q,page})=>{
  const rows=await sport_q(`SELECT ?i ?sl (SAMPLE(?lb) AS ?name) (SAMPLE(?ct) AS ?city) (SAMPLE(?vl) AS ?venue) (SAMPLE(?c) AS ?pt) (MIN(?f) AS ?since) (SAMPLE(?w) AS ?web) WHERE{{SELECT ?i ?sl WHERE{?i wdt:P31 wd:${cls}; wdt:P17 wd:Q218; wikibase:sitelinks ?sl. ${q?`?i rdfs:label ?x FILTER(LANG(?x)="ro"||LANG(?x)="en"||LANG(?x)="mul") ${sport_like(q,'x')}`:''}} GROUP BY ?i ?sl ORDER BY DESC(?sl) ?i LIMIT ${sport_N} OFFSET ${page*sport_N}} ${sport_lab('?i','lb')}OPTIONAL{?i wdt:P159 ?hq. ${sport_lab('?hq','ct')}} OPTIONAL{?i wdt:P115 ?v. OPTIONAL{?v wdt:P625 ?c} ${sport_lab('?v','vl')}} OPTIONAL{?i wdt:P571 ?f} OPTIONAL{?i wdt:P856 ?w}} GROUP BY ?i ?sl ORDER BY DESC(?sl) ?i`);
  return{more:rows.length===sport_N,items:rows.map(b=>{const t=sport_v(b,'name'),pt=sport_pt(sport_v(b,'pt')),y=sport_v(b,'since').slice(0,4),web=hub_url(sport_v(b,'web')),k=sport_id(sport_v(b,'i'));
   return t?{t,s:[sport_v(b,'city'),/^\d{4}$/.test(y)?'din '+y:''].filter(Boolean).join(' · '),d:sport_v(b,'venue')&&'Arenă: '+sport_v(b,'venue'),la:pt&&pt[0],lo:pt&&pt[1],ic,href:web||sport_wd(k),hrefText:web?'🌐 Sit oficial':'🌐 Wikidata',lic:'Wikidata (CC0)'}:null}).filter(Boolean)}}});
 const sport_athletes=(id,ic,n,occ)=>({id,ic,n,ph:'Caută după nume…',load:async({q,page})=>{
  const rows=await sport_q(`SELECT ?i ?sl (SAMPLE(?lb) AS ?name) (SAMPLE(?g) AS ?img) (MIN(?bd) AS ?born) (SAMPLE(?pl) AS ?place) (SAMPLE(?w) AS ?wp) WHERE{{SELECT ?i ?sl WHERE{?i wdt:P106 wd:${occ}; wdt:P27 wd:Q218; wikibase:sitelinks ?sl. ${q?`?i rdfs:label ?x FILTER(LANG(?x)="ro"||LANG(?x)="en"||LANG(?x)="mul") ${sport_like(q,'x')}`:''}} GROUP BY ?i ?sl ORDER BY DESC(?sl) ?i LIMIT ${sport_N} OFFSET ${page*sport_N}} ${sport_lab('?i','lb')}OPTIONAL{?i wdt:P18 ?g} OPTIONAL{?i wdt:P569 ?bd} OPTIONAL{?i wdt:P19 ?b. ${sport_lab('?b','pl')}} OPTIONAL{?w schema:about ?i; schema:isPartOf <https://ro.wikipedia.org/>}} GROUP BY ?i ?sl ORDER BY DESC(?sl) ?i`);
  const items=rows.map(b=>{const t=sport_v(b,'name'),y=sport_v(b,'born').slice(0,4),wp=sport_v(b,'wp');
   return t?{t,s:[/^\d{4}$/.test(y)?'n. '+y:'',sport_v(b,'place')].filter(Boolean).join(' · '),ic,href:wp||sport_wd(sport_id(sport_v(b,'i'))),hrefText:wp?'📖 Wikipedia':'🌐 Wikidata',lic:'Wikidata (CC0)',file:sport_file(sport_v(b,'img'))}:null}).filter(Boolean);
  return{items:await sport_photos(items),more:rows.length===sport_N}}});

 /* ---------- olimpism ---------- */
 const sport_medals=(id,ic,n,re)=>({id,ic,n,load:async()=>{
  const rows=await sport_q('SELECT ?d ?l ?m ?n WHERE{?d wdt:P31 wd:Q26213387; wdt:P17 wd:Q218; rdfs:label ?l FILTER(LANG(?l)="en") OPTIONAL{?d p:P166 ?st. ?st ps:P166 ?m; pq:P1114 ?n}}');
  const M=new Map();for(const b of rows){const r=re.exec(sport_v(b,'l'));if(!r)continue;const y=+r[1];if(y>new Date().getFullYear())continue;
   let o=M.get(y);if(!o)M.set(y,o={y,q:sport_id(sport_v(b,'d')),c:{}});const m=sport_id(sport_v(b,'m'));if(m)o.c[m]=+sport_v(b,'n')}
  const items=Array.from(M.values()).sort((a,b)=>b.y-a.y).map(o=>{const g=o.c.Q15243387,s=o.c.Q15889641,z=o.c.Q15889643,has=g!==undefined||s!==undefined||z!==undefined,tot=(g||0)+(s||0)+(z||0);
   return{t:n+' '+o.y,s:has?`🥇 ${g||0} · 🥈 ${s||0} · 🥉 ${z||0} (total ${tot})`:'Numărul medaliilor nu e completat în Wikidata',ic,href:sport_wd(o.q),hrefText:'🌐 Wikidata',lic:'Wikidata (CC0)'}});
  return{items,note:'Delegațiile României. Cifrele sunt cele din Wikidata; unde lipsesc, spunem asta.'}}});
 const sport_medalists={id:'medaliati',ic:'🏅',n:'Medaliați',ph:'Caută un medaliat…',load:async({q,page})=>{
  const rows=await sport_q(`SELECT ?i ?g ?s ?z (SAMPLE(?lb) AS ?name) (SAMPLE(?im) AS ?img) (SAMPLE(?w) AS ?wp) WHERE{{SELECT ?i (SUM(IF(?m=wd:Q15243387,1,0)) AS ?g) (SUM(IF(?m=wd:Q15889641,1,0)) AS ?s) (SUM(IF(?m=wd:Q15889643,1,0)) AS ?z) WHERE{SELECT DISTINCT ?i ?st ?m WHERE{VALUES ?m{wd:Q15243387 wd:Q15889641 wd:Q15889643} ?i p:P1344 ?st. ?st pq:P166 ?m. {?i wdt:P27 wd:Q218} UNION {?i wdt:P1532 wd:Q218} ${q?`?i rdfs:label ?x FILTER(LANG(?x)="ro"||LANG(?x)="en"||LANG(?x)="mul") ${sport_like(q,'x')}`:''}}} GROUP BY ?i} ${sport_lab('?i','lb')}OPTIONAL{?i wdt:P18 ?im} OPTIONAL{?w schema:about ?i; schema:isPartOf <https://ro.wikipedia.org/>}} GROUP BY ?i ?g ?s ?z ORDER BY DESC(?g) DESC(?s) DESC(?z) ?i LIMIT ${sport_N} OFFSET ${page*sport_N}`);
  const items=rows.map(b=>{const t=sport_v(b,'name'),wp=sport_v(b,'wp');
   return t?{t,s:`🥇 ${sport_v(b,'g')} · 🥈 ${sport_v(b,'s')} · 🥉 ${sport_v(b,'z')}`,ic:'🏅',href:wp||sport_wd(sport_id(sport_v(b,'i'))),hrefText:wp?'📖 Wikipedia':'🌐 Wikidata',lic:'Wikidata (CC0)',file:sport_file(sport_v(b,'img'))}:null}).filter(Boolean);
  return{items:await sport_photos(items),more:rows.length===sport_N,note:'Lista cuprinde numai medaliile olimpice notate în Wikidata pe fișa sportivului, deci este incompletă.'}}};

 /* ---------- câștigători ---------- */
 const sport_comp=(id,ic,n,qid)=>({id,ic,n,load:async()=>{
  const rows=await sport_q(`SELECT ?s ?date (SAMPLE(?lb) AS ?name) (GROUP_CONCAT(DISTINCT ?xl;separator=" · ") AS ?win) WHERE{{SELECT ?s (MAX(?d) AS ?date) WHERE{?s wdt:P3450 wd:${qid}; wdt:P1346 ?y. ?s wdt:P585|wdt:P582|wdt:P580 ?d.} GROUP BY ?s ORDER BY DESC(?date) LIMIT 60} ?s wdt:P1346 ?x. ${sport_lab('?x','xl')}${sport_lab('?s','lb')}} GROUP BY ?s ?date ORDER BY DESC(?date)`);
  return{note:'Edițiile care au câștigătorul trecut în Wikidata; unele pot lipsi.',items:rows.map(b=>{const t=sport_v(b,'name'),w=sport_v(b,'win');
   return t&&w?{t,s:'🏆 '+w,ic,href:sport_wd(sport_id(sport_v(b,'s'))),hrefText:'🌐 Wikidata',lic:'Wikidata (CC0)'}:null}).filter(Boolean)}}});

 /* ---------- cifre (Eurostat) ---------- */
 const sport_stat=(id,ic,n,query,unit,note)=>({id,ic,n,load:async()=>{
  const j=await hub_json('https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'+query+'&lang=en&lastTimePeriod=3');
  const geo=j.dimension.geo.category,time=j.dimension.time.category.index,years=Object.keys(time).sort().reverse(),nt=years.length;
  /* pentru fiecare țară, cel mai recent an cu valoare (timpul e ultima dimensiune) */
  const last=c=>{for(const y of years){const v=j.value[geo.index[c]*nt+time[y]];if(v!==undefined)return{c,v,y}}return null};
  let names=null;try{names=new Intl.DisplayNames(['ro'],{type:'region'})}catch(e){}
  const name=c=>{if(c==='EU27_2020')return'Uniunea Europeană (27)';const k=c==='EL'?'GR':c==='UK'?'GB':c;try{return names.of(k)||geo.label[c]}catch(e){return geo.label[c]}};
  const list=Object.keys(geo.index).filter(c=>c.length===2||c==='EU27_2020').map(last).filter(Boolean).sort((a,b)=>b.v-a.v);
  return{note:note+' Ultimul an disponibil pentru fiecare țară.',items:list.map((x,i)=>({t:(x.c==='RO'?'⭐ ':'')+name(x.c),s:x.v.toLocaleString('ro-RO')+unit+' · '+x.y,d:`Locul ${i+1} din ${list.length} valori disponibile.`,ic,href:'https://ec.europa.eu/eurostat/databrowser/view/'+query.split('?')[0]+'/default/table?lang=en',hrefText:'📊 Eurostat',lic:'Eurostat (CC BY 4.0)'}))}}});

 /* ---------- seturi de date deschise (data.europa.eu; catalogul data.gov.ro este preluat acolo) ---------- */
 const sport_ml=o=>!o?'':typeof o==='string'?o:o.ro||o.en||o[Object.keys(o)[0]]||'';
 const sport_data=(id,ic,n,term,ro)=>({id,ic,n,ph:'Caută în seturi de date…',load:async({q,page})=>{
  const j=await hub_json('https://data.europa.eu/api/hub/search/search?filters=dataset&limit='+sport_N+'&page='+page+'&q='+encodeURIComponent(q?(term?term+' ':'')+q:term)+(ro?'&facets='+encodeURIComponent('{"catalog":["data-gov-ro"]}'):'')+'&includes=id,title,description,modified,publisher,catalog,distributions.format,distributions.license');
  const r=j.result;
  return{more:(page+1)*sport_N<r.count,note:r.count+' seturi de date'+(ro?' din data.gov.ro':'')+'. Fișierele se deschid de pe pagina setului.',items:r.results.map(x=>{const d=x.distributions||[],f=[],lic=d.map(k=>k.license&&sport_ml(k.license.label)).filter(Boolean)[0],when=(x.modified||'').slice(0,10);
   for(const k of d){const v=k.format&&(k.format.label||k.format.id);if(v&&f.indexOf(v)<0)f.push(v)}
   return{t:hub_text(sport_ml(x.title)),s:[x.publisher&&x.publisher.name,when,f.slice(0,3).join(', ')].filter(Boolean).join(' · '),d:hub_text(sport_ml(x.description)).slice(0,700),ic,href:'https://data.europa.eu/data/datasets/'+encodeURIComponent(x.id),hrefText:'📂 Setul de date',lic:'Licență: '+(lic||'vezi pagina setului')+' · '+sport_ml(x.catalog&&x.catalog.title)}})}}});

 start();
 panel('🏅 Sport',hub({key:'ubq_sport',layer:()=>xL,intro:'Arene lângă locul ales, sport românesc, olimpism, campioni și date deschise despre sport.',cats:[
  {id:'arene',ic:'🏟',n:'Arene lângă loc',subs:[
   sport_near('stadioane','🏟','Stadioane','wd:Q483110',40),
   sport_near('sali','🏛','Arene și patinoare','wd:Q641226 wd:Q12019965',60),
   sport_near('bazine','🏊','Bazine olimpice și ștranduri','wd:Q200023',100),
   sport_near('curse','🏎','Circuite și velodromuri','wd:Q2338524 wd:Q1777138 wd:Q830528',200,'wdt:P31'),
   sport_near('schi','⛷','Stațiuni de schi','wd:Q130003',250)]},
  {id:'miscare',ic:'🤸',n:'Fă mișcare',subs:[
   sport_osm('terenuri','⚽','Terenuri de sport',['["leisure"="pitch"]'],2000),
   sport_osm('centre','🏢','Centre sportive',['["leisure"="sports_centre"]','["leisure"="sports_hall"]'],5000),
   sport_osm('inot','🏊','Piscine',['["leisure"="swimming_pool"]["access"!="private"]["name"]','["leisure"="water_park"]'],10000),
   sport_osm('fitness','🏋','Săli de fitness',['["leisure"="fitness_centre"]'],3000),
   sport_osm('aparate','💪','Aparate în aer liber',['["leisure"="fitness_station"]'],5000),
   sport_osm('catarare','🧗','Escaladă și skate',['["sport"="climbing"]','["sport"="skateboard"]'],15000)]},
  {id:'cluburi',ic:'🇷🇴',n:'Cluburi din România',subs:[
   sport_clubs('fotbal','⚽','Fotbal','Q476028'),sport_clubs('handbal','🤾','Handbal','Q10517054'),sport_clubs('baschet','🏀','Baschet','Q13393265'),sport_clubs('polisportive','🏅','Cluburi sportive','Q847017')]},
  {id:'sportivi',ic:'🏃',n:'Sportivi români',subs:[
   sport_athletes('gimnastica','🤸','Gimnastică','Q16947675'),sport_athletes('tenis','🎾','Tenis','Q10833314'),sport_athletes('handbal','🤾','Handbal','Q12840545'),sport_athletes('fotbal','⚽','Fotbal','Q937857'),sport_athletes('atletism','🏃','Atletism','Q11513337'),sport_athletes('canotaj','🚣','Canotaj','Q13382576'),sport_athletes('scrima','🤺','Scrimă','Q13381863'),sport_athletes('box','🥊','Box','Q11338576'),sport_athletes('inot','🏊','Înot','Q10843402')]},
  {id:'olimpism',ic:'🥇',n:'România olimpică',subs:[
   sport_medals('vara','☀️','Jocurile de vară',/at the (\d{4}) Summer Olympics/),sport_medals('iarna','❄️','Jocurile de iarnă',/at the (\d{4}) Winter Olympics/),sport_medalists]},
  {id:'campioni',ic:'🏆',n:'Campioni',subs:[
   sport_comp('cm','⚽','Cupa Mondială','Q19317'),sport_comp('euro','🇪🇺','EURO','Q260858'),sport_comp('cmf','👟','Mondial feminin','Q19323'),sport_comp('copa','🌎','Copa América','Q178750'),sport_comp('africa','🌍','Cupa Africii','Q83145'),
   sport_comp('ucl','⭐','Liga Campionilor','Q18756'),sport_comp('uel','🥈','Europa League','Q18760'),sport_comp('liga1','🇷🇴','Liga I','Q237753'),sport_comp('cupa','🏆','Cupa României','Q1138388'),
   sport_comp('hand','🤾','EURO handbal feminin','Q309168'),sport_comp('rugby','🏉','CM de rugby','Q16640'),sport_comp('baschet','🏀','CM de baschet','Q26001'),
   sport_comp('davis','🎾','Cupa Davis','Q132377'),sport_comp('bjk','🎾','Cupa Billie Jean King','Q206984'),sport_comp('f1','🏎','Formula 1','Q1968'),sport_comp('wrc','🚗','Raliuri (WRC)','Q7852')]},
  {id:'cifre',ic:'📊',n:'Cifre europene',subs:[
   sport_stat('ocupare','👥','Locuri de muncă în sport','sprt_emp_sex?sex=T&unit=PC_EMP','% din angajați','Ponderea ocupării în sport.'),
   sport_stat('miscare','🚶','Cine face mișcare','hlth_ehis_pe9e?physact=MV_AERO&isced11=TOTAL&sex=T&age=TOTAL','%','Activitate fizică aerobică benefică sănătății (sondaj EHIS).'),
   sport_stat('public','🎟','Mers la meciuri','ilc_scp03?acl00=AC525&frequenc=GE1&sex=T&age=Y_GE16&isced11=TOTAL&unit=PC','%','Persoane care au fost cel puțin o dată la un eveniment sportiv în ultimele 12 luni.'),
   sport_stat('buget','💶','Bani publici','gov_10a_exp?cofog99=GF0801&sector=S13&na_item=TE&unit=PC_GDP','% din PIB','Cheltuieli publice pentru recreere și sport.')]},
  {id:'date',ic:'📂',n:'Date deschise',subs:[
   sport_data('rosport','🇷🇴','România: sport','sport',true),sport_data('rofed','🏛','România: cluburi și federații','cluburi sportive',true),sport_data('rodopaj','🧪','România: antidoping','dopaj',true),
   sport_data('baze','🏟','Europa: baze sportive','sports facilities',false),sport_data('piscine','🏊','Europa: piscine','swimming pools',false),sport_data('toate','🔎','Caută în toată Europa','sport',false)]}
 ],foot:[hub_link('Wikidata (CC0)','https://www.wikidata.org/wiki/Wikidata:Licensing',''),hub_link('Wikimedia Commons','https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia',''),hub_link('© OpenStreetMap (ODbL)','https://www.openstreetmap.org/copyright',''),
  hub_link('Eurostat (CC BY 4.0)','https://ec.europa.eu/eurostat/web/main/help/copyright-notice',''),hub_link('data.europa.eu','https://data.europa.eu/en/copyright-notice',''),hub_link('data.gov.ro','https://data.gov.ro','')]}))}
