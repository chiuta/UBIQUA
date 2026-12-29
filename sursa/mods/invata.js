/* SPDX-License-Identifier: Apache-2.0
   🎓 Învață gratuit: cărți (Wikibooks), cursuri (Wikiversity), lecții video cu licență liberă (canalul oficial Blender,
   Wikimedia Commons), materiale de curs (Zenodo), cărți universitare deschise (OpenAlex) și linkuri. Fără chei.
   Nimic nu se încarcă până nu se deschide rubrica. Textele externe: numai textContent. */
const invata_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
const invata_qs=p=>Object.keys(p).map(k=>k+'='+encodeURIComponent(p[k])).join('&');
async function invata_wiki(host,p){const j=await hub_json('https://'+host+'/w/api.php?format=json&formatversion=2&origin=*&'+invata_qs(p),{headers:invata_UA});if(j.error)throw Error('api');return j}
const invata_url=(host,t)=>'https://'+host+'/wiki/'+encodeURIComponent(t.replace(/ /g,'_')).replace(/%2F/g,'/').replace(/%3A/g,':');
const invata_free=l=>/^(cc0|cc[- ]zero|public[- ]domain|pd\b|cc[- ]by([- ]sa)?([- ]\d[\d.]*.*)?$)/i.test(String(l||'').trim());

/* ---------- Wikibooks și Wikiversity ---------- */
function invata_pagina(host,t,site){return{t:t.replace(/^(Wikijunior|Carte de bucate):/,''),s:site,ic:site==='Wikibooks'?'📘':'🧑‍🏫',lic:site+' · CC BY-SA 4.0',href:invata_url(host,t),hrefText:'↗ Deschide pe '+site}}
/* paginile principale dintr-o categorie */
function invata_cat(id,n,host,cat,site){return{id,n,ph:'Filtrează titlurile…',load:async({q,page})=>{
 const j=await invata_wiki(host,{action:'query',list:'categorymembers',cmtitle:cat,cmnamespace:0,cmlimit:500,cmprop:'title'});
 let l=((j.query||{}).categorymembers||[]).map(x=>x.title).filter(t=>t.indexOf('/')<0);
 if(q){const k=norm(q);l=l.filter(t=>norm(t).indexOf(k)>=0)}
 return{items:l.slice(page*30,page*30+30).map(t=>invata_pagina(host,t,site)),more:l.length>(page+1)*30}}}}
/* căutare în tot wiki-ul; fără text se folosește cererea implicită */
function invata_cauta(id,n,host,site,def,extra){return{id,n,ph:'Caută un subiect…',load:async({q,page})=>{
 const j=await invata_wiki(host,{action:'query',list:'search',srsearch:((q||def)+' '+(extra||'')).trim(),srnamespace:0,srlimit:30,sroffset:page*30,srprop:'snippet'});
 const items=((j.query||{}).search||[]).map(x=>Object.assign(invata_pagina(host,x.title,site),{s:hub_text(x.snippet).slice(0,160)}));
 return{items,more:!!j.continue}}}}

/* ---------- lecții video: PeerTube (numai canalul oficial Blender) ---------- */
const invata_PT={1:'CC BY',2:'CC BY-SA',7:'Domeniu public / CC0'};
async function invata_reda(base,uuid,btn){const box=btn.closest('.hub-detail');if(!box)return;btn.disabled=true;
 try{const v=await hub_json(base+'/api/v1/videos/'+encodeURIComponent(uuid));
  let f=(v.files||[]).slice();for(const p of v.streamingPlaylists||[])f=f.concat(p.files||[]);
  f=f.filter(x=>x.resolution&&x.resolution.id>0&&hub_url(x.fileUrl)).sort((a,b)=>Math.abs(a.resolution.id-480)-Math.abs(b.resolution.id-480));
  if(!box.isConnected)return;if(!f.length)throw Error('fara');
  const el_v=el('video',{controls:true,autoplay:true,src:f[0].fileUrl});el_v.setAttribute('playsinline','');el_v.onplay=hub_stopRadio;box.insertBefore(el_v,box.querySelector('.bar'));el_v.focus();btn.remove()}
 catch{if(box.isConnected){btn.disabled=false;btn.textContent='Nu merge aici; deschide la sursă'}}}
