/* Patrimoniul Mondial UNESCO: situri din Wikidata (CC0, SPARQL), fotografii Wikimedia Commons cu autor și licență.
   query.wikidata.org (Blazegraph) e scos din uz în 2027; query-next (QLever) e rezerva. Interogările sunt SPARQL standard. */
const unesco_EP=['https://query.wikidata.org/sparql','https://query-next.wikidata.org/sparql'];
const unesco_PFX='PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/> ';
const unesco_IDX='SELECT ?item ?id ?coord ?cc ?sl ?w WHERE{?item wdt:P757 ?id. OPTIONAL{?item wdt:P625 ?coord} OPTIONAL{?item wdt:P17/wdt:P297 ?cc} OPTIONAL{?item wikibase:sitelinks ?sl} OPTIONAL{?item wdt:P1435 ?w. FILTER(?w=wd:Q9259)}}';
/* radiate din listă: rezervația oryxului din Oman (654), valea Elbei la Dresda (1156), Liverpool (1150) */
const unesco_GONE=['654','1156','1150'];
const unesco_KEY='ubq_unesco_idx',unesco_TTL=6048e5;
const unesco_MEM={sites:null,at:0,wait:null,det:new Map(),pic:new Map()};

async function unesco_get(url,ms,signal){
 if(signal?.aborted)throw Error('anulat');
 const c=new AbortController(),stop=()=>c.abort(),t=setTimeout(stop,ms);signal?.addEventListener('abort',stop);
 try{const r=await fetch(url,{signal:c.signal,headers:{Accept:'application/sparql-results+json, application/json'}});
  if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{status:r.status});
  return await r.json()}
 finally{clearTimeout(t);signal?.removeEventListener('abort',stop)}}
/* al doilea server numai dacă primul nu merge; o limită de cereri (429/403) nu se ocolește */
async function unesco_sparql(q,signal,ms=20000){
 let err;
 for(const ep of unesco_EP){
  try{const b=(await unesco_get(ep+'?format=json&query='+encodeURIComponent(unesco_PFX+q),ms,signal))?.results?.bindings;
   if(!Array.isArray(b))throw Error('răspuns neașteptat');return b}
  catch(e){if(signal?.aborted||e.status===429||e.status===403)throw e;err=e}}
 throw err}

const unesco_qid=b=>/Q\d+$/.exec(b?.value||'')?.[0]||'';
const unesco_has=p=>Number.isFinite(p.la)&&Number.isFinite(p.lo);
function unesco_point(v){
 if(!v||/^\s*</.test(v))return null; /* literal de pe alt corp ceresc */
 const m=/point\s*\(\s*(-?[\d.]+(?:e-?\d+)?)\s+(-?[\d.]+(?:e-?\d+)?)\s*\)/i.exec(v);if(!m)return null;
 const lo=+m[1],la=+m[2];return Math.abs(la)<=90&&Math.abs(lo)<=180?[la,lo]:null}
function unesco_file(u){const s=String(u||''),k=s.indexOf('Special:FilePath/');if(k<0)return'';
 try{return decodeURIComponent(s.slice(k+17)).replace(/_/g,' ')}catch{return''}}
/* rânduri compacte [qid,id,lat,lon,"CC,CC",linkuri,esteSit] pentru memoria locală */
function unesco_rows(bindings){
 const m=new Map();
 for(const b of bindings){
  const q=unesco_qid(b.item),id=String(b.id?.value||'').trim();if(!q||!/^\d/.test(id))continue;
  let r=m.get(q+' '+id);if(!r)m.set(q+' '+id,r=[q,id,null,null,'',0,0]);
  const p=unesco_point(b.coord?.value);if(p&&r[2]==null){r[2]=p[0];r[3]=p[1]}
  const cc=b.cc?.value;if(/^[A-Z]{2}$/.test(cc||'')&&!r[4].includes(cc))r[4]+=(r[4]?',':'')+cc;
  r[5]=Math.max(r[5],+b.sl?.value||0);if(b.w)r[6]=1}
 return[...m.values()]}
