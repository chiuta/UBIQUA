/* ===== 🇷🇴 România deschisă: date deschise pe categorii și județe =====
   Wikidata (CC0), prin query-next.wikidata.org (QLever), rezervă query.wikidata.org; fotografii Wikimedia Commons numai cu
   licență liberă (autor și licență pe fișă); Wikipedia în română (CC BY-SA 4.0); OpenStreetMap (ODbL, Overpass); Eurostat și
   Banca Mondială (CC BY 4.0); curs BCE prin Frankfurter; sărbători legale prin Nager.Date.
   Interogările sunt SPARQL standard (merg pe ambele servere); „în apropiere” are câte o variantă pentru fiecare server. */
const romania_SPARQL=['https://query-next.wikidata.org/sparql','https://query.wikidata.org/sparql'];
const romania_PFX='PREFIX wd:<http://www.wikidata.org/entity/> PREFIX wdt:<http://www.wikidata.org/prop/direct/> PREFIX wikibase:<http://wikiba.se/ontology#> PREFIX rdfs:<http://www.w3.org/2000/01/rdf-schema#> PREFIX schema:<http://schema.org/> PREFIX p:<http://www.wikidata.org/prop/> PREFIX psn:<http://www.wikidata.org/prop/statement/value-normalized/> PREFIX geo:<http://www.opengis.net/ont/geosparql#> PREFIX geof:<http://www.opengis.net/def/function/geosparql/> PREFIX bd:<http://www.bigdata.com/rdf#> ';
const romania_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
/* Wikidata|județ|cod (LMI și ISO 3166-2)|NUTS 3 (Eurostat)|lat și lon ale reședinței */
const romania_JUD=`Q45868|Alba|AB|RO121|46.076|23.573
Q179559|Arad|AR|RO421|46.167|21.317
Q179567|Argeș|AG|RO311|44.867|24.883
Q179779|Bacău|BC|RO211|46.583|26.917
Q179588|Bihor|BH|RO111|47.072|21.921
Q181513|Bistrița-Năsăud|BN|RO112|47.133|24.483
Q178861|Botoșani|BT|RO212|47.749|26.669
Q182614|Brașov|BV|RO122|45.652|25.611
Q188503|Brăila|BR|RO221|45.269|27.957
Q19660|București|B|RO321|44.433|26.104
Q185309|Buzău|BZ|RO222|45.152|26.817
Q188948|Călărași|CL|RO312|44.2|27.333
Q187925|Caraș-Severin|CS|RO422|45.3|21.89
Q182624|Cluj|CJ|RO113|46.769|23.591
Q188505|Constanța|CT|RO223|44.177|28.651
Q188959|Covasna|CV|RO123|45.865|25.788
Q188797|Dâmbovița|DB|RO313|44.924|25.457
Q191065|Dolj|DJ|RO411|44.333|23.817
Q188796|Galați|GL|RO224|45.434|28.055
Q193055|Giurgiu|GR|RO314|43.9|25.967
Q190406|Gorj|GJ|RO412|45.034|23.275
Q190702|Harghita|HR|RO124|46.359|25.804
Q191071|Hunedoara|HD|RO423|45.872|22.912
Q193044|Ialomița|IL|RO315|44.564|27.366
Q182888|Iași|IS|RO213|47.162|27.589
Q191670|Ilfov|IF|RO322|44.566|25.949
Q188813|Maramureș|MM|RO114|47.657|23.572
Q191717|Mehedinți|MH|RO413|44.636|22.656
Q190711|Mureș|MS|RO125|46.55|24.56
Q188661|Neamț|NT|RO214|46.928|26.371
Q188945|Olt|OT|RO414|44.43|24.364
Q188665|Prahova|PH|RO316|44.941|26.023
Q165459|Satu Mare|SM|RO115|47.79|22.89
Q190690|Sălaj|SJ|RO116|47.191|23.057
Q184797|Sibiu|SB|RO126|45.8|24.15
Q181209|Suceava|SV|RO215|47.651|26.256
Q191653|Teleorman|TR|RO317|43.969|25.333
Q185586|Timiș|TM|RO424|45.76|21.23
Q191078|Tulcea|TL|RO225|45.178|28.804
Q167199|Vaslui|VS|RO216|46.638|27.729
Q182778|Vrancea|VN|RO226|45.7|27.18
Q186838|Vâlcea|VL|RO415|45.105|24.376`.split('\n').map(l=>{const a=l.split('|');a[4]=+a[4];a[5]=+a[5];return a});
let romania_sel=null,romania_gps=null,romania_rebuild=null,romania_choose=null;
const romania_jud=()=>romania_JUD.find(j=>j[0]===romania_sel.value)||null;
const romania_v=(b,k)=>b[k]?b[k].value:'';
const romania_cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):'';
const romania_id=u=>u.slice(u.lastIndexOf('/')+1);
const romania_num=(n,d)=>Number(n).toLocaleString('ro-RO',{maximumFractionDigits:d||0});
const romania_qs=o=>Object.keys(o).map(k=>k+'='+encodeURIComponent(o[k])).join('&');
const romania_open=u=>{if(hub_url(u))window.open(u,'_blank','noopener,noreferrer')};
const romania_nume=s=>s.replace(/^[Jj]udețul /,'');
function romania_pt(s){const m=/point\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)/i.exec(s||'');return m?[+m[2],+m[1]]:null}
function romania_file(u){const k=String(u||'').indexOf('Special:FilePath/');if(k<0)return'';try{return decodeURIComponent(u.slice(k+17)).replace(/_/g,' ')}catch(e){return''}}
function romania_lmi(c){const p=c.split('-'),w={m:'monument',s:'sit',a:'ansamblu'}[p[2]]||'obiectiv',k={I:' de arheologie',II:' de arhitectură',III:' de for public',IV:' memorial sau funerar'}[p[1]]||'',v={A:', de interes național (categoria A)',B:', de interes local (categoria B)'}[p[3]]||'';return `Cod LMI ${c}: ${w}${k}${v}.`}

/* ===== Wikidata ===== */
async function romania_sparql(q,alt){
 let err;
 for(let i=0;i<2;i++){
  try{const j=await hub_json(romania_SPARQL[i]+'?format=json&query='+encodeURIComponent(romania_PFX+(i&&alt||q)),{headers:Object.assign({Accept:'application/sparql-results+json'},romania_UA),signal:AbortSignal.timeout(i?45000:30000)});
   if(!Array.isArray(j.results.bindings))throw Error('răspuns');return j.results.bindings}
  catch(e){if(e.message==='429'||e.message==='403')throw e;err=e}}
 throw err}
