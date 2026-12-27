/* SPDX-License-Identifier: Apache-2.0
   🌐 Panorame 360° — fii acolo: fotografii echirectangulare (360×180°) de pe Wikimedia Commons, numai cu licență
   liberă (extmetadata), cu autor și licență pe fiecare; vizualizator WebGL propriu (Chrome 53, telecomandă). */
const panorame_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
const panorame_TPL='hastemplate:"Pano360" ';
const panorame_CSS=`.panorame-view{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147482500;background:#000;color:#fff;overflow:hidden;-webkit-user-select:none;user-select:none}
.panorame-view canvas,.panorame-flat{display:block;position:absolute;top:0;left:0;width:100%;height:100%;cursor:grab;touch-action:none;outline:0}
.panorame-flat{background-repeat:repeat-x}
.panorame-top{position:absolute;top:0;left:0;right:0;padding:10px 130px 26px 14px;background:linear-gradient(rgba(0,0,0,.75),rgba(0,0,0,0));text-shadow:0 1px 3px #000;pointer-events:none}
.panorame-top b,.panorame-top small{display:block}.panorame-top small{opacity:.85}
.panorame-msg{position:absolute;left:0;right:0;top:45%;padding:0 16px;text-align:center;text-shadow:0 1px 4px #000,0 0 6px #000;pointer-events:none}
.panorame-foot{position:absolute;left:0;right:0;bottom:8px;bottom:calc(8px + env(safe-area-inset-bottom))}.panorame-ctl{display:flex;flex-wrap:wrap;justify-content:center}
.panorame-ctl button{margin:4px;min-width:48px;min-height:44px;border-radius:999px;border:1px solid rgba(255,255,255,.5);background:rgba(10,14,28,.75);color:#fff}
.panorame-ctl button:focus{outline:3px solid #ffb703}
.panorame-hint{padding:0 12px 4px;text-align:center;font-size:.85em;text-shadow:0 1px 3px #000,0 0 4px #000}
.panorame-idle .panorame-foot{visibility:hidden}.panorame-idle .panorame-top{opacity:.6}`;
const panorame_CITIES=[['paris','Paris',48.857,2.352],['londra','Londra',51.507,-.128],['roma','Roma',41.897,12.482],['venetia','Veneția',45.438,12.336],
 ['florenta','Florența',43.771,11.254],['milano','Milano',45.464,9.19],['viena','Viena',48.208,16.372],['berlin','Berlin',52.517,13.389],
 ['munchen','München',48.137,11.575],['zurich','Zürich',47.377,8.541],['amsterdam','Amsterdam',52.373,4.892],['madrid','Madrid',40.417,-3.704],
 ['praga','Praga',50.087,14.421],['budapesta','Budapesta',47.498,19.04],['stockholm','Stockholm',59.329,18.069],['atena','Atena',37.976,23.726],
 ['istanbul','Istanbul',41.011,28.975],['moscova','Moscova',55.752,37.618],['petersburg','Sankt Petersburg',59.934,30.335],['tokyo','Tokyo',35.681,139.767],
 ['kyoto','Kyoto',35.012,135.768],['newyork','New York',40.758,-73.986],['sanfrancisco','San Francisco',37.775,-122.419],['montreal','Montréal',45.502,-73.567],
 ['mexico','Ciudad de México',19.433,-99.133]];
const panorame_THEMES=[['castele','🏰','Castele și cetăți','castle OR schloss OR chateau OR castillo OR castello OR castel OR cetate'],
 ['biserici','⛪','Biserici și temple','church OR kirche OR église OR iglesia OR chiesa OR cathedral OR biserica OR monastery OR abbey OR temple OR mosque'],
 ['pesteri','🕳','Peșteri','cave OR cueva OR höhle OR grotte OR grotta OR peștera'],['muzee','🖼','Muzee și galerii','museum OR muzeu OR musée OR museo OR gallery'],
 ['munti','⛰','Munți și vârfuri','summit OR gipfel OR mountain OR peak OR sommet OR cumbre'],['paduri','🌲','Păduri și parcuri','forest OR wald OR forêt OR bosque OR pădure OR park'],
 ['ape','🌊','Ape și plaje','lake OR lac OR lago OR river OR waterfall OR beach OR strand OR plage OR playa'],['piete','🏙','Piețe','square OR platz OR plaza OR piazza OR market'],
 ['gari','🚉','Gări și metrou','station OR bahnhof OR gare OR estación OR metro'],['teatre','🎭','Biblioteci și teatre','library OR bibliothek OR theatre OR theater OR opera'],
 ['aer','🚁','Din aer (drone)','aerial OR drone OR luftbild OR aérien OR aerea'],['noapte','🌙','Noaptea','night OR nacht OR noapte OR moonlit']];
