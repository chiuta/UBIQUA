/* SPDX-License-Identifier: Apache-2.0
   ⏳ Mașina timpului: fotografii de altădată din Wikimedia Commons (numai licențe libere, pe fișier), colecții Library of Congress
   fără restricții cunoscute, înregistrări de dinainte de 1923 (National Jukebox) și ziare germane de până în 1899
   (Deutsche Digitale Bibliothek). Fără chei. Nimic nu se încarcă până nu se deschide rubrica. */
const timp_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
const timp_BUC={la:44.4325,lo:26.1039,n:'București'};
const timp_CACHE=new Map();
let timp_locAt=0,timp_cmAt=0;

/* cererile către aceeași sursă se răresc: Commons la 1,2 s, Library of Congress la 3,2 s */
async function timp_get(u,opt,gap){
 const hit=timp_CACHE.get(u);if(hit&&Date.now()-hit.at<9e5)return hit.v;
 if(gap){const loc=gap>2000,now=Date.now(),at=Math.max(now,(loc?timp_locAt:timp_cmAt)+gap);if(loc)timp_locAt=at;else timp_cmAt=at;
  if(at>now)await new Promise(ok=>setTimeout(ok,at-now))}
 const v=await hub_json(u,Object.assign({signal:AbortSignal.timeout(45000)},opt));
 if(!v||v.error)throw Error('api');
 timp_CACHE.set(u,{at:Date.now(),v});if(timp_CACHE.size>50)timp_CACHE.delete(timp_CACHE.keys().next().value);
 return v}
