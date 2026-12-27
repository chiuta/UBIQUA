/* SPDX-License-Identifier: Apache-2.0
   Atlasul lumii: locuri pe categorii, din Wikidata (CC0), prin serviciul de interogare Wikimedia
   (query-next, QLever; query.wikidata.org, Blazegraph, de rezervă până în iunie 2027).
   Fotografii din Wikimedia Commons, numai cu licență liberă, cu autor și licență. */
const atlas_EP=['https://query-next.wikidata.org/sparql','https://query.wikidata.org/sparql'];
const atlas_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
const atlas_HDR=Object.assign({Accept:'application/sparql-results+json'},atlas_UA);
const atlas_PFX='PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX p: <http://www.wikidata.org/prop/> PREFIX psv: <http://www.wikidata.org/prop/statement/value/> PREFIX psn: <http://www.wikidata.org/prop/statement/value-normalized/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX bd: <http://www.bigdata.com/rdf#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/> PREFIX geo: <http://www.opengis.net/ont/geosparql#> PREFIX geof: <http://www.opengis.net/def/function/geosparql/> ';
/* pe pagină; raza „în jur” (km), mai mică pe serverul de rezervă */
const atlas_N=24,atlas_R=5000,atlas_R1=500;
/* subcategorie: [id, pictogramă, nume, clase Wikidata (P31), pagini Wikimedia minime în lume, 'p' = fără localități locuite] */
const atlas_CATS=[
 ['apa','🌊','Apă și gheață',[
  ['cascade','💧','Cascade','34038',8],
  ['lacuri','🚣','Lacuri','23397 3505788 188025 211302 137690958 100900880 3511952',25],
  ['ghetari','❄','Ghețari','35666 46966',5],
  ['izvoare','♨','Gheizere și izvoare termale','83471 177380',5],
  ['fiorduri','🛥','Fiorduri','45776',5],
  ['plaje','🏖','Plaje','40080',8],
  ['recife','🐠','Recife','11292 184358',5]]],
 ['relief','⛰','Relief și natură',[
  ['munti','⛰','Munți și vârfuri','8502 207326',40],
  ['vulcani','🌋','Vulcani','8072 169358 212057 1330974 1197120 534282 1200524 1325302',10],
  ['canioane','🏜','Canioane și chei','150784 1744266',5],
  ['pesteri','🕳','Peșteri','35509 2232001 7558985',8],
  ['stanci','🌄','Stânci și arcade naturale','107679 954501 631305',8],
  ['deserturi','🐪','Deșerturi','8514',10],
  ['insule','🏝','Insule','23442 1161185 42523',40],
  ['parcuri','🌲','Parcuri naționale','46169 34918903 393259 1969226 1896949 18618819 14215551 1071482 6974775 1317754 1364273 21815132 1316973 1296040 3220096 95080679 20526152 1814183 943017 18618832 20488347 108060954',15]]],
 ['castele','🏰','Castele și situri',[
  ['castele','🏰','Castele','23413 751876 17715832 92026 92275707',15],
  ['palate','👑','Palate','16560 53536964 2651004 15848826',20],
  ['cetati','🛡','Cetăți și ziduri','57831 57821 1785071 88291 57346 1784293',12,'p'],
  ['arheo','🏺','Situri arheologice','839954 93342462 21752084 3363945',20,'p'],
  ['amfiteatre','🎭','Amfiteatre și teatre antice','7362268 54831 19757 2860319',5],
  ['piramide','🔺','Piramide','12516 175582 4363262 1456099',5],
  ['megaliti','🗿','Megaliți și dolmene','1935728 101659 935773 1035294 193475 164240',5],
  ['rupestra','🖐','Artă rupestră','1211146 214334 42195',5],
  ['apeducte','🚰','Apeducte','474 13218676',4],
  ['mausolee','⚱','Mausolee','162875',10]]],
 ['lacasuri','⛪','Lăcașuri',[
  ['catedrale','⛪','Catedrale și bazilici','2977 56242215 56242225 56242250 56242235 2713379 120560',20],
  ['manastiri','🔔','Mănăstiri','44613 160742 11784935 54074585 844619',15],
  ['temple','⛩','Temple','44539 5393308 842402 267596 855747 867143 845945',12],
  ['moschei','🕌','Moschei','32815',15],
  ['sinagogi','✡','Sinagogi','34627',8],
  ['pagode','🏯','Pagode și stupe','199451 180987',5]]],
 ['constr','🌉','Construcții',[
  ['poduri','🌉','Poduri','12280 537127 158438 12570 158555 3397526 1068842 1210334 1223230 181348',20],
  ['turnuri','🗼','Turnuri','12518 1440300 1440476 853854 797765 200334',12],
  ['zgarie','🏙','Zgârie-nori','11303',20],
  ['faruri','🔦','Faruri','39715 3378136',5],
  ['baraje','🌊','Baraje','12323 890545 3497167',10],
  ['tuneluri','🚇','Tuneluri','44377 1311958 2354973 1317590 3174082 109445423',8],
  ['canale','⚓','Canale','12284',12],
  ['mori','🌬','Mori de vânt și de apă','38720 185187',3],
  ['stadioane','🏟','Stadioane','483110',30],
  ['arcuri','🏛','Arcuri și obeliscuri','143912 170980',8],
  ['statui','🗽','Statui și monumente','1779653 179700 4989906',20]]],
 ['cultura','🎨','Cultură',[
  ['muzee','🖼','Muzee','33506 207694 17431399 16735822 3329412',25],
  ['aerliber','🏡','Muzee în aer liber','756102',3],
  ['biblioteci','📚','Biblioteci','7075 22806 856584 1438040 28564',20],
  ['teatre','🎭','Teatre','24354',12],
  ['opere','🎼','Opere','153562',8],
  ['botanice','🌺','Grădini botanice','167346 272231',8],
  ['zoo','🐘','Grădini zoologice și acvarii','43501 2281788',12],
  ['piete','🏘','Piețe celebre','174782',25],
  ['fantani','⛲','Fântâni','483453',8]]],
 ['stiinta','🔭','Știință',[
  ['observatoare','🔭','Observatoare','1254933 62832',10],
  ['radiotel','📡','Radiotelescoape','184356',5],
  ['planetarii','🌌','Planetarii','148319',4],
  ['acceleratoare','⚛','Acceleratoare de particule','130825 689863 16964297',4],
  ['polare','🐧','Stații polare și de cercetare','749622 195339',5],
  ['spatiale','🚀','Cosmodromuri și rampe','194188 1353183',8],
  ['muzstiinta','🔬','Muzee de știință și de istorie naturală','588140 1970365',10]]],
 ['transport','🚂','Transport',[
  ['gari','🚉','Gări celebre','55488 55485 18543139 7886778 1402443',20],
  ['funiculare','🚞','Funiculare','142031',3],
  ['telecabine','🚡','Telecabine','498002 13409250',3],
  ['feroviare','🚂','Căi ferate de munte și istorice','420962 1497019 378445 1112477',5],
  ['tramvaie','🚋','Rețele de tramvai','12162186',8]]],
 ['altele','🎡','Altele',[
  ['distractii','🎡','Parcuri de distracții','194195',12],
  ['rollercoaster','🎢','Montagne russe','204832',3],
  ['ceasuri','🕰','Ceasuri astronomice','5275',3],
  ['centre','🏘','Centre istorice','676050',15],
  ['fantoma','👻','Orașe-fantomă','74047',10],
  ['cratere','☄','Cratere de meteorit','55818',5]]]
];
/* continent: [cod, nume, țări (ISO), filtru pe coordonate]; Rusia: la Europa la vest de Urali, la Asia la est */
const atlas_CONT=[
 ['EU','Europa','AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO SM RS SK SI ES SE CH UA GB VA RU','geof:latitude(?c) > 34 && geof:longitude(?c) > -32 && geof:longitude(?c) < 60'],
 ['AS','Asia','AF AM AZ BH BD BT BN KH CN GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE HK MO RU','?ic != "RU" || geof:longitude(?c) >= 60'],
 ['AF','Africa','DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW EH',''],
 ['NA','America de Nord și Centrală','AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US GL PR',''],
 ['SA','America de Sud','AR BO BR CL CO EC GY PY PE SR UY VE GF FK',''],
 ['OC','Oceania','AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU NC PF CK NU GU AS MP WF TK',''],
 ['AN','Antarctica','','geof:latitude(?c) < -60']];