const panorame_COUNTRIES=[['jp','Japonia','360° panoramics in Japan'],['it','Italia','360° panoramics in Italy'],['fr','Franța','360° panoramics in France'],['es','Spania','360° panoramics in Spain'],
 ['ch','Elveția','360° panoramics in Switzerland'],['de','Germania','360° panoramics in Germany'],['at','Austria','360° panoramas of Austria'],['se','Suedia','360° panoramics in Sweden'],
 ['lv','Letonia','360° panoramics in Latvia'],['gr','Grecia','360° panoramics in Greece'],['mx','Mexic','360° panoramas of Mexico'],['ar','Argentina','360° panoramas of Argentina']];

/* ---- Commons: o cerere pe rând, cu pauză între ele și reîncercare când serverul e ocupat ---- */
let panorame_chain=Promise.resolve(),panorame_t=0;
const panorame_sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
function panorame_api(o,alive){
 const u='https://commons.wikimedia.org/w/api.php?'+Object.keys(o).map(k=>k+'='+encodeURIComponent(o[k])).join('&');
 const run=async()=>{for(let i=0;;i++){
   if(alive&&!alive())throw Error('stop');
   const gap=panorame_t+900-Date.now();if(gap>0)await panorame_sleep(gap);panorame_t=Date.now();
   try{const j=await hub_json(u,{headers:panorame_UA});if(j&&j.error)throw Error(/busy|ratelimit|maxlag/.test(j.error.code)?'429':'api');return j}
   catch(e){if(i>=2||!/^(429|503)$/.test(e.message))throw e;await panorame_sleep(3000*(i+1))}}};
 const p=panorame_chain.then(run,run);panorame_chain=p.then(()=>0,()=>0);return p}
const panorame_md=(m,k)=>{const v=m[k]&&m[k].value;return typeof v==='string'||typeof v==='number'?String(v):''};
/* numele licenței, numai dacă e liberă: CC0, domeniu public, CC BY, CC BY-SA, OGL, „atribuire” (fără NC/ND) */
function panorame_license(m){
 if(/^true$/i.test(panorame_md(m,'NonFree')))return '';
 const c=panorame_md(m,'License').toLowerCase(),n=hub_text(panorame_md(m,'LicenseShortName'));
 const ok=c?/^(cc0|pd|cc-pd|cc-by(-sa)?(-[\d.]+)?|ogl|attribution)\b/.test(c)&&!/(^|-)(nc|nd)(-|$)/.test(c):/^(CC0|Public domain|CC BY(-SA)? \d)/i.test(n)&&!/\b(NC|ND)\b/.test(n);
 return ok?(n||c.toUpperCase()):''}
function panorame_title(t){
 const s=String(t||'').replace(/^File:/,'').replace(/\.[a-z0-9]{3,4}$/i,'').replace(/_/g,' ');
 const m=s.match(/^Mapillary \(.*?(\d{4})-(\d\d)-(\d\d)/);if(m)return 'Pe stradă, '+m[3]+'.'+m[2]+'.'+m[1]+' (Mapillary)';
 const cam=/\b(?:PANO|IMG|DSC|DJI)[ -]?(\d{4})(\d\d)(\d\d)[ -]?\d{4,6}(?:[ -]\d{1,3}\b)?/i; /* nume de fișier de aparat */
 const c=s.replace(/\s*[-–—]\s*panorama\s*\([^)]*Poly Haven\)/i,'').replace(/\b360[- ]?degrees?\b(?:[- ]?(?:view|panorama|photo))?|\(?\b360\s*[°˚º]?\s*[x×]\s*180[°˚º]?\)?|\b(panosphere|photosphere)\b(?! of\b)|\b360(?!\d| photos\b|(?: (?:panorama|view|photo))? of\b)[°˚º]?(?:[- ]?(?:panorama|panoramic|pano|view|grad|photo)(?![a-z]))?/gi,' ')
  .replace(/\(\s*\)|\(\d{9,}\)/g,' ').replace(cam,' ').replace(/\s+/g,' ').replace(/ ([,;])/g,'$1').replace(/([,;])(\s*[,;])+/g,'$1').replace(/^[\s,;–—-]+|[\s,;–—-]+$/g,'');
 if(c.length>3)return c;const d=s.match(cam);return d?'Panoramă din '+d[3]+'.'+d[2]+'.'+d[1]:s}
