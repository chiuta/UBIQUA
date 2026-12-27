/* ⚖ Domeniu public: numai lucrări marcate „domeniu public” sau CC0, din surse oficiale fără cheie, direct din browser.
   Cărți: Wikisource (textul apare numai dacă pagina are marcaj de domeniu public) Project Gutenberg prin oglinda
   de pe Internet Archive și cărți scanate de biblioteci, tot de acolo (ultimele două: numai fișe cu statut NOT_IN_COPYRIGHT).
   Filme și sunet: Internet Archive (colecții alese ȘI licență PD/CC0 în fișă), Wikimedia Commons, NASA; sunet și din Openverse.
   Imagini: Wikimedia Commons, NASA, Wellcome Collection, Library of Congress, Openverse.
   gutenberg.org și oglinzile lui obișnuite nu trimit antet CORS: de acolo cartea se deschide din fișierul descărcat de
   utilizator. LibriVox și catalogul Gutendex rămân în secțiunea Cărți, muzeele în secțiunea Artă.
   Textele externe apar numai cu textContent. Din reader.js se folosesc reader_open și reader_blocks (singurele exportate). */
const pdomain_KEY='ubq_pdomain';
const pdomain_CACHE=new Map();
const pdomain_GAP={loc:0};
const pdomain_TABS=[['book','📖 Cărți'],['video','🎞 Filme și emisiuni'],['audio','🎵 Muzică și sunet'],['image','🖼 Imagini']];
const pdomain_KINDS={book:['ws','gut','scan'],video:['ia','commons','nasa'],audio:['ia','commons','nasa','openverse'],image:['commons','nasa','wellcome','loc','openverse']};
const pdomain_NAMES={ws:'Wikisource',gut:'Project Gutenberg (oglinda Internet Archive)',scan:'Cărți scanate din biblioteci (Internet Archive)',commons:'Wikimedia Commons',ia:'Internet Archive',nasa:'NASA',wellcome:'Wellcome Collection',loc:'Library of Congress',openverse:'Openverse'};
const pdomain_LIC={cc0:'CC0 1.0 (renunțare la drepturi)',pdm:'Public Domain Mark (domeniu public)',pd:'Domeniu public',ded:'Dedicație în domeniul public (Creative Commons)',us:'Domeniu public în SUA (material NASA, nu CC0)',loc:'Fără restricții cunoscute (Library of Congress), lucrare veche'};
const pdomain_SHORT={cc0:'CC0',pdm:'Domeniu public',pd:'Domeniu public',ded:'Domeniu public',us:'PD în SUA',loc:'Fără restricții'};
const pdomain_LICURL={cc0:'https://creativecommons.org/publicdomain/zero/1.0/',pdm:'https://creativecommons.org/publicdomain/mark/1.0/',us:'https://www.nasa.gov/nasa-brand-center/images-and-media/'};
/* categorie: [etichetă, cuvinte (în engleză: colecțiile sunt descrise în engleză), colecție Internet Archive] */
const pdomain_CHIPS={
 video:[['Toate',''],['Lungmetraje','','collection:feature_films'],['Film mut','silent film','collection:silent_films'],['Desene animate','animation','collection:(animationandcartoons OR classic_cartoons)'],['TV clasică','television','collection:classic_tv'],['Comedie','comedy','collection:Comedy_Films'],['SF și groază','science fiction','collection:SciFi_Horror'],['Documentare de epocă','documentary','collection:prelinger'],['Jurnale de actualități','newsreel','collection:universal_newsreels'],['Spațiu','space','collection:nasa']],
 audio:[['Toate',''],['Muzică clasică','classical music','collection:musopen'],['Radio de altădată','radio','collection:oldtimeradio'],['Discuri vechi','phonograph','(collection:78rpm AND year:[1800 TO {rec}])'],['Netlabels CC0','','collection:netlabels'],['Discursuri','speech'],['Natură','bird'],['Imnuri','anthem'],['Folclor','folk song']],
 image:[['Toate',''],['Peisaje','landscape'],['Portrete','portrait'],['Hărți vechi','old map'],['Gravuri','engraving'],['Afișe','poster'],['Plante','botanical'],['Animale','animals'],['Arhitectură','architecture'],['Anatomie','anatomy'],['România','Romania'],['Spațiu','nebula']]};