/* căutare în numele românesc, fără diacritice */
const romania_fold=v=>['ăa','âa','îi','șs','şs','țt','ţt'].reduce((x,c)=>`REPLACE(${x},"${c[0]}","${c[1]}")`,`LCASE(${v})`);
const romania_like=q=>q?`?i rdfs:label ?sx . FILTER((LANG(?sx)="ro"||LANG(?sx)="mul") && CONTAINS(${romania_fold('?sx')},"${norm(q).replace(/["\\\n\r]/g,' ').trim()}")) `:'';
const romania_L=(v,s,l)=>`OPTIONAL{${s} rdfs:label ?${v} FILTER(LANG(?${v})="${l||'ro'}")} `;
/* detaliile pentru elementele alese de subinterogarea „inner” */
const romania_details=(inner,keys,order)=>`SELECT ?i ${keys} (SAMPLE(?a) AS ?l1) (SAMPLE(?b) AS ?l2) (SAMPLE(?c) AS ?l3) (SAMPLE(?e) AS ?dr) (SAMPLE(?m) AS ?lmi) (SAMPLE(?g) AS ?img) (SAMPLE(?k) AS ?pt) (SAMPLE(?l) AS ?loc) (SAMPLE(?u) AS ?jud) (SAMPLE(?y) AS ?type) (SAMPLE(?w) AS ?wp) WHERE {{${inner}} ${romania_L('a','?i')}${romania_L('b','?i','mul')}${romania_L('c','?i','en')}OPTIONAL{?i schema:description ?e FILTER(LANG(?e)="ro")} OPTIONAL{?i wdt:P1770 ?m} OPTIONAL{?i wdt:P18 ?g} OPTIONAL{?i wdt:P625 ?k} OPTIONAL{?i wdt:P131 ?x . ?x wdt:P17 wd:Q218 . ?x rdfs:label ?l FILTER(LANG(?l)="ro")} OPTIONAL{?i wdt:P131* ?z . ?z wdt:P31 wd:Q1776764 . ?z rdfs:label ?u FILTER(LANG(?u)="ro")} OPTIONAL{?i wdt:P31 ?t . ?t rdfs:label ?y FILTER(LANG(?y)="ro")} OPTIONAL{?w schema:about ?i ; schema:isPartOf <https://ro.wikipedia.org/>}} GROUP BY ?i ${keys} ORDER BY ${order}`;
function romania_place(b,o){
 const v=k=>romania_v(b,k),name=v('l1')||v('l2')||v('l3');if(!name)return null;
 const lmi=v('lmi'),jr=romania_JUD.find(j=>j[2]===lmi.split('-')[0]),jud=jr?jr[1]:romania_nume(v('jud')),loc=romania_nume(v('loc')),pt=romania_pt(v('pt'));
 const where=[loc===jud||loc==='România'?'':loc,jud?(jud==='București'?jud:'jud. '+jud):''].filter(Boolean).join(', ');
 const dr=v('dr'),wp=v('wp');
 return{t:name,s:[o.lead,o.kind||romania_cap(v('type')),where].filter(Boolean).join(' · '),d:[dr&&romania_cap(dr)+(/[.!?…]$/.test(dr)?'':'.'),lmi&&romania_lmi(lmi)].filter(Boolean).join('\n'),
  href:wp||'https://www.wikidata.org/wiki/'+romania_id(v('i')),hrefText:wp?'📖 Wikipedia':'🌐 Wikidata',la:pt&&pt[0],lo:pt&&pt[1],ic:o.ic,file:romania_file(v('img'))}}

/* ===== Fotografii Commons: numai cu licență liberă, cu autor și licență ===== */
const romania_PIC=new Map(),romania_FREE=/^(cc0|cc[ -]?by([ -]sa)?\b|public domain|pd\b|gfdl|fal\b|attribution|copyrighted free use|no restrictions)/i;
function romania_pic(ii){
 if(!ii)return null;const m=ii.extmetadata||{},x=k=>hub_text(m[k]&&m[k].value),lic=x('LicenseShortName'),src=ii.thumburl||ii.url;
 if(!romania_FREE.test(lic)||/\b(NC|ND)\b/.test(lic)||x('NonFree')==='true'||!hub_url(src)||!hub_url(ii.descriptionurl))return null;
 /* mărimi standard de miniatură (originalele sunt limitate de Wikimedia) */
 const big=ii.width>1280?1280:ii.width>960?960:0;
 const by=(x('Artist')||x('Credit')||'autor nespecificat').replace(/^No machine-readable author provided\.\s*(.+?) assumed[\s\S]*$/,'$1 (autor presupus)');
 return{src,big:big?src.replace(/\/\d+px-/,'/'+big+'px-'):src,page:ii.descriptionurl,by:by.slice(0,80),lic}}
const romania_credit=p=>'Foto: '+p.by+' · '+p.lic+' · Wikimedia Commons';
const romania_commons=params=>hub_json('https://commons.wikimedia.org/w/api.php?'+romania_qs(Object.assign({action:'query',format:'json',formatversion:'2',origin:'*',prop:'imageinfo',iiprop:'url|extmetadata|size',iiurlwidth:'500',iiextmetadatalanguage:'ro',iiextmetadatafilter:'Artist|Credit|LicenseShortName|NonFree|ImageDescription'},params)),{headers:romania_UA});
/* adaugă fotografiile (câmpul file) la fișe; false dacă nu s-au putut cere */
async function romania_photos(items){
 const need=[...new Set(items.map(x=>x.file).filter(f=>f&&!romania_PIC.has(f)))];let ok=true;
 try{for(let k=0;k<need.length;k+=40){const j=await romania_commons({titles:need.slice(k,k+40).map(f=>'File:'+f).join('|')}),q=j.query||{},back=new Map((q.normalized||[]).map(n=>[n.to,n.from]));
   for(const g of q.pages||[])romania_PIC.set((back.get(g.title)||g.title).replace(/^File:/,''),romania_pic(g.imageinfo&&g.imageinfo[0]))}}
 catch(e){ok=false}
 for(const x of items){const p=romania_PIC.get(x.file);if(!p)continue;x.img=p.src;x.big=p.big;x.lic=romania_credit(p);(x.actions||(x.actions=[])).push(['📷 Licența fotografiei',()=>romania_open(p.page)])}
 return ok}
const romania_picNote=()=>el('div',{},P('Fotografiile nu au putut fi încărcate acum (Wikimedia limitează uneori cererile).'),el('div',{className:'bar'},B('🔄 Reîncarcă',()=>romania_rebuild())));