/* miniatura la lățimea dorită (numai mărimile standard Wikimedia: 500, 960, 1920, 3840) */
const panorame_size=(x,w)=>x.w>w&&x.thumb.indexOf('/500px-')>0?x.thumb.replace('/500px-','/'+w+'px-'):x.orig;
/* fișa unui fișier; null dacă nu e echirectangulară (2:1), e prea mică sau nu are licență liberă */
function panorame_item(p){
 const ii=p&&p.imageinfo&&p.imageinfo[0];if(!ii)return null;
 const w=+ii.width,h=+ii.height,m=ii.extmetadata||{},thumb=hub_url(ii.thumburl),orig=hub_url(ii.url);
 if(!/^image\/(jpeg|png)$/.test(ii.mime||'')||!(w>=2000)||!(h>0)||w/h<1.9||w/h>2.1||!thumb||!orig)return null;
 const lic=panorame_license(m);if(!lic)return null;
 /* autorul fără adresele web din câmp */
 const by=hub_text(panorame_md(m,'Artist')).replace(/\(?(?:https?:)?\/\/[^\s,)]+\)?/g,'').replace(/\s+([,;])/g,'$1').replace(/([,;])(\s*[,;])+/g,'$1').replace(/\s+/g,' ').replace(/^[\s,;:]+|[\s,;:]+$/g,'').slice(0,80)||'autor: vezi pagina fișierului';
 const la=parseFloat(panorame_md(m,'GPSLatitude')),lo=parseFloat(panorame_md(m,'GPSLongitude')),geo=Number.isFinite(la)&&Number.isFinite(lo)&&!!(la||lo);
 const t=panorame_title(p.title);let d=hub_text(panorame_md(m,'ImageDescription'));if(d.length>600)d=d.slice(0,600)+'…';if(d===t)d='';
 const x={t,s:d.length>90?d.slice(0,90)+'…':d,d:d.length>90?d:'',img:thumb,alt:t,w,thumb,orig,by,ic:'🌐',href:hub_url(ii.descriptionurl),hrefText:'🌐 Pagina fișierului (autor, licență)',
  lic:by+' · '+lic+' · Wikimedia Commons',la:geo?la:null,lo:geo?lo:null};
 x.big=panorame_size(x,960);return x}
async function panorame_search(query,offset,alive,random){
 const o={action:'query',format:'json',formatversion:'2',origin:'*',generator:'search',gsrsearch:query,gsrnamespace:'6',gsrlimit:'30',gsroffset:offset,
  prop:'imageinfo',iiprop:'url|size|mime|extmetadata',iiurlwidth:'500',iiextmetadatalanguage:'ro',iiextmetadatafilter:'License|LicenseShortName|Artist|ImageDescription|GPSLatitude|GPSLongitude|NonFree'};
 if(random)o.gsrsort='random';
 const j=await panorame_api(o,alive),pages=((j.query&&j.query.pages)||[]).slice().sort((a,b)=>(a.index||0)-(b.index||0));
 const next=j.continue&&+j.continue.gsroffset;
 return{items:pages.map(panorame_item).filter(Boolean),next:next&&next<9900?next:0}}

/* ---- surse pentru hub: listă care crește la „Mai multe”; lista e și ordinea ⏮ ⏭ din vizualizator ---- */
/* din secvențe (același autor, la sub 60 m) rămâne o singură imagine */
const panorame_twin=(list,x)=>x.la!=null&&list.some(o=>o.by===x.by&&o.la!=null&&km([o.la,o.lo],[x.la,x.lo])<.06);
function panorame_add(st,items,from){
 const fresh=[];
 for(const x of items){if(st.seen.has(x.href)||panorame_twin(st.list,x))continue;st.seen.add(x.href);
  if(from&&x.la!=null){x.km=km([from.la,from.lo],[x.la,x.lo]);x.s=['la '+kmText(x.km),x.s].filter(Boolean).join(' · ')}
  x.actions=[['👁 Intră în panoramă',()=>panorame_open(st.list,x)]];st.list.push(x);fresh.push(x)}
 return fresh}