const timp_qs=p=>Object.keys(p).map(k=>k+'='+encodeURIComponent(p[k])).join('&');
const timp_words=q=>String(q||'').replace(/[:"()|*~\\\[\]\/{}^!+-]/g,' ').replace(/\b(AND|OR|NOT)\b/g,' ').trim();

/* ---------- Wikimedia Commons ---------- */
function timp_file(x){const i=(x.imageinfo||[])[0];if(!i)return null;
 const m=i.extmetadata||{},v=k=>hub_text(m[k]&&m[k].value),short=v('LicenseShortName'),code=v('License').toLowerCase();
 const pd=code==='cc0'||code==='pd'||/^(cc0\b|public domain|pdm\b)/i.test(short),cc=/^cc[ -]by([ -]sa)?([ -]\d|$)/i.test(short);
 const url=hub_url(i.url),th=hub_url(i.thumburl);if((!pd&&!cc)||!url||!th)return null;
 const by=v('Artist').slice(0,80),date=v('DateTimeOriginal').replace(/date QS:.*$/,'').slice(0,30).trim();
 const t=(v('ObjectName')||String(x.title).replace(/^[^:]+:/,'').replace(/\.\w{2,5}$/,'').replace(/_/g,' ')).slice(0,160);
 const c=(x.coordinates||[])[0]||{};
 return{t,s:[date,by].filter(Boolean).join(' · '),d:v('ImageDescription').slice(0,600),img:th,
  big:i.width>1280&&/[\/-]500px-/.test(th)?th.replace(/([\/-])500px-/,'$11280px-'):/^image\/(jpeg|png|gif)$/.test(i.mime)?url:th,fit:true,la:c.lat,lo:c.lon,
  lic:[pd?(/^cc0/i.test(short)?'CC0':'Domeniu public'):short,cc&&by?'autor: '+by:'','Wikimedia Commons'].filter(Boolean).join(' · '),href:hub_url(i.descriptionurl),hrefText:'↗ Pagina fișierului'}}
/* max = cel mai târziu an admis: cu el cerem numai fișiere marcate domeniu public, ca să nu apară fotografiile de azi */
async function timp_search(search,page,note,max){
 if(max&&search.indexOf('nearcoord:')<0)search+=' haswbstatement:P6216=Q19652';
 const p={action:'query',format:'json',formatversion:2,origin:'*',generator:'search',gsrnamespace:6,gsrsearch:search+' filetype:bitmap',gsrlimit:max?48:24,gsroffset:page*(max?48:24),
  prop:'imageinfo|coordinates',colimit:'max',iiprop:'url|extmetadata|mime|size',iiurlwidth:500,iiextmetadatafilter:'LicenseShortName|License|Artist|DateTimeOriginal|ObjectName|ImageDescription'};
 const j=await timp_get('https://commons.wikimedia.org/w/api.php?'+timp_qs(p),{headers:timp_UA},1200);
 const items=((j.query||{}).pages||[]).sort((a,b)=>a.index-b.index).map(timp_file).filter(x=>{if(!x||!max)return !!x;const y=/\b(1[5-9]|20)\d\d\b/.exec(x.s);return !y||+y[0]<=max});
 return{items,more:!!j.continue,note:page?undefined:note}}
const timp_deep=c=>'deepcat:"'+c+'"';
/* un deceniu: admitem și imagini realizate la cel mult cinci ani după el */
const timp_max=d=>+d+14;

/* ---------- în jurul locului ales (implicit București) ---------- */
const timp_place=()=>{const p=placeNow();return p&&Number.isFinite(+p.la)&&Number.isFinite(+p.lo)?{la:+p.la,lo:+p.lo,n:p.n||'locul ales'}:timp_BUC};
function timp_near(id,n,km,extra,max){return{id,n,load:({page})=>{const p=timp_place();
 return timp_search('nearcoord:'+km+'km,'+p.la.toFixed(3)+','+p.lo.toFixed(3)+extra,page,'În jurul: '+p.n+'. Spre Wikimedia Commons pleacă poziția locului ales, rotunjită la circa 100 m.',max)}}}

/* orașe: [id, nume, numele din categoriile Commons, lat, lon] */
const timp_ORASE=[['buc','București','Bucharest',44.43,26.1],['ias','Iași','Iași',47.16,27.59],['clj','Cluj-Napoca','Cluj-Napoca',46.77,23.6],['tim','Timișoara','Timișoara',45.75,21.23],
 ['bra','Brașov','Brașov',45.65,25.6],['sib','Sibiu','Sibiu',45.8,24.15],['con','Constanța','Constanța',44.18,28.63],['cra','Craiova','Craiova',44.32,23.8],['gal','Galați','Galați',45.44,28.05],
 ['bri','Brăila','Brăila',45.27,27.97],['ora','Oradea','Oradea',47.05,21.92],['sin','Sinaia','Sinaia',45.35,25.55],['chi','Chișinău','Chișinău',47.01,28.86]];
const timp_LUME=[['par','Paris','Paris'],['lon','Londra','London'],['ber','Berlin','Berlin'],['vie','Viena','Vienna'],['rom','Roma','Rome'],['ist','Istanbul','Istanbul'],['bud','Budapesta','Budapest'],
 ['pra','Praga','Prague'],['ate','Atena','Athens'],['mos','Moscova','Moscow'],['nyc','New York','New York City'],['tok','Tokio','Tokyo'],['cai','Cairo','Cairo'],['ams','Amsterdam','Amsterdam']];
const timp_dec=(q,def)=>{const m=/\b(1[89]\d)\d\b/.exec(q||'');return m?m[1]+'0':def};
/* fără deceniu cerut: orașele românești arată categoria de istorie, cele din lume anii 1900 */
function timp_oras(c,q,page,ro){const d=timp_dec(q,ro?'':'1900');
 return timp_search(timp_deep(d?c[2]+' in the '+d+'s':'History of '+c[2]),page,c[1]+(d?', anii '+d:', istorie')+'. Scrie un deceniu în căutare (ex.: 1930).',d?timp_max(d):1989)}
const timp_city=(c,ro)=>({id:c[0],n:c[1],ph:'Deceniul (ex.: 1900, 1930)…',load:({q,page})=>timp_oras(c,q,page,ro)});
function timp_decade(place,d){return{id:'d'+d,n:'Anii '+d,ph:'Caută în colecție…',load:({q,page})=>timp_search(timp_deep(place+' in the '+d+'s')+' '+timp_words(q),page,undefined,timp_max(d))}}

/* ---------- Library of Congress: numai colecții „fără restricții de publicare cunoscute” ---------- */
const timp_https=u=>{u=String(u||'').split('#')[0];return hub_url(u.indexOf('//')===0?'https:'+u:u)};
async function timp_loc(coll,extra,page){
 return timp_get('https://www.loc.gov/collections/'+coll+'/?'+(extra?extra+'&':'')+'fo=json&c=24&sp='+(page+1)+'&at=results,pagination',{},3200)}
function timp_photo(x,name){if(x.access_restricted)return null;const l=(x.image_url||[]).map(timp_https).filter(Boolean);
 const pick=re=>l.filter(u=>re.test(u))[0],r=pick(/r\.jpg$/),v=pick(/v\.jpg$/),img=r||v||pick(/\.jpg$/)||l[0];if(!img)return null;
 const y=String(x.date||'').slice(0,4);
 return{t:hub_text(x.title).slice(0,160),s:[/^\d{4}$/.test(y)?y:'',name].filter(Boolean).join(' · '),img,big:v||r||img,fit:true,
  lic:'Fără restricții de publicare cunoscute · Library of Congress',href:hub_url(String(x.url||'')),hrefText:'↗ Fișa la Library of Congress'}}
function timp_coll(id,n,coll,name,query){return{id,n,ph:'Caută (în engleză)…',load:async({q,page})=>{
 const w=timp_words(q),s=[w||query||''].filter(Boolean)[0];
 const j=await timp_loc(coll,s?'q='+encodeURIComponent(s):'',page);
 return{items:(j.results||[]).map(x=>timp_photo(x,name)).filter(Boolean),more:!!(j.pagination&&j.pagination.next)}}}}

/* ---------- National Jukebox: discuri înregistrate înainte de 1923 (domeniu public în SUA) ---------- */
function timp_disc(x){const y=String(x.date||'').slice(0,4),m=timp_https(((x.resources||[])[0]||{}).media);
 if(x.access_restricted||!m||!/^\d{4}$/.test(y)||+y>1922)return null;
 return{t:hub_text(x.title).slice(0,160),s:[y,(x.contributor||[]).slice(0,3).join('; ')].filter(Boolean).join(' · '),audio:m,ic:'📻',
  lic:'Înregistrare din '+y+' · domeniu public (SUA) · Library of Congress, National Jukebox',href:hub_url(String(x.url||'')),hrefText:'↗ Fișa discului'}}
function timp_juke(id,n,query){return{id,n,ph:'Caută un titlu sau interpret…',load:async({q,page})=>{
 const w=timp_words(q),base=w?'q='+encodeURIComponent(w):query;
 const j=await timp_loc('national-jukebox',base+'&dates=1900/1922',page);
 return{items:(j.results||[]).map(timp_disc).filter(Boolean),more:!!(j.pagination&&j.pagination.next)}}}}

/* ---------- ziare germane până în 1899: Deutsche Digitale Bibliothek ---------- */
const timp_DDB='https://api.deutsche-digitale-bibliothek.de/search/index/newspaper-issues/select?';
function timp_issue(x){const th=String(x.thumbnail||''),y=String(x.publication_date||'').slice(0,10),id=String(x.id||'').split('-')[0];
 if(!/^[\w-]{36}$/.test(th)||!/^1[6-8]\d\d-/.test(y)||!/^\w+$/.test(id))return null;
 const base='https://iiif.deutsche-digitale-bibliothek.de/image/2/'+th+'/full/';
 return{t:hub_text(x.paper_title).slice(0,140),s:[y.split('-').reverse().join('.'),[].concat(x.place_of_distribution||[])[0],x.pagenumber?'pagina '+x.pagenumber:''].filter(Boolean).join(' · '),
  img:base+'!400,400/0/default.jpg',big:base+'!1600,1600/0/default.jpg',fit:true,lic:'Ziar de până în 1899 · '+(hub_text(x.provider)||'Deutsche Digitale Bibliothek'),
  href:'https://www.deutsche-digitale-bibliothek.de/newspaper/item/'+id+'?issuepage='+(+x.pagenumber||1),hrefText:'📰 Ziarul întreg'}}
async function timp_press(word,range,page,note){
 const p={q:word?'plainpagefulltext:"'+word+'"':'pagenumber:1',fq:'publication_date:['+range+']',rows:24,start:page*24,
  fl:'id,pagenumber,paper_title,publication_date,place_of_distribution,provider,thumbnail'};
 const r=(await timp_get(timp_DDB+timp_qs(p),{},1200)).response||{};
 return{items:(r.docs||[]).map(timp_issue).filter(Boolean),more:(+r.numFound||0)>(page+1)*24,note:page?undefined:note}}
const timp_PANA='1600-01-01T00:00:00Z TO 1899-12-31T23:59:59Z';
function timp_word(id,n,word){return{id,n,ph:'Caută un cuvânt (în germană)…',load:({q,page})=>timp_press(timp_words(q)||word,timp_PANA,page,'Pagini în care apare „'+(timp_words(q)||word)+'”. Ziarele sunt în germană.')}}
function timp_today(ani){return{id:'a'+ani,n:'Acum '+ani+' de ani',load:({page})=>{const d=new Date(),y=d.getFullYear()-ani,z=y+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(Math.min(d.getDate(),28)).padStart(2,'0');
 return timp_press('',z+'T00:00:00Z TO '+z+'T23:59:59Z',page,'Prima pagină a ziarelor germane din '+z.split('-').reverse().join('.')+'.')}}}

function mod_timp(){start();
 panel('⏳ Mașina timpului',hub({key:'ubq_timp',layer:()=>xL,
  intro:'Călătorește în trecut: fotografii de altădată din orașe și țări, discuri de acum un secol și ziare vechi. Fiecare fișă arată sursa, data și licența.',
  cats:[
   {id:'aici',ic:'📍',n:'Aici, altădată',subs:[
    timp_near('v','Cu an vechi în titlu',10,' intitle:/(18[4-9]|19[0-6])[0-9]/',1969),
    {id:'oras',n:'Orașul românesc apropiat',ph:'Deceniul (ex.: 1900, 1930)…',load:({q,page})=>{const p=timp_place(),far=c=>km([p.la,p.lo],[c[3],c[4]]);
     return timp_oras(timp_ORASE.slice().sort((a,b)=>far(a)-far(b))[0],q,page,true)}},
    timp_near('1','Azi, la 1 km (pentru comparație)',1,''),
    timp_near('10','Azi, la 10 km',10,'')]},
   {id:'buc',ic:'🏛',n:'București pe decenii',subs:['1860','1870','1890','1900','1920','1930','1940','1960','1980'].map(d=>timp_decade('Bucharest',d))},
   {id:'ro',ic:'🇷🇴',n:'România pe decenii',subs:['1860','1900','1910','1920','1930','1940','1960','1970','1980'].map(d=>timp_decade('Romania',d))},
   {id:'orase',ic:'🏘',n:'Orașe din România',subs:timp_ORASE.slice(1).map(c=>timp_city(c,true))},
   {id:'lume',ic:'🌍',n:'Orașe din lume',subs:timp_LUME.map(c=>timp_city(c,false))},
   {id:'col',ic:'📷',n:'Colecții celebre',subs:[
    timp_coll('pro','Color, 1905–1915 (Prokudin-Gorski)','prokudin-gorskii','Prokudin-Gorski'),
    timp_coll('pho','Vederi fotocrom, anii 1890','photochrom-prints','Photochrom'),
    timp_coll('det','America în jur de 1900','detroit-publishing-company','Detroit Publishing Co.'),
    timp_coll('fsa','SUA în culori, 1939–1944','fsa-owi-color-photographs','FSA/OWI'),
    timp_coll('bain','Presa de pe la 1910','bain','Bain News Service'),
    timp_coll('npc','Washington, anii 1920','national-photo-company','National Photo Co.'),
    timp_coll('hec','Harris & Ewing','harris-ewing','Harris & Ewing'),
    timp_coll('abd','Imperiul Otoman, anii 1880','abdul-hamid-ii','Albumele Abdul-Hamid II')]},
   {id:'tari',ic:'🗺',n:'Țări în vederi vechi',subs:[['ro','România','romania'],['it','Italia','italy'],['ch','Elveția','switzerland'],['fr','Franța','france'],['de','Germania','germany'],['uk','Anglia','england'],['au','Austria','austria'],['no','Norvegia','norway']]
    .map(c=>timp_coll(c[0],c[1],'photochrom-prints','Photochrom',c[2]))},
   {id:'sunet',ic:'📻',n:'Sunete de acum un secol',subs:[
    timp_juke('rom','În română','fa=language:romanian'),
    timp_juke('rum','Muzică românească','q=rumanian'),
    timp_juke('ope','Operă','fa=subject:opera'),
    timp_juke('ita','În italiană','fa=language:italian'),
    timp_juke('fra','În franceză','fa=language:french'),
    timp_juke('ger','În germană','fa=language:german'),
    timp_juke('val','Valsuri','q=waltz'),
    timp_juke('tot','Toate discurile','q=')]},
   {id:'ziar',ic:'📰',n:'Ziare germane vechi',subs:[
    timp_word('buk','Despre București','Bukarest'),
    timp_word('rum','Despre România','Rumänien'),
    timp_word('sie','Despre Transilvania','Siebenbürgen'),
    timp_word('jas','Despre Iași','Jassy'),
    timp_word('tel','Telegraful','Telegraph'),
    timp_word('tren','Calea ferată','Eisenbahn'),
    timp_today(130),timp_today(150),timp_today(200)]}],
  foot:[hub_link('Wikimedia Commons','https://commons.wikimedia.org/',''),hub_link('Library of Congress','https://www.loc.gov/free-to-use/',''),
   hub_link('National Jukebox','https://www.loc.gov/collections/national-jukebox/',''),hub_link('Deutsche Digitale Bibliothek','https://www.deutsche-digitale-bibliothek.de/newspaper','')]}))}