function invata_pt(id,n,host){const base='https://'+host;return{id,n,ph:'Caută o lecție…',load:async({q,page})=>{
 const p='licenceOneOf=1&licenceOneOf=2&licenceOneOf=7&nsfw=false&isLocal=true&count=24&start='+page*24;
 const j=await hub_json(base+(q?'/api/v1/search/videos?searchTarget=local&search='+encodeURIComponent(q)+'&':'/api/v1/videos?sort=-views&')+p);
 const items=(j.data||[]).filter(x=>!x.nsfw&&x.licence&&invata_PT[x.licence.id]).map(x=>{
  const who=hub_text((x.account||{}).displayName||(x.channel||{}).displayName),lic=invata_PT[x.licence.id];
  return{t:hub_text(x.name),s:[who,x.duration?Math.max(1,Math.round(x.duration/60))+' min':''].filter(Boolean).join(' · '),d:hub_text(x.description||x.truncatedDescription).slice(0,600),
   img:x.thumbnailPath?hub_url(base+x.thumbnailPath):'',ic:'🎬',lic:lic+(who?' · '+who:'')+' · '+host,href:base+'/videos/watch/'+x.uuid,hrefText:'↗ Pagina lecției',
   actions:[['▶ Redă aici',e=>invata_reda(base,x.uuid,e.target)]]}});
 return{items,more:j.total>(page+1)*24}}}}

/* ---------- Wikimedia Commons: numai video cu licență liberă ---------- */
function invata_video(x){const i=(x.videoinfo||[])[0];if(!i)return null;
 const m=i.extmetadata||{},v=k=>hub_text(m[k]&&m[k].value),lic=v('LicenseShortName');if(!invata_free(lic)&&!invata_free(v('License')))return null;
 const d=(i.derivatives||[]).filter(z=>/webm/.test(z.type||'')&&z.height<=480&&hub_url(z.src)).sort((a,b)=>b.height-a.height)[0];
 const src=d?d.src:hub_url(i.url);if(!src)return null;const who=v('Artist').slice(0,80);
 return{t:String(x.title).replace(/^[^:]+:/,'').replace(/\.\w{2,5}$/,'').replace(/_/g,' '),s:who,img:hub_url(i.thumburl),video:src,ic:'🎬',
  lic:lic+(who?' · '+who:'')+' · Wikimedia Commons',href:hub_url(i.descriptionurl),hrefText:'↗ Pagina fișierului'}}