/* fill: încă o pagină când filtrele lasă prea puține (la cel mult 2 cereri) */
async function panorame_fill(st,alive,from,random){
 let fresh=[],n=0;
 do{const r=await panorame_search(st.query,st.next,alive,random);st.next=r.next;fresh=fresh.concat(panorame_add(st,r.items,from));n++}
 while(fresh.length<8&&st.next&&n<2);
 return fresh}
const panorame_new=query=>({query,next:0,list:[],seen:new Set()});
function panorame_feed(query,random){
 const states=new Map();
 return async({q,page,alive})=>{
  const text=(q||'').replace(/[\\]/g,' ').slice(0,80),key=text;let st=states.get(key);
  if(!page||!st){st=panorame_new(typeof query==='function'?query(text):query);states.set(key,st)}
  const items=await panorame_fill(st,alive,null,random);
  return{items,more:!!st.next}}}
/* în jurul unui punct: raza crește până apar destule panorame; sortate după distanță */
function panorame_around(where,radii,mine){
 let st=null,spot=null;
 return async({page,alive})=>{
  if(!page||!st){spot=where();if(!spot||!Number.isFinite(+spot.la)||!Number.isFinite(+spot.lo))return{items:[],note:'Alege întâi un loc: pe hartă sau o cameră.'};
   let items=[];
   for(let i=0;i<radii.length;i++){
    st=panorame_new(panorame_TPL+'nearcoord:'+radii[i]+'km,'+(+spot.la).toFixed(3)+','+(+spot.lo).toFixed(3));st.r=radii[i];
    items=await panorame_fill(st,alive,spot);if(items.length>=6||i===radii.length-1||!alive())break}
   items.sort((a,b)=>(a.km||0)-(b.km||0));st.list.sort((a,b)=>(a.km||0)-(b.km||0));
   return{items,more:!!st.next,note:(spot.n?'În jurul: '+spot.n+' · ':'')+'rază '+st.r+' km'+(mine?' · spre Wikimedia Commons pleacă numai poziția rotunjită':'')+'.'}}
  const items=await panorame_fill(st,alive,spot);items.sort((a,b)=>a.km-b.km);return{items,more:!!st.next}}}
/* GPS numai la apăsarea butonului; rezultatele intră în aceeași rubrică (hub păstrează răspunsul în memorie) */
function panorame_gps(root){
 const res={items:[]};
 const run=async e=>{const b=e&&e.currentTarget;if(b){b.disabled=true;b.textContent='Caut panorame…'}
  try{const p=await whereAmI(),r=p&&await panorame_around(()=>p,[10,100,1000],true)({page:0,alive:()=>root().isConnected});
   if(r&&r.items.length){res.items=r.items;res.note=(p.gps?'':'GPS indisponibil, am folosit: '+p.n+'. ')+r.note}
   else res.note=p?'Nu am găsit panorame nici pe o rază mare.':'Poziția nu e disponibilă; folosește „Lângă locul ales”.'}
  catch{res.note='Nu am putut căuta acum; încearcă din nou.'}
  const s=root().querySelector('.hub-subs button[data-s="gps"]');if(s&&s.classList.contains('on'))s.click()};
 res.items=[{t:'Panorame lângă mine',s:'Apasă, apoi „Folosește GPS”. Poziția ta, rotunjită, pleacă spre Wikimedia Commons.',ic:'📡',actions:[['📡 Folosește GPS',run]]}];
 return async()=>res}