/* ===== Liste din Wikidata ===== */
const romania_C=(cls,extra,direct)=>`VALUES ?cl {${cls.split(' ').map(x=>'wd:'+x).join(' ')}} ?i ${direct?'wdt:P31':'wdt:P31/wdt:P279*'} ?cl . ${extra||'?i wdt:P17 wd:Q218 . '}`;
async function romania_list(o,q,page){
 const j=o.all?null:romania_jud(),w=o.w+(j?`?i wdt:P131* wd:${j[0]} . `:''),n=24,lim=` LIMIT ${n} OFFSET ${page*n}`;
 const rows=await romania_sparql(o.val?romania_details(`SELECT ?i (MAX(?n) AS ?val) WHERE {${w}${o.val} ${romania_like(q)}} GROUP BY ?i ORDER BY DESC(?val) ?i${lim}`,'?val','DESC(?val) ?i')
  :romania_details(`SELECT DISTINCT ?i ?sl ?pic WHERE {${w}${romania_like(q)}?i wikibase:sitelinks ?sl . OPTIONAL{?i wdt:P18 ?ph} BIND(IF(BOUND(?ph),1,0) AS ?pic)} ORDER BY DESC(?pic) DESC(?sl) ?i${lim}`,'?sl ?pic','DESC(?pic) DESC(?sl) ?i'));
 const items=rows.map(b=>romania_place(b,{kind:o.kind,ic:o.ic,lead:o.fmt?o.fmt(+romania_v(b,'val')):''})).filter(Boolean);
 const ok=await romania_photos(items);
 return{items,more:rows.length===n,note:!ok?romania_picNote():o.all&&romania_sel.value?'Parcurile se întind adesea pe mai multe județe, așa că lista e pentru toată țara.':j&&!items.length&&!q&&!page?`În jud. ${j[1]} nu am găsit nimic la această rubrică; alege „Toată România”.`:''}}
const romania_sub=(id,ic,n,kind,w,extra)=>{const o=Object.assign({ic,kind,w},extra);return{id,ic,n,ph:'Caută după nume…',load:({q,page})=>romania_list(o,q,page)}};

/* ===== Oameni născuți în județ (descrierea trebuie să confirme ocupația) ===== */
function romania_people(id,ic,n,occ,re){
 return{id,ic,n,ph:'Caută după nume…',load:async({q,page})=>{
  const j=romania_jud(),N=36,where=j?`?pb wdt:P131* wd:${j[0]} . ?i wdt:P19 ?pb . `:'?i wdt:P19 ?pb . ?pb wdt:P17 wd:Q218 . ';
  const rows=await romania_sparql(`SELECT ?i ?sl (SAMPLE(?a) AS ?l1) (SAMPLE(?b) AS ?l2) (SAMPLE(?c) AS ?l3) (SAMPLE(?e) AS ?dr) (SAMPLE(?f) AS ?de) (SAMPLE(?g) AS ?img) (SAMPLE(?bd) AS ?born) (SAMPLE(?dd) AS ?died) (SAMPLE(?h) AS ?loc) (SAMPLE(?k) AS ?pt) (SAMPLE(?w) AS ?wp) WHERE {{SELECT DISTINCT ?i ?sl WHERE {${where}?i wdt:P106 ?oc . FILTER(?oc IN (${occ.split(' ').map(x=>'wd:'+x).join(',')})) ${romania_like(q)}?i wikibase:sitelinks ?sl} ORDER BY DESC(?sl) ?i LIMIT ${N} OFFSET ${page*N}} ${romania_L('a','?i')}${romania_L('b','?i','mul')}${romania_L('c','?i','en')}OPTIONAL{?i schema:description ?e FILTER(LANG(?e)="ro")} OPTIONAL{?i schema:description ?f FILTER(LANG(?f)="en")} OPTIONAL{?i wdt:P18 ?g} OPTIONAL{?i wdt:P569 ?bd} OPTIONAL{?i wdt:P570 ?dd} OPTIONAL{?i wdt:P19 ?pl . ?pl rdfs:label ?h FILTER(LANG(?h)="ro") OPTIONAL{?pl wdt:P625 ?k}} OPTIONAL{?w schema:about ?i ; schema:isPartOf <https://ro.wikipedia.org/>}} GROUP BY ?i ?sl ORDER BY DESC(?sl) ?i`);
  const year=s=>(/^\d{4}/.exec(s)||[''])[0];
  const items=rows.map(b=>{const v=k=>romania_v(b,k),name=v('l1')||v('l2')||v('l3'),dr=v('dr');
    if(!name||!q&&!re.test((dr+' '+v('de')).toLowerCase()))return null;
    const born=year(v('born')),died=year(v('died')),pt=romania_pt(v('pt')),wp=v('wp');
    return{t:name,s:[born?born+(died?'–'+died:''):'',v('loc')].filter(Boolean).join(' · '),d:[dr&&romania_cap(dr),v('loc')&&'Locul nașterii: '+v('loc')+'.'].filter(Boolean).join('\n'),href:wp||'https://www.wikidata.org/wiki/'+romania_id(v('i')),hrefText:wp?'📖 Wikipedia':'🌐 Wikidata',la:pt&&pt[0],lo:pt&&pt[1],ic,file:romania_file(v('img'))}}).filter(Boolean);
  const ok=await romania_photos(items);
  return{items,more:rows.length===N,note:ok?'':romania_picNote()}}}}

/* ===== Județe, orașe, Eurostat, Banca Mondială ===== */
async function romania_counties({q}){
 const rows=await romania_sparql(`SELECT ?i (SAMPLE(?p) AS ?pop) (SAMPLE(?s) AS ?area) (SAMPLE(?cl) AS ?cap) (SAMPLE(?g) AS ?img) (SAMPLE(?h) AS ?web) (SAMPLE(?w) AS ?wp) (SAMPLE(?e) AS ?dr) WHERE {{?i wdt:P31 wd:Q1776764} UNION {VALUES ?i {wd:Q19660}} OPTIONAL{?i wdt:P1082 ?p} OPTIONAL{?i wdt:P2046 ?s} OPTIONAL{?i wdt:P36 ?c . ?c rdfs:label ?cl FILTER(LANG(?cl)="ro")} OPTIONAL{?i wdt:P94 ?g} OPTIONAL{?i wdt:P856 ?h} OPTIONAL{?w schema:about ?i ; schema:isPartOf <https://ro.wikipedia.org/>} OPTIONAL{?i schema:description ?e FILTER(LANG(?e)="ro")}} GROUP BY ?i`);
 const by=new Map(rows.map(b=>[romania_id(romania_v(b,'i')),b])),sel=romania_sel.value;
 const list=romania_JUD.slice().sort((a,b)=>(b[0]===sel)-(a[0]===sel)||a[1].localeCompare(b[1],'ro')).filter(j=>!q||norm(j[1]).includes(norm(q)));
 const items=list.map(j=>{const b=by.get(j[0])||{},v=k=>romania_v(b,k),pop=v('pop')?romania_num(v('pop'))+' locuitori':'',area=v('area')?romania_num(v('area'))+' km²':'',cap=v('cap'),web=hub_url(v('web')),wp=v('wp');
   const x={t:j[1]==='București'?'Municipiul București':'Județul '+j[1],s:[cap&&'Reședința: '+cap,pop,area].filter(Boolean).join(' · '),d:[v('dr')&&romania_cap(v('dr'))+'.',pop&&area&&'Densitate: '+romania_num(v('pop')/v('area'))+' locuitori/km².','Cod: '+j[2]+'.'].filter(Boolean).join('\n'),
    la:j[4],lo:j[5],href:wp,hrefText:'📖 Wikipedia',ic:'🗺️',fit:true,file:romania_file(v('img')),actions:[[j[0]===sel?'✔ Județ ales':'✔ Alege județul',()=>romania_choose(j[0])]]};
   if(web)x.actions.push(['🌐 Site oficial',()=>romania_open(web)]);return x});
 const ok=await romania_photos(items);
 return{items,note:ok?'Alege un județ pentru a filtra celelalte rubrici.':romania_picNote()}}
