/* 📚 Enciclopedia: cunoaștere din date deschise. SPDX-License-Identifier: Apache-2.0
   Wikipedia, Wikționar, Wiktionary și Wikisource (text CC BY-SA 4.0), Wikidata (CC0), Wikimedia Commons (licență pe fișier: numai libere),
   api.nobelprize.org (CC0), openlibrary.org (date de catalog deschise). Fără cheie, fără cont; câte o cerere odată pentru fiecare server. */
const enciclo_UA='UBIQUA (https://ubiqua.fediverse.ro)';
const enciclo_LUNI=['ianuarie','februarie','martie','aprilie','mai','iunie','iulie','august','septembrie','octombrie','noiembrie','decembrie'];
const enciclo_CACHE=new Map(),enciclo_PIC=new Map(),enciclo_BUSY=new Map();

const enciclo_cut=(s,n)=>s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s;
const enciclo_cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):'';
const enciclo_qs=o=>Object.keys(o).map(k=>k+'='+encodeURIComponent(o[k])).join('&');
const enciclo_api=(host,p)=>'https://'+host+'/w/api.php?'+enciclo_qs(Object.assign({action:'query',format:'json',formatversion:2,origin:'*'},p));
const enciclo_page=(host,t)=>'https://'+host+'/wiki/'+encodeURIComponent(t.replace(/ /g,'_')).replace(/%2F/g,'/').replace(/%3A/g,':').replace(/%2C/g,',');
const enciclo_iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const enciclo_ziua=d=>d.getDate()+' '+enciclo_LUNI[d.getMonth()]+' '+d.getFullYear();
/* „1867-11-07” → „7 noiembrie 1867” (luna sau ziua necunoscută e 00) */
const enciclo_data=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return!m?String(s||''):+m[2]?(+m[3]?+m[3]+' ':'')+enciclo_LUNI[m[2]-1]+' '+m[1]:m[1]};
/* anul dintr-o dată Wikidata */
const enciclo_an=s=>{const m=/^(-?)0*(\d+)-/.exec(s||'');return m?(m[1]?m[2]+' î.Hr.':m[2]):''};
const enciclo_limba=l=>{try{return new Intl.DisplayNames(['ro'],{type:'language'}).of(l)}catch{return l}};
/* numele fișierului dintr-o adresă Wikimedia Commons (imaginile de pe alte proiecte pot fi neliibere: sunt lăsate) */
const enciclo_file=u=>{const m=/(?:\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/|Special:FilePath\/)([^\/?#]+)/.exec(u||'');if(!m)return'';try{return decodeURIComponent(m[1]).replace(/_/g,' ')}catch{return''}};

/* căutarea din wiki-urile românești nu ignoră diacriticele: pentru text scris fără ele se caută în titluri cu o expresie regulată */
const enciclo_DIA={a:'[aăâî]',i:'[iîâ]',s:'[sșş]',t:'[tțţ]'};
const enciclo_rx=q=>q&&q.toLowerCase()===norm(q)?norm(q).replace(/[^a-z0-9 -]/g,'').trim().replace(/[aist]/g,c=>enciclo_DIA[c]):'';

/* la 429 se așteaptă cât cere serverul (cel mult 20 s), de cel mult două ori */
function enciclo_get(url,alive){
 const hit=enciclo_CACHE.get(url);if(hit)return Promise.resolve(hit);
 /* la serviciile SPARQL cererea rămâne simplă (fără preflight, ca în unesco.js): browserul trimite propriul User-Agent */
 const host=url.split('/')[2],wm=/(wikipedia|wiktionary|wikisource|wikimedia|wikidata)\.org$/.test(host)&&!/^query/.test(host);
 const run=async()=>{
  for(let i=0;;i++){
   if(alive&&!alive())throw Error('anulat');
   const h=wm?{'Api-User-Agent':enciclo_UA}:{};if(/^query/.test(host))h.Accept='application/sparql-results+json';
   const r=await fetch(url,{headers:h,signal:AbortSignal.timeout(40000)});
   if(r.status===429&&i<2){const w=+r.headers.get('retry-after')||4*(i+1);if(w<=20){await new Promise(ok=>setTimeout(ok,w*1000));continue}}
   if(!r.ok)throw Error(r.status);
   const j=await r.json();if(j.error)throw Error(j.error.code==='ratelimited'?'429':'api');
   enciclo_CACHE.set(url,j);if(enciclo_CACHE.size>40)enciclo_CACHE.delete(enciclo_CACHE.keys().next().value);
   return j}};
 const p=(enciclo_BUSY.get(host)||Promise.resolve()).then(run);
 enciclo_BUSY.set(host,p.then(()=>0,()=>0));
 return p}

/* ---------- imagini de pe Wikimedia Commons, numai cu licență liberă ---------- */
const enciclo_FREE=/^(cc0|cc[ -]zero|public domain|pd\b|cc[ -]by([ -]sa)?($|[ -]\d)|gfdl|fal\b|attribution|no restrictions|ogl|copyrighted free use)/i;
const enciclo_vis=v=>hub_text(String(v).replace(/<([a-z]+)\b[^>]*display:\s*none[^>]*>[\s\S]*?<\/\1>/gi,''));
const enciclo_ml=x=>{const v=x&&x.value;if(!v)return['',''];if(typeof v!=='object')return[String(v),''];const l=v.ro?'ro':v.en?'en':Object.keys(v).filter(k=>k!=='_type')[0];return[String(v[l]||''),l||'']};
async function enciclo_pics(files,alive){
 const need=[...new Set(files)].filter(f=>f&&!enciclo_PIC.has(f));
 for(let i=0;i<need.length;i+=30){
  const part=need.slice(i,i+30),q=(await enciclo_get(enciclo_api('commons.wikimedia.org',{prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:500,iiextmetadatamultilang:1,iiextmetadatafilter:'Artist|Credit|LicenseShortName|ImageDescription',titles:part.map(f=>'File:'+f).join('|')}),alive)).query;
  const from=new Map((q.normalized||[]).map(x=>[x.to,x.from]));
  for(const p of q.pages){
   const f=String(from.get(p.title)||p.title).replace(/^File:/,''),ii=p.imageinfo&&p.imageinfo[0],m=ii&&ii.extmetadata||{},lic=hub_text(enciclo_ml(m.LicenseShortName)[0]),d=enciclo_ml(m.ImageDescription);
   const by=enciclo_cut(enciclo_vis(enciclo_ml(m.Artist)[0])||enciclo_vis(enciclo_ml(m.Credit)[0])||'autor nespecificat',60);
   enciclo_PIC.set(f,ii&&ii.thumburl&&enciclo_FREE.test(lic)?{img:ii.thumburl,page:ii.descriptionurl,cred:'Foto: '+by+' · '+lic+' · Wikimedia Commons',desc:enciclo_cut(hub_text(d[0]),500),dl:d[1]}:null)}}}
/* dacă serverul de imagini refuză, fișele rămân fără imagine */
async function enciclo_illustrate(cards,files,alive){
 try{await enciclo_pics(files,alive)}catch(e){if(e.message==='anulat')throw e}
 cards.forEach((x,i)=>{const p=files[i]&&enciclo_PIC.get(files[i]);if(!p)return;x.img=p.img;x.big=p.img.replace('/500px-','/960px-');x.lic=[x.lic,p.cred].filter(Boolean).join(' · ');
  if(x.href!==p.page)x.actions=(x.actions||[]).concat([['🖼 Pagina imaginii',()=>window.open(p.page,'_blank','noopener')]])});
 return cards}

/* ---------- Azi în istorie ---------- */
/* limbile pentru care Wikimedia are fluxul „on this day” (româna lipsește: se citește pagina zilei) */
const enciclo_OTD=['en','de','fr','sv','pt','ru','es','ar','bs','uk','it','tr','zh','cs'];
const enciclo_TIP={ev:['events','📜','even'],nasc:['births','👶','nast'],dec:['deaths','🕯','dece'],sarb:['holidays','🎉','sarb'],sel:['selected','⭐']};
function enciclo_when(q){
 const now=new Date(),n=norm(q);let day=now.getDate(),mon=now.getMonth()+1,rest=n;
 let m=/(?:^|\s)(\d{1,2})\s*[./]\s*(\d{1,2})(?=\s|$)/.exec(n),k=-1;
 if(m)k=+m[2]-1;else{m=/(?:^|\s)(\d{1,2})\s+([a-z]{3,})/.exec(n);if(m)k=enciclo_LUNI.findIndex(x=>x.startsWith(m[2]))}
 if(m&&k>=0&&k<12&&+m[1]>0&&+m[1]<=new Date(2024,k+1,0).getDate()){day=+m[1];mon=k+1;rest=n.replace(m[0],' ')}
 return{day,mon,words:rest.split(/\s+/).filter(Boolean)}}
async function enciclo_roDay(day,mon,alive){
 const j=await enciclo_get(enciclo_api('ro.wikipedia.org',{action:'parse',page:day+' '+enciclo_LUNI[mon-1],prop:'text',disableeditsection:1,disabletoc:1,redirects:1}),alive);
 const doc=new DOMParser().parseFromString(String(j.parse.text),'text/html'),out={};let sec='';
 doc.querySelectorAll('sup,style,script,figure,table,.gallery,.noprint,.navbox,[style*="hidden"]').forEach(n=>n.remove());
 for(const e of doc.querySelectorAll('h2,li')){
  if(e.tagName==='H2'){sec=norm(e.textContent.trim()).slice(0,4);continue}
  const c=e.cloneNode(true);c.querySelectorAll('ul,ol').forEach(n=>n.remove());
  let text=c.textContent.replace(/\s+/g,' ').trim();
  const up=e.parentElement.closest('li'),y=up&&/^\s*(\d{1,4}( î\.Hr\.)?)/.exec(up.textContent);
  if(y&&!/^\d{1,4}\s*[:–—-]/.test(text))text=y[1]+': '+text;
  if(!text||/^\d{1,4}( î\.Hr\.)?\s*:?$/.test(text))continue;
  const m=/^(\d{1,4}(?:\s*î\.\s?(?:Hr|e\.n)\.)?)\s*[:–—-]\s*(.*)$/.exec(text),a=[...c.querySelectorAll('a[href^="/wiki/"]')].find(a=>!/^\d/.test(a.textContent.trim()));
  (out[sec]=out[sec]||[]).push({y:m?m[1]:'',text:m?m[2]:text,title:a?a.getAttribute('title'):'',name:a?a.textContent.trim():''})}
 return out}
function enciclo_roCard(r,type,date){
 const x={lic:'Wikipedia (română), CC BY-SA 4.0',ic:enciclo_TIP[type][1],href:enciclo_page('ro.wikipedia.org',r.title||date),title:r.title};
 if((type==='nasc'||type==='dec')&&r.name){x.t=r.name;x.s=[r.y,r.text.indexOf(r.name)?r.text:r.text.slice(r.name.length).replace(/^[\s,–:-]+/,'')].filter(Boolean).join(' · ')}
 else if(r.y){x.t=r.y;x.s=r.text}
 else{x.t=enciclo_cut(r.text,70);x.s=r.text.length>70?r.text:''}
 return x}
/* imaginea principală liberă a articolelor românești */
async function enciclo_roFiles(titles,alive){
 const list=[...new Set(titles.filter(Boolean))];if(!list.length)return[];
 const q=(await enciclo_get(enciclo_api('ro.wikipedia.org',{prop:'pageimages',piprop:'name',pilicense:'free',pilimit:50,redirects:1,titles:list.join('|')}),alive)).query;
 const to=new Map((q.normalized||[]).concat(q.redirects||[]).map(x=>[x.from,x.to])),img=new Map(q.pages.map(p=>[p.title,p.pageimage||'']));
 return titles.map(t=>{for(let i=0;i<3&&to.has(t);i++)t=to.get(t);return img.get(t)||''})}
async function enciclo_feed(type,day,mon,L,alive){
 const j=await enciclo_get('https://api.wikimedia.org/feed/v1/wikipedia/'+L+'/onthisday/'+type+'/'+String(mon).padStart(2,'0')+'/'+String(day).padStart(2,'0'),alive);
 const person=type==='births'||type==='deaths';
 return(j[type]||[]).map(e=>{const pg=(e.pages||[])[0]||{},name=pg.titles&&pg.titles.normalized,text=hub_text(e.text),y=e.year!=null?String(e.year):'';
  return{t:person&&name?name:y||enciclo_cut(text,70),s:person&&y?y+' · '+text:y||text.length>70?text:'',d:person?hub_text(pg.extract):'',href:pg.content_urls&&pg.content_urls.desktop.page,
   lic:'Wikipedia ('+enciclo_limba(L)+'), CC BY-SA 4.0',f:enciclo_file(pg.thumbnail&&pg.thumbnail.source)}})}
function enciclo_otd(type){return async({q,page,alive})=>{
 const{day,mon,words}=enciclo_when(q),date=day+' '+enciclo_LUNI[mon-1];
 let L=UL==='ro'?(type==='sel'?'en':'ro'):enciclo_OTD.includes(UL)?UL:'en',list=[];
 if(L==='ro'){try{list=((await enciclo_roDay(day,mon,alive))[enciclo_TIP[type][2]]||[]).map(r=>enciclo_roCard(r,type,date))}catch(e){if(/^(429|anulat)$/.test(e.message))throw e}
  if(!list.length)L='en'}
 if(L!=='ro')list=await enciclo_feed(enciclo_TIP[type][0],day,mon,L,alive);
 if(words.length)list=list.filter(x=>{const h=norm(x.t+' '+(x.s||''));return words.every(w=>h.includes(w))});
 const part=list.slice(page*24,page*24+24);let files=part.map(x=>x.f);
 if(L==='ro')try{files=await enciclo_roFiles(part.map(x=>x.title),alive)}catch(e){if(e.message==='anulat')throw e;files=[]}
 return{items:await enciclo_illustrate(part,files,alive),more:list.length>page*24+24,note:'📅 '+date+', în '+enciclo_limba(L)+(L!=='ro'&&UL==='ro'?(type==='sel'?' (selecția nu există în română)':' (în română nu am găsit)'):'')}}}

/* ---------- imaginea și articolul zilei ---------- */
async function enciclo_potd(dates,alive){
 const q=(await enciclo_get(enciclo_api('commons.wikimedia.org',{prop:'images',imlimit:'max',titles:dates.map(d=>'Template:Potd/'+enciclo_iso(d)).join('|')}),alive)).query;
 const first=new Map(q.pages.map(p=>[p.title,p.images&&p.images[0]&&p.images[0].title.slice(5)]));
 const files=dates.map(d=>first.get('Template:Potd/'+enciclo_iso(d))||'');
 await enciclo_pics(files,alive);
 return dates.map((d,i)=>{const p=enciclo_PIC.get(files[i]);return p?{t:enciclo_ziua(d),s:p.desc+(p.dl==='en'?' (descriere în engleză)':''),img:p.img,big:p.img.replace('/500px-','/960px-'),href:p.page,hrefText:'🖼 Pagina pe Commons',lic:p.cred}:null}).filter(Boolean)}
const enciclo_potdDays=async({page,alive})=>{const n=new Date();return{items:await enciclo_potd(Array.from({length:12},(_,i)=>new Date(n.getFullYear(),n.getMonth(),n.getDate()-page*12-i)),alive),more:page<30}};
const enciclo_potdYears=async({page,alive})=>{const n=new Date(),dates=[];
 for(let y=n.getFullYear()-1-page*8;dates.length<8&&y>2004;y--)dates.push(new Date(y,n.getMonth(),n.getDate()));
 return{items:await enciclo_potd(dates,alive),more:n.getFullYear()-1-(page+1)*8>2004,note:'Imaginea zilei din '+n.getDate()+' '+enciclo_LUNI[n.getMonth()]+', în anii trecuți.'}};
let enciclo_seq=0;
async function enciclo_quality({alive}){
 const q=(await enciclo_get(enciclo_api('ro.wikipedia.org',{generator:'search',gsrsearch:'incategory:"Articole de calitate"',gsrsort:'random',gsrlimit:12,prop:'extracts|pageimages',exintro:1,explaintext:1,exsentences:2,exlimit:'max',piprop:'name',pilicense:'free',pilimit:50,requestid:++enciclo_seq}),alive)).query||{};
 const pages=(q.pages||[]).sort((a,b)=>a.index-b.index),cards=pages.map(p=>({t:p.title,s:p.extract||'',href:enciclo_page('ro.wikipedia.org',p.title),lic:'Wikipedia (română), CC BY-SA 4.0',ic:'⭐'}));
 return{items:await enciclo_illustrate(cards,pages.map(p=>p.pageimage||''),alive),more:true,note:'Articole de calitate din Wikipedia în română, la întâmplare.'}}
const enciclo_TFA=['bg','bn','bs','cs','de','el','en','fa','he','hu','it','ja','la','no','sv','tr','vi','zh'];
async function enciclo_tfa({page,alive}){
 const L=enciclo_TFA.includes(UL)?UL:'en',out=[],files=[],n=new Date();
 for(let i=page*3;i<page*3+3;i++){const d=new Date(n.getFullYear(),n.getMonth(),n.getDate()-i);
  const a=(await enciclo_get('https://api.wikimedia.org/feed/v1/wikipedia/'+L+'/featured/'+enciclo_iso(d).replace(/-/g,'/'),alive)).tfa;if(!a)continue;
  out.push({t:a.titles.normalized,s:enciclo_ziua(d)+(a.description?' · '+a.description:''),d:hub_text(a.extract),href:a.content_urls.desktop.page,lic:'Wikipedia ('+enciclo_limba(L)+'), CC BY-SA 4.0',ic:'📰'});files.push(enciclo_file(a.thumbnail&&a.thumbnail.source))}
 return{items:await enciclo_illustrate(out,files,alive),more:page<10,note:'Articolul zilei din Wikipedia în '+enciclo_limba(L)+(UL==='ro'?' (în română nu există această rubrică).':'.')}}

/* ---------- Premiile Nobel (api.nobelprize.org, CC0) ---------- */
const enciclo_NOB={phy:['⚛','Fizică','Physics'],che:['🧪','Chimie','Chemistry'],med:['⚕','Medicină','Physiology or Medicine'],lit:['📖','Literatură','Literature'],pea:['🕊','Pace','Peace'],eco:['📈','Economie','Economic Sciences']};
const enciclo_NRO={};for(const k in enciclo_NOB)enciclo_NRO[enciclo_NOB[k][2]]=enciclo_NOB[k][1];
function enciclo_laureate(o){
 const l=o.l,org=!!l.orgName,b=(org?l.founded:l.birth)||{},pl=b.place||{},c=pl.cityNow||{},loc=pl.locationString&&pl.locationString.en,dd=l.death&&l.death.date;
 return{t:((l.knownName||l.orgName||l.fullName)||{}).en||'?',s:o.pr.map(p=>p.awardYear+' · '+(enciclo_NRO[p.category.en]||p.category.en)).join(', '),
  d:o.pr.map(p=>p.motivation&&'Motivația din '+p.awardYear+' (în engleză): '+p.motivation.en).concat(b.date&&(org?'Fondare: ':'Naștere: ')+enciclo_data(b.date)+(loc?', '+loc:''),dd&&'Deces: '+enciclo_data(dd)).filter(Boolean).join('\n'),
  href:'https://www.nobelprize.org/laureate/'+l.id,hrefText:'🏅 nobelprize.org',lic:'Date: api.nobelprize.org (CC0)',ic:'🏅',la:c.latitude,lo:c.longitude}}
function enciclo_nobel(params,sort){return async({q,page,alive})=>{
 const p=Object.assign({limit:1100},params());
 if(q){if(/^(19|20)\d\d$/.test(q)){p.nobelPrizeYear=q;delete p.yearTo}else p.name=q}
 const j=await enciclo_get('https://api.nobelprize.org/2.1/laureates?'+enciclo_qs(p),alive);
 const cat=p.nobelPrizeCategory&&enciclo_NOB[p.nobelPrizeCategory][2],from=+p.nobelPrizeYear||0,to=+p.yearTo||from||9999,list=[];
 for(const l of j.laureates||[]){const pr=(l.nobelPrizes||[]).filter(x=>(!cat||x.category.en===cat)&&+x.awardYear>=from&&+x.awardYear<=to);if(pr.length)list.push({l,pr,y:+pr[pr.length-1].awardYear})}
 list.sort(sort||((a,b)=>b.y-a.y));
 const part=list.slice(page*24,page*24+24),cards=part.map(enciclo_laureate),ids=part.map(o=>o.l.wikidata&&o.l.wikidata.id);
 let wd=new Map();
 if(ids.some(Boolean))try{const r=(await enciclo_get(enciclo_api('www.wikidata.org',{prop:'pageimages|entityterms',piprop:'name',pilicense:'free',pilimit:50,wbetterms:'description',wbetlanguage:'ro',titles:ids.filter(Boolean).join('|')}),alive)).query;wd=new Map(r.pages.map(x=>[x.title,x]))}catch(e){if(e.message==='anulat')throw e}
 const files=ids.map((id,i)=>{const w=wd.get(id)||{},d=w.entityterms&&w.entityterms.description;if(d&&d[0])cards[i].s+=' · '+d[0];return w.pageimage||''});
 return{items:await enciclo_illustrate(cards,files,alive),more:list.length>page*24+24}}}
/* născuți în luna curentă: întâi cei de azi, apoi zilele următoare */
const enciclo_soon=o=>{const d=+((o.l.birth||{}).date||'').slice(8);return d?(d-new Date().getDate()+31)%31:99};

/* ---------- Wikidata (CC0): invenții, descoperiri, personalități ---------- */
const enciclo_PFX='PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/> PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> ';
/* query.wikidata.org e scos din uz în 2027: query-next (QLever) e rezerva; o limită de cereri nu se ocolește */
async function enciclo_sparql(q,alive){let err;
 for(const ep of['https://query.wikidata.org/sparql','https://query-next.wikidata.org/sparql'])
  try{const text=ep.indexOf('next')<0?q:q.replace(/hint:\w+ hint:\w+ ("None"|true)\./g,'');return(await enciclo_get(ep+'?format=json&query='+encodeURIComponent(enciclo_PFX+text),alive)).results.bindings}
  catch(e){if(/^(403|429|anulat)$/.test(e.message))throw e;err=e}
 throw err}
const enciclo_qid=b=>(/Q\d+$/.exec(b&&b.value||'')||[''])[0];
/* nume, descriere, imagine, articol, ani și loc pentru o listă de elemente */
async function enciclo_details(ids,alive){
 const out=new Map();if(!ids.length)return out;
 const lab=(s,v,p,l)=>'OPTIONAL{'+s+' '+p+' ?'+v+' FILTER(LANG(?'+v+')="'+l+'")}',wiki=(v,l)=>'OPTIONAL{?'+v+' schema:about ?i; schema:isPartOf <https://'+l+'.wikipedia.org/>}';
 const rows=await enciclo_sparql('SELECT ?i (SAMPLE(?p18) AS ?img) (SAMPLE(?lr) AS ?ro) (SAMPLE(?lm) AS ?mul) (SAMPLE(?le) AS ?en) (SAMPLE(?dr) AS ?dro) (SAMPLE(?de) AS ?den) (SAMPLE(?wr) AS ?wro) (SAMPLE(?we) AS ?wen) (MIN(?b) AS ?born) (MIN(?x) AS ?died) (SAMPLE(?c) AS ?coord) (GROUP_CONCAT(DISTINCT ?who;separator=", ") AS ?by) WHERE{VALUES ?i{'+ids.map(i=>'wd:'+i).join(' ')+'} OPTIONAL{?i wdt:P18 ?p18}'+
  lab('?i','lr','rdfs:label','ro')+lab('?i','lm','rdfs:label','mul')+lab('?i','le','rdfs:label','en')+lab('?i','dr','schema:description','ro')+lab('?i','de','schema:description','en')+wiki('wr','ro')+wiki('we','en')+
  'OPTIONAL{?i wdt:P569 ?b}OPTIONAL{?i wdt:P570 ?x}OPTIONAL{?i wdt:P19/wdt:P625 ?c}OPTIONAL{?i wdt:P61 ?h. '+lab('?h','hr','rdfs:label','ro')+lab('?h','hm','rdfs:label','mul')+lab('?h','he','rdfs:label','en')+' BIND(COALESCE(?hr,?hm,?he) AS ?who)}} GROUP BY ?i',alive);
 for(const r of rows){const v=k=>r[k]&&r[k].value||'',pt=/^Point\((-?[\d.]+) (-?[\d.]+)\)/.exec(v('coord'));
  out.set(enciclo_qid(r.i),{name:v('ro')||v('mul')||v('en'),desc:v('dro')||v('den'),url:v('wro')||v('wen'),ro:!!v('wro'),file:enciclo_file(v('img')),born:enciclo_an(v('born')),died:enciclo_an(v('died')),la:pt?pt[2]:null,lo:pt?pt[1]:null,by:v('by')})}
 return out}
async function enciclo_items(ids,alive,extra){
 const m=await enciclo_details(ids,alive),cards=ids.map(id=>{const d=m.get(id)||{};
  return Object.assign({t:enciclo_cap(d.name||id),href:d.url||'https://www.wikidata.org/wiki/'+id,hrefText:d.url?'📖 Wikipedia ('+(d.ro?'română':'engleză')+')':'Wikidata',lic:'Wikidata (CC0)',la:d.la,lo:d.lo},extra(d,id))});
 return enciclo_illustrate(cards,ids.map(id=>(m.get(id)||{}).file),alive)}
function enciclo_inv(where,order){return async({page,alive})=>{
 const rows=await enciclo_sparql('SELECT ?i (MIN(?x) AS ?d) (MAX(?s) AS ?sl) WHERE{'+where+' MINUS{?i wdt:P31 wd:Q3863}} GROUP BY ?i ORDER BY '+(order||'DESC(?sl)')+' LIMIT 120',alive);
 const part=rows.slice(page*24,page*24+24),date=new Map(part.map(r=>[enciclo_qid(r.i),enciclo_an(r.d&&r.d.value)]));
 return{items:await enciclo_items([...date.keys()],alive,(d,id)=>({s:[date.get(id),d.desc].filter(Boolean).join(' · '),d:d.by?'Descoperitor sau inventator: '+d.by:'',ic:'💡'})),more:rows.length>page*24+24}}}
const enciclo_dt=y=>'"'+y+'-01-01T00:00:00Z"^^xsd:dateTime';
const enciclo_between=(a,b)=>'?i wdt:P61 []; wdt:P575 ?x. FILTER('+(a?'?x>='+enciclo_dt(a)+'&&':'')+'?x<'+enciclo_dt(b)+') ?i wikibase:sitelinks ?s. FILTER(?s>'+(a<2000?25:12)+')';
const enciclo_RO='Q218|Q203493|Q171393|Q10957559|Q958291';
/* ultima valoare: de la câte articole în Wikipedii în sus se caută în lista mondială */
const enciclo_PRO=[['scr','✍','Scriitori','Q36180|Q6625963|Q214917|Q15949613|Q4853732',50],['poe','🖋','Poeți','Q49757',50],['pic','🎨','Pictori','Q1028181',50],['scu','🗿','Sculptori','Q1281618',30],['muz','🎼','Compozitori și muzicieni','Q36834|Q639669',60],['mat','➗','Matematicieni','Q170790',40],['fiz','🔭','Fizicieni și astronomi','Q169470|Q11063',40],['med','⚕','Medici și biologi','Q39631|Q864503',40],['ing','⚙','Ingineri și inventatori','Q81096|Q205375',40],['arh','🏛','Arhitecți','Q42973',30],['fil','📜','Filosofi și istorici','Q4964182|Q201788',60],['act','🎭','Actori și regizori','Q33999|Q2526255',60],['spo','⚽','Sportivi','Q937857|Q16947675|Q10833314|Q11513337',50],['exp','🧭','Exploratori și aviatori','Q11900058|Q2095549|Q11631',30]];
const enciclo_vals=l=>l.split('|').map(x=>'wd:'+x).join(' ');
const enciclo_life=d=>({s:[d.born||d.died?(d.born||'?')+'–'+d.died:'',d.desc].filter(Boolean).join(' · '),d:d.la?'Pe hartă: locul nașterii.':'',ic:'👤'});
/* fără căutare: cei mai cunoscuți (după numărul de articole în Wikipedii); cu nume: motorul de căutare Wikidata */
function enciclo_people(prof,ro,min){return async({q,page,alive})=>{
 if(q){const any=(p,l)=>'haswbstatement:'+l.split('|').map(x=>p+'='+x).join('|');
  const s=['haswbstatement:P31=Q5',any('P106',prof),ro?any('P27',enciclo_RO):'','-haswbstatement:P106=Q488111',q.replace(/["\\:()|!*~^-]/g,' ')].filter(Boolean).join(' ');
  const j=await enciclo_get(enciclo_api('www.wikidata.org',{list:'search',srsearch:s,srlimit:24,sroffset:page*24,srprop:''}),alive);
  return{items:await enciclo_items(j.query.search.map(r=>r.title),alive,enciclo_life),more:!!j.continue}}
 /* în lista mondială „scriitor” e prea larg (oricine a publicat): rămân romancieri, dramaturgi, povestitori */
 const p='VALUES ?p{'+enciclo_vals(ro?prof:prof.replace('Q36180|',''))+'} ?i wdt:P106 ?p; wdt:P31 wd:Q5';
 const where=ro?'VALUES ?n{'+enciclo_vals(enciclo_RO)+'} ?i wdt:P27 ?n. '+p+'; wikibase:sitelinks ?s.':'hint:Query hint:optimizer "None". ?i wikibase:sitelinks ?s. hint:Prior hint:rangeSafe true. FILTER(?s>'+min+') '+p+'.';
 const rows=await enciclo_sparql('SELECT ?i (MAX(?s) AS ?sl) WHERE{'+where+' MINUS{?i wdt:P106 wd:Q488111}} GROUP BY ?i ORDER BY DESC(?sl) LIMIT 240',alive);
 return{items:await enciclo_items(rows.slice(page*24,page*24+24).map(r=>enciclo_qid(r.i)),alive,enciclo_life),more:rows.length>page*24+24}}}
async function enciclo_near({page,alive}){
 const p=placeNow();if(!p||!Number.isFinite(+p.la))return{items:[],note:'Alege întâi un loc: o cameră sau un punct de pe hartă.'};
 const rows=await enciclo_sparql('SELECT ?i (MAX(?s) AS ?sl) WHERE{SERVICE wikibase:around{?pl wdt:P625 ?c. bd:serviceParam wikibase:center "Point('+(+p.lo).toFixed(2)+' '+(+p.la).toFixed(2)+')"^^geo:wktLiteral. bd:serviceParam wikibase:radius "25".} ?i wdt:P19 ?pl; wdt:P31 wd:Q5; wikibase:sitelinks ?s. FILTER(?s>10) MINUS{?i wdt:P106 wd:Q488111}} GROUP BY ?i ORDER BY DESC(?sl) LIMIT 120',alive);
 return{items:await enciclo_items(rows.slice(page*24,page*24+24).map(r=>enciclo_qid(r.i)),alive,d=>({s:[d.born||d.died?(d.born||'?')+'–'+d.died:'',d.desc].filter(Boolean).join(' · '),ic:'👤'})),more:rows.length>page*24+24,
  note:'📍 Născuți în raza de 25 km de '+p.n+'. Poziția (rotunjită la circa 1 km) se trimite la Wikidata.'}}

/* ---------- dicționar ---------- */
function enciclo_sect(text,lang){const a=String(text).split(/^== ?([^=\n]+?) ?==$/m);
 for(let i=1;i<a.length;i+=2)if(norm(a[i].trim())===lang)return a[i+1].replace(/^=+ ?(.*?) ?=+$/gm,'— $1 —').replace(/— (Traduceri|Referințe|Anagrame) —[^—]*/g,'').replace(/^(Audio|SAMPA):.*$/gm,'').replace(/— [^—\n]+ —\s*(?=— |$)/g,'').replace(/\n{3,}/g,'\n\n').trim();
 return''}
async function enciclo_wikt(word,alive){
 const p=(await enciclo_get(enciclo_api('ro.wiktionary.org',{prop:'extracts',explaintext:1,redirects:1,titles:word}),alive)).query.pages[0];
 const x=p&&p.extract?enciclo_sect(p.extract,'romana'):'';return x?{t:p.title,x}:null}
/* titluri care diferă de cuvânt numai prin diacritice („tara” → „țară”) */
async function enciclo_dia(q,alive){
 const x=enciclo_rx(q);if(!x)return[];
 try{const j=await enciclo_get(enciclo_api('ro.wiktionary.org',{list:'search',srsearch:'intitle:/^'+x+'/i',srnamespace:0,srlimit:20,srprop:''}),alive);return j.query.search.map(r=>r.title).filter(t=>t!==q&&norm(t)===norm(q))}
 catch(e){if(e.message==='anulat')throw e;return[]}}
/* butonul „Definiția” adaugă textul în fișa deschisă */
function enciclo_show(e,job){const box=e.target.closest('.hub-detail');if(!box||box.querySelector('.enciclo-def'))return;
 const p=el('p',{className:'enciclo-def',textContent:'Încarc…'});box.append(p);
 job().then(t=>{p.textContent=t||'Nu am găsit o definiție.'},()=>{p.textContent='Nu am putut încărca acum; închide fișa și încearcă din nou.'})}
const enciclo_word=w=>({t:w,ic:'🔤',href:enciclo_page('ro.wiktionary.org',w),hrefText:'📖 Wikționar',lic:'Wikționar, CC BY-SA 4.0',actions:[['📖 Definiția',e=>enciclo_show(e,async()=>{const r=await enciclo_wikt(w);return r&&enciclo_cut(r.x,3000)})]]});
async function enciclo_dictRo({q,alive}){
 if(!q)return{items:['dor','doină','mărțișor','sânziană','omenie','zare','colind','ie'].map(enciclo_word),note:'Scrie un cuvânt românesc și apasă „Caută”. Mai jos, câteva cuvinte frumoase.'};
 let r=await enciclo_wikt(q,alive);if(!r&&q!==q.toLowerCase())r=await enciclo_wikt(q.toLowerCase(),alive);
 const dia=await enciclo_dia(q,alive);if(!r&&dia.length)r=await enciclo_wikt(dia[0],alive);
 const cards=r?[{t:r.t,s:enciclo_cut(r.x.replace(/— (Etimologie|Pronunție) —[^—]*/g,'').replace(/— [^—\n]+ —/g,' ').replace(/\s+/g,' ').trim(),200),d:enciclo_cut(r.x,4000),href:enciclo_page('ro.wiktionary.org',r.t),hrefText:'📖 Wikționar',lic:'Wikționar, CC BY-SA 4.0',ic:'📖'}]:[];
 const j=await enciclo_get(enciclo_api('ro.wiktionary.org',{list:'prefixsearch',pssearch:q,pslimit:12,psnamespace:0}),alive);
 for(const t of new Set(dia.concat(j.query.prefixsearch.map(x=>x.title))))if(!r||t!==r.t)cards.push(enciclo_word(t));
 return{items:cards,note:r||!cards.length?'':'Nu am găsit „'+q+'” cu definiție în română; cuvinte apropiate:'}}
/* Wiktionary în engleză: definiții pentru cuvinte din orice limbă */
async function enciclo_def(word,alive){try{return await enciclo_get('https://en.wiktionary.org/api/rest_v1/page/definition/'+encodeURIComponent(word.replace(/ /g,'_')),alive)}catch(e){if(e.message==='404')return{};throw e}}
/* etichetele din rândul textului se scot fără spațiu în loc („cuvânt ,”) */
const enciclo_senses=e=>(e.definitions||[]).map(d=>hub_text(String(d.definition||'').replace(/<(style|script)[\s\S]*?<\/\1>/gi,'').replace(/<(?!\/?(li|ol|ul|br|div|p|dl|dd|dt|table|tr|td)\b)[^>]*>/gi,''))).filter(Boolean);
function enciclo_dictEn(key,examples){return async({q,alive})=>{
 const href=w=>'https://en.wiktionary.org/wiki/'+encodeURIComponent(w.replace(/ /g,'_')),lic='Wiktionary (engleză), CC BY-SA 4.0';
 const lang=(k,e)=>k==='other'?e.language:enciclo_limba(k);
 if(!q)return{note:'Scrie un cuvânt și apasă „Caută”; definițiile sunt în engleză.',items:examples.map(w=>({t:w,ic:'📘',href:href(w),lic,actions:[['📖 Definiția',ev=>enciclo_show(ev,async()=>{const j=await enciclo_def(w);
   return enciclo_cut(Object.keys(j).filter(k=>!key||k===key).map(k=>j[k].map(e=>(key?'':lang(k,e)+' · ')+e.partOfSpeech+': '+enciclo_senses(e).slice(0,5).join('; ')).join('\n')).join('\n\n'),3000)})]]}))};
 let w=q,j=await enciclo_def(w,alive);if(!Object.keys(j).length&&w!==w.toLowerCase()){w=w.toLowerCase();j=await enciclo_def(w,alive)}
 if(key==='ro'&&!j.ro){const d=await enciclo_dia(q,alive);if(d.length){w=d[0];j=await enciclo_def(w,alive)}}
 const cards=[];
 for(const k in j)if(!key||k===key)for(const e of j[k]){const s=enciclo_senses(e);
  if(s.length)cards.push({t:w+' · '+(key?'':lang(k,e)+', ')+e.partOfSpeech,s:enciclo_cut(s.join('; '),200),d:s.map((x,i)=>(i+1)+'. '+x).join('\n'),href:href(w),lic,ic:'📘'})}
 return{items:cards,note:cards.length?'Definițiile sunt în engleză.':''}}}
const enciclo_VOC=[['rand','🎲','La întâmplare','Substantive în română',1],['vechi','🕰','Cuvinte învechite','Cuvinte învechite în română'],['reg','🗺','Regionalisme','Regionalisme în română',1],['pla','🌿','Plante','Plante în română',1],['mam','🐾','Animale','Mamifere în română'],['emo','🙂','Emoții','Emoții în română'],['exp','💬','Expresii','Expresii în română']];
function enciclo_voc(cat,random){return async({page,alive})=>{
 const base={list:'categorymembers',cmtitle:'Categorie:'+cat,cmnamespace:0,cmlimit:random?18:500},get=async p=>(await enciclo_get(enciclo_api('ro.wiktionary.org',p),alive)).query.categorymembers;
 let list;
 if(random){const a='abcdefghilmnoprstuvz';list=await get(Object.assign({cmstartsortkeyprefix:a[Math.random()*a.length|0]+'aeiou'[Math.random()*5|0]},base));if(list.length<6)list=await get(base)}
 else list=await get(base);
 return{items:(random?list:list.slice(page*24,page*24+24)).map(x=>enciclo_word(x.title)),more:!!random||list.length>page*24+24,note:'Din Wikționar, categoria „'+cat+'”. Apasă un cuvânt, apoi „Definiția”.'}}}

/* ---------- literatură din domeniul public (Wikisource): numai fragmente scurte și legături ---------- */
const enciclo_POE=[['emi','Mihai Eminescu'],['cos','George Coșbuc'],['ale','Vasile Alecsandri'],['top','George Topîrceanu'],['min','Ion Minulescu'],['gog','Octavian Goga'],['mac','Alexandru Macedonski'],['pil','Ion Pillat'],['fab','Fabule'],['doi','Doine'],['col','Colinde']];
const enciclo_PRZ=[['cre','Ion Creangă'],['isp','Petre Ispirescu'],['car','Ion Luca Caragiale'],['sla','Ioan Slavici'],['neg','Constantin Negruzzi'],['bas','Basme'],['bap','Basme populare'],['nuv','Nuvele'],['sch','Schițe'],['leg','Legende']];
/* fragmentul fără antetul paginii (titlu, autor și un număr lipit de text) */
const enciclo_snip=(t,a)=>{let s=hub_text(t).replace(/^[\s\S]{0,300}\d{3,}(?=[A-ZĂÂÎȘȚ])/,'');if(s.startsWith(a))s=s.slice(a.length).trim();return enciclo_cut(s,160)};
function enciclo_ws(cat){return async({q,page,alive})=>{
 const find=s=>enciclo_get(enciclo_api('ro.wikisource.org',{list:'search',srsearch:'incategory:"'+cat+'" -incategory:"Opera poate fi publicată începând cu anul 2027"'+s,srnamespace:0,srlimit:12,sroffset:page*12,srprop:'snippet'}),alive);
 let j=await find(q?' '+q.replace(/["\\:]/g,' '):'');
 if(!j.query.search.length&&enciclo_rx(q))j=await find(' intitle:/'+enciclo_rx(q)+'/i');
 return{items:j.query.search.map(r=>({t:r.title,s:enciclo_snip(r.snippet,cat),href:enciclo_page('ro.wikisource.org',r.title),hrefText:'✒ Citește pe Wikisource',lic:'Wikisource, CC BY-SA 4.0',ic:'✒'})),more:!!j.continue,note:'Numai fragmente scurte; textul întreg se citește pe Wikisource.'}}}
const enciclo_WS=list=>list.map(([id,n])=>({id,n,ph:'Caută în '+n,load:enciclo_ws(n)}));

/* ---------- Open Library (date de catalog deschise) ---------- */
const enciclo_OL=[['vechi','📖','Citibile liber (vechi)','ebook_access:public first_publish_year:[* TO 1900]'],['bas','✨','Povești și basme','subject_key:fairy_tales'],['cop','🧸','Pentru copii','subject_key:juvenile_literature first_publish_year:[* TO 1975]'],['poe','🌹','Poezie','subject_key:poetry'],['mit','🏺','Mitologie','subject_key:mythology'],['ist','🏛','Istorie antică','subject_key:ancient_history -subject_key:fiction'],['fiz','⚛','Fizică','subject_key:physics -subject_key:fiction'],['mat','➗','Matematică','subject_key:mathematics -subject_key:fiction'],['sf','🚀','Science fiction','subject_key:science_fiction first_publish_year:[* TO 1975]'],['fan','🐉','Fantastic','subject_key:fantasy first_publish_year:[* TO 1975]'],['fil','💭','Filosofie','subject_key:philosophy'],['rom','📚','Cu ediții în română','language:rum']];
function enciclo_ol(filter){return async({q,page,alive})=>{
 const s=filter+' -subject:erotica'+(q?' '+q.replace(/["():\[\]{}\\^~*?!+&|\/]/g,' '):'');
 const j=await enciclo_get('https://openlibrary.org/search.json?q='+encodeURIComponent(s)+'&sort=editions&limit=24&offset='+page*24+'&fields=key,title,author_name,first_publish_year,edition_count,ebook_access',alive);
 return{items:(j.docs||[]).filter(d=>!/\b(erotic\w*|porn\w*|sex|kamasutra)\b/i.test(d.title||'')).map(d=>({t:d.title,s:[(d.author_name||[]).slice(0,2).join(', '),d.first_publish_year,d.edition_count&&d.edition_count+' ediții'].filter(Boolean).join(' · '),
  d:d.ebook_access==='public'&&d.first_publish_year<1930?'Are text scanat care se poate citi liber (vezi pagina de pe Open Library).':'',href:'https://openlibrary.org'+d.key,hrefText:'📕 Open Library',lic:'Open Library (date deschise)',ic:'📕'})),more:j.numFound>page*24+24}}}

function mod_enciclo(){start();
 const now=new Date().getFullYear(),dec=[];for(let y=Math.floor(now/10)*10;y>=1900;y-=10)dec.push({id:'d'+y,n:Math.max(y,1901)+'–'+Math.min(y+9,now),load:enciclo_nobel(()=>({nobelPrizeYear:y,yearTo:y+9}))});
 const people=ro=>enciclo_PRO.map(([id,ic,n,p,min])=>({id,ic,n,ph:'Caută după nume',load:enciclo_people(p,ro,min)}));
 const inv=(id,n,w,o)=>({id,n,load:enciclo_inv(w,o)});
 panel('📚 Enciclopedia',hub({key:'ubq_enciclo',layer:()=>xL,intro:'Istorie, Premiile Nobel, invenții, personalități, dicționar, literatură și cărți din surse deschise. Nimic nu se încarcă până nu deschizi rubrica.',
 cats:[
  {id:'azi',ic:'📅',n:'Azi în istorie',subs:[['ev','Evenimente'],['nasc','Nașteri'],['dec','Decese'],['sarb','Sărbători'],['sel',UL==='ro'?'Alese (engleză)':'Alese']].map(([id,n])=>({id,ic:enciclo_TIP[id][1],n,ph:'Altă zi (ex.: 1.12) sau un cuvânt',load:enciclo_otd(id)}))},
  {id:'zi',ic:'🌟',n:'Imaginea și articolul zilei',subs:[{id:'img',n:'Imaginea zilei',load:enciclo_potdDays},{id:'ani',n:'Azi, în alți ani',load:enciclo_potdYears},{id:'calit',n:'Articole de calitate',load:enciclo_quality},{id:'tfa',n:'Articolul zilei (engleză)',load:enciclo_tfa}]},
  {id:'nobel',ic:'🏅',n:'Premiile Nobel',subs:Object.keys(enciclo_NOB).map(k=>({id:k,ic:enciclo_NOB[k][0],n:enciclo_NOB[k][1],ph:'Nume sau an (ex.: Curie, 1986)',load:enciclo_nobel(()=>({nobelPrizeCategory:k}))})).concat([
    {id:'ro',n:'Născuți în România',load:enciclo_nobel(()=>({birthCountry:'Romania'}))},{id:'fem',n:'Femei laureate',ph:'Nume sau an',load:enciclo_nobel(()=>({gender:'female'}))},
    {id:'luna',n:'Născuți în luna aceasta',load:enciclo_nobel(()=>({birthDate:'-'+String(new Date().getMonth()+1).padStart(2,'0')+'-'}),(a,b)=>enciclo_soon(a)-enciclo_soon(b)||b.y-a.y)}])},
  {id:'dec',ic:'🗓',n:'Nobel pe decenii',subs:dec},
  {id:'inv',ic:'💡',n:'Invenții și descoperiri',subs:[inv('ant','Antichitate și Ev Mediu',enciclo_between(0,1500)),inv('s16','1500–1699',enciclo_between(1500,1700)),inv('s18','Secolul al XVIII-lea',enciclo_between(1700,1800)),
    inv('s19a','1800–1849',enciclo_between(1800,1850)),inv('s19b','1850–1899',enciclo_between(1850,1900)),inv('s20a','1900–1949',enciclo_between(1900,1950)),inv('s20b','1950–1999',enciclo_between(1950,2000)),inv('s21','De la 2000',enciclo_between(2000,2100)),
    inv('elem','Elemente chimice','?i wdt:P31 wd:Q11344; wdt:P575 ?x; wikibase:sitelinks ?s. FILTER(isLiteral(?x))','ASC(?d)'),
    inv('ro','Ale românilor','?i wdt:P61 ?h. ?h wdt:P27 ?n. VALUES ?n{'+enciclo_RO.split('|').map(x=>'wd:'+x).join(' ')+'} ?i wikibase:sitelinks ?s. OPTIONAL{?i wdt:P575 ?x}'),
    inv('fem','Ale femeilor','?i wdt:P61 ?h. ?h wdt:P21 wd:Q6581072. ?i wikibase:sitelinks ?s. FILTER(?s>15) OPTIONAL{?i wdt:P575 ?x}')]},
  {id:'ro',ic:'🇷🇴',n:'Români de seamă',subs:people(true)},
  {id:'lume',ic:'🌍',n:'Personalități din lume',subs:people(false).concat([{id:'aproape',ic:'📍',n:'Născuți lângă locul ales',load:enciclo_near}])},
  {id:'dic',ic:'📖',n:'Dicționar',subs:[{id:'ro',n:'Română',ph:'Cuvânt în română',load:enciclo_dictRo},{id:'en',n:'Engleză',ph:'Cuvânt în engleză',load:enciclo_dictEn('en',['serendipity','petrichor','ephemeral','solstice','aurora','library'])},
    {id:'roen',n:'Română → engleză',ph:'Cuvânt în română',load:enciclo_dictEn('ro',['dor','zare','mărțișor','doină','omenie','colind'])},{id:'toate',n:'Toate limbile',ph:'Un cuvânt în orice limbă',load:enciclo_dictEn('',['mama','pace','luna','carte','sol'])}]
    .concat(enciclo_VOC.map(([id,ic,n,cat,r])=>({id,ic,n,load:enciclo_voc(cat,r)})))},
  {id:'poezie',ic:'✒',n:'Poezie liberă',subs:enciclo_WS(enciclo_POE)},
  {id:'proza',ic:'📜',n:'Proză și povești',subs:enciclo_WS(enciclo_PRZ)},
  {id:'ol',ic:'📕',n:'Open Library',subs:enciclo_OL.map(([id,ic,n,f])=>({id,ic,n,ph:'Titlu sau autor',load:enciclo_ol(f)}))}],
 foot:[hub_link('Wikipedia','https://ro.wikipedia.org/',''),hub_link('Wikidata (CC0)','https://www.wikidata.org/',''),hub_link('Wikimedia Commons','https://commons.wikimedia.org/',''),
  hub_link('Nobel Prize API (CC0)','https://www.nobelprize.org/about/developer-zone-2/',''),hub_link('Wikționar','https://ro.wiktionary.org/',''),hub_link('Wiktionary','https://en.wiktionary.org/',''),
  hub_link('Wikisource','https://ro.wikisource.org/',''),hub_link('Open Library','https://openlibrary.org/',''),el('small',{textContent:'Texte Wikimedia: CC BY-SA 4.0. Fără afiliere cu Fundația Nobel.'})]}))}
