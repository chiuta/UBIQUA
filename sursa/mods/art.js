/* 🖼 Muzee și artă: lucrări în domeniu public (CC0) de la The Met, Art Institute of Chicago și Cleveland Museum of Art.
   API-uri oficiale, fără cheie; se afișează numai ce muzeul marchează explicit ca domeniu public / CC0. */
const art_KEY='ubq_art',art_IV=[8,15,30,60],art_CACHE=new Map(),art_OK=new Set();
const art_MUSEUMS={met:'The Metropolitan Museum of Art, New York',aic:'The Art Institute of Chicago',cma:'The Cleveland Museum of Art'};
const art_SHORT={met:'The Met',aic:'Art Institute of Chicago',cma:'Cleveland Museum of Art'};
const art_TABS=[['','Toate muzeele'],['met','The Met'],['aic','Chicago'],['cma','Cleveland']];
/* etichetă, cuvinte (colecțiile sunt în engleză), „medium” la Met, „type” la Cleveland */
const art_THEMES=[['🌟 Capodopere','','Paintings','Painting'],['🏞 Peisaje','landscape','Paintings','Painting'],['🧑 Portrete','portrait','Paintings','Painting'],['🌸 Flori','flowers','Paintings','Painting'],['🌊 Marea','sea','Paintings','Painting'],['❄ Iarnă','winter','Paintings','Painting'],['🍎 Natură statică','still life','Paintings','Painting'],['🎨 Impresionism','impressionism','Paintings','Painting'],['🐎 Animale','animals'],['🗾 Stampe japoneze','japanese woodblock print','','Print'],['🏺 Egipt antic','egyptian'],['🗿 Sculptură','sculpture','','Sculpture']];
const art_RO={peisaj:'landscape',peisaje:'landscape',portret:'portrait',portrete:'portrait',floare:'flower',flori:'flowers',animale:'animals',cal:'horse',cai:'horses',pisica:'cat',pisici:'cats',caine:'dog',caini:'dogs',pasare:'bird',pasari:'birds',mare:'sea',corabie:'ship',corabii:'ships',barca:'boat',barci:'boats',munte:'mountain',munti:'mountains',padure:'forest',copac:'tree',copaci:'trees',gradina:'garden',iarna:'winter',vara:'summer',toamna:'autumn',primavara:'spring',zapada:'snow',noapte:'night',soare:'sun',cer:'sky',rau:'river',oras:'city',sat:'village',casa:'house',biserica:'church',pod:'bridge',femeie:'woman',femei:'women',barbat:'man',copil:'child',copii:'children',inger:'angel',ingeri:'angels',razboi:'war',muzica:'music',dans:'dance',fructe:'fruit',egipt:'egypt',japonia:'japan',grecia:'greek',sculptura:'sculpture',pictura:'painting',si:'and',desen:'drawing',stampa:'print',ceramica:'ceramic',armura:'armor'};
const art_CSS=`.art-grid{display:flex;flex-wrap:wrap;margin:8px -5px}
.art-card{display:block;width:calc(50% - 10px);margin:5px;padding:6px;text-align:left;overflow:hidden}
.art-card img{display:block;width:100%;height:170px;object-fit:contain;border-radius:6px;background:rgba(128,128,128,.15)}
.art-card b,.art-card span,.art-card small{display:block;margin-top:4px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
@media(min-width:600px){.art-card{width:calc(33.33% - 10px)}}
@media(min-width:900px){.art-card{width:calc(25% - 10px)}.art-card img{height:200px}}
.art-detail img{display:block;max-width:100%;max-height:70vh;margin:8px auto}
.art-gal{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482000;background:#000;color:#fff;overflow:hidden;-webkit-user-select:none;user-select:none}
.art-layer{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .8s}
.art-layer.on{opacity:1}
.art-wait{position:absolute;top:14px;left:16px;text-shadow:0 1px 3px #000}
.art-cap{position:absolute;right:0;bottom:0;left:0;padding:48px 16px 72px;text-align:center;text-shadow:0 1px 3px #000;background:linear-gradient(transparent,rgba(0,0,0,.85));pointer-events:none}
.art-cap b,.art-cap span,.art-cap small{display:block}
.art-cap b{font-size:1.2em}
.art-ctl{position:absolute;right:0;bottom:8px;left:0;display:flex;flex-wrap:wrap;justify-content:center}
.art-ctl button{min-width:48px;min-height:44px;margin:4px;border-radius:999px;border:1px solid rgba(255,255,255,.45);background:rgba(10,14,28,.78);color:#fff}
.art-ctl button:focus{outline:3px solid #ffb703}
.art-idle{cursor:none}.art-idle .art-ctl{visibility:hidden}.art-idle .art-cap{padding-bottom:14px}
@media(max-width:560px){.art-cap{padding-bottom:124px}}`;

