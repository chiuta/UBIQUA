/* 🎼 Muzică liberă: piese de ascultat direct în fișă, numai cu licență liberă pe fiecare fișier.
   Surse fără cheie și cu CORS, apelate direct din browser și numai când deschizi rubrica:
   Wikimedia Commons (API MediaWiki; sunetul se ia ca MP3 transcodat, pentru iOS și televizoare),
   Internet Archive (numai elemente cu licenseurl CC0, domeniu public, CC BY sau CC BY-SA)
   și Openverse (cc0, pdm, by, by-sa; fără cont are foarte puține căutări pe zi).
   SPDX-License-Identifier: Apache-2.0 */
const muzica_AGENT='UBIQUA (https://ubiqua.fediverse.ro)';
const muzica_BAD=/porn|goregrind|\bgore\b|xxx|erotic|\bsex\b|nsfw|fuck|nazi/i;
/* la răsfoire se scot vorbirea, pronunțiile, probele de acordaj și imnurile (au rubrica lor) */
const muzica_NOMUSIC=/pronunciation|spoken|interview|entrevista|inleiding|\blecture\b|speech|podcast|audiobook|tuning|skala|open strings|\bchords\b|anthem|himno|march of the volunteers|hayrenik|istikl|kimi ga yo|toque de bandera|honores a la|国歌|national banner song/i;
const muzica_IALIC='licenseurl:(*creativecommons.org\\/licenses\\/by\\/* OR *creativecommons.org\\/licenses\\/by-sa\\/* OR *creativecommons.org\\/publicdomain\\/* OR *creativecommons.org\\/licenses\\/publicdomain*)';
const muzica_CSS=`.muzica-list{display:flex;flex-wrap:wrap;margin:6px -3px}.muzica-list button{margin:3px;text-align:left;max-width:100%;white-space:normal;overflow-wrap:anywhere}
.muzica-list button.on{font-weight:700;background:#ffb703;color:#111}`;
let muzica_root=null;