/* ---- vizualizatorul: sferă WebGL cu textura echirectangulară; fără WebGL, imaginea se derulează plat ---- */
function panorame_gl(cv){
 const o={antialias:false,alpha:false};let gl=null;
 try{gl=cv.getContext('webgl',o)||cv.getContext('experimental-webgl',o)}catch{}
 if(!gl)return null;
 const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);return s},pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec2 t;uniform mat4 m;varying vec2 v;void main(){v=t;gl_Position=m*vec4(p,1.0);}'));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}'));
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;gl.useProgram(pr);
 const A=48,C=96,pos=[],uv=[],ix=[];
 for(let i=0;i<=A;i++){const th=Math.PI*i/A;for(let j=0;j<=C;j++){const ph=Math.PI*(2*j/C-1);pos.push(Math.sin(th)*Math.sin(ph),Math.cos(th),-Math.sin(th)*Math.cos(ph));uv.push(j/C,i/A)}}
 for(let i=0;i<A;i++)for(let j=0;j<C;j++){const a=i*(C+1)+j,b=a+C+1;ix.push(a,b,a+1,b,b+1,a+1)}
 const buf=(data,name,n)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);const l=gl.getAttribLocation(pr,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,0,0)};
 buf(pos,'p',3);buf(uv,'t',2);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 return{gl,m:gl.getUniformLocation(pr,'m'),n:ix.length,max:gl.getParameter(gl.MAX_TEXTURE_SIZE)}}
/* matricea proiecție × privire (yaw spre dreapta, pitch în sus), pe coloane */
function panorame_matrix(yaw,pitch,tx,ty){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),r0=[cy,0,sy],r1=[-sp*sy,cp,sp*cy],r2=[-cp*sy,-sp,cp*cy],m=new Float32Array(16);
 for(let c=0;c<3;c++){m[c*4]=r0[c]/tx;m[c*4+1]=r1[c]/ty;m[c*4+2]=-1.0202*r2[c];m[c*4+3]=-r2[c]}
 m[14]=-.20202;return m}
