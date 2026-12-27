/* 🆘 SOS: poziția ta, țara, numerele de urgență, coordonatele de trimis, spitalul și poliția cele mai apropiate.
   Numerele din sos_N au fost verificate în decembrie 2026 în sursa indicată la fiecare țară; pentru alte țări
   se cere Wikidata și sunt marcate „de verificat”. 112 și tabelul local merg fără rețea. */
const sos_KIND={g:'urgențe',gm:'de pe mobil',gl:'de pe fix',p:'poliție',a:'ambulanță',f:'pompieri',af:'ambulanță și pompieri',pa:'poliție și ambulanță',am:'ambulanță (de pe mobil)',j:'jandarmerie / garda națională',m:'salvare montană'};
/* cod ISO: ['fel:număr[/număr] …', sursă, notă]; „~x” = pagina „Getting help” a țării x din sfaturile de călătorie GOV.UK */
const sos_N={
 ...Object.fromEntries('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE AX GP MQ GF RE YT MF'.split(' ').map(c=>[c,['g:112','https://europa.eu/youreurope/citizens/travel/security-and-emergencies/emergency/index_en.htm','Numărul unic european; în unele țări există și numere naționale.']])),
 IS:['g:112','https://www.112.is/en/calling-112'],
 NO:['p:112 a:113 f:110','~norway','Atenție: aici 112 este poliția; ambulanța este 113, pompierii 110.'],
 LI:['g:112 p:117 f:118 a:144','https://www.landespolizei.li/en/addresses/rescue-and-aid-organizations'],
 CH:['g:112 p:117 f:118 a:144','https://www.ch.ch/en/safety-and-justice/emergencies-and-danger/'],
 GB:['g:999/112','https://www.gov.uk/guidance/get-urgent-help-and-report-a-crime-homes-for-ukraine'],
 US:['g:911','https://www.911.gov/calling-911/'],
 CA:['g:911','~canada','În unele zone (de ex. Nunavut) nu există 911, ci numere locale.'],
 AU:['g:000 gm:112','https://www.infrastructure.gov.au/media-communications/phone/triple-zero/using-other-emergency-numbers'],
 NZ:['g:111','https://www.police.govt.nz/call-111'],
 JP:['p:110 af:119','https://www.japan.travel/en/plan/hotline/'],
 KR:['p:112 af:119','https://www.korea.net/NewsFocus/Society/view?articleId=171422'],
 MD:['g:112','https://evo.gov.md/acasa/numere-de-urgenta'],
 MK:['p:192 a:194 f:193','https://travel.gc.ca/destinations/north-macedonia'],
 ZA:['p:10111 af:10177 gm:112','https://www.tourism.gov.za/Pages/Safety--Travel-Tips-Info.aspx'],
 AL:['p:112 a:127 f:128','~albania'],
 AD:['p:110 a:116 f:118 m:112','~andorra'],
 AE:['p:999 a:998 f:997','~united-arab-emirates'],
 AM:['g:911','~armenia'],
 AR:['p:911/101 a:107 f:100','~argentina'],
 AZ:['p:102 a:103 f:101','~azerbaijan'],
 BA:['p:122 a:124 f:123','~bosnia-and-herzegovina'],
 BR:['p:190/911 a:192 f:193','~brazil'],
 BY:['p:102 a:103 f:101','~belarus'],
 CL:['p:133 a:131 f:132','~chile'],
 CN:['p:110 a:120 f:119','~china'],
 CO:['p:123 a:123 f:119','~colombia'],
 CR:['g:911','~costa-rica'],
 CU:['p:106 a:104 f:105','~cuba'],
 DO:['g:911','~dominican-republic','911 nu are acoperire completă în afara orașului Santo Domingo.'],
 EC:['g:911','~ecuador'],
 EG:['p:122 a:123 f:180','~egypt'],
 GE:['g:112','~georgia'],
 HK:['g:999','~hong-kong'],
 ID:['p:110 a:118 f:112','~indonesia'],
 IL:['p:100 a:101 f:102','~israel'],
 IN:['g:112','~india'],
 JO:['g:911','~jordan'],
 KE:['g:999','~kenya'],
 KH:['p:117 a:119 f:118','~cambodia'],
 KZ:['g:112 p:102 a:103 f:101','~kazakhstan'],
 LB:['p:112 a:140 f:175','~lebanon'],
 MA:['p:190 af:150 j:177','~morocco'],
 MC:['gm:112 gl:18','~monaco'],
 ME:['g:112','~montenegro'],
 MU:['p:999/112 a:999/114 f:999/115','~mauritius'],
 MV:['p:119 a:102 f:118','~maldives'],
 MX:['g:911','~mexico'],
 MY:['pa:999 f:994 am:112','~malaysia'],
 NP:['p:100 a:102 f:101','~nepal'],
 PA:['g:911 p:104 a:103 f:103','~panama'],
 PE:['p:105 a:106 f:116','~peru'],
 PH:['g:911','~philippines'],
 PS:['p:100 a:101 f:102','~israel'],
 QA:['g:999','~qatar'],
 RS:['g:112 p:192 a:194 f:193','~serbia'],
 RU:['g:112','~russia'],
 SA:['g:911','~saudi-arabia','Fără cartelă SIM saudită, sună 112.'],
 SG:['p:999 af:995','~singapore'],
 SM:['p:112/113 a:118 f:115','~san-marino'],
 TH:['p:191 a:1669 f:199','~thailand'],
 TN:['p:197 a:190 f:198 j:193','~tunisia','197 este pentru orașe; în zonele rurale, Garda Națională: 193.'],
 TR:['g:112','~turkey'],
 TW:['p:110 af:119','~taiwan'],
 TZ:['g:112','~tanzania'],
 UA:['p:102 a:103 f:101','~ukraine'],
 UY:['g:911','~uruguay'],
 UZ:['g:112 p:102 a:103 f:101','~uzbekistan'],
 VN:['p:113 a:115 f:114','~vietnam'],
 XK:['g:112 p:192 a:194 f:193','~kosovo','192, 193, 194 sunt de pe mobil; de pe fix: 92, 93, 94.']
};
/* coduri rezervate care pot apărea în OpenStreetMap sau în catalog */
const sos_ALIAS={UK:'GB',XI:'GB',FX:'FR',IC:'ES',EA:'ES'};
const sos_code=c=>{const x=String(c||'').trim().toUpperCase();return/^[A-Z]{2}$/.test(x)&&x!=='EU'?sos_ALIAS[x]||x:''};
const sos_WD=new Map();

