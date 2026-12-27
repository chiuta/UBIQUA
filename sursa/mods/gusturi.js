/* 🍲 Gusturile lumii: bucate, produse, băuturi, piețe și rețete din date deschise. SPDX-License-Identifier: Apache-2.0
   Wikidata (CC0, SPARQL), Wikimedia Commons (numai fotografii cu licență liberă, cu autor), Open Food Facts (ODbL, foto CC BY-SA),
   Open Brewery DB (MIT), eAmbrosia – registrul UE al indicațiilor geografice (CC BY 4.0), OpenStreetMap (ODbL),
   Wikibooks și Wikipedia (CC BY-SA 4.0). */
const gusturi_N=24;
const gusturi_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
const gusturi_EP=['https://query-next.wikidata.org/sparql','https://query.wikidata.org/sparql'];
const gusturi_PFX='PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/> ';
const gusturi_PIC=new Map(),gusturi_OFFT=[];
/* coduri vechi sau dublate, pe care Intl le cunoaște, dar Wikidata nu le folosește */
const gusturi_OLD=/^(BU|CS|DD|FX|NT|SU|TP|YD|YU|ZR|AN|NH|RH|VD|DY|HV|UK)$/;
const gusturi_ALIAS={sua:'US',anglia:'GB',uk:'GB','marea britanie':'GB',olanda:'NL',rusia:'RU',coreea:'KR',moldova:'MD',cehia:'CZ',turcia:'TR'};
/* tipurile de bucate, după clasele din Wikidata: [id, etichetă, clase…] */
const gusturi_CLS={
 tipuri:[['supe','🥣 Supe','Q41415'],['salate','🥗 Salate','Q9266'],['paste','🍝 Paste','Q178'],['galuste','🥟 Găluște','Q1854639'],['carnati','🌭 Cârnați și mezeluri','Q131419'],['sosuri','🥫 Sosuri','Q178359'],['strada','🌮 Mâncare de stradă','Q1316209'],['terci','🥣 Terciuri','Q186817']],
 paine:[['paine','🥖 Pâine','Q7802'],['plata','🥙 Pâine plată','Q666242'],['placinte','🥧 Plăcinte și tarte','Q13360264'],['patiserie','🥐 Patiserie','Q477248']],
 desert:[['toate','🍮 Toate deserturile','Q182940'],['torturi','🎂 Torturi și prăjituri','Q13276'],['inghetata','🍨 Înghețată','Q13233'],['biscuiti','🍪 Biscuiți','Q13266','Q13270'],['dulciuri','🍬 Dulciuri','Q5159627'],['budinci','🍮 Budinci','Q9053']],
 bauturi:[['cafea','☕ Cafea','Q8486'],['ceai','🍵 Ceaiuri','Q6097'],['sucuri','🍊 Sucuri','Q8492'],['racoritoare','🥤 Răcoritoare','Q147538']]};
/* produse românești înregistrate ca IGP sau DOP (eAmbrosia, numărul EUGI), cu elementul Wikidata unde există */
const gusturi_GI=[['Telemea de Ibănești','DOP','15940','🧀','Q60838883'],['Telemea de Sibiu','IGP','16169','🧀'],['Cașcaval de Săveni','IGP','15508','🧀'],['Brânză frământată de Teaca','IGP','20946','🧀'],
 ['Salam de Sibiu','IGP','15946','🥓','Q3469580'],['Salam Poiana Mărului','IGP','20953','🥓'],['Salinate de Turda','IGP','18367','🥓'],['Cârnați de Pleșcoi','IGP','14997','🌭','Q3474166'],['Cârnați din topor din Vâlcea','IGP','20440','🌭'],['Babic de Buzău','IGP','19764','🥓','Q2877843'],
 ['Novac afumat din Țara Bârsei','IGP','15892','🐟'],['Scrumbie de Dunăre afumată','IGP','15161','🐟'],['Batog de sturion','IGP','19580','🐟'],['Salată cu icre de știucă de Tulcea','IGP','16218','🐟'],
 ['Magiun de prune Topoloveni','IGP','13848','🍯','Q3277015'],['Plăcintă dobrogeană','IGP','16565','🥧'],['Pită de Pecica','IGP','18420','🥖','Q7199577']];