async function romania_cities({q,page}){
 const j=romania_jud(),n=30;
 const rows=await romania_sparql(romania_details(`SELECT ?i (MAX(?pp) AS ?val) WHERE {VALUES ?ct {wd:Q16858213 wd:Q640364} ?i wdt:P31 ?ct . ${j?`?i wdt:P131* wd:${j[0]} . `:''}OPTIONAL{?i wdt:P1082 ?pp} ${romania_like(q)}} GROUP BY ?i ORDER BY DESC(?val) ?i LIMIT ${n} OFFSET ${page*n}`,'?val','DESC(?val) ?i'));
 const items=rows.map((b,k)=>{const pop=+romania_v(b,'val'),x=romania_place(b,{ic:'🏙',lead:pop?romania_num(pop)+' loc.':''});if(x&&pop)x.d+=(x.d?'\n':'')+`Locul ${page*n+k+1} după populație ${j?'în județ':'în țară'} (${romania_num(pop)} locuitori).`;return x}).filter(Boolean);
 const ok=await romania_photos(items);
 return{items,more:rows.length===n,note:ok?'':romania_picNote()}}
function romania_stat(code,path,ic,fmt){
 return async({q})=>{
  const j=await hub_json('https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'+path+'&lang=en&lastTimePeriod=1&'+romania_JUD.map(x=>'geo='+x[3]).join('&'));
  const g=j.id.indexOf('geo'),step=j.size.slice(g+1).reduce((a,b)=>a*b,1),ix=j.dimension.geo.category.index,year=Object.keys(j.dimension.time.category.index)[0],sel=romania_sel.value;
  const items=romania_JUD.map(x=>[x,x[3] in ix?j.value[ix[x[3]]*step]:null]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1])
   .map(([x,v],k)=>({t:`${k+1}. ${x[1]}`,s:fmt(v),d:`${x[1]}: ${fmt(v)} (${year}). Locul ${k+1} din 42 (41 de județe și București).`,ic,la:x[4],lo:x[5],lic:'Eurostat (CC BY 4.0)',href:'https://ec.europa.eu/eurostat/databrowser/view/'+code+'/default/table?lang=en',hrefText:'📊 Setul de date',w:x}))
   .sort((a,b)=>(b.w[0]===sel)-(a.w[0]===sel)).filter(x=>!q||norm(x.w[1]).includes(norm(q)));
  return{items,note:`Date Eurostat, anul ${year}.`}}}
const romania_WB='SP.POP.TOTL|👥|Populație||0;SP.DYN.LE00.IN|❤️|Speranța de viață la naștere| ani|1;NY.GDP.PCAP.CD|💵|PIB pe locuitor| USD|0;NY.GDP.PCAP.PP.CD|⚖️|PIB pe locuitor la paritatea puterii de cumpărare| USD|0;FP.CPI.TOTL.ZG|📈|Inflație anuală|%|1;SL.UEM.TOTL.ZS|🧰|Șomaj (estimare OIM)|%|1;IT.NET.USER.ZS|🌐|Utilizatori de internet|%|1;SP.URB.TOTL.IN.ZS|🏙|Populație urbană|%|1;SP.DYN.TFRT.IN|👶|Copii pe femeie (rata fertilității)||2;AG.LND.FRST.ZS|🌲|Păduri, din suprafața țării|%|1;EG.FEC.RNEW.ZS|🔋|Energie regenerabilă în consum|%|1;NE.EXP.GNFS.ZS|🚢|Exporturi, din PIB|%|1;SH.XPD.CHEX.GD.ZS|🏥|Cheltuieli de sănătate, din PIB|%|1;SE.XPD.TOTL.GD.ZS|🎓|Cheltuieli publice pentru educație, din PIB|%|1';
async function romania_world(){
 const list=romania_WB.split(';').map(l=>l.split('|'));
 const j=await hub_json('https://api.worldbank.org/v2/country/ROU/indicator/'+list.map(x=>x[0]).join(';')+'?source=2&format=json&mrnev=11&per_page=500');
 const data={};for(const r of j[1]||[])(data[r.indicator.id]||(data[r.indicator.id]=[])).push(r);
 return list.map(([id,ic,n,u,dec])=>{const l=(data[id]||[]).sort((a,b)=>b.date-a.date),x=l[0];if(!x)return null;const old=l.find(r=>+r.date===x.date-10),f=r=>romania_num(r.value,+dec)+u;
  return{t:f(x),s:`${n} (${x.date})`,d:`${n}: ${f(x)} în ${x.date}.`+(old?`\nCu 10 ani înainte (${old.date}): ${f(old)}.`:''),ic,lic:'Banca Mondială (CC BY 4.0)',href:'https://data.worldbank.org/indicator/'+id+'?locations=RO',hrefText:'📊 Grafic și date'}}).filter(Boolean)}

/* ===== Sărbători legale și curs valutar ===== */
const romania_date=s=>{const a=s.split('-');return new Date(+a[0],a[1]-1,+a[2])};
const romania_zi=d=>d.toLocaleDateString('ro-RO',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
async function romania_holidays({page}){
 const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate()),years=page?[now.getFullYear()+1+page]:[now.getFullYear(),now.getFullYear()+1];
 const all=await Promise.all(years.map(y=>hub_json('https://date.nager.at/api/v3/PublicHolidays/'+y+'/RO')));
 const seen=new Set(),items=[].concat(...all).map(h=>{const d=romania_date(h.date),n=Math.round((d-today)/864e5),key=h.date+h.localName;if(n<0||seen.has(key))return null;seen.add(key);
  const wk=d.getDay()%6===0;return{t:h.localName,s:romania_zi(d),d:[romania_cap(romania_zi(d))+'.',n===0?'Este astăzi.':n===1?'Este mâine.':`Peste ${n} ${n%100>=20||n%100===0?'de ':''}zile.`,wk?'Cade în weekend.':''].filter(Boolean).join('\n'),ic:wk?'🗓':'🎉',lic:'Nager.Date'}}).filter(Boolean);
 return{items,more:page<2,note:page?'':'Zile libere legale în România. Punțile stabilite de Guvern nu sunt incluse.'}}