const art_https=u=>{const v=typeof u==='string'?u.trim().replace(/ /g,'%20'):'';return /^https:\/\/[^\s"<>]+$/.test(v)?v:''};
const art_txt=v=>typeof v==='string'?v.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim():'';
const art_en=s=>s.trim().split(/\s+/).map(w=>{const k=norm(w);return Object.prototype.hasOwnProperty.call(art_RO,k)?art_RO[k]:w}).join(' ');
const art_nr=n=>n===1?'o lucrare':`${n}${n&&(n%100===0||n%100>=20)?' de':''} lucrări`;
const art_why=(k,e)=>art_SHORT[k]+(e.message==='img'?': imaginile nu se pot afișa acum în afara site-ului muzeului.':/^(403|429)$/.test(e.message)?': sursa refuză temporar cererile, încearcă mai târziu.':': nu răspunde acum.');
async function art_get(u){const r=await fetch(u,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(r.status);return r.json()}

/* ---- lucrările, aduse la aceeași formă (null = nu e marcată domeniu public sau nu are imagine) ---- */
function art_fromMet(o){const img=art_https(o&&o.primaryImageSmall);if(!img||o.isPublicDomain!==true)return null;
 const by=art_txt(o.artistDisplayName),culture=art_txt(o.culture);
 return{id:'met-'+o.objectID,m:'met',title:art_txt(o.title)||art_txt(o.objectName)||'Fără titlu',artist:by||culture||'Artist necunoscut',by,date:art_txt(o.objectDate),tech:art_txt(o.medium),size:art_txt(o.dimensions),from:[culture,art_txt(o.department)].filter(Boolean).join(' · '),credit:art_txt(o.creditLine),page:art_https(o.objectURL),thumb:img,img,big:art_https(o.primaryImage),wide:1200,desc:''}}
function art_fromAic(d,base){if(!d||d.is_public_domain!==true||!/^[\w-]+$/.test(d.image_id||''))return null;
 const at=w=>`${base}/${d.image_id}/full/${w},/0/default.jpg`,by=art_txt(d.artist_title);
 return{id:'aic-'+d.id,m:'aic',title:art_txt(d.title)||'Fără titlu',artist:by||art_txt(d.artist_display)||'Artist necunoscut',by,date:art_txt(d.date_display),tech:art_txt(d.medium_display),size:art_txt(d.dimensions),from:[art_txt(d.place_of_origin),art_txt(d.department_title)].filter(Boolean).join(' · '),credit:art_txt(d.credit_line),page:'https://www.artic.edu/artworks/'+encodeURIComponent(d.id),thumb:at(400),img:at(843),big:at(1686),wide:1200,desc:''}}
function art_fromCma(d){const img=art_https(d&&d.images&&d.images.web&&d.images.web.url);if(!img||d.share_license_status!=='CC0')return null;
 const who=art_txt(d.creators&&d.creators[0]&&d.creators[0].description),culture=art_txt([].concat(d.culture||[]).join(', '));
 return{id:'cma-'+d.id,m:'cma',title:art_txt(d.title)||'Fără titlu',artist:who||culture||'Artist necunoscut',by:who.replace(/\s*\(.*$/,''),date:art_txt(d.creation_date),tech:art_txt(d.technique),size:art_txt(d.measurements),from:[culture,art_txt(d.department)].filter(Boolean).join(' · '),credit:art_txt(d.creditline),page:art_https(d.url),thumb:img,img,big:art_https(d.images.print&&d.images.print.url),wide:2200,desc:art_txt(d.description)}}

/* ---- sursele: fiecare întoarce next(n) -> {items, more}; pagina avansează numai la răspuns reușit ---- */
async function art_metObj(id){let o=art_CACHE.get(id);if(!o){o=await art_get('https://collectionapi.metmuseum.org/public/collection/v1/objects/'+id);if(art_CACHE.size>=500)art_CACHE.clear();art_CACHE.set(id,o)}return o}
function art_met(th){let off=0,total=1,queue=[];const seen=new Set(),left=()=>queue.length>0||off<Math.min(total,10000);
 return async n=>{const out=[];let looked=0;
  while(out.length<n&&looked<n*3&&left()){
   if(!queue.length){const u=new URL('https://collectionapi.metmuseum.org/public/collection/v1.1/search'),p=u.searchParams;
    p.set('hasImages','true');if(th.q)p.set('q',th.q);else p.set('isHighlight','true');if(th.m)p.set('medium',th.m);p.set('offset',off);p.set('limit',Math.min(100,10000-off));
    const j=await art_get(u),ids=j&&Array.isArray(j.objectIDs)?j.objectIDs:[];
    total=ids.length?+j.total||0:off;off+=ids.length;
    queue=ids.filter(i=>Number.isInteger(i)&&!seen.has(i)&&seen.add(i));continue}
   /* câte 4 cereri deodată, mult sub limita Met (80 pe secundă) */
   const part=queue.splice(0,4);let err=null;looked+=part.length;
   const res=await Promise.all(part.map(id=>art_metObj(id).then(art_fromMet,e=>{if(e.message==='404')return null;err=e})));
   /* dacă tot lotul eșuează, ne oprim: nu insistăm la un server care refuză */
   if(res.every(x=>x===undefined)){queue=part.concat(queue);if(!out.length)throw err;break}
   out.push(...res.filter(Boolean))}
  return{items:out,more:left()}}}
/* serverul de imagini din Chicago poate cere o verificare anti-robot: nu o ocolim, doar testăm o imagine înainte */
function art_probe(url){if(art_OK.has('aic'))return Promise.resolve(true);
 return new Promise(ok=>{const i=new Image(),t=setTimeout(()=>ok(true),10000);i.onload=()=>{clearTimeout(t);art_OK.add('aic');ok(true)};i.onerror=()=>{clearTimeout(t);ok(false)};i.src=url})}
function art_aic(th){let page=1;
 return async n=>{const u=new URL('https://api.artic.edu/api/v1/artworks/search'),p=u.searchParams;
  if(th.q){p.set('q',th.q);p.set('query[term][is_public_domain]','true')}
  else{p.set('query[bool][must][0][term][is_public_domain]','true');p.set('query[bool][must][1][term][is_boosted]','true')}
  p.set('fields','id,title,artist_title,artist_display,date_display,medium_display,dimensions,credit_line,department_title,place_of_origin,image_id,is_public_domain');
  p.set('limit',n);p.set('page',page);
  /* dacă interogarea compusă pentru „capodopere” nu e acceptată, folosim forma simplă din documentație */
  const j=await art_get(u).catch(e=>{if(th.q||!/^(400|500)$/.test(e.message))throw e;for(const k of[...p.keys()])if(k.indexOf('query[')===0)p.delete(k);p.set('query[term][is_public_domain]','true');return art_get(u)});
  if(!j||!Array.isArray(j.data))throw Error('format');
  const base=art_https(j.config&&j.config.iiif_url)||'https://www.artic.edu/iiif/2';
  const items=j.data.map(d=>art_fromAic(d,base)).filter(Boolean);
  if(items.length&&!await art_probe(items[0].thumb))throw Error('img');
  const more=j.data.length>0&&page<((j.pagination&&+j.pagination.total_pages)||0)&&(page+1)*n<=1000;page++;
  return{items,more}}}
function art_cma(th){let skip=0;
 return async n=>{const u=new URL('https://openaccess-api.clevelandart.org/api/artworks/'),p=u.searchParams;
  p.set('cc0','1');p.set('has_image','1');if(th.q)p.set('q',th.q);if(th.c)p.set('type',th.c);p.set('limit',n);p.set('skip',skip);
  const j=await art_get(u);if(!j||!Array.isArray(j.data))throw Error('format');
  skip+=j.data.length;
  return{items:j.data.map(art_fromCma).filter(Boolean),more:j.data.length>0&&skip<((j.info&&+j.info.total)||0)}}}

/* ---- galeria pe tot ecranul. o: list() (poate crește), at, iv, saveIv(), more(), closed(index, elementul dinainte) ---- */
function art_gallery(o){
 let k=o.at,iv=o.iv,open=true,playing=true,front=0,tok=0,timer=0,idle=0,fails=0,dir=1,lock=null,wasFs=false,x0=null,y0=0,swiped=false;
 const prev=document.activeElement,oldTvg=window.tvgKey,oldBack=window.ubqBack,oldKey=window.ubqKey;
 /* televizoarele vechi rămân la imaginea mică (memorie puțină) */
 const px=document.documentElement&&document.documentElement.classList.contains('oldtv')?0:Math.max(window.screen&&screen.width||0,window.screen&&screen.height||0)*(window.devicePixelRatio||1);
 const layers=[el('img',{className:'art-layer',alt:''}),el('img',{className:'art-layer',alt:''})];
 const cap=el('div',{className:'art-cap'}),wait=el('div',{className:'art-wait'});
 const bPrev=B('⏮',()=>move(-1)),bPlay=B('⏸ Pauză',()=>setPlay(!playing)),bNext=B('⏭',()=>move(1)),
  bIv=B(`⏱ ${iv} s`,()=>{iv=art_IV[(art_IV.indexOf(iv)+1)%art_IV.length];bIv.textContent=`⏱ ${iv} s`;o.saveIv(iv);arm()}),
  bText=B('ℹ Text',()=>{cap.hidden=!cap.hidden}),bExit=B('✕ Ieșire',()=>close()),
  bs=[bPrev,bPlay,bNext,bIv,bText,bExit],ctl=el('div',{className:'art-ctl'},...bs);
 bPrev.setAttribute('aria-label','Lucrarea anterioară');bNext.setAttribute('aria-label','Lucrarea următoare');bIv.setAttribute('title','Cât stă fiecare lucrare');
 const box=el('div',{id:'art-gal',className:'art-gal'},...layers,wait,cap,ctl);
 box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Galerie pe tot ecranul');
 const arm=()=>{clearTimeout(timer);if(open&&playing&&!document.hidden)timer=setTimeout(()=>move(1),iv*1000)};
 const setPlay=on=>{playing=on;bPlay.textContent=on?'⏸ Pauză':'▶ Redă';arm()};
 const show=()=>{const list=o.list(),it=list[k],n=++tok;if(!it)return close();clearTimeout(timer);wait.textContent='Se încarcă…';wait.hidden=false;
  const pre=new Image();
  pre.onload=()=>{if(n!==tok||!open)return;fails=0;const next=layers[1-front];next.src=pre.src;next.alt=`${it.title}, ${it.artist}`;next.classList.add('on');layers[front].classList.remove('on');front=1-front;wait.hidden=true;
   cap.replaceChildren(el('b',{textContent:it.title}),el('span',{textContent:[it.artist,it.date].filter(Boolean).join(' · ')}),el('small',{textContent:`${art_MUSEUMS[it.m]} · domeniu public (CC0) · ${k+1}/${list.length}`}));
   arm();
   /* pe ecrane mari se trece apoi la rezoluția mare; dacă nu vine, rămâne cea mică */
   if(it.big&&px>it.wide){const hi=new Image();hi.onload=()=>{if(n===tok&&open)next.src=hi.src};hi.src=it.big}
   const soon=list[(k+1)%list.length];if(soon&&soon!==it)new Image().src=soon.img};
  pre.onerror=()=>{if(n!==tok||!open)return;if(++fails<Math.min(list.length,5))return move(dir);wait.textContent='Imaginile nu pot fi încărcate acum.';setPlay(false)};
  pre.src=it.img};
 const move=d=>{const len=o.list().length;if(!len)return;dir=d;k=(k+d+len)%len;if(d>0&&k>=len-3)o.more();show()};
 const wake=()=>{box.classList.remove('art-idle');clearTimeout(idle);idle=setTimeout(()=>box.classList.add('art-idle'),4000)};
 /* tastatură și telecomandă; true = tasta a fost folosită aici */
 const key=e=>{const c=e.keyCode,name=e.key||'';if(!open||e.ctrlKey||e.metaKey||e.altKey)return false;
  if(name==='Escape'||name==='GoBack'||name==='BrowserBack'||[27,8,166,178,413,461,10009].indexOf(c)>=0){close();return true}
  if(c===9)return false;
  wake();const on=bs.indexOf(document.activeElement);
  if([39,34,176,417,427,10233].indexOf(c)>=0){move(1);return true}
  if([37,33,177,412,428,10232].indexOf(c)>=0){move(-1);return true}
  if(c===38||c===40){bs[on<0?1:(on+(c===40?1:-1)+bs.length)%bs.length].focus();return true}
  if(c===13){if(on>=0)bs[on].click();else setPlay(!playing);return true}
  if(c===32){if(on>=0)return false;setPlay(!playing);return true}
  if(c===179||c===10252){setPlay(!playing);return true}
  if(c===415){setPlay(true);return true}
  if(c===19){setPlay(false);return true}
  if(name==='i'||name==='I'){cap.hidden=!cap.hidden;return true}
  return c===71||c===406||c===458}; /* să nu se deschidă ghidul TV pe dedesubt */
 const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
 const onFs=()=>{if(fsEl()===box)wasFs=true;else if(wasFs&&!fsEl())close()}; /* Esc în ecran complet ajunge doar aici */
 const awake=()=>{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(l=>{if(open)lock=l;else l.release()}).catch(()=>{})};
 const onVis=()=>{if(document.hidden)clearTimeout(timer);else{awake();arm()}};
 const capture=e=>{if(key(e)){e.preventDefault();e.stopImmediatePropagation()}};
 function close(){if(!open)return;open=false;tok++;clearTimeout(timer);clearTimeout(idle);
  removeEventListener('keydown',capture,true);for(const ev of['fullscreenchange','webkitfullscreenchange'])document.removeEventListener(ev,onFs);document.removeEventListener('visibilitychange',onVis);
  window.tvgKey=oldTvg;window.ubqBack=oldBack;window.ubqKey=oldKey;
  if(lock)lock.release().catch(()=>{});
  if(fsEl()===box){const x=document.exitFullscreen||document.webkitExitFullscreen,r=x&&x.call(document);if(r&&r.catch)r.catch(()=>{})}
  const nav=$('ubnav');if(nav&&box.contains(nav))document.body.append(nav); /* butoanele aplicației nu pleacă odată cu galeria */
  box.remove();o.closed(k,prev)}
 box.addEventListener('mousemove',wake);
 box.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY;swiped=false;wake()},{passive:true});
 box.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)){swiped=true;move(dx<0?1:-1)}},{passive:true});
 box.addEventListener('click',e=>{wake();if(swiped){swiped=false;return}if(e.target.closest('button'))return;const x=e.clientX/(window.innerWidth||1);if(x<.25)move(-1);else if(x>.75)move(1)});
 document.body.append(box);
 /* primul ascultător de taste al aplicației întreabă window.tvgKey: așa galeria primește tastele înaintea navigării TV */
 window.tvgKey=e=>key(e)||!!(oldTvg&&oldTvg(e));
 window.ubqBack=()=>{close();return true};
 window.ubqKey=c=>key({keyCode:c,key:''});
 addEventListener('keydown',capture,true);
 for(const ev of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,onFs);document.addEventListener('visibilitychange',onVis);
 try{const r=(box.requestFullscreen||box.webkitRequestFullscreen).call(box);if(r&&r.catch)r.catch(()=>{})}catch{}
 awake();bPlay.focus();wake();show();
 return{close,key}}