/* elemente din lista UNESCO a patrimoniului imaterial legate de mâncare și băutură */
const gusturi_UNESCO='Q2164953 Q192786 Q207965 Q234138 Q47564 Q3389507 Q27500854 Q76605 Q4551 Q909438 Q113025274 Q113025269 Q96213234 Q50922907 Q43022 Q1150728 Q130609436 Q97160325 Q115741476 Q141260865 Q131429182 Q863425 Q3273642 Q7565043 Q485796 Q16841203 Q2216731 Q31352561 Q3068890 Q3649330 Q142841916 Q142856243 Q142830521 Q142851831 Q907289 Q925437 Q379746 Q2961380 Q96213188 Q113025268 Q113025339 Q1959119 Q85877744 Q368610 Q50922878';
const gusturi_MARKET='VALUES ?mt{wd:Q330284 wd:Q2080521 wd:Q28142754 wd:Q219760 wd:Q1522620 wd:Q1188480 wd:Q1962840 wd:Q842153 wd:Q510177} ?i wdt:P31 ?mt. MINUS{?i wdt:P31 wd:Q3390477}';
const gusturi_CITIES=[['buc','București',44.4325,26.1039],['cluj','Cluj-Napoca',46.7712,23.6236],['iasi','Iași',47.1585,27.6014],['tim','Timișoara',45.756,21.2299],['cta','Constanța',44.1792,28.6498],['bv','Brașov',45.6522,25.6108]];
const gusturi_OBCC={'United States':'US',Germany:'DE',Netherlands:'NL',Australia:'AU',Belgium:'BE',Canada:'CA','New Zealand':'NZ','South Africa':'ZA',Portugal:'PT',Ireland:'IE',Finland:'FI','South Korea':'KR',Sweden:'SE',Poland:'PL',Singapore:'SG',Austria:'AT',Japan:'JP',Italy:'IT',France:'FR',Ukraine:'UA'};
const gusturi_OBT={micro:'microberărie',nano:'nanoberărie',regional:'berărie regională',brewpub:'berărie cu local',large:'berărie mare',bar:'bar cu berărie',contract:'producție la comandă',proprietor:'marcă proprie',taproom:'sală de degustare'};
const gusturi_ALG={milk:'lapte',gluten:'gluten',eggs:'ouă',soybeans:'soia',nuts:'fructe cu coajă lemnoasă',peanuts:'arahide',fish:'pește',crustaceans:'crustacee',celery:'țelină',mustard:'muștar','sesame-seeds':'susan','sulphur-dioxide-and-sulphites':'sulfiți',lupin:'lupin',molluscs:'moluște'};
const gusturi_RETETE=[['it','Italiene','Italian'],['fr','Franțuzești','French'],['in','Indiene','Indian'],['cn','Chinezești','Chinese'],['jp','Japoneze','Japanese'],['mx','Mexicane','Mexican'],['gr','Grecești','Greek'],['tr','Turcești','Turkish'],['th','Thailandeze','Thai'],['me','Orientul Mijlociu','Middle Eastern'],['ds','Deserturi','Dessert'],['su','Supe','Soup'],['ve','Vegetariene','Vegetarian']];

const gusturi_lang=()=>typeof UL==='string'&&/^[a-z]{2,3}$/.test(UL)?UL:'ro';
const gusturi_open=u=>()=>window.open(u,'_blank','noopener');
const gusturi_join=(a,s)=>a.filter(Boolean).join(s||' · ');
/* la Wikimedia: antet de identificare și o singură reîncercare, după o pauză (un 429 poate veni fără CORS) */
async function gusturi_json(u){try{return await hub_json(u,{headers:gusturi_UA})}catch{await new Promise(r=>setTimeout(r,3000));return hub_json(u,{headers:gusturi_UA})}}
/* QLever întâi (rapid), apoi serviciul vechi; o limită de cereri nu se ocolește */
async function gusturi_sparql(q){let err;
 for(const ep of gusturi_EP){try{const j=await hub_json(ep+'?format=json&query='+encodeURIComponent(gusturi_PFX+q),{headers:Object.assign({Accept:'application/sparql-results+json'},gusturi_UA)});
  return j.results.bindings}catch(e){if(e.message==='429')throw e;err=e}}
 throw err}
/* fotografii Commons: numai cu licență liberă; fără licență nu se afișează */
async function gusturi_photos(files){const need=files.filter((f,i)=>f&&!gusturi_PIC.has(f)&&files.indexOf(f)===i);
 for(let k=0;k<need.length;k+=50){const part=need.slice(k,k+50);
  const j=await gusturi_json('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url%7Cextmetadata%7Csize&iiurlwidth=500&iiextmetadatafilter=Artist%7CCredit%7CLicenseShortName&titles='+encodeURIComponent(part.map(f=>'File:'+f).join('|')));
  const back=new Map((j.query.normalized||[]).map(x=>[x.to,x.from]));
  for(const g of j.query.pages){const f=(back.get(g.title)||g.title).replace(/^File:/,''),ii=(g.imageinfo||[])[0],m=ii&&ii.extmetadata||{},v=n=>hub_text((m[n]||{}).value),lic=v('LicenseShortName'),src=hub_url(ii&&ii.thumburl);
   gusturi_PIC.set(f,src&&/^(cc0|cc[ -]by([ -]sa)?\b|public domain|pd\b|gfdl|fal\b|attribution)/i.test(lic)&&!/\b(nc|nd)\b/i.test(lic)?{src,big:ii.width>1000?src.replace('/500px-','/960px-'):src,by:(v('Artist')||v('Credit')||'autor nespecificat').slice(0,60),lic,page:hub_url(ii.descriptionurl)}:null)}}}
