/* 🖼 Muzee și artă: lucrări în domeniul public sau cu licență liberă de la The Met, Art Institute of Chicago, Cleveland Museum of Art,
   Rijksmuseum, Minneapolis Institute of Art, Wellcome Collection și Wikimedia Commons. API-uri publice, fără cheie; se afișează numai
   ce sursa marchează explicit ca domeniu public, CC0, CC BY sau CC BY-SA, cu licența pe fișă. */
const art_KEY='ubq_art',art_HUBKEY='ubq_art_hub',art_IV=[8,15,30,60],art_CACHE=new Map(),art_OK=new Set(),art_UA='UBIQUA (https://ubiqua.fediverse.ro)';
const art_MUSEUMS={met:'The Metropolitan Museum of Art, New York',aic:'The Art Institute of Chicago',cma:'The Cleveland Museum of Art',rij:'Rijksmuseum, Amsterdam',mia:'Minneapolis Institute of Art',wel:'Wellcome Collection, Londra',com:'Wikimedia Commons'};
const art_SHORT={met:'The Met',aic:'Art Institute of Chicago',cma:'Cleveland Museum of Art',rij:'Rijksmuseum',mia:'Minneapolis Institute of Art',wel:'Wellcome Collection',com:'Wikimedia Commons'};
const art_TABS=[['','Toate muzeele'],['met','The Met'],['aic','Chicago'],['cma','Cleveland'],['rij','Rijksmuseum'],['mia','Minneapolis']];
const art_RO={peisaj:'landscape',peisaje:'landscape',portret:'portrait',portrete:'portrait',floare:'flower',flori:'flowers',animale:'animals',cal:'horse',cai:'horses',pisica:'cat',pisici:'cats',caine:'dog',caini:'dogs',pasare:'bird',pasari:'birds',mare:'sea',corabie:'ship',corabii:'ships',barca:'boat',barci:'boats',munte:'mountain',munti:'mountains',padure:'forest',copac:'tree',copaci:'trees',gradina:'garden',iarna:'winter',vara:'summer',toamna:'autumn',primavara:'spring',zapada:'snow',noapte:'night',soare:'sun',cer:'sky',rau:'river',oras:'city',sat:'village',casa:'house',biserica:'church',pod:'bridge',femeie:'woman',femei:'women',barbat:'man',copil:'child',copii:'children',inger:'angel',ingeri:'angels',razboi:'war',muzica:'music',dans:'dance',fructe:'fruit',egipt:'egypt',japonia:'japan',grecia:'greek',sculptura:'sculpture',pictura:'painting',si:'and',desen:'drawing',stampa:'print',ceramica:'ceramic',armura:'armor',sticla:'glass',bijuterii:'jewelry',mobila:'furniture',arme:'arms',fotografie:'photograph',icoana:'icon',icoane:'icons',masca:'mask',vas:'vase',ceas:'clock'};
const art_CSS=`.art-tabs button.on{font-weight:700}
.art-gal{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482000;background:#000;color:#fff;overflow:hidden;-webkit-user-select:none;user-select:none}
.art-layer{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .8s}
.art-layer.on{opacity:1;background:none}
.art-wait{position:absolute;top:14px;left:16px;text-shadow:0 1px 3px #000}
.art-cap{position:absolute;right:0;bottom:0;left:0;padding:48px 16px 72px;text-align:center;text-shadow:0 1px 3px #000;background:linear-gradient(transparent,rgba(0,0,0,.85));pointer-events:none}
.art-cap b,.art-cap span,.art-cap small{display:block}
.art-cap b{font-size:1.2em}.art-cap small{color:#d0d4dc}
.art-ctl{position:absolute;right:0;bottom:8px;left:0;display:flex;flex-wrap:wrap;justify-content:center}
.art-ctl button{min-width:48px;min-height:44px;margin:4px;border-radius:999px;border:1px solid rgba(255,255,255,.45);background:rgba(10,14,28,.78);color:#fff}
.art-ctl button:focus{outline:3px solid #ffb703}
.art-idle{cursor:none}.art-idle .art-ctl{visibility:hidden}.art-idle .art-cap{padding-bottom:14px}
@media(max-width:560px){.art-cap{padding-bottom:124px}}`;

