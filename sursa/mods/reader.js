/* Cititor tip Kindle, refolosibil: reader_open(doc), reader_blocks(htmlString[,urlDeBază]), mod_reader().
   Nu descarcă singur nimic (în afară de imaginile https din articol). Setări, poziții și articole salvate: numai în localStorage.
   doc={title,by,date,source,url,license,lang,blocks:[{t:'h'|'p'|'li'|'q'|'img',x,src}]} */
const reader_KEYS={cfg:'ubq_reader_cfg',pos:'ubq_reader_pos',lib:'ubq_reader_lib'};
const reader_LIMIT={one:400000,all:2500000,count:60,pos:200};
const reader_DEF={theme:'sepia',font:'serif',size:20,line:1.6,margin:6,width:36,mode:'paged',cols:1,justify:true,hyph:true,images:true,rate:1,voice:''};
const reader_RANGE={size:[14,44,2],line:[1.2,2.2,.1],margin:[2,16,2],width:[20,64,4],rate:[.6,2,.2]};
const reader_THEMES=[['white','Alb'],['sepia','Sepia'],['eink','Gri e-ink'],['black','Negru']];
const reader_NOLIC='nemenționată (drepturile aparțin autorului sau editorului)';
const reader_RTL=/^(ar|he|iw|fa|ur|yi|ps|dv|ckb|sd|ug)(-|$)/i;
const reader_STATE={ui:null};
const reader_SKIP=new Set('SCRIPT STYLE NOSCRIPT IFRAME FRAME FRAMESET OBJECT EMBED APPLET TEMPLATE SVG MATH FORM INPUT BUTTON SELECT OPTION TEXTAREA LABEL NAV ASIDE LINK META BASE TITLE HEAD AUDIO VIDEO SOURCE TRACK CANVAS MAP AREA DIALOG'.split(' '));
const reader_BLOCK=new Set('P DIV SECTION ARTICLE MAIN HEADER FOOTER H1 H2 H3 H4 H5 H6 UL OL LI DL DT DD BLOCKQUOTE PRE FIGURE FIGCAPTION TABLE TBODY THEAD TFOOT TR CAPTION HR ADDRESS DETAILS SUMMARY CENTER'.split(' '));
/* reclame, distribuire, comentarii etc.; se elimină doar dacă blocul nu e partea mare a textului */
const reader_JUNK=/(^|[\s_-])(ad|ads|advert|advertisement|advertising|adsense|adslot|adsbygoogle|promo|sponsored|newsletter|subscribe|share|sharing|social|related|recommended|comments?|cookie|consent|popup|outbrain|taboola|banner|breadcrumbs?|editsection|noprint)($|[\s_-])/i;
const reader_TRACK=/doubleclick|feedburner|feedsportal|google-analytics|quantserve|scorecardresearch|stats\.wp\.com|\/pixel(\.gif|\.png|\?)/i;
const reader_STOP={ro:'și este sunt care pentru din că într nu mai să au fost',en:'the and of to in is was for that with this',fr:'les des est et une dans pour qui sur avec',de:'der die und das ist nicht mit ein den auch',es:'los las que y una por con del como pero',it:'che di per una con non gli della sono',pt:'que os não uma para com em do da mais',hu:'az és hogy nem egy is van meg volt'};

/* ---------- text și blocuri sigure ---------- */
function reader_url(u,secure){let s=String(u??'').trim();if(!s)return'';if(s.startsWith('//'))s='https:'+s;
 try{const x=new URL(s);return x.protocol==='https:'||!secure&&x.protocol==='http:'?x.href:''}catch{return''}}
function reader_img(n,base){
 for(const a of['width','height']){const v=n.getAttribute(a);if(v&&parseFloat(v)<=5)return''}
 const set=n.getAttribute('data-srcset')||n.getAttribute('srcset');
 for(const c of[n.getAttribute('data-src'),n.getAttribute('data-lazy-src'),n.getAttribute('data-original'),n.getAttribute('src'),set&&set.trim().split(/\s*,\s+/)[0].split(/\s+/)[0]]){
  if(!c||/^\s*data:/i.test(c))continue;
  try{const u=new URL(c.startsWith('//')?'https:'+c:c,base||undefined);if(u.protocol==='http:')u.protocol='https:';if(u.protocol==='https:'&&!reader_TRACK.test(u.href))return u.href}catch{}}
 return''}
/* HTML extern -> blocuri cu text simplu și imagini https. DOMParser produce un document inert: nimic nu se execută. */
function reader_blocks(html,base){
 if(typeof html!=='string'||!html.trim())return[];
 let root;try{root=new DOMParser().parseFromString(html.slice(0,3e6),'text/html').body}catch{return[]}
 if(!root)return[];
 const out=[],total=(root.textContent||'').length||1;
 let buf='',type='p',chars=0,lastImg='';
 const full=()=>out.length>=4000||chars>=6e5;
 const flush=()=>{const raw=buf;buf='';
  for(const part of raw.split(/\n(?:[ \u00a0]*\n)+/)){const x=part.replace(/ *\n */g,'\n').replace(/ {2,}/g,' ').trim();if(x&&!full()){out.push({t:type,x});chars+=x.length}}};
 const walk=(node,ctx)=>{for(let n=node.firstChild;n&&!full();n=n.nextSibling){
  if(n.nodeType===3){buf+=n.nodeValue.replace(/[ \t\r\n\f]+/g,' ');continue}
  if(n.nodeType!==1)continue;
  const tag=String(n.localName||n.nodeName).toUpperCase();
  if(reader_SKIP.has(tag)||n.hasAttribute('hidden')||n.getAttribute('aria-hidden')==='true'||/display\s*:\s*none|visibility\s*:\s*hidden/i.test(n.getAttribute('style')||''))continue;
  const mark=`${n.getAttribute('class')||''} ${n.getAttribute('id')||''}`;
  if(reader_JUNK.test(mark)&&(n.textContent||'').length<total*.35)continue;
  if(tag==='SUP'&&/^\s*\[[^\]]{0,8}\]\s*$/.test(n.textContent))continue;
  if(tag==='BR'){buf+='\n';continue}
  if(tag==='IMG'){const alt=(n.getAttribute('alt')||'').trim();
   if(/emoji|smiley/i.test(mark)){buf+=alt;continue}
   const src=reader_img(n,base);if(src&&src!==lastImg){flush();out.push({t:'img',src,x:alt.slice(0,300)});lastImg=src}continue}
  if(tag==='PRE'){flush();buf=n.textContent.replace(/\r/g,'');flush();continue}
  if(reader_BLOCK.has(tag)){flush();const prev=type,inside=tag==='BLOCKQUOTE'?'q':tag==='LI'?'li':ctx;
   type=/^H[1-6]$/.test(tag)?'h':inside||'p';walk(n,inside);flush();type=prev;continue}
  if((tag==='TD'||tag==='TH')&&buf.trim())buf+=' · ';
  walk(n,ctx)}};
 walk(root,'');flush();return out}
