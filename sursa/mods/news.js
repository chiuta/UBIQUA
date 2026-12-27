/* Ziare din lume: titluri (GDELT), articole libere (Pressenza, netzpolitik.org, Agência Pública, Global Voices), director de ziare pe țări (Wikidata) și fluxurile din lista Pétrolette */
const news_KEY='ubq_news';
/* titlurile din fluxurile Pétrolette, adunate de robot la câteva ore pe ramura „fluxuri” */
const news_FLUX='https://raw.githubusercontent.com/chiuta/UBIQUA/fluxuri/fluxuri.json';
const news_CATS=['Știri','Tehnologie','Știință','Hardware','Securitate','Cod','Muzică','Foto','Podcasturi','Diverse'];
let news_flux=null;
const news_ISO='AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW'.split(' ');
/* GDELT folosește coduri de țară FIPS; aici sunt numai cele diferite de ISO */
const news_FIPS=Object.fromEntries('AD:AN AG:AC AT:AU AU:AS AZ:AJ BA:BK BD:BG BF:UV BG:BU BH:BA BI:BY BJ:BN BN:BX BO:BL BS:BF BW:BC BY:BO BZ:BH CD:CG CF:CT CG:CF CH:SZ CI:IV CL:CI CN:CH CR:CS CZ:EZ DE:GM DK:DA DM:DO DO:DR DZ:AG EE:EN ES:SP GA:GB GB:UK GD:GJ GE:GG GM:GA GN:GV GQ:EK GW:PU HN:HO HT:HA IE:EI IL:IS IQ:IZ IS:IC JP:JA KH:CB KI:KR KM:CN KN:SC KP:KN KR:KS KW:KU LB:LE LC:ST LI:LS LK:CE LR:LI LS:LT LT:LH LV:LG MA:MO MC:MN ME:MJ MG:MA MH:RM MM:BM MN:MG MU:MP MW:MI NA:WA NE:NG NG:NI NI:NU OM:MU PA:PM PG:PP PH:RP PR:RQ PT:PO PW:PS PY:PA RS:RI RU:RS SB:BP SC:SE SD:SU SE:SW SG:SN SK:LO SN:SG SR:NS SS:OD ST:TP SV:ES SZ:WZ TD:CD TG:TO TJ:TI TL:TT TM:TX TN:TS TO:TN TR:TU TT:TD UA:UP VA:VT VN:VM VU:NH XK:KV YE:YM ZA:SF ZM:ZA ZW:ZI'.split(' ').map(x=>x.split(':')));
/* clasele Wikidata de ziare (zilnic, online, săptămânal, local, sportiv etc.) */
const news_PAPERS='Q11032 Q1153191 Q1110794 Q2305295 Q1868552 Q738377 Q142043 Q442927 Q11313190 Q2138556 Q106651372 Q5276122 Q106651430 Q10593346 Q1416653 Q2006125 Q106651444 Q3129162 Q4689686 Q4736543 Q106650967 Q106678098 Q106634743 Q19046104';
/* limbă -> [cale, categoria „conținut original” Pressenza] */
const news_PZ={en:['',11385],es:['es/',11389],fr:['fr/',11386],de:['de/',11387],it:['it/',11388],pt:['pt-pt/',11390],el:['el/',19112],ca:['ca/',35531],ar:['ar/',123132]};
const news_AP={pt:1,en:2765,es:2766};
const news_GV={ro:'ro.',en:'',es:'es.',fr:'fr.',pt:'pt.',it:'it.',ru:'ru.',uk:'uk.',el:'el.',sr:'sr.',hr:'hr.',mk:'mk.',sq:'sq.',eo:'eo.',zh:'zht.'};
const news_LANGS='af sq am ar hy az eu be bn bs bg my ca zh hr cs da nl en et fi fr gl ka de el gu ht he hi hu is id it ja kn kk km ko ky lo lv lt mk ms ml mt mr mn ne no nb ps fa pl pt pa ro ru sr si sk sl so es sw sv tl tg ta te th tr tk uk ur uz vi cy'.split(' ');
/* semne că articolul vine din altă publicație, cu alte condiții */
const news_REUSED=/originally (published|appeared|posted)|first (published|appeared) (in|on|by|at)|republished|reprinted|reposted|cross-?posted|all rights reserved|©|publicad[oa] originalmente|originalmente publicad[oa]|republicad[oa]|todos (los derechos|os direitos) reservados|initialement (publié|paru)|(publié|paru) (initialement|à l.origine|d.abord|pour la première fois)|republié|tous droits réservés|(zuerst|erstmals|ursprünglich) (erschienen|veröffentlicht)|erschien(en)? (zuerst|erstmals|ursprünglich)|gastbeitrag|crosspost|zweitveröffentlichung|alle rechte vorbehalten|(originariamente|inizialmente) (pubblicat|appars)|pubblicato (originariamente|in origine|per la prima volta)|ripubblicat|tutti i diritti riservati|αναδημοσίευση|πρωτοδημοσιεύ|publicat originalment|originalment publicat|أعيد نشر/i;
/* casete de distribuire, abonare, „citește și” (aceeași regulă ca în cititor, care altfel le-ar scoate) */
const news_JUNK=/(^|[\s_-])(ad|ads|advert|advertisement|advertising|adsense|adslot|adsbygoogle|promo|sponsored|newsletter|subscribe|share|sharing|social|related|recommended|comments?|cookie|consent|popup|outbrain|taboola|banner|breadcrumbs?|editsection|noprint)($|[\s_-])/i;
const news_CACHE=new Map(),news_DIR=new Map();
let news_gdAt=0;