const gusturi_file=u=>{const k=u.indexOf('Special:FilePath/');if(k<0)return'';try{return decodeURIComponent(u.slice(k+17)).replace(/_/g,' ')}catch{return''}};
/* numele de țară scris de om → cod ISO (în limba interfeței) */
function gusturi_cc(s){const n=norm(s.trim());if(gusturi_ALIAS[n])return gusturi_ALIAS[n];let pre='';
 for(let a=65;a<91;a++)for(let b=65;b<91;b++){const c=String.fromCharCode(a,b);if(gusturi_OLD.test(c))continue;const m=cName(c);if(!m||m===c)continue;const k=norm(m);if(k===n)return c;if(!pre&&n.length>=5&&!k.indexOf(n))pre=c}
 return pre}
function gusturi_here(){const p=placeNow(),h=p&&iso(p)?p:hereCam(),cc=h?String(iso(h)||'').toUpperCase():'';return cc==='UK'?'GB':cc}

/* ---------- Wikidata ---------- */
const gusturi_cls=c=>`VALUES ?t{${c.map(x=>'wd:'+x).join(' ')}} ?i (wdt:P31|wdt:P279)/wdt:P279* ?t.`;
/* în Wikidata, originea e adesea Anglia sau Țările de Jos, care nu au cod ISO propriu */
const gusturi_ORIG={NL:'wd:Q55 wd:Q29999',GB:'wd:Q145 wd:Q21 wd:Q22 wd:Q25 wd:Q26',CN:'wd:Q148 wd:Q29520',KR:'wd:Q884 wd:Q18097'};
const gusturi_from=cc=>(gusturi_ORIG[cc]?`VALUES ?c0{${gusturi_ORIG[cc]}}`:`?c0 wdt:P297 "${cc}".`)+' {?i wdt:P495 ?c0} UNION {?i wdt:P17 ?c0}';
/* numai țări (și Anglia, Scoția, Țările de Jos…): altfel „Orientul Mijlociu” sau un imperiu dispărut ar amesteca continentele */
const gusturi_cont=k=>`VALUES ?k{${k}} ?c1 wdt:P30 ?k. {?c1 wdt:P297 ?iso} UNION {VALUES ?c1{wd:Q21 wd:Q22 wd:Q25 wd:Q26 wd:Q55 wd:Q29520 wd:Q18097}} ?i wdt:P495 ?c1.`;
/* căutarea: o țară recunoscută filtrează după origine, orice alt text după nume (în listele unei singure țări, numai după nume) */
function gusturi_filter(q,byName){if(!q)return'';const cc=!byName&&gusturi_cc(q);if(cc)return gusturi_from(cc);
 return`?i rdfs:label ?nm. FILTER(LANG(?nm)="${gusturi_lang()}"||LANG(?nm)="en"||LANG(?nm)="mul") FILTER(CONTAINS(LCASE(?nm),${JSON.stringify(q.toLowerCase())}))`}
/* întâi lista (după câte Wikipedii au articol), apoi numele și descrierile numai pentru pagina cerută */
function gusturi_q(where,off,o){const lg=gusturi_lang(),org=o.orig||'?or',t=(v,p,l)=>`OPTIONAL{?i ${p} ?${v} FILTER(LANG(?${v})="${l}")}`,w=(v,l)=>`OPTIONAL{?${v} schema:about ?i; schema:isPartOf <https://${l}.wikipedia.org/>}`,
  lbl=`OPTIONAL{${org} rdfs:label ?ro FILTER(LANG(?ro)="${lg}")} OPTIONAL{${org} rdfs:label ?ren FILTER(LANG(?ren)="en")}`;
 return`SELECT * WHERE{{SELECT ?i (MAX(?s0) AS ?sl) (SAMPLE(?g) AS ?img) (SAMPLE(?ro) AS ?ol) (SAMPLE(?ren) AS ?oe)${o.geo?' (SAMPLE(?pt) AS ?geo)':''} WHERE{${where} ?i wikibase:sitelinks ?s0. ${o.noimg?'OPTIONAL{?i wdt:P18 ?g}':'?i wdt:P18 ?g.'} ${o.orig?lbl:`OPTIONAL{?i wdt:${o.cp||'P495'} ?or. ${lbl}}`}${o.geo?' OPTIONAL{?i wdt:P625 ?pt}':''}} GROUP BY ?i ORDER BY DESC(?sl) ?i LIMIT ${gusturi_N+1} OFFSET ${off}} ${t('l','rdfs:label',lg)} ${t('lm','rdfs:label','mul')} ${t('le','rdfs:label','en')} ${t('d','schema:description',lg)} ${t('de','schema:description','en')} ${w('w',lg)} ${w('we','en')}} ORDER BY DESC(?sl) ?i`}
