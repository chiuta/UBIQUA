/* 🚀 Spațiul: NASA Image and Video Library (conținut NASA, în general fără drept de autor în SUA; materialele altor proprietari sunt
   scoase), Pământul întreg de la EPIC (NASA), telescoape ESA/Hubble, ESA/Webb, ESO (CC BY 4.0), știri (Spaceflight News API,
   The Space Devs), cine e în spațiu (corquaid, MIT), misiuni, astronauți, exoplanete, observatoare (Wikidata, CC0). Pozele din
   Wikimedia Commons își arată autorul și licența. Fără chei, fără cont. */
const spatiu_UA='UBIQUA (https://ubiqua.fediverse.ro)';
const spatiu_memo=new Map(),spatiu_files=new Map();
let spatiu_line=Promise.resolve(),spatiu_gps=null;
const spatiu_get=(u,o)=>{let p=spatiu_memo.get(u);if(!p){p=hub_json(u,o);spatiu_memo.set(u,p);p.catch(()=>spatiu_memo.delete(u))}return p};
/* cererile către Wikimedia merg pe rând, cu antetul de identificare cerut de ei */
function spatiu_wm(u){const p=spatiu_line.then(()=>spatiu_get(u,{headers:{'Api-User-Agent':spatiu_UA}}));spatiu_line=p.then(()=>0,()=>0);return p}
const spatiu_date=s=>{const t=Date.parse(s||'');return isNaN(t)?'':/-01-01(T00:00:00Z)?$/.test(s)?s.slice(0,4):new Date(t).toLocaleDateString('ro',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})};
const spatiu_n=(v,d=0)=>(+v).toLocaleString('ro',{maximumFractionDigits:d});
const spatiu_nr=(v,w)=>spatiu_n(v,v<20?1:0)+(v>=20&&(Math.round(v)%100===0||Math.round(v)%100>=20)?' de ':' ')+w;
const spatiu_join=(...a)=>a.filter(Boolean).join(' · ');
const spatiu_cut=(s,n)=>s.length>n?s.slice(0,n)+'…':s;

/* ---- NASA ---- */
const spatiu_BAD=/©|\(c\)\s*(19|20)\d\d|copyright|all rights reserved|courtesy(?! (of )?NASA)/i,
 spatiu_ALT=/\b(ESA|ESO|JAXA|CSA|CNES|DLR|ISRO)\b|European Space|Roscosmos|SpaceX|Blue Origin|Getty|Associated Press|Reuters/i,
 spatiu_NOCREW=/portrait|train|cosmonaut|ceremony|soyuz|launch|poses|baikonur|briefing|prime crew|crew members/i,
 /* numele de fișier al fotografiei, scris la începutul multor descrieri, și titlurile care nu spun nimic */
 spatiu_IDPRE=/^\s*[a-z]{1,4}[-_ ]?\d[\w-]*\s*\([^)]{4,30}\)\s*[-–—:]*\s*/i,
 spatiu_DULL=/^((iss|art|sts|s|as)[-_ ]?\d|(arc|ksc|gsfc|jsc)[-_]\d|earth observations?( taken|$)|crew earth|ceo |earth science$|international space station \(iss\)$)/i;
/* o: {q, k (cuvinte cheie NASA), c (centru), y1, y2, f(titlu, descriere, zi)} */
function spatiu_nasa(o){return async({q,page})=>{
 const a=['media_type=image','page_size=24','page='+(page+1)],add=(k,v)=>v&&a.push(k+'='+encodeURIComponent(v));
 add('q',[o.q,q].filter(Boolean).join(' '));add('keywords',o.k);add('center',o.c);add('year_start',o.y1);add('year_end',o.y2);
 const col=(await hub_json('https://images-api.nasa.gov/search?'+a.join('&'))).collection,seen=new Set(),list=[];
 for(const x of col.items||[]){const d=x.data&&x.data[0];if(!d||!d.nasa_id)continue;
  const cr=[d.secondary_creator,d.photographer].filter(v=>v&&!/^n\/?a$/i.test(v)).join(', '),t=hub_text(d.title),desc=hub_text(d.description).replace(spatiu_IDPRE,''),day=String(d.date_created||'').slice(0,10);
  if(seen.has(t)||spatiu_BAD.test([t,desc,d.description_508,cr].join(' '))||spatiu_ALT.test(cr)||o.f&&!o.f(t,desc,day))continue;seen.add(t);
  const u=(x.links||[]).map(l=>hub_url(l.href)).filter(h=>/\.(jpe?g|png|gif)$/i.test(h)),pick=s=>u.find(h=>h.includes('~'+s+'.'));
  const img=pick('thumb')||u[0];if(!img)continue;
  list.push({t:spatiu_DULL.test(t)&&desc?spatiu_cut(desc.split(/\.\s+(?=[A-Z])/)[0],90):t,s:spatiu_join(spatiu_date(day),d.center),d:spatiu_cut(desc,1200),
   img,big:pick('medium')||pick('large')||pick('small')||img,lic:spatiu_join('NASA',cr.slice(0,80)),href:'https://images.nasa.gov/details/'+encodeURIComponent(d.nasa_id),hrefText:'🌐 Pagina NASA'})}
 return{items:list,more:(col.links||[]).some(l=>l.rel==='next')&&page<98}}}