const pdomain_IA_VIDEO='collection:(feature_films OR silent_films OR classic_tv OR prelinger OR animationandcartoons OR classic_cartoons OR universal_newsreels OR SciFi_Horror OR Comedy_Films OR nasa)';
const pdomain_IA_OK=/creativecommons\.org\/(publicdomain\/(zero|mark)|licenses\/publicdomain)/i;
const pdomain_ADULT=/\b(porn\w*|xxx|hentai|erotic\w*|sex)\b/i;
/* codurile de limbă folosite în fișele oglinzii Gutenberg */
const pdomain_GUTLANG={ro:'rum OR ron OR Romanian',en:'eng OR en OR English',fr:'fre OR fra OR fr OR French',de:'ger OR deu OR de OR German',es:'spa OR es OR Spanish',it:'ita OR it OR Italian',pt:'por OR pt OR Portuguese',hu:'hun OR hu OR Hungarian',pl:'pol OR pl OR Polish',ru:'rus OR ru OR Russian',uk:'ukr OR uk',cs:'cze OR ces OR cs OR Czech',sk:'slo OR slk OR sk',hr:'hrv OR scr OR hr',sr:'srp OR scc OR sr',bg:'bul OR bg OR Bulgarian',mk:'mac OR mkd OR mk',el:'gre OR ell OR el OR Greek',tr:'tur OR tr',hy:'arm OR hye OR hy',he:'heb OR he OR Hebrew',yi:'yid OR yi OR Yiddish',la:'lat OR la OR Latin',eo:'epo OR eo OR Esperanto',nl:'dut OR nld OR nl OR Dutch',sv:'swe OR sv OR Swedish',da:'dan OR da OR Danish',ja:'jpn OR ja OR Japanese',ko:'kor OR ko',zh:'chi OR zho OR zh OR Chinese'};
const pdomain_WS=[['ro','Română'],['en','English'],['fr','Français'],['de','Deutsch'],['es','Español'],['it','Italiano'],['pt','Português'],['hu','Magyar'],['pl','Polski'],['ru','Русский'],['uk','Українська'],['cs','Čeština'],['sk','Slovenčina'],['hr','Hrvatski'],['sr','Српски'],['bg','Български'],['mk','Македонски'],['el','Ελληνικά'],['tr','Türkçe'],['hy','Հայերեն'],['he','עברית'],['yi','ייִדיש'],['la','Latina'],['eo','Esperanto'],['nl','Nederlands'],['sv','Svenska'],['da','Dansk'],['ja','日本語'],['ko','한국어'],['zh','中文'],['','Multilingv (wikisource.org)']];
const pdomain_BOOKQ={ro:['Mihai Eminescu','Ion Creangă','Caragiale','George Coșbuc','Vasile Alecsandri','basm','poezii','nuvele'],en:['Edgar Allan Poe','Charles Dickens','Jane Austen','Mark Twain','fairy tales','poems'],fr:['Victor Hugo','Jules Verne','La Fontaine','Maupassant','contes'],de:['Goethe','Schiller','Grimm','Heine','Märchen'],es:['Cervantes','Bécquer','Quevedo','cuentos','poesía'],it:['Dante','Leopardi','Pirandello','Manzoni','poesie']};
/* marcaje de licență Wikisource: nume de formate/categorii (DP-… în română, PD-… în altele) și fraze din caseta de licență */
const pdomain_PD=/(^|[\s(/_-])(PD|DP)($|[\s_/-])|^CC-?0\b|public[ -]domain|domeniu(l)? public|domaine public|gemeinfrei|dom[ií]nio p[uú]blico|pubblico dominio|k[öo]zkincs|общественн\S* достояни|суспільн\S* надбанн|domen\S* publiczn|voln[ée] d[íi]lo|javn\S* dobr/i;
const pdomain_PHRASE=/public[ -]domain|domeniul public|domeniu public|domaine public|gemeinfrei|dom[ií]nio p[uú]blico|pubblico dominio|k[öo]zkincs|общественн\S* достояни|domen\S* publiczn/i;
const pdomain_NOTPD=/(^|[\s(/_-])CC[\s_-]?BY($|[\s_-])|creative commons attribution|GFDL|fair[ -]use|copyvio|non[- ]free|all rights reserved/i;
const pdomain_WS_DROP='.ws-noexport,.noprint,.mw-editsection,.pagenum,.ws-pagenum,.licenseContainer,.licensetpl,.navbox,.mw-empty-elt,style,.ambox,#headertemplate,.headertemplate,.ws-header,.catlinks,.sisterproject';
const pdomain_CSS=`.pdomain-grid{display:flex;flex-wrap:wrap;margin:8px -5px}
.pdomain-card{display:block;width:calc(50% - 10px);margin:5px;padding:6px;text-align:left;overflow:hidden;border-radius:10px}
.pdomain-card img,.pdomain-ico{display:block;width:100%;height:140px;object-fit:contain;border-radius:6px;background:rgba(128,128,128,.15)}
.pdomain-ico{font-size:3em;line-height:140px;text-align:center}
.pdomain-card b,.pdomain-card small{display:block;margin-top:4px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.pdomain-book{display:block;width:calc(100% - 10px);margin:5px;padding:10px;text-align:left;border-radius:10px;overflow-wrap:anywhere}
.pdomain-book b,.pdomain-book small{display:block;margin-top:3px}
@media(min-width:600px){.pdomain-card{width:calc(33.33% - 10px)}}
@media(min-width:900px){.pdomain-card{width:calc(25% - 10px)}}
.pdomain-warn{border:1px solid #c80;border-radius:10px;padding:8px 10px}
.pdomain-dlg{overflow-wrap:anywhere;max-width:96vw;max-height:92vh;overflow:auto;box-sizing:border-box}
.pdomain-dlg .pdomain-big,.pdomain-dlg video{display:block;max-width:100%;max-height:62vh;margin:8px auto}
.pdomain-dlg video{width:100%;background:#000}
.pdomain-dlg small{display:block;margin:4px 0}`;

/* ---------- ajutoare ---------- */
const pdomain_str=v=>Array.isArray(v)?v.join(', '):String(v??'');
function pdomain_text(v,n=300){let s=pdomain_str(v);if(/[<&]/.test(s))s=new DOMParser().parseFromString(s,'text/html').body.textContent||'';return s.replace(/\s+/g,' ').trim().slice(0,n)}
function pdomain_url(u){let s=String(u||'').trim();if(s.startsWith('//'))s='https:'+s;try{const x=new URL(s);if(x.protocol==='http:')x.protocol='https:';return x.protocol==='https:'?x.href:''}catch{return''}}
/* cuvintele căutate, fără semne care ar schimba sintaxa interogării */
const pdomain_words=v=>String(v||'').toLowerCase().replace(/[\s!-\/:-@\[-`{-~„”“«»’‘–—…]+/g,' ').trim().split(' ').filter(Boolean).slice(0,8);
/* an până la care o lucrare e sigur veche: publicații din SUA după 95 de ani (96), înregistrări sonore după 100 (101) */
const pdomain_oldYear=(n=96)=>new Date().getFullYear()-n;
const pdomain_playable=(media,list)=>{const ok=list.filter(s=>!s.type||media.canPlayType(s.type.split(';')[0])!=='');return ok.length?ok:list};
const pdomain_why=e=>e.message==='429'?'limită de cereri atinsă, încearcă mai târziu':e.message==='403'?'refuză cererea acum':e.name==='SyntaxError'?'răspuns neașteptat':/^\d+$/.test(e.message)?'eroare '+e.message:'nu răspunde (sau nu permite accesul din browser)';
async function pdomain_get(url,ttl=9e5){
 const hit=pdomain_CACHE.get(url);if(hit&&Date.now()-hit.at<ttl)return hit.v;
 const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(String(r.status));
 const v=await r.json();pdomain_CACHE.set(url,{at:Date.now(),v});if(pdomain_CACHE.size>80)pdomain_CACHE.delete(pdomain_CACHE.keys().next().value);
 return v}

/* sursele sunt descrise mai ales în engleză: cuvintele românești uzuale se traduc pentru căutare */
const pdomain_EN=Object.fromEntries('muzica:music,cantec:song,cantece:songs,colinda:carol,colinde:carol,clasica:classical,populara:folk,folclor:folk,filme:film,desene:cartoon,animate:animation,comedie:comedy,documentar:documentary,razboi:war,peisaj:landscape,peisaje:landscape,portret:portrait,portrete:portrait,harta:map,harti:map,munte:mountain,munti:mountain,mare:sea,lac:lake,rau:river,padure:forest,floare:flower,flori:flower,pasare:bird,pasari:bird,animale:animal,caine:dog,pisica:cat,cal:horse,oras:city,sat:village,castel:castle,biserica:church,manastire:monastery,tren:train,avion:airplane,masina:car,vapor:ship,luna:moon,soare:sun,stele:stars,planeta:planet,spatiu:space,stiinta:science,medicina:medicine,copii:children,scoala:school,fotbal:football,dans:dance,poveste:tale,basm:fairy tale,poezie:poetry,istorie:history,vechi:old,afis:poster,gravura:engraving,pictura:painting,fotografie:photograph,vioara:violin,pian:piano,discurs:speech,iarna:winter,vara:summer,primavara:spring,toamna:autumn,craciun:christmas'.split(',').map(x=>x.split(':')));
const pdomain_en=s=>s.trim().split(/\s+/).map(w=>{const k=w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');return Object.prototype.hasOwnProperty.call(pdomain_EN,k)?pdomain_EN[k]:w}).join(' ');
/* titlurile străine nu trec prin traducerea interfeței (același marcaj ca reader_keep) */
function pdomain_keep(n){if(n.nodeType===3)n._tr=n.nodeValue;else for(const c of n.childNodes||[])pdomain_keep(c);return n}

/* ---------- Wikimedia Commons: statut „domeniu public” sau CC0 în datele structurate, verificat încă o dată în metadate ---------- */
function pdomain_fromCommons(kind,x){
 const i=(x.imageinfo||x.videoinfo||[])[0];if(!i)return null;
 const m=i.extmetadata||{},v=k=>pdomain_text(m[k]?.value,200),code=v('License').toLowerCase(),short=v('LicenseShortName');
 const lic=code==='cc0'||/^cc0\b/i.test(short)?'cc0':code==='pd'||/^(public domain|pdm\b)/i.test(short)?'pd':'';
 const url=pdomain_url(i.url);if(!lic||!url)return null;
 const thumb=pdomain_url(i.thumburl),title=v('ObjectName')||String(x.title).replace(/^[^:]+:/,'').replace(/\.\w{2,5}$/,'').replace(/_/g,' ');
 const it={key:'c'+x.pageid,kind,title,by:v('Artist'),date:v('DateTimeOriginal').slice(0,40),lic,licURL:lic==='cc0'?pdomain_LICURL.cc0:'',source:'commons',page:pdomain_url(i.descriptionurl),file:url,note:v('Restrictions')?'Pot exista alte restricții (nu de autor): '+v('Restrictions'):''};
 if(kind==='image'){it.thumb=thumb||url;it.big=i.width>1280&&/\/500px-/.test(thumb)?thumb.replace('/500px-','/1280px-'):/^image\/(jpeg|png|gif|webp)$/.test(i.mime)?url:thumb;return it}
 const list=[].concat(i.derivatives||[]).map(d=>({src:pdomain_url(d.src),type:String(d.type||''),h:+d.height||0})).filter(s=>s.src);
 if(!list.some(s=>s.src===url))list.push({src:url,type:String(i.mime||''),h:+i.height||0});
 /* video: cât mai aproape de 480p; sunet: întâi MP3, redat peste tot */
 list.sort((a,b)=>kind==='video'?Math.abs(a.h-480)-Math.abs(b.h-480):(/mpeg|mp3/.test(b.type)?1:0)-(/mpeg|mp3/.test(a.type)?1:0));
 it.thumb=kind==='video'?thumb:'';it.load=async()=>[{title,sources:list}];return it}
async function pdomain_commons(kind,c,st){
 const img=kind==='image',p=img?'ii':'vi',u=new URL('https://commons.wikimedia.org/w/api.php');
 const set={action:'query',format:'json',formatversion:2,origin:'*',generator:'search',gsrnamespace:6,gsrlimit:24,gsroffset:st.off||0,
  gsrsearch:[`filetype:${img?'bitmap':kind}`,'haswbstatement:P6216=Q19652|P275=Q6938433',...pdomain_words(c.en)].join(' '),
  prop:img?'imageinfo':'videoinfo',[p+'prop']:'url|mime|size|extmetadata'+(img?'':'|derivatives'),[p+'urlwidth']:500,
  [p+'extmetadatafilter']:'License|LicenseShortName|Artist|ObjectName|DateTimeOriginal|Restrictions'};
 if(!c.en)set.gsrsort='random';
 for(const k in set)u.searchParams.set(k,set[k]);
 const j=await pdomain_get(u.href,c.en?9e5:0);if(j.error)throw Error('api');
 st.off=j.continue?.gsroffset;st.done=!st.off;
 return{items:[].concat(j.query?.pages||[]).sort((a,b)=>(a.index||0)-(b.index||0)).map(x=>pdomain_fromCommons(kind,x)).filter(Boolean)}}

/* ---------- NASA: material al guvernului SUA; se scot cele cu drepturi ale altora ---------- */
function pdomain_fromNasa(kind,x){
 const d=x?.data?.[0];if(!d||!d.nasa_id||d.media_type!==kind)return null;
 const credit=[d.secondary_creator,d.photographer].map(pdomain_str).filter(Boolean).join(', '),all=[d.title,d.description,d.description_508,credit].map(pdomain_str).join(' ');
 if(/©|\(c\)\s*(19|20)\d\d|copyright|all rights reserved|courtesy(?! (of )?NASA)/i.test(all)||/\b(ESA|ESO|JAXA|CSA|CNES|DLR|ISRO)\b|European Space|Roscosmos|SpaceX|Blue Origin|Getty|Associated Press|Reuters/i.test(credit))return null;
 const links=[].concat(x.links||[]).map(l=>pdomain_url(l.href)).filter(h=>/\.(jpe?g|png|gif)$/i.test(h)),pick=re=>links.find(h=>re.test(h));
 const id=String(d.nasa_id),title=pdomain_text(d.title,200)||id;
 const it={key:'n'+id,kind,title,by:pdomain_text(credit||d.center,120),date:pdomain_str(d.date_created).slice(0,10),lic:'us',licURL:pdomain_LICURL.us,source:'nasa',page:'https://images.nasa.gov/details/'+encodeURIComponent(id),desc:pdomain_text(d.description,600),note:'Persoanele identificabile și siglele NASA au alte restricții (imagine personală, însemne).'};
 it.thumb=pick(/~thumb\./)||links[0]||'';
 if(kind==='image'){it.big=pick(/~large\./)||pick(/~medium\./)||it.thumb;it.file=pick(/~orig\./)||it.big;return it.thumb?it:null}
 it.load=async()=>{const a=await pdomain_get('https://images-api.nasa.gov/asset/'+encodeURIComponent(id));
  const f=[].concat(a.collection?.items||[]).map(i=>pdomain_url(i.href)).filter(Boolean);
  const res=kind==='video'?[/~medium\.mp4$/i,/~small\.mp4$/i,/~mobile\.mp4$/i,/~orig\.mp4$/i]:[/~128k\.mp3$/i,/\.mp3$/i,/\.m4a$/i,/\.wav$/i];
  const sources=[...new Set(res.map(re=>f.find(h=>re.test(h))).filter(Boolean))].map(src=>({src,type:''}));
  return sources.length?[{title,sources}]:[]};
 return it}
async function pdomain_nasa(kind,c,st){
 const page=st.page||1,u=new URL('https://images-api.nasa.gov/search'),q=u.searchParams;
 if(c.en)q.set('q',c.en);q.set('media_type',kind);q.set('page',page);q.set('page_size',24);
 const col=(await pdomain_get(u.href)).collection;if(!col||!Array.isArray(col.items))throw Error('format');
 const total=+col.metadata?.total_hits||0;st.page=page+1;st.done=!col.items.length||page*24>=Math.min(total,9600);
 return{total,items:col.items.map(x=>pdomain_fromNasa(kind,x)).filter(Boolean)}}

/* ---------- Wellcome Collection (istoria medicinei și a științei): filtru de licență CC0 / PDM ---------- */
async function pdomain_wellcome(kind,c,st){
 const page=st.page||1,u=new URL('https://api.wellcomecollection.org/catalogue/v2/images'),q=u.searchParams;
 if(c.en)q.set('query',c.en);q.set('locations.license','pdm,cc-0');q.set('pageSize',24);q.set('page',page);
 const j=await pdomain_get(u.href);if(!Array.isArray(j.results))throw Error('format');
 st.page=page+1;st.done=page>=(+j.totalPages||0);
 return{total:+j.totalResults||0,items:j.results.map(r=>{
  const l=[].concat(r.locations||[]).find(x=>/^(pdm|cc-0)$/.test(x?.license?.id)),info=pdomain_url(r.thumbnail?.url);
  if(!l||!/\/info\.json$/.test(info))return null;
  const base=info.replace(/\/info\.json$/,''),lic=l.license.id==='cc-0'?'cc0':'pdm';
  return{key:'w'+r.id,kind,title:pdomain_text(r.source?.title,200)||'Fără titlu',by:pdomain_text(l.credit,120),date:'',lic,licURL:pdomain_LICURL[lic],source:'wellcome',
   page:`https://wellcomecollection.org/works/${encodeURIComponent(r.source?.id||'')}/images?id=${encodeURIComponent(r.id)}`,thumb:base+'/full/400,/0/default.jpg',big:base+'/full/!1280,1280/0/default.jpg',file:base+'/full/full/0/default.jpg'}}).filter(Boolean)}}

/* ---------- Library of Congress: numai lucrări vechi cu „No known restrictions”; limita lor este 20 de cereri pe minut ---------- */
async function pdomain_loc(kind,c,st){
 const at=Math.max(Date.now(),pdomain_GAP.loc+4000);pdomain_GAP.loc=at;if(at>Date.now())await new Promise(ok=>setTimeout(ok,at-Date.now()));
 const page=st.page||1,max=pdomain_oldYear(),u=new URL('https://www.loc.gov/photos/'),q=u.searchParams;
 q.set('fo','json');q.set('at','results,pagination');q.set('c',40);q.set('sp',page);q.set('dates','1700/'+max);if(c.en)q.set('q',c.en);
 const j=await pdomain_get(u.href);if(!Array.isArray(j.results))throw Error('format');
 st.page=page+1;st.done=!j.pagination?.next;
 return{items:j.results.map(r=>{
  const rights=[r.item?.rights_advisory,r.item?.rights_information,r.item?.rights,r.rights].map(pdomain_str).filter(Boolean).join(' '),year=+(pdomain_str(r.date).match(/\d{4}/)||[])[0];
  if(r.access_restricted||!/no known (copyright )?restrictions|public domain/i.test(rights)||!year||year>max)return null;
  const imgs=[].concat(r.image_url||[]).map(s=>pdomain_url(String(s).split('#')[0])).filter(s=>s&&!/\/static\//.test(s));if(!imgs.length)return null;
  return{key:'l'+(r.id||r.url),kind,title:pdomain_text(r.title,200)||'Fără titlu',by:pdomain_text(r.contributor,120),date:String(year),lic:'loc',licURL:'https://www.loc.gov/legal/',source:'loc',
   page:pdomain_url(r.url||r.id),thumb:imgs[0],big:imgs[imgs.length-1],note:'Declarația bibliotecii: „'+pdomain_text(rights,200)+'”. Nu este o licență CC0; publicat până în '+max+'.'}}).filter(Boolean)}}

/* ---------- Internet Archive: colecții alese ȘI licență PD/CC0; încărcările comunității sunt lăsate afară ---------- */
function pdomain_fromIA(kind,d){
 const id=String(d?.identifier||''),lu=pdomain_str(d?.licenseurl);if(!/^[\w.-]+$/.test(id)||!pdomain_IA_OK.test(lu))return null;
 const title=pdomain_text(d.title,200)||id;if(pdomain_ADULT.test(title+' '+id))return null;
 const lic=/\/zero\//i.test(lu)?'cc0':/\/mark\//i.test(lu)?'pdm':'ded';
 return{key:'a'+id,kind,title,by:pdomain_text(d.creator,120),date:pdomain_text(d.year,10),lic,licURL:pdomain_url(lu),source:'ia',page:'https://archive.org/details/'+id,thumb:'https://archive.org/services/img/'+id,
  note:'Marcajul de licență este cel din fișa de pe Internet Archive, pus de cine a publicat-o. La lucrări recente verifică înainte de a refolosi.',load:()=>pdomain_iaTracks(kind,id)}}
async function pdomain_iaTracks(kind,id){
 const j=await pdomain_get('https://archive.org/metadata/'+encodeURIComponent(id)),md=j.metadata||{};
 if(j.is_dark||String(md['access-restricted-item'])==='true'||!pdomain_IA_OK.test(pdomain_str(md.licenseurl)))throw Error('lic');
 const formats=kind==='video'?['h.264 IA','h.264','512Kb MPEG4','MPEG4','HiRes MPEG4','Ogg Video','WebM']:['VBR MP3','MP3','128Kbps MP3','64Kbps MP3','Ogg Vorbis'];
 const ext=kind==='video'?/\.(mp4|m4v|webm|ogv)$/i:/\.(mp3|ogg|oga|m4a|flac|wav)$/i,groups=new Map();
 for(const f of[].concat(j.files||[])){if(!f||typeof f.name!=='string'||f.private==='true'||!ext.test(f.name))continue;
  const base=String(f.source==='derivative'&&f.original?f.original:f.name).replace(/\.[^./]*$/,'');
  if(!groups.has(base))groups.set(base,[]);groups.get(base).push(f)}
 const rank=f=>{const i=formats.indexOf(f.format);return i<0?formats.length:i};
 return[...groups].sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true})).slice(0,300).map(([base,l])=>{l.sort((a,b)=>rank(a)-rank(b));
  return{title:pdomain_text(l.find(f=>f.title)?.title,120)||base.split('/').pop(),sources:l.slice(0,3).map(f=>({src:`https://archive.org/download/${id}/${f.name.split('/').map(encodeURIComponent).join('/')}`,type:''}))}})}
async function pdomain_ia(kind,c,st){
 const page=st.page||1,u=new URL('https://archive.org/advancedsearch.php'),p=u.searchParams,rec=pdomain_oldYear(101);
 const coll=c.chip[2]?c.chip[2].replace('{rec}',rec):kind==='video'?pdomain_IA_VIDEO:`(collection:(musopen OR oldtimeradio OR netlabels) OR (collection:78rpm AND year:[1800 TO ${rec}]))`;
 /* la o categorie cu colecție proprie nu se mai adaugă cuvintele ei */
 const words=[...new Set((c.chip[2]&&!c.typed?[]:[c.q,c.en]).map(v=>pdomain_words(v).join(' AND ')).filter(Boolean))];
 const text=words.map(w=>`title:(${w}) OR creator:(${w}) OR subject:(${w})`).join(' OR ');
 p.set('q',[`mediatype:${kind==='video'?'movies':'audio'}`,coll,'licenseurl:(*publicdomain*)',text&&`(${text})`,c.old&&(kind==='video'?`(collection:(prelinger OR universal_newsreels OR nasa) OR year:[1800 TO ${pdomain_oldYear()}])`:`year:[1800 TO ${pdomain_oldYear()}]`),'-access-restricted-item:true'].filter(Boolean).join(' AND '));
 for(const f of['identifier','title','creator','year','licenseurl'])p.append('fl[]',f);
 p.append('sort[]',c.sort==='old'?'date asc':c.sort==='new'?'publicdate desc':'downloads desc');p.set('rows',24);p.set('page',page);p.set('output','json');
 const r=(await pdomain_get(u.href)).response;if(!Array.isArray(r?.docs))throw Error('format');
 const total=+r.numFound||0;st.page=page+1;st.done=page*24>=Math.min(total,9984);
 return{total,items:r.docs.map(d=>pdomain_fromIA(kind,d)).filter(Boolean)}}

/* ---------- Openverse: fără cont sunt foarte puține căutări pe zi, deci e oprit la început ---------- */
function pdomain_ovUsed(){const v=store.get('ubq_pdomain_ov',{});return v.day===new Date().toISOString().slice(0,10)?+v.n||0:0}
async function pdomain_openverse(kind,c,st){
 if(!c.en){st.done=true;return{items:[],info:'scrie un cuvânt sau alege o categorie'}}
 const page=st.page||1,url=`https://api.openverse.org/v1/${kind==='audio'?'audio':'images'}/?license=cc0,pdm&page_size=20&page=${page}&q=${encodeURIComponent(c.en.slice(0,100))}`;
 if(!pdomain_CACHE.has(url))store.set('ubq_pdomain_ov',{day:new Date().toISOString().slice(0,10),n:pdomain_ovUsed()+1});
 const j=await pdomain_get(url,864e5);if(!Array.isArray(j.results))throw Error('format');
 st.page=page+1;st.done=page>=Math.min(+j.page_count||0,12);
 return{total:+j.result_count||0,info:`${pdomain_ovUsed()} căutări azi din acest browser`,items:j.results.map(r=>{
  const lic=r.license,file=pdomain_url(r.url);if(!/^(cc0|pdm)$/.test(lic)||!file)return null;
  const title=pdomain_text(r.title,200)||'Fără titlu';
  const it={key:'o'+r.id,kind,title,by:pdomain_text(r.creator,120),date:'',lic,licURL:pdomain_url(r.license_url)||pdomain_LICURL[lic],source:'openverse',page:pdomain_url(r.foreign_landing_url),file,
   via:'Openverse ← '+pdomain_text(r.source||r.provider,60),note:'Openverse nu verifică licențele: controlează marcajul pe pagina sursei.'};
  if(kind==='image'){it.thumb=pdomain_url(r.thumbnail)||file;it.big=file}else{it.thumb='';it.load=async()=>[{title,sources:[{src:file,type:''}]}]}
  return it}).filter(Boolean)}}
const pdomain_PROVIDERS={commons:pdomain_commons,ia:pdomain_ia,nasa:pdomain_nasa,wellcome:pdomain_wellcome,loc:pdomain_loc,openverse:pdomain_openverse};

/* ---------- Wikisource ---------- */
const pdomain_wsHost=lang=>(lang?lang+'.':'')+'wikisource.org';
const pdomain_wsURL=(lang,t)=>`https://${pdomain_wsHost(lang)}/wiki/${encodeURIComponent(t.replace(/ /g,'_')).replace(/%2F/g,'/').replace(/%3A/g,':')}`;
async function pdomain_wsApi(lang,params,ttl){
 const u=new URL(`https://${pdomain_wsHost(lang)}/w/api.php`),all={format:'json',formatversion:2,origin:'*',...params};
 for(const k in all)u.searchParams.set(k,all[k]);
 const j=await pdomain_get(u.href,ttl);if(j.error)throw Error('api');return j}
/* names = categorii și formate ale paginii; doc = pagina redată. pd = are marcaj și nimic care să spună altă licență */
function pdomain_wsEval(names,doc){
 const n=names.map(x=>String(x).replace(/^[^:]+:/,'').replace(/_/g,' '));
 let why=n.find(x=>pdomain_PD.test(x))||'',no=n.some(x=>pdomain_NOTPD.test(x));
 if(doc){
  for(const i of doc.querySelectorAll('img')){const s=i.getAttribute('src')||'';
   if(/cc[-_.]by|by-sa\.|gfdl|heckert_gnu/i.test(s))no=true;else if(!why&&/PD[-_]icon|PD-logo|public[-_]?domain|Cc-zero|CC0[-_]/i.test(s))why='pictograma de domeniu public'}
  for(const e of doc.querySelectorAll('[class],[id]')){
   if(!/licen|copyright|(^|[\s_-])(pd|dp)([\s_-]|$)/i.test(`${e.getAttribute('class')||''} ${e.getAttribute('id')||''}`))continue;
   const t=e.textContent||'';if(pdomain_NOTPD.test(t))no=true;else if(!why&&pdomain_PHRASE.test(t))why='caseta de licență din pagină'}}
 return{pd:!!why&&!no,no,why}}
async function pdomain_wsSearch(lang,q,st){
 let rows;
 if(q){const j=await pdomain_wsApi(lang,{action:'query',list:'search',srsearch:q,srnamespace:0,srlimit:20,sroffset:st.off||0,srprop:'snippet|wordcount'});
  rows=j.query?.search||[];st.off=j.continue?.sroffset;st.done=!st.off}
 else{rows=(await pdomain_wsApi(lang,{action:'query',list:'random',rnnamespace:0,rnfilterredir:'nonredirects',rnlimit:20},0)).query?.random||[];st.done=false}
 /* licența se citește din categorii și formate, și pentru pagina rădăcină a lucrărilor în capitole */
 const titles=[...new Set(rows.reduce((a,r)=>a.concat(r.title,r.title.split('/')[0]),[]))],meta=new Map();
 for(let i=0;i<titles.length;i+=20){let cont={};
  for(let k=0;k<3;k++){const v=await pdomain_wsApi(lang,{action:'query',titles:titles.slice(i,i+20).join('|'),prop:'categories|templates',cllimit:'max',tllimit:'max',...cont});
   for(const p of v.query?.pages||[])meta.set(p.title,(meta.get(p.title)||[]).concat((p.categories||[]).map(x=>x.title),(p.templates||[]).map(x=>x.title)));
   if(!v.continue)break;cont=v.continue}}
 return rows.map(r=>{const own=pdomain_wsEval(meta.get(r.title)||[]),root=pdomain_wsEval(meta.get(r.title.split('/')[0])||[]);
  if(own.no||root.no)return null;
  return{lang,title:r.title,snippet:pdomain_text(r.snippet,220),words:+r.wordcount||0,pd:own.pd||root.pd,why:own.why||root.why}}).filter(Boolean).sort((a,b)=>b.pd-a.pd)}
async function pdomain_wsPage(lang,title){
 const p=(await pdomain_wsApi(lang,{action:'parse',page:title,prop:'text|categories|templates|links',redirects:1,disableeditsection:1,disabletoc:1})).parse;
 if(!p)throw Error('format');
 return{title:p.title,url:pdomain_wsURL(lang,p.title),doc:new DOMParser().parseFromString(String(p.text||''),'text/html'),
  names:[...(p.categories||[]).map(x=>x.category||''),...(p.templates||[]).map(x=>x.title||'')],links:p.links||[]}}
/* fără imagini: licența fiecăreia nu poate fi verificată de aici */
function pdomain_wsBlocks(pg){const body=pg.doc.body.cloneNode(true);for(const n of body.querySelectorAll(pdomain_WS_DROP))n.remove();return reader_blocks(body.innerHTML,pg.url).filter(b=>b.t!=='img')}
/* capitolele (subpagini), în ordinea din cuprins */
function pdomain_wsSubs(pg){const out=[];
 for(const a of pg.doc.querySelectorAll('a[href^="/wiki/"]')){let t='';try{t=decodeURIComponent(a.getAttribute('href').slice(6).split('#')[0]).replace(/_/g,' ')}catch{}
  if(t.startsWith(pg.title+'/')&&!out.includes(t))out.push(t)}
 return out.slice(0,200)}

/* ---------- cărți din Internet Archive: oglinda Project Gutenberg și scanări de bibliotecă (descărcările au CORS) ---------- */
/* colecții de biblioteci; încărcările comunității sunt lăsate afară */
const pdomain_SCANS='collection:(americana OR toronto OR europeanlibraries OR library_of_congress OR biodiversity OR medicalheritagelibrary)';
async function pdomain_iaBooks(src,lang,query,st){
 const page=st.page||1,u=new URL('https://archive.org/advancedsearch.php'),p=u.searchParams,w=pdomain_words(query).join(' AND '),codes=pdomain_GUTLANG[lang];
 const only=src==='gut'?['collection:gutenberg']:[pdomain_SCANS,`year:[1400 TO ${pdomain_oldYear()}]`,'-access-restricted-item:true'];
 p.set('q',['mediatype:texts',...only,'possible-copyright-status:NOT_IN_COPYRIGHT',codes&&`language:(${codes})`,w&&`(title:(${w}) OR creator:(${w}) OR subject:(${w}))`].filter(Boolean).join(' AND '));
 for(const f of['identifier','title','creator','year'])p.append('fl[]',f);
 p.append('sort[]','downloads desc');p.set('rows',20);p.set('page',page);p.set('output','json');
 const r=(await pdomain_get(u.href)).response;if(!Array.isArray(r?.docs))throw Error('format');
 st.page=page+1;st.done=page*20>=Math.min(+r.numFound||0,9980);
 return r.docs.map(d=>{const id=String(d.identifier||''),title=pdomain_text(d.title,200);
  return/^[\w.-]+$/.test(id)&&!pdomain_ADULT.test(title)?{src,id,lang:codes?lang:'',title:title||id,by:pdomain_text([].concat(d.creator||[]).join('; '),120),year:src==='scan'?pdomain_text(d.year,10):''}:null}).filter(Boolean)}
/* text recunoscut automat din scanări: cuvintele rupte la capăt de rând se lipesc */
function pdomain_ocr(text,lang){
 const t=String(text).replace(/\r\n?/g,'\n').replace(/([a-zăâîșşțţà-öø-ÿ])[-¬]\n[ \t]*(?=[a-zăâîșşțţà-öø-ÿ])/g,'$1');
 return{parts:pdomain_splitText(t),lang,html:false}}
/* dintre fișierele text: întâi UTF-8, apoi 8 biți (păstrează diacriticele), apoi restul */
function pdomain_gutFile(files){
 const rank=n=>/-0\.txt$|utf-?8$/i.test(n)?0:/-8\.txt$/i.test(n)?1:2;
 return[].concat(files||[]).filter(f=>/\.txt(\.utf-?8)?$/i.test(f?.name)&&!/_meta\.txt$|readme|license|index|donat/i.test(f.name))
  .sort((a,b)=>rank(a.name)-rank(b.name)||b.size-a.size)[0]?.name||''}
/* răspunsul nu spune mereu codarea corectă: UTF-8 dacă se poate, altfel cea scrisă în antetul cărții */
function pdomain_decode(buf){
 try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{}
 const latin=new TextDecoder('windows-1252').decode(buf),m=/character set encoding:\s*(iso-8859-\d+|windows-125\d|cp-?125\d|koi8-r|big5)/i.exec(latin.slice(0,6000));
 if(m)try{return new TextDecoder(m[1].toLowerCase().replace(/^cp-?/,'windows-')).decode(buf)}catch{}
 return latin}

/* ---------- fișier Project Gutenberg (din oglindă sau descărcat de utilizator) ---------- */
/* cititorul primește cel mult circa 600 000 de caractere odată: cărțile lungi se împart în părți de ~300 000 */
function pdomain_textBlocks(text){
 const out=[];
 for(const para of String(text).split(/\n(?:[ \t]*\n)+/)){
  const l=para.split('\n').map(x=>x.trim()).filter(Boolean);
  if(l.length)out.push({t:'p',x:l.join(l.join('').length/l.length<45?'\n':' ')})}/* versurile își păstrează rândurile */
 return out}
function pdomain_splitText(text,max=3e5){
 const parts=[];let buf='',n=0;
 for(const para of text.split(/\n(?:[ \t]*\n)+/)){if(buf&&(buf.length+para.length>max||n>=3000)){parts.push(buf);buf='';n=0}buf+=para+'\n\n';n++}
 if(buf.trim())parts.push(buf);return parts}
function pdomain_splitHtml(text,max=3e5){
 const body=new DOMParser().parseFromString(text,'text/html').body,parts=[];let buf='',len=0,count=0;
 for(const n of body.querySelectorAll('.pg-boilerplate,script,style'))n.remove();
 const add=n=>{const l=(n.textContent||'').length;
  if(n.nodeType===1&&l>max&&n.firstElementChild){for(const c of n.childNodes)add(c);return}
  if(n.nodeType!==1&&!(n.nodeType===3&&n.textContent.trim()))return;
  if(buf&&(len+l>max||count>=3000)){parts.push(buf);buf='';len=0;count=0}
  buf+=n.nodeType===1?n.outerHTML:el('p',{textContent:n.textContent}).outerHTML;len+=l;count++};
 for(const c of body.childNodes)add(c);
 if(buf)parts.push(buf);return parts}
function pdomain_gutenberg(name,raw){
 const text=String(raw).replace(/\r\n?/g,'\n'),html=/^\s*(<\?xml|<!DOCTYPE|<html)/i.test(text);
 /* la HTML, antetul se caută în textul fără stiluri și fără etichete */
 const head=(html?text.slice(0,2e5).replace(/<(style|script)\b[\s\S]*?<\/\1>/gi,'').replace(/<\/?(p|div|br|li|h\d|section|title|pre|tr)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,''):text).replace(/\n\s*\n/g,'\n').slice(0,6000);
 if(!/project gutenberg/i.test(head))return{err:'Nu pare o carte Project Gutenberg. Pentru alte texte folosește secțiunea Cititor.'};
 if(/copyrighted project gutenberg/i.test(head))return{err:'Această carte este protejată de drepturi de autor (nu e domeniu public), deci nu intră aici.'};
 const field=n=>pdomain_text((new RegExp(`^[ \\t]*${n}\\s*:\\s*([^\\n]+)`,'mi').exec(head)||[])[1],200);
 let parts;
 if(html)parts=pdomain_splitHtml(text);
 else{let body=text;const a=/\*\*\*\s*START OF TH(E|IS) PROJECT GUTENBERG EBOOK[\s\S]*?\*\*\*/i.exec(body)||/\*END\*\s*THE SMALL PRINT[^\n]*\*END\*/i.exec(body);if(a)body=body.slice(a.index+a[0].length);
  const z=body.search(/\*\*\*\s*END OF TH(E|IS) PROJECT GUTENBERG EBOOK|^End of (the )?Project Gutenberg/im);if(z>0)body=body.slice(0,z);parts=pdomain_splitText(body)}
 if(!parts.length)return{err:'Fișierul nu are text de citit.'};
 const lang={english:'en',romanian:'ro',french:'fr',german:'de',spanish:'es',italian:'it',portuguese:'pt',dutch:'nl',hungarian:'hu',polish:'pl',russian:'ru',greek:'el',latin:'la'}[field('Language').toLowerCase()]||'';
 return{title:field('Title')||pdomain_text((/<title>([^<]+)<\/title>/i.exec(text.slice(0,2e4))||[])[1],200)||name.replace(/\.\w+$/,''),by:field('Author'),lang,parts,html}}

/* rezultatele surselor se intercalează */
function pdomain_mix(into,lists){for(let i=0;lists.some(l=>i<l.length);i++)for(const l of lists)if(i<l.length)into.push(l[i])}

/* ---------- modulul ---------- */
function mod_pdomain(){
 start();
 if(!document.getElementById('pdomain-css'))document.head.append(el('style',{id:'pdomain-css',textContent:pdomain_CSS}));
 const saved=store.get(pdomain_KEY,{});
 const pr={tab:pdomain_TABS.some(t=>t[0]===saved.tab)?saved.tab:'book',ws:pdomain_WS.some(l=>l[0]===saved.ws)?saved.ws:pdomain_WS.some(l=>l[0]===UL)?UL:'ro',
  sort:['pop','old','new'].includes(saved.sort)?saved.sort:'pop',old:!!saved.old,oldv:saved.oldv!==false,off:Array.isArray(saved.off)?saved.off.filter(x=>typeof x==='string'):['audio:openverse','image:openverse']};
 const save=()=>store.set(pdomain_KEY,pr);
 let dead=false,dlg=null,dlgSeq=0,lastFocus=null;
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const keep=pdomain_keep;
 const goSec=(id,fn)=>()=>{if(typeof openSec==='function')openSec(id);else if(fn)fn()};
 const enabled=kind=>pdomain_KINDS[kind].filter(s=>!pr.off.includes(kind+':'+s));
 const quiet=()=>{if(typeof stopRadio==='function'){stopRadio();if($('radio'))$('radio').hidden=true}if(typeof stopTV==='function')stopTV()};
 /* butoane proprii de redare: comenzile native nu se ating sigur cu telecomanda TV */
 const named=(t,label,fn)=>{const b=B(t,fn);b.setAttribute('aria-label',label);return b};
 const toggle=m=>named('⏯','Redă sau pune pe pauză',()=>{if(m.paused)m.play()?.catch(()=>{});else m.pause()});

 /* ----- fereastra de detalii: <dialog>, deci Esc și „Înapoi” de pe telecomandă o închid ----- */
 const closeDlg=silent=>{const d=dlg;if(!d)return;dlg=null;dlgSeq++;
  const v=d.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}
  try{d.close()}catch{}d.remove();if(!silent){try{lastFocus?.focus()}catch{}}};
 const dialog=(label,...kids)=>{if(dlg)closeDlg(true);else lastFocus=document.activeElement;
  const d=el('dialog',{className:'pdomain-dlg'},el('div',{className:'bar'},B('✕ Închide',()=>closeDlg())),...kids);d.setAttribute('aria-label',label);
  d.addEventListener('close',()=>{if(dlg===d)closeDlg()});
  document.body.append(d);dlg=d;dlgSeq++;try{d.showModal()}catch{d.setAttribute('open','')}return d};

 const meta=it=>el('div',{},keep(el('h3',{textContent:it.title,dir:'auto'})),
  it.by?keep(el('div',{textContent:'Autor: '+it.by,dir:'auto'})):'',it.date?el('div',{textContent:'Data: '+it.date}):'',
  el('div',{},'Licență: ',it.licURL?link(pdomain_LIC[it.lic],it.licURL):pdomain_LIC[it.lic]),
  el('div',{textContent:'Sursă: '+(it.via||pdomain_NAMES[it.source])}),
  it.note?el('small',{textContent:it.note}):'',it.desc?el('details',{},el('summary',{textContent:'Descriere (în engleză)'}),keep(P(it.desc))):'',
  el('div',{className:'bar'},it.page?link('↗ Pagina sursei',it.page):'',it.file?link('⬇ Fișierul original',it.file):''));

 /* imagini și video: aceeași fereastră, cu înainte / înapoi printre rezultate */
 const viewer=(list,i)=>{
  const body=el('div'),count=el('span');
  const d=dialog(list[i].title,el('div',{className:'bar'},B('◀ Anterior',()=>show(i-1)),count,B('Următor ▶',()=>show(i+1))),body);
  let shown=0;
  const show=k=>{i=(k+list.length)%list.length;const it=list[i],n=++shown,live=()=>!dead&&dlg===d&&n===shown;
   count.textContent=` ${i+1} din ${list.length} `;
   const old=body.querySelector('video');if(old){old.pause();old.removeAttribute('src');old.load()}
   if(it.kind==='image'){
    const img=el('img',{className:'pdomain-big',alt:it.title,referrerPolicy:'no-referrer',src:it.big||it.thumb});
    img.onerror=()=>{if(it.thumb&&img.src!==it.thumb)img.src=it.thumb;else img.replaceWith(P('Imaginea nu se poate afișa aici; deschide pagina sursei.'))};
    body.replaceChildren(img,meta(it));return}
   const st=el('p',{role:'status',textContent:'Încarc fișierele video…'}),box=el('div');
   body.replaceChildren(st,box,meta(it));
   it.load().then(tracks=>{if(!live())return;
    if(!tracks.length){st.textContent='Nu am găsit un fișier redabil aici; deschide pagina sursei.';return}
    const v=el('video',{controls:true,preload:'metadata'});v.setAttribute('playsinline','');if(it.thumb)v.poster=it.thumb;
    let src=[],s=0,t=0;
    const sel=el('select',{'aria-label':'Partea sau episodul'},...tracks.map((x,j)=>keep(el('option',{value:j,textContent:`${j+1}. ${x.title}`}))));
    const play=j=>{t=j;sel.value=String(j);src=pdomain_playable(v,tracks[j].sources);s=0;st.textContent='';v.src=src[0].src;v.play()?.catch(()=>{})};
    v.onerror=()=>{if(!v.getAttribute('src'))return;if(src[++s]){v.src=src[s].src;v.play()?.catch(()=>{})}else st.textContent='Browserul nu poate reda acest fișier; deschide pagina sursei.'};
    v.onplay=quiet;v.onended=()=>{if(t<tracks.length-1)play(t+1)};sel.onchange=()=>play(+sel.value);
    box.replaceChildren(v,el('div',{className:'bar'},toggle(v),...(tracks.length>1?[sel]:[])));play(0)
   },e=>{if(live())st.textContent=e.message==='lic'?'Fișa nu mai are marcaj de domeniu public; nu redau.':'Nu am putut încărca fișierele: '+pdomain_why(e)+'.'})};
  let x0=null;
  body.addEventListener('touchstart',e=>{x0=e.touches.length===1&&list[i].kind==='image'?e.touches[0].clientX:null},{passive:true});
  body.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>60)show(i+(dx<0?1:-1))},{passive:true});
  show(i)};

 /* ----- sunet: player în panou, continuă cât răsfoiești ----- */
 const pAu=el('audio',{controls:true,preload:'metadata'});pAu.style.width='100%';
 const aNow=el('p',{role:'status'}),aInfo=el('div'),aSel=el('select',{'aria-label':'Piesa'});
 let aTracks=[],aK=0,aSrc=[],aS=0,aSeq=0,aItem=null;
 const aPlay=k=>{if(!aTracks.length)return;aK=Math.max(0,Math.min(k,aTracks.length-1));aSel.value=String(aK);aSrc=pdomain_playable(pAu,aTracks[aK].sources);aS=0;
  aNow.textContent=`${aItem.title} · ${aK+1}/${aTracks.length} · ${aTracks[aK].title}`;pAu.src=aSrc[0].src;pAu.play()?.catch(()=>{})};
 pAu.onerror=()=>{if(dead||!pAu.getAttribute('src'))return;if(aSrc[++aS]){pAu.src=aSrc[aS].src;pAu.play()?.catch(()=>{})}else aNow.textContent='Browserul nu poate reda acest fișier; deschide pagina sursei.'};
 pAu.onended=()=>{if(aK<aTracks.length-1)aPlay(aK+1)};pAu.onplay=quiet;aSel.onchange=()=>aPlay(+aSel.value);
 const player=el('div',{},aNow,pAu,el('div',{className:'bar'},named('⏮','Piesa anterioară',()=>aPlay(aK-1)),toggle(pAu),named('⏭','Piesa următoare',()=>aPlay(aK+1)),aSel),aInfo);player.hidden=true;
 const listen=it=>{const n=++aSeq;aItem=it;aTracks=[];pAu.pause();pAu.removeAttribute('src');pAu.load();aSel.replaceChildren();player.hidden=false;
  aNow.textContent='Încarc înregistrarea…';aInfo.replaceChildren(meta(it));player.scrollIntoView({block:'nearest'});
  it.load().then(t=>{if(dead||n!==aSeq)return;if(!t.length){aNow.textContent='Nu am găsit un fișier redabil; deschide pagina sursei.';return}
   aTracks=t;aSel.replaceChildren(...t.map((x,j)=>keep(el('option',{value:j,textContent:`${j+1}. ${x.title}`}))));aPlay(0)},
   e=>{if(!dead&&n===aSeq)aNow.textContent=e.message==='lic'?'Fișa nu mai are marcaj de domeniu public; nu redau.':'Nu am putut încărca înregistrarea: '+pdomain_why(e)+'.'})};
 /* dacă pornește alt sunet în pagină, acesta se oprește */
 const other=e=>{if(e.target!==pAu)pAu.pause()};document.addEventListener('play',other,true);
 xW.push({destroy(){dead=true;aSeq++;document.removeEventListener('play',other,true);pAu.pause();pAu.removeAttribute('src');pAu.load();closeDlg(true)}});

 /* ----- cărți ----- */
 const readBook=(doc,back)=>{if(typeof reader_open!=='function')return false;closeDlg(true);pAu.pause();reader_open(doc,back);return true};
 const openBook=async(lang,title,from)=>{
  const st=el('p',{role:'status',textContent:'Încarc pagina din Wikisource…'}),box=el('div');
  const d=dialog(title,keep(el('h3',{textContent:title,dir:'auto'})),st,box);if(from)lastFocus=from;
  const mine=dlgSeq,live=()=>!dead&&dlg===d&&mine===dlgSeq;
  try{const pg=await pdomain_wsPage(lang,title);let ev=pdomain_wsEval(pg.names,pg.doc);
   const root=pg.title.split('/')[0];
   if(!ev.pd&&!ev.no&&root!==pg.title){const r=await pdomain_wsPage(lang,root),er=pdomain_wsEval(r.names,r.doc);if(er.pd||er.no)ev=er}
   if(!live())return;
   if(!ev.pd){st.textContent=ev.no?'Pagina are o licență care nu este domeniu public (de exemplu CC BY-SA), așa că nu intră aici.':'Nu am găsit pe pagină un marcaj de domeniu public, așa că textul nu se afișează aici.';
    box.replaceChildren(link('↗ Deschide pe Wikisource',pg.url));return}
   const by=(pg.links.map(l=>/^(Autor|Author|Auteur|Autore|Szerző|Автор|Συγγραφέας):(.+)$/.exec(String(l.title||''))).find(Boolean)||[])[2]||'';
   const license=`domeniu public (marcaj pe Wikisource: ${ev.why})`,source=`Wikisource (${pdomain_wsHost(lang)})`;
   const open=(t,url,blocks)=>{if(!blocks.length){st.textContent='Pagina nu are text de citit; deschide-o pe Wikisource.';return}
    if(!readBook({title:t,by,date:'',source,url,license,lang,blocks},()=>{if(!dead)openBook(lang,pg.title,from)}))st.textContent='Cititorul nu e disponibil.'};
   const chapter=async t=>{st.textContent='Încarc capitolul…';
    try{const c=await pdomain_wsPage(lang,t);if(!live())return;if(pdomain_wsEval(c.names,c.doc).no){st.textContent='Acest capitol are altă licență; nu intră aici.';return}
     st.textContent='';open(t.replace('/',' · '),c.url,pdomain_wsBlocks(c))}catch(e){if(live())st.textContent='Capitolul nu s-a încărcat: '+pdomain_why(e)+'.'}};
   const subs=pdomain_wsSubs(pg);
   const whole=B(`📚 Citește tot (${subs.length} capitole)`,async()=>{whole.disabled=true;const blocks=[];let chars=0,done=0,skipped=0;
    for(const t of subs){if(!live())return;st.textContent=`Încarc capitolul ${done+skipped+1} din ${subs.length}…`;
     try{const c=await pdomain_wsPage(lang,t);if(pdomain_wsEval(c.names,c.doc).no){skipped++;continue}
      const part=pdomain_wsBlocks(c),len=part.reduce((a,b)=>a+(b.x||'').length,0);
      if(chars+len>550000||blocks.length+part.length>3900)break;chars+=len;done++;blocks.push({t:'h',x:t.slice(pg.title.length+1)},...part)}catch{skipped++}
     await new Promise(ok=>setTimeout(ok,200))}
    if(!live())return;whole.disabled=false;
    st.textContent=done+skipped<subs.length?`Cartea e lungă: am pus primele ${done} capitole; restul le deschizi din listă.`:skipped?`${skipped} capitole nu au putut fi aduse.`:'';
    open(pg.title,pg.url,blocks)});
   st.textContent='✓ Domeniu public · marcaj: '+ev.why;
   const bar=el('div',{className:'bar'},B('📖 Citește pagina',()=>open(pg.title,pg.url,pdomain_wsBlocks(pg))),...(subs.length?[whole]:[]),link('↗ Wikisource',pg.url));
   box.replaceChildren(by?keep(el('p',{textContent:'Autor: '+by,dir:'auto'})):'',bar,
    subs.length?el('h4',{textContent:'Capitole'}):'',subs.length?el('div',{className:'bar'},...subs.map(t=>keep(B(t.slice(pg.title.length+1),()=>chapter(t))))):'');
   bar.querySelector('button')?.focus()
  }catch(e){if(live())st.textContent='Nu am putut deschide pagina: '+pdomain_why(e)+'.'}};

 /* cărțile Gutenberg: aceeași citire pentru oglindă și pentru fișierul local */
 const readPart=(b,i,info,back)=>{const blocks=b.html?reader_blocks(b.parts[i]):pdomain_textBlocks(b.parts[i]);
  return readBook({title:info.title+(b.parts.length>1?` · partea ${i+1}`:''),by:info.by,date:info.date||'',source:info.source,url:info.url,license:info.license||'domeniu public în SUA (Project Gutenberg); în altă țară verifică drepturile',lang:b.lang,blocks},back)};
 const partButtons=(b,info,back)=>el('div',{className:'bar'},...b.parts.map((x,i)=>B(b.parts.length>1?`📖 Partea ${i+1} din ${b.parts.length}`:'📖 Citește',()=>readPart(b,i,info,back))));
 let lastBook=null;
 /* cărțile din Internet Archive: oglinda Gutenberg (text curat) sau scanări de bibliotecă (text OCR) */
 const openIaBook=async(r,from)=>{
  const gut=r.src==='gut',st=el('p',{role:'status',textContent:'Încarc cartea din Internet Archive…'}),box=el('div');
  const d=dialog(r.title,keep(el('h3',{textContent:r.title,dir:'auto'})),r.by?keep(el('p',{textContent:'Autor: '+r.by,dir:'auto'})):'',st,box);if(from)lastFocus=from;
  const mine=dlgSeq,live=()=>!dead&&dlg===d&&mine===dlgSeq;
  const page='https://archive.org/details/'+r.id,num=gut?(/(\d{5,6})gut$/.exec(r.id)||[])[1]:'';
  const links=el('div',{className:'bar'},link(gut?'↗ Pagina din Internet Archive':'↗ Răsfoiește paginile scanate',page),...(num?[link('↗ gutenberg.org',`https://www.gutenberg.org/ebooks/${+num}`)]:[]));
  box.replaceChildren(links);
  try{
   if(lastBook?.id!==r.id){
    const j=await pdomain_get('https://archive.org/metadata/'+r.id),md=j.metadata||{};
    if(j.is_dark||String(md['access-restricted-item'])==='true'||pdomain_str(md['possible-copyright-status'])!=='NOT_IN_COPYRIGHT')throw Error('lic');
    const name=gut?pdomain_gutFile(j.files):[].concat(j.files||[]).find(f=>/_djvu\.txt$/i.test(f?.name)&&f.private!=='true')?.name;if(!name)throw Error('nofile');
    if(!live())return;
    const res=await fetch(`https://archive.org/download/${r.id}/${encodeURIComponent(name)}`,{signal:AbortSignal.timeout(60000)});
    if(!res.ok)throw Error(String(res.status));
    if(+res.headers.get('content-length')>8e6)throw Error('big');
    const text=pdomain_decode(await res.arrayBuffer()),b=gut?pdomain_gutenberg(name,text):pdomain_ocr(text,r.lang);
    if(!live())return;if(b.err){st.textContent=b.err;return}
    if(!b.parts.length)throw Error('nofile');
    lastBook={id:r.id,b}}
   st.textContent=gut?'✓ Domeniu public în SUA (Project Gutenberg)':'✓ Statut „NOT_IN_COPYRIGHT”. Textul este recunoscut automat din scanare și poate avea greșeli.';
   const info=gut?{title:r.title,by:r.by,source:'Project Gutenberg (oglinda Internet Archive)',url:page}
    :{title:r.title,by:r.by,date:r.year,source:'Internet Archive (scanare de bibliotecă, text OCR)',url:page,license:'domeniu public (statut NOT_IN_COPYRIGHT în fișa Internet Archive); în altă țară verifică drepturile'};
   const bar=partButtons(lastBook.b,info,()=>{if(!dead)openIaBook(r,from)});
   box.replaceChildren(bar,links);bar.querySelector('button')?.focus()
  }catch(e){if(live())st.textContent=e.message==='lic'?'Fișa nu are statut de domeniu public; nu o afișez.':e.message==='nofile'?'Cartea nu are aici un fișier text; deschide pagina de mai jos.':e.message==='big'?'Textul este prea mare pentru cititor; răsfoiește paginile.':'Nu am putut aduce cartea: '+pdomain_why(e)+'.'}};

 /* fișier Gutenberg: descărcat de utilizator din browser, citit local, nimic nu se trimite */
 const file=el('input',{type:'file',accept:'.txt,.htm,.html,text/plain,text/html',hidden:true,'aria-label':'Fișier Project Gutenberg'});
 const fileBox=el('div',{role:'status'});
 file.onchange=async()=>{const f=file.files&&file.files[0];file.value='';if(!f)return;
  if(f.size>8e6){fileBox.textContent='Fișierul este prea mare (limita este de 8 MB).';return}
  let b;try{b=pdomain_gutenberg(f.name,pdomain_decode(await new Response(f).arrayBuffer()))}catch{b={err:'Nu am putut citi fișierul.'}}
  if(dead)return;if(b.err){fileBox.textContent=b.err;return}
  if(typeof reader_open!=='function'){fileBox.textContent='Cititorul nu e disponibil.';return}
  const info={title:b.title,by:b.by,source:'Project Gutenberg (fișier descărcat de tine)',url:''};
  fileBox.replaceChildren(keep(el('b',{textContent:b.title,dir:'auto'})),partButtons(b,info));
  readPart(b,0,info)};

 /* ----- căutare și rezultate ----- */
 const states={};for(const[k]of pdomain_TABS)states[k]={items:[],src:{},seen:new Set(),seq:0,sig:'',chip:0,note:'',more:false,busy:false};
 const q=el('input',{type:'search',placeholder:'Caută…'});
 const st=el('p',{role:'status'}),grid=el('div',{className:'pdomain-grid'}),chips=el('div',{className:'bar'}),srcBox=el('div',{className:'bar'});
 /* butonul nu se dezactivează în timpul căutării: telecomanda TV ar pierde focalizarea */
 const more=B('⬇ Mai multe',()=>{if(!states[pr.tab].busy)run(true)});more.hidden=true;
 const sel=(label,list,value,fn)=>{const s=el('select',{'aria-label':label},...list.map(([v,t])=>el('option',{value:v,textContent:t})));s.value=value;s.onchange=()=>{fn(s.value);save();run()};return s};
 const box=(text,checked,fn)=>{const c=el('input',{type:'checkbox',checked,'aria-label':text});c.style.width='auto';c.onchange=()=>{fn(c.checked);save();run()};return el('label',{},c,' '+text+' ')};
 /* la filme caseta e bifată implicit: marcajul „domeniu public” pus de cine încarcă se referă de obicei doar la SUA */
 const oldBox=box(`Internet Archive: numai până în ${pdomain_oldYear()} (sigur libere în SUA)`,pr.old,v=>{pr[pr.tab==='video'?'oldv':'old']=v});
 const mediaOpts=el('div',{className:'bar'},sel('Ordine la Internet Archive',[['pop','Cele mai cerute'],['old','Cele mai vechi'],['new','Adăugate recent']],pr.sort,v=>{pr.sort=v}),oldBox);
 const bookOpts=el('div',{},el('div',{className:'bar'},el('label',{},'Wikisource în ',sel('Limba Wikisource',pdomain_WS,pr.ws,v=>{pr.ws=v;states.book.chip=0;q.value=''})),
   B('🎲 La întâmplare',()=>{q.value='';states.book.chip=-1;run()})),
  el('div',{className:'bar'},B('📂 Deschide o carte Gutenberg descărcată (.txt, .html)',()=>file.click()),link('↗ Caută pe gutenberg.org','https://www.gutenberg.org/ebooks/'),
   B('📚 Cărți audio și catalog Gutenberg',goSec('books',typeof mod_books==='function'?mod_books:null))),
  file,fileBox,el('small',{textContent:'Cărțile Gutenberg din listă vin din oglinda de pe Internet Archive. gutenberg.org nu permite cererea textului din altă aplicație web: o carte mai nouă o descarci de acolo și o deschizi aici din fișier.'}));
 const imgOpts=el('div',{className:'bar'},B('🖼 Muzee și artă (tablouri CC0)',goSec('art',typeof mod_art==='function'?mod_art:null)));

 const card=it=>{const ico={video:'🎞',audio:'🎵',image:'🖼'}[it.kind],blank=()=>el('span',{className:'pdomain-ico',textContent:ico});
  const pic=it.thumb?el('img',{loading:'lazy',alt:'',referrerPolicy:'no-referrer',src:it.thumb}):blank();
  if(it.thumb)pic.onerror=()=>pic.replaceWith(blank());
  const b=el('button',{type:'button',className:'pdomain-card'},pic,keep(el('b',{textContent:it.title,dir:'auto'})),keep(el('small',{textContent:[it.by,it.date].filter(Boolean).join(' · ')||' ',dir:'auto'})),
   el('small',{textContent:`⚖ ${pdomain_SHORT[it.lic]} · ${pdomain_NAMES[it.source]}`}));
  b.onclick=()=>{if(it.kind==='audio')return listen(it);const list=states[it.kind].items,i=list.indexOf(it);viewer(i<0?[it]:list,Math.max(0,i))};
  return b};
 const bookRow=r=>{const b=el('button',{type:'button',className:'pdomain-book'},keep(el('b',{textContent:r.title,dir:'auto'})),
   ...(r.by?[keep(el('small',{textContent:r.by,dir:'auto'}))]:[]),...(r.snippet?[keep(el('small',{textContent:r.snippet+'…',dir:'auto'}))]:[]),
   el('small',{textContent:r.src==='gut'?'✓ domeniu public în SUA · Project Gutenberg (Internet Archive)':r.src==='scan'?'✓ domeniu public · carte scanată'+(r.year?` (${r.year})`:'')+' · Internet Archive':(r.pd?`✓ domeniu public (${r.why})`:'licența se verifică la deschidere')+` · ${pdomain_wsHost(r.lang)}`+(r.words?` · ${r.words} cuvinte`:'')}));
  b.onclick=()=>r.src?openIaBook(r,b):openBook(r.lang,r.title,b);return b};

 const bookQuery=()=>q.value.trim()||(states.book.chip<0?'':pdomain_BOOKQ[pr.ws]?.[states.book.chip]||'');
 const signature=k=>JSON.stringify(k==='book'?[pr.ws,bookQuery(),enabled(k)]:[q.value.trim(),states[k].chip,enabled(k),k!=='image'&&[pr.sort,pr.old]]);
 const paint=()=>{const T=states[pr.tab];grid.replaceChildren(...T.items.map(pr.tab==='book'?bookRow:card));st.textContent=T.note;more.hidden=!T.more};
 const run=async next=>{
  const kind=pr.tab,T=states[kind],n=++T.seq,current=()=>!dead&&n===T.seq;
  if(!next){Object.assign(T,{items:[],src:{},seen:new Set(),sig:signature(kind),more:false});drawChips()}
  T.busy=true;T.note='Caut…';paint();
  if(kind==='book'){const query=bookQuery(),random=!query&&T.chip<0;
   /* „La întâmplare”: numai Wikisource are alegere aleatorie */
   const usable=()=>enabled(kind).filter(s=>!(random&&s!=='ws')&&!T.src[s]?.done),active=usable();
   if(!active.length){T.busy=false;T.note=enabled(kind).length?'Nu mai sunt rezultate (pentru „La întâmplare” bifează Wikisource).':'Alege cel puțin o sursă.';T.more=false;paint();return}
   const res=await Promise.all(active.map(s=>{const sst=T.src[s]||(T.src[s]={});return(s==='ws'?pdomain_wsSearch(pr.ws,query,sst):pdomain_iaBooks(s,pr.ws,query,sst)).then(r=>({s,r}),e=>({s,e}))}));
   if(!current())return;
   const notes=[],lists=[];
   for(const{s,r,e}of res){
    if(e){notes.push(`${pdomain_NAMES[s]}: ${pdomain_why(e)}`);continue}
    const fresh=r.filter(x=>{const k=x.src?x.id:'w:'+x.title;return!T.seen.has(k)&&T.seen.add(k)});lists.push(fresh);notes.push(`${pdomain_NAMES[s]}: ${fresh.length}`)}
   pdomain_mix(T.items,lists);T.more=usable().length>0;
   T.note=(query?`„${query}”: `:'La întâmplare sau cele mai cerute: ')+(T.items.length?`${T.items.length} rezultate.`:res.every(x=>x.e)?'nicio sursă nu a răspuns.':'nimic cu marcaj de domeniu public. Încearcă alte cuvinte sau altă limbă.')+' '+notes.join(' · ')}
  else{
   const chip=pdomain_CHIPS[kind][T.chip]||pdomain_CHIPS[kind][0],typed=q.value.trim(),words=typed||chip[1];
   const en=UL==='ro'&&typed?pdomain_en(typed):words;
   const c={typed,q:words,en,chip,sort:pr.sort,old:kind==='video'?pr.oldv:pr.old};
   const active=enabled(kind).filter(s=>!T.src[s]?.done);
   if(!active.length){T.busy=false;T.note=enabled(kind).length?'Nu mai sunt rezultate.':'Alege cel puțin o sursă.';T.more=false;paint();return}
   const res=await Promise.all(active.map(s=>pdomain_PROVIDERS[s](kind,c,T.src[s]||(T.src[s]={})).then(r=>({s,r}),e=>({s,e}))));
   if(!current())return;
   const notes=[],lists=[];
   for(const{s,r,e}of res){
    if(e){notes.push(`${pdomain_NAMES[s]}: ${pdomain_why(e)}`);continue}
    const fresh=r.items.filter(x=>!T.seen.has(x.key)&&T.seen.add(x.key));lists.push(fresh);
    notes.push(`${pdomain_NAMES[s]}: ${fresh.length}`+(r.total?` din ${r.total.toLocaleString('ro-RO')}`:'')+(r.info?` (${r.info})`:''))}
   pdomain_mix(T.items,lists);
   T.more=enabled(kind).some(s=>!T.src[s]?.done);
   T.note=[typed&&en!==typed?`Caut „${en}”.`:'',T.items.length?`${T.items.length} rezultate.`:res.every(x=>x.e)?'Nicio sursă nu a răspuns; verifică internetul.':T.more?'Încă nimic; apasă „Mai multe”.':'Nimic găsit. Încearcă alte cuvinte (în engleză dau mai multe).',kind==='video'&&c.old&&active.includes('ia')&&!/prelinger|universal_newsreels|:nasa/.test(chip[2]||'')?'Internet Archive: lucrările de după '+pdomain_oldYear()+' sunt ascunse (vezi caseta de mai sus).':'',notes.join(' · ')].filter(Boolean).join(' ')}
  T.busy=false;if(pr.tab===kind)paint()};

 const drawChips=()=>{const kind=pr.tab,T=states[kind];
  const labels=kind==='book'?pdomain_BOOKQ[pr.ws]||[]:pdomain_CHIPS[kind].map(c=>c[0]);
  const active=document.activeElement,focused=active&&chips.contains(active)?active.textContent:null;
  chips.replaceChildren(...labels.map((t,i)=>{const b=B(t,()=>{T.chip=i;q.value='';run()});const on=T.chip===i&&(kind!=='book'||!q.value.trim());b.className=on?'on':'';b.setAttribute('aria-pressed',String(on));return b}));
  if(focused)[...chips.querySelectorAll('button')].find(b=>b.textContent===focused)?.focus()};
 const drawSources=()=>{const kind=pr.tab;
  srcBox.replaceChildren(el('span',{textContent:'Surse: '}),...pdomain_KINDS[kind].map(s=>box(pdomain_NAMES[s]+(s==='openverse'?' (foarte puține căutări pe zi fără cont)':''),!pr.off.includes(kind+':'+s),v=>{
   pr.off=pr.off.filter(x=>x!==kind+':'+s);if(!v)pr.off.push(kind+':'+s)})))};
 const tabs=pdomain_TABS.map(([k,t])=>B(t,()=>show(k)));
 const show=k=>{pr.tab=k;save();tabs.forEach((b,i)=>{const on=pdomain_TABS[i][0]===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
  bookOpts.hidden=k!=='book';mediaOpts.hidden=k!=='video'&&k!=='audio';oldBox.querySelector('input').checked=k==='video'?pr.oldv:pr.old;imgOpts.hidden=k!=='image';
  q.placeholder=k==='book'?'Titlu, autor sau cuvinte din text…':k==='video'?'Film, actor, subiect…':k==='audio'?'Compozitor, titlu, subiect…':'Subiect, loc, persoană…';q.setAttribute('aria-label',q.placeholder);
  drawSources();drawChips();
  if(states[k].sig!==signature(k))run();else paint()};
 q.onkeydown=e=>{if(e.key==='Enter'||e.keyCode===13){e.preventDefault();run()}};

 panel('⚖ Domeniu public',
  P('Cărți, filme, muzică și imagini libere: aici intră numai ce este marcat „domeniu public” sau CC0 (la NASA și Library of Congress, cu regulile lor, scrise la fiecare element). Cuvintele căutate se trimit surselor alese.'),
  P('Marcajul „domeniu public” vine de la surse și se referă de obicei la SUA; în UE o operă e protejată încă 70 de ani după moartea autorului. Verifică înainte de a o republica.'),
  el('p',{className:'pdomain-warn',textContent:'⚠ Domeniul public diferă de la o țară la alta. În România și în UE o operă intră de regulă în domeniul public la 70 de ani după moartea autorului; în SUA contează mai ales anul publicării. Marcajul vine de la sursă: înainte de a refolosi o lucrare, verifică pagina ei.'}),
  el('div',{className:'bar'},...tabs),player,
  el('div',{className:'bar'},q,B('🔎 Caută',()=>run())),chips,bookOpts,mediaOpts,imgOpts,srcBox,st,grid,el('div',{className:'bar'},more),
  el('p',{},el('small',{textContent:'Surse: '}),link('Wikisource','https://wikisource.org/'),link('Internet Archive','https://archive.org/'),link('Wikimedia Commons','https://commons.wikimedia.org/'),link('NASA Images','https://images.nasa.gov/'),link('Wellcome Collection','https://wellcomecollection.org/'),link('Library of Congress','https://www.loc.gov/'),link('Openverse','https://openverse.org/')),
  el('p',{},el('small',{textContent:'Rezultatele Openverse vin prin API-ul Openverse. Openverse, NASA, Library of Congress, Wellcome Collection și celelalte surse nu susțin și nu aprobă această aplicație.'})));
 show(pr.tab)}