function mod_art(){start();
 if(!$('art-css'))document.head.append(el('style',{id:'art-css',textContent:art_CSS}));
 const saved=store.get(art_KEY,{});
 let mus=art_TABS.some(t=>t[0]===saved.mus)?saved.mus:'',iv=art_IV.indexOf(saved.iv)>=0?saved.iv:15,
  provs=[],seen=new Set(),seq=0,busy=null,theme=null,gal=null;
 const items=[],src={met:art_met,aic:art_aic,cma:art_cma};
 const save=()=>store.set(art_KEY,{mus,iv});
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const grid=el('div',{className:'art-grid'}),st=el('p'),more=B('⬇ Mai multe',()=>load()),browse=el('div'),detail=el('div',{className:'art-detail',hidden:true}),
  q=el('input',{type:'search',placeholder:'Artist sau subiect: Monet, cai, flori…'});
 st.setAttribute('role','status');

 const back=()=>{detail.hidden=true;detail.replaceChildren();browse.hidden=false};
 const showGallery=at=>{if(!items.length){st.textContent='Galeria pornește după ce apar lucrările.';return}
  gal=art_gallery({list:()=>items,at:Math.max(0,at),iv,saveIv:v=>{iv=v;save()},more:()=>{if(provs.some(p=>!p.done))load()},
   closed:(i,prev)=>{gal=null;const c=detail.hidden&&grid.children[i],f=c||prev;if(f&&f.isConnected&&f.focus){f.focus();if(c)c.scrollIntoView({block:'nearest'})}}})};
 const openDetail=(it,from)=>{const img=el('img',{alt:`${it.title}, ${it.artist}`,src:it.img}),
   row=(t,v)=>v?el('div',{},el('b',{textContent:t+': '}),v):'',
   ret=B('↩ Înapoi la rezultate',()=>{back();from.focus()});
  img.onerror=()=>img.replaceWith(P('Imaginea nu poate fi afișată acum; o găsești pe pagina muzeului.'));
  detail.replaceChildren(el('div',{className:'bar'},ret,B('▶ Galerie de aici',()=>showGallery(items.indexOf(it)))),img,el('h3',{textContent:it.title}),
   row('Artist',it.artist),row('Datare',it.date),row('Tehnică',it.tech),row('Dimensiuni',it.size),row('Origine și secție',it.from),row('Proveniență',it.credit),row('Muzeu',art_MUSEUMS[it.m]),row('Drepturi','domeniu public (CC0)'),
   it.desc?el('details',{},el('summary',{textContent:'Despre lucrare (în engleză)'}),P(it.desc)):'',
   el('div',{className:'bar'},...(it.by?[B('🔎 Mai multe de acest artist',()=>{q.value=it.by;mark(null);search({q:it.by});q.focus()})]:[]),...(it.page?[link('🏛 Pagina muzeului',it.page)]:[])));
  detail.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();ret.click()}};
  browse.hidden=true;detail.hidden=false;ret.focus();detail.scrollIntoView({block:'start'})};
 const card=it=>{const img=el('img',{loading:'lazy',alt:'',src:it.thumb}),b=el('button',{className:'art-card',onclick:()=>openDetail(it,b)},img,el('b',{textContent:it.title}),el('span',{textContent:it.artist}),el('small',{textContent:art_SHORT[it.m]}));
  img.onerror=()=>{img.alt='Imagine indisponibilă'};b.setAttribute('aria-label',`${it.title}, ${it.artist}, ${art_SHORT[it.m]}`);return b};

 const load=()=>{if(busy)return busy;const n=seq,active=provs.filter(p=>!p.done),per=provs.length>1?8:24;
  if(!active.length)return Promise.resolve();
  more.hidden=true;st.textContent='Caut în colecții…';
  return busy=Promise.all(active.map(p=>{p.err=null;return p.next(per).then(r=>{p.done=!r.more;return r.items},e=>{p.err=e;if(e.message==='img')p.done=true;return[]})})).then(lists=>{
   if(n!==seq)return;busy=null;
   const fresh=[];for(let i=0;lists.some(l=>i<l.length);i++)for(const l of lists)if(i<l.length&&!seen.has(l[i].id)){seen.add(l[i].id);fresh.push(l[i])}
   items.push(...fresh);grid.append(...fresh.map(card));
   const bad=active.filter(p=>p.err).map(p=>art_why(p.k,p.err)),left=provs.some(p=>!p.done);
   st.textContent=[items.length?`Afișez ${art_nr(items.length)} din domeniul public.`:bad.length?'Nu am putut încărca lucrări.':left?'Încă nimic; apasă „Mai multe”.':'Nu am găsit lucrări. Încearcă alt cuvânt (în engleză) sau alt muzeu.',...bad].join(' ');
   more.textContent=bad.length&&!fresh.length?'↻ Reîncearcă':'⬇ Mai multe';more.hidden=!left})};
 const search=th=>{seq++;busy=null;theme=th;items.length=0;seen=new Set();grid.replaceChildren();back();
  provs=(mus?[mus]:['met','aic','cma']).map(k=>({k,next:src[k](th),done:false,err:null}));load()};

 const themes=art_THEMES.map(([t,w,m,c])=>{const b=B(t,()=>{q.value='';mark(b);search({q:w,m,c})});return b});
 const mark=b=>themes.forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))});
 const tabs=art_TABS.map(([k,t])=>B(t,()=>{mus=k;save();markTabs();search(theme)}));
 const markTabs=()=>tabs.forEach((b,i)=>{const on=art_TABS[i][0]===mus;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 const find=()=>{const w=q.value.trim();if(!w)return;mark(null);search({q:art_en(w)})};
 q.onkeydown=e=>{if(e.keyCode===13){e.preventDefault();find()}};
 onStop(()=>{seq++;if(gal)gal.close()});

 browse.append(el('div',{className:'bar'},...tabs),el('div',{className:'bar exp'},...themes),el('div',{className:'bar'},q,B('🔎 Caută',find)),
  el('div',{className:'bar'},B('▶ Galerie pe tot ecranul',()=>showGallery(0))),st,grid,el('div',{className:'bar'},more));
 panel('🖼 Muzee și artă',P('Picturi, stampe și obiecte în domeniu public, direct din colecțiile a trei muzee. Cuvintele căutate se trimit muzeelor; titlurile sunt în engleză.'),
  browse,detail,
  el('p',{},el('small',{textContent:'În galerie: ← → schimbă lucrarea, ↑ ↓ aleg un buton, OK sau Spațiu apasă / pune pauză, Înapoi sau Esc închide.'})),
  el('p',{},el('small',{textContent:'Surse, numai lucrări marcate domeniu public / CC0: '}),link('The Met Open Access','https://metmuseum.github.io/'),link('Art Institute of Chicago','https://www.artic.edu/open-access/open-access-images'),link('Cleveland Museum of Art Open Access','https://www.clevelandart.org/open-access-api')));
 const first=art_THEMES[0];mark(themes[0]);markTabs();search({q:first[1],m:first[2],c:first[3]})}