/* ---- observatoare: cele mai noi imagini publicate (flux Data2Dome, câte 100) ---- */
/* fluxul are 100 de imagini și e generat lent când nu e în cache */
function spatiu_obs(base){return async({page})=>{const at=page*25,j=await spatiu_get(base+(at>=100?'?page='+(Math.floor(at/100)+1):''),{signal:AbortSignal.timeout(45000)});
 return{items:(j.Collections||[]).slice(at%100,at%100+25).filter(c=>/Attribution 4\.0|public domain/i.test(c.Rights)).map(c=>{
  const r=c.Assets&&c.Assets[0]&&c.Assets[0].Resources||[],u=t=>hub_url((r.find(x=>x.ResourceType===t)||{}).URL),big=u('Small')||u('Large');
  return{t:hub_text(c.Title),s:spatiu_date(String(c.PublicationDate).slice(0,10)),d:spatiu_cut(hub_text(c.Description),1500),img:big.replace('/screen/','/thumb350x/'),big,
   lic:'Credit: '+hub_text(c.Credit)+' · CC BY 4.0',href:hub_url(c.ReferenceURL),hrefText:'🌐 Pagina observatorului'}}),more:at+25<j.Count}}}

/* ---- EPIC: Pământul întreg ---- */
const spatiu_EP='https://epic.gsfc.nasa.gov/';
const spatiu_raw=(kind,day)=>hub_json(spatiu_EP+'api/'+kind+(day?'/date/'+day:''));
const spatiu_days=()=>spatiu_get(spatiu_EP+'api/natural/available');
const spatiu_ll=(la,lo)=>`${spatiu_n(Math.abs(la))}° ${la<0?'S':'N'}, ${spatiu_n(Math.abs(lo))}° ${lo<0?'V':'E'}`;
function spatiu_epic(x,kind='natural'){const day=x.date.slice(0,10),p=spatiu_EP+'archive/'+kind+'/'+day.replace(/-/g,'/')+'/',c=x.centroid_coordinates,v=x.dscovr_j2000_position;
 return{t:'Pământul, '+spatiu_date(day)+', ora '+x.date.slice(11,16)+' UTC',s:c?'În centru: '+spatiu_ll(c.lat,c.lon):'',
  d:'Camera EPIC de pe satelitul DSCOVR fotografiază toată fața luminată a Pământului'+(v?' de la circa '+spatiu_n(Math.hypot(v.x,v.y,v.z)/1e6,2)+' milioane km':'')+'.',
  img:p+'thumbs/'+x.image+'.jpg',big:p+'jpg/'+x.image+'.jpg',fit:true,lic:'NASA EPIC Team',href:p+'png/'+x.image+'.png',hrefText:'🖼 Original (2048 px)'}}
async function spatiu_latest(kind){return(await spatiu_raw(kind)).map(x=>spatiu_epic(x,kind))}
async function spatiu_facing(){const p=spatiu_place(),gap=x=>Math.abs(((x.centroid_coordinates.lon-p.lo)%360+540)%360-180);
 const l=(await spatiu_raw('natural')).slice().sort((a,b)=>gap(a)-gap(b));
 return{items:l.map(x=>spatiu_epic(x)),note:spatiu_near(`Prima imagine e cea cu fața cea mai apropiată de ${p.n}.`)}}
async function spatiu_ago(){const all=await spatiu_days(),t=new Date(Date.now()-365*864e5).toISOString().slice(0,10),day=all.filter(d=>d<=t).pop()||all[0];
 return{items:(await spatiu_raw('natural',day)).map(x=>spatiu_epic(x)),note:'Imaginile din '+spatiu_date(day)+'.'}}
async function spatiu_day({q}){let day;
 if(q){const m=/^(\d{4})\D(\d\d?)\D(\d\d?)$/.exec(q),r=/^(\d\d?)\D(\d\d?)\D(\d{4})$/.exec(q),p=m?[m[1],m[2],m[3]]:r?[r[3],r[2],r[1]]:null;
  if(!p)return{items:[],note:'Scrie data ca AAAA-LL-ZZ, de exemplu 2021-07-20.'};day=p[0]+'-'+('0'+p[1]).slice(-2)+'-'+('0'+p[2]).slice(-2)}
 else{const all=await spatiu_days();day=all[Math.random()*all.length|0]}
 return{items:(await spatiu_raw('natural',day)).map(x=>spatiu_epic(x)),note:(q?'Data aleasă: ':'O zi la întâmplare: ')+spatiu_date(day)+'. Arhiva începe la 13 iunie 2015, cu pauze.'}}
const spatiu_ECL=[['2026-08-12','174507','totală, Islanda și Spania'],['2024-04-08','183250','totală, America de Nord'],['2023-10-14','165817','inelară, cele două Americi'],['2020-12-14','170737','totală, America de Sud'],['2017-08-21','181450','totală, SUA'],['2016-03-09','020104','totală, Indonezia și Pacific']];
async function spatiu_eclipses(){return spatiu_ECL.map(([day,h,z])=>Object.assign(spatiu_epic({date:day+' '+h.slice(0,2)+':'+h.slice(2,4),image:'epic_1b_'+day.replace(/-/g,'')+h}),
 {t:'Eclipsa de Soare din '+spatiu_date(day),s:'Eclipsă '+z,d:'Pata întunecată de pe Pământ este umbra Lunii, văzută din spațiu.'}))}