const atlas_CSS='.atlas-bar{display:flex;flex-wrap:wrap;margin:6px -3px}.atlas-bar>*{margin:3px;max-width:100%}';
/* numai licențe libere; NC și ND sunt excluse */
const atlas_FREE=/^(cc0|cc[ -]by|public ?domain|pd\b|gfdl|fal\b|attribution|copyrighted free use|no restrictions)/i;
const atlas_MEM=new Map(),atlas_PIC=new Map(),atlas_FAPT=new Map();
const atlas_lang=()=>typeof UL==='string'&&/^[a-z]{2,3}$/.test(UL)?UL:'ro';

/* întâi serverul nou, apoi cel vechi; o limită de cereri (403/429) nu se ocolește */
async function atlas_sparql(make){const key=make(false);if(atlas_MEM.has(key))return atlas_MEM.get(key);
 let first;
 for(let i=0;i<2;i++){
  try{const j=await hub_json(atlas_EP[i]+'?format=json&query='+encodeURIComponent(i?make(true):key),{headers:atlas_HDR,signal:AbortSignal.timeout(i?20000:30000)});
   const b=j&&j.results&&j.results.bindings;if(!Array.isArray(b))throw Error('răspuns');
   atlas_MEM.set(key,b);if(atlas_MEM.size>40)atlas_MEM.delete(atlas_MEM.keys().next().value);return b}
  catch(e){if(first)throw first;if(/^(403|429)$/.test(e&&e.message))throw e;first=e}}
 throw first}