const romania_CUR={EUR:'euro',USD:'dolar american',GBP:'liră sterlină',CHF:'franc elvețian',MDL:'leu moldovenesc',HUF:'forint',BGN:'leva',PLN:'zlot',CZK:'coroană cehească',RSD:'dinar sârbesc',TRY:'liră turcească',UAH:'grivnă',XAU:'aur',RUB:'rublă',JPY:'yen',CNY:'yuan',CAD:'dolar canadian',AUD:'dolar australian',NZD:'dolar neozeelandez',SEK:'coroană suedeză',NOK:'coroană norvegiană',DKK:'coroană daneză',ISK:'coroană islandeză',AED:'dirham (EAU)',BRL:'real brazilian',EGP:'liră egipteană',HKD:'dolar din Hong Kong',IDR:'rupie indoneziană',ILS:'shekel',INR:'rupie indiană',KRW:'won',MXN:'peso mexican',MYR:'ringgit',PHP:'peso filipinez',SGD:'dolar singaporez',THB:'baht',ZAR:'rand',XDR:'drept special de tragere (FMI)',RON:'leu românesc'};
function romania_rates(prov,src,href){
 const url=(extra)=>'https://api.frankfurter.dev/v2/rates?providers='+prov+'&base=RON'+extra;
 return async({q})=>{
  const rows=await hub_json(url('')),lei={},date=rows.reduce((a,r)=>r.date>a?r.date:a,'');
  for(const r of rows)if(r.quote!=='RON'&&r.rate)lei[r.quote]=1/r.rate;
  const past=new Date(romania_date(date).getTime()-30*864e5),iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,old={};
  try{for(const r of await hub_json(url('&from='+iso(new Date(past.getTime()-7*864e5))+'&to='+iso(past))))if(r.rate)old[r.quote]=1/r.rate}catch(e){}
  const fx=(n,d)=>Number(n).toLocaleString('ro-RO',{minimumFractionDigits:d,maximumFractionDigits:d});
  const lic=src+' prin Frankfurter',day=romania_zi(romania_date(date)),mk=(t,s,d,ic)=>({t,s,d,ic,lic,href,hrefText:'🏦 '+src});
  if(q){ /* convertor: „100 EUR”, „250 lei în dolari”, „10 usd eur” */
   const u=' '+norm(q).replace(/,/g,'.')+' ',m=/\d+(\.\d+)?/.exec(u),sum=m?+m[0]:1;
   const codes=(u.replace(/euro/g,'eur').replace(/dolari?/g,'usd').replace(/lire/g,'gbp').replace(/franci?/g,'chf').replace(/forinti?/g,'huf').replace(/zloti?/g,'pln').replace(/aur/g,'xau').match(/[a-z]+/g)||[]).map(c=>c==='lei'||c==='leu'?'RON':c.toUpperCase()).filter(c=>c==='RON'||lei[c]);
   if(!codes.length)return{items:[],note:'Scrie, de exemplu: 100 EUR, 500 lei în dolari sau 20 GBP EUR.'};
   const val=c=>c==='RON'?1:c==='XAU'?lei.XAU/31.1034768:lei[c],um=c=>c==='XAU'?'g aur':c,res=(a,b)=>mk(`${romania_num(sum,2)} ${um(a)} = ${fx(sum*val(a)/val(b),2)} ${um(b)}`,`${romania_CUR[a]||a} în ${romania_CUR[b]||b}`,`Curs ${src} din ${day}.`,'💱');
   const items=codes.length>1&&codes[0]!==codes[1]?[res(codes[0],codes[1]),res(codes[1],codes[0])]:codes[0]==='RON'?['EUR','USD','GBP','CHF'].map(c=>res('RON',c)):[res(codes[0],'RON'),res('RON',codes[0])];
   return{items,note:`Curs ${src} din ${day}.`}}
  const per100={HUF:1,JPY:1,KRW:1,ISK:1,IDR:1},order=['EUR','USD','GBP','CHF','MDL','HUF','PLN','CZK','BGN','RSD','TRY','UAH','XAU'];
  const items=Object.keys(lei).sort((a,b)=>((order.indexOf(a)+1||99)-(order.indexOf(b)+1||99))||a.localeCompare(b)).map(c=>{
   const g=c==='XAU',k=g?1/31.1034768:per100[c]?100:1,v=lei[c]*k,p=old[c]&&old[c]*k,ch=p?(v-p)/p*100:null;
   return mk(`${g?'1 g aur':k+' '+c} = ${fx(v,v>=100?2:4)} lei`,(romania_CUR[c]||c)+(ch==null?'':` · ${ch>0?'▲':ch<0?'▼':''} ${fx(Math.abs(ch),2)}% în 30 de zile`),
    [`Curs ${src} din ${day}.`,p?`Acum 30 de zile: ${fx(p,p>=100?2:4)} lei.`:'',g?`1 uncie troy de aur: ${fx(lei[c],2)} lei.`:''].filter(Boolean).join('\n'),g?'🥇':'💱')});
  return{items,note:`Curs ${src} din ${day}. Poți converti: scrie „100 EUR” sau „500 lei în dolari” în căutare.`}}}

/* ===== Fotografii: Wiki Loves Monuments ===== */
const romania_TOK=new Map();
function romania_photo(g){
 const ii=g.imageinfo&&g.imageinfo[0],p=romania_pic(ii);if(!p)return null;const m=ii.extmetadata||{},desc=hub_text(m.ImageDescription&&m.ImageDescription.value).slice(0,300);
 return{t:g.title.replace(/^File:/,'').replace(/\.[a-z]+$/i,'').replace(/_/g,' ').slice(0,90),s:desc.slice(0,100),d:desc,img:p.src,big:p.big,href:p.page,hrefText:'📷 Pagina și licența',lic:romania_credit(p)}}
async function romania_cat(params){
 const j=await romania_commons(params),pages=((j.query||{}).pages||[]).slice().sort((a,b)=>(a.index||0)-(b.index||0));
 return{items:pages.map(romania_photo).filter(Boolean),next:j.continue}}