/* ---- locul ales (sau GPS, la buton) ---- */
function spatiu_place(){const p=spatiu_gps||placeNow();return p&&Number.isFinite(+p.la)?p:{la:44.43,lo:26.1,n:'București'}}
function spatiu_near(text){return el('div',{},P(text),el('div',{className:'bar'},
 B('📍 Poziția mea (GPS)',async()=>{const w=await whereAmI();if(!document.getElementById('sec-spatiu').open)return;spatiu_gps=w&&w.gps?w:null;mod_spatiu()}),B('🔄 Pentru locul ales acum',()=>{spatiu_gps=null;mod_spatiu()})))}
async function spatiu_country({page}){const p=spatiu_place();let cc='';try{cc=(p.c?iso(p):'')||ccOf(p)||''}catch{}
 cc=cc==='UK'?'GB':cc||'RO';const name=new Intl.DisplayNames(['en'],{type:'region'}).of(cc),low=name.toLowerCase();
 /* două căutări NASA reunite; doar fotografii făcute de pe orbită */
 const f=(t,d)=>(t+' '+d).toLowerCase().includes(low)&&/space station|skylab|earth observation|expedition \d|crew ?member|from orbit/i.test(d)&&!spatiu_NOCREW.test(t)&&!/gateway|cygnus|dragon|soyuz|spacecraft|canadarm|modules/i.test(t+' '+d.slice(0,200));
 const [a,b]=await Promise.all([name+' from space station',name].map(q=>spatiu_nasa({q,c:'JSC',f})({q:'',page}))),seen=new Set();
 const r={items:a.items.concat(b.items).filter(x=>!seen.has(x.img)&&seen.add(x.img)),more:a.more||b.more};
 r.note=spatiu_near(`Fotografii de pe orbită în care apare ${land(cc)} (după ${p.n}).`);return r}

/* ---- Wikidata și Commons ---- */
async function spatiu_pics(names){const need=Array.from(new Set(names.filter(n=>n&&!spatiu_files.has(n))));
 for(let i=0;i<need.length;i+=50){try{
  const j=await spatiu_wm('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=500&iiextmetadatafilter=Artist%7CLicenseShortName&titles='+need.slice(i,i+50).map(n=>encodeURIComponent('File:'+n)).join('%7C'));
  const back={};for(const x of j.query.normalized||[])back[x.to]=x.from;
  for(const p of j.query.pages){const f=p.imageinfo&&p.imageinfo[0],m=f&&f.extmetadata,lic=m&&m.LicenseShortName&&hub_text(m.LicenseShortName.value);
   if(lic)spatiu_files.set((back[p.title]||p.title).slice(5),{img:f.thumburl,big:f.width>960?f.thumburl.replace('/500px-','/960px-'):f.url,
    lic:spatiu_join(hub_text(m.Artist&&m.Artist.value).slice(0,80),lic,'Wikimedia Commons')})}}catch{}}}
const spatiu_file=u=>{try{return u?decodeURIComponent(u.slice(u.lastIndexOf('/')+1)):''}catch{return''}};
/* interogare: ?x = elementul, ?k = cheia de ordonare */
async function spatiu_wd({where,agg='MIN(?l)',dir='DESC',sel='',extra='',page=0,n=24,one},make){
 const q=`SELECT ?x ?xLabel ?xDescription ?img ?wr ?we ?k ${sel} WHERE{hint:Group hint:optimizer "None".{SELECT ?x (${agg} AS ?k) WHERE{${where}}GROUP BY ?x ORDER BY ${dir}(?k) LIMIT ${n} OFFSET ${page*n}}${extra}OPTIONAL{?x wdt:P18 ?img}OPTIONAL{?wr schema:about ?x;schema:isPartOf <https://ro.wikipedia.org/>}OPTIONAL{?we schema:about ?x;schema:isPartOf <https://en.wikipedia.org/>}SERVICE wikibase:label{bd:serviceParam wikibase:language "ro,en,mul".}}ORDER BY ${dir}(?k)`;
 const j=await spatiu_wm('https://query.wikidata.org/sparql?format=json&query='+encodeURIComponent(q)),seen=new Set(),rows=[];
 for(const b of j.results.bindings){const r={};for(const key in b)r[key]=b[key].value;if(seen.has(r.x))continue;seen.add(r.x);if(!/^Q\d+$/.test(r.xLabel))rows.push(r)}
 await spatiu_pics(rows.map(r=>spatiu_file(r.img)));
 return{items:rows.map(r=>{const p=spatiu_files.get(spatiu_file(r.img)),w=r.wr||r.we,c=Object.assign({t:r.xLabel,d:r.xDescription||'',lic:'Date: Wikidata (CC0)'},make(r));
  if(p){c.img=p.img;c.big=p.big;c.lic+=' · Foto: '+p.lic}
  c.href=w||r.x.replace('http://www.wikidata.org/entity/','https://www.wikidata.org/wiki/');c.hrefText=w?'📖 Wikipedia':'🌐 Wikidata';return c}),more:!one&&seen.size>=n}}