/* Legea 69/2022: din presă se redau doar titlul scurtat la cel mult 120 de caractere și linkul */
const news_short=s=>{s=String(s??'');if(s.length<=120)return s;const t=s.slice(0,119).replace(/[\uD800-\uDBFF]$/,''),k=t.lastIndexOf(' ');return(k>60?t.slice(0,k):t).replace(/[\s,;:–—-]+$/,'')+'…'};
const news_http=u=>{try{const x=new URL(u);return x.protocol==='https:'||x.protocol==='http:'?x.href:''}catch{return''}};
const news_plain=s=>{s=String(s??'');if(/[<&]/.test(s))s=new DOMParser().parseFromString(s,'text/html').body.textContent;return s.replace(/\s+/g,' ').trim()};
const news_get=async(u,ms=20000)=>{const r=await fetch(u,{signal:AbortSignal.timeout(ms),referrerPolicy:'no-referrer'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};

/* ---------- loc ---------- */
function news_city(i,cc){
 if(typeof CITIES==='undefined'||!i||!Number.isFinite(+i.la)||!Number.isFinite(+i.lo))return null;
 let best=null,bd=40;for(const c of CITIES){if(cc&&c[0]!==cc)continue;const d=km([+i.la,+i.lo],[c[2],c[3]]);if(d<bd){bd=d;best=c}}return best}
function news_cityQ(c){const seen=new Set(),out=[];
 for(const n of[c[1],...String(c[4]||'').split('/')]){const t=n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim(),k=t.toLowerCase();
  if(t.length<3||/^[A-Z0-9]+$/.test(t)||seen.has(k))continue;seen.add(k);out.push(/^[a-z]+$/i.test(t)?t:`"${t}"`)}
 return out.length>1?`(${out.slice(0,3).join(' OR ')})`:out[0]||''}
const news_fips=c=>c==='PS'?'(sourcecountry:WE OR sourcecountry:GZ)':'sourcecountry:'+(news_FIPS[c]||c);

/* ---------- titluri: GDELT DOC API (cel mult o cerere la 5 secunde) ---------- */
async function news_gdelt(query,span){
 const u='https://api.gdeltproject.org/api/v2/doc/doc?'+new URLSearchParams({query,mode:'artlist',format:'json',maxrecords:'100',sort:'datedesc',timespan:span});
 const hit=news_CACHE.get(u);if(hit&&Date.now()-hit.at<6e5)return hit.v;
 const wait=Math.max(0,news_gdAt+5500-Date.now());news_gdAt=Date.now()+wait;if(wait)await new Promise(r=>setTimeout(r,wait));
 const r=await fetch(u,{signal:AbortSignal.timeout(40000),referrerPolicy:'no-referrer'}),t=(await r.text()).trim();
 if(r.status===429)throw Error('429');
 if(!t.startsWith('{'))throw Object.assign(Error('gdelt'),{say:t.slice(0,200)});
 let j;try{j=JSON.parse(t)}catch{j=JSON.parse(t.replace(/\\(["\\/bfnrt]|u[0-9a-fA-F]{4})?/g,(m,g)=>g?m:'\\\\').replace(/[\u0000-\u001f]/g,' '))}
 const seen=new Set(),v=(Array.isArray(j.articles)?j.articles:[]).flatMap(a=>{
  const url=news_http(a?.url),title=String(a?.title||'').replace(/\s+([,.;:!?%)\]])/g,'$1').trim(),k=title.toLowerCase();
  if(!url||!title||seen.has(k)||interzisHost(new URL(url).hostname))return[];seen.add(k);
  const d=/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)/.exec(a.seendate||'');
  return[{url,title,src:String(a.domain||new URL(url).hostname),lang:String(a.language||''),date:d?`${d[1]}-${d[2]}-${d[3]}T${d[4]}:${d[5]}:00Z`:''}]});
 news_CACHE.set(u,{at:Date.now(),v});return v}

/* ---------- director: Wikidata (CC0) ---------- */
async function news_papers(cc){
 if(!/^[A-Z]{2}$/.test(cc))throw Error('cc');
 if(news_DIR.has(cc))return news_DIR.get(cc);
 const ul=/^[a-z]{2,3}$/.test(UL)?UL+',':'';
 /* ordinea „întâi tipul” și optimizatorul oprit: răspuns în 5–8 s în loc de peste 30 s */
 const q=`SELECT DISTINCT ?item ?itemLabel ?s ?l ?d WHERE { hint:Query hint:optimizer "None". ?c wdt:P297 "${cc}". VALUES ?t {${news_PAPERS.split(' ').map(x=>'wd:'+x).join(' ')}} ?item wdt:P31 ?t. ?item wdt:P17 ?c. ?item wdt:P856 ?s. FILTER NOT EXISTS {?item wdt:P576 []} FILTER NOT EXISTS {?item wdt:P2669 []} OPTIONAL {?item wdt:P407 ?g. ?g wdt:P218 ?l} OPTIONAL {?item wdt:P571 ?d} SERVICE wikibase:label { bd:serviceParam wikibase:language "${ul}en,mul,fr,de,es,it,pt,ru,uk,pl,hu,bg,el,tr,zh,ja,ar". } } LIMIT 10000`;
 const j=await news_get('https://query.wikidata.org/sparql?format=json&query='+encodeURIComponent(q),65000),m=new Map();
 for(const b of j.results.bindings){const id=b.item?.value,url=news_http(b.s?.value);if(!id||!url||interzisHost(new URL(url).hostname))continue;
  let x=m.get(id);if(!x)m.set(id,x={name:b.itemLabel?.value||'',url,langs:[],year:''});
  if(url.startsWith('https:')&&!x.url.startsWith('https:'))x.url=url;
  if(b.l&&!x.langs.includes(b.l.value))x.langs.push(b.l.value);
  const y=/^(\d{4})-/.exec(b.d?.value||'');if(y&&(!x.year||y[1]<x.year))x.year=y[1]}
 const list=[...m.values()].map(x=>{const host=new URL(x.url).hostname.replace(/^www\./,'');return{...x,host,name:!x.name||/^Q\d+$/.test(x.name)?host:x.name}}).sort((a,b)=>a.name.localeCompare(b.name,'ro'));
 news_DIR.set(cc,list);return list}

/* ---------- articole cu licență liberă: API WordPress ---------- */
function news_sources(l){const a=[];
 if(news_PZ[l])a.push({n:'Pressenza',api:`https://www.pressenza.com/${news_PZ[l][0]}wp-json/`,q:`&categories=${news_PZ[l][1]}`,f:',original_article_url',lic:'Creative Commons 4.0, cu citarea sursei (varianta nu e precizată): https://www.pressenza.com/about-us/'});
 if(l==='de')a.push({n:'netzpolitik.org',api:'https://netzpolitik.org/wp-json/',q:'',f:',author,additional_authors',lic:'CC BY-NC-SA 4.0: https://creativecommons.org/licenses/by-nc-sa/4.0/'});
 if(news_AP[l])a.push({n:'Agência Pública',api:'https://apublica.org/wp-json/',q:`&categories=${news_AP[l]}`,f:'',lic:'CC BY-ND 4.0: https://creativecommons.org/licenses/by-nd/4.0/'});
 /* Global Voices: API-ul dă contul care a publicat (la traduceri: traducătorul), nu autorul cerut de licență -> numai titlu și link */
 if(news_GV[l]!=null)a.push({n:'Global Voices',api:`https://${news_GV[l]}globalvoices.org/wp-json/`,q:'',f:'',only:true});
 return a}
async function news_list(s){
 const j=await news_get(`${s.api}wp/v2/posts?per_page=12${s.q}&_fields=id,date_gmt,link,title${s.f}`);
 if(!Array.isArray(j))throw Error('format');
 return j.flatMap(p=>{const url=news_http(p?.link),title=news_plain(p?.title?.rendered);if(!url||!title||!Number.isInteger(p.id))return[];
  const coauthors=new Set([p.author,...[].concat(p.additional_authors||[])]).size>1;
  return[{s,id:p.id,url,title,date:p.date_gmt?p.date_gmt+'Z':'',full:!s.only&&!p.original_article_url&&!(s.n==='netzpolitik.org'&&coauthors)}]})}
/* scoate imaginile (pot avea alte licențe) și casetele care nu țin de articol; întoarce HTML, textul și linkurile */
function news_clean(raw,base){
 const b=new DOMParser().parseFromString(String(raw||''),'text/html').body,total=b.textContent.length||1;
 b.querySelectorAll('script,style,noscript,iframe,img,picture,video,audio,svg,canvas,object,embed,form,input,button,select,[hidden],[aria-hidden="true"],.wp-caption,.wp-block-image,.wp-block-gallery,.wp-block-embed,.twitter-tweet,.instagram-media,.tiktok-embed').forEach(e=>e.remove());
 b.querySelectorAll('figure').forEach(e=>{if(!e.querySelector('table,blockquote,pre,p,ul,ol'))e.remove()});
 b.querySelectorAll('[style]').forEach(e=>{if(/display\s*:\s*none|visibility\s*:\s*hidden/i.test(e.getAttribute('style')))e.remove()});
 b.querySelectorAll('[class],[id]').forEach(e=>{if(news_JUNK.test(`${e.getAttribute('class')||''} ${e.getAttribute('id')||''}`)&&e.textContent.length<total*.35)e.remove()});
 b.querySelectorAll('sup').forEach(e=>{if(/^\s*\[[^\]]{0,8}\]\s*$/.test(e.textContent))e.remove()});
 const links=new Map();
 b.querySelectorAll('a[href]').forEach(a=>{let h='';try{h=news_http(new URL(a.getAttribute('href'),base).href)}catch{}const t=a.textContent.replace(/\s+/g,' ').trim();if(h&&t&&h.split('#')[0]!==base&&!links.has(h))links.set(h,t)});
 b.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,br,td,th,tr,blockquote,pre,ul,ol,table,figure,figcaption,section,article').forEach(e=>{e.before(' ');e.after(' ')});
 return{html:b.innerHTML,text:b.textContent.replace(/\s+/g,' ').trim(),links:[...links].slice(0,60)}}
/* cât din text ajunge în cititor (licențele ND nu permit un articol ciuntit) */
function news_cover(text,blocks){
 const m=new Map();for(const b of blocks)for(const w of String(b.x||'').split(/\s+/))if(w)m.set(w,(m.get(w)||0)+1);
 let n=0,h=0;for(const w of text.split(/\s+/)){if(!w)continue;n++;const k=m.get(w);if(k){h++;m.set(w,k-1)}}
 return n?h/n:0}
async function news_article(r,lang){
 const s=r.s,j=await news_get(`${s.api}wp/v2/posts/${r.id}?_fields=link,title,date_gmt,content,original_article_url,yoast_head_json.author`);
 const url=news_http(j.link)||r.url,reused={why:'Textul pare preluat din altă publicație, care poate avea alte condiții.'};
 if(j.original_article_url)return reused;
 const c=news_clean(j.content?.rendered,url);
 if(news_REUSED.test(c.text.length>1600?c.text.slice(0,800)+' … '+c.text.slice(-800):c.text))return reused;
 const by=news_plain(s.n==='Agência Pública'?j.yoast_head_json?.author:(await news_get(`${s.api}oembed/1.0/embed?url=${encodeURIComponent(url)}`)).author_name);
 if(!by)return{why:'Autorul nu poate fi stabilit, deci atribuirea nu ar fi completă.'};
 const blocks=reader_blocks(c.html,url).filter(b=>b&&b.t!=='img');
 if(news_cover(c.text,blocks)<.97)return{why:'Cititorul nu poate reda textul integral.'};
 blocks.push({t:'h',x:'Despre această preluare'},{t:'p',x:`Autor: ${by}. Sursa: ${s.n}. Licență ${s.lic}`},{t:'p',x:`Original: ${url}`},
  {t:'p',x:'Textul este redat integral, fără modificări; imaginile și materialele încorporate nu sunt incluse. Preluarea nu înseamnă că autorul sau publicația susțin această aplicație.'});
 if(c.links.length)blocks.push({t:'h',x:'Linkuri din articol'},...c.links.map(([h,t])=>({t:'li',x:`${t}: ${h}`})));
 return{doc:{title:news_plain(j.title?.rendered)||r.title,by,date:j.date_gmt?j.date_gmt+'Z':'',source:s.n,url,license:s.lic,lang,blocks}}}

function mod_news(){start();
 const pref=store.get(news_KEY,{}),save=()=>store.set(news_KEY,pref);
 let here=null,hcc='';try{here=hereCam();hcc=String(here&&iso(here)||'').toUpperCase()}catch{}
 if(hcc==='UK')hcc='GB';
 const city=news_city(here,news_ISO.includes(hcc)?hcc:'');if(!news_ISO.includes(hcc)&&city)hcc=city[0];
 let cc=news_ISO.includes(hcc)?hcc:news_ISO.includes(pref.cc)?pref.cc:'RO';

 const names=(type,loc)=>{try{const d=new Intl.DisplayNames(loc,{type});return c=>{try{return d.of(c)||c}catch{return c}}}catch{return c=>c}};
 const lname=names('language',DL),ename=names('language',['en']),gdName=new Map(news_LANGS.map(c=>[ename(c),lname(c)]));
 const a=(t,u,cls='btnlink')=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:cls,dir:'auto'});
 const date=(s,time)=>{const d=new Date(s);return s&&!isNaN(d)?d.toLocaleString('ro',{day:'numeric',month:'short',...(time?{hour:'2-digit',minute:'2-digit'}:{year:'numeric'})}):''};
 const root=el('div'),body=el('div');

 const countries=news_ISO.map(c=>[c,land(c)||c]).sort((x,y)=>x[1].localeCompare(y[1],'ro'));
 const countrySelect=()=>{const s=el('select',{'aria-label':'Țara'},...countries.map(([v,t])=>el('option',{value:v,textContent:t})));s.value=cc;return s};
 const sT=countrySelect(),sD=countrySelect();
 const setCC=v=>{cc=v;sT.value=v;sD.value=v;pref.cc=v;save()};

 /* ---------- titluri ---------- */
 const tSt=el('p',{role:'status'}),tList=el('div'),tFilter=el('select',{'aria-label':'Limba titlurilor',hidden:true}),
  tWords=el('input',{type:'search',placeholder:'Cuvinte (de preferat în engleză)…'});
 let tRows=[],tSeq=0;
 const tDraw=()=>{const f=tFilter.value;tList.replaceChildren(...tRows.filter(r=>!f||r.lang===f).map(r=>el('article',{},a(news_short(r.title),r.url,''),
  el('small',{textContent:[r.src,date(r.date,true),gdName.get(r.lang)||r.lang].filter(Boolean).join(' · ')}))))};
 const tRun=async(query,span,label)=>{const n=++tSeq;tRows=[];tList.replaceChildren();tFilter.hidden=true;
  tSt.textContent=`Caut titluri: ${label}…`;
  try{const rows=await news_gdelt(query,span);if(n!==tSeq||!root.isConnected)return;
   tRows=rows;const count=new Map();for(const r of rows)count.set(r.lang,(count.get(r.lang)||0)+1);
   tFilter.replaceChildren(el('option',{value:'',textContent:`Toate limbile (${rows.length})`}),...[...count].sort((x,y)=>y[1]-x[1]).map(([l,k])=>el('option',{value:l,textContent:`${gdName.get(l)||l} (${k})`})));
   const mine=ename(UL);tFilter.value=(count.get(mine)||0)>=5?mine:(count.get('English')||0)>=5?'English':'';
   tFilter.hidden=!rows.length;tDraw();
   tSt.textContent=rows.length?`${label}: ${rows.length} titluri. Titlul deschide pagina editorului.`:`${label}: nu am găsit titluri. Încearcă țara întreagă sau alte cuvinte.`}
  catch(e){if(n!==tSeq||!root.isConnected)return;
   tSt.textContent=e.say?'GDELT: '+e.say:'GDELT nu răspunde sau limitează cererile (cel mult una la 5 secunde). Mai încearcă peste câteva secunde.';
   tList.replaceChildren(B('🔄 Reîncearcă',()=>tRun(query,span,label)))}};
 const words=()=>{const w=tWords.value.replace(/["():]/g,' ').replace(/\s+/g,' ').trim().slice(0,80);return w.includes(' ')?`"${w}"`:w};
 const tCountry=()=>tRun([words(),news_fips(cc)].filter(Boolean).join(' '),'3d',land(cc));
 const tPlace=()=>tRun([news_cityQ(city),words(),news_fips(city[0])].filter(Boolean).join(' '),'1w',`${city[1]}, ${land(city[0])}`);
 let tMode=city?tPlace:tCountry;
 tFilter.onchange=tDraw;
 sT.onchange=()=>{setCC(sT.value);tMode=tCountry;tCountry()};
 tWords.onkeydown=e=>{if(e.key==='Enter')tMode()};
 const tView=el('div',{},
  el('div',{className:'bar'},...(city?[B(`📍 Din zona ${city[1]}`,()=>{tMode=tPlace;tPlace()})]:[]),el('label',{},'Țara ',sT),B('🌍 Din țara aleasă',()=>{tMode=tCountry;tCountry()})),
  el('div',{className:'bar'},tWords,B('🔎 Caută',()=>tMode()),tFilter),tSt,tList,
  P('Numai titlul, publicația, data și linkul. Către GDELT pleacă numele orașului, al țării sau al publicației și cuvintele tale, nu poziția GPS. Căutarea se face în traducerea automată în engleză a știrilor.'),
  el('p',{},'Sursa: ',a('The GDELT Project','https://www.gdeltproject.org/')));

 /* ---------- articole libere ---------- */
 const aSt=el('p',{role:'status'}),aList=el('div'),full=l=>news_sources(l).some(s=>!s.only);
 const langs=[...new Set([...Object.keys(news_PZ),...Object.keys(news_GV)])].sort((x,y)=>lname(x).localeCompare(lname(y),'ro'));
 const aLang=el('select',{'aria-label':'Limba articolelor'},...langs.map(l=>el('option',{value:l,textContent:lname(l)+(full(l)?'':' (numai titluri)')})));
 aLang.value=langs.includes(pref.lang)?pref.lang:langs.includes(UL)&&full(UL)?UL:'en';
 let aSeq=0;
 const card=(r,lang)=>{const note=el('small',{role:'status'});let busy=false;
  const read=r.full&&typeof reader_open==='function'&&typeof reader_blocks==='function'&&B('📖 Citește',async()=>{if(busy)return;busy=true;note.textContent='Încarc articolul…';
   try{const x=await news_article(r,lang);if(!root.isConnected)return;
    if(x.doc){note.textContent='';reader_open(x.doc,()=>read.focus())}else note.textContent=x.why+' Deschide originalul.'}
   catch{note.textContent='Articolul nu a putut fi încărcat. Deschide originalul.'}
   finally{busy=false}});
  return el('article',{},el('b',{textContent:r.title,dir:'auto'}),el('small',{textContent:[r.s.n,date(r.date)].filter(Boolean).join(' · ')}),
   el('div',{className:'bar'},...(read?[read]:[]),a(read?'Original ↗':'Deschide originalul ↗',r.url)),note)};
 const aLoad=async()=>{const n=++aSeq,l=aLang.value,src=news_sources(l);aList.replaceChildren();aSt.textContent='Încarc articolele…';
  const res=await Promise.allSettled(src.map(news_list));if(n!==aSeq||!root.isConnected)return;
  const rows=res.flatMap(x=>x.status==='fulfilled'?x.value:[]).sort((x,y)=>y.date.localeCompare(x.date)),bad=src.filter((s,k)=>res[k].status!=='fulfilled').map(s=>s.n);
  aList.replaceChildren(...rows.map(r=>card(r,l)));
  aSt.textContent=[rows.length?`${rows.length} articole.`:'Nu am primit niciun articol.',bad.length?`Nu răspund acum: ${bad.join(', ')}.`:''].filter(Boolean).join(' ')};
 aLang.onchange=()=>{pref.lang=aLang.value;save();aLoad()};
 const aView=el('div',{},
  P('Numai publicații cu licență liberă. Articolul integral se deschide în cititorul aplicației, fără reclame și fără imagini. Global Voices apare doar cu titlu și link: interfața lui publică nu dă numele autorului original al traducerilor.'),
  el('div',{className:'bar'},el('label',{},'Limba ',aLang),B('🔄 Reîncarcă',aLoad),...(UL!=='en'&&langs.includes(UL)&&!full(UL)?[B(`Titluri în ${lname(UL)}`,()=>{aLang.value=UL;aLoad()})]:[])),aSt,aList,
  el('div',{className:'bar'},a('Pressenza (CC 4.0)','https://www.pressenza.com/'),a('netzpolitik.org (CC BY-NC-SA 4.0)','https://netzpolitik.org/'),a('Agência Pública (CC BY-ND 4.0)','https://apublica.org/'),a('Global Voices (CC BY 3.0)','https://globalvoices.org/')));

 /* ---------- ziare pe țări ---------- */
 const dSt=el('p',{role:'status'}),dList=el('div'),dQ=el('input',{type:'search',placeholder:'Caută un ziar…'}),dMore=B('Mai multe',()=>{dShown+=60;dDraw()});
 let dRows=[],dShown=60,dSeq=0;
 const dDraw=()=>{const q=norm(dQ.value.trim()),rows=q?dRows.filter(x=>norm(x.name+' '+x.host).includes(q)):dRows;
  dList.replaceChildren(...rows.slice(0,dShown).map(x=>el('article',{},a(x.name,x.url,''),
   el('small',{textContent:[x.host,x.langs.map(lname).join(', '),x.year&&'din '+x.year].filter(Boolean).join(' · ')}),
   el('div',{className:'bar'},B('🗞 Titluri',()=>{show('t',true);tMode=()=>tRun([words(),'domain:'+x.host].filter(Boolean).join(' '),'1w',x.name);tMode()})))));
  dMore.hidden=rows.length<=dShown;
  if(dRows.length)dSt.textContent=`${land(cc)}: ${rows.length} ${q?'potriviri':'ziare cu site oficial'}.`};
 const dLoad=async()=>{const n=++dSeq,c=cc;dRows=[];dShown=60;dList.replaceChildren();dMore.hidden=true;dSt.textContent=`Cer lista pentru ${land(c)}… (poate dura 10–20 de secunde)`;
  try{const rows=await news_papers(c);if(n!==dSeq||!root.isConnected)return;dRows=rows;dDraw();if(!rows.length)dSt.textContent=`Wikidata nu are ziare cu site oficial pentru ${land(c)}.`}
  catch{if(n!==dSeq||!root.isConnected)return;dSt.textContent='Wikidata nu răspunde acum (serviciu ocupat sau rețea).';dList.replaceChildren(B('🔄 Reîncearcă',dLoad))}};
 let dFor='';
 const dOpen=()=>{if(dFor!==cc){dFor=cc;dLoad()}};
 sD.onchange=()=>{setCC(sD.value);dOpen()};
 dQ.oninput=()=>{dShown=60;dDraw()};
 const dView=el('div',{},el('div',{className:'bar'},el('label',{},'Țara ',sD),dQ),dSt,dList,dMore,
  el('p',{},'Sursa: ',a('Wikidata (CC0)','https://www.wikidata.org/'),' — lista poate fi incompletă sau depășită.'));
 dMore.hidden=true;

 /* ---------- fluxuri (lista Pétrolette) ---------- */
 const fSt=el('p',{role:'status'}),fList=el('div'),fCats=el('div',{className:'bar'}),fSrc=el('select',{'aria-label':'Sursa'}),fQ=el('input',{type:'search',placeholder:'Caută în titluri…'}),fMore=B('Mai multe',()=>{fShown+=60;fDraw()});
 let fData=null,fShown=60;
 const fCat=()=>news_CATS.includes(pref.fc)?pref.fc:'Știri';
 const fDraw=()=>{if(!fData)return;const cat=fCat(),feeds=fData.f.filter(x=>x[0]===cat),pick=feeds.find(x=>x[2]===fSrc.value),q=norm(fQ.value.trim());
  const rows=(pick?[pick]:feeds).flatMap(x=>x[5].map(i=>({i,n:x[1]}))).filter(r=>news_http(r.i[1])&&(!q||norm(r.i[0]+' '+r.n).includes(q))).sort((x,y)=>(+y.i[2]||0)-(+x.i[2]||0));
  fList.replaceChildren(...rows.slice(0,fShown).map(({i:[title,url,time,audio,img],n})=>{const play=[];
   if(news_http(audio)&&typeof openText==='function')play.push(B('▶ Ascultă',()=>openText(audio)));
   else if(typeof pw_embed==='function'&&pw_embed(url))play.push(B('▶ Redă aici',()=>openText(url)));
   return el('article',{},...(news_http(img)?[el('img',{src:img,alt:'',loading:'lazy',referrerPolicy:'no-referrer',className:'fluximg'})]:[]),a(news_short(title),url,''),
    el('small',{textContent:[n,time?date(new Date(time*1000).toISOString(),true):''].filter(Boolean).join(' · ')}),...(play.length?[el('div',{className:'bar'},...play)]:[]))}));
  fMore.hidden=rows.length<=fShown;
  const down=feeds.filter(x=>!x[4]).length;
  fSt.textContent=[`${rows.length} titluri`,fData.t?'adunate '+date(new Date(fData.t*1000).toISOString(),true):'',down?`${down} surse nu au răspuns`:''].filter(Boolean).join(' · ')};
 const fPick=()=>{const cat=fCat();fShown=60;
  for(const b of fCats.children){b.classList.toggle('on',b.dataset.c===cat);b.setAttribute('aria-pressed',String(b.dataset.c===cat))}
  const feeds=fData.f.filter(x=>x[0]===cat&&x[4]);
  fSrc.replaceChildren(el('option',{value:'',textContent:`Toate sursele (${feeds.length})`}),...feeds.map(x=>el('option',{value:x[2],textContent:x[1]})));fDraw()};
 const fLoad=async(force)=>{fSt.textContent='Încarc fluxurile…';fList.replaceChildren();fMore.hidden=true;
  try{if(force||!news_flux||Date.now()-news_flux.at>18e5){const j=await news_get(news_FLUX,30000);if(!Array.isArray(j?.f))throw Error('format');
     news_flux={at:Date.now(),v:{t:+j.t||0,f:j.f.filter(x=>Array.isArray(x)&&Array.isArray(x[5]))}}}
   if(!root.isConnected)return;fData=news_flux.v;
   fCats.replaceChildren(...news_CATS.filter(c=>fData.f.some(x=>x[0]===c)).map(c=>{const b=B(c,()=>{pref.fc=c;save();fPick()});b.dataset.c=c;return b}));fPick()}
  catch{if(!root.isConnected)return;fSt.textContent='Lista nu este disponibilă acum (rețea sau încă negenerată).';fList.replaceChildren(B('🔄 Reîncearcă',()=>fLoad(true)))}};
 fSrc.onchange=()=>{fShown=60;fDraw()};fQ.oninput=()=>{fShown=60;fDraw()};
 const fView=el('div',{},fCats,el('div',{className:'bar'},fSrc,fQ,B('🔄 Reîncarcă',()=>fLoad(true))),fSt,fList,fMore,
  P('Numai titlul, sursa, data și legătura; textul se citește pe pagina editorului. Titlurile sunt ale publicațiilor respective. Lista implicită de fluxuri vine din Pétrolette (GPL-3.0); am lăsat pe dinafară posturile interzise în UE și copiile neoficiale de benzi desenate.'),
  el('p',{},'Lista: ',a('Pétrolette','https://framagit.org/yphil/petrolette')));
 fMore.hidden=true;

 /* ---------- file ---------- */
 const views={t:tView,a:aView,d:dView,f:fView},started=new Set(),tabs={};
 const show=(k,quiet)=>{for(const x in tabs){tabs[x].classList.toggle('on',x===k);tabs[x].setAttribute('aria-pressed',String(x===k))}
  body.replaceChildren(views[k]);
  if(k==='d')return dOpen();
  if(!started.has(k)){started.add(k);if(!quiet)k==='t'?tMode():k==='f'?fLoad():aLoad()}};
 tabs.t=B('🗞 Titluri',()=>show('t'));tabs.a=B('📖 Articole libere',()=>show('a'));tabs.d=B('📰 Ziare pe țări',()=>show('d'));tabs.f=B('📡 Fluxuri',()=>show('f'));
 root.append(el('div',{className:'bar'},tabs.t,tabs.f,tabs.a,tabs.d),body);
 panel('📰 Ziare din lume',root);
 show('t')}