function romania_wlm(id,ic,n,title){
 return{id,ic,n,ph:'Caută în fotografii (ex.: Sibiu)…',load:async({q,page})=>{
  const sel=romania_jud(),term=q||(sel?sel[1]:''),key=title+'|'+term;let params;
  if(term)params={generator:'search',gsrnamespace:'6',gsrlimit:'24',gsroffset:String(page*24),gsrsearch:`incategory:"${title}" ${term.replace(/["\\:]/g,' ')}`};
  else{params={generator:'categorymembers',gcmtitle:'Category:'+title,gcmtype:'file',gcmlimit:'24'};const t=romania_TOK.get(key+'|'+page);if(page&&!t)return[];Object.assign(params,t)}
  const r=await romania_cat(params);if(r.next)romania_TOK.set(key+'|'+(page+1),r.next);
  return{items:r.items,more:!!r.next,note:sel&&!q?`Fotografii care pomenesc „${sel[1]}” în nume sau descriere.`:''}}}}
const romania_YEARS=[2020,2019,2018,2014,2013,2012,2011];
const romania_winners={id:'castig',ic:'🏆',n:'Câștigătoare WLM',load:async({page})=>{
 const y=romania_YEARS[page],r=await romania_cat({generator:'categorymembers',gcmtitle:`Category:Winners of Wiki Loves Monuments ${y} in Romania`,gcmtype:'file',gcmlimit:'30'});
 return{items:r.items.map(x=>Object.assign(x,{s:'WLM '+y})),more:page<romania_YEARS.length-1,note:`Fotografiile premiate la concursul Wiki Loves Monuments România (${y}); „Mai multe” arată anii dinainte.`}}};

/* ===== Aproape de locul ales ===== */
function romania_here(){
 const p=romania_gps||placeNow(),j=romania_jud();
 if(p&&+p.la>43.6&&+p.la<48.3&&+p.lo>20.2&&+p.lo<29.8)return{la:+p.la,lo:+p.lo,n:p.n||'locul ales',pre:''};
 return{la:j?j[4]:45.652,lo:j?j[5]:25.611,n:j?'reședința județului '+j[1]:'Brașov',pre:'Locul ales nu este în România. '}}
function romania_nearNote(h,to){
 const info=P(`${h.pre}Caut lângă: ${h.n}. Poziția (rotunjită la circa 100 m) este trimisă la ${to}.`);
 const bar=el('div',{className:'bar'},B('📍 Lângă poziția mea (GPS)',()=>{info.textContent='Aștept GPS-ul…';whereAmI().then(p=>{if(!document.getElementById('sec-romania').open)return;if(p&&p.gps){romania_gps=p;romania_rebuild()}else info.textContent='Nu am putut afla poziția prin GPS. Alege un județ sau un loc pe hartă.'})}));
 bar.append(B('🔄 Actualizează locul',()=>romania_rebuild()));
 if(romania_gps)bar.append(B('↩ Înapoi la locul ales',()=>{romania_gps=null;romania_rebuild()}));
 return el('div',{},info,bar)}
function romania_near(id,ic,n,w,r){
 return{id,ic,n,load:async({page})=>{
  const h=romania_here(),a=h.la.toFixed(3),o=h.lo.toFixed(3),lim=` GROUP BY ?i ORDER BY ?d ?i LIMIT 24 OFFSET ${page*24}`;
  const q=romania_details(`SELECT ?i (MIN(?dx) AS ?d) WHERE {?i wdt:P625 ?xy . BIND(geof:distance(?xy,"POINT(${o} ${a})"^^geo:wktLiteral) AS ?dx) FILTER(?dx<${r}) ${w}}${lim}`,'?d','?d ?i');
  const alt=romania_details(`SELECT ?i (MIN(?dx) AS ?d) WHERE {SERVICE wikibase:around {?i wdt:P625 ?xy . bd:serviceParam wikibase:center "Point(${o} ${a})"^^geo:wktLiteral ; wikibase:radius "${r}" ; wikibase:distance ?dx .} ${w}}${lim}`,'?d','?d ?i');
  const rows=await romania_sparql(q,alt);
  const items=rows.map(b=>{const x=romania_place(b,{ic,lead:kmText(+romania_v(b,'d'))});if(x&&x.la!=null)x.actions=[['🧭 Traseu',()=>romania_open(dirURL(h,x))]];return x}).filter(Boolean);
  const ok=await romania_photos(items);
  return{items,more:rows.length===24,note:el('div',{},romania_nearNote(h,'Wikidata'),...(ok?[]:[romania_picNote()]),...(items.length?[]:[P(`Nimic în raza de ${r} km.`)]))}}}}
const romania_wiki={id:'wiki',ic:'📖',n:'Wikipedia în română',load:async()=>{
 const h=romania_here(),a=h.la.toFixed(3),o=h.lo.toFixed(3);
 const j=await hub_json('https://ro.wikipedia.org/w/api.php?'+romania_qs({action:'query',format:'json',formatversion:'2',origin:'*',generator:'geosearch',ggscoord:a+'|'+o,ggsradius:'10000',ggslimit:'20',prop:'coordinates|pageimages|extracts|info',colimit:'20',piprop:'name',pilimit:'20',pilicense:'free',exintro:'1',explaintext:'1',exsentences:'2',exlimit:'20',inprop:'url'}),{headers:romania_UA});
 const items=((j.query||{}).pages||[]).map(g=>{const c=g.coordinates&&g.coordinates[0],d=c?km([h.la,h.lo],[c.lat,c.lon]):null;
   return{t:g.title,s:d==null?'':kmText(d),d:hub_text(g.extract),k:d==null?99:d,la:c&&c.lat,lo:c&&c.lon,href:g.fullurl,hrefText:'📖 Articolul',ic:'📖',file:g.pageimage?g.pageimage.replace(/_/g,' '):''}}).sort((a,b)=>a.k-b.k);
 const ok=await romania_photos(items);
 for(const x of items)x.lic='Text: Wikipedia, CC BY-SA 4.0'+(x.lic?' · '+x.lic:'');
 return{items,note:el('div',{},romania_nearNote(h,'Wikipedia'),...(ok?[]:[romania_picNote()]))}}};