/* sc: {k:'world'} | {k:'cont',id} | {k:'cc',cc} | {k:'near',la,lo}; v1 = serverul vechi (Blazegraph) */
function atlas_query(sub,sc,page,term,v1){
 const[,,,cls,min,opt]=sub,lg=atlas_lang(),near=sc.k==='near',f=['!STRSTARTS(STR(?c),"<")'];
 let w=`VALUES ?k{${cls.split(' ').map(x=>'wd:Q'+x).join(' ')}}`;
 if(near){const pt=`"Point(${sc.lo} ${sc.la})"^^geo:wktLiteral`;
  w=v1?`SERVICE wikibase:around{?item wdt:P625 ?c. bd:serviceParam wikibase:center ${pt}; wikibase:radius "${atlas_R1}"; wikibase:distance ?km.} ${w} ?item wdt:P31 ?k; wikibase:sitelinks ?s.`
   :`${w} ?item wdt:P31 ?k; wdt:P625 ?c. BIND(geof:distance(${pt},?c) AS ?km) ?item wikibase:sitelinks ?s.`;
  if(!v1)f.push('?km <= '+atlas_R)}
 else w+=' ?item wdt:P31 ?k; wikibase:sitelinks ?s; wdt:P625 ?c.';
 f.push('?s >= '+(sc.k==='world'&&!term?min:1));
 if(sc.k==='cc')w+=` ?item wdt:P17 ?pc. ?pc wdt:P297 "${sc.cc}".`;
 if(sc.k==='cont'){const c=atlas_CONT.find(x=>x[0]===sc.id);
  if(c[2])w+=` ?item wdt:P17 ?pc. ?pc wdt:P297 ?ic. VALUES ?ic{${c[2].split(' ').map(x=>'"'+x+'"').join(' ')}}`;
  if(c[3])f.push('('+c[3]+')')}
 /* filtrul de limbă stă separat: numai așa serverul folosește indexul (1 s în loc de 20 s) */
 if(term)w+=` ?item rdfs:label ?nl. FILTER(LANG(?nl) IN("${lg}","en","mul")) FILTER(CONTAINS(LCASE(?nl),"${term}"))`;
 if(opt==='p')w+=' FILTER NOT EXISTS{?item wdt:P1082 ?pop}';
 const order=(near?'?dist':'DESC(?sl)')+' ?item';
 const L1=(v,prop,l)=>`OPTIONAL{?item ${prop} ?${v} FILTER(LANG(?${v})="${l}")}`,W=(v,l)=>`OPTIONAL{?${v} schema:about ?item; schema:isPartOf <https://${l}.wikipedia.org/>}`;
 return atlas_PFX+`SELECT * WHERE{{SELECT ?item (MAX(?s) AS ?sl) (SAMPLE(?c) AS ?xy) (SAMPLE(?ph) AS ?img)${near?' (MIN(?km) AS ?dist)':''} WHERE{${w} FILTER(${f.join(' && ')}) OPTIONAL{?item wdt:P18 ?ph}} GROUP BY ?item ORDER BY ${order} LIMIT ${atlas_N} OFFSET ${page*atlas_N}} ${L1('l1','rdfs:label',lg)} ${L1('l2','rdfs:label','en')} ${L1('l3','rdfs:label','mul')} ${L1('d1','schema:description',lg)} ${L1('d2','schema:description','en')} ${W('w1',lg)} ${W('w2','en')} OPTIONAL{?item wdt:P17/wdt:P297 ?cc}} ORDER BY ${order}`}