/* țara (sau teritoriul) care conține punctul, din zonele OpenStreetMap; spre server pleacă poziția rotunjită la circa 100 m */
async function sos_country(la,lo){
 const q=`[out:json][timeout:15];is_in(${(+la).toFixed(3)},${(+lo).toFixed(3)})->.a;(area.a["ISO3166-1"];area.a["ISO3166-1:alpha2"];);out tags;`;
 let err,none=false;
 for(const u of OSM_URLS)try{const r=await fetch(u,{method:'POST',body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(10000)});
   if(!r.ok)throw Error(r.status);const j=await r.json();if(!Array.isArray(j.elements))throw Error('format');
   const all=j.elements.map(e=>{const t=e.tags||{};return{c:sos_code(t['ISO3166-1:alpha2']||t['ISO3166-1']),l:+t.admin_level||0}}).filter(x=>x.c);
   /* teritoriul cel mai specific (de ex. Hong Kong în China); mai multe coduri pe același nivel = zonă disputată */
   if(all.length){const top=Math.max(...all.map(x=>x.l));return[...new Set(all.filter(x=>x.l===top).map(x=>x.c))]}
   if(j.remark)throw Error('remark');none=true}
  catch(e){err=e}
 if(none)return[];throw err}

/* estimare fără rețea: cel mai apropiat loc din catalog care are cod de țară (cel mult 150 km) */
function sos_guess(la,lo){let best=null;
 const add=(cc,n,a,o)=>{const c=sos_code(cc);if(!c||!Number.isFinite(+a)||!Number.isFinite(+o)||(!+a&&!+o))return;const d=km([la,lo],[+a,+o]);if(d<=150&&(!best||d<best.d))best={c,n,d}};
 if(typeof items!=='undefined')for(const i of items)add(i.cc??(typeof iso==='function'?iso(i):''),i.n,i.la,i.lo);
 if(typeof CITIES!=='undefined')for(const c of CITIES)add(c[0],c[1],c[2],c[3]);
 return best}