let panorame_quit=null;
function panorame_close(){if(panorame_quit)panorame_quit()}
function panorame_open(list,item){
 panorame_close();
 let k=Math.max(0,list.indexOf(item)),open=true,tok=0,raf=0,last=0,idle=0,note=0,drag=null,pinch=0,pfov=0,mode=0,auto=false,has=false,wasFs=false,
  yaw=0,pitch=0,fov=90,tyaw=0,tpitch=0,tfov=90;
 const D=document,cls=D.documentElement.classList,tv=cls.contains('tvmode'),old=cls.contains('oldtv'),prev=D.activeElement,
  oldTvg=window.tvgKey,oldBack=window.ubqBack,oldKey=window.ubqKey,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let view=el('canvas');const G=panorame_gl(view);if(!G)view=el('div',{className:'panorame-flat'});
 view.tabIndex=0;view.setAttribute('aria-label','Panoramă 360°: privește în jur cu săgețile');
 const ttl=el('b'),info=el('small'),msg=el('div',{className:'panorame-msg'}),
  hint=el('div',{className:'panorame-hint',textContent:tv?'◀▶▲▼ privește în jur · OK: rotire / apropiere · Înapoi: ieșire':'Trage ca să privești în jur · rotiță sau două degete: apropiere'});
 msg.setAttribute('role','status');
 const wake=()=>{box.classList.remove('panorame-idle');clearTimeout(idle);idle=setTimeout(()=>box.classList.add('panorame-idle'),7000)};
 const draw=()=>{const w=view.clientWidth||1,h=view.clientHeight||1;
  if(!G){if(has){const z=clamp(90/fov,.9,3),iw=2*h*z;view.style.backgroundSize='auto '+Math.round(100*z)+'%';view.style.backgroundPosition=Math.round((w-iw)/2-yaw/(2*Math.PI)*iw)+'px '+clamp(50-pitch*64,0,100)+'%'}return}
  const gl=G.gl,r=old?1:Math.min(window.devicePixelRatio||1,2),W=Math.round(w*r),H=Math.round(h*r);
  if(view.width!==W||view.height!==H){view.width=W;view.height=H}
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);if(!has)return;
  const t=Math.tan(fov*Math.PI/360);
  gl.uniformMatrix4fv(G.m,false,panorame_matrix(yaw,pitch,w>=h?t:t*w/h,w>=h?t*h/w:t));gl.drawElements(gl.TRIANGLES,G.n,gl.UNSIGNED_SHORT,0)};
 const frame=now=>{raf=0;if(!open)return;const dt=last?Math.min(.1,(now-last)/1000):.016;last=now;
  if(auto)tyaw+=dt*.1;
  const a=Math.min(1,dt*12),dy=tyaw-yaw,dp=tpitch-pitch,df=tfov-fov;yaw+=dy*a;pitch+=dp*a;fov+=df*a;draw();
  if(auto||Math.abs(dy)+Math.abs(dp)>.001||Math.abs(df)>.1)raf=requestAnimationFrame(frame);else last=0};
 const kick=()=>{if(open&&!raf)raf=requestAnimationFrame(frame)};
 const zoom=f=>{tfov=clamp(f,30,110);kick()};
 const setAuto=on=>{auto=on;bAuto.textContent=on?'⏸ Oprește':'⟳ Rotire';if(on)kick()};
 const say=t=>{msg.textContent=t;clearTimeout(note);note=setTimeout(()=>{if(msg.textContent===t)msg.textContent=''},1800)};
 /* OK: vedere normală → rotire automată → apropiat → … */
 const cycle=()=>{mode=(mode+1)%3;setAuto(mode===1);zoom(mode===2?50:90);say(['Vedere normală','Rotire automată','Apropiat'][mode])};
 const put=img=>{
  if(!G){view.style.backgroundImage='url("'+img.src+'")';return true}
  try{const gl=G.gl,w=img.naturalWidth,h=img.naturalHeight;let src=img;
   if(w>G.max||h>G.max){const s=G.max/Math.max(w,h);src=el('canvas',{width:Math.floor(w*s),height:Math.floor(h*s)});src.getContext('2d').drawImage(img,0,0,src.width,src.height)}
   gl.getError();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src);return!gl.getError()}catch{return false}};
 const show=()=>{const x=list[k],n=++tok;has=false;yaw=tyaw=0;pitch=tpitch=0;
  ttl.textContent=x.t;info.textContent=[x.km!=null?'la '+kmText(x.km):'',x.lic].filter(Boolean).join(' · ');msg.textContent='Se încarcă panorama…';kick();
  const chain=(urls,done)=>{if(!urls.length)return done(false);const img=new Image();img.crossOrigin='anonymous';
   img.onload=()=>{if(n!==tok||!open)return;if(put(img)){has=true;msg.textContent='';kick();done(true)}else chain(urls.slice(1),done)};
   img.onerror=()=>{if(n===tok&&open)chain(urls.slice(1),done)};img.src=urls[0]};
  /* întâi o previzualizare, apoi 3840 px (1920 unde textura maximă e de 2048) */
  const full=[...new Set([panorame_size(x,!G||G.max>=3840?3840:1920),panorame_size(x,1920)])];
  /* serverul de imagini poate refuza temporar (429): se mai încearcă de două ori */
  const sharp=i=>chain(full,ok=>{if(ok)return;if(i<2)setTimeout(()=>{if(n===tok&&open)sharp(i+1)},i?9000:2500);else if(!has)msg.textContent='Imaginea nu se poate încărca acum. Încearcă peste puțin timp.'});
  chain([x.big],()=>sharp(0))};
 const go=d=>{if(list.length>1){k=(k+d+list.length)%list.length;show()}};
 const mk=(t,label,f)=>{const b=B(t,()=>{wake();f()});b.title=label;b.setAttribute('aria-label',label);b.onmousedown=e=>e.preventDefault();return b};
 const bAuto=mk('⟳ Rotire','Rotire automată',()=>setAuto(!auto)),bX=mk('✕ Ieșire','Ieșire din panoramă',()=>close()); /* textul exact e căutat de butonul ✕ al aplicației */
 const btns=[mk('⏮','Panorama anterioară',()=>go(-1)),bAuto,mk('＋','Apropie',()=>zoom(tfov/1.25)),mk('－','Depărtează',()=>zoom(tfov*1.25)),mk('⏭','Panorama următoare',()=>go(1)),bX];
 if(list.length<2){btns[0].hidden=true;btns[4].hidden=true}
 const box=el('div',{className:'panorame-view'},view,el('div',{className:'panorame-top'},ttl,info),msg,el('div',{className:'panorame-foot'},hint,el('div',{className:'panorame-ctl'},...btns)));
 box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Panoramă 360°');
 /* tastatură și telecomandă; true = tasta a fost folosită aici */
 const key=e=>{const c=e.keyCode,n=e.key||'';if(!open||e.ctrlKey||e.metaKey||e.altKey)return false;
  if(n==='Escape'||n==='GoBack'||n==='BrowserBack'||[27,8,166,178,413,461,10009].indexOf(c)>=0){close();return true}
  if(c===9)return false;
  wake();
  if(c>=37&&c<=40){setAuto(false);const s=fov/900;if(c===37)tyaw-=s*2;else if(c===39)tyaw+=s*2;else tpitch=clamp(tpitch+(c===38?s:-s)*1.5,-1.45,1.45);kick();return true}
  if(c===13||c===32){if(e.repeat)return true;const i=btns.indexOf(D.activeElement);if(i>=0)btns[i].click();else cycle();return true}
  if(n==='+'||n==='='||[107,187,404].indexOf(c)>=0){zoom(tfov/1.25);return true}
  if(n==='-'||[109,189,403].indexOf(c)>=0){zoom(tfov*1.25);return true}
  if([34,176,417,427,10233].indexOf(c)>=0){go(1);return true}
  if([33,177,412,428,10232].indexOf(c)>=0){go(-1);return true}
  if([19,179,415,10252].indexOf(c)>=0){setAuto(!auto);return true}
  return c===71||c===406||c===458}; /* să nu se deschidă ghidul TV dedesubt */
 const perPx=()=>2*Math.tan(fov*Math.PI/360)/Math.max(view.clientWidth,view.clientHeight,1);
 const grab=(x,y)=>{drag={x,y,yaw,pitch};setAuto(false)};
 const pull=(x,y)=>{if(!drag)return;const s=perPx();tyaw=yaw=drag.yaw-(x-drag.x)*s;tpitch=pitch=clamp(drag.pitch+(y-drag.y)*s,-1.45,1.45);kick()};
 const gap=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)||1;
 view.addEventListener('mousedown',e=>{if(e.button)return;e.preventDefault();view.focus();grab(e.clientX,e.clientY)});
 const mm=e=>{wake();pull(e.clientX,e.clientY)},mu=()=>{drag=null};
 view.addEventListener('touchstart',e=>{e.preventDefault();wake();const t=e.touches;if(t.length>1){pinch=gap(t);pfov=fov;drag=null}else grab(t[0].clientX,t[0].clientY)},{passive:false});
 view.addEventListener('touchmove',e=>{e.preventDefault();const t=e.touches;if(t.length>1&&pinch){fov=tfov=clamp(pfov*pinch/gap(t),30,110);kick()}else pull(t[0].clientX,t[0].clientY)},{passive:false});
 view.addEventListener('touchend',e=>{const t=e.touches;pinch=0;drag=null;if(t.length===1)grab(t[0].clientX,t[0].clientY)},{passive:true});
 box.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();wake();zoom(tfov*Math.exp((e.deltaMode===1?32:1)*e.deltaY*.0012))},{passive:false});
 box.addEventListener('contextmenu',e=>e.preventDefault());
 view.addEventListener('webglcontextlost',()=>{has=false;msg.textContent='Grafica s-a oprit. Închide și deschide din nou.'});
 const fsEl=()=>D.fullscreenElement||D.webkitFullscreenElement;
 const onFs=()=>{if(fsEl()===box)wasFs=true;else if(wasFs&&!fsEl())close();else kick()};
 const cap=e=>{if(key(e)){e.preventDefault();e.stopImmediatePropagation()}};
 /* primul ascultător de taste al aplicației întreabă window.tvgKey: vizualizatorul primește tastele înaintea navigării TV */
 const myTvg=e=>key(e)||!!(oldTvg&&oldTvg(e)),myBack=()=>{close();return true},myKey=c=>key({keyCode:c,key:''});
 function close(){if(!open)return;open=false;tok++;panorame_quit=null;cancelAnimationFrame(raf);clearTimeout(idle);clearTimeout(note);
  removeEventListener('keydown',cap,true);removeEventListener('resize',kick);removeEventListener('mousemove',mm);removeEventListener('mouseup',mu);
  D.removeEventListener('fullscreenchange',onFs);D.removeEventListener('webkitfullscreenchange',onFs);
  if(window.tvgKey===myTvg)window.tvgKey=oldTvg;if(window.ubqBack===myBack)window.ubqBack=oldBack;if(window.ubqKey===myKey)window.ubqKey=oldKey;
  if(G){const x=G.gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}
  if(fsEl()===box){const x=D.exitFullscreen||D.webkitExitFullscreen,r=x&&x.call(D);if(r&&r.catch)r.catch(()=>{})}
  const nav=D.getElementById('ubnav');if(nav&&box.contains(nav))D.body.append(nav); /* butoanele aplicației rămân în pagină */
  box.remove();if(prev&&prev.isConnected)prev.focus()}
 panorame_quit=close;
 window.tvgKey=myTvg;window.ubqBack=myBack;window.ubqKey=myKey;
 addEventListener('keydown',cap,true);addEventListener('resize',kick);addEventListener('mousemove',mm);addEventListener('mouseup',mu);
 D.addEventListener('fullscreenchange',onFs);D.addEventListener('webkitfullscreenchange',onFs);
 D.body.append(box);
 try{const f=box.requestFullscreen||box.webkitRequestFullscreen,r=f&&f.call(box);if(r&&r.catch)r.catch(()=>{})}catch{}
 view.focus();wake();show()}