const art_https=u=>{const v=typeof u==='string'?u.trim().replace(/ /g,'%20'):'';return /^https:\/\/[^\s"<>]+$/.test(v)?v:''};
const art_txt=v=>typeof v==='string'?v.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim():'';
const art_E=encodeURIComponent;
const art_en=s=>s.trim().split(/\s+/).map(w=>{const k=norm(w);return Object.prototype.hasOwnProperty.call(art_RO,k)?art_RO[k]:w}).join(' ');
const art_nr=n=>n===1?'o lucrare':`${n}${n&&(n%100===0||n%100>=20)?' de':''} lucrări`;
const art_why=(k,e)=>art_SHORT[k]+(e.message==='img'?': imaginile nu se pot afișa acum în afara site-ului muzeului.':/^(403|429)$/.test(e.message)?': sursa refuză temporar cererile, încearcă mai târziu.':': nu răspunde acum.');
async function art_get(u){const r=await fetch(u,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(r.status);return r.json()}

/* ---- lucrările, aduse la aceeași formă (null = nu e marcată liberă sau nu are imagine) ---- */
function art_fromMet(o){const img=art_https(o&&o.primaryImageSmall);if(!img||o.isPublicDomain!==true)return null;
 const by=art_txt(o.artistDisplayName),culture=art_txt(o.culture);
 return{id:'met-'+o.objectID,m:'met',title:art_txt(o.title)||art_txt(o.objectName)||'Fără titlu',artist:by||culture||'Artist necunoscut',by,date:art_txt(o.objectDate),tech:art_txt(o.medium),size:art_txt(o.dimensions),from:[culture,art_txt(o.department)].filter(Boolean).join(' · '),credit:art_txt(o.creditLine),page:art_https(o.objectURL),thumb:img,img,big:art_https(o.primaryImage),wide:1200,desc:'',lic:'Domeniu public (CC0)'}}
function art_fromAic(d,base){if(!d||d.is_public_domain!==true||!/^[\w-]+$/.test(d.image_id||''))return null;
 const at=w=>`${base}/${d.image_id}/full/${w},/0/default.jpg`,by=art_txt(d.artist_title);
 return{id:'aic-'+d.id,m:'aic',title:art_txt(d.title)||'Fără titlu',artist:by||art_txt(d.artist_display)||'Artist necunoscut',by,date:art_txt(d.date_display),tech:art_txt(d.medium_display),size:art_txt(d.dimensions),from:[art_txt(d.place_of_origin),art_txt(d.department_title)].filter(Boolean).join(' · '),credit:art_txt(d.credit_line),page:'https://www.artic.edu/artworks/'+art_E(d.id),thumb:at(400),img:at(843),big:at(1686),wide:1200,desc:'',lic:'Domeniu public (CC0)'}}
function art_fromCma(d){const img=art_https(d&&d.images&&d.images.web&&d.images.web.url);if(!img||d.share_license_status!=='CC0')return null;
 const who=art_txt(d.creators&&d.creators[0]&&d.creators[0].description),culture=art_txt([].concat(d.culture||[]).join(', '));
 return{id:'cma-'+d.id,m:'cma',title:art_txt(d.title)||'Fără titlu',artist:who||culture||'Artist necunoscut',by:who.replace(/\s*\(.*$/,''),date:art_txt(d.creation_date),tech:art_txt(d.technique),size:art_txt(d.measurements),from:[culture,art_txt(d.department)].filter(Boolean).join(' · '),credit:art_txt(d.creditline),page:art_https(d.url),thumb:img,img,big:art_https(d.images.print&&d.images.print.url),wide:2200,desc:art_txt(d.description),lic:'CC0'}}
/* licența unei adrese Creative Commons; '' = nu e liberă */
const art_cc=u=>{const m=/^https?:\/\/creativecommons\.org\/(publicdomain\/mark|publicdomain\/zero|licenses\/by-sa|licenses\/by)\/(\d\.\d)/.exec(u||'');return m?m[1]==='publicdomain/mark'?'Domeniu public (PDM)':m[1]==='publicdomain/zero'?'CC0':(m[1]==='licenses/by'?'CC BY ':'CC BY-SA ')+m[2]:''};
/* Rijksmuseum (Linked Art): textele în engleză (limba 300388277) au prioritate față de neerlandeză */
const art_eng=l=>{const a=[].concat(l||[]);return a.find(x=>[].concat(x.language||[]).some(g=>/300388277$/.test(g.id)))||a[0]||{}};
function art_fromRij(o){if(!o||!o.id)return null;
 let base='',lic='',page='';
 for(const s of[].concat(o.subject_of||[]))for(const d of[].concat(s.digitally_carried_by||[]))for(const a of[].concat(d.access_point||[])){
  if(/^https:\/\/www\.rijksmuseum\.nl\//.test(a.id))page=art_https(a.id);
  const m=/^(https:\/\/iiif\.micr\.io\/[\w-]+)\/full\//.exec(a.id||''),l=m&&[].concat(d.referred_to_by||[]).map(r=>art_cc(r.content)).find(Boolean);
  if(l){base=m[1];lic=l}}
 if(!base)return null;
 const at=w=>`${base}/full/!${w},${w}/0/default.jpg`,names=[].concat(o.identified_by||[]).filter(n=>n.type==='Name'),main=names.filter(n=>[].concat(n.classified_as||[]).some(c=>/300404670$/.test(c.id)));
 const said=id=>art_txt(art_eng([].concat(o.referred_to_by||[]).filter(r=>[].concat(r.classified_as||[]).some(c=>c.id&&c.id.indexOf(id)>=0))).content);
 const pr=o.produced_by||{},who=[];for(const p of[].concat(pr.part||pr))for(const c of[].concat(p.carried_out_by||[])){const n=art_txt((([].concat(c.notation||[]).find(x=>x['@language']==='en')||[].concat(c.notation||[])[0])||{})['@value']);if(n&&who.indexOf(n)<0)who.push(n)}
 const t=[].concat(pr.timespan||[])[0]||{},artist=who.slice(0,2).join(', ');
 return{id:'rij-'+o.id.split('/').pop(),m:'rij',title:art_txt(art_eng(main.length?main:names).content)||'Fără titlu',artist:artist||'Artist necunoscut',by:/unknown|anonymous/i.test(artist)?'':who[0]||'',date:art_txt(art_eng(t.identified_by).content),tech:said('300435429'),size:said('300435430'),from:'',credit:said('300026687'),page,thumb:at(500),img:at(1000),big:at(1800),wide:1200,desc:'',lic}}
function art_fromMia(s){if(!s||s.rights_type!=='Public Domain'||s.image!=='valid'||s.restricted||!(+s.id>0))return null;
 /* imaginile se iau din depozitul web al muzeului (fișierul curent); adresa veche, după număr, e doar rezervă */
 const dir=String(s.Cache_Location||'').replace(/\\/g,'/'),f=String(s.Primary_RenditionNumber||'').replace(/\.\w+$/,''),
  img=w=>/^[\d\/]+$/.test(dir)&&/^[\w.-]+$/.test(f)?`https://img.artsmia.org/web_objects_cache/${dir}/${f}_${w}.jpg`:`https://1.api.artsmia.org/${w}/${+s.id}.jpg`,
  who=art_txt(s.artist),by=/unknown|^artist\b/i.test(who)?'':who.replace(/\s*\(.*$/,'');
 return{id:'mia-'+s.id,m:'mia',title:art_txt(s.title)||'Fără titlu',artist:who||art_txt(s.culture)||'Artist necunoscut',by,date:art_txt(s.dated),tech:art_txt(s.medium),size:art_txt(s.dimension),from:[art_txt(s.country),art_txt(s.department)].filter(Boolean).join(' · '),credit:art_txt(s.creditline),page:'https://collections.artsmia.org/art/'+(+s.id),thumb:img(400),img:img(800),big:'',wide:1e9,desc:'',lic:'Domeniu public'}}
const art_WL={pdm:'Domeniu public (PDM)','cc-0':'CC0','cc-by':'CC BY 4.0'};
/* Wellcome e o colecție medicală: scoatem din rubrici titlurile nepotrivite pentru orice vârstă */
const art_WBAD=/\b(skulls?|naked|nudes?|wound(s|ed)?|pox|diseases?|surg\w*|amput\w*|dissect\w*|corpses?|anatom\w*|shell-?fire|bomb\w*|kill\w*|executi\w*|tumou?rs?|ulcers?|syphil\w*|venereal|phall\w*|penis|breasts?|blood|death|autopsy|fo?etus|embryo\w*|lepro\w*|lepers?|cholera|plague|hang(ed|ing)|tortur\w*|war)\b/i;
function art_fromWel(r){if(art_WBAD.test(r&&r.source&&r.source.title||''))return null;const l=[].concat(r&&r.locations||[]).find(x=>x&&x.license&&art_WL[x.license.id]),base=art_https(l&&l.url).replace(/\/info\.json$/,'');if(!/^https:\/\/iiif\.wellcomecollection\.org\/image\/[\w.-]+$/.test(base))return null;
 const at=w=>`${base}/full/!${w},${w}/0/default.jpg`,src=r.source||{},c=[].concat(src.contributors||[])[0],by=art_txt(c&&c.agent&&c.agent.label).replace(/[.,]+$/,'');
 return{id:'wel-'+r.id,m:'wel',title:art_txt(src.title)||'Fără titlu',artist:by||'Autor necunoscut',by:'',date:'',tech:'',size:'',from:'',credit:art_txt(l.credit),page:/^\w+$/.test(src.id||'')?'https://wellcomecollection.org/works/'+src.id:'',thumb:at(500),img:at(1000),big:at(1800),wide:1200,desc:'',lic:art_WL[l.license.id]}}
/* Commons: numai domeniu public, CC0, CC BY și CC BY-SA (fără NC/ND); by = pictorul rubricii.
   Din câmpurile Commons scoatem adaosurile tehnice („date QS:…”), textele repetate și „Unknown”. */
const art_clean=v=>v.replace(/\s*\b(date|title|label|medium|dimensions|institution) QS:.*$/i,'').replace(/^(.{3,}?)\s+\1$/,'$1').replace(/^unknown.*$/i,'').trim();
function art_fromCom(p,by){const i=p&&p.imageinfo&&p.imageinfo[0],thumb=art_https(i&&i.thumburl);if(!thumb||i.width<300)return null;
 const m=i.extmetadata||{},v=k=>hub_text(m[k]&&m[k].value),code=v('License').toLowerCase(),short=v('LicenseShortName');
 if(/-(nc|nd)(-|$)/.test(code)||!(/^(pd|cc0|cc-by(-sa)?-\d)/.test(code)||/^(public domain|cc0|cc by(-sa)? \d)/i.test(short)))return null;
 let t=String(p.title||'').replace(/^File:/,'').replace(/\.[a-z]{3,4}$/i,'').replace(/_/g,' ').replace(/\s*-\s*(Nationalmuseum|Google Art Project)\b.*$/,'');
 for(const x of by?[by,by.split(' ').pop()]:[])if(norm(t).indexOf(norm(x))===0&&/^\s*[-–—:,]/.test(t.slice(x.length))){t=t.slice(x.length).replace(/^[\s\-–—:,]+/,'');break}
 const who=art_clean(v('Artist')).slice(0,90),date=art_clean(v('DateTimeOriginal')).replace(/^(\d{4}-\d\d-\d\d).*$/,'$1'),big=art_https(i.responsiveUrls&&i.responsiveUrls['2'])||thumb;
 return{id:'com-'+p.pageid,m:'com',title:t||'Fără titlu',artist:by||who||'Autor necunoscut',by:'',date:by||!/\d/.test(date)?'':date.slice(0,40),tech:'',size:'',from:'',credit:by&&who&&norm(who).indexOf(norm(by.split(' ').pop()))<0?'Fișier: '+who:'',page:art_https(i.descriptionurl),thumb,img:big,big:'',wide:1e9,desc:'',lic:/^public domain/i.test(short)||!short?'Domeniu public':short}}

/* ---- sursele: fiecare întoarce next(n) -> {items, more}; pagina avansează numai la răspuns reușit ---- */
async function art_obj(u){let o=art_CACHE.get(u);if(!o){o=await art_get(u);if(art_CACHE.size>=500)art_CACHE.clear();art_CACHE.set(u,o)}return o}
/* obiect cu obiect, câte cel mult 4 cereri deodată (mult sub limitele muzeelor); queue: {ids, fill(), more()} */
async function art_one(queue,n,url,from){const out=[];let looked=0;
 while(out.length<n&&looked<n*3&&queue.more()){
  if(!queue.ids.length){await queue.fill();continue}
  const part=queue.ids.splice(0,4);let err=null;looked+=part.length;
  const res=await Promise.all(part.map(id=>art_obj(url(id)).then(from,e=>{if(e.message==='404')return null;err=e})));
  /* dacă tot lotul eșuează, ne oprim: nu insistăm la un server care refuză */
  if(res.every(x=>x===undefined)){queue.ids=part.concat(queue.ids);if(!out.length)throw err;break}
  out.push(...res.filter(Boolean))}
 return{items:out,more:queue.more()}}
function art_met(p){let off=0,total=1;const seen=new Set();
 const q={ids:[],more:()=>q.ids.length>0||off<Math.min(total,10000),fill:async()=>{const u=new URL('https://collectionapi.metmuseum.org/public/collection/v1.1/search'),s=u.searchParams;
   s.set('hasImages','true');if(!p.q&&!p.all)s.set('isHighlight','true');
   for(const k of['q','artistOrCulture','medium','departmentId','geoLocation','dateBegin','dateEnd'])if(p[k]!=null&&p[k]!=='')s.set(k,p[k]);
   s.set('offset',off);s.set('limit',Math.min(100,10000-off));
   const j=await art_get(u),ids=j&&Array.isArray(j.objectIDs)?j.objectIDs:[];
   total=ids.length?+j.total||0:off;off+=ids.length;
   q.ids=ids.filter(i=>Number.isInteger(i)&&!seen.has(i)&&seen.add(i))}};
 return n=>art_one(q,n,id=>'https://collectionapi.metmuseum.org/public/collection/v1/objects/'+id,art_fromMet)}
function art_rij(list){let at=0,next='';const seen=new Set();
 const q={ids:[],more:()=>q.ids.length>0||at<list.length,fill:async()=>{const j=await art_get(next||'https://data.rijksmuseum.nl/search/collection?imageAvailable=true&'+list[at]);
   q.ids=[].concat(j&&j.orderedItems||[]).map(x=>x&&x.id).filter(i=>/^https:\/\/id\.rijksmuseum\.nl\/\d+$/.test(i)&&!seen.has(i)&&seen.add(i));
   next=String(j&&j.next&&j.next.id||'');if(!/^https:\/\/data\.rijksmuseum\.nl\//.test(next)){next='';at++}}};
 return n=>art_one(q,n,id=>id,art_fromRij)}
/* serverul de imagini din Chicago poate cere o verificare anti-robot: nu o ocolim, doar testăm o imagine înainte */
function art_probe(url){if(art_OK.has('aic'))return Promise.resolve(true);
 return new Promise(ok=>{const i=new Image(),t=setTimeout(()=>ok(true),10000);i.onload=()=>{clearTimeout(t);art_OK.add('aic');ok(true)};i.onerror=()=>{clearTimeout(t);ok(false)};i.src=url})}
function art_aic(p){let page=1;
 return async n=>{const must=[{term:{is_public_domain:true}}],m=(f,v)=>{if(v)must.push({match_phrase:{[f]:v}})};
  if(p.boost)must.push({term:{is_boosted:true}});
  m('artwork_type_title',p.type);m('department_title',p.dept);m('place_of_origin',p.origin);m('artist_title',p.artist);
  if(p.from!=null||p.to!=null){const r={};if(p.from!=null)r.gte=p.from;if(p.to!=null)r.lte=p.to;must.push({range:{date_end:r}})}
  const u=new URL('https://api.artic.edu/api/v1/artworks/search'),s=u.searchParams,body={query:{bool:{must}}};if(p.q)body.q=p.q;
  s.set('params',JSON.stringify(body));s.set('fields','id,title,artist_title,artist_display,date_display,medium_display,dimensions,credit_line,department_title,place_of_origin,image_id,is_public_domain');
  s.set('limit',n);s.set('page',page);
  const j=await art_get(u);if(!j||!Array.isArray(j.data))throw Error('format');
  const base=art_https(j.config&&j.config.iiif_url)||'https://www.artic.edu/iiif/2';
  const items=j.data.map(d=>art_fromAic(d,base)).filter(Boolean);
  if(items.length&&!await art_probe(items[0].thumb))throw Error('img');
  const more=j.data.length>0&&page<((j.pagination&&+j.pagination.total_pages)||0)&&(page+1)*n<=1000;page++;
  return{items,more}}}
function art_cma(p){let skip=0,more=true,buf=[];
 /* filtrul „culture” al muzeului prinde și alte locuri (de ex. „New England”): păstrăm doar începutul potrivit, iar surplusul rămâne pentru pagina următoare */
 const ok=d=>!p.culture||[].concat(d.culture||[]).some(c=>String(c).indexOf(p.start||p.culture)===0);
 return async n=>{if(buf.length<n&&more){const u=new URL('https://openaccess-api.clevelandart.org/api/artworks/'),s=u.searchParams;
   s.set('cc0','1');s.set('has_image','1');
   for(const[k,v]of[['q',p.q],['type',p.type],['department',p.dept],['culture',p.culture],['artists',p.artists],['created_after',p.after],['created_before',p.before]])if(v!=null&&v!=='')s.set(k,v);
   s.set('limit',p.culture?n*3:n);s.set('skip',skip);
   const j=await art_get(u);if(!j||!Array.isArray(j.data))throw Error('format');
   skip+=j.data.length;more=j.data.length>0&&skip<((j.info&&+j.info.total)||0);
   buf=buf.concat(j.data.filter(ok).map(art_fromCma).filter(Boolean))}
  return{items:buf.splice(0,n),more:more||buf.length>0}}}
const art_words=s=>String(s).replace(/[+\-=&|><!(){}\[\]^"~*?:\\\/.,]/g,' ').split(/\s+/).filter(Boolean).map(w=>/^(AND|OR|NOT)$/.test(w)?w.toLowerCase():w).join(' AND ');
function art_mia(p){let from=0;
 return async n=>{const c=['rights_type:"Public Domain"','image:valid'];
  if(p.cls)c.push('classification:'+p.cls);if(p.country)c.push('country:'+p.country);if(p.continent)c.push('continent:'+p.continent);
  if(p.artist)c.push('artist:('+art_words(p.artist)+')');if(p.q&&art_words(p.q))c.push('('+art_words(p.q)+')');
  if(p.dated)c.push('('+p.dated.map(d=>'dated:'+d+'*').join(' OR ')+')');if(p.room)c.push('room:G*');
  const j=await art_get('https://search.artsmia.org/'+art_E(c.join(' AND '))+'?size='+n+'&from='+from),h=j&&j.hits&&j.hits.hits;
  if(!Array.isArray(h))throw Error('format');
  from+=h.length;
  return{items:h.map(x=>art_fromMia(x&&x._source)).filter(Boolean),more:h.length>0&&from<Math.min(+(j.hits.total&&j.hits.total.value)||0,9900)}}}
function art_wel(query){let page=1;
 return async n=>{const u=new URL('https://api.wellcomecollection.org/catalogue/v2/images'),s=u.searchParams;
  s.set('query',query);s.set('locations.license','pdm,cc-0,cc-by');s.set('include','source.contributors');s.set('pageSize',n);s.set('page',page);
  const j=await art_get(u);if(!j||!Array.isArray(j.results))throw Error('format');
  const more=page<(+j.totalPages||0);page++;
  return{items:j.results.map(art_fromWel).filter(Boolean),more}}}
/* Wikimedia: antet de identificare, cereri rare și, la 429, o singură reîncercare după pauza cerută */
let art_comAt=0;
const art_sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
async function art_comGet(u){const wait=art_comAt-Date.now();art_comAt=Math.max(Date.now(),art_comAt)+1500;if(wait>0)await art_sleep(wait);
 const get=()=>fetch(u,{headers:{'Api-User-Agent':art_UA},signal:AbortSignal.timeout(25000)});let r=await get();
 if(r.status===429){const s=+r.headers.get('retry-after')||5;if(s<=30){await art_sleep(s*1000);r=await get()}}
 if(!r.ok)throw Error(r.status);const j=await r.json();if(j.error)throw Error(j.error.code==='ratelimited'?429:'api');return j}
function art_com(p){let off=0;
 return async n=>{const u=new URL('https://commons.wikimedia.org/w/api.php'),s=u.searchParams,o={action:'query',format:'json',formatversion:'2',origin:'*',generator:'search',gsrnamespace:'6',gsrsearch:p.s+' filetype:bitmap',gsrlimit:n,gsroffset:off,prop:'imageinfo',iiprop:'url|size|extmetadata',iiurlwidth:'500',iiextmetadatafilter:'Artist|LicenseShortName|License|DateTimeOriginal'};
  for(const k in o)s.set(k,o[k]);
  const j=await art_comGet(u),pages=[].concat(j.query&&j.query.pages||[]).sort((a,b)=>a.index-b.index);
  off=+(j.continue&&j.continue.gsroffset)||0;
  return{items:pages.map(x=>art_fromCom(x,p.by)).filter(Boolean),more:off>0}}}
const art_SRC={met:art_met,aic:art_aic,cma:art_cma,rij:art_rij,mia:art_mia,wel:art_wel,com:art_com};

/* ---- rubricile: pentru fiecare muzeu, ce i se cere (met/aic/cma/mia: filtre; rij: interogări) ---- */
/* tipul: Met „medium” (sau numărul secției), Art Institute, Cleveland, Minneapolis, Rijksmuseum */
const art_K={pic:['Paintings','Painting','Painting','Paintings','type=painting'],des:['Drawings','Drawing and Watercolor','Drawing','Drawings','type=drawing'],gra:['Prints','Print','Print','Prints','type=print'],scu:['Sculpture','Sculpture','Sculpture','Sculpture','type=sculpture'],fot:['Photographs','Photograph','Photograph','Photographs','type=photograph'],cer:['Ceramics','Ceramics','Ceramic','Ceramics','type=vase'],sti:['Glass','Glass','Glass','Glass','type=glass'],tex:['Textiles','Textile','Textile','Textiles','type=textile'],mob:['Furniture','Furniture','Furniture and woodwork','Furniture','type=furniture'],arg:['Metalwork','Metalwork','Silver','Metalwork','material=silver'],bij:['Jewelry','','Jewelry','Jewelry','type=jewellery'],arm:[4,'Armor','Arms and Armor','"Arms and Armor"','type=sword'],muz:[18,'','Musical Instrument','"Musical Instruments"','type=musical+instrument']};
function art_t(k,q){const[mm,a,c,i,r]=art_K[k],o={en:q||c.toLowerCase(),met:typeof mm==='number'?{departmentId:mm,q}:{medium:mm,q},cma:{type:c,q},mia:{cls:i,q},rij:[r+(q?'&title='+art_E(q):'')]};if(a)o.aic={type:a,q};return o}
const art_any=(w,rij)=>({en:w,met:{q:w},aic:{q:w},cma:{q:w},mia:{q:w},rij:rij===null?undefined:rij||['title='+art_E(w)]});
const art_artist=n=>({en:n,met:{q:n,artistOrCulture:true,all:true},aic:{artist:n},cma:{artists:n},mia:{artist:n},rij:['creator='+art_E(n)]});
/* căutare liberă în toate muzeele; sau restrânsă la filtrele rubricii */
const art_search=w=>({en:w,met:{q:w},aic:{q:w},cma:{q:w},mia:{q:w},rij:['creator='+art_E(w),'title='+art_E(w)]});
function art_narrow(sp,w){const o={en:w};for(const k of['met','aic','cma','mia'])if(sp[k])o[k]=Object.assign({},sp[k],{q:w},k==='met'?{all:true}:{});if(sp.rij)o.rij=sp.rij.map(s=>s+'&title='+art_E(w));return o}
function art_provs(sp,q,general,mus){
 if(sp.com||sp.wel)return[{k:sp.com?'com':'wel',next:art_SRC[sp.com?'com':'wel'](sp.com?sp:sp.wel)}];
 if(q){const w=art_en(q);sp=general?art_search(w):art_narrow(sp,w)}
 return(mus?[mus]:['met','aic','cma','rij','mia']).map(k=>{const p=sp[k]||(mus&&sp.en?art_search(sp.en)[k]:null);return p&&{k,next:art_SRC[k](p)}}).filter(Boolean)}
function art_cats(){
 const t=art_t,S=(id,n,sp,ic)=>({id,n,sp,ic});
 const cap=t('pic');cap.aic={boost:true};cap.mia.room=true;cap.rij=['Johannes+Vermeer','Rembrandt+van+Rijn','Frans+Hals','Jan+Steen'].map(a=>'type=painting&creator='+a);
 const jp=t('gra','japanese woodblock print');jp.mia={cls:'Prints',country:'Japan'};jp.rij=['type=print&creator=Hiroshige','type=print&creator=Hokusai'];
 const eg=art_any('egyptian',null);eg.mia={country:'Egypt'};const sc=art_any('sculpture',['type=sculpture']);sc.met.medium=sc.aic.type=sc.cma.type=sc.mia.cls='Sculpture';
 const school=(geo,aic,cma,mia,rij)=>{const o={en:geo,met:{medium:'Paintings',geoLocation:geo},aic:{type:'Painting',origin:aic},mia:{cls:'Paintings',country:mia},rij};if(cma)o.cma={type:'Painting',culture:cma};return o};
 const us=school('United States','United States','','"United States"');us.cma={type:'Painting',dept:'American Painting and Sculpture'};
 const reg=(en,met,aic,cma,mia,rij)=>({en,met,aic,cma,mia,rij});
 const asia=(n,dept)=>reg(n,{departmentId:6,geoLocation:n},{origin:n},{dept},{country:n},n==='Japan'?['type=print&creator=Hiroshige','type=print&creator=Kunisada']:undefined);
 const sculpt=(en,met,aic,cma,mia,rij)=>reg(en,Object.assign({medium:'Sculpture'},met),Object.assign({type:'Sculpture'},aic),Object.assign({type:'Sculpture'},cma),Object.assign({cls:'Sculpture'},mia),rij);
 const photo=(from,to,dec)=>reg('photograph',{departmentId:19,dateBegin:from,dateEnd:to,all:true},{type:'Photograph',from,to},{type:'Photograph',after:from,before:to},{cls:'Photographs',dated:dec},dec.map(d=>'type=photograph&creationDate='+d+'*'));
 const era=(en,from,to,dec)=>{const o={en,met:{dateBegin:from,dateEnd:to},aic:{from,to},cma:{after:from,before:to}};if(dec){o.met.medium='Paintings';o.aic.type=o.cma.type='Painting';o.mia={cls:'Paintings',dated:dec};o.rij=dec.map(d=>'type=painting&creationDate='+d+'*')}return o};
 const ro=(s,by)=>({com:1,s,by});
 return[
  {id:'teme',ic:'🌟',n:'Teme',general:true,subs:[S('cap','Capodopere',cap,'🌟'),S('peisaje','Peisaje',t('pic','landscape'),'🏞'),S('portrete','Portrete',t('pic','portrait'),'🧑'),S('flori','Flori',t('pic','flowers'),'🌸'),S('marea','Marea',t('pic','sea'),'🌊'),S('iarna','Iarnă',t('pic','winter'),'❄'),S('natura','Natură statică',t('pic','still life'),'🍎'),S('impresionism','Impresionism',t('pic','impressionism'),'🎨'),S('animale','Animale',art_any('animals'),'🐎'),S('stampe-jp','Stampe japoneze',jp,'🗾'),S('egipt','Egipt antic',eg,'🏺'),S('sculptura','Sculptură',sc,'🗿')]},
  {id:'artisti',ic:'🎨',n:'Artiști',general:true,subs:[['monet','Monet','Claude Monet'],['vangogh','Van Gogh','Vincent van Gogh'],['rembrandt','Rembrandt','Rembrandt van Rijn'],['vermeer','Vermeer','Johannes Vermeer'],['hokusai','Hokusai','Katsushika Hokusai'],['durer','Dürer','Albrecht Dürer'],['turner','Turner','Joseph Mallord William Turner'],['degas','Degas','Edgar Degas'],['renoir','Renoir','Pierre-Auguste Renoir'],['cezanne','Cézanne','Paul Cézanne']].map(([id,n,full])=>S(id,n,art_artist(full)))},
  {id:'pictura',ic:'🖼',n:'Pictură',subs:[S('italiana','Italiană',school('Italy','Italy','Italy','Italy')),S('olandeza','Olandeză',school('Netherlands','Netherlands','Netherlands','Netherlands',['type=painting'])),S('flamanda','Flamandă',school('Flanders','Flanders','Flanders','Flanders')),S('franceza','Franceză',school('France','France','France','France')),S('spaniola','Spaniolă',school('Spain','Spain','Spain','Spain')),S('engleza','Engleză',Object.assign(school('United Kingdom','England','','England'),{cma:{type:'Painting',culture:'century England',start:'England'}})),S('germana','Germană',school('Germany','Germany','Germany','Germany')),S('americana','Americană',us),S('asiatica','Asiatică',reg('Asian painting',{departmentId:6,medium:'Paintings'},{type:'Painting',dept:'Arts of Asia'},{type:'Painting',dept:'Chinese Art'},{cls:'Paintings',continent:'Asia'})),S('stockholm','Nationalmuseum Stockholm',ro('deepcat:"Paintings in the Nationalmuseum Stockholm"'))]},
  {id:'grafica',ic:'✏',n:'Desen și stampe',subs:[S('desene','Desene',t('des')),S('stampe','Stampe',t('gra')),S('acuarele','Acuarele',Object.assign(t('des','watercolor'),{rij:['type=drawing&material=watercolor']})),S('gravuri','Gravuri',Object.assign(t('gra','etching'),{rij:['type=print&technique=etching']})),S('afise','Afișe',{en:'poster',met:{q:'poster',medium:'Prints'},aic:{q:'poster'},cma:{q:'poster',type:'Print'},mia:{q:'poster'},rij:['type=poster']}),S('botanica','Botanică',{wel:'botanical illustration'}),S('pasari','Păsări',{wel:'birds'}),S('astronomie','Astronomie',{wel:'astronomy'}),S('scoici','Scoici',{wel:'shells'})]},
  {id:'scu',ic:'🗿',n:'Sculptură',subs:[S('antica','Greacă și romană',sculpt('Roman sculpture',{departmentId:13},{dept:'Arts of Greece, Rome, and Byzantium'},{dept:'Greek and Roman Art'},{country:'Greece'})),S('egipteana','Egipteană',sculpt('Egyptian sculpture',{departmentId:10},{origin:'Egypt'},{dept:'Egyptian and Ancient Near Eastern Art'},{country:'Egypt'})),S('europeana','Europeană',sculpt('European sculpture',{departmentId:12},{dept:'Painting and Sculpture of Europe'},{dept:'European Painting and Sculpture'},{continent:'Europe'},['type=sculpture'])),S('asiatica','Asiatică',sculpt('Asian sculpture',{departmentId:6},{dept:'Arts of Asia'},{dept:'Indian and Southeast Asian Art'},{continent:'Asia'})),S('africana','Africană',sculpt('African sculpture',{departmentId:5,geoLocation:'Africa'},{dept:'Arts of Africa'},{dept:'African Art'},{continent:'Africa'})),S('moderna','Secolele XIX–XX',sculpt('sculpture',{dateBegin:1800,dateEnd:1940},{from:1800,to:1940},{after:1800,before:1940},{dated:['18','19']}))]},
  {id:'foto',ic:'📷',n:'Fotografie',subs:[S('alese','Alese',t('fot')),S('pionieri','Pionieri (1825–1869)',photo(1825,1869,['184','185','186'])),S('sec19','1870–1899',photo(1870,1899,['187','188','189'])),S('sec20','1900–1930',photo(1900,1930,['190','191','192'])),S('portrete','Portrete',t('fot','portrait')),S('peisaje','Peisaje',t('fot','landscape')),S('orase','Orașe',t('fot','city'))]},
  {id:'decor',ic:'🏺',n:'Arte decorative',subs:[S('ceramica','Ceramică',t('cer')),S('sticla','Sticlă',t('sti')),S('textile','Textile și tapiserii',Object.assign(t('tex'),{rij:['type=tapestry','type=textile']})),S('mobilier','Mobilier',Object.assign(t('mob'),{rij:['type=cabinet','type=furniture']})),S('metal','Argint și metal',t('arg')),S('bijuterii','Bijuterii',t('bij')),S('arme','Arme și armuri',t('arm')),S('muzica','Instrumente muzicale',t('muz'))]},
  {id:'reg',ic:'🌍',n:'Regiuni',subs:[S('egipt','Egipt',reg('Egypt',{departmentId:10},{origin:'Egypt'},{dept:'Egyptian and Ancient Near Eastern Art',culture:'Egypt'},{country:'Egypt'})),S('grecia','Grecia și Roma',reg('Greek',{departmentId:13},{dept:'Arts of Greece, Rome, and Byzantium'},{dept:'Greek and Roman Art'},{country:'Greece'})),S('orient','Orientul Apropiat antic',reg('Mesopotamia',{departmentId:3},{q:'Mesopotamia'},{q:'Mesopotamia'},{country:'Iraq'})),S('islam','Lumea islamică',reg('Islamic',{departmentId:14},{q:'Islamic'},{dept:'Islamic Art'},{q:'Islamic'})),S('india','India',asia('India','Indian and Southeast Asian Art')),S('china','China',asia('China','Chinese Art')),S('japonia','Japonia',asia('Japan','Japanese Art')),S('coreea','Coreea',asia('Korea','Korean Art')),S('africa','Africa',reg('Africa',{departmentId:5,geoLocation:'Africa'},{dept:'Arts of Africa'},{dept:'African Art'},{continent:'Africa'})),S('americi','America precolumbiană',reg('Peru',{departmentId:5,geoLocation:'Mexico',all:true},{origin:'Peru',to:1600},{culture:'Peru',before:1600},{country:'Mexico'}))]},
  {id:'epoci',ic:'⏳',n:'Epoci',subs:[S('antic','Antichitate',Object.assign(era('',-4000,500),{mia:{dated:['BCE']}})),S('medieval','Evul Mediu',Object.assign(era('',500,1400),{mia:{dated:['10','11','12','13']},rij:['creationDate=12*','creationDate=13*']})),S('renastere','Renaștere',era('renaissance',1400,1599,['14','15'])),S('baroc','Baroc',era('baroque',1600,1749,['16','170','171','172','173','174'])),S('sec18','Secolul XVIII',era('18th century',1700,1799,['17'])),S('sec19','Secolul XIX',era('19th century',1800,1899,['18'])),S('sec20','1900–1930',era('20th century',1900,1930,['190','191','192']))]},
  {id:'ro',ic:'🇷🇴',n:'Din România',subs:[S('grigorescu','Grigorescu',ro('deepcat:"Nicolae Grigorescu" -nud -nuduri -nude -timbru -stamp -banknote -ROL -tomb -Muzeul -"Piața Romană" -"N. Grigorescu 1930"','Nicolae Grigorescu')),S('luchian','Luchian',ro('deepcat:"Ștefan Luchian" -stamp -timbru -nud -nude','Ștefan Luchian')),S('andreescu','Andreescu',ro('deepcat:"Paintings by Ion Andreescu" -stamp -stamps -Semnatura -nud -nude','Ion Andreescu')),S('aman','Aman',ro('deepcat:"Theodor Aman" intitle:aman -Muzeul -Museum -Stamps -Strada -Str -Imobil -Semnatura -nud -nude','Theodor Aman')),S('tonitza','Tonitza',ro('intitle:Tonitza -Strada -Str -Fram -Bustul -Filitti -Tilman -stamp -nud -nude','Nicolae Tonitza')),S('petrascu','Petrașcu',ro('deepcat:"Paintings by Gheorghe Petrașcu" -stamp -nud -nude','Gheorghe Petrașcu')),S('mnar','Muzeul Național de Artă',ro('deepcat:"Paintings in the National Museum of Art of Romania" -nud -nude')),S('icoane','Icoane pe sticlă',ro('deepcat:"Museum of icons, Sibiel"')),S('manastiri','Mănăstiri pictate',ro('deepcat:"Churches of Moldavia World Heritage Site"')),S('oua','Ouă încondeiate',ro('deepcat:"Easter eggs in Romania"')),S('lume','În muzeele lumii',{en:'Romania',met:{geoLocation:'Romania',all:true},aic:{origin:'Romania'},cma:{culture:'Romania'},mia:{q:'Romania'}})]}]}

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
   cap.replaceChildren(el('b',{textContent:it.title}),el('span',{textContent:[it.artist,it.date,it.m==='com'?it.credit:''].filter(Boolean).join(' · ')}),el('small',{textContent:`${art_MUSEUMS[it.m]} · ${it.lic} · ${k+1}/${list.length}`}));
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
 let mus=art_TABS.some(t=>t[0]===saved.mus)?saved.mus:'',iv=art_IV.indexOf(saved.iv)>=0?saved.iv:15,root=null,gal=null;
 const states=new Map(),holder=el('div'),data=art_cats();
 const save=()=>store.set(art_KEY,{mus,iv});
 const flat=st=>[].concat(...st.pages.filter(Boolean));
 const showGallery=(st,at)=>{if(!flat(st).length)return;
  gal=art_gallery({list:()=>flat(st),at:Math.max(0,at),iv,saveIv:v=>{iv=v;save()},
   more:()=>{const b=root.querySelector('.hub-grid + .bar button');if(b&&!Object.keys(st.wait).length)b.click()},
   closed:(i,prev)=>{gal=null;const c=!root.querySelector('.hub-detail')&&root.querySelectorAll('.hub-card')[i],f=c||prev;if(f&&f.isConnected&&f.focus){f.focus();if(c)c.scrollIntoView({block:'nearest'})}}})};
 /* „mai multe de acest artist”: o subcategorie nouă în „Artiști”, deschisă imediat */
 const byArtist=name=>{const c=cats.find(x=>x.id==='artisti'),id='a:'+name,dyn=c.subs.filter(s=>s.id.indexOf('a:')===0&&s.id!==id).slice(0,2);
  c.subs=[sub(c,{id,n:name,sp:art_artist(name),ic:'🔎'})].concat(dyn,c.subs.filter(s=>s.id.indexOf('a:')!==0));
  const b=root.querySelector('.hub-cats button[data-c="artisti"]');b.click();b.scrollIntoView({block:'start'});b.focus()};
 const rows=it=>[['Artist',it.artist],['Datare',it.date],['Tehnică',it.tech],['Dimensiuni',it.size],['Origine și secție',it.from],['Proveniență',it.credit],['Muzeu',art_MUSEUMS[it.m]],['Drepturi',it.lic]].filter(r=>r[1]).map(r=>r[0]+': '+r[1]).join('\n')+(it.desc?'\n\nDespre lucrare (în engleză): '+it.desc:'');
 const card=(it,st)=>({t:it.title,s:[it.artist,it.date].filter(Boolean).join(' · '),img:it.thumb,big:it.img,alt:`${it.title}, ${it.artist}`,fit:true,ic:'🖼',
  lic:art_SHORT[it.m]+' · '+it.lic,d:rows(it),href:it.page,hrefText:it.m==='com'?'📄 Pagina fișierului':'🏛 Pagina muzeului',
  actions:[['▶ Galerie de aici',()=>showGallery(st,flat(st).indexOf(it))]].concat(it.by?[['🔎 Mai multe de acest artist',()=>byArtist(it.by)]]:[])});
 const note=(st,bad)=>{const n=flat(st).length,say=[n?`Afișez ${art_nr(n)} din domeniul public sau cu licență liberă.`:st.provs.some(x=>!x.done)?'Încă nimic; apasă „Mai multe”.':'Nu am găsit lucrări. Încearcă alt cuvânt (în engleză) sau alt muzeu.',...bad.map(p=>art_why(p.k,p.err))].join(' ');
  return el('div',{},...(n?[el('div',{className:'bar'},B('▶ Galerie pe tot ecranul',()=>showGallery(st,0)))]:[]),el('p',{},el('small',{textContent:say})))};
 /* o pagină: câte puțin de la fiecare muzeu, amestecat */
 const page=async(st,p)=>{const active=st.provs.filter(x=>!x.done),per=active.length>1?Math.ceil(24/active.length):24;
  const lists=await Promise.all(active.map(x=>{x.err=null;return x.next(per).then(r=>{x.done=!r.more;return r.items},e=>{x.err=e;if(e.message==='img')x.done=true;return[]})}));
  const fresh=[];for(let i=0;lists.some(l=>i<l.length);i++)for(const l of lists)if(i<l.length&&!st.seen.has(l[i].id)){st.seen.add(l[i].id);fresh.push(l[i])}
  const bad=active.filter(x=>x.err);
  if(!fresh.length&&bad.length&&bad.length===active.length&&bad[0].err.message!=='img')throw bad[0].err;
  st.pages[p]=fresh;
  return{items:fresh.map(it=>card(it,st)),more:st.provs.some(x=>!x.done),note:note(st,bad)}};
 const load=(cat,s)=>({q,page:p})=>{const key=cat.id+'/'+s.id+'|'+q;let st=states.get(key);
  if(!p||!st){st={pages:[],provs:art_provs(s.sp,q,cat.general,mus),seen:new Set(),wait:{}};states.set(key,st)}
  /* aceeași pagină cerută de două ori (dublu clic): un singur transport */
  if(!st.provs.length)return Promise.resolve({items:[],note:'Acest muzeu nu are această rubrică; alege „Toate muzeele”.'});
  return st.wait[p]||(st.wait[p]=page(st,p).finally(()=>{delete st.wait[p]}))};
 const sub=(cat,s)=>({id:s.id,n:s.n,ic:s.ic||'',sp:s.sp,ph:s.sp.com||s.sp.wel?'':'Artist sau subiect: Monet, cai, flori…',load:load(cat,s)});
 const cats=data.map(c=>Object.assign({},c,{subs:[]}));cats.forEach((c,i)=>{c.subs=data[i].subs.map(s=>sub(c,s))});
 const build=()=>{states.clear();root=hub({key:art_HUBKEY,cats});holder.replaceChildren(root)};
 const tabs=art_TABS.map(([k,t])=>B(t,()=>{mus=k;save();markTabs();build()}));
 const markTabs=()=>tabs.forEach((b,i)=>{const on=art_TABS[i][0]===mus;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 /* Esc închide fișa deschisă */
 holder.onkeydown=e=>{const d=e.key==='Escape'&&holder.querySelector('.hub-detail button');if(d){e.preventDefault();e.stopPropagation();d.click()}};
 onStop(()=>{if(gal)gal.close()});
 markTabs();build();
 const link=(t,u)=>hub_link(t,u,'btnlink');
 panel('🖼 Muzee și artă',P('Picturi, stampe, sculpturi, fotografii și obiecte în domeniu public sau cu licență liberă, direct din muzee. Cuvintele căutate se trimit muzeelor; titlurile sunt mai ales în engleză.'),
  el('div',{className:'bar art-tabs'},...tabs),holder,
  el('p',{},el('small',{textContent:'În galerie: ← → schimbă lucrarea, ↑ ↓ aleg un buton, OK sau Spațiu apasă / pune pauză, Înapoi sau Esc închide.'})),
  el('p',{},el('small',{textContent:'Surse, numai lucrări libere, cu licența pe fișă: '}),link('The Met Open Access','https://metmuseum.github.io/'),' ',link('Art Institute of Chicago','https://www.artic.edu/open-access/open-access-images'),' ',link('Cleveland Museum of Art','https://www.clevelandart.org/open-access-api'),' ',link('Rijksmuseum','https://data.rijksmuseum.nl/policy/information-and-data-policy'),' ',link('Minneapolis Institute of Art','https://new.artsmia.org/copyright-and-image-access/'),' ',link('Wellcome Collection','https://developers.wellcomecollection.org/api/catalogue'),' ',link('Wikimedia Commons','https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia')))}