/* ---------- ajutoare ---------- */
const muzica_words=v=>String(v||'').toLowerCase().replace(/[\s!-\/:-@\[-`{-~„”“«»’‘–—…]+/g,' ').trim().split(' ').filter(Boolean).slice(0,6);
const muzica_dur=s=>{if(/:/.test(s))return String(s).slice(0,9);s=Math.round(+s||0);return s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):''};
const muzica_free=c=>/^(cc0|cc-zero|pd|cc-pd-mark|cc-by(-sa)?(-\d[\w.-]*)?)$/i.test(c);
/* cerere JSON; mai încearcă de cel mult două ori la o pană de rețea, la 502–504 sau la 429 cu o pauză scurtă anunțată
   (antetul Retry-After, pe care Wikimedia îl face vizibil browserului; Openverse nu, deci acolo nu se insistă) */
async function muzica_get(url,opt,alive){
 for(let k=0;;k++){
  let r=null,err=null;
  try{r=await fetch(url,Object.assign({signal:AbortSignal.timeout(25000)},opt))}catch(e){err=e}
  if(r&&r.ok)return r.json();
  const ra=r&&r.status===429?+r.headers.get('retry-after')||0:0;
  const wait=r?(ra&&ra<=10?ra:r.status>=502&&r.status<=504?2:0):/Timeout|Abort/.test(err.name)?0:2;
  if(!wait||k>=2||(alive&&!alive()))throw err||Error(r.status);
  await new Promise(ok=>setTimeout(ok,wait*1000*(k+1)))}}

/* ---------- Wikimedia Commons ---------- */
const muzica_BUSY=/too-busy|ratelimited/;
function muzica_fromCommons(p,min,search){
 const i=p&&p.videoinfo&&p.videoinfo[0];if(!i)return null;
 const m=i.extmetadata||{},v=k=>hub_text(m[k]&&m[k].value);
 const code=v('License').toLowerCase(),short=v('LicenseShortName');
 if(!muzica_free(code)&&!(!code&&/^(public domain|cc0|cc by(-sa)? \d\.\d)/i.test(short)))return null;
 const url=hub_url(i.url),dur=+i.duration||0;if(!url||dur<min)return null;
 const name=String(p.title||'').replace(/^[^:]+:/,'').replace(/\.\w{2,5}$/,'').replace(/_/g,' ').replace(/\s*\(ISRC [^)]*\)/i,'').trim();
 if(muzica_BAD.test(name)||(!search&&muzica_NOMUSIC.test(name)))return null;
 const mp3=[].concat(i.derivatives||[]).find(d=>/audio\/mpeg/.test(d.type)&&hub_url(d.src));
 const who=/^unknown/i.test(v('Artist'))?'':v('Artist').slice(0,90),lic=/^public domain/i.test(short)?'Domeniu public':short||code.toUpperCase(),lu=hub_url(v('LicenseUrl').replace(/^http:/,'https:'));
 return{t:name.slice(0,140),s:[who,muzica_dur(dur)].filter(Boolean).join(' · '),audio:mp3?mp3.src:url,
  d:'Licență: '+lic+(lu?' ('+lu+')':'')+'.'+(v('Restrictions')?' Pot exista și alte restricții: '+v('Restrictions')+'.':''),
  href:hub_url(i.descriptionurl),hrefText:'📄 Fișierul pe Wikimedia Commons',lic:lic+(who?' · '+who.slice(0,50):'')+' · Wikimedia Commons',
  actions:[['▶ Redă / ⏸ Pauză',muzica_toggle]]}}
function muzica_commons(base,o){o=o||{};return async({q,page,alive})=>{
 const words=muzica_words(q).join(' '),u=new URL('https://commons.wikimedia.org/w/api.php');
 const set={action:'query',format:'json',formatversion:'2',origin:'*',generator:'search',gsrnamespace:'6',gsrlimit:'30',gsroffset:String(page*30),
  gsrsearch:'filetype:audio -filemime:audio/midi filesize:>'+(o.kb||200)+' '+(words||base),gsrsort:words?'relevance':'incoming_links_desc',
  prop:'videoinfo',viprop:'url|size|extmetadata|derivatives',viextmetadatafilter:'License|LicenseShortName|LicenseUrl|Artist|Restrictions'};
 for(const k in set)u.searchParams.set(k,set[k]);
 /* motorul de căutare răspunde uneori „prea ocupat”: mai încercăm de două ori, cu pauză */
 let j;for(let k=0;;k++){j=await muzica_get(u.href,{headers:{'Api-User-Agent':muzica_AGENT}},alive);
  if(!(j.error&&muzica_BUSY.test(j.error.code))||k>=2||!alive())break;await new Promise(ok=>setTimeout(ok,3000*(k+1)))}
 if(j.error)throw Error(muzica_BUSY.test(j.error.code)?'429':'api');
 const pages=[].concat((j.query&&j.query.pages)||[]).sort((a,b)=>(a.index||0)-(b.index||0));
 /* același titlu în mai multe formate apare o singură dată */
 const seen={},items=pages.map(p=>muzica_fromCommons(p,o.min===undefined?30:o.min,!!words)).filter(x=>x&&!seen[x.t.toLowerCase()]&&(seen[x.t.toLowerCase()]=1));
 return{items,more:!!j.continue}}}

/* ---------- Internet Archive: albume de netlabel și Musopen ---------- */
function muzica_iaLic(u){const s=String([].concat(u||'')[0]);
 const m=/creativecommons\.org\/(?:licenses\/(by(?:-sa)?)\/(\d\.\d)|publicdomain\/(zero|mark)\/|licenses\/publicdomain)/i.exec(s);
 if(!m)return null;
 return{n:m[1]?'CC '+m[1].toUpperCase()+' '+m[2]:m[3]==='zero'?'CC0':'Domeniu public',u:hub_url(s.replace(/^http:/,'https:'))}}
function muzica_fromIA(d){
 const id=String((d&&d.identifier)||''),lic=muzica_iaLic(d&&d.licenseurl);if(!lic||!/^[\w.-]+$/.test(id))return null;
 const title=hub_text(String([].concat(d.title||id)[0]));if(muzica_BAD.test(title+' '+id))return null;
 const who=hub_text([].concat(d.creator||[]).join(', ')).slice(0,90);
 return{t:title.slice(0,140),s:[who,d.year].filter(Boolean).join(' · '),img:'https://archive.org/services/img/'+id,fit:true,ic:'💿',
  d:'Licență: '+lic.n+' ('+lic.u+'), marcată de cine a publicat albumul pe Internet Archive.',
  href:'https://archive.org/details/'+id,hrefText:'📄 Albumul pe Internet Archive',lic:lic.n+(who?' · '+who.slice(0,50):'')+' · Internet Archive',
  actions:[['▶ Ascultă piesele',()=>muzica_album(id)]]}}
function muzica_ia(base){return async({q,page,alive})=>{
 const w=muzica_words(q).join(' AND '),u=new URL('https://archive.org/advancedsearch.php'),p=u.searchParams;
 p.set('q',['mediatype:audio',base,w&&`(title:(${w}) OR creator:(${w}) OR subject:(${w}))`,muzica_IALIC,'-access-restricted-item:true','-subject:(porn OR pornogrind OR goregrind OR gore OR erotic OR erotica OR nsfw)'].filter(Boolean).join(' AND '));
 for(const f of['identifier','title','creator','year','licenseurl'])p.append('fl[]',f);
 p.append('sort[]','downloads desc');p.set('rows','20');p.set('page',String(page+1));p.set('output','json');
 const r=(await muzica_get(u.href,null,alive)).response;if(!r||!Array.isArray(r.docs))throw Error('format');
 return{items:r.docs.map(muzica_fromIA).filter(Boolean),more:(page+1)*20<Math.min(+r.numFound||0,9000)}}}
/* piesele unui album: câte un fișier pe piesă, de preferat MP3 */
function muzica_tracks(files){const g={};
 for(const f of[].concat(files||[])){if(!f||typeof f.name!=='string'||f.private==='true'||!/\.(mp3|ogg|m4a|flac)$/i.test(f.name))continue;
  const base=String(f.source==='derivative'&&f.original?f.original:f.name).replace(/\.[^./]*$/,'');
  const rank=/\.mp3$/i.test(f.name)?(f.source==='original'?0:1):/\.ogg$/i.test(f.name)?2:/\.m4a$/i.test(f.name)?3:4;
  const o=g[base];if(!o||rank<o.rank)g[base]={rank,name:f.name,title:f.title||(o&&o.title),len:f.length};else if(!o.title&&f.title)o.title=f.title}
 return Object.keys(g).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(k=>Object.assign(g[k],{title:hub_text(String([].concat(g[k].title||k.split('/').pop())[0])).slice(0,120)}))}
async function muzica_album(id){
 const box=muzica_root&&muzica_root.querySelector('.hub-detail');if(!box||box.querySelector('.muzica-player'))return;
 const st=P('Încarc lista pieselor…'),wrap=el('div',{className:'muzica-player'},st);st.setAttribute('role','status');
 box.insertBefore(wrap,box.querySelector('.bar'));
 try{
  const j=await muzica_get('https://archive.org/metadata/'+encodeURIComponent(id),null,()=>wrap.isConnected);
  if(!wrap.isConnected)return;
  const md=j.metadata||{};if(j.is_dark||String(md['access-restricted-item'])==='true'||!muzica_iaLic(md.licenseurl))throw Error('lic');
  const all=muzica_tracks(j.files),tracks=all.slice(0,100);if(!tracks.length){st.textContent='Albumul nu are fișiere audio care pot fi redate aici.';return}
  const audio=el('audio',{controls:true,preload:'none'}),list=el('div',{className:'muzica-list'});let cur=0;
  const src=t=>`https://archive.org/download/${id}/${t.name.split('/').map(encodeURIComponent).join('/')}`;
  const pick=(k,go)=>{cur=k;audio.src=src(tracks[k]);[].forEach.call(list.children,(b,n)=>b.classList.toggle('on',n===k));st.textContent=`Piesa ${k+1} din ${tracks.length}: ${tracks[k].title}`;
   if(go){const p=audio.play();if(p&&p.catch)p.catch(()=>{})}};
  tracks.forEach((t,k)=>list.append(B(`${k+1}. ${t.title}${muzica_dur(t.len)?' ('+muzica_dur(t.len)+')':''}`,()=>pick(k,true))));
  audio.onplay=hub_stopRadio;audio.onended=()=>{if(cur+1<tracks.length)pick(cur+1,true)};
  wrap.replaceChildren(st,audio,el('div',{className:'bar'},B('▶ Redă / ⏸ Pauză',muzica_toggle),B('⏭ Următoarea',()=>pick((cur+1)%tracks.length,true))),list,
   ...(all.length>tracks.length?[P(`Sunt afișate primele ${tracks.length} piese din ${all.length}; restul sunt pe pagina albumului.`)]:[]));
  pick(0,false);const f=list.querySelector('button');if(f)f.focus({preventScroll:true})
 }catch(e){if(wrap.isConnected)st.textContent=e&&e.message==='lic'?'Albumul nu mai are o licență liberă.':'Nu am putut încărca lista pieselor. Închide fișa și încearcă din nou.'}}
/* telecomanda nu ajunge la butoanele native ale playerului: buton propriu */
function muzica_toggle(){const a=muzica_root&&muzica_root.querySelector('.hub-detail audio');if(!a)return;
 if(!a.paused)return a.pause();const p=a.play();if(p&&p.catch)p.catch(()=>{})}

/* ---------- Openverse (audio, categoria muzică): puține căutări pe zi fără cont, deci ținute minte 24 de ore ---------- */
function muzica_fromOV(r){
 const lic=String((r&&r.license)||''),audio=hub_url(r&&r.url);if(!/^(cc0|pdm|by|by-sa)$/.test(lic)||!audio)return null;
 const title=hub_text(r.title)||'Fără titlu';if(muzica_BAD.test(title))return null;
 const name=lic==='cc0'?'CC0':lic==='pdm'?'Domeniu public':'CC '+lic.toUpperCase()+(r.license_version?' '+r.license_version:'');
 const who=hub_text(r.creator).slice(0,90),src=hub_text(r.source||r.provider).replace(/^./,c=>c.toUpperCase())||'sursă',lu=hub_url(r.license_url);
 return{t:title.slice(0,140),s:[who,muzica_dur((+r.duration||0)/1000)].filter(Boolean).join(' · '),audio,
  d:'Licență: '+name+(lu?' ('+lu+')':'')+'. Openverse nu verifică licențele: controlează marcajul pe pagina sursei.',
  href:hub_url(r.foreign_landing_url),hrefText:'📄 Pagina piesei',lic:name+(who?' · '+who.slice(0,50):'')+' · '+src+' prin Openverse',
  actions:[['▶ Redă / ⏸ Pauză',muzica_toggle]]}}
async function muzica_openverse({q,page,alive}){
 const w=muzica_words(q).join(' ');
 if(!w)return{items:[],note:el('div',{},P('Scrie un cuvânt și apasă „Caută” sau alege unul de mai jos. Openverse primește fără cont numai câteva căutări pe zi; rezultatele se țin 24 de ore pe acest dispozitiv.'),
  el('div',{className:'muzica-list'},...['piano','jazz','lullaby','guitar','choir','meditation'].map(x=>B(x,()=>muzica_search(x)))))};
 const key=page+'|'+w,saved=store.get('ubq_muzica_ov',{});let hit=saved[key];
 if(!hit||!(Date.now()-hit.at<864e5)){
  const j=await muzica_get(`https://api.openverse.org/v1/audio/?q=${encodeURIComponent(w)}&license=cc0,pdm,by,by-sa&category=music&page_size=20&page=${page+1}`,null,alive);
  if(!Array.isArray(j.results))throw Error('format');
  hit={at:Date.now(),items:j.results.map(r=>({license:r.license,license_version:r.license_version,license_url:r.license_url,url:r.url,title:r.title,creator:r.creator,source:r.source,duration:r.duration,foreign_landing_url:r.foreign_landing_url})),more:page+1<Math.min(+j.page_count||0,12)};
  const keys=Object.keys(saved).filter(k=>Date.now()-saved[k].at<864e5).sort((a,b)=>saved[b].at-saved[a].at).slice(0,7),keep={};for(const k of keys)keep[k]=saved[k];keep[key]=hit;store.set('ubq_muzica_ov',keep)}
 return{items:hit.items.map(muzica_fromOV).filter(Boolean),more:hit.more}}

/* pune cuvântul în căsuța de căutare a rubricii și caută (util mai ales cu telecomanda) */
function muzica_search(w){const i=muzica_root&&muzica_root.querySelector('.hub-search input');if(!i)return;i.value=w;i.nextElementSibling.click()}

/* ---------- categorii și subcategorii ---------- */
const muzica_cm=(id,n,base,o)=>({id,n,load:muzica_commons(base,o)});
const muzica_dc=(id,n,cat,o)=>muzica_cm(id,n,`deepcategory:"${cat}"`,o);
const muzica_nl=(id,n,subj)=>({id,n,load:muzica_ia(`collection:netlabels AND subject:(${subj})`)});
function muzica_cats(){return[
 {id:'clasica',ic:'🎻',n:'Clasică',subs:[
  ...[['bach','Bach','Compositions by Johann Sebastian Bach'],['mozart','Mozart','Compositions by Wolfgang Amadeus Mozart'],['beethoven','Beethoven','Compositions by Ludwig van Beethoven'],
   ['chopin','Chopin','Compositions by Frédéric Chopin'],['vivaldi','Vivaldi','Compositions by Antonio Vivaldi'],['ceaikovski','Ceaikovski','Compositions by Pyotr Ilyich Tchaikovsky'],
   ['schubert','Schubert','Compositions by Franz Schubert'],['debussy','Debussy','Compositions by Claude Debussy'],['handel','Händel','Compositions by Georg Friedrich Händel'],
   ['liszt','Liszt','Compositions by Franz Liszt'],['brahms','Brahms','Compositions by Johannes Brahms']].map(x=>muzica_dc(x[0],x[1],x[2])),
  {id:'musopen',n:'Musopen (albume)',load:muzica_ia('collection:musopen')}]},
 {id:'lume',ic:'🌍',n:'Muzica lumii',subs:[
  muzica_cm('japonia','Japonia (shakuhachi)','shakuhachi',{min:25}),
  muzica_cm('china','China (erhu)','erhu',{min:25}),
  muzica_dc('craciun','Colinde de Crăciun','Christmas carols',{min:20}),
  muzica_dc('indonezia','Indonezia (gamelan)','Gamelan',{min:25,kb:1000}),
  muzica_dc('gutural','Cânt gutural (Tuva)','Throat singing',{min:15}),
  /* Irlanda: numai categoriile directe (subcategoriile aduc polci suedeze și cântece americane) */
  muzica_cm('irlanda','Irlanda','incategory:"Folk music of Ireland|Music of Ireland|Irish folk songs|Irish traditional music|Irish dance music"',{min:25}),
  muzica_cm('scotia','Scoția','deepcategory:"Music of Scotland" -incategory:"This Land Is Your Land"',{min:25}),
  ...[['india','India (carnatică)','Carnatic music'],['iran','Iran','Music of Iran'],['armenia','Armenia','Music of Armenia'],['turcia','Turcia','Music of Turkey'],['grecia','Grecia','Music of Greece'],['ucraina','Ucraina','Folk music of Ukraine'],
   ['klezmer','Klezmer','Klezmer'],['spania','Spania (flamenco)','Flamenco'],['argentina','Argentina (tango)','Tango'],
   ['brazilia','Brazilia (samba)','Samba']].map(x=>muzica_dc(x[0],x[1],x[2],{min:25}))]},
 {id:'ro',ic:'🎶',n:'Românească',subs:[
  muzica_dc('muzica','Muzică din România','Music of Romania',{min:20}),
  muzica_cm('enescu','George Enescu','Enescu'),
  muzica_cm('ivanovici','Iosif Ivanovici','Ivanovici',{min:20}),
  muzica_cm('porumbescu','Ciprian Porumbescu','Porumbescu',{min:20})]},
 {id:'jazz',ic:'🎷',n:'Jazz și blues',subs:[
  muzica_cm('jazz','Jazz de început','"jazz band"'),
  muzica_dc('ragtime','Ragtime','Ragtime'),
  muzica_cm('joplin','Scott Joplin','"Scott Joplin"'),
  muzica_dc('blues','Blues','Blues'),
  muzica_cm('bigband','Big band','"big band"'),
  muzica_nl('netjazz','Netlabel jazz','jazz')]},
 {id:'electro',ic:'🎛',n:'Electronică și netlabels',subs:[
  muzica_nl('ambient','Ambient','ambient'),muzica_nl('electronica','Electronică','electronic'),muzica_nl('downtempo','Downtempo','downtempo'),
  muzica_nl('chiptune','Chiptune (8 biți)','chiptune OR "8bit" OR "8-bit"'),muzica_nl('techno','Techno','techno'),muzica_nl('dub','Dub','dub'),
  muzica_nl('experimental','Experimental','experimental'),muzica_nl('rock','Rock','rock'),muzica_nl('folk','Folk','folk'),muzica_nl('hiphop','Hip-hop','"hip hop" OR hip-hop OR hiphop')]},
 {id:'instr',ic:'🎹',n:'Instrumente',subs:[
  muzica_dc('pian','Pian','Audio files of piano music'),
  muzica_dc('vioara','Vioară','Audio files of violin music'),
  muzica_dc('violoncel','Violoncel','Cello music'),
  muzica_dc('orga','Orgă','Organ music'),
  muzica_dc('chitara','Chitară','Guitar music',{min:20}),
  muzica_dc('flaut','Flaut','Flute music',{min:20}),
  muzica_dc('harpa','Harpă','Harp music',{min:15}),
  muzica_dc('acordeon','Acordeon','Accordion music',{min:20}),
  muzica_dc('cimpoi','Cimpoi','Bagpipes',{min:15}),
  muzica_dc('nai','Nai','Panpipes',{min:15}),
  muzica_cm('sitar','Sitar','sitar',{min:15})]},
 {id:'relax',ic:'🌙',n:'Relaxare',subs:[
  muzica_nl('meditatie','Meditație','meditation OR relax OR relaxation OR meditative'),
  muzica_nl('newage','New age','"new age" OR newage'),
  {id:'somn',n:'Ambient liniștit',load:muzica_ia('collection:netlabels AND subject:(ambient) AND subject:(calm OR sleep OR peaceful OR quiet OR relaxing)')},
  muzica_dc('satie','Satie','Compositions by Erik Satie'),
  muzica_cm('nocturne','Nocturne','intitle:nocturne'),
  muzica_cm('boluri','Boluri tibetane','"singing bowl"',{min:10})]},
 {id:'cauta',ic:'🔎',n:'Caută',subs:[
  {id:'commons',n:'Wikimedia Commons',ph:'Compozitor, piesă, instrument, țară…',load:muzica_commons('deepcategory:"Featured sounds"',{min:20})},
  {id:'netlabel',n:'Internet Archive (netlabels)',ph:'Artist, album sau gen…',load:muzica_ia('collection:netlabels')},
  {id:'openverse',n:'Openverse',ph:'Cuvânt în engleză…',load:muzica_openverse}]}]}

function mod_muzica(){start();
 if(!document.getElementById('muzicacss'))document.head.append(el('style',{id:'muzicacss',textContent:muzica_CSS}));
 muzica_root=hub({key:'ubq_muzica',intro:'Muzică de ascultat direct aici, numai cu licență liberă pe fiecare fișier (domeniu public, CC0, CC BY, CC BY-SA). Autorul și licența sunt pe fiecare fișă. Cererile merg direct la Wikimedia, Internet Archive sau Openverse.',
  cats:muzica_cats(),
  foot:[hub_link('Wikimedia Commons','https://commons.wikimedia.org/',''),hub_link('Internet Archive','https://archive.org/details/netlabels',''),hub_link('Musopen','https://musopen.org/',''),hub_link('Openverse','https://openverse.org/',''),hub_link('Licențele Creative Commons','https://creativecommons.org/licenses/','')]});
 panel('🎼 Muzică liberă',muzica_root)}