function mod_panorame(){start();
 if(!document.getElementById('panorame-css'))document.head.append(el('style',{id:'panorame-css',textContent:panorame_CSS}));
 let root=null;
 const sub=(id,ic,n,load,extra)=>Object.assign({id,ic,n,load},extra);
 const theme=w=>panorame_feed(panorame_TPL+'-intitle:Mapillary '+w);
 const quality=panorame_TPL+'incategory:"Quality images"';
 root=hub({key:'ubq_panorame',layer:()=>xL,
  intro:'Fii acolo: panorame 360° libere, de oriunde. Deschide o fișă și apasă „Intră în panoramă”, apoi privește în jur cu degetul, mouse-ul sau săgețile.',
  cats:[
   {id:'alese',ic:'⭐',n:'Alese',subs:[sub('recom','🏅','Recomandate',panorame_feed(panorame_TPL+'incategory:"Featured pictures on Wikimedia Commons"')),
     sub('calitate','✨','Imagini de calitate',panorame_feed(quality)),sub('ph','🌄','Poly Haven (CC0)',panorame_feed(panorame_TPL+'"Poly Haven"')),
     sub('marte','🚀','Planeta Marte (NASA)',panorame_feed('deepcategory:"360° panoramas of Mars" filemime:jpeg'))]},
   {id:'aproape',ic:'📍',n:'Aproape',subs:[sub('loc','📌','Lângă locul ales',panorame_around(placeNow,[10,100,1000],true)),sub('gps','📡','Lângă mine',panorame_gps(()=>root))]},
   {id:'ro',ic:'🇷🇴',n:'România',subs:[sub('buc','🏙','București',panorame_around(()=>({la:44.437,lo:26.1,n:'București'}),[12,40])),
     sub('chisinau','🏙','Chișinău',panorame_around(()=>({la:47.01,lo:28.864,n:'Chișinău'}),[12,40])),
     sub('jur','🧭','România și vecinii',panorame_feed(panorame_TPL+'-intitle:Mapillary nearcoord:350km,45.9,24.9'))]},
   {id:'orase',ic:'🌆',n:'Orașele lumii',subs:panorame_CITIES.map(([id,n,la,lo])=>sub(id,'',n,panorame_around(()=>({la,lo,n}),[12,40])))},
   {id:'teme',ic:'🏰',n:'Teme',subs:panorame_THEMES.map(([id,ic,n,w])=>sub(id,ic,n,theme(w)))},
   {id:'tari',ic:'🌍',n:'Pe țări',subs:panorame_COUNTRIES.map(([id,n,c])=>sub(id,'',n,panorame_feed('deepcategory:"'+c+'" filemime:jpeg filew:>2000')))},
   {id:'cauta',ic:'🔎',n:'Caută și surprize',subs:[sub('text','🔎','Caută',panorame_feed(q=>q?panorame_TPL+q:quality),{ph:'Loc sau subiect: Alpi, Louvre, castel…'}),
     sub('surpriza','🎲','Surpriză',panorame_feed(panorame_TPL+'-intitle:Mapillary',true)),sub('strada','🛣','O stradă oriunde',panorame_feed(panorame_TPL+'intitle:Mapillary',true))]}],
  foot:[el('small',{textContent:'Fotografii: Wikimedia Commons, fiecare cu autorul și licența ei (CC0, domeniu public, CC BY, CC BY-SA).'}),
   hub_link('Reutilizare Commons','https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia',''),
   hub_link('Poly Haven (CC0)','https://polyhaven.com/license',''),hub_link('Mapillary (CC BY-SA)','https://www.mapillary.com/','')]});
 panel('🌐 Panorame 360°',root);onStop(panorame_close)}