/* marcajele turistice românești, din eticheta osmc:symbol (ex.: red:white:red_stripe = bandă roșie) */
function romania_mark(s){const f=String(s||'').split(':')[2]||'',p=f.split('_'),sh={stripe:['bandă',0],cross:['cruce',0],dot:['punct',1],triangle:['triunghi',1]}[p[1]],c={red:['roșie','roșu'],yellow:['galbenă','galben'],blue:['albastră','albastru'],green:['verde','verde']}[p[0]];return sh&&c?sh[0]+' '+c[sh[1]]:''}
function romania_osm(id,ic,n,sel,r,card){
 return{id,ic,n,load:async()=>{
  const h=romania_here(),a=h.la.toFixed(3),o=h.lo.toFixed(3);
  const body='data='+encodeURIComponent(`[out:json][timeout:25];(${sel.map(f=>`${f}(around:${r},${a},${o});`).join('')});out center tags 200;`);
  let j,err;for(const u of OSM_URLS){try{j=await hub_json(u,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,signal:AbortSignal.timeout(35000)});if(/runtime error/i.test(j.remark||''))throw Error('504');break}catch(e){err=e;j=null;if(e.message==='429')break}}
  if(!j)throw err;
  const items=(j.elements||[]).map(e=>{const c=e.center||e,t=e.tags||{};if(!Number.isFinite(+c.lat))return null;const d=km([h.la,h.lo],[c.lat,c.lon]);
    return Object.assign(card(t,d),{k:d,la:c.lat,lo:c.lon,ic,lic:'© colaboratorii OpenStreetMap (ODbL)',href:'https://www.openstreetmap.org/'+e.type+'/'+e.id,hrefText:'🗺 În OpenStreetMap',actions:[['🧭 Traseu până acolo',()=>romania_open(dirURL(h,{la:c.lat,lo:c.lon}))]]})}).filter(Boolean).sort((x,y)=>x.k-y.k).slice(0,60);
  return{items,note:el('div',{},romania_nearNote(h,'serverul Overpass ('+new URL(OSM_URLS[0]).host+')'),...(items.length?[]:[P(`Nimic în OpenStreetMap în raza de ${r/1000} km.`)]))}}}}
const romania_trail=(t,d)=>{const mk=romania_mark(t['osmc:symbol']);return{t:t['name:ro']||t.name||t.ref||'Traseu marcat',s:[mk,'la '+kmText(d)].filter(Boolean).join(' · '),
 d:[mk&&'Marcaj: '+mk+'.',(t.from||t.to)&&'Traseu: '+[t.from,t.via,t.to].filter(Boolean).join(' – ')+'.',t.distance&&'Lungime: '+t.distance+(/[a-z]/i.test(t.distance)?'':' km')+'.',t.description,'Distanța este până la mijlocul traseului.'].filter(Boolean).join('\n')}};
const romania_hut=(t,d)=>{const kind=t.tourism==='alpine_hut'?'Cabană':t.tourism==='wilderness_hut'?'Refugiu montan':'Salvamont';return{t:t['name:ro']||t.name||kind,s:[kind,t.ele&&t.ele+' m','la '+kmText(d)].filter(Boolean).join(' · '),
 d:[t.ele&&'Altitudine: '+t.ele+' m.',t.capacity&&'Capacitate: '+t.capacity+'.',t.opening_hours&&'Program: '+t.opening_hours+'.',(t.phone||t['contact:phone'])&&'Telefon: '+(t.phone||t['contact:phone'])+'.','În caz de urgență în munte sună la 112 (Salvamont).'].filter(Boolean).join('\n')}};

