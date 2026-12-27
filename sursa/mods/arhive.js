/* 📼 Arhive TV publice. Redare în aplicație numai din surse cu licență liberă sau domeniu public;
   celelalte arhive se deschid pe site-ul deținătorului. Nimic nu se copiază și nu trece prin intermediari. */
const arhive_KEY='ubq_arhive';
const arhive_SRC=[
 {id:'cc',cc:'DE',t:'Televiziuni publice germane: clipuri libere',lang:'germană',site:'https://commons.wikimedia.org/wiki/Category:Creative_Commons_videos_by_German_public_broadcasting',
  d:'Terra X (ZDF), tagesschau, BR și alții, sub licențe Creative Commons, de pe Wikimedia Commons. Autorul și licența apar la fiecare clip.'},
 {id:'mvw',cc:'DE',t:'Mediateci publice germane și ARTE: căutare',lang:'germană sau franceză',site:'https://mediathekviewweb.de/',
  d:'Căutare în ARD, ZDF, ARTE, 3sat, KiKA și altele prin proiectul independent MediathekViewWeb. Clipurile se văd pe site-ul postului, doar pentru uz privat; multe sunt limitate în timp sau pe țară.'},
 {id:'ob',cc:'NL',t:'Open Beelden: arhiva audiovizuală olandeză',lang:'olandeză sau engleză',site:'https://www.openbeelden.nl/',
  d:'Jurnale și filme de arhivă de la Sound & Vision, în domeniul public sau sub Creative Commons (unele licențe interzic folosirea comercială).'},
 {id:'nasa',cc:'US',t:'NASA: biblioteca video',lang:'engleză',site:'https://images.nasa.gov/',
  d:'Material NASA, de regulă fără drepturi de autor în SUA; unele clipuri conțin material al altora. NASA nu susține această aplicație.'},
 {id:'eso',cc:'INT',t:'ESO: Observatorul European Austral',lang:'engleză',site:'https://www.eso.org/public/videos/',
  d:'Filmele ESO, sub licența Creative Commons Attribution 4.0. Creditul apare sub player.'},
 {id:'ccc',cc:'INT',t:'media.ccc.de: conferințe',lang:'engleză sau germană',site:'https://media.ccc.de/',
  d:'Prelegeri publicate de Chaos Computer Club. Licența este cea de pe pagina fiecărei prelegeri (de regulă CC BY 4.0).'}
];
/* arhivele oficiale pe țări: doar legături */
const arhive_LINKS={
 RO:[['TVR+ (cere cont gratuit)','https://tvrplus.ro/']],
 MD:[['TeleRadio-Moldova','https://trm.md/']],
 DE:[['ARD Mediathek','https://www.ardmediathek.de/'],['ZDF','https://www.zdf.de/'],['Terra X cu licență liberă','https://terrax-cc.zdf.de/'],['Deutsche Welle','https://www.dw.com/']],
 AT:[['ORF ON','https://on.orf.at/']],
 CH:[['SRF Play','https://www.srf.ch/play/'],['RTS Play','https://www.rts.ch/play/'],['RSI Play','https://www.rsi.ch/play/']],
 FR:[['france.tv','https://www.france.tv/'],['INA','https://www.ina.fr/'],['ARTE','https://www.arte.tv/'],['France 24','https://www.france24.com/']],
 GB:[['BBC Archive','https://www.bbc.co.uk/archive/']],
 IE:[['RTÉ Player','https://www.rte.ie/player/']],
 BE:[['VRT MAX','https://www.vrt.be/vrtmax/'],['RTBF Auvio','https://auvio.rtbf.be/']],
 NL:[['Open Beelden','https://www.openbeelden.nl/'],['NPO Start','https://npo.nl/start']],
 IT:[['RaiPlay','https://www.raiplay.it/']],
 ES:[['RTVE Play','https://www.rtve.es/play/'],['3Cat','https://www.3cat.cat/3cat/'],['EITB','https://www.eitb.eus/']],
 PT:[['RTP Arquivos','https://arquivos.rtp.pt/']],
 SE:[['SVT Play','https://www.svtplay.se/'],['Filmarkivet','https://www.filmarkivet.se/']],
 NO:[['NRK TV','https://tv.nrk.no/']],
 DK:[['DR TV','https://www.dr.dk/drtv/']],
 IS:[['RÚV','https://www.ruv.is/']],
 FI:[['Yle Areena','https://areena.yle.fi/']],
 EE:[['ERR Arhiiv','https://arhiiv.err.ee/']],
 LV:[['LSM Replay','https://replay.lsm.lv/']],
 LT:[['LRT Mediateka','https://www.lrt.lt/mediateka']],
 PL:[['TVP VOD','https://vod.tvp.pl/']],
 CZ:[['Česká televize','https://www.ceskatelevize.cz/ivysilani/']],
 SK:[['STVR','https://www.stvr.sk/']],
 HU:[['MédiaKlikk','https://mediaklikk.hu/']],
 SI:[['RTV SLO','https://www.rtvslo.si/']],
 HR:[['HRT','https://www.hrt.hr/']],
 RS:[['RTS','https://www.rts.rs/']],
 GR:[['Arhiva ERT','https://archive.ert.gr/']],
 UA:[['Suspilne','https://suspilne.media/']],
 IL:[['Kan','https://www.kan.org.il/']],
 TR:[['TRT İzle','https://www.trtizle.com/']],
 US:[['PBS','https://www.pbs.org/'],['American Archive of Public Broadcasting','https://americanarchive.org/']],
 CA:[['CBC Archives','https://www.cbc.ca/archives']],
 AU:[['ABC iview','https://iview.abc.net.au/']],
 NZ:[['NZ On Screen','https://www.nzonscreen.com/']],
 JP:[['NHK World-Japan','https://www3.nhk.or.jp/nhkworld/']],
 BR:[['TV Brasil','https://tvbrasil.ebc.com.br/']],
 INT:[['TED (se vede pe ted.com)','https://www.ted.com/talks'],['ESO','https://www.eso.org/public/videos/'],['ESA','https://www.esa.int/ESA_Multimedia/Videos'],['media.ccc.de','https://media.ccc.de/']]
};
const arhive_CHANNELS=['ARD','ZDF','ARTE.DE','ARTE.FR','3Sat','KiKA','PHOENIX','BR','HR','MDR','NDR','RBB','SR','SWR','WDR','DW','ORF','SRF'];