/* un sit = același număr UNESCO; "596-001" sau "596bis-004" sunt părți */
function unesco_group(rows){
 const sites=new Map();
 for(const[q,id,la,lo,cc,sl,w]of rows){
  const n=/^\d+/.exec(id)?.[0];if(!n||unesco_GONE.includes(n))continue;
  let s=sites.get(n);if(!s)sites.set(n,s={n,main:null,parts:[],cc:new Set()});
  const p={q,la,lo,cc,sl,w,sub:id.includes('-')};s.parts.push(p);
  for(const c of cc.split(','))if(c)s.cc.add(c);
  /* numele sitului: fișa marcată în patrimoniu, apoi cu cele mai multe linkuri, apoi cea mai veche */
  if(!p.sub&&(!s.main||(p.w-s.main.w||p.sl-s.main.sl||s.main.q.slice(1)-p.q.slice(1))>0))s.main=p}
 for(const s of sites.values())s.rep=s.main||s.parts[0];
 return[...sites.values()]}
/* cea mai apropiată parte de origine o (opțional doar din țara cc) */
function unesco_pick(s,o,cc){
 let pts=s.parts.filter(unesco_has);
 if(cc){const own=pts.filter(p=>p.cc.split(',').includes(cc));if(own.length)pts=own}
 if(pts.some(p=>p.sub))pts=pts.filter(p=>p!==s.main); /* coordonata sitului în serie poate fi un centru convențional */
 let p=pts.includes(s.main)?s.main:pts[0]||null,d=null;
 if(o&&p){d=Infinity;for(const q of pts){const k=km([o.la,o.lo],[q.la,q.lo]);if(k<d){d=k;p=q}}}
 return{s,p,d,others:pts.filter(q=>q!==p)}}

function unesco_sites(){
 if(unesco_MEM.sites&&Date.now()-unesco_MEM.at<unesco_TTL)return Promise.resolve(unesco_MEM.sites);
 return unesco_MEM.wait??=(async()=>{
  let c=store.get(unesco_KEY,null);
  if(!(Array.isArray(c?.r)&&c.r.length&&Date.now()-c.t<unesco_TTL)){
   const r=unesco_rows(await unesco_sparql(unesco_IDX,null,45000));
   if(!r.length)throw Error('listă goală');
   store.set(unesco_KEY,c={t:Date.now(),r})}
  unesco_MEM.at=c.t;return unesco_MEM.sites=unesco_group(c.r)})().finally(()=>{unesco_MEM.wait=null})}