function invata_commons(id,n,words){return{id,n,ph:'Caută în video…',load:async({q,page})=>{
 const j=await invata_wiki('commons.wikimedia.org',{action:'query',generator:'search',gsrnamespace:6,gsrsearch:'filetype:video '+words+' '+q.replace(/[:"|\\]/g,' '),gsrlimit:20,gsroffset:page*20,
  prop:'videoinfo',viprop:'url|extmetadata|derivatives',viurlwidth:400,viextmetadatafilter:'LicenseShortName|License|Artist'});
 return{items:((j.query||{}).pages||[]).sort((a,b)=>a.index-b.index).map(invata_video).filter(Boolean),more:!!j.continue}}}}

/* ---------- Zenodo: lecții și materiale de curs cu licență liberă ---------- */
function invata_zen(id,n,query){return{id,n,ph:'Caută (mai ales în engleză)…',load:async({q,page})=>{
 const words=q.replace(new RegExp('[^'+window.UBQ_U.L+window.UBQ_U.N+' -]','gu'),' ').trim();
 const j=await hub_json('https://zenodo.org/api/records?'+invata_qs({q:query+' AND resource_type.type:lesson'+(words?' AND ('+words+')':''),size:25,page:page+1,sort:'mostviewed'}));
 const h=j.hits||{};
 const items=(h.hits||[]).map(r=>{const m=r.metadata||{},l=(m.license||{}).id||'';if(!invata_free(l)||m.access_right&&m.access_right!=='open')return null;
  const who=(m.creators||[]).slice(0,3).map(c=>hub_text(c.name)).join('; ');
  return{t:hub_text(m.title),s:[who,String(m.publication_date||'').slice(0,4)].filter(Boolean).join(' · '),d:hub_text(m.description).slice(0,900),ic:'📚',
   lic:l.toUpperCase()+' · Zenodo',href:hub_url((r.links||{}).self_html),hrefText:'↗ Materialele pe Zenodo'}}).filter(Boolean);
 return{items,more:h.total>(page+1)*25}}}}

/* ---------- OpenAlex: cărți universitare deschise ---------- */
function invata_oa(id,n,lang,field,def){return{id,n,ph:'Caută în titluri și rezumate…',load:async({q,page})=>{
 const s=(q||def||'').replace(/[,|:!]/g,' ').trim();
 const f='type:book,language:'+lang+',open_access.is_oa:true,primary_location.license:cc-by|cc-by-sa|cc0|public-domain'+(field?',primary_topic.field.id:'+field:'')+(s?',title_and_abstract.search:'+s:'');
 const j=await hub_json('https://api.openalex.org/works?'+invata_qs({filter:f,per_page:25,page:page+1,select:'id,title,publication_year,authorships,primary_location,open_access'}));
 const items=(j.results||[]).map(w=>{const l=w.primary_location||{},href=hub_url((w.open_access||{}).oa_url)||hub_url(l.landing_page_url);if(!href||!w.title)return null;
  const who=(w.authorships||[]).slice(0,3).map(a=>hub_text((a.author||{}).display_name)).join(', ');
  return{t:hub_text(w.title).slice(0,180),s:[who,w.publication_year].filter(Boolean).join(' · '),ic:'📗',lic:String(l.license||'').toUpperCase()+' · date OpenAlex (CC0)',href,hrefText:'↗ Deschide cartea'}}).filter(Boolean);
 return{items,more:((j.meta||{}).count||0)>(page+1)*25}}}}

/* ---------- linkuri ---------- */
function invata_linkuri(id,n,list,note){return{id,n,load:async()=>({note,items:list.map(([t,s,href,lic])=>({t,s,href,lic,ic:'🔗',hrefText:'↗ Deschide site-ul'}))})}}
const invata_PHET=(slug,t)=>[t,'Simulări interactive, în română',slug?'https://phet.colorado.edu/ro/simulations/filter?subjects='+slug+'&type=html':'https://phet.colorado.edu/ro/','PhET, University of Colorado Boulder · CC BY 4.0'];

function mod_invata(){start();
 const wb='en.wikibooks.org',wv='en.wikiversity.org',ro='ro.wikibooks.org';
 panel('🎓 Învață gratuit · cursuri video',hub({key:'ubq_invata',
  intro:'Cărți, cursuri și lecții video gratuite, pe materii și niveluri. Româna are prioritate; celelalte sunt mai ales în engleză și franceză.',
  cats:[
   {id:'ro',ic:'🇷🇴',n:'În română',subs:[
    invata_oa('car','Cărți universitare deschise','ro','',''),
    invata_cat('mat','Matematică',ro,'Categorie:Matematică','Wikibooks'),
    invata_cat('eng','Engleză',ro,'Categorie:Engleză','Wikibooks'),
    invata_cat('eco','Economie',ro,'Categorie:Economie','Wikibooks'),
    invata_cauta('wb','Caută în Wikibooks',ro,'Wikibooks','curs')]},
   {id:'video',ic:'🎥',n:'Cursuri video gratuite',subs:[
    invata_linkuri('of','Surse oficiale',[
     ['Harvard CS50 · Informatică','Curs complet cu lecții filmate (engleză)','https://cs50.harvard.edu/x/','CC BY-NC-SA 4.0 · numai link'],
     ['Harvard CS50 · Python','Programare în Python (engleză)','https://cs50.harvard.edu/python/','licența pe pagina cursului · numai link'],
     ['MIT OpenCourseWare · cu lecții video','Cursurile MIT care au filmări (engleză)','https://ocw.mit.edu/search/?f=Lecture%20Videos','CC BY-NC-SA 4.0 · numai link'],
     ['Open Yale Courses','Prelegeri Yale filmate (engleză)','https://oyc.yale.edu/courses','în mare parte CC BY-NC-SA 3.0 · numai link'],
     ['Khan Academy în română','Lecții video și exerciții pentru școală','https://ro.khanacademy.org/','CC BY-NC-SA · numai link']],
     'Gratuite pentru învățat. Licența interzice de regulă folosirea comercială, de aceea aici sunt doar linkuri spre paginile oficiale.'),
    invata_linkuri('yt','Canale YouTube oficiale',[
     ['MIT OpenCourseWare','Prelegeri MIT','https://www.youtube.com/@mitocw'],
     ['CS50','Cursurile de informatică de la Harvard','https://www.youtube.com/@cs50'],
     ['YaleCourses','Prelegeri Yale','https://www.youtube.com/@YaleCourses']].map(a=>a.concat('condițiile YouTube și ale autorului · numai link')))]},
   {id:'wb',ic:'📘',n:'Manuale Wikibooks (engleză)',subs:[['mat','Matematică','Mathematics'],['inf','Informatică','Computing'],['sti','Științe','Science'],['ing','Inginerie','Engineering'],['lim','Limbi străine','Languages'],['uman','Științe umaniste','Humanities'],['soc','Științe sociale','Social sciences']].map(([id,n,c])=>invata_cat(id,n,wb,'Category:Subject:'+c,'Wikibooks'))
     .concat(invata_cat('top','Cărți recomandate',wb,'Category:Featured books','Wikibooks'),invata_cauta('cau','Căutare',wb,'Wikibooks','introduction'))},
   {id:'wv',ic:'🧑‍🏫',n:'Cursuri Wikiversity (engleză)',subs:[['mat','Matematică','Mathematics'],['fiz','Fizică','Physics'],['chi','Chimie','Chemistry'],['bio','Biologie','Biology'],['inf','Informatică','Computer science'],['ist','Istorie','History'],['psi','Psihologie','Psychology'],['eco','Economie','Economics']].map(([id,n,c])=>invata_cat(id,n,wv,'Category:'+c,'Wikiversity'))
     .concat([['pri','Nivel primar','"primary education"'],['gim','Nivel gimnazial și liceal','"secondary education"'],['uni','Nivel universitar','"university course"']].map(([id,n,d])=>invata_cauta(id,n,wv,'Wikiversity',d)))},
   {id:'pt',ic:'🎬',n:'Lecții video (licență liberă)',subs:[
    invata_pt('ble','Grafică 3D cu Blender (EN)','video.blender.org'),
    invata_commons('mate','Matematică (Commons)','mathematics lecture'),
    invata_commons('fizi','Fizică (Commons)','physics lecture'),
    invata_commons('prel','Prelegeri (Commons)','lecture university'),
    invata_linkuri('sco','PeerTube școlar (FR)',[['Științe și tehnologie','Lecții video ale profesorilor','https://tube-sciences-technologies.apps.education.fr/'],['Limbi străine','Lecții video ale profesorilor','https://tube-langues-vivantes.apps.education.fr/'],['Educație digitală','Lecții video ale profesorilor','https://tube-numerique-educatif.apps.education.fr/']].map(a=>a.concat('licență pe fiecare video · numai link')),'Platformele video ale Ministerului Educației din Franța.')]},
   {id:'zen',ic:'📚',n:'Materiale de curs',subs:[
    invata_zen('ro','În română','metadata.languages.id:ron'),
    invata_zen('prog','Programare','(python OR programming)'),
    invata_zen('date','Date și statistică','(statistics OR "data analysis")'),
    invata_zen('ia','Inteligență artificială','("machine learning" OR "artificial intelligence")'),
    invata_zen('med','Sănătate','(health OR medicine)'),
    invata_zen('mediu','Mediu și climă','(climate OR environment)'),
    invata_zen('stiinta','Știință deschisă','"open science"')]},
   {id:'uni',ic:'📗',n:'Cărți universitare (engleză)',subs:[['mat','Matematică',26],['inf','Informatică',17],['fiz','Fizică și astronomie',31],['bio','Biologie și agricultură',11],['chi','Chimie',16],['ing','Inginerie',22],['med','Medicină',27],['soc','Științe sociale',33],['art','Arte și umanioare',12],['eco','Economie',20]].map(([id,n,f])=>invata_oa(id,n,'en',f,'textbook'))},
   {id:'link',ic:'🔗',n:'Alte resurse',subs:[
    invata_linkuri('sim','Simulări PhET',[invata_PHET('','Toate simulările'),invata_PHET('physics','Fizică'),invata_PHET('chemistry','Chimie'),invata_PHET('math-and-statistics','Matematică'),invata_PHET('biology','Biologie'),invata_PHET('earth-and-space','Pământ și spațiu')]),
    invata_linkuri('nc','Cursuri (numai necomercial)',[
     ['Khan Academy în română','Lecții și exerciții pentru școală','https://ro.khanacademy.org/','CC BY-NC-SA · numai link'],
     ['MIT OpenCourseWare','Cursuri universitare complete (engleză)','https://ocw.mit.edu/','CC BY-NC-SA · numai link'],
     ['OpenLearn','Cursuri scurte ale Open University (engleză)','https://www.open.edu/openlearn/','în mare parte CC BY-NC-SA · numai link'],
     ['LibreTexts','Manuale universitare (engleză)','https://libretexts.org/','licențe diferite, adesea NC · numai link']],'Aceste resurse sunt gratuite, dar licența lor limitează reutilizarea: aici sunt doar linkuri.'),
    invata_linkuri('cat','Cataloage de cărți deschise',[
     ['DOAB','Catalogul cărților academice cu acces deschis','https://www.doabooks.org/','licență pe fiecare carte'],
     ['OAPEN','Bibliotecă de cărți academice deschise','https://library.oapen.org/','licență pe fiecare carte']])]}],
  foot:[['Wikibooks (CC BY-SA)','https://ro.wikibooks.org/'],['Wikiversity (CC BY-SA)',"https://en.wikiversity.org/"],['Wikimedia Commons','https://commons.wikimedia.org/'],['Blender Video','https://video.blender.org/'],['Zenodo','https://zenodo.org/'],['OpenAlex (CC0)','https://openalex.org/']].map(([t,u])=>hub_link(t,u,''))}))}