function mod_arhive(){
 start();
 const saved=store.get(arhive_KEY,{});
 let country=arhive_SRC.some(s=>s.cc===saved.country)||arhive_LINKS[saved.country]?saved.country:'',
  src=arhive_SRC.some(s=>s.id===saved.src)?saved.src:'cc',seq=0,playN=0,off=0,dead=false,cat=null;
 const get=async(u,o={})=>{const r=await fetch(u,{signal:AbortSignal.timeout(30000),referrerPolicy:'no-referrer',...o});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
 const web=u=>{if(typeof u!=='string'||!/^https?:\/\//i.test(u))return'';try{return new URL(u.replace(/^http:/i,'https:')).href}catch{return''}};
 const ext=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
 const text=h=>new DOMParser().parseFromString(String(h??''),'text/html').body.textContent.replace(/\s+/g,' ').trim();
 const cname=c=>c==='INT'?'Internațional':land(c)||c;
 const flag=c=>c==='INT'?'🌍':String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0)));
 const clock=s=>{s=Math.round(+s||0);if(!s)return'';const h=s/3600|0,m=(s/60|0)%60;return(h?h+':':'')+String(m).padStart(h?2:1,'0')+':'+String(s%60).padStart(2,'0')};
 const day=d=>{if(!d)return'';const x=new Date(d);return isNaN(x)?'':x.toLocaleDateString('ro',{year:'numeric',month:'short',day:'numeric'})};

 /* ---- surse ---- fiecare întoarce {items, next, note} */
 const commons=async(q,from)=>{
  const term=q.replace(/["\\]/g,' ').trim();
  /* Terra X (ZDF) nu e în categoria-umbrelă, așa că se cer separat și se intercalează */
  const at=from||{a:0,b:0,cat:'deepcat'},next={a:null,b:null,cat:at.cat};
  const ask=(base,o)=>get('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrnamespace=6&gsrlimit=16&gsroffset='+o
   +'&gsrsearch='+encodeURIComponent('filetype:video '+base+(term?' '+term:''))+(term?'':'&gsrsort=create_timestamp_desc')
   +'&prop=videoinfo&viprop=timestamp%7Curl%7Csize%7Cmime%7Cextmetadata%7Cderivatives&viurlwidth=320&viextmetadatafilter=LicenseShortName%7CLicenseUrl%7CArtist%7CImageDescription%7CObjectName%7CDateTimeOriginal')
   .then(j=>{if(j.error)throw Error(j.error.code);return j});
  const one=async k=>{
   if(at[k]==null)return[];
   let j=await ask(k==='a'?'deepcat:"Creative Commons videos by German public broadcasting"':at.cat+':"Videos by Terra X"',at[k]);
   if(k==='b'&&!from&&!j.query?.pages?.length){next.cat='incategory';j=await ask('incategory:"Videos by Terra X"',0)}
   next[k]=j.continue?.gsroffset??null;return j.query?.pages||[]};
  const got=await Promise.allSettled([one('a'),one('b')]);
  if(got.every(x=>x.status==='rejected'))throw got[0].reason;
  const seen=new Set(),up=p=>String(p.videoinfo?.[0]?.timestamp||'');
  const pages=got.flatMap(x=>x.value||[]).sort((a,b)=>term?a.index-b.index:up(b).localeCompare(up(a))).filter(p=>!seen.has(p.title)&&seen.add(p.title));
  const items=pages.map(p=>{
   const v=p.videoinfo?.[0];if(!v||!/^(video\/|application\/ogg)/.test(v.mime||''))return null;
   const m=v.extmetadata||{},val=k=>text(m[k]?.value);
   const small=(v.derivatives||[]).filter(d=>d.src&&/webm/i.test(d.type||d.src)&&d.height>0&&d.height<=720).sort((a,b)=>b.height-a.height);
   const urls=[small.find(d=>d.height<=480)?.src,small[0]?.src,v.url].map(web).filter((u,i,a)=>u&&a.indexOf(u)===i);
   return{title:val('ObjectName')||p.title.replace(/^[^:]+:/,'').replace(/\.\w{3,4}$/,''),date:val('DateTimeOriginal').slice(0,10),dur:v.duration,urls,thumb:web(v.thumburl),page:web(v.descriptionurl),
    license:val('LicenseShortName'),licenseUrl:web(m.LicenseUrl?.value),credit:val('Artist'),desc:val('ImageDescription')}}).filter(x=>x&&x.urls.length);
  return{items,next:next.a==null&&next.b==null?null:next}};

 const chan=el('select',{'aria-label':'Postul'},el('option',{value:'',textContent:'Toate posturile'}),...arhive_CHANNELS.map(c=>el('option',{value:c,textContent:c})));
 const mediathek=async(q,from)=>{
  const queries=[];if(q)queries.push({fields:['title','topic'],query:q});if(chan.value)queries.push({fields:['channel'],query:chan.value});
  const j=await get('https://mediathekviewweb.de/api/query',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({queries,sortBy:'timestamp',sortOrder:'desc',future:false,offset:from,size:24})});
  const l=j.result?.results;if(!Array.isArray(l))throw Error('format');
  return{items:l.map(r=>({title:String(r.title||'?'),sub:[r.channel,r.topic].filter(Boolean).join(' · '),date:r.timestamp*1000,dur:r.duration,page:web(r.url_website),desc:String(r.description||''),official:true})).filter(x=>x.page),
   next:l.length===24?from+24:null}};

 const nasaFiles=async id=>{const j=await get('https://images-api.nasa.gov/asset/'+encodeURIComponent(id)),all=(j.collection?.items||[]).map(x=>web(x.href)).filter(h=>/\.mp4$/i.test(h));
  return['~medium.mp4','~small.mp4','~large.mp4','~mobile.mp4','~orig.mp4'].map(s=>all.find(h=>h.toLowerCase().endsWith(s))).filter(Boolean)};
 const nasa=async(q,from)=>{
  const j=await get('https://images-api.nasa.gov/search?media_type=video&page_size=24&page='+(from/24+1)+(q?'&q='+encodeURIComponent(q):'&year_start='+(new Date().getFullYear()-1)));
  const items=(j.collection?.items||[]).map(x=>{const d=x.data?.[0]||{};return d.nasa_id&&d.title?{title:d.title,date:d.date_created,thumb:web((x.links||[]).find(l=>l.rel==='preview')?.href),
    page:'https://images.nasa.gov/details/'+encodeURIComponent(d.nasa_id),credit:['NASA',d.center,d.secondary_creator].filter(Boolean).join(' / '),license:'Condiții NASA',licenseUrl:'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    desc:text(d.description),resolve:()=>nasaFiles(d.nasa_id)}:null}).filter(Boolean).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  return{items,next:from+24<(j.collection?.metadata?.total_hits||0)&&items.length?from+24:null}};

 /* catalogul zilnic (robotul din scripts/arhive.mjs): [sursă,titlu,dată,secunde,adrese,miniatură,pagină,licență,adresa licenței,credit,descriere] */
 const catalog=()=>cat||(cat=(async()=>{const b=feedUrl();if(!b)throw Error('catalog');const r=await gz(b+'arhive.json.gz');if(!Array.isArray(r))throw Error('format');return r})().catch(e=>{cat=null;throw e}));
 const daily=id=>async(q,from)=>{
  const words=norm(q).split(/\s+/).filter(Boolean),matches=r=>{const h=norm([r[1],r[9],r[10]].join(' '));return words.every(w=>h.includes(w))};
  const hit=(await catalog()).filter(r=>Array.isArray(r)&&r[0]===id&&matches(r));
  return{items:hit.slice(from,from+24).map(r=>({title:String(r[1]),date:r[2],dur:r[3],urls:(r[4]||[]).map(web).filter(Boolean),thumb:web(r[5]),page:web(r[6]),license:r[7],licenseUrl:web(r[8]),credit:r[9],desc:r[10]})),
   next:hit.length>from+24?from+24:null}};

 const talk=e=>{const rank=r=>(/mp4/.test(r.mime_type)?0:10)+(/sd/.test(r.folder||'')?0:1)+(String(r.language||'').startsWith(e.original_language||'')?0:3);
  return{title:String(e.title||'?'),sub:String(e.subtitle||''),date:e.release_date||e.date,dur:e.duration,urls:(e.recordings||[]).filter(r=>/^video\//.test(r.mime_type||'')&&web(r.recording_url)).sort((a,b)=>rank(a)-rank(b)).slice(0,3).map(r=>web(r.recording_url)),
   thumb:web(e.thumb_url),page:web(e.frontend_link),credit:(e.persons||[]).join(', '),license:'licența: vezi pagina',desc:text(e.description)}};
 const ccc=async(q,from)=>{
  if(!q)return daily('ccc')(q,from);
  try{const j=await get('https://api.media.ccc.de/public/events/search?q='+encodeURIComponent(q));if(!Array.isArray(j.events))throw Error('format');
   return{items:j.events.map(talk).filter(x=>x.urls.length),next:null}}
  catch{const r=await daily('ccc')(q,from);r.note='Căutarea directă nu a răspuns; am căutat numai în selecția zilnică.';return r}};
 const LOAD={cc:commons,mvw:mediathek,ob:daily('ob'),nasa,eso:daily('eso'),ccc};

 /* ---- player propriu ---- */
 const video=el('video',{controls:true,preload:'metadata'}),ptitle=el('b'),pstate=el('p',{role:'status'}),pinfo=el('p'),plinks=el('div',{className:'bar'});
 video.setAttribute('playsinline','');video.style.cssText='width:100%;max-height:70vh;background:#000';
 const player=el('div',{hidden:true},ptitle,video,pstate,pinfo,plinks);
 let urls=[],at=0;
 const quiet=()=>{video.pause();video.removeAttribute('src');video.load()};
 const load=()=>{video.src=urls[at];video.play()?.catch(e=>{if(e.name==='NotAllowedError')pstate.textContent='Apasă ▶ pe player pentru a porni.'})};
 video.onerror=()=>{if(dead||!video.getAttribute('src'))return;if(++at<urls.length)load();else pstate.textContent='Fișierul nu poate fi redat aici. Deschide pagina sursei.'};
 video.onplaying=()=>{pstate.textContent=''};
 video.onplay=()=>{stopRadio();const r=$('radio');if(r)r.hidden=true;stopTV()};
 /* dacă pornește alt sunet din aplicație, filmul se oprește */
 const other=e=>{if(e.target!==video)video.pause()};document.addEventListener('play',other,true);
 xW.push({destroy(){dead=true;document.removeEventListener('play',other,true);quiet()}});
 const close=()=>{playN++;quiet();player.hidden=true};
 const play=async i=>{
  const n=++playN;quiet();player.hidden=false;ptitle.textContent=i.title;pstate.textContent='Pregătesc fișierul…';
  pinfo.replaceChildren(i.credit?`Credit: ${i.credit}. `:'',...(i.license?[i.licenseUrl?el('a',{textContent:i.license,href:i.licenseUrl,target:'_blank',rel:'noopener noreferrer'}):i.license]:[]));
  plinks.replaceChildren(...(i.page?[ext('Pagina sursei ↗',i.page)]:[]),B('✕ Închide playerul',close));
  player.scrollIntoView({block:'nearest'});
  let l=[];try{l=i.resolve?await i.resolve():i.urls}catch{}
  if(n!==playN||dead)return;
  if(!l?.length){pstate.textContent='Nu am găsit un fișier redabil. Deschide pagina sursei.';return}
  urls=l;at=0;pstate.textContent='Se încarcă…';load()};

 /* ---- listă ---- */
 const msg=el('p',{role:'status'}),list=el('div'),about=el('p'),links=el('div'),linkBox=el('details',{},el('summary',{textContent:'🔗 Arhive oficiale pe țări (se deschid pe site-ul lor)'}),links);
 const q=el('input',{type:'search'}),more=B('⬇ Mai multe',()=>run(false));
 more.hidden=true;
 const card=i=>{const a=el('article');
  if(i.thumb){const img=el('img',{src:i.thumb,alt:'',loading:'lazy',referrerPolicy:'no-referrer'});img.style.cssText='width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px';img.onerror=()=>img.remove();a.append(img)}
  a.append(el('b',{textContent:i.title}));
  const meta=[i.sub,day(i.date),clock(i.dur),i.credit&&String(i.credit).slice(0,80),i.license].filter(Boolean).join(' · ');
  if(meta)a.append(el('div',{},el('small',{textContent:meta})));
  if(i.desc)a.append(el('details',{},el('summary',{textContent:'Descriere'}),P(String(i.desc).slice(0,600))));
  a.append(el('div',{className:'bar'},...(i.official?[ext('▶ Vezi pe site-ul oficial ↗',i.page)]:[B('▶ Redă',()=>play(i)),...(i.page?[ext('Sursa ↗',i.page)]:[])])));
  return a};
 const run=async reset=>{
  const n=++seq,s=arhive_SRC.find(x=>x.id===src),term=q.value.trim();
  if(reset){off=0;list.replaceChildren()}more.hidden=true;msg.textContent='Caut…';
  try{const r=await LOAD[s.id](term,off);if(n!==seq||dead)return;
   list.append(...r.items.map(card));off=r.next;more.hidden=r.next==null;
   msg.textContent=list.childElementCount?r.note||'':'Niciun rezultat. Încearcă alt termen, în '+s.lang+'.'}
  catch{if(n!==seq||dead)return;more.hidden=reset;
   msg.replaceChildren(['ob','eso','ccc'].includes(s.id)&&!(s.id==='ccc'&&term)?'Selecția zilnică nu este disponibilă acum (robotul o reface o dată pe zi). ':'Sursa nu a răspuns (sau nu permite citirea din browser). ',ext('Deschide site-ul sursei ↗',s.id==='mvw'&&term?s.site+'#query='+encodeURIComponent(term):s.site))}};

 const tabs=el('div',{className:'bar'});
 const form=el('div',{className:'bar'},q,B('🔎 Caută',()=>run(true)),B('🆕 Noutăți',()=>{q.value='';run(true)}),chan);
 q.onkeydown=e=>{if(e.key==='Enter')run(true)};chan.onchange=()=>run(true);
 const save=()=>store.set(arhive_KEY,{country,src});
 const choose=id=>{src=id;save();const s=arhive_SRC.find(x=>x.id===id);about.textContent=s.d;q.placeholder='Caută ('+s.lang+')…';q.setAttribute('aria-label',q.placeholder);chan.hidden=id!=='mvw';
  for(const b of tabs.children){const on=b.value===id;b.setAttribute('aria-pressed',String(on));b.style.borderColor=on?'var(--tx)':'';b.style.fontWeight=on?'700':''}run(true)};
 const show=()=>{
  const mine=arhive_SRC.filter(s=>!country||s.cc===country);
  tabs.replaceChildren(...mine.map(s=>{const b=B(flag(s.cc)+' '+s.t,()=>choose(s.id));b.value=s.id;return b}));
  const keys=country?[country]:Object.keys(arhive_LINKS).sort((a,b)=>cname(a).localeCompare(cname(b),'ro'));
  links.replaceChildren(...keys.filter(k=>arhive_LINKS[k]).map(k=>el('div',{className:'bar'},el('b',{textContent:flag(k)+' '+cname(k)}),...arhive_LINKS[k].map(([t,u])=>ext(t+' ↗',u)))));
  form.hidden=!mine.length;
  if(mine.length)return choose(mine.some(s=>s.id===src)?src:mine[0].id);
  seq++;list.replaceChildren();more.hidden=true;linkBox.open=true;
  about.textContent=`Pentru ${cname(country)} nu am o sursă care să permită clar redarea în aplicație. Arhivele oficiale sunt mai jos.`;msg.textContent=''};
 const selC=el('select',{'aria-label':'Țara'},el('option',{value:'',textContent:'🌐 Toate țările'}),
  ...[...new Set([...arhive_SRC.map(s=>s.cc),...Object.keys(arhive_LINKS)])].sort((a,b)=>cname(a).localeCompare(cname(b),'ro')).map(c=>el('option',{value:c,textContent:flag(c)+' '+cname(c)})));
 selC.value=country;
 selC.onchange=()=>{country=selC.value;save();linkBox.open=!!country;show()};
 panel('📼 Arhive TV publice',
  P('Aici se redau numai materiale cu licență liberă sau din domeniul public, direct de la sursă. Celelalte arhive se deschid pe site-ul televiziunii (unele numai din țara ei).'),
  el('div',{className:'bar'},el('label',{},'Țara ',selC)),tabs,about,form,player,msg,list,more,linkBox);
 linkBox.open=!!country;
 show();
}
