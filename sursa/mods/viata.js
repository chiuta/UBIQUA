/* SPDX-License-Identifier: Apache-2.0
   Lumea vie: specii din GBIF (numai înregistrări CC0 și CC BY), nume și fișe din Wikidata (CC0), fotografii și sunete
   din Wikimedia Commons (numai licențe libere, cu autor pe fișă), arii protejate din Wikidata și OpenStreetMap. */
const viata_GBIF='https://api.gbif.org/v1/occurrence/search?',viata_N=20,viata_LIC='&license=CC0_1_0&license=CC_BY_4_0';
/* serverul QLever întâi: cel vechi se retrage în 2027 și nu termină la timp interogările pe clasificare (insecte) */
const viata_EP=['https://query-next.wikidata.org/sparql','https://query.wikidata.org/sparql'];
const viata_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
const viata_PFX='PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX schema: <http://schema.org/> ';
/* peștii nu au o clasă comună în clasificarea GBIF: clasele și ordinele lor */
const viata_FISH=[119,120,121,11881065,11500725,11733052,494,495,496,497,498,499,537,538,547,548,549,550,587,588,589,590,708,772,773,774,888,889,890,1067,1068,1069,1103,1104,1105,1106,1107,1153,1162,1163,1164,1165,1166,1167,1305,1306,1307,1308,1310,1311,1312,1313].map(k=>'&taxonKey='+k).join('');
const viata_GR=[['aves','🐦','Păsări','&taxonKey=212'],['mam','🦊','Mamifere','&taxonKey=359'],['rept','🦎','Reptile','&taxonKey=11592253&taxonKey=11418114&taxonKey=11493978&taxonKey=11569602'],['amf','🐸','Amfibieni','&taxonKey=131'],['pesti','🐟','Pești',viata_FISH],['ins','🦋','Insecte','&taxonKey=216'],['arah','🕷','Păianjeni și rude','&taxonKey=367'],['molu','🐚','Moluște','&taxonKey=52'],['plante','🌿','Plante','&taxonKey=6'],['ciup','🍄','Ciuperci','&taxonKey=5']];
const viata_AMEN='&iucnRedListCategory=CR&iucnRedListCategory=EN&iucnRedListCategory=VU';
/* stările IUCN din Wikidata: cod, nume, gravitate */
const viata_IUCN={Q211005:['LC','risc scăzut',1],Q3245245:['DD','date insuficiente',2],Q719675:['NT','aproape amenințată',3],Q278113:['VU','vulnerabilă',4],Q96377276:['EN','în pericol',5],Q219127:['CR','în pericol critic',6],Q239509:['EW','dispărută în natură',7],Q237350:['EX','dispărută',8]};
const viata_FAIMA=['Panthera leo','Panthera tigris','Loxodonta africana','Ailuropoda melanoleuca','Giraffa camelopardalis','Gorilla gorilla','Balaenoptera musculus','Ursus arctos','Canis lupus','Lynx lynx','Vulpes vulpes','Rupicapra rupicapra','Pelecanus onocrotalus','Ciconia ciconia','Aquila chrysaetos','Huso huso','Testudo hermanni','Lucanus cervus','Apis mellifera','Quercus robur','Leontopodium nivale','Amanita muscaria'];
const viata_mem={sp:new Map(),pic:new Map()};
const viata_qs=o=>Object.keys(o).map(k=>k+'='+encodeURIComponent(o[k])).join('&');
const viata_qid=u=>(/Q\d+$/.exec(u||'')||[''])[0];
const viata_val=(r,k)=>r[k]?r[k].value:'';
const viata_file=u=>{const m=/Special:FilePath\/(.+)$/.exec(u||'');if(!m)return'';try{return decodeURIComponent(m[1]).replace(/_/g,' ')}catch(e){return''}};
const viata_cap=s=>s?s[0].toUpperCase()+s.slice(1):'';
const viata_lang=()=>typeof UL==='string'&&/^[a-z]{2,3}$/.test(UL)?UL:'ro';
const viata_wiki=(t,l)=>'https://'+l+'.wikipedia.org/wiki/'+encodeURIComponent(t.replace(/ /g,'_'));
const viata_obs=n=>n.toLocaleString('ro')+(n===1?' observație':(n%100===0||n%100>19?' de':'')+' observații');
const viata_free=c=>/^(cc0|pd|public domain|cc[- ]by([- ]sa)?($|[- ]\d))/i.test(c);
/* licența unei fotografii din GBIF: numai CC0, CC BY, CC BY-SA */
const viata_mlic=s=>{s=String(s||'');if(/[-_]n[cd]([-_\/]|$)/i.test(s))return'';if(/publicdomain\/zero|cc0/i.test(s))return'CC0';
 const m=/licenses\/(by(?:-sa)?)\/(\d\.\d)/i.exec(s)||/^cc[ _-](by(?:[_-]sa)?)[ _-](\d[._]\d)/i.exec(s);return m?'CC '+m[1].toUpperCase().replace('_','-')+' '+m[2].replace('_','.'):''};