const spatiu_load=(o,make)=>({page})=>spatiu_wd(Object.assign({page},o),make);
const spatiu_point=s=>{const m=/Point\((\S+) (\S+)\)/.exec(s||'');return m?{la:+m[2],lo:+m[1]}:{}};
const spatiu_search=(q,rest)=>`SERVICE wikibase:mwapi{bd:serviceParam wikibase:endpoint "www.wikidata.org";wikibase:api "EntitySearch";mwapi:search ${JSON.stringify(q)};mwapi:language "en".?x wikibase:apiOutputItem mwapi:item.}${rest}`;

/* planete și luni */
const spatiu_PL=[308,313,2,111,319,193,324,332,596,339,611].map((v,i)=>`(wd:Q${v} ${i})`).join('');
const spatiu_km=v=>spatiu_n(v/1000)+' km',spatiu_per=s=>s<730*86400?spatiu_nr(s/86400,'zile'):spatiu_nr(s/31557600,'ani');
const spatiu_planets=()=>spatiu_wd({where:`VALUES(?x ?l){${spatiu_PL}}`,dir:'ASC',n:11,one:1,sel:'?r ?a ?per',
 extra:'OPTIONAL{?x p:P2120/psn:P2120/wikibase:quantityAmount ?r}OPTIONAL{?x p:P2233/psn:P2233/wikibase:quantityAmount ?a}OPTIONAL{?x p:P2146/psn:P2146/wikibase:quantityAmount ?per}'},
 r=>({ic:'☀️',s:r.xDescription||'',d:[r.r&&'Raza: '+spatiu_km(r.r),r.a&&'Distanța medie de Soare: '+spatiu_n(r.a/1e9,1)+' milioane km',r.per&&'O rotație în jurul Soarelui: '+spatiu_per(+r.per)].filter(Boolean).join('\n')}));
const spatiu_moons=spatiu_load({where:'VALUES ?p{wd:Q2 wd:Q111 wd:Q319 wd:Q193 wd:Q324 wd:Q332 wd:Q339 wd:Q611 wd:Q596}?x wdt:P397 ?p;p:P2120/psn:P2120/wikibase:quantityAmount ?v.?x wdt:P31/wdt:P279* wd:Q2537.',
 agg:'MAX(?v)',sel:'?pLabel',extra:'?x wdt:P397 ?p.'},r=>({ic:'🌙',s:spatiu_join(r.pLabel&&'orbitează în jurul '+(r.pLabel==='Pământ'?'Pământului':'lui '+r.pLabel),'raza '+spatiu_km(r.k))}));

/* oameni */
const spatiu_AS='?x wdt:P31 wd:Q5;wdt:P106 wd:Q11631.',spatiu_TIME='OPTIONAL{?x p:P2873/psn:P2873/wikibase:quantityAmount ?v}';
const spatiu_days_=s=>s>0?spatiu_nr(Math.round(s/86400),'zile în spațiu'):'';
const spatiu_person=(o,info)=>spatiu_load(Object.assign({sel:'?cLabel',extra:'OPTIONAL{?x wdt:P27 ?c}'},o),r=>({ic:'👩‍🚀',s:spatiu_join(r.cLabel,info(r))}));
const spatiu_first=where=>spatiu_person({where:where+'?m wdt:P1029 ?x;wdt:P619 ?l.',dir:'ASC'},r=>'primul zbor: '+spatiu_date(r.k));
const spatiu_from=list=>spatiu_person({where:`${spatiu_AS}?x wdt:P27 ?c0.VALUES ?c0{${list.split(' ').map(q=>'wd:Q'+q).join(' ')}}${spatiu_TIME}`,agg:'MAX(?v)'},r=>spatiu_days_(r.k));
const spatiu_WALK=[1615,2252,213076,310924,174979,295873,278656,297801,107667,112284,158486,108886];
const spatiu_walkers=spatiu_person({where:`VALUES(?x ?l){${spatiu_WALK.map((q,i)=>`(wd:Q${q} ${i})`).join('')}}`,dir:'ASC',n:12,one:1},r=>'a pășit pe Lună cu Apollo '+[11,12,14,15,16,17][r.k>>1]);
const spatiu_ro=spatiu_load({where:'{?x wdt:P106 wd:Q11631;wdt:P27 wd:Q218.}UNION{VALUES ?x{wd:Q918068}}'+spatiu_TIME,agg:'MAX(?v)'},
 r=>/Q918068$/.test(r.x)?{ic:'🛰',s:'primul satelit românesc, lansat în februarie 2012'}:{ic:'👩‍🚀',s:spatiu_days_(r.k)||'membru al echipei de rezervă, nu a zburat'});