/* un rând pe loc (limbile, țările și imaginile pot repeta rândurile) */
function atlas_rows(b){const m=new Map(),val=v=>v?v.value:'';
 for(const r of b){const q=(/Q\d+$/.exec(val(r.item))||[''])[0];if(!q)continue;
  let o=m.get(q);
  if(!o){const xy=/point\s*\(\s*(-?[\d.]+(?:e-?\d+)?)\s+(-?[\d.]+(?:e-?\d+)?)/i.exec(val(r.xy)),img=val(r.img),k=img.indexOf('Special:FilePath/');let file='';
   if(k>0)try{file=decodeURIComponent(img.slice(k+17)).replace(/_/g,' ')}catch{}
   m.set(q,o={q,pt:xy?[+xy[2],+xy[1]]:null,file,dist:r.dist?+r.dist.value:null,cc:[],name:'',desc:'',wp:'',en:false})}
  o.name=o.name||val(r.l1)||val(r.l2)||val(r.l3);o.desc=o.desc||val(r.d1)||val(r.d2);
  if(!o.wp||o.en){const w=val(r.w1)||val(r.w2);if(w){o.wp=w;o.en=!val(r.w1)&&atlas_lang()!=='en'}}
  const c=val(r.cc);if(/^[A-Z]{2}$/.test(c)&&o.cc.indexOf(c)<0)o.cc.push(c)}
 return Array.from(m.values())}

/* miniatură, autor și licență de pe Commons; fără licență liberă, fotografia nu se afișează */
async function atlas_photos(files){const need=Array.from(new Set(files)).filter(f=>f&&!atlas_PIC.has(f)),parts=[];
 let part=[],len=0;
 for(const f of need){const n=encodeURIComponent('File:'+f+'|').length;if(part.length&&len+n>5500){parts.push(part);part=[];len=0}part.push(f);len+=n}
 if(part.length)parts.push(part);
 for(const list of parts){
  const j=await hub_json('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=500&iiextmetadatafilter=Artist%7CCredit%7CLicenseShortName%7CNonFree&titles='+encodeURIComponent(list.map(f=>'File:'+f).join('|')),{headers:atlas_UA,signal:AbortSignal.timeout(15000)});
  const back=new Map((j.query.normalized||[]).map(x=>[x.to,x.from]));
  for(const g of j.query.pages){const f=String(back.get(g.title)||g.title).replace(/^File:/,''),ii=g.imageinfo&&g.imageinfo[0],m=ii&&ii.extmetadata||{},lic=hub_text(m.LicenseShortName&&m.LicenseShortName.value),thumb=ii?hub_url(ii.thumburl):'';
   if(!thumb||!atlas_FREE.test(lic)||/\bn[cd]\b/i.test(lic)||m.NonFree){atlas_PIC.set(f,null);continue}
   const by=hub_text(m.Artist&&m.Artist.value)||hub_text(m.Credit&&m.Credit.value)||'autor nespecificat';
   atlas_PIC.set(f,{img:thumb,big:ii.width>960?thumb.replace(/([\/-])500px-/,'$1960px-'):hub_url(ii.url)||thumb,by:by.length>70?by.slice(0,69)+'…':by,lic,page:hub_url(ii.descriptionurl)})}}}

const atlas_rom=n=>{let r='';[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].forEach(([v,s])=>{while(n>=v){r+=s;n-=v}});return r};
/* anul sau secolul, după precizia din Wikidata (7 = secol, 8 = deceniu, 9+ = an) */
function atlas_year(v,pr){const m=/^([+-]?)0*(\d+)-/.exec(v);if(!m||pr<7)return'';const y=+m[2],bc=m[1]==='-'?' î.Hr.':'';if(!y)return'';
 if(pr===7){const c=Math.ceil(y/100);return c<=40?'secolul '+atlas_rom(c)+bc:''}return(pr===8?'anii '+Math.floor(y/10)*10:y)+bc}
const atlas_m=v=>v>=10000?(v/1000).toLocaleString('ro-RO',{maximumFractionDigits:v>=1e5?0:1})+' km':Math.round(v).toLocaleString('ro-RO')+' m';
/* înălțime, altitudine, lungime (în metri) și an: se cer odată cu fotografiile și completează detaliul când sosesc */
const atlas_addFacts=(rows,items)=>rows.forEach((r,i)=>{const t=atlas_FAPT.get(r.q);if(t)items[i].d=[items[i]._d,t].filter(Boolean).join('\n')});
function atlas_facts(rows){const need=rows.filter(r=>!atlas_FAPT.has(r.q)).map(r=>'wd:'+r.q);if(!need.length)return Promise.resolve();
 const q=atlas_PFX+`SELECT ?item ?k ?v ?pr WHERE{VALUES ?item{${need.join(' ')}} {?item p:P2048/psn:P2048/wikibase:quantityAmount ?v BIND("h" AS ?k)} UNION {?item p:P2044/psn:P2044/wikibase:quantityAmount ?v BIND("e" AS ?k)} UNION {?item p:P2043/psn:P2043/wikibase:quantityAmount ?v BIND("l" AS ?k)} UNION {?item p:P571/psv:P571 ?t. ?t wikibase:timeValue ?v; wikibase:timePrecision ?pr BIND("y" AS ?k)}}`;
 return hub_json(atlas_EP[0]+'?format=json&query='+encodeURIComponent(q),{headers:atlas_HDR,signal:AbortSignal.timeout(15000)}).then(j=>{
  const m=new Map();
  for(const b of j.results.bindings){const id=(/Q\d+$/.exec(b.item.value)||[''])[0],k=b.k.value;let o=m.get(id);if(!o)m.set(id,o={});
   if(k==='y'){const y=atlas_year(b.v.value,+b.pr.value);if(y&&!o.y)o.y=y}else o[k]=o[k]===undefined?+b.v.value:Math.max(o[k],+b.v.value)}
  for(const w of need){const id=w.slice(3),o=m.get(id)||{};
   atlas_FAPT.set(id,[o.h>0?'📐 Înălțime: '+atlas_m(o.h):'',o.e!==undefined?'⛰ Altitudine: '+Math.round(o.e).toLocaleString('ro-RO')+' m':'',o.l>0?'↔ Lungime: '+atlas_m(o.l):'',o.y?'🗓 Datare: '+o.y:''].filter(Boolean).join('\n'))}
 }).catch(()=>{})}

/* pe televizor, un cod QR pentru telefon; altfel, filă nouă */
const atlas_open=(u,t)=>{if(document.documentElement.classList.contains('tvmode'))qr_show(u,t);else window.open(u,'_blank','noopener,noreferrer')};
function atlas_item(r,sub,around){const p=r.file?atlas_PIC.get(r.file):null,name=r.name||r.q,cc=r.cc.slice(0,3).map(land).join(', ')+(r.cc.length>3?' …':'');
 const x={t:name,s:[r.dist==null?'':'📏 '+kmText(r.dist),cc].filter(Boolean).join(' · '),ic:sub[1],la:r.pt?r.pt[0]:'',lo:r.pt?r.pt[1]:'',
  href:r.wp||'https://www.wikidata.org/wiki/'+r.q,hrefText:!r.wp?'🌐 Wikidata':r.en?'🌐 Wikipedia (engleză)':'🌐 Wikipedia',lic:'Date: Wikidata (CC0)',actions:[]};
 x.d=x._d=[r.desc,r.pt?'📍 '+r.pt[0].toFixed(4)+', '+r.pt[1].toFixed(4):''].filter(Boolean).join('\n');
 if(p){x.img=p.img;x.big=p.big;x.alt=name;x.lic='Foto: '+p.by+' · '+p.lic+' (Wikimedia Commons)'}
 if(r.pt)x.actions.push(['🧭 Ce mai e în jur',()=>around(r.pt,name,r.q)]);
 if(p&&p.page)x.actions.push(['📷 Pagina fotografiei',()=>atlas_open(p.page,name)]);
 return x}

async function atlas_load(sub,sc,{q,page,alive},around){
 const term=q.toLowerCase().replace(/[\\"'\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
 if(q&&term.length<3)return{items:[],note:'Scrie cel puțin 3 litere.'};
 const found=atlas_rows(await atlas_sparql(v1=>atlas_query(sub,sc,page,term,v1)));
 if(!alive())return[];
 /* „Ce mai e în jur”: fără locul de la care s-a plecat */
 const rows=sc.skip?found.filter(r=>r.q!==sc.skip):found,facts=atlas_facts(rows);
 let note='';await atlas_photos(rows.map(r=>r.file)).catch(()=>{note='Fotografiile nu au putut fi încărcate acum.'});
 if(!alive())return[];
 const items=rows.map(r=>atlas_item(r,sub,around));atlas_addFacts(rows,items);facts.then(()=>atlas_addFacts(rows,items));
 if(!rows.length&&!page&&!q&&sc.k!=='world')note=sc.k==='near'?'Nimic în raza de căutare în această subcategorie.':'Nimic în zona aleasă în această subcategorie.';
 return{items,note,more:found.length>=atlas_N}}

function mod_atlas(){start();hub_css();
 if(!document.getElementById('atlascss'))document.head.append(el('style',{id:'atlascss',textContent:atlas_CSS}));
 const s=store.get('ubq_atlas_unde',{k:'world'});
 let sc=s.k==='cont'&&atlas_CONT.some(c=>c[0]===s.id)?{k:'cont',id:s.id}:s.k==='cc'&&/^[A-Z]{2}$/.test(s.cc)?{k:'cc',cc:s.cc}:{k:'world'},seq=0;
 const box=el('div'),state=P('');state.setAttribute('aria-live','polite');
 const sel=el('select',{},el('option',{value:'',textContent:'Continent sau țară…'}),
  el('optgroup',{label:'Continente'},...atlas_CONT.map(c=>el('option',{value:'@'+c[0],textContent:c[1]}))),
  el('optgroup',{label:'Țări'},...Array.from(new Set(atlas_CONT.map(c=>c[2]).join(' ').split(' ').filter(Boolean))).sort((a,b)=>String(land(a)).localeCompare(String(land(b)),'ro')).map(c=>el('option',{value:c,textContent:land(c)}))));
 sel.setAttribute('aria-label','Continent sau țară');
 const bWorld=B('🌍 Toată lumea',()=>set({k:'world'})),bPlace=B('📌 Lângă locul ales',()=>place()),bGps=B('🛰 Lângă mine (GPS)',()=>gps());
 const bar=el('div',{className:'atlas-bar'},bWorld,bPlace,bGps,sel);
 const where=()=>sc.k==='world'?'Toată lumea':sc.k==='cc'?land(sc.cc):sc.k==='cont'?atlas_CONT.find(c=>c[0]===sc.id)[1]:'';
 const draw=()=>{if(xL)xL.clearLayers();
  bWorld.classList.toggle('on',sc.k==='world');bPlace.classList.toggle('on',sc.tab==='place');bGps.classList.toggle('on',sc.tab==='gps');
  sel.value=sc.k==='cont'?'@'+sc.id:sc.k==='cc'?sc.cc:'';
  state.textContent=sc.k==='near'?`Lângă: ${sc.n} (${sc.la}, ${sc.lo}). Cele mai apropiate întâi (în linie dreaptă).`:`Unde: ${where()}. Cele mai cunoscute întâi.`;
  box.replaceChildren(hub({key:'ubq_atlas',layer:()=>xL,cats:atlas_CATS.map(([id,ic,n,subs])=>({id,ic,n,subs:subs.map(sub=>(
    {id:sub[0],ic:sub[1],n:sub[2],ph:'Caută după nume…',load:(cur=>a=>atlas_load(sub,cur,a,around))(sc)}))})),
   foot:[hub_link('Wikidata (CC0)','https://www.wikidata.org/wiki/Wikidata:Licensing',''),hub_link('Serviciul de interogare Wikidata','https://query-next.wikidata.org/',''),hub_link('Wikimedia Commons (licență pe fiecare fișier)','https://commons.wikimedia.org/wiki/Commons:Licensing','')]}));
  if(sc.k==='near'&&map&&xL)L.circleMarker([+sc.la,+sc.lo],{radius:6,color:'#2563eb',fillOpacity:.9}).bindPopup(el('b',{textContent:sc.n})).addTo(xL)};
 const set=v=>{seq++;sc=v;if(v.k!=='near')store.set('ubq_atlas_unde',v);draw()};
 const near=(tab,la,lo,n,skip)=>set({k:'near',tab,la:(+la).toFixed(3),lo:(+lo).toFixed(3),n,skip});
 const place=()=>{const c=placeNow(),la=c?+c.la:NaN,lo=c?+c.lo:NaN;
  if(!Number.isFinite(la)||!Number.isFinite(lo)||(!la&&!lo)){state.textContent='Locul ales nu are coordonate. Folosește GPS-ul sau alege o țară.';return}
  near('place',la,lo,c.n||'locul ales')};
 const gps=()=>{const my=++seq;state.textContent='Cer poziția de la dispozitiv…';
  whereAmI().then(p=>{if(my!==seq||!box.isConnected)return;
   if(!p){state.textContent='Nu am putut afla poziția. Alege un loc în aplicație sau o țară.';return}
   near('gps',p.la,p.lo,p.gps?'poziția ta (GPS)':p.n+' (GPS indisponibil, folosesc locul ales)')})};
 const around=(pt,n,id)=>{near('item',pt[0],pt[1],n,id);bar.scrollIntoView({block:'start'});setTimeout(()=>{const b=box.querySelector('.hub-subs button.on');if(b)b.focus({preventScroll:true})},60)};
 sel.onchange=()=>{const v=sel.value;if(v)set(v[0]==='@'?{k:'cont',id:v.slice(1)}:{k:'cc',cc:v})};
 panel('🗺 Atlasul lumii',P('Cascade, castele, faruri, observatoare și multe altele, din toată lumea: date din Wikidata, fotografii libere din Wikimedia Commons.'),bar,state,box,
  el('small',{textContent:'Datele se cer serverelor Wikimedia, care îți văd adresa IP. Poziția locului ales sau cea din GPS (rotunjită la circa 100 m) pleacă spre Wikidata numai când cauți în jur.'}));
 draw()}