const viata_wait=s=>new Promise(ok=>setTimeout(ok,s*1000));
/* o singură reîncercare, după pauza cerută de server (sau la o întrerupere de rețea) */
async function viata_get(u,head,body){
 for(let k=0;;k++){
  let r;
  const opt={signal:AbortSignal.timeout(30000),headers:Object.assign({},head)};
  if(body){opt.method='POST';opt.body=body;opt.headers['Content-Type']='application/x-www-form-urlencoded'}
  try{r=await fetch(u,opt)}
  catch(e){if(k||e.name!=='TypeError')throw e;await viata_wait(3);continue}
  if(r.status===429&&!k){const w=+r.headers.get('retry-after')||2;if(w<=5){await viata_wait(w);continue}}
  if(!r.ok)throw Error(r.status);return r.json()}}
/* al doilea server numai dacă primul nu merge; o limită de cereri nu se ocolește */
async function viata_sparql(q){
 /* serverele refuză adresele lungi: atunci interogarea pleacă prin POST */
 const data='query='+encodeURIComponent(viata_PFX+q),post=data.length>3000;
 let err;
 for(const ep of viata_EP){
  try{return(await viata_get(ep+'?format=json'+(post?'':'&'+data),Object.assign({Accept:'application/sparql-results+json'},viata_UA),post?data:'')).results.bindings}
  catch(e){if(e.message==='429'||e.message==='403')throw e;err=e}}
 throw err}
/* arii protejate din OpenStreetMap într-un dreptunghi de ±r km („around” expiră la contururile mari) */
async function viata_osm(la,lo,r){
 const dy=r/111,dx=r/(111*Math.max(Math.cos(la*Math.PI/180),.2)),box=[la-dy,lo-dx,la+dy,lo+dx].map(v=>v.toFixed(3)).join(',');
 const q='[out:json][timeout:25][bbox:'+box+'];(nwr["boundary"~"^(protected_area|national_park)$"]["name"];nwr["leisure"="nature_reserve"]["name"];);out center tags 500;';
 const j=await viata_get(OSM_URLS[0],null,'data='+encodeURIComponent(q));
 if(/runtime error/i.test(j.remark||''))throw Error('504');
 return(j.elements||[]).map(e=>{const c=e.center||e;return c.lat==null?null:{la:c.lat,lo:c.lon,t:e.tags||{},km:km([la,lo],[c.lat,c.lon])}}).filter(Boolean).sort((a,b)=>a.km-b.km)}
/* licență, autor și adrese pentru fișierele Commons (fotografii și sunete); fără licență liberă → null */
async function viata_media(files){
 const mem=viata_mem.pic,need=Array.from(new Set(files.filter(f=>f&&!mem.has(f))));
 for(let i=0;i<need.length;i+=30){
  /* titles nu stă la coadă: o adresă terminată în „.ogg” e luată de unele filtre drept fișier audio */
  const par={action:'query',titles:need.slice(i,i+30).map(f=>'File:'+f).join('|'),format:'json',formatversion:'2',prop:'videoinfo',viprop:'url|size|mime|extmetadata|derivatives',viurlwidth:'330',viextmetadatafilter:'License|LicenseShortName|Artist|Credit',origin:'*'};
  /* răspunsul poate veni în bucăți (continue) */
  for(let n=0,cont={};cont&&n<6;n++){
   const j=await viata_get('https://commons.wikimedia.org/w/api.php?'+viata_qs(Object.assign({},par,cont)),viata_UA);
   if(j.error)throw Error(j.error.code==='ratelimited'?'429':j.error.code);
   const q=j.query||{},back=new Map((q.normalized||[]).map(x=>[x.to,x.from]));cont=j.continue;
   for(const g of q.pages||[]){
    const f=String(back.get(g.title)||g.title).replace(/^File:/,''),v=g.videoinfo&&g.videoinfo[0];
    if(!v){if(g.missing)mem.set(f,null);continue}
    const m=v.extmetadata||{},txt=k=>hub_text(m[k]&&m[k].value),lic=txt('LicenseShortName'),img=/^image\//.test(v.mime),src=v.thumburl||'',mp3=(v.derivatives||[]).filter(d=>d.type==='audio/mpeg')[0];
    mem.set(f,lic&&viata_free(txt('License')||lic)?{lic,page:hub_url(v.descriptionurl),by:(txt('Artist')||txt('Credit')||'autor nespecificat').slice(0,70),
     src:img?src:mp3?mp3.src:v.url,
     big:!img?'':v.width>960?src.replace(/([\/-])330px-/,'$1960px-'):/\.(jpe?g|png|gif|webp)(\?|$)/i.test(v.url)?v.url:src}:null)}}}}
