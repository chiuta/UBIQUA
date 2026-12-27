/* SPDX-License-Identifier: Apache-2.0
   📖 Biblioteca liberă: rafturi din Wikisource și Wikibooks (textul se citește în cititorul aplicației), manuale deschise
   (Open Textbook Library, OpenStax), cărți ilustrate și benzi desenate vechi, hărți (Library of Congress, Wikimedia Commons)
   și ziare istorice (Chronicling America). Fără chei. Nimic nu se încarcă până nu se deschide rubrica.
   Scriitorii aleși au murit cel târziu în 1955 (operele lor sunt în domeniu public și în UE). Textele externe: numai textContent. */
const biblioteca_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
const biblioteca_CACHE=new Map();
let biblioteca_locAt=0;
const biblioteca_DROP='.ws-noexport,.noprint,.searchaux,.mw-editsection,.pagenum,.ws-pagenum,.licenseContainer,.licensetpl,.navbox,.navbox-styles,.mw-empty-elt,style,.ambox,.messagebox,.metadata,.tmbox,.ombox,.mbox-small,#headertemplate,.headertemplate,.ws-header,.catlinks,.sisterproject';

async function biblioteca_get(u){
 const hit=biblioteca_CACHE.get(u);if(hit&&Date.now()-hit.at<9e5)return hit.v;
 const v=await hub_json(u,/^https:\/\/[a-z]+\.wiki[a-z]+\.org\/w\//.test(u)?{headers:biblioteca_UA}:/loc\.gov/.test(u)?{signal:AbortSignal.timeout(45000)}:{});
 if(v&&v.error)throw Error('api');
 biblioteca_CACHE.set(u,{at:Date.now(),v});if(biblioteca_CACHE.size>60)biblioteca_CACHE.delete(biblioteca_CACHE.keys().next().value);
 return v}
const biblioteca_api=(host,p)=>biblioteca_get('https://'+host+'/w/api.php?'+Object.keys(p).reduce((s,k)=>s+'&'+k+'='+encodeURIComponent(p[k]),'format=json&formatversion=2&origin=*'));
/* Library of Congress admite cel mult 20 de cereri pe minut: le rărim */
async function biblioteca_loc(u){
 if(!biblioteca_CACHE.has(u)){const now=Date.now(),at=Math.max(now,biblioteca_locAt+3200);biblioteca_locAt=at;if(at>now)await new Promise(ok=>setTimeout(ok,at-now))}
 return biblioteca_get(u)}
const biblioteca_wikiURL=(host,t)=>'https://'+host+'/wiki/'+encodeURIComponent(t.replace(/ /g,'_')).replace(/%2F/g,'/').replace(/%3A/g,':');
/* „Adio (Eminescu)” apare ca „Adio” pe raftul lui Eminescu */
const biblioteca_scurt=(t,by)=>{const m=/^(.+) \(([^()]+)\)$/.exec(t);return m&&by&&by.indexOf(m[2])>=0?m[1]:t};
const biblioteca_filtru=(list,q)=>{const n=norm(q);return q?list.filter(x=>norm(x.t||x).indexOf(n)>=0):list};
const biblioteca_pagina=(list,q,page,card)=>{const l=biblioteca_filtru(list,q);return{items:l.slice(page*30,page*30+30).map(card),more:l.length>(page+1)*30}};

/* ---------- citirea unei pagini Wikisource sau Wikibooks în cititorul aplicației ---------- */
const biblioteca_NSP=/^(Author|Auteur|Autor|Autore|Portal|Portail|File|Fichier|Datei|Fișier|Category|Catégorie|Categorie|Help|Wikisource|Template|Special|Speciale|Index|Page|Pagină):/;
/* titlurile paginilor legate din conținut */
function biblioteca_leg(d,ok){const out=[];
 for(const a of d.querySelectorAll('a[href^="/wiki/"]')){let t='';try{t=decodeURIComponent(a.getAttribute('href').slice(6).split('#')[0]).replace(/_/g,' ')}catch{}
  if(t&&ok(t)&&out.indexOf(t)<0&&out.length<120)out.push(t)}
 return out}
async function biblioteca_text(host,title){
 const p=(await biblioteca_api(host,{action:'parse',page:title,prop:'text',redirects:1,disableeditsection:1,disabletoc:1})).parse;
 if(!p)throw Error('api');
 const d=new DOMParser().parseFromString(String(p.text||''),'text/html'),subs=biblioteca_leg(d,t=>t.indexOf(p.title+'/')===0);
 for(const n of d.querySelectorAll(biblioteca_DROP))n.remove();
 const vers=biblioteca_leg(d,t=>t!==p.title&&!biblioteca_NSP.test(t));
 /* fără imagini: licența fiecăreia se vede numai pe pagina originală */
 return{title:p.title,url:biblioteca_wikiURL(host,p.title),subs,vers,blocks:reader_blocks(d.body.innerHTML,'https://'+host+'/wiki/').filter(b=>b.t!=='img')}}
function biblioteca_zona(btn){const box=btn.closest('.hub-detail');if(!box)return null;
 let z=box.querySelector('.biblioteca-zona');if(!z){z=el('div',{className:'biblioteca-zona'},el('p',{role:'status'}),el('div',{className:'bar'}));box.append(z)}
 return{box,st:z.firstChild,bar:z.lastChild}}
function biblioteca_capitole(o,z,root,list){
 z.bar.replaceChildren(...list.map(t=>{const b=B(t.indexOf(root+'/')?t:t.slice(root.length+1),()=>biblioteca_citeste(o,t,b,root));return b}))}
/* o = {host, by, lang, lic}; root = cartea din care face parte capitolul */
async function biblioteca_citeste(o,title,btn,root){
 const z=biblioteca_zona(btn);if(!z)return;z.st.textContent='Încarc textul…';
 try{const p=await biblioteca_text(o.host,title);if(!z.box.isConnected)return;
  const site=o.host.indexOf('wikibooks')>0?'Wikibooks':'Wikisource';
  const n=p.blocks.reduce((s,b)=>s+b.x.length,0);
  if(!root&&p.subs.length){biblioteca_capitole(o,z,p.title,p.subs);
   if(n<1500){z.st.textContent='Cartea are '+p.subs.length+' capitole. Alege unul.';if(z.bar.firstChild)z.bar.firstChild.focus();return}}
  /* pagină cu mai multe ediții sau pagină de dezambiguizare: listă de legături, nu text */
  else if(!root&&n<1500&&p.vers.length>1&&p.blocks.filter(b=>b.t==='li').length>1){z.st.textContent='Sunt mai multe variante. Alege una.';biblioteca_capitole(o,z,p.title,p.vers);if(z.bar.firstChild)z.bar.firstChild.focus();return}
  if(!p.blocks.length){z.st.textContent='Pagina nu are text de citit aici. Deschide-o la sursă.';return}
  z.st.textContent='';
  reader_open({title:biblioteca_scurt(p.title.replace(/^(Carte de bucate|Wikijunior):/,''),o.by),by:o.by,source:site+' ('+o.host+')',url:p.url,license:o.lic,lang:o.lang,blocks:p.blocks},()=>{if(btn.isConnected)btn.focus()});
 }catch(e){if(z.box.isConnected)z.st.textContent=String(e&&e.message)==='429'?'Sursa limitează cererile; încearcă peste puțin timp.':'Nu am putut încărca textul.'}}

/* ---------- Wikisource: rafturi pe autori și pe genuri ---------- */
const biblioteca_PD='operă în domeniu public; transcriere Wikisource (CC BY-SA 4.0)';
const biblioteca_LIC='text liber de pe Wikisource (CC BY-SA 4.0 sau domeniu public)';
function biblioteca_card(o,t){return{t:biblioteca_scurt(t,o.by),s:o.by,lic:o.lic===biblioteca_PD?'Domeniu public · Wikisource':'Wikisource · CC BY-SA',href:biblioteca_wikiURL(o.host,t),hrefText:'↗ Wikisource',
 actions:[['📖 Citește aici',e=>biblioteca_citeste(o,t,e.target)]]}}
/* lucrările legate de pe pagina de autor (numai pagini existente din spațiul principal) */
function biblioteca_autor(id,n,host,page,by,lang){const o={host,by,lang,lic:biblioteca_PD};
 return{id,n,ph:'Caută un titlu…',load:async({q,page:p})=>{
  const j=await biblioteca_api(host,{action:'parse',page,prop:'links',redirects:1});
  const list=((j.parse||{}).links||[]).filter(l=>l.ns===0&&l.exists!==false&&!/^(ADB|BLKÖ|NDB|Portal|Index):|Encyclop|Biograph|Biografía|Dictionary|Anthologie|New York Times|Student Life|\/(Volume|Number|Issue) \d/i.test(l.title)).map(l=>l.title);
  /* pagina de dezambiguizare „Adio” dispare când există „Adio (Eminescu)” */
  return biblioteca_pagina(list.filter(t=>!list.some(u=>u.indexOf(t+' (')===0&&biblioteca_scurt(u,by)===t)),q,p,t=>biblioteca_card(o,t))}}}
function biblioteca_categorie(id,n,cat){const o={host:'ro.wikisource.org',by:'',lang:'ro',lic:biblioteca_LIC};
 return{id,n,ph:'Caută un titlu…',load:async({q,page})=>{
  const j=await biblioteca_api('ro.wikisource.org',{action:'query',list:'categorymembers',cmtitle:'Categorie:'+cat,cmnamespace:0,cmlimit:500,cmprop:'title'});
  return biblioteca_pagina(((j.query||{}).categorymembers||[]).map(x=>x.title),q,page,t=>biblioteca_card(o,t))}}}
const biblioteca_RO=[['emi','Mihai Eminescu'],['cre','Ion Creangă'],['car','Ion Luca Caragiale'],['cos','George Coșbuc'],['ale','Vasile Alecsandri'],['isp','Petre Ispirescu'],
 ['sla','Ioan Slavici'],['del','Barbu Ștefănescu Delavrancea'],['neg','Constantin Negruzzi'],['top','George Topîrceanu'],['mac','Alexandru Macedonski'],['vla','Alexandru Vlahuță'],
 ['ios','Ștefan Octavian Iosif'],['ang','Dimitrie Anghel'],['reb','Liviu Rebreanu'],['pan','Anton Pann'],['ale2','Grigore Alexandrescu'],['has','Iulia Hasdeu'],['cos2','Miron Costin'],['can','Dimitrie Cantemir'],['anv','Antim Ivireanul']];
const biblioteca_LUME=[['shk','EN · Shakespeare','en','Author:William Shakespeare (1564-1616)','William Shakespeare'],['poe','EN · Edgar Allan Poe','en','Author:Edgar Allan Poe','Edgar Allan Poe'],
 ['dic','EN · Charles Dickens','en','Author:Charles John Huffam Dickens','Charles Dickens'],['doy','EN · Conan Doyle','en','Author:Arthur Conan Doyle','Arthur Conan Doyle'],
 ['twa','EN · Mark Twain','en','Author:Samuel Langhorne Clemens','Mark Twain'],['wil','EN · Oscar Wilde','en','Author:Oscar Wilde','Oscar Wilde'],['aus','EN · Jane Austen','en','Author:Jane Austen','Jane Austen'],
 ['hug','FR · Victor Hugo','fr','Auteur:Victor Hugo','Victor Hugo'],['ver','FR · Jules Verne','fr','Auteur:Jules Verne','Jules Verne'],['mau','FR · Maupassant','fr','Auteur:Guy de Maupassant','Guy de Maupassant'],['per','FR · Perrault','fr','Auteur:Charles Perrault','Charles Perrault'],
 ['ril','DE · Rilke','de','Rainer Maria Rilke','Rainer Maria Rilke'],
 ['cer','ES · Cervantes','es','Autor:Miguel de Cervantes','Miguel de Cervantes'],['bec','ES · Bécquer','es','Autor:Gustavo Adolfo Bécquer','Gustavo Adolfo Bécquer'],['rda','ES · Rubén Darío','es','Autor:Rubén Darío','Rubén Darío'],
 ['dan','IT · Dante','it','Autore:Dante Alighieri','Dante Alighieri'],['leo','IT · Leopardi','it','Autore:Giacomo Leopardi','Giacomo Leopardi'],['col','IT · Collodi (Pinocchio)','it','Autore:Carlo Collodi','Carlo Collodi'],['pas','IT · Pascoli','it','Autore:Giovanni Pascoli','Giovanni Pascoli'],
 ['cam','PT · Camões','pt','Autor:Luís Vaz de Camões','Luís de Camões'],['mch','PT · Machado de Assis','pt','Autor:Machado de Assis','Machado de Assis'],['pes','PT · Pessoa','pt','Autor:Fernando Pessoa','Fernando Pessoa']];

/* ---------- Wikibooks în română ---------- */
const biblioteca_WB={host:'ro.wikibooks.org',by:'voluntarii Wikibooks',lang:'ro',lic:'CC BY-SA 4.0'};
const biblioteca_MANUALE=['Analiză matematică','Geometrie pentru școala elementară','Calcul vectorial','Probleme cu derivate și nu numai','Engleză','Germană','Poloneză',
 'LaTeX (carte)','LAMP','PHP','Primul Ajutor','Monedă. Credit. Bănci'];
const biblioteca_COPII=['Alfabet','Alfabetul animal','Alfabetul fructelor','Alfabetul țărilor lumii','Numere mici','Numerele de la 1 la 20','Culori','Figuri','Enciclopedia celor mici','Europa','Elementele','Anotimpuri','Adunarea și Scăderea','Tabla înmulțirii și a împărțirii','Wolfgang Amadeus Mozart'];
function biblioteca_carte(t){const url=biblioteca_wikiURL(biblioteca_WB.host,t),root=t.replace(/^(Carte de bucate|Wikijunior):/,'');
 const capitole=async e=>{const z=biblioteca_zona(e.target);if(!z)return;z.st.textContent='Încarc cuprinsul…';
  try{const j=await biblioteca_api(biblioteca_WB.host,{action:'query',list:'allpages',apprefix:t+'/',apnamespace:0,aplimit:200,apfilterredir:'nonredirects'});
   const l=((j.query||{}).allpages||[]).map(x=>x.title);if(!z.box.isConnected)return;
   z.st.textContent=l.length?'Capitole: '+l.length:'Nu are capitole separate.';biblioteca_capitole(biblioteca_WB,z,t,l);if(z.bar.firstChild)z.bar.firstChild.focus()}
  catch{if(z.box.isConnected)z.st.textContent='Nu am putut încărca cuprinsul.'}};
 return{t:root,lic:'Wikibooks · CC BY-SA 4.0',href:url,hrefText:'↗ Wikibooks',actions:[['📖 Citește aici',e=>biblioteca_citeste(biblioteca_WB,t,e.target)],['📑 Capitole',capitole]]}}
const biblioteca_manuale={id:'man',n:'Manuale',load:async()=>biblioteca_MANUALE.map(t=>biblioteca_carte(t))};
const biblioteca_copii={id:'copii',n:'Pentru copii',load:async()=>({items:biblioteca_COPII.map(t=>({t,lic:'Wikijunior · CC BY-SA 4.0',href:biblioteca_wikiURL(biblioteca_WB.host,'Wikijunior:'+t),hrefText:'📖 Deschide cartea cu imagini'})),note:'Cărți pentru cei mici de pe Wikijunior; imaginile se văd pe pagina cărții.'})};
const biblioteca_bucate={id:'buc',n:'Carte de bucate',ph:'Caută o rețetă…',load:async({q,page})=>{
 const j=await biblioteca_api(biblioteca_WB.host,{action:'query',list:'allpages',apnamespace:104,aplimit:500,apfilterredir:'nonredirects'});
 const l=((j.query||{}).allpages||[]).map(x=>x.title).filter(t=>!/:(Cuprins|Bibliografie|Drepturi de autor|.*(cocktail|mojito|lichior|vișinată|țuică|palincă|florio).*)$/i.test(t));
 return biblioteca_pagina(l.map(t=>({t:t.replace(/^[^:]+:/,''),p:t})),q,page,x=>({t:x.t,lic:'Wikibooks · CC BY-SA 4.0',href:biblioteca_wikiURL(biblioteca_WB.host,x.p),hrefText:'↗ Wikibooks',actions:[['📖 Citește aici',e=>biblioteca_citeste(biblioteca_WB,x.p,e.target)]]}))}};

/* ---------- manuale universitare: Open Textbook Library (fișe CC0) și OpenStax ---------- */
const biblioteca_licOTL=l=>!l?'licență pe pagina cărții':/^Attribution/.test(l)?'CC '+l.replace('Attribution','BY').replace('NonCommercial','NC').replace('ShareAlike','SA').replace('NoDerivs','ND').replace(/NoDerivatives/,'ND'):l;
function biblioteca_otl(id,n,sid){return{id,n,load:async({page})=>{
 const j=await biblioteca_get('https://open.umn.edu/opentextbooks/subjects/'+sid+'.json?page='+(page+1));
 const items=(j.data||[]).map(b=>{const who=(b.contributors||[]).filter(c=>c.contribution==='Author').map(c=>[c.first_name,c.last_name].filter(Boolean).join(' ')||c.last_name).filter(Boolean).slice(0,3).join(', ');
  const acts=[];for(const k of['Online','PDF','eBook']){const f=(b.formats||[]).filter(x=>x.type===k&&hub_url(x.url))[0];if(f)acts.push([k==='Online'?'🌐 Citește online':k==='PDF'?'📄 PDF':'📱 eBook',()=>window.open(f.url,'_blank','noopener')])}
  return{t:hub_text(b.title),s:who,d:hub_text(b.description).slice(0,900),lic:biblioteca_licOTL(b.license),href:hub_url(b.url),hrefText:'↗ Fișa cărții',actions:acts}});
 return{items,more:!!(j.links&&j.links.next)}}}}
const biblioteca_openstax={id:'ost',n:'OpenStax',ph:'Caută un titlu…',load:async({q,page})=>{
 const j=await biblioteca_get('https://openstax.org/apps/cms/api/v2/pages/?type=books.Book&fields=title,license_name,book_state&limit=250&format=json');
 const l=(j.items||[]).filter(x=>x.book_state==='live').map(x=>({t:hub_text(x.title),l:x.license_name,u:hub_url((x.meta||{}).html_url)})).filter(x=>x.u).sort((a,b)=>a.t.localeCompare(b.t));
 return biblioteca_pagina(l,q,page,x=>({t:x.t,lic:'OpenStax · '+(/NonCommercial/.test(x.l)?'CC BY-NC-SA':'CC BY'),href:x.u,hrefText:'📖 Deschide manualul'}))}};

/* ---------- Wikimedia Commons: numai fișiere în domeniul public sau CC0 ---------- */
function biblioteca_fisier(x){const i=(x.imageinfo||[])[0];if(!i)return null;
 const m=i.extmetadata||{},v=k=>hub_text(m[k]&&m[k].value),code=v('License').toLowerCase(),short=v('LicenseShortName');
 const pd=code==='cc0'||/^cc0\b/i.test(short)||code==='pd'||/^(public domain|pdm\b)/i.test(short);
 const url=hub_url(i.url),th=hub_url(i.thumburl);if(!pd||!url||!th)return null;
 const t=(v('ObjectName')||String(x.title).replace(/^[^:]+:/,'').replace(/\.\w{2,5}$/,'').replace(/_/g,' ')).slice(0,160);
 return{t,s:[v('Artist').slice(0,80),v('DateTimeOriginal').replace(/date QS:.*$/,'').slice(0,30)].filter(Boolean).join(' · '),img:th,
  big:i.width>1280&&/[\/-]500px-/.test(th)?th.replace(/([\/-])500px-/,'$11280px-'):/^image\/(jpeg|png|gif)$/.test(i.mime)?url:th,fit:true,
  lic:(code==='cc0'||/^cc0\b/i.test(short)?'CC0':'Domeniu public')+' · Wikimedia Commons',href:hub_url(i.descriptionurl),hrefText:'↗ Pagina fișierului'}}
function biblioteca_commons(id,n,search,note){return{id,n,ph:'Caută în colecție…',load:async({q,page})=>{
 const words=q.replace(/[:"()|*~\\\[\]]/g,' ').trim();
 const j=await biblioteca_api('commons.wikimedia.org',{action:'query',generator:'search',gsrnamespace:6,gsrsearch:search+' filetype:bitmap'+(words?' '+words:''),gsrlimit:24,gsroffset:page*24,prop:'imageinfo',iiprop:'url|extmetadata|mime|size',iiurlwidth:500,iiextmetadatafilter:'LicenseShortName|License|Artist|DateTimeOriginal|ObjectName'});
 const items=((j.query||{}).pages||[]).sort((a,b)=>a.index-b.index).map(biblioteca_fisier).filter(Boolean);
 return{items,more:!!j.continue,note:page?undefined:note}}}}
const biblioteca_deep=c=>'deepcat:"'+c+'"';
const biblioteca_EPOCA='Benzi desenate de la începutul secolului XX; pot conține stereotipuri ale epocii.';

/* ---------- Library of Congress: hărți și ziare ---------- */
/* IIIF: aceeași imagine la dimensiunea dorită */
function biblioteca_iiif(list,size){const u=(list||[]).filter(x=>/\/full\/pct:[\d.]+\/0\/default\.jpg/.test(x))[0];return u?hub_url(u.split('#')[0].replace(/\/full\/pct:[\d.]+\//,'/full/!'+size+','+size+'/')):''}
function biblioteca_harta(id,n,query){return{id,n,load:async({page})=>{
 const j=await biblioteca_loc('https://www.loc.gov/maps/?'+query+'&dates=1400/1899&fo=json&c=24&sp='+(page+1)+'&at=results,pagination');
 const items=(j.results||[]).filter(x=>!x.access_restricted&&+String(x.date||'').slice(0,4)<1900).map(x=>{const l=x.image_url||[],img=biblioteca_iiif(l,400)||hub_url(String(l[0]||'').split('#')[0]);if(!img)return null;
  return{t:hub_text(x.title).slice(0,160),s:[String(x.date||'').slice(0,4),(x.contributor||[])[0]].filter(Boolean).join(' · '),img,big:biblioteca_iiif(l,1600)||img,fit:true,
   lic:'Library of Congress · liber de folosit',href:hub_url(String(x.url||'')),hrefText:'🗺 Harta mărită, la Library of Congress'}}).filter(Boolean);
 return{items,more:!!(j.pagination&&j.pagination.next)}}}}
const biblioteca_data=d=>{const t=new Date(d+'T00:00:00Z');return isNaN(t)?d:t.toLocaleDateString('ro-RO',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})};
function biblioteca_ziar(id,n,query,note){return{id,n,load:async({page})=>{
 const j=await biblioteca_loc('https://www.loc.gov/collections/chronicling-america/?'+query+'&fo=json&c=24&sp='+(page+1)+'&at=results,pagination');
 const items=(j.results||[]).filter(x=>!x.access_restricted&&/^\d{4}-\d\d-\d\d/.test(x.date||'')&&+x.date.slice(0,4)<1931).map(x=>{const l=x.image_url||[],img=biblioteca_iiif(l,400);if(!img)return null;
  return{t:hub_text(x.title).replace(/^Image \d+ of /,'').replace(/, [A-Z][a-z]+ \d{1,2}, \d{4}.*$/,'').slice(0,120),s:biblioteca_data(x.date.slice(0,10)),img,big:biblioteca_iiif(l,1600)||img,fit:true,
   lic:'Domeniu public · Chronicling America',href:hub_url(String(x.url||'')),hrefText:'📰 Ziarul întreg, la Library of Congress'}}).filter(Boolean);
 return{items,more:!!(j.pagination&&j.pagination.next),note:page?undefined:(note||'Ziare de epocă: limbajul și părerile sunt ale vremii lor.')}}}}
function mod_biblioteca(){start();
 panel('📖 Biblioteca liberă',hub({key:'ubq_biblioteca',
  intro:'Cărți și texte libere: citește aici operele din Wikisource, manuale, rețete, hărți, ilustrații și ziare de altădată.',
  cats:[
   {id:'ro',ic:'✍️',n:'Scriitori români',subs:biblioteca_RO.map(([id,n])=>biblioteca_autor(id,n,'ro.wikisource.org','Autor:'+n,n,'ro'))},
   {id:'folc',ic:'🧚',n:'Basme și folclor',subs:[['bas','Basme','Basme'],['basp','Basme populare','Basme populare'],['col','Colinde','Colinde'],['doi','Doine','Doine'],['bal','Balade populare','Balade populare'],['leg','Legende','Legende'],['des','Descântece','Descântece'],['cant','Cântece populare','Cântece populare']].map(([id,n,c])=>biblioteca_categorie(id,n,c))},
   {id:'gen',ic:'🎭',n:'Poezie, proză, teatru',subs:[['fab','Fabule','Fabule'],['epi','Epigrame','Epigrame'],['ele','Elegii','Elegii'],['nuv','Nuvele','Nuvele'],['ami','Amintiri','Amintiri'],['com','Comedii','Comedii'],['dra','Drame','Drame'],['dis','Discursuri','Discursuri']].map(([id,n,c])=>biblioteca_categorie(id,n,c))},
   {id:'lume',ic:'🌍',n:'Clasici în alte limbi',subs:biblioteca_LUME.map(([id,n,lang,page,by])=>biblioteca_autor(id,n,lang+'.wikisource.org',page,by,lang))},
   {id:'wb',ic:'📘',n:'Manuale și rețete în română',subs:[biblioteca_manuale,biblioteca_bucate,biblioteca_copii]},
   {id:'uni',ic:'🎓',n:'Manuale universitare',subs:[['mat','Matematică',7],['inf','Informatică',3],['fiz','Fizică',39],['bio','Biologie',37],['chi','Chimie',38],['pam','Științele Pământului',44],['ing','Inginerie',13],['ist','Istorie',30],['lit','Literatură',33],['lim','Limbi străine',31],['eco','Economie',4],['med','Medicină',17],['edu','Educație',5],['drt','Drept',11]].map(([id,n,s])=>biblioteca_otl(id,n,s)).concat(biblioteca_openstax)},
   {id:'art',ic:'🎨',n:'Cărți ilustrate și benzi desenate',subs:[
    biblioteca_commons('ten','Alice și Tenniel',biblioteca_deep('Illustrations by John Tenniel')),
    biblioteca_commons('rac','Arthur Rackham',biblioteca_deep('Illustrations by Arthur Rackham')),
    biblioteca_commons('dor','Gustave Doré',biblioteca_deep('Illustrations by Gustave Doré')+' -Inferno'),
    biblioteca_commons('cra','Walter Crane',biblioteca_deep('Illustrations by Walter Crane')),
    biblioteca_commons('dul','Edmund Dulac',biblioteca_deep('Illustrations by Edmund Dulac')),
    biblioteca_commons('pyl','Howard Pyle',biblioteca_deep('Illustrations by Howard Pyle')),
    biblioteca_commons('gre','Kate Greenaway',biblioteca_deep('Kate Greenaway')),
    biblioteca_commons('cal','Randolph Caldecott',biblioteca_deep('Randolph Caldecott')),
    biblioteca_commons('den','Vrăjitorul din Oz (Denslow)',biblioteca_deep('William Wallace Denslow')),
    biblioteca_commons('pot','Iepurașul Peter',biblioteca_deep('The Tale of Peter Rabbit')),
    biblioteca_commons('nemo','Little Nemo',biblioteca_deep('Little Nemo in Slumberland'),biblioteca_EPOCA),
    biblioteca_commons('max','Max und Moritz',biblioteca_deep('Max und Moritz')),
    biblioteca_commons('top','Töpffer',biblioteca_deep('Rodolphe Töpffer')),
    biblioteca_commons('kat','Krazy Kat',biblioteca_deep('Krazy Kat'),biblioteca_EPOCA),
    biblioteca_commons('epi','Imagini din Épinal',biblioteca_deep("Images d'Épinal")),
    biblioteca_commons('hae','Formele naturii (Haeckel)',biblioteca_deep('Kunstformen der Natur')),
    biblioteca_commons('red','Trandafirii lui Redouté',biblioteca_deep('Les Roses (Redouté)')),
    biblioteca_commons('aud','Păsările lui Audubon',biblioteca_deep('The Birds of America'))]},
   {id:'map',ic:'🗺',n:'Hărți vechi',subs:[
    biblioteca_commons('rom','România (Commons)',biblioteca_deep('Old maps of Romania')),
    biblioteca_commons('tra','Transilvania',biblioteca_deep('Old maps of Transylvania')),
    biblioteca_commons('wal','Țara Românească',biblioteca_deep('Maps of Wallachia')),
    biblioteca_commons('mol','Moldova',biblioteca_deep('Old maps of Moldova')),
    biblioteca_commons('buc','București',biblioteca_deep('Old maps of Bucharest')),
    biblioteca_harta('dun','Dunărea','q=danube'),
    biblioteca_harta('eur','Europa','fa=location:europe'),
    biblioteca_harta('asi','Asia','fa=location:asia'),
    biblioteca_harta('afr','Africa','fa=location:africa'),
    biblioteca_harta('amn','America de Nord','fa=location:north+america'),
    biblioteca_harta('ams','America de Sud','fa=location:south+america'),
    biblioteca_commons('cer','Hărți cerești','Harmonia Macrocosmica')]},
   {id:'ziar',ic:'📰',n:'Ziare de altădată',subs:[
    biblioteca_ziar('ro','În română (din SUA)','dl=issue&fa=language:romanian&dates=1905/1930','Ziarul românesc „America” din Cleveland și alte foi ale românilor din Statele Unite.'),
    biblioteca_ziar('de','În germană','dl=issue&fa=language:german&dates=1900/1930'),
    biblioteca_ziar('fr','În franceză','dl=issue&fa=language:french&dates=1850/1930'),
    biblioteca_ziar('es','În spaniolă','dl=issue&fa=language:spanish&dates=1850/1930'),
    biblioteca_ziar('pl','În poloneză','dl=issue&fa=language:polish&dates=1890/1930'),
    biblioteca_ziar('hu','În maghiară','dl=issue&fa=language:hungarian&dates=1890/1930'),
    biblioteca_commons('adv','Adevărul: fotografii și pagini',biblioteca_deep('Adevărul'))]}],
  foot:[hub_link('Wikisource','https://wikisource.org/',''),hub_link('Wikibooks','https://ro.wikibooks.org/',''),hub_link('Open Textbook Library','https://open.umn.edu/opentextbooks/',''),
   hub_link('OpenStax','https://openstax.org/',''),hub_link('Wikimedia Commons','https://commons.wikimedia.org/',''),hub_link('Library of Congress','https://www.loc.gov/',''),
   hub_link('Chronicling America','https://www.loc.gov/collections/chronicling-america/','')]}))}