function gusturi_card(b,o){const v=k=>b[k]?b[k].value:'',id=v('i').replace(/^.*\//,''),t=v('l')||v('lm')||v('le');if(!t)return null;
 const tara=v('ol')||v('oe'),desc=v('d')||v('de'),f=gusturi_file(v('img')),p=f&&gusturi_PIC.get(f),wp=hub_url(v('w')||v('we')),g=/^point\(([-\d.]+) ([-\d.]+)\)/i.exec(v('geo'));
 const x={t,s:gusturi_join([tara,desc]),d:gusturi_join([desc,tara?'Țara: '+tara:''],'\n'),ic:o.ic||'🍽',lic:(p?'Foto: '+p.by+' · '+p.lic+' (Wikimedia Commons) · ':'')+'date: Wikidata (CC0)',href:wp||'https://www.wikidata.org/wiki/'+id,hrefText:wp?'📖 Wikipedia':'🌐 Wikidata',actions:[]};
 if(wp)x.actions.push(['ℹ Rezumat',e=>gusturi_summary(e,wp)]);
 if(p){x.img=p.src;x.big=p.big;if(p.page)x.actions.push(['📷 Fotografia',gusturi_open(p.page)])}
 if(g){x.lo=+g[1];x.la=+g[2]}
 return x}
async function gusturi_wd(where,page,o){o=o||{};const rows=await gusturi_sparql(gusturi_q(where,page*gusturi_N,o)),list=rows.slice(0,gusturi_N);
 let note=o.note||'';try{await gusturi_photos(list.map(b=>b.img?gusturi_file(b.img.value):''))}catch{note=gusturi_join([note,'Fotografiile nu au putut fi încărcate acum.'],' ')}
 return{items:list.map(b=>gusturi_card(b,o)),more:rows.length>gusturi_N,note}}
const gusturi_sub=(id,n,where,o)=>({id,n,ph:o&&o.byName?'Caută după nume':'Țară sau nume (ex.: Italia)',load:({q,page})=>gusturi_wd(where+' '+gusturi_filter(q,o&&o.byName),page,o)});
/* din țara locului ales în aplicație */
const gusturi_loc=(where,o)=>({id:'loc',n:'📍 Din țara locului ales',load:async({page})=>{const cc=gusturi_here();if(!cc)return{items:[],note:'Alege întâi un loc: o cameră sau un punct pe hartă.'};
 const r=await gusturi_wd(gusturi_from(cc)+' '+where,page,o);r.note=gusturi_join(['Țara locului ales: '+cName(cc)+'.',r.note],' ');return r}});

/* ---------- rezumat Wikipedia, rețetă, registrul UE, ingrediente (la cerere, în fișă) ---------- */
function gusturi_box(e){const d=e.target.closest('.hub-detail');let b=d.querySelector('.gusturi-x');if(!b){b=el('div',{className:'gusturi-x'});d.append(b)}b.replaceChildren(P('Încarc…'));return b}
const gusturi_note=t=>el('small',{textContent:t});
async function gusturi_summary(e,wp){const b=gusturi_box(e),m=/^https:\/\/([a-z-]+)\.wikipedia\.org\/wiki\/(.+)$/.exec(wp);
 try{const j=await gusturi_json(`https://${m[1]}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(decodeURIComponent(m[2]))}`);b.replaceChildren(P(j.extract||'Fără rezumat.'),gusturi_note('Text: Wikipedia, CC BY-SA 4.0'))}
 catch{b.replaceChildren(P('Nu am putut încărca textul.'))}}
async function gusturi_read(e,host,title){const b=gusturi_box(e);
 try{const j=await gusturi_json(`https://${host}/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=extracts&explaintext=1&titles=${encodeURIComponent(title)}`),x=j.query.pages[0].extract||'';
  b.replaceChildren(P(x.replace(/^\s*Cookbook \|.*\n/,'').replace(/^=+ *(.*?) *=+$/gm,'▸ $1').replace(/\n{3,}/g,'\n\n').trim().slice(0,6000)||'Pagina nu are text.'),gusturi_note('Text: contributorii Wikibooks, CC BY-SA 4.0'))}
 catch{b.replaceChildren(P('Nu am putut încărca textul.'))}}
async function gusturi_register(e,id){const b=gusturi_box(e);
 try{const j=await hub_json('https://webgate.ec.europa.eu/eambrosia-api/api/v1/geographical-indications/'+id+'?lang=ro'),c=(j.cnClassification||[])[0];
  b.replaceChildren(P(gusturi_join(['Nume protejat: '+[].concat(j.protectedNames||[]).join(', '),'Număr de dosar: '+j.fileNumber,j.status==='registered'?'Stare: înregistrat':'Stare: '+j.status,j.euProtectionDate?'Data protecției în UE (din registru): '+j.euProtectionDate:'',c?'Categorie: '+hub_text(c.cnTranslation):''],'\n')),
   ...(j.publications||[]).slice(0,4).filter(x=>hub_url(x.uri)).map(x=>hub_link('📄 '+x.text,x.uri)),el('br'),gusturi_note('© Uniunea Europeană, eAmbrosia (CC BY 4.0)'))}
 catch{b.replaceChildren(P('Nu am putut încărca datele din registrul UE.'))}}

/* ---------- România: indicații geografice ---------- */
async function gusturi_gi({q}){let note='Produse cu nume protejat în Uniunea Europeană: IGP = indicație geografică protejată, DOP = denumire de origine protejată.';
 const list=gusturi_GI.filter(g=>!q||norm(g[0]).indexOf(norm(q))>=0),files={};
 try{const rows=await gusturi_sparql(`SELECT ?i ?img WHERE{VALUES ?i{${gusturi_GI.filter(g=>g[4]).map(g=>'wd:'+g[4]).join(' ')}} ?i wdt:P18 ?img}`);
  for(const r of rows)files[r.i.value.replace(/^.*\//,'')]=gusturi_file(r.img.value);await gusturi_photos(Object.values(files))}catch{note+=' Fotografiile nu au putut fi încărcate acum.'}
 return{note,items:list.map(([t,kind,id,ic,qid])=>{const p=gusturi_PIC.get(files[qid]),kl=kind==='DOP'?'denumire de origine protejată':'indicație geografică protejată';
  return{t,s:kind+' · '+kl,d:'Produs românesc cu '+kl+' ('+kind+') în Uniunea Europeană.',ic,img:p&&p.src,big:p&&p.big,lic:(p?'Foto: '+p.by+' · '+p.lic+' (Wikimedia Commons) · ':'')+'© Uniunea Europeană, eAmbrosia (CC BY 4.0)',
   href:'https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/',hrefText:'🌐 Registrul UE (eAmbrosia)',actions:[['📄 Date oficiale UE',e=>gusturi_register(e,'EUGI000000'+id)],...(p&&p.page?[['📷 Fotografia',gusturi_open(p.page)]]:[])]}})}}

/* ---------- Open Food Facts: cel mult 10 căutări pe minut ---------- */
const gusturi_OFFC='code,product_name,product_name_ro,product_name_en,brands,quantity,image_front_small_url,image_front_url,nutriscore_grade,nova_group,categories_tags';
const gusturi_OFFA='&app_name=UBIQUA&app_version=1';
function gusturi_offWait(){const now=Date.now();while(gusturi_OFFT.length&&gusturi_OFFT[0]<now-61e3)gusturi_OFFT.shift();if(gusturi_OFFT.length>=9)throw Error('429');gusturi_OFFT.push(now)}
function gusturi_prod(p,sub){const code=String(p.code||'').replace(/\D/g,'');if(!code)return null;
 const br=[].concat(p.brands||[]).join(', ').replace(/\b\w\w:/g,''),ns=/^[a-e]$/.test(p.nutriscore_grade)?'Nutri-Score '+p.nutriscore_grade.toUpperCase():'';
 return{t:hub_text(p['product_name_'+gusturi_lang()]||p.product_name_ro||p.product_name||p.product_name_en)||code,s:gusturi_join([br,p.quantity].map(hub_text)),d:gusturi_join([ns,p.nova_group?'Grup NOVA (gradul de procesare, 1–4): '+p.nova_group:'','Cod de bare: '+code],'\n'),
  img:hub_url(p.image_front_small_url),big:hub_url(p.image_front_url),ic:'🛒',fit:true,lic:'Open Food Facts (ODbL) · foto CC BY-SA',href:`https://${sub}.openfoodfacts.org/product/${code}`,hrefText:'🌐 Fișa completă',actions:[['🧪 Ingrediente și alergeni',e=>gusturi_ingr(e,code)]]}}
async function gusturi_ingr(e,code){const b=gusturi_box(e);
 try{const j=await hub_json(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=ingredients_text,ingredients_text_ro,allergens_tags,nutriments${gusturi_OFFA}`),p=j.product||{},n=p.nutriments||{},ing=hub_text(p.ingredients_text_ro||p.ingredients_text),
   al=(p.allergens_tags||[]).map(a=>{const k=a.replace(/^\w+:/,'');return gusturi_ALG[k]||k}).join(', '),
   /* fără energie, restul valorilor sunt adesea zerouri puse la întâmplare */
   val=typeof n['energy-kcal_100g']!=='number'?'':[['energy-kcal_100g','kcal'],['fat_100g','g grăsimi'],['sugars_100g','g zaharuri'],['salt_100g','g sare'],['proteins_100g','g proteine']].filter(x=>typeof n[x[0]]==='number').map(x=>Math.round(n[x[0]]*10)/10+' '+x[1]).join(' · ');
  b.replaceChildren(P(gusturi_join([ing?'Ingrediente: '+ing:'Ingrediente: necompletate.',al?'Alergeni: '+al:'',val?'La 100 g sau 100 ml: '+val:''],'\n')),gusturi_note('Date introduse de voluntari: verifică eticheta. Open Food Facts (ODbL)'))}
 catch{b.replaceChildren(P('Nu am putut încărca datele produsului.'))}}
/* numele de țară folosit de Open Food Facts: „united-states”, „czech-republic”… */
const gusturi_slug=cc=>cc==='CZ'?'czech-republic':cc==='HK'?'hong-kong':norm(new Intl.DisplayNames(['en'],{type:'region'}).of(cc)).replace(/&/g,'and').replace(/\(.*?\)/g,'').replace(/[^a-z]+/g,'-').replace(/^-|-$/g,'');
/* serviciul de căutare al Open Food Facts: produsele vândute într-o țară; fără text, cele mai scanate (fără alcool) */
async function gusturi_sal(term,cat,page,cc){gusturi_offWait();cc=cc||'RO';
 const q=[term,'countries:"en:'+gusturi_slug(cc)+'"',cat?'categories:"en:'+cat+'"':term?'':'NOT categories:"en:alcoholic-beverages"'].filter(Boolean).join(' ');
 const j=await hub_json(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}${term?'':'&sort_by=-unique_scans_n'}&page_size=${gusturi_N}&page=${page+1}&fields=${gusturi_OFFC}`);
 return{items:(j.hits||[]).map(p=>gusturi_prod(p,cc==='GB'?'uk':cc.toLowerCase())),more:page+1<j.page_count}}
/* cod de bare → fișa produsului; altfel, după nume */
async function gusturi_offFind(q,cat,page){
 if(/^\d{8,14}$/.test(q)){try{const j=await hub_json(`https://world.openfoodfacts.org/api/v2/product/${q}.json?fields=${gusturi_OFFC}${gusturi_OFFA}`);return j.status===1?[gusturi_prod(j.product,'world')]:[]}catch(e){if(e.message==='404')return[];throw e}}
 /* fără semnele și cuvintele de comandă ale sintaxei de căutare */
 const term=q.toLowerCase().replace(/[+\-&|!(){}\[\]^"~*?:\\\/]/g,' ').trim();
 return term?gusturi_sal(term,cat,page):[]}
const gusturi_off=(id,n,cat)=>({id,n,ph:'Nume de produs sau cod de bare',load:({q,page})=>q?gusturi_offFind(q,cat,page):gusturi_sal('',cat,page)});

/* ---------- Open Brewery DB ---------- */
const gusturi_OB='https://api.openbrewerydb.org/v1/breweries';
const gusturi_obName=c=>c==='England'?'Anglia':c==='Scotland'?'Scoția':gusturi_OBCC[c]?cName(gusturi_OBCC[c]):c;
function gusturi_brew(b,from){if(/^(closed|planning)$/.test(b.brewery_type))return null;
 const has=b.latitude!=null&&b.longitude!=null,site=hub_url(String(b.website_url||'').replace(/^http:/,'https:'));
 return{t:b.name,s:gusturi_join([from&&has?kmText(km([from.la,from.lo],[+b.latitude,+b.longitude])):'',b.city,b.state_province,gusturi_obName(b.country)]),
  d:gusturi_join([gusturi_OBT[b.brewery_type]||b.brewery_type,gusturi_join([b.address_1,b.postal_code,b.city],', '),b.phone?'Telefon: '+b.phone:''],'\n'),ic:'🍺',la:has?b.latitude:null,lo:has?b.longitude:null,
  href:site||(has?`https://www.openstreetmap.org/?mlat=${+b.latitude}&mlon=${+b.longitude}#map=17/${+b.latitude}/${+b.longitude}`:''),hrefText:site?'🌐 Site-ul berăriei':'🗺 OpenStreetMap',lic:'Open Brewery DB (MIT)'}}
const gusturi_ADULT='Informații documentare. Alcoolul este interzis minorilor.';
async function gusturi_ob(path,page,from){const l=await hub_json(`${gusturi_OB}${path}${path.indexOf('?')<0?'?':'&'}per_page=${gusturi_N}&page=${page+1}`);
 return{items:l.map(b=>gusturi_brew(b,from)),more:l.length===gusturi_N,note:gusturi_ADULT}}
async function gusturi_breweries(){const m=await hub_json(gusturi_OB+'/meta');
 const top=Object.entries(m.by_country).sort((a,b)=>b[1]-a[1]).slice(0,12);
 return[{id:'loc',n:'📍 Lângă locul ales',load:async({page})=>{const p=placeNow();if(!p)return{items:[],note:'Alege întâi un loc.'};const at={la:+p.la,lo:+p.lo};
    const r=await gusturi_ob(`?by_dist=${at.la.toFixed(2)},${at.lo.toFixed(2)}`,page,at);r.note=`Cele mai apropiate de ${p.n||'locul ales'} (poziția, rotunjită la circa 1 km, a fost trimisă la Open Brewery DB). `+r.note;return r}},
  {id:'cauta',n:'🔎 Caută',ph:'Oraș sau nume de berărie',load:async({q,page})=>q?gusturi_ob('/search?query='+encodeURIComponent(q),page):{items:(await hub_json(gusturi_OB+'/random?size=12')).map(b=>gusturi_brew(b)),note:'Câteva berării la întâmplare; scrie un oraș sau un nume. '+gusturi_ADULT}},
  ...top.map(([c,n])=>({id:c.replace(/\W/g,''),n:gusturi_obName(c)+' ('+n+')',ph:'Oraș (ex.: Berlin)',load:({q,page})=>gusturi_ob(`?by_country=${encodeURIComponent(c)}${q?'&by_city='+encodeURIComponent(q):''}&sort=name:asc`,page)}))]}

/* ---------- piețe din OpenStreetMap ---------- */
async function gusturi_osm(at,radius,filter,page,label,note){const l=await osmNear(at.la,at.lo,radius,[filter]);
 return{note,more:l.length>(page+1)*gusturi_N,items:l.slice(page*gusturi_N,(page+1)*gusturi_N).map(x=>{const g=x.t,site=hub_url(g.website||g['contact:website']),adr=gusturi_join([g['addr:street'],g['addr:housenumber']],' ');
  return{t:g.name||label,s:gusturi_join([kmText(x.km),adr,g['addr:city']]),d:gusturi_join([g.opening_hours?'Program (OpenStreetMap): '+g.opening_hours:'',g.description],'\n'),ic:'🧺',la:x.la,lo:x.lo,
   href:site||`https://www.openstreetmap.org/?mlat=${x.la}&mlon=${x.lo}#map=18/${x.la}/${x.lo}`,hrefText:site?'🌐 Site':'🗺 OpenStreetMap',lic:'© contributorii OpenStreetMap (ODbL)',actions:[['🧭 Traseu',gusturi_open(dirURL(at,x))]]}})}}
const gusturi_near=(id,n,radius,filter,label)=>({id,n,load:async({page})=>{const p=placeNow();if(!p)return{items:[],note:'Alege întâi un loc.'};
 return gusturi_osm({la:+p.la,lo:+p.lo},radius,filter,page,label,`Lângă ${p.n||'locul ales'}, pe o rază de ${radius/1000} km (poziția, rotunjită la circa 100 m, a fost trimisă la serverul Overpass).`)}});

/* ---------- rețete libere (Wikibooks) ---------- */
function gusturi_recipes(id,n,host,cat){let all;
 return{id,n,ph:'Caută în titluri',load:async({q,page})=>{
  /* numai pagini de conținut (nu pagini de utilizator, discuții sau șabloane) */
  if(!all){const j=await gusturi_json(`https://${host}/w/api.php?action=query&format=json&formatversion=2&origin=*&list=categorymembers&cmtitle=${encodeURIComponent(cat)}&cmlimit=500&cmtype=page`);all=j.query.categorymembers.filter(x=>!x.ns||x.ns>99&&!(x.ns%2)).map(x=>x.title)}
  const l=q?all.filter(t=>norm(t).indexOf(norm(q))>=0):all;
  return{more:l.length>(page+1)*gusturi_N,items:l.slice(page*gusturi_N,(page+1)*gusturi_N).map(title=>({t:title.replace(/^(Cookbook|Carte de bucate):/,''),s:host==='ro.wikibooks.org'?'Rețetă în română':'Rețetă în engleză',ic:'📜',lic:'Wikibooks · CC BY-SA 4.0',
   href:`https://${host}/wiki/${encodeURIComponent(title.replace(/ /g,'_'))}`,hrefText:'🌐 Pagina Wikibooks',actions:[['📖 Citește aici',e=>gusturi_read(e,host,title)]]}))}}}}

/* ---------- rubrica ---------- */
function mod_gusturi(){start();
 const RO='?i wdt:P495 wd:Q218.',isa=c=>gusturi_cls([c]),noim={noimg:true,byName:true};
 const cls=(k,extra,o)=>gusturi_CLS[k].map(([id,n,...c])=>gusturi_sub(id,n,gusturi_cls(c)+(extra&&extra[id]||''),o));
 const dish=isa('Q746549'),cheese=isa('Q10943');
 const markets=(id,n,extra,o)=>gusturi_sub(id,n,gusturi_MARKET+extra,Object.assign({geo:true,cp:'P17',ic:'🧺'},o));
 const cont=[['eu','🌍 Europa','wd:Q46'],['as','🌏 Asia','wd:Q48'],['af','🌍 Africa','wd:Q15'],['na','🌎 America de Nord','wd:Q49'],['sa','🌎 America de Sud','wd:Q18'],['oc','🌏 Oceania','wd:Q55643 wd:Q538 wd:Q3960']];
 const cfg={key:'ubq_gusturi',layer:()=>xL,intro:'Bucate, produse, băuturi, piețe și rețete din toată lumea, din date deschise. Informațiile despre alcool sunt documentare.',
  cats:[
   {id:'lume',ic:'🍲',n:'Bucate din lume',subs:[gusturi_sub('top','⭐ Cele mai cunoscute',dish,{}),...cont.map(([id,n,k])=>gusturi_sub(id,n,gusturi_cont(k)+' '+dish,{orig:'?c1'})),gusturi_loc(dish,{}),
     gusturi_sub('unesco','🏛 Patrimoniu UNESCO',`VALUES ?i{${gusturi_UNESCO.split(' ').map(x=>'wd:'+x).join(' ')}}`,{noimg:true,cp:'P17',ic:'🏛',note:'Din lista UNESCO a patrimoniului cultural imaterial.'})]},
   {id:'ro',ic:'🥘',n:'România',subs:[{id:'gi',n:'🏅 Produse IGP / DOP',ph:'Nume de produs',load:gusturi_gi},
     gusturi_sub('bucate','🍲 Bucate românești',`{${RO}} UNION {?i wdt:P2012 wd:Q265309} ${gusturi_cls(['Q746549','Q2095'])} MINUS{${isa('Q40050')}}`,{byName:true,note:'Din bucătăria românească (unele au și origine în altă parte).'}),
     gusturi_sub('branzeturi','🧀 Brânzeturi',RO+' '+cheese,noim),
     gusturi_sub('dulciuri','🍰 Dulciuri',RO+' '+gusturi_cls(['Q182940','Q13276','Q477248','Q5159627']),noim),
     gusturi_sub('bauturi','🥤 Băuturi',`${RO} ${isa('Q40050')} MINUS{?i wdt:P31/wdt:P279* wd:Q15075508}`,{noimg:true,byName:true,ic:'🥤',note:gusturi_ADULT}),
     markets('piete','🧺 Hale și piețe','?i wdt:P17 wd:Q218.',noim)]},
   {id:'tipuri',ic:'🥗',n:'Feluri de mâncare',subs:cls('tipuri')},
   {id:'paine',ic:'🥖',n:'Pâine și patiserie',subs:cls('paine')},
   {id:'branza',ic:'🧀',n:'Brânzeturi',subs:[gusturi_sub('top','⭐ Cele mai cunoscute',cheese,{ic:'🧀'}),...'FR IT CH ES GR GB NL'.split(' ').map(c=>gusturi_sub(c,cName(c),gusturi_from(c)+' '+cheese,{ic:'🧀',byName:true})),gusturi_loc(cheese,{ic:'🧀'})]},
   {id:'desert',ic:'🍰',n:'Deserturi',subs:cls('desert')},
   {id:'bauturi',ic:'☕',n:'Băuturi',subs:[...cls('bauturi',{racoritoare:` MINUS{${isa('Q185217')}}`},{ic:'🥤'}),gusturi_sub('alcool','🍷 Alcoolice (informativ)',isa('Q154')+' MINUS{?i wdt:P31/wdt:P279* wd:Q15075508}',{ic:'🍷',note:gusturi_ADULT})]},
   {id:'magazin',ic:'🛒',n:'Produse din magazine',subs:[gusturi_off('nume','🔎 Caută un produs',''),gusturi_off('ciocolata','🍫 Ciocolată','chocolates'),gusturi_off('iaurt','🥛 Iaurt','yogurts'),gusturi_off('branzeturi','🧀 Brânzeturi','cheeses'),
     gusturi_off('biscuiti','🍪 Biscuiți','biscuits'),gusturi_off('cereale','🥣 Cereale','breakfast-cereals'),gusturi_off('sucuri','🍊 Sucuri','fruit-juices'),gusturi_off('paine','🥖 Pâine','breads'),
     {id:'tara',n:'🌍 Altă țară',ph:'Țara (ex.: Italia)',load:async({q,page})=>{const cc=q?gusturi_cc(q):gusturi_here();if(!cc)return{items:[],note:'Scrie numele unei țări.'};
       const r=await gusturi_sal('','',page,cc);r.note='Produse populare: '+cName(cc)+(q?'.':' (țara locului ales).');return r}}]},
   {id:'bere',ic:'🍺',n:'Berării',subs:gusturi_breweries},
   {id:'piete',ic:'🧺',n:'Piețe de alimente',subs:[gusturi_near('loc','📍 Lângă locul ales',15000,'["amenity"="marketplace"]','Piață'),gusturi_near('ferme','🚜 Magazine de la fermă',30000,'["shop"="farm"]','Magazin de la fermă'),
     ...gusturi_CITIES.map(([id,n,la,lo])=>({id,n,load:({page})=>gusturi_osm({la,lo},8000,'["amenity"="marketplace"]',page,'Piață',`Piețe din ${n}, din OpenStreetMap.`)})),
     markets('lume','⭐ Piețe celebre',''),markets('eu','🌍 Europa','?i wdt:P17/wdt:P30 wd:Q46.'),markets('as','🌏 Asia','?i wdt:P17/wdt:P30 wd:Q48.'),markets('am','🌎 Americi','VALUES ?k{wd:Q49 wd:Q18} ?i wdt:P17/wdt:P30 ?k.'),markets('af','🌍 Africa','?i wdt:P17/wdt:P30 wd:Q15.')]},
   {id:'retete',ic:'📜',n:'Rețete libere',subs:[gusturi_recipes('ro','🇷🇴 În română','ro.wikibooks.org','Categorie:Rețete'),gusturi_recipes('roen','Românești (engleză)','en.wikibooks.org','Category:Romanian recipes'),
     ...gusturi_RETETE.map(([id,n,c])=>gusturi_recipes(id,n,'en.wikibooks.org','Category:'+c+' recipes'))]}],
  foot:[['Wikidata (CC0)','https://www.wikidata.org/'],['Wikimedia Commons','https://commons.wikimedia.org/'],['eAmbrosia (CC BY 4.0)','https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/'],['Open Food Facts (ODbL)','https://world.openfoodfacts.org/terms-of-use'],
   ['Open Brewery DB (MIT)','https://www.openbrewerydb.org/'],['OpenStreetMap (ODbL)','https://www.openstreetmap.org/copyright'],['Wikibooks (CC BY-SA)','https://ro.wikibooks.org/'],['Wikipedia (CC BY-SA)','https://ro.wikipedia.org/']].map(([t,u])=>hub_link(t,u,''))};
 panel('🍲 Gusturile lumii',hub(cfg))}