function viata_info(r){
 const sci=viata_val(r,'sci'),wt=viata_val(r,'wt'),lab=viata_val(r,'lab');
 const name=[wt.replace(/ \(.*\)$/,''),lab].concat(viata_val(r,'cn').split('|')).filter(s=>s&&norm(s)!==norm(sci))[0]||sci||lab;
 return{q:viata_qid(r.x.value),sci,name:viata_cap(name),wt,desc:viata_val(r,'desc'),img:viata_file(viata_val(r,'img')),snd:viata_file(viata_val(r,'snd')),st:viata_IUCN[viata_qid(viata_val(r,'st'))],gb:viata_val(r,'gb')}}
/* fișele speciilor din Wikidata după cheia GBIF (gbif), codul Wikidata (qid) sau numele științific (sci), în ordinea cerută */
async function viata_species(mode,keys){
 const mem=viata_mem.sp,l=viata_lang(),need=keys.filter(k=>k&&!mem.has(mode+k));
 if(need.length){
  const k=mode==='qid'?'':'?k ',src=mode==='qid'?'VALUES ?x{'+need.map(q=>'wd:'+q).join(' ')+'}':'VALUES ?k{'+need.map(v=>'"'+v+'"').join(' ')+'} ?x wdt:'+(mode==='gbif'?'P846':'P225')+' ?k.';
  const b=await viata_sparql(`SELECT ${k}?x (SAMPLE(?s) AS ?sci) (SAMPLE(?n) AS ?lab) (GROUP_CONCAT(DISTINCT ?c;separator="|") AS ?cn) (SAMPLE(?i) AS ?img) (SAMPLE(?a) AS ?snd) (SAMPLE(?u) AS ?st) (SAMPLE(?g) AS ?gb) (SAMPLE(?t) AS ?wt) (SAMPLE(?d) AS ?desc) WHERE{${src} OPTIONAL{?x wdt:P225 ?s} OPTIONAL{?x rdfs:label ?n FILTER(LANG(?n)="${l}")} OPTIONAL{?x wdt:P1843 ?c FILTER(LANG(?c)="${l}")} OPTIONAL{?x wdt:P18 ?i FILTER(!REGEX(STR(?i),"svg$","i"))} OPTIONAL{?x wdt:P51 ?a} OPTIONAL{?x wdt:P141 ?u} OPTIONAL{?x wdt:P846 ?g} OPTIONAL{?w schema:about ?x; schema:isPartOf <https://${l}.wikipedia.org/>; schema:name ?t} OPTIONAL{?x schema:description ?d FILTER(LANG(?d)="${l}")}} GROUP BY ${k}?x`);
  for(const r of b){const key=mode+(mode==='qid'?viata_qid(r.x.value):viata_val(r,'k')),v=viata_info(r),old=mem.get(key);if(!old||!old.img&&v.img)mem.set(key,v)}}
 return keys.map(k=>mem.get(mode+k)||null)}