const spatiu_ROLE={Commander:'comandant','Flight Engineer':'inginer de zbor',Pilot:'pilot','Mission Specialist':'specialist de misiune','Payload Specialist':'specialist de încărcătură','Spaceflight Participant':'participant la zbor'};
async function spatiu_crew(){const j=await hub_json('https://corquaid.github.io/international-space-station-APIs/JSON/people-in-space.json');
 const l=j.people||[],files=l.map(p=>/\/wikipedia\/commons\//.test(p.image)?spatiu_file(p.image):'');await spatiu_pics(files);
 return{items:l.map((p,i)=>{const f=spatiu_files.get(files[i]),days=Math.floor(Date.now()/864e5-p.launched/86400);
  return{t:p.name,s:spatiu_join(p.agency,p.flag_code&&land(p.flag_code.toUpperCase()),p.iss?'pe ISS':'pe stația chineză Tiangong'),ic:'👩‍🚀',
   d:[spatiu_ROLE[p.position]||p.position,p.spacecraft&&'Nava: '+p.spacecraft,p.launched&&'A decolat la '+spatiu_date(new Date(p.launched*1000).toISOString().slice(0,10))+(days>0?' (acum '+spatiu_nr(days,'zile')+')':''),p.days_in_space>0&&'Zboruri anterioare: '+spatiu_nr(p.days_in_space,'zile în spațiu')].filter(Boolean).join('\n'),
   img:f&&f.img,big:f&&f.big,lic:spatiu_join('Lista: corquaid (MIT)',f&&'Foto: '+f.lic),href:hub_url(p.url),hrefText:'📖 Wikipedia'}}),
  note:`Acum în spațiu: ${spatiu_nr(j.number,'oameni')}. Lista este ținută de un autor independent și poate întârzia câteva zile.`}}

/* misiuni: cele mai cunoscute întâi (după numărul de articole Wikipedia) */
const spatiu_mis=r=>({ic:'🛰',s:spatiu_join(r.date&&(r.date>new Date().toISOString()?'lansare planificată: ':'lansare: ')+spatiu_date(r.date),!/^Q\d+$/.test(r.opLabel||'Q0')&&r.opLabel)});
const spatiu_M=(where,o)=>Object.assign({where:where+'?x wikibase:sitelinks ?s.',agg:'MAX(?s)',sel:'?date ?opLabel',extra:'OPTIONAL{?x wdt:P619|wdt:P606 ?date}OPTIONAL{?x wdt:P137 ?op}'},o);
const spatiu_miss=(where,o)=>spatiu_load(spatiu_M(where,o),spatiu_mis);
const spatiu_ids=ids=>`VALUES ?x{${ids.split(' ').map(q=>'wd:Q'+q).join(' ')}}`;
/* „extra” = misiuni cunoscute fără destinație declarată (ex.: Apollo) */
const spatiu_to=(q,extra)=>{const w=`?x (wdt:P376|wdt:P397|wdt:P1444) wd:Q${q}.`;return spatiu_miss((extra?`{${w}}UNION{${spatiu_ids(extra)}}`:w)+'?x wdt:P619 ?l.')};
const spatiu_cls=q=>spatiu_miss(`?x wdt:P31/wdt:P279* wd:Q${q};wdt:P619 ?l.`);
const spatiu_these=ids=>spatiu_miss(spatiu_ids(ids),{one:1});
const spatiu_rockets=spatiu_load(spatiu_M('{VALUES ?c{wd:Q697175 wd:Q110055303 wd:Q111722634 wd:Q109542585}?x wdt:P31 ?c.}UNION{VALUES ?x{wd:Q1093627}}'),
 r=>({ic:'🚀',s:r.date?'primul zbor: '+spatiu_date(r.date):''}));
const spatiu_FAMOUS=spatiu_these('48469 48475 48485 87749354 48546 165585 48461 113169 63350 15637513');
const spatiu_missionSearch=({q,page})=>q?spatiu_wd(Object.assign(spatiu_M(spatiu_search(q,'?x wdt:P619 ?l.')),{page}),spatiu_mis):spatiu_FAMOUS({page});

/* exoplanete */
/* spațiu după punct: altfel „wd:Q1.FILTER” e citit ca un singur nume */
const spatiu_EXO='?x wdt:P31 wd:Q44559. ',spatiu_DIST='p:P2583/psn:P2583/wikibase:quantityAmount';
const spatiu_METH={Q2069919:'tranzit',Q2273386:'viteză radială',Q1028022:'microlentilă gravitațională',Q15279026:'imagine directă',Q2945337:'variații ale momentului tranzitului',Q181505:'astrometrie',Q42364577:'cronometrarea pulsarilor'};
function spatiu_exoCard(r){const ly=(+r.ds>3.9e16?+r.ds:+r.dp>3.9e16?+r.dp:0)/9.4607e15,m=r.m&&(spatiu_METH[r.m.split('/').pop()]||r.mLabel);
 return{ic:'✨',s:spatiu_join(r.nc&&'neconfirmată',r.starLabel&&'steaua '+r.starLabel,ly&&spatiu_nr(ly,'ani-lumină'),r.dd&&'descoperită în '+r.dd.slice(0,4)),
  d:[r.xDescription,m&&'Metoda descoperirii: '+m,r.per&&'Un „an” pe această planetă: '+spatiu_per(+r.per),r.ms&&'Masa: '+spatiu_n(r.ms/5.972e24,1)+' × Pământul',r.rd&&'Raza: '+spatiu_n(r.rd/6.371e6,2)+' × Pământul'].filter(Boolean).join('\n')}}
const spatiu_X=o=>Object.assign({agg:'MAX(?dd0)',sel:'?starLabel ?ds ?dp ?dd ?m ?mLabel ?per ?ms ?rd',
 extra:`OPTIONAL{?x wdt:P397 ?star.OPTIONAL{?star ${spatiu_DIST} ?ds}}OPTIONAL{?x ${spatiu_DIST} ?dp}OPTIONAL{?x wdt:P575 ?dd}OPTIONAL{?x wdt:P1046 ?m}OPTIONAL{?x p:P2146/psn:P2146/wikibase:quantityAmount ?per}OPTIONAL{?x p:P2067/psn:P2067/wikibase:quantityAmount ?ms}OPTIONAL{?x p:P2120/psn:P2120/wikibase:quantityAmount ?rd}`},o);
const spatiu_exo=o=>spatiu_load(spatiu_X(o),spatiu_exoCard);
/* fără hint, Blazegraph întoarce zero rezultate aici */
const spatiu_method=q=>spatiu_exo({where:`hint:SubQuery hint:optimizer "None".?x wdt:P1046 wd:Q${q}.${spatiu_EXO}OPTIONAL{?x wdt:P575 ?dd0}`});
const spatiu_nearest=spatiu_exo({where:`${spatiu_EXO}{?x ${spatiu_DIST} ?v}UNION{?x wdt:P397/${spatiu_DIST} ?v}FILTER(?v>3.9e16)`,agg:'MIN(?v)',dir:'ASC'});
const spatiu_systems=spatiu_exo({where:`VALUES ?sl{"TRAPPIST-1"@en "Proxima Centauri"@en "TOI-700"@en "Kepler-90"@en "HR 8799"@en "51 Pegasi"@en "Teegarden's Star"@en}?s rdfs:label ?sl.?x wdt:P397 ?s;wdt:P31 wd:Q44559.`,agg:'MIN(?sl)',dir:'ASC',n:40,one:1});
/* la căutare apar și planetele neconfirmate, marcate ca atare */
const spatiu_found=spatiu_X({where:'VALUES ?t{wd:Q44559 wd:Q18611609}?x wdt:P31 ?t.OPTIONAL{?x wdt:P575 ?dd0}'});
const spatiu_exoSearch=({q,page})=>q?spatiu_wd(Object.assign({},spatiu_found,{page,where:spatiu_search(q,spatiu_found.where),sel:spatiu_found.sel+' ?nc',extra:spatiu_found.extra+'OPTIONAL{?x wdt:P31 ?nc.FILTER(?nc=wd:Q18611609)}'}),spatiu_exoCard):spatiu_systems({page});

/* asteroizi, cratere, locuri de pe Pământ */
const spatiu_pt=(r,s)=>Object.assign({s},spatiu_point(r.ll));
const spatiu_LL='OPTIONAL{?x wdt:P625 ?ll}';
function spatiu_around(where,ic){return async()=>{const p=spatiu_place(),r=await spatiu_wd({where:`hint:SubQuery hint:optimizer "None".${where}?x wdt:P625 ?c.BIND(geof:distance(?c,"Point(${(+p.lo).toFixed(2)} ${(+p.la).toFixed(2)})"^^geo:wktLiteral) AS ?km)`,
  agg:'MIN(?km)',dir:'ASC',n:30,extra:spatiu_LL,sel:'?ll'},r=>Object.assign(spatiu_pt(r,spatiu_nr(+r.k,'km')+' de locul ales'),{ic}));
 return{items:r.items,note:spatiu_near(`Cele mai apropiate de ${p.n}. Poziția, rotunjită la circa 1 km, este trimisă la Wikidata.`)}}}
const spatiu_EARTHC='?x wdt:P31 wd:Q55818. FILTER NOT EXISTS{?x wdt:P376 ?b.FILTER(?b!=wd:Q2)}';
const spatiu_craters=spatiu_load({where:spatiu_EARTHC+'?x p:P2386/psn:P2386/wikibase:quantityAmount ?v;wdt:P625 ?c.',agg:'MAX(?v)',extra:spatiu_LL,sel:'?ll'},r=>Object.assign(spatiu_pt(r,'diametru '+spatiu_km(r.k)),{ic:'☄️'}));
const spatiu_meteorites=spatiu_load({where:'?x wdt:P31 wd:Q60186;wdt:P625 ?c;wikibase:sitelinks ?s.',agg:'MAX(?s)',extra:spatiu_LL+'OPTIONAL{?x p:P2067/psn:P2067/wikibase:quantityAmount ?ms}OPTIONAL{?x wdt:P17 ?cc}',sel:'?ll ?ms ?ccLabel'},
 r=>Object.assign(spatiu_pt(r,spatiu_join(r.ccLabel,r.ms&&(r.ms>=1000?spatiu_n(r.ms/1000,1)+' t':spatiu_n(r.ms,1)+' kg'))),{ic:'☄️'}));
const spatiu_ports=spatiu_load({where:'?x wdt:P31 wd:Q194188;wdt:P625 ?c;wikibase:sitelinks ?s.',agg:'MAX(?s)',extra:spatiu_LL+'OPTIONAL{?x wdt:P17 ?cc}',sel:'?ll ?ccLabel'},r=>Object.assign(spatiu_pt(r,r.ccLabel||''),{ic:'🚀'}));

/* ---- știri ---- */
function spatiu_news(set,kind='articles'){return async({q,page})=>{
 const a=['limit=20','offset='+page*20,'ordering=-published_at'];for(const k in set)a.push(k+'='+encodeURIComponent(set[k]));if(q)a.push('search='+encodeURIComponent(q));
 const j=await hub_json(`https://api.spaceflightnewsapi.net/v4/${kind}/?${a.join('&')}`);
 /* APOD nu e știre, iar imaginile au autori diferiți */
 return{items:(j.results||[]).filter(n=>!/^APOD\b/.test(n.title)).map(n=>{const nasa=n.news_site==='NASA';
  return{t:hub_text(n.title),s:spatiu_join(n.news_site,spatiu_date(String(n.published_at).slice(0,10))),d:nasa?spatiu_cut(hub_text(n.summary),600):'',href:hub_url(n.url),hrefText:'📰 Citește la sursă',lic:n.news_site+' · prin Spaceflight News API'}}),more:!!j.next}}}

const spatiu_noRock=t=>!/crater|caloris/i.test(t);
function mod_spatiu(){start();
 const S=(id,n,load,ph)=>({id,n,load,ph}),en='Caută (în engleză)',N=l=>l.map(([id,n,o])=>S(id,n,spatiu_nasa(o),en)),
  sky=re=>(t,d)=>re.test(t+' '+d)&&!spatiu_NOCREW.test(t),C=(id,ic,n,subs)=>({id,ic,n,subs});
 panel('🚀 Spațiul',hub({key:'ubq_spatiu',layer:()=>xL,
  intro:'Pământul fotografiat de departe, planete, telescoape, misiuni, astronauți, exoplanete și știri. Descrierile NASA și ale observatoarelor, ca și știrile, sunt în engleză.',
  cats:[
   C('terra','🌍','Pământul din spațiu',[S('azi','Cele mai noi',()=>spatiu_latest('natural')),S('int','Culori intensificate',()=>spatiu_latest('enhanced')),
    S('spre','Cu fața spre tine',spatiu_facing),S('an','Acum un an',spatiu_ago),S('zi','Alege o zi',spatiu_day,'Data: AAAA-LL-ZZ'),S('eclipse','Umbra eclipselor',spatiu_eclipses),S('tara','Țara ta de sus',spatiu_country),
    ...N([['noapte','Orașe noaptea',{q:'city lights at night from space station',f:sky(/light/i)}],['aurora','Aurore',{q:'aurora from space station',f:sky(/aurora/i)}],['uragan','Uragane',{q:'hurricane from space station',f:sky(/hurricane|typhoon|cyclone/i)}],['vulcan','Vulcani',{q:'volcano eruption from space station',f:sky(/volcan|erupt/i)}]])]),
   C('sistem','☀️','Sistemul solar',[S('date','Planetele pe scurt',spatiu_planets),...N([
     ['soare','Soare',{q:'Solar Dynamics Observatory sun'}],['mercur','Mercur',{q:'Mercury planet MESSENGER'}],['venus','Venus',{q:'Venus',c:'JPL'}],['marte','Marte',{k:'Mars',q:'Mars',c:'JPL'}],['jupiter','Jupiter',{k:'Jupiter',q:'Jupiter',c:'JPL'}],['saturn','Saturn',{k:'Saturn',q:'Saturn',c:'JPL'}],['uranus','Uranus',{k:'Uranus'}],['neptun','Neptun',{k:'Neptune',q:'Neptune'}],['pluto','Pluto',{k:'Pluto',q:'Pluto New Horizons'}]]),
    S('luni','Cele mai mari luni',spatiu_moons),...N([['europa','Europa',{k:'Europa',q:'Europa moon'}],['io','Io',{k:'Io',q:'Io volcano'}],['ganymede','Ganymede',{k:'Ganymede'}],['titan','Titan',{k:'Titan',q:'Titan moon'}],['enceladus','Enceladus',{q:'Enceladus'}]])]),
   C('univers','🌌','Univers adânc',N([['nebuloase','Nebuloase',{q:'nebula',f:spatiu_noRock}],['galaxii','Galaxii',{q:'galaxy',k:'galaxy'}],['roiuri','Roiuri de stele',{q:'star cluster'}],['gauri','Găuri negre',{q:'black hole',f:spatiu_noRock}],['supernove','Supernove',{q:'supernova remnant'}],['lactee','Calea Lactee',{q:'Milky Way'}]])),
   C('telescoape','🔭','Telescoape',[S('webb','James Webb',spatiu_obs('https://esawebb.org/images/d2d/')),S('hubble','Hubble',spatiu_obs('https://esahubble.org/images/d2d/')),S('eso','ESO (Chile)',spatiu_obs('https://www.eso.org/public/images/d2d/')),
    ...N([['chandra','Chandra (raze X)',{q:'Chandra X-ray image',f:t=>!/history of/i.test(t)}],['spitzer','Spitzer (infraroșu)',{q:'Spitzer infrared view',c:'JPL'}]]),S('obs','Observatoare lângă tine',spatiu_around('VALUES ?t{wd:Q1254933 wd:Q62832 wd:Q148319}?x wdt:P31 ?t.','🔭'))]),
   C('misiuni','🛰','Misiuni și sonde',[S('cauta','Caută o misiune',spatiu_missionSearch,'Nume (ex.: Rosetta, Voyager)'),S('luna','Spre Lună',spatiu_to(405,'184201 191746 43653 188433 182252 178871 194068 188168 180971 3389152 16947045')),S('marte','Spre Marte',spatiu_to(111)),S('venus','Spre Venus',spatiu_to(313)),
    S('mercur','Spre Mercur',spatiu_these('59131 182539 113169')),S('departe','Jupiter și mai departe',spatiu_these('59103 59113 48475 48469 105425030 156081 165585 48461 48546 63350 15637513')),
    S('rovere','Rovere',spatiu_cls(643962)),S('telescoape','Telescoape spațiale',spatiu_cls(148578)),S('statii','Stații spațiale',spatiu_cls(25956)),S('rachete','Rachete',spatiu_rockets),S('porturi','Cosmodromuri',spatiu_ports)]),
   C('zbor','🌙','Apollo, Artemis, ISS',N([['a8','Apollo 8',{q:'Apollo 8',y1:1968,y2:1969}],['a11','Apollo 11',{q:'Apollo 11',y1:1969,y2:1969}],['a13','Apollo 13',{q:'Apollo 13',y1:1970,y2:1970}],['a17','Apollo 17',{q:'Apollo 17',y1:1972,y2:1973}],
    ['art1','Artemis I (2022)',{q:'Artemis I Orion Moon',y1:2022,y2:2022}],['art2','Artemis II (2026)',{q:'Artemis II Moon',c:'JSC',y1:2026,f:(t,d,day)=>day>='2026-04-01'&&day<'2026-04-12'}],['iss','Stația ISS',{q:'International Space Station flyaround'}],
    ['iesiri','Ieșiri în spațiu',{q:'astronaut during a spacewalk',y1:2000,f:t=>!/train|prepar|portrait|mask|virtual|spacesuit|assist|tries|smiles|familiari|pose/i.test(t)}],['naveta','Naveta spațială',{q:'space shuttle liftoff'}],['mercury','Programul Mercury',{q:'Mercury Atlas astronaut Friendship',y1:1961,y2:1964}],['gemini','Programul Gemini',{q:'Gemini spacecraft astronaut',y1:1965,y2:1967}]])),
   C('oameni','👩‍🚀','Oameni în spațiu',[S('acum','În spațiu acum',spatiu_crew),S('ro','Români',spatiu_ro),S('primii','Primii în spațiu',spatiu_first(spatiu_AS)),S('femei','Femei în spațiu',spatiu_first(spatiu_AS+'?x wdt:P21 wd:Q6581072.')),
    S('pasi','Pași pe Lună',spatiu_walkers),S('record','Recorduri de durată',spatiu_person({where:spatiu_AS+'?x p:P2873/psn:P2873/wikibase:quantityAmount ?v.',agg:'MAX(?v)'},r=>spatiu_days_(r.k))),
    S('europa','Europa',spatiu_from('142 183 38 29 145 31 55 34 35 39 40 36 213 33946 28 219 20 41 45 214 27 33')),S('sua','SUA',spatiu_from('30')),S('rusia','Rusia și URSS',spatiu_from('159 15180')),S('asia','China, India, Japonia',spatiu_from('148 668 17'))]),
   C('exo','✨','Exoplanete',[S('cauta','Caută',spatiu_exoSearch,'Nume (ex.: Kepler-22 b)'),S('aproape','Cele mai apropiate',spatiu_nearest),S('sisteme','Sisteme celebre',spatiu_systems),
    S('poze','Cu imagine',spatiu_exo({where:spatiu_EXO+'?x wdt:P18 ?i.OPTIONAL{?x wdt:P575 ?dd0}'})),S('tranzit','Prin tranzit',spatiu_method(2069919)),S('viteza','Prin viteză radială',spatiu_method(2273386)),S('direct','Imagine directă',spatiu_method(15279026)),S('lentila','Microlentilă',spatiu_method(1028022))]),
   C('asteroizi','☄️','Asteroizi și meteoriți',[...N([['asteroizi','Asteroizi',{q:'asteroid',c:'JPL'}],['comete','Comete',{q:'comet',c:'JPL'}]]),
    S('lang','Cratere lângă tine',spatiu_around(spatiu_EARTHC,'☄️')),S('cratere','Cele mai mari cratere',spatiu_craters),S('meteoriti','Meteoriți celebri',spatiu_meteorites)]),
   C('stiri','📰','Știri spațiale',[S('toate','Toate',spatiu_news({}),en),S('nasa','NASA',spatiu_news({news_site:'NASA'}),en),S('blog','Bloguri NASA',spatiu_news({news_site:'NASA'},'blogs'),en),S('esa','ESA',spatiu_news({news_site:'ESA'}),en),
    S('spacex','SpaceX',spatiu_news({title_contains:'SpaceX'})),S('luna','Artemis și Luna',spatiu_news({title_contains_one:'Artemis,Moon,lunar'})),S('marte','Marte',spatiu_news({title_contains:'Mars'})),S('statie','Stația spațială',spatiu_news({title_contains:'Space Station'}))])
  ],
  foot:[['NASA: imagini','https://www.nasa.gov/nasa-brand-center/images-and-media/'],['NASA EPIC','https://epic.gsfc.nasa.gov/about'],['ESA/Hubble (CC BY 4.0)','https://esahubble.org/copyright/'],['ESA/Webb (CC BY 4.0)','https://esawebb.org/copyright/'],['ESO (CC BY 4.0)','https://www.eso.org/public/outreach/copyright/'],
   ['Spaceflight News API (The Space Devs)','https://github.com/TheSpaceDevs/Tutorials/blob/main/faqs/faq_TSD.md#terms-of-use'],['Oameni în spațiu: corquaid (MIT)','https://github.com/corquaid/international-space-station-APIs'],['Wikidata (CC0)','https://www.wikidata.org/wiki/Wikidata:Licensing'],['Wikimedia Commons','https://commons.wikimedia.org/wiki/Commons:Licensing']].map(([t,u])=>hub_link(t,u,''))}))}