/* ===== Rubrica ===== */
function romania_hub(){
 const S=romania_sub,C=romania_C,N=romania_near,lmi='?i wdt:P1770 [] . ';
 return hub({key:'ubq_romania',layer:()=>xL,intro:'Date deschise despre România, pe categorii și pe județe. Locurile apar și pe hartă (📍).',
 cats:[
 {id:'patrimoniu',ic:'🏰',n:'Patrimoniu',subs:[S('top','⭐','Monumente cunoscute','',lmi+'?i wdt:P18 [] . '),S('cetati','🏯','Cetăți','',C('Q57831 Q57821 Q5228121 Q1785071 Q88291','',true)),
  S('castele','🏰','Castele și palate','',C('Q23413 Q751876 Q16560')),S('conace','🏡','Conace și cule','',C('Q879050 Q5193758')),S('manastiri','⛪','Mănăstiri','Mănăstire',C('Q44613')),
  S('lemn','🌲','Biserici de lemn','Biserică de lemn',C('Q744296')),S('fortificate','🛡️','Biserici fortificate','Biserică fortificată',C('Q2741017','',true)),S('biserici','🔔','Biserici','',C('Q16970',lmi)),S('sinagogi','🕍','Sinagogi','Sinagogă',C('Q34627'))]},
 {id:'istorie',ic:'⛏️',n:'Istorie',subs:[S('arheo','⛏️','Situri arheologice','',C('Q839954 Q200141','',true)),S('romane','🏛️','Vestigii romane','',C('Q88205 Q14752696')),S('turnuri','🗼','Turnuri și clopotnițe','',C('Q12518 Q200334')),
  S('poduri','🌉','Poduri și mori','',C('Q12280 Q44494 Q38720',lmi)),S('statui','🗿','Statui și monumente','',C('Q179700 Q4989906 Q241045 Q860861')),S('razboi','🎖️','Monumente de război','',C('Q575759 Q5003624'))]},
 {id:'natura',ic:'🌳',n:'Natură',subs:[S('pn','🏞️','Parcuri naționale','Parc național',C('Q46169','',true),{all:true}),
  S('pnat','🦌','Parcuri naturale','','?i wdt:P17 wd:Q218 ; wdt:P31/wdt:P279* wd:Q473972 ; rdfs:label ?pl . FILTER(LANG(?pl)="ro" && (STRSTARTS(?pl,"Parcul Natural")||STRSTARTS(?pl,"Geoparc"))) ',{all:true}),
  S('rezervatii','🌿','Rezervații naturale','Rezervație naturală',C('Q179049 Q23790')+'FILTER NOT EXISTS{?i wdt:P31 wd:Q46169} FILTER NOT EXISTS{?i rdfs:label ?pl FILTER(LANG(?pl)="ro" && (STRSTARTS(?pl,"Parcul N")||STRSTARTS(?pl,"Geoparc")))} '),S('pesteri','🦇','Peșteri','Peșteră',C('Q35509')),S('cascade','💦','Cascade','Cascadă',C('Q34038')),S('lacuri','🌊','Lacuri','Lac',C('Q23397')),
  S('varfuri','⛰️','Vârfuri','Vârf',C('Q8502 Q207326','',true),{val:'?i wdt:P2044 ?n .',fmt:h=>romania_num(h)+' m'}),S('rauri','🐟','Râuri','Râu',C('Q4022'),{val:'?i p:P2043/psn:P2043/wikibase:quantityAmount ?n .',fmt:l=>romania_num(l/1000)+' km'})]},
 {id:'cultura',ic:'🎭',n:'Cultură',subs:[S('muzee','🖼️','Muzee','',C('Q33506')),S('teatre','🎭','Teatre și opere','',C('Q24354 Q742421 Q153562 Q1060829')+'FILTER NOT EXISTS{?i wdt:P31 wd:Q7138926} '),S('universitati','🎓','Universități','',C('Q3918')),S('biblioteci','📚','Biblioteci','',C('Q7075'))]},
 {id:'oameni',ic:'✍️',n:'Oameni',subs:[
  romania_people('scriitori','✍️','Scriitori și poeți','Q36180 Q49757 Q6625963 Q214917 Q11774202 Q4853732',/scriit|poet|prozat|romancier|dramaturg|eseist|critic literar|writer|novelist|author|playwright/),
  romania_people('savanti','🔬','Savanți și inventatori','Q901 Q170790 Q169470 Q593644 Q864503 Q11063 Q520549 Q2374149 Q350979 Q205375 Q81096 Q39631 Q82594',/matematic|fizic|chimist|biolog|medic|inginer|astronom|geolog|botanist|zoolog|invent|informatic|savant|cercetăt|mathematic|physic|chemist|engineer|scientist|doctor|surgeon/),
  romania_people('artisti','🎨','Pictori și sculptori','Q1028181 Q1281618 Q15296811 Q644687',/pictor|pictoriț|sculpt|grafician|plastic|desenator|painter|artist/),
  romania_people('muzicieni','🎼','Muzicieni','Q36834 Q639669 Q177220 Q486748 Q158852 Q1259917',/compozit|cânt|muzic|dirijor|pianist|violon|solist|rapper|composer|singer|music|conductor|violinist/),
  romania_people('actori','🎬','Actori și regizori','Q33999 Q2526255 Q10800557 Q2405480',/actor|actriț|regiz|actress|film director/),
  romania_people('sportivi','🏅','Sportivi','Q937857 Q10833314 Q13381572 Q16947675 Q12840545 Q11513337 Q11338576 Q13382576 Q13381863 Q13382533 Q10843402 Q3665646 Q10873124 Q15117302 Q2066131',/fotbal|tenis|gimnast|handbal|atlet|sportiv|înot|box|canot|scrim|caiac|lupt|halter|jucăt|antrenor|schi|judo|baschet|volei|șah|polo|rugby|football|tennis|gymnast|handball|athlet|swimmer|rower|fencer|player|coach/),
  romania_people('istorici','📜','Istorici și filozofi','Q201788 Q4964182 Q3621491 Q2306091',/istoric|filozof|filosof|arheolog|sociolog|historian|philosopher|archaeologist/)]},
 {id:'judete',ic:'🗺️',n:'Județe și cifre',subs:[{id:'jud',ic:'🗺️',n:'Județele',ph:'Caută un județ…',load:romania_counties},{id:'orase',ic:'🏙',n:'Orașe',ph:'Caută un oraș…',load:romania_cities},
  {id:'populatie',ic:'👥',n:'Populația județelor',ph:'Caută un județ…',load:romania_stat('demo_r_pjanaggr3','demo_r_pjanaggr3?sex=T&age=TOTAL','👥',v=>romania_num(v)+' locuitori')},
  {id:'pib',ic:'💶',n:'PIB pe locuitor',ph:'Caută un județ…',load:romania_stat('nama_10r_3gdp','nama_10r_3gdp?unit=EUR_HAB','💶',v=>romania_num(v)+' € pe locuitor')},
  {id:'cifre',ic:'📊',n:'România în cifre',load:romania_world},{id:'sarbatori',ic:'🎉',n:'Sărbători legale',load:romania_holidays},
  {id:'bce',ic:'🇪🇺',n:'Curs BCE',ph:'Convertește: 100 EUR…',load:romania_rates('ECB','BCE','https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html')}]},
 {id:'foto',ic:'📷',n:'Fotografii',subs:[romania_winners,...[2020,2019,2018,2015,2014,2013].map(y=>romania_wlm('w'+y,'📷','Concursul '+y,`Images from Wiki Loves Monuments ${y} in Romania`))]},
 {id:'aproape',ic:'📍',n:'Aproape',subs:[N('monumente','🏰','Monumente',lmi,15),
  N('natura','🌿','Natură',C('Q35509 Q34038 Q23397 Q207326 Q8502 Q179049 Q46169 Q23790 Q473972','?i wdt:P17 wd:Q218 . ',true),40),
  N('cultura','🎭','Muzee și cultură',C('Q33506 Q24354 Q742421 Q7075'),20),romania_wiki,
  romania_osm('trasee','🥾','Trasee marcate',['relation["route"="hiking"]'],10000,romania_trail),
  romania_osm('cabane','🏕️','Cabane și refugii',['nwr["tourism"="alpine_hut"]','nwr["tourism"="wilderness_hut"]','nwr["amenity"="mountain_rescue"]','nwr["emergency"="mountain_rescue"]'],25000,romania_hut)]}],
 foot:[hub_link('Wikidata (CC0)','https://www.wikidata.org/wiki/Wikidata:Licensing',''),hub_link('Wikimedia Commons','https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia',''),hub_link('Wikipedia (CC BY-SA 4.0)','https://ro.wikipedia.org',''),
  hub_link('© OpenStreetMap (ODbL)','https://www.openstreetmap.org/copyright',''),hub_link('Eurostat (CC BY 4.0)','https://ec.europa.eu/eurostat/web/main/help/copyright-notice',''),hub_link('Banca Mondială (CC BY 4.0)','https://data.worldbank.org/country/romania',''),
  hub_link('BCE','https://www.ecb.europa.eu',''),hub_link('Frankfurter','https://frankfurter.dev',''),hub_link('Nager.Date','https://nagerholidays.com',''),hub_link('data.gov.ro','https://data.gov.ro','')]})}
function mod_romania(){start();
 const box=el('div');
 romania_sel=el('select',{},el('option',{value:'',textContent:'Toată România'}),...romania_JUD.slice().sort((a,b)=>a[1].localeCompare(b[1],'ro')).map(j=>el('option',{value:j[0],textContent:j[1]})));
 romania_sel.setAttribute('aria-label','Județul');
 const saved=store.get('ubq_romania_jud','');if(romania_JUD.some(j=>j[0]===saved))romania_sel.value=saved;
 romania_rebuild=()=>{if(xL)xL.clearLayers();box.replaceChildren(romania_hub())};
 romania_choose=q=>{romania_sel.value=q;store.set('ubq_romania_jud',q);romania_rebuild()};
 romania_sel.onchange=()=>romania_choose(romania_sel.value);
 panel('🇷🇴 România deschisă',el('div',{className:'bar'},el('label',{},'📍 Județul: ',romania_sel)),box);
 romania_rebuild()}