async function unesco_details(qids,lang,signal){
 const need=[...new Set(qids)].filter(q=>!unesco_MEM.det.has(lang+' '+q));
 const txt=(v,prop,l)=>`OPTIONAL{?item ${prop} ?${v} FILTER(LANG(?${v})="${l}")}`;
 const wiki=(v,l)=>`OPTIONAL{?${v} schema:about ?item; schema:isPartOf <https://${l}.wikipedia.org/>}`;
 for(let k=0;k<need.length;k+=50){
  const part=need.slice(k,k+50);
  const b=await unesco_sparql(`SELECT * WHERE{VALUES ?item{${part.map(q=>'wd:'+q).join(' ')}} ${txt('l1','rdfs:label',lang)} ${txt('l2','rdfs:label','mul')} ${txt('l3','rdfs:label','en')} ${txt('d1','schema:description',lang)} ${txt('d3','schema:description','en')} OPTIONAL{?item wdt:P18 ?img} ${wiki('w1',lang)} ${wiki('w3','en')}}`,signal);
  for(const x of b){const q=unesco_qid(x.item);if(!part.includes(q)||unesco_MEM.det.has(lang+' '+q))continue;
   const w1=x.w1?.value,w3=x.w3?.value,wp=[w1,w3].find(u=>/^https:\/\//.test(u||''))||'';
   unesco_MEM.det.set(lang+' '+q,{name:x.l1?.value||x.l2?.value||x.l3?.value||'',desc:x.d1?.value||x.d3?.value||'',file:unesco_file(x.img?.value),wp,wpl:wp&&wp===w1?lang:'en'})}}}
const unesco_plain=h=>new DOMParser().parseFromString(String(h||''),'text/html').body.textContent.replace(/\s+/g,' ').trim().slice(0,200);
async function unesco_photos(files,signal){
 const need=[...new Set(files)].filter(f=>f&&!unesco_MEM.pic.has(f));
 for(let k=0;k<need.length;k+=20){
  const part=need.slice(k,k+20);
  const j=await unesco_get('https://commons.wikimedia.org/w/api.php?'+new URLSearchParams({action:'query',format:'json',formatversion:'2',origin:'*',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'500',iiextmetadatafilter:'Artist|Credit|LicenseShortName|LicenseUrl',titles:part.map(f=>'File:'+f).join('|')}),20000,signal);
  if(!Array.isArray(j?.query?.pages))throw Error('răspuns neașteptat');
  const back=new Map((j.query.normalized||[]).map(x=>[x.to,x.from]));
  for(const g of j.query.pages){
   const f=String(back.get(g.title)||g.title).replace(/^File:/,''),ii=g.imageinfo?.[0],m=ii?.extmetadata||{},lic=unesco_plain(m.LicenseShortName?.value),url=String(m.LicenseUrl?.value||'').replace(/^(http:)?\/\//,'https://');
   /* fără licență sau fără pagina fișierului, fotografia nu se afișează */
   unesco_MEM.pic.set(f,lic&&/^https:\/\//.test(ii?.thumburl||'')&&/^https:\/\/commons\.wikimedia\.org\//.test(ii.descriptionurl||'')?
    {src:ii.thumburl,page:ii.descriptionurl,lic,licUrl:/^https:\/\//.test(url)?url:'',by:unesco_plain(m.Artist?.value)||unesco_plain(m.Credit?.value)||'autor nespecificat'}:null)}}}

function mod_unesco(){start();
 const lang=typeof UL==='string'&&/^[a-z]{2,3}$/.test(UL)?UL:'ro';
 let seq=0,ctl=null,base=null,filled=false,marks=[];
 const dots=new Map();
 const det=q=>unesco_MEM.det.get(lang+' '+q);
 const place=()=>{const c=hereCam();if(!c)return null;const la=+c.la,lo=+c.lo;if(!Number.isFinite(la)||!Number.isFinite(lo)||(!la&&!lo))return null;
  const cc=String(iso(c)||'').toUpperCase();return{la,lo,n:c.n||'locul ales',cc:cc==='UK'?'GB':cc}};
 const where=P(''),st=P(''),list=el('div'),more=el('div',{className:'bar'});
 st.setAttribute('role','status');
 const sel=el('select',{},el('option',{value:'',textContent:'Alege țara…'}));sel.setAttribute('aria-label','Alege țara');
 const out=(t,u)=>el('a',{className:'btnlink',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
 const nameOf=s=>det(s.rep.q)?.name||'Sit UNESCO nr. '+s.n;
 const picOf=x=>unesco_MEM.pic.get(det(x.s.rep.q)?.file)||unesco_MEM.pic.get(det(x.p?.q)?.file);
 const photo=(f,alt,w)=>{const m=el('img',{src:f.src,alt,loading:'lazy'});m.style.cssText=`display:block;width:100%;max-width:${w}px;border-radius:8px`;return m};
 const credit=f=>el('small',{},'Foto: '+f.by+' · ',f.licUrl?el('a',{href:f.licUrl,target:'_blank',rel:'noopener noreferrer',textContent:f.lic}):f.lic,' · ',el('a',{href:f.page,target:'_blank',rel:'noopener noreferrer',textContent:'Wikimedia Commons'}));
 const popup=(x,d)=>{const name=nameOf(x.s),f=picOf(x),w=det(x.s.rep.q)?.wp,box=el('div',{},el('b',{textContent:name}),el('div',{textContent:d==null?'':kmText(d)}));
  if(f)box.append(photo(f,name,180),credit(f),el('br'));
  if(w)box.append(out('Wikipedia',w));return box};
 const clearMap=()=>{marks.forEach(m=>m.remove());marks=[];dots.clear()};
 const circle=(pt,o,content)=>{const m=L.circleMarker([pt.la,pt.lo],o).bindPopup(content,{maxWidth:220}).addTo(xL);marks.push(m);return m};
 const dot=x=>{if(!map||!x.p)return null;let m=dots.get(x);if(m)return m;
  m=circle(x.p,{radius:8,color:'#b45309',fillOpacity:.6},()=>popup(x,x.d));dots.set(x,m);
  for(const p of x.others.slice(0,40))circle(p,{radius:3,color:'#b45309'},()=>popup(x,null));return m};
 const card=x=>{const s=x.s,r=det(s.rep.q),name=nameOf(s),part=x.p&&x.p.q!==s.rep.q?det(x.p.q)?.name:'',cc=[...s.cc].map(land);
  const art=el('article',{},el('b',{textContent:name+(s.main?'':' (parte a unui sit)')}),
   el('div',{textContent:[x.d==null?'':'📏 '+kmText(x.d),cc.slice(0,4).join(', ')+(cc.length>4?` și încă ${cc.length-4}`:''),'sit nr. '+s.n].filter(Boolean).join(' · ')}));
  art.style.cssText='margin:10px 0;padding:10px;border:1px solid #8884;border-radius:10px';
  if(part&&part!==name)art.append(el('div',{textContent:(x.d==null?'Parte marcată pe hartă: ':'Cea mai apropiată parte: ')+part}));
  if(r?.desc)art.append(el('div',{textContent:r.desc}));
  const f=picOf(x);if(f)art.append(photo(f,name,360),credit(f));
  const acts=el('div',{className:'bar'});
  if(r?.wp)acts.append(out(r.wpl===lang?'Wikipedia':'Wikipedia (engleză)',r.wp));
  else acts.append(out('Wikidata','https://www.wikidata.org/wiki/'+s.rep.q));
  acts.append(out('Pagina UNESCO',`https://whc.unesco.org/${lang==='fr'?'fr':'en'}/list/${s.n}/`));
  const mk=dot(x);
  if(mk)acts.append(B('📍 Pe hartă',()=>{reveal($('map'));map.invalidateSize();map.setView([x.p.la,x.p.lo],11);mk.openPopup();$('map').scrollIntoView({block:'center'})}));
  art.append(acts);return art};
 const fail=(e,again)=>{st.textContent=e?.status===429?'Wikidata cere o pauză (prea multe cereri). Încearcă peste un minut.':'Nu am putut încărca datele de la Wikidata. Verifică rețeaua și încearcă din nou.';
  more.replaceChildren(B('↻ Reîncearcă',again))};
 /* o pagină de 12 situri: nume, apoi fotografii */
 const page=async(todo,from,head,n)=>{
  const batch=todo.slice(from,from+12),alive=()=>n===seq&&list.isConnected;
  try{
   st.textContent=head+' Încarc numele și fotografiile…';more.replaceChildren();
   await unesco_details(batch.flatMap(x=>x.p?[x.s.rep.q,x.p.q]:[x.s.rep.q]),lang,ctl.signal);
   let note='';
   try{await unesco_photos(batch.map(x=>det(x.s.rep.q)?.file||det(x.p?.q)?.file),ctl.signal)}catch{note=' Fotografiile nu au putut fi încărcate acum.'}
   if(!alive())return;
   list.append(...batch.map(card));st.textContent=head+note;
   if(from+12<todo.length)more.replaceChildren(B(`⬇ Mai multe situri (${todo.length-from-12})`,()=>page(todo,from+12,head,n)));
  }catch(e){if(alive())fail(e,()=>page(todo,from,head,n))}};
 const fill=sites=>{if(filled)return;filled=true;
  const count=new Map();for(const s of sites)for(const c of s.cc)count.set(c,(count.get(c)||0)+1);
  sel.append(...[...count].sort((a,b)=>String(land(a[0])).localeCompare(String(land(b[0])),lang)).map(([c,k])=>el('option',{value:c,textContent:`${land(c)} (${k})`})));
  const c=base?.cc||'RO';if(count.has(c))sel.value=c};
 /* kind: 'near' (arg = origine), 'country' (arg = cod de țară), 'list' (doar lista de țări) */
 const run=async(kind,arg)=>{const n=++seq,alive=()=>n===seq&&list.isConnected;ctl?.abort();ctl=new AbortController();
  clearMap();list.replaceChildren();more.replaceChildren();where.textContent='';
  try{
   st.textContent='Încarc lista siturilor de la Wikidata (prima dată poate dura câteva secunde)…';
   const sites=await unesco_sites();if(!alive())return;
   fill(sites);
   if(kind==='list'){st.textContent='Alege o țară, mută harta sau folosește poziția ta.';return}
   let todo,head,view;
   if(kind==='near'){
    todo=sites.map(s=>unesco_pick(s,arg)).filter(x=>x.p).sort((a,b)=>a.d-b.d);
    where.textContent='Lângă: '+arg.n;
    head=`${todo.length} situri cu coordonate, de la cel mai apropiat (distanțe în linie dreaptă).`;
    view=[arg,...todo.slice(0,5).map(x=>x.p)];
   }else{
    todo=sites.filter(s=>s.cc.has(arg)).map(s=>unesco_pick(s,base,arg));
    st.textContent='Încarc siturile din țară…';
    await unesco_details(todo.map(x=>x.s.rep.q),lang,ctl.signal);if(!alive())return;
    todo.sort((a,b)=>nameOf(a.s).localeCompare(nameOf(b.s),lang));
    where.textContent=`${land(arg)}${base?' · distanțe în linie dreaptă de la: '+base.n:''}`;
    head=`${todo.length} situri, inclusiv cele împărțite cu alte țări.`;
    view=todo.map(x=>x.p).filter(Boolean);
    todo.forEach(dot);
   }
   if(!todo.length){st.textContent='Nu am găsit în Wikidata situri pentru această alegere.';return}
   if(map){if(kind==='near')circle(arg,{radius:6,color:'#2563eb'},el('b',{textContent:arg.n}));
    if(view.length)map.fitBounds(view.map(p=>[p.la,p.lo]),{maxZoom:9,padding:[30,30]})}
   await page(todo,0,head,n);
  }catch(e){if(alive())fail(e,()=>run(kind,arg))}};
 const near=o=>{base=o;return run('near',o)};
 const chosen=()=>{const o=place();if(o)return near(o);st.textContent='Locul ales nu are coordonate. Folosește poziția ta, centrul hărții sau alege o țară.'};
 const gps=async()=>{const token=seq;st.textContent='Cer poziția de la dispozitiv…';
  const p=await whereAmI();if(token!==seq||!list.isConnected)return;
  if(!p){st.textContent='Nu am putut afla poziția. Alege un loc în aplicație sau o țară.';return}
  near(p.gps?{la:p.la,lo:p.lo,n:'poziția ta (GPS)'}:{la:p.la,lo:p.lo,n:p.n+' (GPS indisponibil, folosesc locul ales)'})};
 onStop(()=>{seq++;ctl?.abort()});
 panel('🏛 Patrimoniul Mondial UNESCO',
  P('Situri culturale și naturale de pe lista UNESCO, lângă tine sau pe țări.'),
  el('div',{className:'bar exp'},B('📌 Lângă locul ales',chosen),B('🛰 Lângă mine (GPS)',gps),...(map?[B('🗺 Lângă centrul hărții',()=>{const c=map.getCenter().wrap();near({la:c.lat,lo:c.lng,n:`centrul hărții (${c.lat.toFixed(2)}, ${c.lng.toFixed(2)})`})})]:[])),
  el('div',{className:'bar'},sel,B('🌍 Situri din țară',()=>{if(sel.value)run('country',sel.value);else st.textContent='Alege mai întâi o țară din listă.'})),
  el('small',{textContent:'Poziția GPS rămâne pe dispozitiv, unde se calculează distanțele. Wikidata și Commons primesc doar cereri pentru siturile afișate; dacă harta se mută la tine, serverul de hărți primește cereri pentru zona ta.'}),
  where,st,list,more,
  el('small',{textContent:'Date: Wikidata (CC0), pot fi incomplete sau în urma listei oficiale. Fotografii: Wikimedia Commons, cu autorul și licența fiecăreia.'}),
  el('div',{className:'bar'},out('Lista oficială UNESCO','https://whc.unesco.org/en/list/'),out('Wikidata','https://www.wikidata.org/')));
 base=place();
 if(base)run('near',base);else run('list')}