async function sos_wikidata(cc){
 const q=`SELECT ?eLabel ?uLabel WHERE{?c wdt:P297 "${cc}";p:P2852 ?s.?s ps:P2852 ?e;wikibase:rank ?r.FILTER(?r!=wikibase:DeprecatedRank)FILTER NOT EXISTS{?s pq:P582 ?end}OPTIONAL{?s pq:P366|pq:P518 ?u}SERVICE wikibase:label{bd:serviceParam wikibase:language "ro,mul,en".}}`;
 const j=await getJSON('https://query.wikidata.org/sparql?format=json&query='+encodeURIComponent(q));
 if(!Array.isArray(j?.results?.bindings))throw Error('format');
 const m=new Map();for(const b of j.results.bindings){const n=String(b.eLabel?.value||'').trim();if(!n)continue;if(!m.has(n))m.set(n,new Set());if(b.uLabel?.value)m.get(n).add(b.uLabel.value)}
 return m}

const sos_ext=(t,u)=>el('a',{className:'btnlink',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
function sos_call(num,label){const a=el('a',{className:'btnlink',href:'tel:'+num,textContent:`📞 ${num}${label?' · '+label:''}`});a.style.cssText='flex:1 1 44%;text-align:center;font-size:1.2rem;font-weight:600;padding:14px 10px';return a}

/* numerele unei țări: tabelul local verificat sau, dacă lipsește, Wikidata marcat „de verificat” */
function sos_numbers(cc){
 const box=el('div',{},el('h4',{textContent:'🚨 Numere de urgență · '+land(cc)})),e=sos_N[cc];
 if(e){const[nums,src,note]=e,url=src[0]==='~'?`https://www.gov.uk/foreign-travel-advice/${src.slice(1)}/getting-help`:src;
  box.append(el('div',{className:'bar'},...nums.split(' ').flatMap(x=>{const[k,v]=x.split(':');return v.split('/').map(n=>sos_call(n,sos_KIND[k]))})),
   ...(note?[P(note)]:[]),el('small',{},'✔ Verificat în decembrie 2026: ',sos_ext('sursa',url)));
  return box}
 const list=el('div',{className:'bar'}),st=P('Caut în Wikidata…');
 box.append(P('⚠ Pentru această țară nu am numere verificate în sursă oficială. Încearcă 112 de pe mobil.'),list,st);
 if(!sos_WD.has(cc))sos_WD.set(cc,sos_wikidata(cc));
 sos_WD.get(cc).then(m=>{
   list.replaceChildren(...[...m].map(([n,u])=>{const what=[...u].join(', ');return/^\d{2,6}$/.test(n)?sos_call(n,(what?what+' · ':'')+'de verificat'):P(`${n}${what?' · '+what:''} · de verificat`)}));
   st.textContent=m.size?'⚠ De verificat: numerele de mai sus vin din Wikidata (CC0), editabilă de oricine, și nu au fost confirmate oficial.':'Wikidata nu are numere pentru această țară.'})
  .catch(()=>{sos_WD.delete(cc);st.textContent='Nu am putut consulta Wikidata (rețea sau sursă indisponibilă). Încearcă 112.'});
 return box}

function mod_sos(){start();
 let seq=0;
 const posBox=el('div',{role:'status'}),ccBox=el('div',{'aria-live':'polite'}),poiBox=el('div',{'aria-live':'polite'}),manBox=el('div',{'aria-live':'polite'});
 const toMap=(la,lo,z)=>B('🗺 Pe hartă',()=>{reveal($('map'));map.invalidateSize();map.setView([la,lo],z);$('map').scrollIntoView({block:'center'})});
 const dot=(x,color,text)=>{if(map&&xL)L.circleMarker([x.la,x.lo],{radius:8,color,weight:3}).bindTooltip(el('span',{textContent:text})).addTo(xL)};

 /* spitale și secții de poliție: 10 km, apoi 50 și 200 km pentru ce lipsește */
 const places=async(p,live)=>{
  if(navigator.onLine===false){poiBox.replaceChildren(P('Fără rețea: nu pot căuta spitale și secții de poliție. Sună 112.'),B('🔄 Caută din nou',()=>places(p,live)));return}
  poiBox.replaceChildren(P('Caut spitale și secții de poliție în OpenStreetMap…'));
  const found={hospital:[],police:[]};let failed=false,radius=0;
  for(const r of[1e4,5e4,2e5]){const miss=Object.keys(found).filter(k=>!found[k].length);if(!miss.length)break;
   try{const l=await osmNear(p.la,p.lo,r,miss.map(k=>`["amenity"="${k}"]`));if(!live())return;radius=r;
    for(const k of miss)found[k]=l.filter(x=>x.t.amenity===k).filter((x,n,a)=>!a.slice(0,n).some(y=>(y.t.name||'')===(x.t.name||'')&&km([x.la,x.lo],[y.la,y.lo])<.2))}
   catch{if(!live())return;failed=true;break}}
  const item=(x,kind)=>{const t=x.t,name=t['name:ro']||t.name||(kind==='hospital'?'Spital (fără nume în OpenStreetMap)':'Poliție (fără nume în OpenStreetMap)'),
    phone=String(t.phone||t['contact:phone']||'').split(';')[0].trim(),tel=phone.replace(/[^+\d]/g,''),
    er=kind==='hospital'&&(t.emergency==='yes'?'are primiri urgențe (după OpenStreetMap)':t.emergency==='no'?'fără primiri urgențe (după OpenStreetMap)':''),
    bar=el('div',{className:'bar'},sos_ext('🧭 Traseu',dirURL(p,x)));
   if(tel.length>2)bar.append(el('a',{className:'btnlink',href:'tel:'+tel,textContent:'📞 '+phone}));
   if(map)bar.append(toMap(x.la,x.lo,15));
   dot(x,kind==='hospital'?'#dc2626':'#1d4ed8',name);
   return el('article',{},el('b',{textContent:name}),el('div',{textContent:[kmText(x.km)+' în linie dreaptă',[t['addr:street'],t['addr:housenumber'],t['addr:city']].filter(Boolean).join(' '),er].filter(Boolean).join(' · ')}),bar)};
  const group=(kind,title,none)=>{const all=found[kind],top=all.slice(0,3),er=kind==='hospital'&&all.find(x=>x.t.emergency==='yes');
   if(er&&!top.includes(er))top.push(er);
   return[el('h4',{textContent:title}),...(top.length?top.map(x=>item(x,kind)):[P(failed?'Căutarea nu a reușit.':`${none} în raza de ${radius/1000} km în OpenStreetMap.`)])]};
  poiBox.replaceChildren(...group('hospital','🏥 Cele mai apropiate spitale','Niciun spital'),...group('police','👮 Cele mai apropiate secții de poliție','Nicio secție de poliție'),
   ...(failed?[P('OpenStreetMap (Overpass) nu a răspuns complet (rețea sau server ocupat). Sună 112.'),B('🔄 Caută din nou',()=>places(p,live))]:[]),
   el('small',{textContent:'Datele OpenStreetMap pot fi incomplete sau depășite. „Traseu” trimite poziția ta către openstreetmap.org.'}))};

 const country=async(p,mine,live)=>{
  ccBox.replaceChildren(P('Aflu țara…'));
  let codes=null;
  if(navigator.onLine!==false)try{codes=await sos_country(p.la,p.lo)}catch{}
  if(!live())return;
  if(codes&&codes.length){ccBox.replaceChildren(el('h3',{textContent:`🌍 ${mine?'Ești în':'Locul ales este în'}: ${codes.map(c=>land(c)).join(' / ')}`}),
    el('small',{textContent:'Țara stabilită din zonele OpenStreetMap.'+(codes.length>1?' Zona apare în mai multe țări: vezi numerele fiecăreia.':'')}),...codes.map(sos_numbers));return}
  const why=codes?'OpenStreetMap nu arată nicio țară în acest punct (de ex. în larg).':'Nu am putut afla țara din OpenStreetMap (fără rețea sau server indisponibil).';
  const g=sos_guess(p.la,p.lo),retry=B('🔄 Încearcă din nou',()=>country(p,mine,live));
  if(!g){ccBox.replaceChildren(P(why+' Sună 112 sau alege țara din lista de mai jos.'),retry);return}
  ccBox.replaceChildren(el('h3',{textContent:'🌍 Probabil: '+land(g.c)+' (estimare)'}),
   P(`⚠ ${why} Estimare după cel mai apropiat loc din catalog (${g.n}, la ${kmText(g.d)}); lângă graniță poate fi greșită.`),retry,sos_numbers(g.c))};

 /* p = poziția; mine = este chiar poziția dispozitivului (GPS) */
 const show=(p,mine)=>{const my=++seq,live=()=>my===seq&&posBox.isConnected;
  const la=p.la.toFixed(5),lo=p.lo.toFixed(5),co=`${la}, ${lo}`,time=new Date().toLocaleTimeString('ro',{hour:'2-digit',minute:'2-digit'});
  const msg=`Am nevoie de ajutor. Poziția mea: ${co}${p.acc?` (precizie ±${Math.round(p.acc)} m)`:''}, ora ${time}. https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=17/${la}/${lo}`;
  const big=el('p',{textContent:co});big.style.cssText='font-size:1.8rem;font-weight:700;margin:6px 0;user-select:all';
  const note=P(''),spare=el('textarea',{rows:3,readOnly:true,hidden:true,'aria-label':'Text de copiat'});
  const copyIt=async t=>{try{await navigator.clipboard.writeText(t);note.textContent='Copiat.'}catch{spare.hidden=false;spare.value=t;spare.focus();spare.select();note.textContent='Copiază textul selectat mai jos.'}};
  const bar=el('div',{className:'bar'},B('📋 Copiază coordonatele',()=>copyIt(co)));
  if(mine){const apple=/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent);
   bar.append(B('📤 Trimite',async()=>{if(navigator.share)try{await navigator.share({title:'SOS',text:msg});return}catch(e){if(e.name==='AbortError')return}copyIt(msg)}),
    el('a',{className:'btnlink',textContent:'✉️ SMS cu poziția',href:(apple?'sms:&body=':'sms:?body=')+encodeURIComponent(msg)}))}
  if(map){bar.append(toMap(p.la,p.lo,16));xL?.clearLayers();dot(p,'#16a34a',mine?'Poziția ta':p.n)}
  posBox.replaceChildren(el('h3',{textContent:mine?'📍 Poziția ta':'📌 Locul ales: '+p.n+' (NU este poziția ta)'}),big,
   ...(mine&&p.acc?[P(`Precizie: ±${Math.round(p.acc)} m, citită la ${time}.`+(p.acc>200?' Precizie slabă: descrie și reperele din jur.':''))]:[]),
   bar,note,spare,...(mine?[el('small',{textContent:'La SMS alegi tu destinatarul. Nu te baza pe SMS către numerele de urgență: sună.'})]:[]));
  country(p,mine,live).then(()=>{if(live())return places(p,live)})};

 const go=B('📍 Unde sunt?',async()=>{const my=++seq;go.disabled=true;go.textContent='Citesc poziția…';
  posBox.replaceChildren(P('Citesc poziția de la dispozitiv…'));ccBox.replaceChildren();poiBox.replaceChildren();xL?.clearLayers();
  /* cât timp browserul așteaptă permisiunea, API-ul de localizare poate să nu răspundă deloc */
  const slow=setTimeout(()=>{if(my!==seq||!posBox.isConnected)return;go.disabled=false;go.textContent='📍 Încearcă din nou';posBox.replaceChildren(P('Poziția întârzie. Permite localizarea dacă browserul întreabă. Sună 112 și spune unde ești, fără să mai aștepți.'))},12000);
  let p=null;try{p=await whereAmI()}catch{}
  clearTimeout(slow);if(my!==seq||!posBox.isConnected)return;
  go.disabled=false;go.textContent='📍 Actualizează poziția';
  if(p&&p.gps){show(p,true);return}
  /* fără hartă și fără cameră deschisă, hereCam() alege la întâmplare: atunci nu oferim „locul ales” */
  const chosen=p&&(map||(typeof camAt==='function'&&camAt(cur1())));
  posBox.replaceChildren(P('⚠ Nu am poziția ta: localizarea a fost refuzată, nu este disponibilă sau a durat prea mult. Sună 112 și spune unde ești. Pentru GPS, permite localizarea și apasă din nou (afară sau lângă o fereastră).'),
   ...(chosen?[B(`Caută pentru locul ales în aplicație: ${p.n} (nu este poziția ta)`,()=>show(p,false))]:[]))});
 go.style.cssText='width:100%;font-size:1.5rem;font-weight:700;min-height:72px;padding:18px';

 const sos=el('a',{className:'btnlink',href:'tel:112',textContent:'📞 Sună 112'});
 sos.style.cssText='display:block;text-align:center;font-size:1.8rem;font-weight:700;padding:18px;margin:8px 0;background:#b91c1c;border-color:#b91c1c;color:#fff;border-radius:14px';

 const codes=new Set(Object.keys(sos_N));if(typeof items!=='undefined')for(const i of items){const c=sos_code(i.cc);if(c)codes.add(c)}
 const sel=el('select',{'aria-label':'Numerele de urgență ale altei țări'},el('option',{value:'',textContent:'— alege țara —'}),
  ...[...codes].map(c=>[c,String(land(c)||c)]).sort((a,b)=>a[1].localeCompare(b[1],'ro')).map(([c,n])=>el('option',{value:c,textContent:n})));
 sel.onchange=()=>{manBox.replaceChildren(...(sel.value?[sos_numbers(sel.value)]:[]))};

 panel('🆘 SOS',
  sos,
  el('small',{textContent:'112 este gratuit în toată UE și, potrivit Comisiei Europene, disponibil pe rețelele mobile GSM din lume. În alte țări, folosește și numărul local de mai jos.'}),
  el('p',{},go),
  el('small',{textContent:'Poziția se citește numai la apăsare. Apoi, rotunjită la circa 100 m, se trimite serverului public Overpass overpass.private.coffee pentru a afla țara, spitalele și poliția din apropiere.'}),
  posBox,ccBox,poiBox,
  el('h3',{textContent:'📖 Numere pe țări (tabelul merge și fără rețea)'}),el('div',{className:'bar'},sel),manBox,
  el('p',{},el('small',{textContent:'Informații orientative, care pot fi depășite; nu sunt sfaturi medicale și nu înlocuiesc serviciile de urgență.'})),
  el('div',{className:'bar'},sos_ext('112 în Europa (Comisia Europeană)','https://digital-strategy.ec.europa.eu/en/policies/112'),sos_ext('Sfaturi de călătorie GOV.UK (OGL)','https://www.gov.uk/foreign-travel-advice'),
   sos_ext('© contribuitorii OpenStreetMap (ODbL)','https://www.openstreetmap.org/copyright'),sos_ext('Wikidata (CC0)','https://www.wikidata.org/')));
 go.focus({preventScroll:true})}