/* arii protejate: nume, fotografie și coordonate din Wikidata */
async function viata_areas(ids){
 const out={},l=viata_lang();if(!ids.length)return out;
 const b=await viata_sparql(`SELECT ?x (SAMPLE(?n) AS ?lab) (SAMPLE(?e) AS ?en) (SAMPLE(?i) AS ?img) (SAMPLE(?c) AS ?pt) (SAMPLE(?d) AS ?desc) (SAMPLE(?t) AS ?wt) (SAMPLE(?k) AS ?land) WHERE{VALUES ?x{${ids.map(q=>'wd:'+q).join(' ')}} OPTIONAL{?x rdfs:label ?n FILTER(LANG(?n)="${l}")} OPTIONAL{?x rdfs:label ?e FILTER(LANG(?e)="en")} OPTIONAL{?x wdt:P18 ?i} OPTIONAL{?x wdt:P625 ?c} OPTIONAL{?x schema:description ?d FILTER(LANG(?d)="${l}")} OPTIONAL{?w schema:about ?x; schema:isPartOf <https://${l}.wikipedia.org/>; schema:name ?t} OPTIONAL{?x wdt:P17 ?p. ?p rdfs:label ?k FILTER(LANG(?k)="${l}")}} GROUP BY ?x`);
 for(const r of b){const q=viata_qid(r.x.value),p=/point\(\s*(-?[\d.]+)\s+(-?[\d.]+)/i.exec(viata_val(r,'pt')),wt=viata_val(r,'wt');
  out[q]={q,name:viata_cap(viata_val(r,'lab')||wt||viata_val(r,'en'))||q,wt,desc:viata_val(r,'desc'),land:viata_val(r,'land'),img:viata_file(viata_val(r,'img')),la:p?+p[2]:null,lo:p?+p[1]:null}}
 return out}

const viata_open=u=>window.open(u,'_blank','noopener');
const viata_src=(t,f)=>f&&f.page?[[t,()=>viata_open(f.page)]]:[];
function mod_viata(){start();
 let gps=null,root=null,dots=[],roKeys=null;
 const rad=new Map(),osm=new Map(),places=[];
 const clearDots=()=>{dots.forEach(d=>d.remove());dots=[]};
 onStop(clearDots);
 const warnText='Fotografiile nu au putut fi încărcate acum (rețea sau Wikimedia ocupat).';
 const media=async list=>{try{await viata_media(list.reduce((a,v)=>a.concat(v.img,v.snd),[]));return''}catch(e){return warnText}};
 /* observațiile unei specii, pe hartă */
 const onMap=async(v,scope,btn)=>{const t=btn.textContent;btn.disabled=true;btn.textContent='⏳ Caut observațiile…';
  try{const j=await viata_get(viata_GBIF+'taxonKey='+v.gb+scope+viata_LIC+'&hasCoordinate=true&limit=300');
   const list=(j.results||[]).filter(o=>Number.isFinite(o.decimalLatitude)&&Number.isFinite(o.decimalLongitude));
   if(!list.length){btn.textContent='Nicio observație cu poziție';return}
   clearDots();
   for(const o of list){const d=el('div',{},el('b',{textContent:v.name}),el('div',{textContent:[(o.eventDate||'').slice(0,10),o.locality||o.stateProvince,o.recordedBy].filter(Boolean).join(' · ')}),hub_link('Observația pe GBIF','https://www.gbif.org/occurrence/'+o.key,''));
    dots.push(L.circleMarker([o.decimalLatitude,o.decimalLongitude],{radius:6,color:'#0891b2',fillOpacity:.8}).bindPopup(d).addTo(xL))}
   reveal($('map'));map.invalidateSize();map.fitBounds(L.latLngBounds(list.map(o=>[o.decimalLatitude,o.decimalLongitude])),{maxZoom:11,padding:[20,20]});$('map').scrollIntoView({block:'center'});
   btn.textContent=t}
  catch(e){btn.textContent='Nu am putut încărca observațiile'}
  finally{btn.disabled=false}};
 const card=(v,o)=>{
  const p=viata_mem.pic.get(v.img),a=viata_mem.pic.get(v.snd),st=v.st,l=viata_lang(),acts=[];
  if(map&&v.gb)acts.push(['🗺 Observații pe hartă',e=>onMap(v,o.scope||'',e.currentTarget)]);
  if(v.gb)acts.push(['🧬 Specia pe GBIF',()=>viata_open('https://www.gbif.org/species/'+v.gb)]);
  acts.push(...viata_src('🖼 Fotografia pe Commons',p),...viata_src('🎵 Sunetul pe Commons',a));
  return{t:v.name,ic:o.ic,img:p&&p.src,big:p&&p.big,audio:a&&a.src,actions:acts,
   s:[v.sci!==v.name?v.sci:'',st&&st[2]>2?'⚠ '+st[0]+' · '+st[1]:'',o.n?viata_obs(o.n):''].filter(Boolean).join(' · '),
   d:[viata_cap(v.desc),st?'Stare de conservare (IUCN): '+st[1]+' ('+st[0]+')':''].filter(Boolean).join('\n'),
   href:v.wt?viata_wiki(v.wt,l):v.q?'https://www.wikidata.org/wiki/'+v.q:'',hrefText:v.wt?'📖 Wikipedia':'🌐 Wikidata',
   lic:[p?'Foto: '+p.by+' · '+p.lic:'',a?'Sunet: '+a.by+' · '+a.lic:''].filter(Boolean).join(' · ')||'Date: '+(v.q?'Wikidata (CC0)':'GBIF')}};
 const fromQ=async(ids,o)=>{const list=(await viata_species('qid',ids)).filter(Boolean),warn=await media(list);return{items:list.map(v=>card(v,o)),warn}};
 /* cele mai observate specii: GBIF → Wikidata → Commons */
 const facet=async(f,page,n)=>{const j=await viata_get(viata_GBIF+f.slice(1)+viata_LIC+'&limit=0&facet=speciesKey&facetLimit='+(n||viata_N)+'&facetOffset='+page*viata_N);
  return((j.facets&&j.facets[0]&&j.facets[0].counts)||[]).filter(c=>/^\d+$/.test(c.name))};
 const fromFacet=async(c,o)=>{
  const sp=await viata_species('gbif',c.map(x=>x.name)),miss=[];
  /* GBIF își mai schimbă cheile: speciile negăsite după cheie se caută în Wikidata după numele științific */
  await Promise.all(c.map(async(x,i)=>{if(sp[i])return;try{const n=(await viata_get('https://api.gbif.org/v1/species/'+x.name)).canonicalName;if(n&&!/["\\]/.test(n))miss.push([i,n])}catch(e){}}));
  if(miss.length){let found=[];try{found=await viata_species('sci',miss.map(m=>m[1]))}catch(e){}
   miss.forEach(([i,n],k)=>{sp[i]=Object.assign({q:'',sci:n,name:n,wt:'',desc:'',img:'',snd:''},found[k],{gb:c[i].name})})}
  const warn=await media(sp.filter(Boolean));
  return{items:c.map((x,i)=>sp[i]&&card(sp[i],Object.assign({n:x.count},o))),warn}};
 const topSub=(g,filter,scope,note)=>({id:g[0],ic:g[1],n:g[2],load:async({page})=>{const c=await facet(filter,page);if(!c.length)return[];
  const r=await fromFacet(c,{ic:g[1],scope});return{items:r.items,more:c.length===viata_N,note:r.warn||note}}});
 const search={id:'caut',ic:'🔎',n:'Caută',ph:'Nume în română sau latină (ex.: urs, barză, stejar)',load:async({q,page})=>{
  if(!q){const list=(await viata_species('sci',viata_FAIMA)).filter(Boolean),warn=await media(list);return{items:list.map(v=>card(v,{ic:'🐾'})),note:warn||'Câteva specii cunoscute. Scrie un nume ca să cauți printre toate.'}}
  const n=norm(q).replace(/[^a-z0-9 -]+/g,' ').trim();if(n.length<2)return{items:[],note:'Scrie cel puțin două litere.'};
  /* fără diacritice în ce scrie omul: a, i, s, t se potrivesc și cu variantele românești */
  const rx=n.replace(/[aist]/g,c=>({a:'[aăâ]',i:'[iî]',s:'[sșş]',t:'[tțţ]'}[c])),l=viata_lang(),lat=n.length>3?` UNION {?x wdt:P225 ?s. FILTER(STRSTARTS(?s,"${viata_cap(n)}"))}`:'';
  const b=await viata_sparql(`SELECT DISTINCT ?x ?sl WHERE{{?w schema:about ?x; schema:isPartOf <https://${l}.wikipedia.org/>; schema:name ?t. FILTER(REGEX(?t,"(^|[ -])${rx}","i")) ?x wdt:P225 ?s0}${lat} ?x wikibase:sitelinks ?sl.} ORDER BY DESC(?sl) ?x LIMIT ${viata_N} OFFSET ${page*viata_N}`);
  const r=await fromQ(b.map(x=>viata_qid(x.x.value)),{ic:'🐾'});return{items:r.items,more:b.length===viata_N,note:r.warn}}};
 /* lângă un loc */
 const here=()=>{if(gps)return gps;const i=placeNow();return i&&Number.isFinite(+i.la)&&Number.isFinite(+i.lo)?{la:+i.la,lo:+i.lo,n:i.n||'locul ales'}:null};
 const coord=p=>p.la.toFixed(2)+','+p.lo.toFixed(2);
 /* în numele subcategoriei (care se salvează) intră un număr de ordine, nu coordonatele */
 const tag=p=>{if(!p)return'';const c=coord(p);if(places.indexOf(c)<0)places.push(c);return'p'+places.indexOf(c)};
 const geo=(p,r)=>'&geoDistance='+coord(p)+','+r+'km';
 const repick=c=>root.querySelector('.hub-cats button[data-c="'+c+'"]').click();
 const placeBar=(c,text,warn)=>el('div',{},P(text),...(warn?[P(warn)]:[]),el('div',{className:'bar'},B('🔄 Actualizează locul',()=>repick(c)),
  B('📍 Poziția mea (GPS)',()=>whereAmI().then(w=>{if(w&&root.isConnected){gps=w.gps?{la:+w.la,lo:+w.lo,n:'Poziția ta'}:null;repick(c)}})),
  ...(gps?[B('🎯 Locul ales în aplicație',()=>{gps=null;repick(c)})]:[])));
 const noPlace=c=>({items:[],note:placeBar(c,'Alege o cameră sau apropie harta de un loc.')});
 const nearSub=(p,id,ic,n,filter)=>({id:id+'@'+tag(p),ic,n,load:async({page})=>{
  if(!p)return noPlace('langa');
  const k=id+'@'+tag(p);let r=rad.get(k)||10,c;
  for(;;){c=await facet(geo(p,r)+filter,page);if(page||c.length>=8||r>=200)break;r=r<50?50:200}
  rad.set(k,r);
  const res=c.length?await fromFacet(c,{ic,scope:geo(p,r)}):{items:[]};
  return{items:res.items,more:c.length===viata_N,note:placeBar('langa','📍 '+p.n+' · rază de '+r+' km · cele mai observate specii primele. Spre GBIF pleacă numai coordonatele rotunjite (circa 1 km).',res.warn)}}});
 const photoSub=p=>({id:'foto@'+tag(p),ic:'📸',n:'Fotografii din teren',load:async({page})=>{
  if(!p)return noPlace('langa');
  const y=new Date().getFullYear(),k='foto@'+tag(p),l=viata_lang();let r=rad.get(k)||10,j;
  for(;;){j=await viata_get(viata_GBIF+geo(p,r).slice(1)+viata_LIC+'&mediaType=StillImage&year='+(y-1)+','+y+'&limit=40&offset='+page*40);if(page||j.count>=20||r>=200)break;r=r<50?50:200}
  rad.set(k,r);
  /* fără animale moarte (câmpul „vitality”, unde e completat) */
  const recs=(j.results||[]).filter(o=>o.vitality!=='dead').map(o=>{const m=(o.media||[]).filter(m=>m.type==='StillImage'&&viata_mlic(m.license)&&/^https:\/\//.test(m.identifier||''))[0];return m&&{o,m}}).filter(Boolean);
  const sci0=Array.from(new Set(recs.map(x=>x.o.species).filter(n=>n&&!/["\\]/.test(n)))),names={};
  if(sci0.length)try{(await viata_species('sci',sci0)).forEach((v,i)=>{if(v)names[sci0[i]]=v.name})}catch(e){}
  return{items:recs.map(({o,m})=>{
    const sci=o.species||o.scientificName||'',name=names[o.species]||sci||'Specie neidentificată',day=(o.eventDate||'').slice(0,10),d=new Date(day+'T12:00:00');
    const inat=/^(https:\/\/inaturalist-open-data\.s3\.amazonaws\.com\/photos\/\d+\/)original(\.\w+)/.exec(m.identifier);
    return{t:name,s:[sci!==name?sci:'',isNaN(d)?'':d.toLocaleDateString(l),o.locality||o.stateProvince||o.country].filter(Boolean).join(' · '),
     d:['Observat de: '+(o.recordedBy||'necunoscut'),'Date: '+(o.datasetName||'GBIF')+' · '+viata_mlic(o.license)].join('\n'),
     img:inat?inat[1]+'medium'+inat[2]:m.identifier,big:inat?inat[1]+'large'+inat[2]:'',ic:'📸',la:o.decimalLatitude,lo:o.decimalLongitude,
     href:'https://www.gbif.org/occurrence/'+o.key,hrefText:'🔬 Observația pe GBIF',lic:'Foto: '+String(m.creator||m.rightsHolder||o.recordedBy||'autor necunoscut').slice(0,70)+' · '+viata_mlic(m.license)+' · GBIF'}}),
   more:!j.endOfRecords,note:placeBar('langa','📍 '+p.n+' · rază de '+r+' km · fotografii din observații din '+(y-1)+'–'+y+'. Spre GBIF pleacă numai coordonatele rotunjite (circa 1 km).')}}});
 /* amenințate, după Wikidata */
 const iucnSub=(q,ic,n)=>({id:viata_IUCN[q][0].toLowerCase(),ic,n,load:async({page})=>{
  const b=await viata_sparql(`SELECT DISTINCT ?x ?sl WHERE{?x wdt:P141 wd:${q}; wikibase:sitelinks ?sl. FILTER EXISTS{?x wdt:P18 ?i} FILTER EXISTS{?x wdt:P225 ?s}} ORDER BY DESC(?sl) ?x LIMIT ${viata_N} OFFSET ${page*viata_N}`);
  const r=await fromQ(b.map(x=>viata_qid(x.x.value)),{ic:'🔴'});return{items:r.items,more:b.length===viata_N,note:r.warn||'Cele mai cunoscute specii din această categorie (după articolele din Wikipedia). Starea din Wikidata poate rămâne în urma Listei roșii.'}}});
 /* sunete: fără Commons nu există sunet, deci o eroare acolo se arată cu buton de reîncercare */
 const listen=async list=>{const s=list.filter(v=>v&&v.snd);await viata_media(s.reduce((a,v)=>a.concat(v.img,v.snd),[]));return s.filter(v=>viata_mem.pic.get(v.snd)).map(v=>card(v,{ic:'🔊'}))};
 const soundNote='Deschide o fișă și apasă redare. Înregistrări din Wikimedia Commons, cu autor și licență.';
 const soundSub=(id,ic,n,cls)=>({id,ic,n,load:async({page})=>{
  const b=await viata_sparql(`SELECT DISTINCT ?x ?sl WHERE{?x wdt:P51 ?a; wdt:P105 wd:Q7432; wikibase:sitelinks ?sl. ?x wdt:P171* wd:${cls}.} ORDER BY DESC(?sl) ?x LIMIT ${viata_N} OFFSET ${page*viata_N}`);
  return{items:await listen(await viata_species('qid',b.map(x=>viata_qid(x.x.value)))),more:b.length===viata_N,note:soundNote}}});
 const soundRo={id:'ro',ic:'🇷🇴',n:'Păsări din România',load:async({page})=>{
  if(!roKeys){const c=await facet('&taxonKey=212&country=RO',0,250),b=await viata_sparql(`SELECT DISTINCT ?k WHERE{VALUES ?k{${c.map(x=>'"'+x.name+'"').join(' ')}} ?x wdt:P846 ?k; wdt:P51 ?a.}`),has=new Set(b.map(r=>viata_val(r,'k')));
   roKeys=c.map(x=>x.name).filter(k=>has.has(k))}
  return{items:await listen(await viata_species('gbif',roKeys.slice(page*viata_N,(page+1)*viata_N))),more:(page+1)*viata_N<roKeys.length,note:soundNote}}};
 /* arii protejate */
 const areaCard=(a,extra)=>{const p=viata_mem.pic.get(a.img),l=viata_lang();
  return Object.assign({t:a.name,actions:viata_src('🖼 Fotografia pe Commons',p),s:viata_cap(a.desc)||a.land,d:a.desc&&a.land?'Țara: '+a.land:'',ic:'🌳',img:p&&p.src,big:p&&p.big,la:a.la,lo:a.lo,
   href:a.wt?viata_wiki(a.wt,l):'https://www.wikidata.org/wiki/'+a.q,hrefText:a.wt?'📖 Wikipedia':'🌐 Wikidata',lic:p?'Foto: '+p.by+' · '+p.lic:'Date: Wikidata (CC0)'},extra)};
 const areaSub=(id,ic,n,where)=>({id,ic,n,load:async({page})=>{
  const b=await viata_sparql(`SELECT DISTINCT ?x ?sl WHERE{${where} ?x wikibase:sitelinks ?sl.} ORDER BY DESC(?sl) ?x LIMIT ${viata_N} OFFSET ${page*viata_N}`);
  const ids=b.map(x=>viata_qid(x.x.value)),info=await viata_areas(ids),list=ids.map(q=>info[q]).filter(Boolean),warn=await media(list);
  return{items:list.map(a=>areaCard(a)),more:b.length===viata_N,note:warn}}});
 const areaNear=p=>({id:'osm@'+tag(p),ic:'📍',n:'Lângă locul ales',load:async({page})=>{
  if(!p)return noPlace('arii');
  let all=osm.get(tag(p));
  if(!all){const la=+p.la.toFixed(2),lo=+p.lo.toFixed(2);
   let r=30,a=await viata_osm(la,lo,r);if(!a.length){r=100;a=await viata_osm(la,lo,r)}
   const seen=new Set();all={r,list:a.filter(x=>{const n=x.t.name;return n&&!seen.has(n)&&seen.add(n)})};osm.set(tag(p),all)}
  const part=all.list.slice(page*viata_N,(page+1)*viata_N);let info={},warn='';
  try{info=await viata_areas(part.map(x=>x.t.wikidata).filter(q=>/^Q\d+$/.test(q||'')));warn=await media(Object.keys(info).map(q=>info[q]))}catch(e){warn=warnText}
  return{items:part.map(x=>{const t=x.t,w=/^([a-z-]+):(.+)$/.exec(t.wikipedia||''),a=info[t.wikidata],ph=a&&viata_mem.pic.get(a.img);
    return{actions:viata_src('🖼 Fotografia pe Commons',ph),t:t['name:'+viata_lang()]||t.name,s:[kmText(x.km),t.boundary==='national_park'?'parc național':t.leisure==='nature_reserve'?'rezervație':'arie protejată'].join(' · '),
     d:[a&&viata_cap(a.desc),t.protection_title,t.operator&&'Administrator: '+t.operator].filter(Boolean).join('\n'),ic:'🌳',img:ph&&ph.src,big:ph&&ph.big,la:x.la,lo:x.lo,
     href:hub_url(t.website)||(w?viata_wiki(w[2],w[1]):'https://www.openstreetmap.org/?mlat='+x.la+'&mlon='+x.lo+'#map=12/'+x.la+'/'+x.lo),hrefText:hub_url(t.website)?'🌐 Pagina oficială':w?'📖 Wikipedia':'🗺 OpenStreetMap',
     lic:'© OpenStreetMap (ODbL)'+(ph?' · Foto: '+ph.by+' · '+ph.lic:'')}}),
   more:(page+1)*viata_N<all.list.length,note:placeBar('arii','📍 '+p.n+' · arii protejate din OpenStreetMap la circa '+all.r+' km în jur, cele mai apropiate primele. Spre serverul Overpass pleacă numai coordonatele rotunjite (circa 1 km).',warn)}}});
 const RO=' ?x wdt:P17 wd:Q218.',FOTO=' FILTER EXISTS{?x wdt:P18 ?i}';
 root=hub({key:'ubq_viata',layer:()=>xL,intro:'Specii din lume și din România, ce s-a observat lângă tine, sunete de animale și arii protejate. Nume românești acolo unde există. Nu deranja animalele și nu culege plante protejate.',
  cats:[
   {id:'lume',ic:'🌍',n:'Specii din lume',subs:[search].concat(viata_GR.map(g=>topSub(g,g[3],'','Cele mai observate specii din lume, după datele GBIF.')))},
   {id:'ro',ic:'🇷🇴',n:'Din România',subs:viata_GR.map(g=>topSub(g,g[3]+'&country=RO','&country=RO','Speciile cu cele mai multe observații din România (date GBIF).')).concat(topSub(['amen','⚠','Amenințate'],'&country=RO'+viata_AMEN,'&country=RO','Specii vulnerabile sau în pericol (IUCN, la nivel mondial) observate în România.'))},
   {id:'langa',ic:'📍',n:'Lângă locul ales',get subs(){const p=here();return[nearSub(p,'toate','🐾','Toate speciile','')].concat([0,1,2,3,4,5,8,9].map(i=>{const g=viata_GR[i];return nearSub(p,g[0],g[1],g[2],g[3])}),nearSub(p,'amen','⚠','Amenințate',viata_AMEN),photoSub(p))}},
   {id:'iucn',ic:'🔴',n:'Amenințate',subs:[iucnSub('Q219127','🔴','În pericol critic'),iucnSub('Q96377276','🟠','În pericol'),iucnSub('Q278113','🟡','Vulnerabile'),iucnSub('Q719675','🔵','Aproape amenințate'),iucnSub('Q239509','🏚','Dispărute în natură'),iucnSub('Q237350','🕯','Dispărute'),iucnSub('Q3245245','❔','Date insuficiente')]},
   {id:'sunete',ic:'🔊',n:'Sunete de animale',subs:[soundSub('aves','🐦','Păsări','Q5113'),soundRo,soundSub('mam','🦊','Mamifere','Q7377'),soundSub('amf','🐸','Broaște și alți amfibieni','Q10908'),soundSub('ins','🦗','Insecte','Q1390')]},
   {id:'arii',ic:'🌳',n:'Arii protejate',get subs(){return[areaSub('np','🏔','Parcuri naționale (RO)','?x wdt:P31 wd:Q46169.'+RO),
    areaSub('npn','🌲','Parcuri naturale (RO)',RO+' ?x rdfs:label ?n. FILTER(LANG(?n)="ro" && (STRSTARTS(?n,"Parcul Natural")||STRSTARTS(?n,"Parcul natural")))'),
    areaSub('rez','🌺','Rezervații naturale (RO)','?x wdt:P31 wd:Q179049.'+RO+' FILTER NOT EXISTS{?x rdfs:label ?n FILTER(LANG(?n)="ro" && (STRSTARTS(?n,"Parcul Natural")||STRSTARTS(?n,"Parcul natural")))}'+FOTO),areaSub('ramsar','🦩','Zone umede Ramsar (RO)','?x wdt:P31 wd:Q19683138.'+RO),
    areaNear(here()),areaSub('lume','🌍','Parcuri naționale din lume','?x wdt:P31/wdt:P279* wd:Q46169.'+FOTO),areaSub('biosf','🌐','Rezervații ale biosferei','?x wdt:P31|wdt:P1435 wd:Q158454. FILTER NOT EXISTS{?x wdt:P31 wd:Q3624078}'+FOTO)]}}],
  foot:[hub_link('GBIF – termeni (date CC0 și CC BY)','https://www.gbif.org/terms',''),hub_link('Wikidata (CC0)','https://www.wikidata.org/wiki/Wikidata:Licensing',''),hub_link('Wikimedia Commons (licență pe fișier)','https://commons.wikimedia.org/wiki/Commons:Licensing',''),
   hub_link('© colaboratorii OpenStreetMap (ODbL)','https://www.openstreetmap.org/copyright',''),hub_link('Lista roșie IUCN','https://www.iucnredlist.org/','')]});
 root.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.hub-cats,.hub-subs'))clearDots()});
 panel('🦋 Lumea vie',root)}