/* text lipit: paragrafe, # titlu, - listă, > citat */
function reader_textBlocks(text){
 const s=String(text||'').replace(/\r\n?/g,'\n').slice(0,6e5);
 if(/^\s*</.test(s)&&/<\/(p|div|h[1-6]|li|article|body|html)>/i.test(s))return reader_blocks(s);
 const out=[],blank=/\n[ \t]*\n/.test(s);
 for(const para of s.split(blank?/\n(?:[ \t]*\n)+/:/\n/)){
  const lines=para.split('\n').map(l=>l.trim()).filter(Boolean);if(!lines.length)continue;
  const short=lines.join('').length/lines.length<40;/* versuri, adrese: păstrează rândurile */
  let buf=[];const flush=()=>{if(buf.length){out.push({t:'p',x:buf.join(short?'\n':' ')});buf=[]}};
  for(const l of lines){const m=/^(#{1,6}|[-*•]|>)\s+(.*)$/.exec(l);if(m){flush();out.push({t:m[1][0]==='#'?'h':m[1]==='>'?'q':'li',x:m[2]})}else buf.push(l)}
  flush();if(out.length>=4000)break}
 return out}
function reader_guess(t){
 const s=String(t||'').slice(0,4000).toLowerCase(),letters=(s.match(RX_L)||[]).length;if(!letters)return'';
 for(const[l,re]of[['ar',/[\u0600-\u06ff]/g],['he',/[\u0590-\u05ff]/g],['ja',/[\u3040-\u30ff]/g],['zh',/[\u4e00-\u9fff]/g],['ko',/[\uac00-\ud7af]/g],['el',/[\u0370-\u03ff]/g],['ru',/[\u0400-\u04ff]/g]])
  if((s.match(re)||[]).length>letters*.2)return l==='ru'&&/[іїєґ]/.test(s)?'uk':l==='ar'&&/[پچژگ]/.test(s)?'fa':l;
 const words=s.split(RX_NL);let best='',top=2;
 for(const[l,w]of Object.entries(reader_STOP)){const set=new Set(w.split(' ')),n=words.filter(x=>set.has(x)).length;if(n>top){top=n;best=l}}
 return best}
/* „unități” de citit: cuvinte (220/min); pentru japoneză, chineză, thai: caractere (500/min) */
function reader_units(x){const re=/[\u3040-\u30ff\u3400-\u9fff\u0e00-\u0e7f]/g,c=(x.match(re)||[]).length;return(x.replace(re,' ').match(/\S+/g)||[]).length+c*.44}
/* bucăți scurte pentru vocea browserului (unele voci se opresc la texte lungi) */
function reader_chunks(x,max=220){
 const parts=x.match(/[^.!?…。！？\n]+(?:[.!?…。！？]+["'»”’)\]]*)?\s*|[.!?…。！？\n]+\s*/g)||[],out=[];
 let buf='',at=0,from=0;const push=()=>{if(buf.trim())out.push({x:buf.trim(),at:from});buf=''};
 for(let p of parts){
  if(buf&&buf.length+p.length>max)push();
  if(!buf)from=at;
  while(p.length>max){let c=p.lastIndexOf(' ',max);if(c<max/2)c=max;buf=p.slice(0,c);push();at+=c;p=p.slice(c);from=at}
  buf+=p;at+=p.length}
 push();return out}
function reader_segments(d){const out=[{i:-1,f:0,x:d.title}];d.blocks.forEach((b,i)=>{if(b.t==='img')return;for(const c of reader_chunks(b.x))out.push({i,f:c.at/(b.x.length||1),x:c.x})});return out}
function reader_doc(d){
 const s=(v,n=300)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n),blocks=[];
 for(const b of Array.isArray(d?.blocks)?d.blocks:[]){if(blocks.length>=4000)break;if(!b||typeof b!=='object')continue;
  if(b.t==='img'){const src=reader_url(b.src,true);if(src)blocks.push({t:'img',src,x:s(b.x)})}
  else{const x=String(b.x??'').slice(0,50000).trim();if(x)blocks.push({t:['h','li','q'].includes(b.t)?b.t:'p',x})}}
 const lang=String(d?.lang??'').trim().replace('_','-');
 return{title:s(d?.title)||'Fără titlu',by:s(d?.by),date:s(d?.date,60),source:s(d?.source),url:reader_url(d?.url),license:s(d?.license),lang:/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(lang)?lang:'',blocks}}
function reader_id(d){const s=d.url?d.url+'|'+d.title:[d.title,d.by,d.blocks.length,...d.blocks.slice(0,5).map(b=>b.x)].join('|').slice(0,2000);
 let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return'r'+(h>>>0).toString(36)+s.length.toString(36)}
function reader_date(s){if(!/^\d{4}-\d{2}-\d{2}/.test(s))return s;const t=new Date(s);return isNaN(t)?s:t.toLocaleDateString('ro-RO',{day:'numeric',month:'long',year:'numeric',...(s.length===10?{timeZone:'UTC'}:{})})}

/* ---------- stocare ---------- */
function reader_read(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
function reader_write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
function reader_cfg(){
 let s=reader_read(reader_KEYS.cfg,{});if(!s||typeof s!=='object')s={};
 const c={...reader_DEF,...(document.documentElement.classList.contains('tvmode')?{size:28}:{}),...s};
 for(const[k,[a,b]]of Object.entries(reader_RANGE))c[k]=Math.min(b,Math.max(a,Number(c[k])||reader_DEF[k]));
 if(!reader_THEMES.some(t=>t[0]===c.theme))c.theme=reader_DEF.theme;
 c.font=c.font==='sans'?'sans':'serif';c.mode=c.mode==='scroll'?'scroll':'paged';c.cols=+c.cols===2?2:1;
 return c}
function reader_positions(){const m=reader_read(reader_KEYS.pos,{});return m&&typeof m==='object'&&!Array.isArray(m)?m:{}}
function reader_setPos(id,v){const m=reader_positions();m[id]={...v,t:Date.now()};
 const ks=Object.keys(m);if(ks.length>reader_LIMIT.pos)ks.sort((a,b)=>(m[a]?.t||0)-(m[b]?.t||0)).slice(0,ks.length-reader_LIMIT.pos).forEach(k=>delete m[k]);
 reader_write(reader_KEYS.pos,m)}
function reader_library(){const v=reader_read(reader_KEYS.lib,[]);return Array.isArray(v)?v.filter(x=>x&&typeof x.id==='string'&&x.doc&&Array.isArray(x.doc.blocks)):[]}
/* nu șterge singur nimic: dacă nu mai e loc, spune */
function reader_save(doc){
 const d=reader_doc(doc),id=reader_id(d),entry={id,t:Date.now(),doc:d};
 if(!d.blocks.length)return{ok:false,why:'Nu e nimic de salvat.'};
 if(JSON.stringify(entry).length>reader_LIMIT.one)return{ok:false,why:'Articolul e prea mare pentru salvare (limita: circa 400 000 de caractere).'};
 const all=[entry,...reader_library().filter(x=>x.id!==id)];
 if(all.length>reader_LIMIT.count||JSON.stringify(all).length>reader_LIMIT.all)return{ok:false,why:'Biblioteca e plină. Șterge articole salvate și încearcă din nou.'};
 return reader_write(reader_KEYS.lib,all)?{ok:true,id}:{ok:false,why:'Browserul nu mai are spațiu de stocare.'}}
function reader_remove(id){return reader_write(reader_KEYS.lib,reader_library().filter(x=>x.id!==id))}

/* ---------- aspect ---------- */
const reader_STYLE=`
.rdr,.rdr *{box-sizing:border-box}
.rdr [hidden]{display:none!important}
.rdr{--rb:#f4ecd8;--rf:#3b2f20;--rm:#6f604b;--rl:#d6c8aa;--ra:#8a4310;position:fixed;top:0;left:0;right:0;bottom:0;width:100vw;max-width:100vw;height:100vh;height:100dvh;max-height:100vh;max-height:100dvh;margin:0;padding:0;border:0;border-radius:0;background:var(--rb);color:var(--rf);overflow:hidden;z-index:2147482000;display:flex;flex-direction:column;font-size:15px;color-scheme:light}
.rdr:not([open]){display:none}
.tvmode .rdr{font-size:20px}
.rdr[data-theme=white]{--rb:#fff;--rf:#141414;--rm:#595959;--rl:#dcdcdc;--ra:#0b57a4}
.rdr[data-theme=eink]{--rb:#d9d8d2;--rf:#161616;--rm:#454540;--rl:#aeada6;--ra:#111}
.rdr[data-theme=black]{--rb:#000;--rf:#d6d6d6;--rm:#9b9b9b;--rl:#333;--ra:#8ab8ff;color-scheme:dark}
.rdr button{background:transparent;color:var(--rf);border:1px solid var(--rl);border-radius:10px;min-width:44px;min-height:44px;margin:0;padding:4px 10px;font:inherit;flex:none;cursor:pointer}
.rdr button:hover{border-color:var(--ra)}
.rdr button.on{background:var(--rl);color:var(--rf);border-color:var(--ra)}
.rdr button.rdr-off{opacity:.35}
.rdr button:focus-visible,.rdr a:focus-visible{outline:3px solid var(--ra);outline-offset:1px}
.rdr a{color:var(--ra)}
.rdr-top{display:flex;flex:none;align-items:center;flex-wrap:wrap;gap:6px;padding:6px 8px;padding-top:6px;padding-top:max(6px,env(safe-area-inset-top));border-bottom:1px solid var(--rl)}
.rdr-title{flex:1 1 8em;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--rm)}
@media(max-width:520px){.rdr-title{order:-1;flex-basis:100%}}
.rdr-panel{display:flex;flex:0 1 auto;flex-wrap:wrap;justify-content:center;gap:8px 18px;max-height:45%;overflow:auto;padding:8px;border-bottom:1px solid var(--rl)}
.rdr-row{display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:4px}
.rdr-row>span{color:var(--rm);margin-right:2px}.rdr-row>b{min-width:2.8em;text-align:center}
.rdr-view{position:relative;flex:1 1 0;min-height:0;overflow:hidden;overscroll-behavior:contain;touch-action:pinch-zoom;outline:0}
.rdr-view:focus-visible{box-shadow:inset 0 0 0 2px var(--rl)}
.rdr-frame{position:absolute;top:14px;bottom:10px;overflow:hidden;overflow:clip}
.rdr-text{position:relative;height:100%;column-fill:auto;overflow-wrap:break-word;font-kerning:normal;text-rendering:optimizeLegibility;font-family:Literata,Bookerly,"Source Serif 4","Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Noto Serif",serif}
.rdr[data-font=sans] .rdr-text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif}
.rdr-text.rdr-hyph{-webkit-hyphens:auto;hyphens:auto}
.rdr-text.rdr-just p,.rdr-text.rdr-just li{text-align:justify}
.rdr-text p,.rdr-text li,.rdr-text blockquote{color:var(--rf);white-space:pre-line;orphans:2;widows:2}
.rdr-text p{margin:0 0 .75em}
.rdr-text h1{margin:0 0 .35em;font-size:1.75em;line-height:1.2;color:var(--rf);-webkit-hyphens:manual;hyphens:manual;break-after:avoid}
.rdr-text h2{margin:.9em 0 .45em;font-size:1.18em;line-height:1.3;break-after:avoid}
.rdr-text ul{margin:0 0 .75em;padding-inline-start:1.3em}.rdr-text li{margin:0 0 .25em}
.rdr-text blockquote{margin:0 0 .75em;padding-inline-start:.8em;border-inline-start:3px solid var(--rl);font-style:italic}
.rdr-meta{margin:0 0 1em;padding-bottom:.7em;border-bottom:1px solid var(--rl);font-size:.82em;line-height:1.45;color:var(--rm)}
.rdr-foot{margin-top:1.2em;font-size:.82em;color:var(--rm);text-align:center}
.rdr-end{display:block;height:0}
.rdr-fig{margin:0 0 .75em;break-inside:avoid;text-align:center}.rdr-fig:empty{margin:0}
.rdr-fig img{display:block;width:auto;height:auto;max-width:100%;max-height:var(--rph,70vh);margin:0 auto}
.rdr[data-theme=eink] img{filter:grayscale(1) contrast(1.1)}
.rdr[data-theme=eink] *{transition:none!important}
.rdr-text .rdr-say{background:rgba(255,190,40,.32);border-radius:4px}
.rdr[data-mode=scroll] .rdr-view{overflow-y:auto;overflow-x:hidden;touch-action:pan-y pinch-zoom}
.rdr[data-mode=scroll] .rdr-frame{position:static;overflow:visible;padding:14px 0 40px}
.rdr[data-mode=scroll] .rdr-text{height:auto}
.rdr-bottom{flex:none;padding:0 8px;padding-bottom:4px;padding-bottom:max(4px,env(safe-area-inset-bottom));border-top:1px solid var(--rl)}
.rdr-bar{height:3px;margin:0 -8px;background:var(--rl)}.rdr-bar>i{display:block;width:0;height:100%;background:var(--ra)}
.rdr-nav{display:flex;align-items:center;gap:8px;padding:4px 0}
/* un singur rând: o bară care își schimbă înălțimea ar repagina la nesfârșit */
.rdr-prog{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;font-size:.85em;color:var(--rm);font-variant-numeric:tabular-nums}
.rdr-src{max-height:4.2em;overflow:auto;padding-bottom:2px;font-size:.78em;line-height:1.35;text-align:center;color:var(--rm);overflow-wrap:anywhere}
.rdr-src a{display:inline-block;padding:2px 6px}
.rdr-status{position:absolute;left:50%;bottom:110px;transform:translateX(-50%);width:max-content;max-width:90%;padding:8px 14px;border-radius:10px;background:var(--rf);color:var(--rb);text-align:center;pointer-events:none;z-index:2}
.rdr-status:empty{display:none}
.rdr-imm .rdr-top,.rdr-imm .rdr-panel,.rdr-imm .rdr-nav{display:none}
.rdr-imm .rdr-src{max-height:2.8em}
.rdr-card{border:1px solid #8884;border-radius:12px;padding:10px;margin:8px 0;overflow-wrap:anywhere}.rdr-card small{display:block;margin-top:4px}`;
function reader_css(){if(!document.getElementById('reader-css'))document.head.append(el('style',{id:'reader-css',textContent:reader_STYLE}))}
/* textul articolelor nu trebuie trecut prin traducerea automată a interfeței (observatorul din aplicație sare peste _tr) */
function reader_keep(n){if(n.nodeType===3){n._tr=n.nodeValue;return}for(const c of n.childNodes||[])reader_keep(c)}
function reader_near(all,cur,dx,dy){const a=cur.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bs=1e18;
 for(const n of all){if(n===cur)continue;const b=n.getBoundingClientRect(),x=b.left+b.width/2-ax,y=b.top+b.height/2-ay,main=x*dx+y*dy;if(main<4)continue;
  const gap=dx?Math.max(0,b.top-a.bottom,a.top-b.bottom):Math.max(0,b.left-a.right,a.left-b.right),sc=main+gap*5+Math.abs(x*dy+y*dx)*.3;if(sc<bs){bs=sc;best=n}}
 return best}

/* tastele se prind în faza de captură: cât e deschis cititorul, restul aplicației nu le primește */
if(typeof addEventListener==='function')addEventListener('keydown',e=>{const u=reader_STATE.ui;if(!u)return;e.stopImmediatePropagation();if(u.key(e))e.preventDefault()},true);

/* ---------- cititorul ---------- */
function reader_open(doc,onClose){
 const d=reader_doc(doc),id=reader_id(d),cfg=reader_cfg();
 const prev=reader_STATE.ui?reader_STATE.ui.prev:document.activeElement;
 reader_STATE.ui?.close(true);
 reader_css();
 const lang=d.lang||reader_guess(d.title+' '+d.blocks.slice(0,40).map(b=>b.t==='img'?'':b.x).join(' '))||(typeof UL==='string'?UL:'ro');
 const rtl=reader_RTL.test(lang),paged=()=>cfg.mode==='paged'&&!rtl;/* dreapta-la-stânga: numai derulare */
 const synth=window.speechSynthesis&&window.SpeechSynthesisUtterance?window.speechSynthesis:null;
 const btn=(t,label,fn)=>el('button',{type:'button',textContent:t,title:label,'aria-label':label,onclick:fn});
 const ext=(t,href)=>el('a',{textContent:t,href,target:'_blank',rel:'noopener noreferrer'});
 const line=t=>el('div',{textContent:t,lang:'ro'});
 const units=d.blocks.map(b=>b.t==='img'?0:reader_units(b.x)),total=units.reduce((a,b)=>a+b,0);
 const source=d.source||'nemenționată',by=d.by||'nemenționat',license=d.license||reader_NOLIC;

 /* conținutul */
 const h1=el('h1',{textContent:d.title,dir:'auto'});
 const meta=el('div',{className:'rdr-meta'},h1,line(`Autor: ${by}`+(d.date?` · ${reader_date(d.date)}`:'')),line(`Sursă: ${source}`),line(`Licență: ${license}`));
 if(total)meta.append(line(`Timp de citire: ~${Math.max(1,Math.round(total/220))} min`));
 if(d.url)meta.append(el('div',{},ext('Deschide originalul ↗',d.url)));
 const text=el('div',{className:'rdr-text',lang},meta);
 if(rtl)text.dir='rtl';
 const items=[],figs=[];let ul=null;
 for(const b of d.blocks){
  const n=b.t==='img'?el('div',{className:'rdr-fig'}):el(b.t==='h'?'h2':b.t==='li'?'li':b.t==='q'?'blockquote':'p',{textContent:b.x,dir:'auto'});
  if(b.t==='img')figs.push([n,b]);
  if(b.t==='li'){if(!ul)text.append(ul=el('ul'));ul.append(n)}else{ul=null;text.append(n)}
  items.push(n)}
 if(!items.length)text.append(el('p',{textContent:'Nu există text pentru acest articol. Deschide originalul.'}));
 const end=el('span',{className:'rdr-end'});
 text.append(el('div',{className:'rdr-foot'},line('— sfârșit —'),el('div',{},`Sursă: ${source} · Autor: ${by} `,d.url?ext('Original ↗',d.url):''),end));

 /* comenzi */
 const status=el('div',{className:'rdr-status',role:'status'});
 const bClose=btn('✕','Închide cititorul',()=>close()),bLook=btn('Aa','Setări de aspect',()=>settings());
 const bSay=btn('🔊','Citește cu voce tare',()=>sayToggle()),bStop=btn('⏹','Oprește vocea',()=>sayStop()),bSave=btn('💾','Salvează pentru citire offline',()=>keep());
 bSay.hidden=!synth;bStop.hidden=true;
 const ttl=el('div',{className:'rdr-title',textContent:d.title});
 const top=el('div',{className:'rdr-top'},bClose,ttl,btn('A−','Text mai mic',()=>bump('size',-1)),btn('A+','Text mai mare',()=>bump('size',1)),bLook,bSay,bStop,bSave);
 const marks=[];
 const row=(label,...k)=>el('div',{className:'rdr-row'},el('span',{textContent:label}),...k);
 const press=(b,on)=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))};
 const pick=(k,v,t)=>{const b=btn(t,t,()=>{cfg[k]=v;apply();if(v==='paged'&&rtl)toast('Pentru scrierea de la dreapta la stânga rămâne derularea.')});marks.push(()=>press(b,k==='mode'?(v==='paged')===paged():cfg[k]===v));return b};
 const flag=(k,t)=>{const b=btn(t,t,()=>{cfg[k]=!cfg[k];apply()});marks.push(()=>press(b,!!cfg[k]));return b};
 const range=(k,label,fmt)=>{const v=el('b');marks.push(()=>{v.textContent=fmt(cfg[k])});return row(label,btn('−',label+': mai puțin',()=>bump(k,-1)),v,btn('+',label+': mai mult',()=>bump(k,1)))};
 const bVoice=btn('implicită','Alege vocea',()=>nextVoice());
 const box=el('div',{className:'rdr-panel',hidden:true},
  row('Temă',...reader_THEMES.map(([v,t])=>pick('theme',v,t))),
  row('Font',pick('font','serif','Serif'),pick('font','sans','Sans')),
  range('size','Mărime',v=>v),range('line','Interlinie',v=>v.toFixed(1)),range('margin','Margini',v=>v+'%'),range('width','Lățime',v=>v),
  row('Citire',pick('mode','paged','Pagini'),pick('mode','scroll','Derulare'),pick('cols',1,'1 coloană'),pick('cols',2,'2 coloane')),
  row('Text',flag('justify','Aliniat stânga-dreapta'),flag('hyph','Silabe'),flag('images','Imagini')));
 if(synth)box.append(row('Voce',bVoice),range('rate','Viteza vocii',v=>v.toFixed(1)+'×'));
 const bPrev=btn('◀','Pagina anterioară',()=>turn(-1)),bNext=btn('▶','Pagina următoare',()=>turn(1));
 const prog=el('div',{className:'rdr-prog'}),fill=el('i');
 const src=el('div',{className:'rdr-src'},`Sursă: ${source} · Autor: ${by} · Licență: ${license} · `,d.url?ext('Original ↗',d.url):'fără link original');
 const bottom=el('div',{className:'rdr-bottom'},el('div',{className:'rdr-bar'},fill),el('div',{className:'rdr-nav'},bPrev,prog,bNext),src);
 const frame=el('div',{className:'rdr-frame'},text);
 const view=el('div',{className:'rdr-view',tabIndex:0,role:'group','aria-label':'Text. Săgețile stânga și dreapta schimbă pagina.'},frame);
 const dlg=el('dialog',{className:'rdr','aria-label':'Cititor: '+d.title},top,box,view,bottom,status);
 reader_keep(text);reader_keep(ttl);reader_keep(src);

 /* paginare pe coloane CSS */
 let alive=true,page=0,pages=1,colW=0,gap=0,cols=1,pos={i:-1,f:0},pending=0,scrollT=0,toastT=0;
 const toast=m=>{clearTimeout(toastT);status.textContent=m;toastT=setTimeout(()=>{status.textContent=''},5000)};
 const pageOf=n=>Math.floor(Math.floor((n.offsetLeft+1)/(colW+gap||1))/cols);
 const spanOf=i=>{const s=pageOf(items[i]),n=i+1<items.length?pageOf(items[i+1]):pages-1;return[s,Math.max(1,n-s+1)]};
 const pageAt=(i,f)=>{if(i<0||!items[i])return 0;const[s,span]=spanOf(i);return s+Math.floor(f*span+1e-6)};
 const setPage=p=>{page=Math.min(pages-1,Math.max(0,p));text.style.transform=`translateX(${-page*cols*(colW+gap)}px)`};
 const anchor=()=>{
  if(!items.length)return{i:-1,f:0};
  if(paged()){
   if(!page)return{i:-1,f:0};
   let i=items.findIndex(n=>pageOf(n)>=page);
   if(i<0)i=items.length-1;else if(pageOf(items[i])>page&&i)i--;
   const[s,span]=spanOf(i);return{i,f:page>s?Math.min(.999,(page-s)/span):0}}
  const y=view.scrollTop-text.offsetTop;
  if(y<=items[0].offsetTop)return{i:-1,f:0};
  let i=items.findIndex(n=>n.offsetTop+n.offsetHeight>y+1);if(i<0)i=items.length-1;
  return{i,f:Math.min(.999,Math.max(0,(y-items[i].offsetTop)/(items[i].offsetHeight||1)))}};
 const update=()=>{
  const max=view.scrollHeight-view.clientHeight;
  const pct=paged()?Math.round((page+1)/pages*100):max>0?Math.min(100,Math.round(view.scrollTop/max*100)):100;
  const done=pos.i<0?0:units.slice(0,pos.i).reduce((a,b)=>a+b,0)+(units[pos.i]||0)*pos.f;
  const min=pct>=100?0:Math.max(1,Math.round((total-done)/220));
  prog.textContent=`${pct}%${paged()?` · pag. ${page+1} din ${pages}`:''} · ${min?`~${min} min rămase`:'sfârșit'}`;
  fill.style.width=pct+'%';
  const first=paged()?!page:view.scrollTop<=0,last=paged()?page>=pages-1:pct>=100;
  bPrev.classList.toggle('rdr-off',first);bNext.classList.toggle('rdr-off',last);
  return pct};
 const remember=()=>{const p=update();reader_setPos(id,{b:pos.i,f:pos.f,p})};
 const layout=()=>{
  if(!alive)return;clearTimeout(pending);pending=0;
  const vw=view.clientWidth||innerWidth,pad=Math.round(vw*cfg.margin/100),measure=Math.round(cfg.width*cfg.size);
  view.scrollLeft=0;frame.scrollLeft=0;
  if(paged()){
   gap=Math.max(24,Math.round(cfg.size*2.5));
   cols=cfg.cols===2&&vw-2*pad>=28*cfg.size+gap?2:1;
   const w=Math.min(Math.max(160,vw-2*pad),cols*measure+(cols-1)*gap);
   colW=Math.floor((w-(cols-1)*gap)/cols);
   const fw=cols*colW+(cols-1)*gap;
   Object.assign(frame.style,{width:fw+'px',left:Math.max(0,Math.round((vw-fw)/2))+'px',marginLeft:'',marginRight:''});
   Object.assign(text.style,{columnWidth:colW+'px',columnGap:gap+'px'});
   text.style.setProperty('--rph',Math.max(80,Math.floor(frame.clientHeight*.85))+'px');
   view.scrollTop=0;
   pages=pageOf(end)+1;
   setPage(pageAt(pos.i,pos.f));
  }else{
   Object.assign(frame.style,{width:Math.min(Math.max(160,vw-2*pad),measure)+'px',left:'',marginLeft:'auto',marginRight:'auto'});
   Object.assign(text.style,{columnWidth:'',columnGap:'',transform:''});
   text.style.setProperty('--rph','70vh');
   pages=1;page=0;
   view.scrollTop=pos.i<0||!items[pos.i]?0:text.offsetTop+items[pos.i].offsetTop+pos.f*items[pos.i].offsetHeight}
  update()};
 const soon=()=>{clearTimeout(pending);pending=setTimeout(layout,120)};
 const picture=(n,b)=>{const img=el('img',{referrerPolicy:'no-referrer',decoding:'async',alt:b.x||'',src:b.src});
  img.addEventListener('load',soon);img.addEventListener('error',()=>{n.dataset.bad='1';n.replaceChildren();soon()});return img};
 const apply=(store_=true)=>{
  dlg.dataset.theme=cfg.theme;dlg.dataset.font=cfg.font;dlg.dataset.mode=paged()?'paged':'scroll';
  text.style.fontSize=cfg.size+'px';text.style.lineHeight=String(cfg.line);
  text.classList.toggle('rdr-just',!!cfg.justify);text.classList.toggle('rdr-hyph',!!cfg.hyph);
  for(const[n,b]of figs){if(!cfg.images)n.replaceChildren();else if(!n.firstChild&&!n.dataset.bad)n.append(picture(n,b))}
  marks.forEach(f=>f());
  if(store_)reader_write(reader_KEYS.cfg,cfg);
  layout()};
 const bump=(k,dir)=>{const[a,b,s]=reader_RANGE[k];cfg[k]=Math.round(Math.min(b,Math.max(a,cfg[k]+dir*s))*10)/10;apply();if(k==='rate')restart()};
 const turn=dir=>{
  if(!paged()){view.scrollBy({top:dir*Math.round(view.clientHeight*.85),behavior:cfg.theme==='eink'?'auto':'smooth'});return}
  const n=Math.min(pages-1,Math.max(0,page+dir));
  if(n===page){if(dir>0)toast('Sfârșitul articolului.');return}
  setPage(n);pos=anchor();remember()};
 const edge=last=>{if(paged()){setPage(last?pages-1:0);pos=anchor();remember()}else view.scrollTop=last?view.scrollHeight:0};
 const immersive=on=>{const v=on??!dlg.classList.contains('rdr-imm');dlg.classList.toggle('rdr-imm',v);if(v){box.hidden=true;bLook.classList.remove('on');view.focus({preventScroll:true})}soon()};
 const settings=on=>{const v=on??box.hidden;box.hidden=!v;bLook.classList.toggle('on',v);bLook.setAttribute('aria-expanded',String(v));
  if(v){dlg.classList.remove('rdr-imm');voiceLabel()}else if(box.contains(document.activeElement))bLook.focus();soon()};

 /* citire cu voce: pe bucăți din fiecare paragraf */
 let segs=[],j=0,saying='',gen=0,utter=null,lit=null;
 const voices=()=>{const l=lang.slice(0,2).toLowerCase();return(synth?.getVoices()||[]).filter(v=>String(v.lang).toLowerCase().startsWith(l)).sort((a,b)=>(b.localService===true)-(a.localService===true))};
 const voice=()=>{const l=voices();return l.find(v=>v.name===cfg.voice)||l[0]||null};
 const voiceLabel=()=>{const v=voice();bVoice.textContent=v?v.name+(v.localService===false?' (online)':''):'implicită'};
 const sayUI=()=>{const t=saying==='play'?'Pauză':saying?'Continuă citirea cu voce':'Citește cu voce tare';bSay.textContent=saying==='play'?'⏸':'🔊';bSay.title=t;bSay.setAttribute('aria-label',t);bStop.hidden=!saying};
 const light=n=>{lit?.classList.remove('rdr-say');lit=n;lit?.classList.add('rdr-say')};
 const follow=(i,f)=>{
  if(paged()){const p=pageAt(i,f);if(p!==page){setPage(p);pos=anchor();remember()}return}
  const n=i<0?h1:items[i],y=text.offsetTop+n.offsetTop+f*n.offsetHeight;
  if(y<view.scrollTop||y>view.scrollTop+view.clientHeight*.7)view.scrollTo({top:Math.max(0,y-view.clientHeight*.25),behavior:'smooth'})};
 const speak=()=>{
  const s=segs[j];if(!s){sayStop();toast('Citirea s-a încheiat.');return}
  const g=++gen,u=utter=new SpeechSynthesisUtterance(s.x),v=voice();
  u.lang=v?v.lang:lang;u.rate=cfg.rate;if(v)u.voice=v;
  u.onend=()=>{if(g===gen&&saying==='play'){j++;speak()}};
  u.onerror=e=>{if(g!==gen||utter!==u)return;if(e.error==='interrupted'||e.error==='canceled'){saying='pause';sayUI();return}sayStop();toast('Vocea nu poate citi acum acest text.')};
  light(s.i<0?h1:items[s.i]);follow(s.i,s.f);synth.resume?.();synth.speak(u)};
 const sayPlay=()=>{
  if(!synth||saying==='play')return;
  if(!saying){segs=reader_segments(d);let k=-1;segs.forEach((s,n)=>{if(s.i===pos.i&&s.f<=pos.f+.001)k=n});if(k<0)k=segs.findIndex(s=>s.i>=pos.i);j=Math.max(0,k)}
  saying='play';gen++;synth.cancel();sayUI();
  const v=voice();
  if(v&&v.localService===false)toast('Voce online: textul citit este trimis furnizorului vocii.');
  else if(!v&&synth.getVoices().length)toast(`Nu am găsit o voce pentru limba „${lang}” pe acest dispozitiv.`);
  speak()};
 const sayPause=()=>{if(saying!=='play')return;saying='pause';gen++;synth.cancel();sayUI()};
 const sayStop=()=>{if(!saying)return;saying='';gen++;synth.cancel();light(null);sayUI()};
 const sayToggle=()=>saying==='play'?sayPause():sayPlay();
 const restart=()=>{if(saying==='play'){gen++;synth.cancel();speak()}};
 const nextVoice=()=>{const l=voices();if(!l.length){toast(`Nu există voci pentru limba „${lang}” pe acest dispozitiv.`);return}
  cfg.voice=l[(l.indexOf(voice())+1)%l.length].name;reader_write(reader_KEYS.cfg,cfg);voiceLabel();restart()};

 /* salvare */
 const saved=()=>{const has=reader_library().some(x=>x.id===id);bSave.textContent=has?'✓ Salvat':'💾';bSave.classList.toggle('on',has);return has};
 const keep=()=>{if(saved()){toast('Deja salvat. Îl poți șterge din Cititor → Biblioteca mea.');return}
  const r=reader_save(d);toast(r.ok?'Salvat pentru citire offline'+(figs.length?' (imaginile au nevoie de internet).':'.'):r.why);saved()};

 /* atingere, mouse, rotiță */
 let tx=null,ty=0,swiped=false,wheelAt=0;
 view.addEventListener('touchstart',e=>{swiped=false;if(e.touches.length!==1){tx=null;return}tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
 view.addEventListener('touchend',e=>{if(tx===null)return;const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;tx=null;
  if(paged()&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){swiped=true;turn(dx<0?1:-1)}},{passive:true});
 view.addEventListener('click',e=>{if(swiped){swiped=false;return}if(e.target.closest?.('a,button')||String(window.getSelection?.()||''))return;
  const r=view.getBoundingClientRect(),x=(e.clientX-r.left)/(r.width||1);
  if(paged()&&x<.28)turn(-1);else if(paged()&&x>.72)turn(1);else immersive()});
 view.addEventListener('wheel',e=>{if(!paged()||e.ctrlKey)return;e.preventDefault();const v=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;
  if(Math.abs(v)<8||Date.now()-wheelAt<350)return;wheelAt=Date.now();turn(v>0?1:-1)},{passive:false});
 view.addEventListener('scroll',()=>{if(paged()){if(view.scrollLeft||view.scrollTop){view.scrollLeft=0;view.scrollTop=0}return}
  if(pending)return;clearTimeout(scrollT);scrollT=setTimeout(()=>{scrollT=0;if(!alive||pending)return;pos=anchor();remember()},150)},{passive:true});
 frame.addEventListener('scroll',()=>{if(frame.scrollLeft||frame.scrollTop){frame.scrollLeft=0;frame.scrollTop=0}},{passive:true});
 text.addEventListener('focusin',e=>{if(!paged())return;view.scrollLeft=0;frame.scrollLeft=0;const p=pageOf(e.target);if(p!==page){setPage(p);pos=anchor();remember()}});

 /* taste și telecomandă */
 const list=z=>[...z.querySelectorAll('button,a[href]')].filter(n=>n.getClientRects().length);
 const focus=n=>n?.focus({preventScroll:n===view});
 const back=()=>{if(!box.hidden){settings(false);bLook.focus()}else close()};
 const move=(zone,cur,dx,dy)=>{
  if(zone===top){const l=list(top);if(dx)focus(l[l.indexOf(cur)+dx]);else if(dy>0)focus(box.hidden?view:list(box)[0]);return}
  if(zone===box){const n=reader_near(list(box),cur,dx,dy);if(n)focus(n);else if(dy<0)focus(bLook);else if(dy>0)focus(view);return}
  const l=list(bottom),link=l.find(n=>src.contains(n));
  if(dx)focus(l[l.indexOf(cur)+dx]);else if(dy<0)focus(src.contains(cur)?bNext:view);else focus(link)};
 const key=e=>{
  const k=e.keyCode,ch=e.key;
  if(k===27||k===8||k===10009||k===461){back();return true}
  if(e.ctrlKey||e.metaKey||e.altKey)return false;
  if(k===179||k===10252){sayToggle();return true}if(k===415){sayPlay();return true}if(k===19){sayPause();return true}if(k===413){sayStop();return true}
  if(k===34||k===427||k===417){turn(1);return true}if(k===33||k===428||k===412){turn(-1);return true}
  if(ch==='+'||ch==='='){bump('size',1);return true}if(ch==='-'){bump('size',-1);return true}
  const cur=document.activeElement,zone=[top,box,bottom].find(z=>z.contains(cur))||view,v={37:[-1,0],38:[0,-1],39:[1,0],40:[0,1]}[k];
  if(zone!==view){if(!v)return false;move(zone,cur,v[0],v[1]);return true}
  if((k===13||k===32)&&cur!==view&&cur?.matches?.('a,button'))return false;/* link din text */
  if(k===13){immersive(false);focus(bClose);return true}
  if(k===32){turn(e.shiftKey?-1:1);return true}
  if(k===36){edge(false);return true}if(k===35){edge(true);return true}
  if(!v)return false;
  const[dx,dy]=v;
  if(dx){turn(dx);return true}
  if(!paged()&&(dy<0?view.scrollTop>0:view.scrollTop<view.scrollHeight-view.clientHeight-2)){view.scrollBy({top:dy*90});return true}
  immersive(false);focus(dy<0?bClose:bNext);return true};

 /* deschidere și închidere */
 const root=document.documentElement,overflow=root.style.overflow;
 let lock=null;
 const wake=()=>{navigator.wakeLock?.request('screen').then(l=>{if(alive)lock=l;else l.release()}).catch(()=>{})};
 const vis=()=>{if(document.visibilityState==='visible')wake()};
 const before={tvgKey:window.tvgKey,cineKey:window.cineKey,ubqBack:window.ubqBack,ubqKey:window.ubqKey};
 /* puntea pentru televizoare/APK apelează ubqBack/ubqKey; ghidul TV și modul cinema tac cât citești */
 const mine={tvgKey:()=>false,cineKey:()=>false,ubqBack:()=>{back();return true},
  ubqKey:k=>{if(!key({keyCode:k,key:''})&&k===13&&dlg.contains(document.activeElement))document.activeElement.click();return true}};
 let ro=null;
 function close(silent){
  if(!alive)return;
  if(scrollT&&dlg.open){clearTimeout(scrollT);pos=anchor();remember()}
  sayStop();alive=false;clearTimeout(pending);clearTimeout(scrollT);clearTimeout(toastT);
  ro?.disconnect();removeEventListener('resize',soon);document.removeEventListener('visibilitychange',vis);synth?.removeEventListener?.('voiceschanged',voiceLabel);
  lock?.release().catch(()=>{});
  for(const k in mine)if(window[k]===mine[k])window[k]=before[k];
  if(reader_STATE.ui===ui)reader_STATE.ui=null;
  if(dlg.open)try{dlg.close()}catch{}
  dlg.remove();root.style.overflow=overflow;
  if(!silent){try{prev?.focus?.({preventScroll:true})}catch{}onClose?.()}}
 const ui={key,close,prev};
 dlg.addEventListener('close',()=>close());
 dlg.addEventListener('cancel',e=>{e.preventDefault();back()});
 document.body.append(dlg);try{dlg.showModal()}catch{dlg.setAttribute('open','')}
 root.style.overflow='hidden';
 Object.assign(window,mine);reader_STATE.ui=ui;
 addEventListener('resize',soon);document.addEventListener('visibilitychange',vis);synth?.addEventListener?.('voiceschanged',voiceLabel);
 const last=reader_positions()[id];
 if(last&&last.p<100&&Number.isInteger(last.b)&&items.length)pos={i:Math.min(last.b,items.length-1),f:Math.min(.999,Math.max(0,+last.f||0))};
 saved();apply(false);voiceLabel();focus(view);wake();
 if(items.length&&update()>=100)remember();/* încape tot pe ecran: contează ca citit */
 if(typeof ResizeObserver==='function'){ro=new ResizeObserver(soon);ro.observe(view)}
 if(pos.i>=0)toast('Continui de unde ai rămas.');
}

/* ---------- modulul: biblioteca și textul lipit ---------- */
function mod_reader(){
 start();reader_css();
 const st=P('');st.setAttribute('role','status');
 const title=el('input',{type:'text',placeholder:'Titlu (opțional)',maxLength:200});
 const link=el('input',{type:'url',placeholder:'Linkul original (opțional)'});
 const area=el('textarea',{rows:8,placeholder:'Lipește aici textul pe care vrei să-l citești…'});
 const list=el('div'),openers=new Map();
 const made=()=>{const blocks=reader_textBlocks(area.value);
  if(!blocks.length){st.textContent='Lipește mai întâi un text.';area.focus();return null}
  st.textContent='';
  const head=blocks.find(b=>b.t!=='img')?.x||'Text lipit';
  return{title:title.value.trim()||head.split('\n')[0].slice(0,80),by:'',date:'',source:'Text lipit de tine',url:link.value.trim(),license:'',lang:reader_guess(area.value),blocks}};
 const card=(x,p)=>{const d=reader_doc(x.doc);
  const del=B('🗑 Șterge',()=>{if(del.dataset.sure){reader_remove(x.id);draw();(list.querySelector('button')||title).focus();return}
   del.dataset.sure='1';del.textContent='Sigur? Apasă din nou';setTimeout(()=>{delete del.dataset.sure;del.textContent='🗑 Șterge'},4000)});
  const head=el('b',{textContent:d.title}),info=el('small',{textContent:[d.source||'sursă nemenționată',d.by||'autor nemenționat',reader_date(d.date),'licență: '+(d.license||'nemenționată'),p?`citit ${p}%`:'necitit'].filter(Boolean).join(' · ')});
  reader_keep(head);reader_keep(info);
  /* după închidere, focusul revine pe același articol (contează la telecomandă) */
  const go=B(p&&p<100?'📖 Continuă':'📖 Citește',()=>reader_open(x.doc,()=>{draw();openers.get(x.id)?.focus()}));openers.set(x.id,go);
  return el('div',{className:'rdr-card'},head,info,el('div',{className:'bar'},go,
   d.url?el('a',{className:'btn',textContent:'Original ↗',href:d.url,target:'_blank',rel:'noopener noreferrer'}):'',del))};
 const draw=()=>{const lib=reader_library(),pos=reader_positions();
  list.replaceChildren(...(lib.length?lib.map(x=>card(x,pos[x.id]?.p)):[P('Nu ai încă articole salvate. Salvează unul din cititor cu butonul 💾.')]))};
 panel('📖 Cititor',P('Citește ca pe un e-reader: pagini sau derulare, teme (inclusiv gri e-ink), mărime reglabilă, citire cu voce. Lipește un text sau deschide un articol salvat.'),
  title,link,area,
  el('div',{className:'bar'},B('📖 Citește',()=>{const d=made();if(d)reader_open(d,draw)}),
   B('💾 Salvează',()=>{const d=made();if(!d)return;const r=reader_save(d);st.textContent=r.ok?'Salvat în bibliotecă.':r.why;draw()}),
   B('Golește',()=>{area.value=title.value=link.value='';st.textContent='';area.focus()})),
  st,el('h3',{textContent:'📚 Biblioteca mea'}),list,
  P('Textele și articolele salvate rămân doar în acest browser. Vocea este cea a dispozitivului; unele voci sunt online și primesc textul citit.'));
 draw()}
