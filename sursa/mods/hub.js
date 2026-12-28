/* SPDX-License-Identifier: Apache-2.0
   Rubrici: categorii → subcategorii → conținut, cu același mod de lucru peste tot (și cu telecomanda).
   hub({key, intro, cats:[{id, ic, n, subs:[{id, n, ph, load}] | async()=>subs}], foot:[noduri], layer})
   load({q, page, alive}) → [fișe] sau {items, more, note}
   fișă: {t, s, d, img, big, alt, href, hrefText, lic, la, lo, audio, video, poster, actions:[[etichetă, f]]} */
const hub_CSS=`.hub-cats,.hub-subs{display:flex;flex-wrap:wrap;margin:6px -3px}.hub-cats button,.hub-subs button{margin:3px}
.hub-cats button.on{font-weight:700;border-width:2px;border-color:#ffb703}.hub-subs button{font-size:.92em;border-radius:999px}.hub-subs button.on{font-weight:700;background:#ffb703;color:#111}
.hub-search{display:flex;flex-wrap:wrap;margin:6px 0}.hub-search input{flex:1 1 180px;min-width:0;margin-right:6px}
.hub-grid{display:flex;flex-wrap:wrap;margin:8px -5px;padding:0}.hub-card{display:block;width:calc(100% - 10px);margin:5px;padding:8px;text-align:left;overflow:hidden;box-sizing:border-box}
@media(min-width:420px){.hub-card{width:calc(50% - 10px)}}@media(min-width:760px){.hub-card{width:calc(33.33% - 10px)}}@media(min-width:1100px){.hub-card{width:calc(25% - 10px)}}
.hub-card img,.hub-ph{display:block;width:100%;height:140px;object-fit:cover;border-radius:6px;background:rgba(128,128,128,.15);margin-bottom:4px}
.hub-card img.fit{object-fit:contain}.hub-ph{text-align:center;line-height:140px;font-size:2.4rem}
.hub-card b,.hub-card span,.hub-card small{display:block;overflow:hidden;white-space:normal;overflow-wrap:anywhere}
.hub-card span{opacity:.85;font-size:.9em;max-height:3.9em;line-height:1.3}.hub-card small{opacity:.65;font-size:.75em;max-height:2.6em;line-height:1.3}
.hub-detail{margin:8px 0;padding:10px;border:1px solid #8886;border-radius:10px}.hub-detail img{display:block;max-width:100%;max-height:70vh;margin:8px auto;border-radius:6px}
.hub-detail video{display:block;width:100%;max-height:70vh;background:#000;border-radius:6px}.hub-detail audio{width:100%}.hub-detail p{white-space:pre-line;line-height:1.45}
.hub-detail .bar>*{margin:3px}`;
function hub_css(){if(!document.getElementById('hubcss'))document.head.append(el('style',{id:'hubcss',textContent:hub_CSS}))}
/* răspuns JSON cu termen; erorile HTTP devin Error(cod) */
async function hub_json(u,opt){const r=await fetch(u,Object.assign({signal:AbortSignal.timeout(25000)},opt));if(!r.ok)throw Error(r.status);return r.json()}
/* text simplu dintr-un câmp extern (fără etichete HTML și entități uzuale) */
const hub_ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',hellip:'…',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“'};
const hub_text=v=>typeof v==='number'?String(v):typeof v!=='string'?'':v.replace(/<(script|style)[\s\S]*?<\/\1>/gi,'').replace(/<[^>]*>/g,' ').replace(/&(#x?[0-9a-f]+|\w+);/gi,(m,e)=>e[0]==='#'?((n=>n>0&&n<=0x10ffff?String.fromCodePoint(n):m)(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):+e.slice(1))):hub_ENT[e.toLowerCase()]!==undefined?hub_ENT[e.toLowerCase()]:m).replace(/\s+/g,' ').trim();
const hub_url=u=>{const v=typeof u==='string'?u.trim().replace(/ /g,'%20'):'';return /^https:\/\/[^\s"<>\\]+$/.test(v)?v:''};
const hub_link=(t,u,cls)=>el('a',{className:cls===undefined?'btn':cls,textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
function hub_stopRadio(){const a=document.getElementById('au');if(a&&!a.paused)a.pause()}
/* ordinea categoriilor din fiecare rubrică, după popularitate și atractivitate; cele nelistate rămân la urmă */
const hub_ORD={videoteca:'natura animale calatorii spatiu anim istorie stiinta tehnica',muzica:'ro clasica relax jazz lume electro instr cauta',panorame:'alese ro orase aproape teme tari cauta',atlas:'castele relief apa lacasuri constr cultura stiinta transport altele',spatiu:'terra sistem univers zbor telescoape oameni exo misiuni asteroizi stiri',viata:'sunete lume ro langa iucn arii',pamant:'vulcani clima rauri maree gheata apa',energie:'curent soare inundatii clima mediu',biblioteca:'ro folc gen lume art map ziar wb uni',enciclo:'azi zi ro lume dic poezie proza nobel dec inv ol',invata:'ro pt zen wb wv uni link',art_hub:'teme artisti ro pictura epoci reg foto scu grafica decor',timp:'aici buc ro orase lume tari col sunet',tari:'cont top grup curs sarb comp ue ind limba',romania:'patrimoniu natura foto aproape cultura oameni istorie judete',portaluri:'ro scoli produse ue inst hvd',datelive:'curent fotbal sport eco clima oameni net',mobil:'near ro lume sc ch no fi nave',joaca_ui:'flags trivia animals caps mon cam chess math',sport:'arene miscare sportivi olimpism cluburi campioni date cifre',gusturi:'ro lume retete desert tipuri paine branza bauturi bere piete magazin'};
const hub_sort=(cats,o)=>{if(!o)return cats;const l=o.split(' '),r=c=>(l.indexOf(c.id)+1)||99;return cats.slice().sort((a,b)=>r(a)-r(b))};
function hub(cfg){hub_css();
 cfg=Object.assign({},cfg,{cats:hub_sort(cfg.cats,hub_ORD[String(cfg.key).replace('ubq_','')])});
 const root=el('div',{className:'hub'}),catsEl=el('div',{className:'hub-cats'}),subsEl=el('div',{className:'hub-subs'}),searchEl=el('div',{className:'hub-search'}),
  noteEl=el('div'),detailEl=el('div'),grid=el('div',{className:'hub-grid'}),moreEl=el('div',{className:'bar'}),status=el('p',{role:'status'});
 const saved=store.get(cfg.key||'ubq_hub',{c:'',s:''}),cache=new Map(),marks=[];
 let cat,sub,q='',page=0,items=[],seq=0;
 const clearMarks=()=>{marks.splice(0).forEach(m=>m.remove())};
 const save=()=>{if(cfg.key)store.set(cfg.key,{c:cat.id,s:sub?sub.id:''})};
 const showMap=(x)=>{const s=document.getElementById('sec-map');if(s)s.open=true;if(map){map.setView([+x.la,+x.lo],13);setTimeout(()=>{map.invalidateSize();if(s)s.scrollIntoView({block:'start'})},60)}};
 const closeDetail=back=>{detailEl.querySelectorAll('video,audio').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});detailEl.replaceChildren();if(back&&back.isConnected)back.focus()};
 const detail=(x,card)=>{closeDetail();
  const k=[el('h4',{textContent:x.t||''})];if(x.s)k.push(el('p',{textContent:x.s}));
  if(hub_url(x.video)){const v=el('video',{controls:true,preload:'metadata',src:x.video});v.setAttribute('playsinline','');if(hub_url(x.poster||x.img))v.poster=x.poster||x.img;v.onplay=hub_stopRadio;k.push(v)}
  else if(hub_url(x.big||x.img)){const i=el('img',{alt:x.alt||x.t||'',src:x.big||x.img});let re=false;i.onerror=()=>{if(!re&&x.img&&x.big&&hub_url(x.img)){re=true;i.src=x.img}else i.remove()};k.push(i)}
  if(hub_url(x.audio)){const a=el('audio',{controls:true,preload:'none',src:x.audio});a.onplay=hub_stopRadio;k.push(a)}
  if(x.d)k.push(el('p',{textContent:x.d}));
  const bar=el('div',{className:'bar'},B('✕ Închide',()=>closeDetail(card)));
  if(Number.isFinite(+x.la)&&Number.isFinite(+x.lo)&&x.la!==''&&x.la!=null)bar.append(B('📍 Pe hartă',()=>showMap(x)));
  for(const [t,f] of x.actions||[])bar.append(B(t,f));
  if(hub_url(x.href))bar.append(hub_link(x.hrefText||'🌐 Deschide sursa',x.href));
  k.push(bar);if(x.lic)k.push(el('small',{textContent:x.lic}));
  detailEl.replaceChildren(el('div',{className:'hub-detail'},...k));
  const b=detailEl.querySelector('button');if(b)b.focus({preventScroll:true});detailEl.scrollIntoView({block:'start'})};
 const card=x=>{const k=[];
  if(hub_url(x.img)){const i=el('img',{alt:'',loading:'lazy',src:x.img,className:x.fit?'fit':''});i.onerror=()=>{i.replaceWith(el('div',{className:'hub-ph',textContent:x.ic||sub&&sub.ic||cat.ic||'🖼'}))};k.push(i)}
  else if(x.ic)k.push(el('div',{className:'hub-ph',textContent:x.ic}));
  k.push(el('b',{textContent:x.t||'—'}));if(x.s)k.push(el('span',{textContent:x.s}));
  const tail=[x.video?'▶ video':'',x.audio?'🔊 audio':'',x.lic||''].filter(Boolean).join(' · ');if(tail)k.push(el('small',{textContent:tail}));
  const b=el('button',{type:'button',className:'hub-card'},...k);b.onclick=()=>detail(x,b);return b};
 const addMarks=list=>{if(!map||!cfg.layer)return;const layer=typeof cfg.layer==='function'?cfg.layer():cfg.layer;if(!layer)return;
  for(const x of list){if(x.la==null||x.la===''||!Number.isFinite(+x.la)||!Number.isFinite(+x.lo))continue;
   const pop=el('div',{},el('b',{textContent:x.t||''}),...(hub_url(x.img)?[el('img',{src:x.img,alt:'',style:'display:block;max-width:180px;max-height:120px'})]:[]),...(x.lic?[el('small',{textContent:x.lic,style:'display:block'})]:[]),...(hub_url(x.href)?[hub_link('Deschide',x.href,'')]:[]));
   marks.push(L.circleMarker([+x.la,+x.lo],{radius:7,color:'#ffb703',fillOpacity:.7}).bindPopup(pop).addTo(layer))}};
 const render=(list,res)=>{for(const x of list){items.push(x);grid.append(card(x))}addMarks(list);
  noteEl.replaceChildren(...(res.note?[typeof res.note==='string'?P(res.note):res.note]:[]));
  moreEl.replaceChildren(...(res.more?[B('⬇ Mai multe',()=>load(page+1))]:[]))};
 async function load(p){const my=++seq,alive=()=>my===seq&&root.isConnected;page=p;
  if(!p){items=[];grid.replaceChildren();moreEl.replaceChildren();noteEl.replaceChildren();closeDetail();clearMarks()}
  grid.dataset.state='load';status.textContent='Încarc…';const key=[cat.id,sub.id,q,p].join('|');
  try{let res=cache.get(key);if(!res){res=await sub.load({q,page:p,alive});if(!alive())return;if(Array.isArray(res))res={items:res};cache.set(key,res);if(cache.size>60)cache.delete(cache.keys().next().value)}
   if(!alive())return;const list=(res.items||[]).filter(Boolean);render(list,res);
   grid.dataset.state=items.length?'ok':'empty';status.textContent=items.length?'':(q?'Nu am găsit nimic pentru „'+q+'”.':'Nu am găsit nimic aici acum.')}
  catch(e){if(!alive())return;grid.dataset.state='err';const why=/^(403|429)$/.test(e&&e.message)?'Sursa limitează cererile; încearcă peste puțin timp.':'Nu am putut încărca datele (rețea sau sursă indisponibilă).';
   status.textContent=why;moreEl.replaceChildren(B('Încearcă din nou',()=>load(p)))}}
 const pickSub=(s,go=true)=>{sub=s;q='';for(const b of subsEl.children)b.classList.toggle('on',b.dataset.s===s.id);
  searchEl.replaceChildren();if(s.ph){const i=el('input',{type:'search',placeholder:s.ph});const run=()=>{const v=i.value.trim();if(v===q)return;q=v;load(0)};
   i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();run()}};searchEl.append(i,B('🔎 Caută',run))}
  save();if(go)load(0)};
 const pickCat=async(c,want)=>{cat=c;const my=++seq;for(const b of catsEl.children)b.classList.toggle('on',b.dataset.c===c.id);
  subsEl.replaceChildren();searchEl.replaceChildren();grid.replaceChildren();moreEl.replaceChildren();noteEl.replaceChildren();closeDetail();clearMarks();status.textContent='';
  let subs=c.subs;
  if(typeof subs==='function'){status.textContent='Încarc…';try{subs=await subs();c.subs=subs}catch{if(my!==seq)return;grid.dataset.state='err';status.textContent='Nu am putut încărca lista.';moreEl.replaceChildren(B('Încearcă din nou',()=>pickCat(c,want)));return}if(my!==seq)return;status.textContent=''}
  if(!subs||!subs.length){grid.dataset.state='empty';status.textContent='Nu am găsit nimic aici.';return}
  subsEl.append(...subs.map(s=>{const b=B((s.ic?s.ic+' ':'')+s.n,()=>pickSub(s));b.dataset.s=s.id;return b}));
  pickSub(subs.find(s=>s.id===want)||subs[0])};
 catsEl.append(...cfg.cats.map(c=>{const b=B((c.ic?c.ic+' ':'')+c.n,()=>pickCat(c));b.dataset.c=c.id;return b}));
 root.append(...(cfg.intro?[P(cfg.intro)]:[]),catsEl,subsEl,searchEl,noteEl,status,detailEl,grid,moreEl,...(cfg.foot&&cfg.foot.length?[el('p',{className:'hub-foot'},...cfg.foot.map(n=>el('span',{},n,' ')))]:[]));
 const first=cfg.cats.find(c=>c.id===saved.c)||cfg.cats[0];
 setTimeout(()=>pickCat(first,saved.c===first.id?saved.s:''),0);
 return root}
