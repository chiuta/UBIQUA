/* ===== Pe telefon (cod QR) și Trimite pe TV ===== */
/* Generatorul QR de mai jos e cod propriu UBIQUA (fără biblioteci externe), după ISO/IEC 18004:
   mod octeți (UTF-8), versiunile 1–40, corecție L și M. Linkul nu pleacă nicăieri. */

/* pe versiunile 1–40: e = octeți de corecție pe bloc, b = număr de blocuri; f = codul nivelului */
const share_QRT={
 M:{f:0,e:[10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
    b:[1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49]},
 L:{f:1,e:[7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    b:[1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25]}};
const share_MASK=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>((x/3|0)+(y/2|0))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
/* numărul total de octeți dintr-un simbol de versiunea v */
function share_total(v){let r=(16*v+128)*v+64;if(v>1){const a=(v/7|0)+2;r-=(25*a-10)*a-55;if(v>6)r-=36}return r>>3}
/* Reed-Solomon în GF(256), polinomul 0x11D */
function share_mul(x,y){let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z}
function share_ecc(data,n){const g=new Array(n).fill(0),r=new Array(n).fill(0);g[n-1]=1;
 for(let i=0,root=1;i<n;i++,root=share_mul(root,2))for(let j=0;j<n;j++){g[j]=share_mul(g[j],root);if(j+1<n)g[j]^=g[j+1]}
 for(const c of data){const f=c^r.shift();r.push(0);for(let i=0;i<n;i++)r[i]^=share_mul(g[i],f)}return r}
/* penalizarea unei măști: serii, blocuri 2×2, tipare ca cele de colț, raport negru/alb */
function share_penalty(m){const n=m.length,lines=m.map(r=>r.join(''));let p=0,dark=0;
 for(let x=0;x<n;x++)lines.push(m.map(r=>r[x]).join(''));
 for(const l of lines){for(const run of l.match(/0{5,}|1{5,}/g)||[])p+=run.length-2;p+=40*(('0000'+l+'0000').match(/(?=10111010000|00001011101)/g)||[]).length}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){dark+=m[y][x];if(x&&y){const s=m[y][x]+m[y-1][x]+m[y][x-1]+m[y-1][x-1];if(s===0||s===4)p+=3}}
 return p+10*Math.floor(Math.abs(dark*20/(n*n)-10))}
/* text -> {n: latura, v: versiunea, m: matricea 0/1}; null dacă textul nu încape */
function share_qr(text,level){
 const bytes=new TextEncoder().encode(text),T=share_QRT[level],bin=(x,k)=>('000000000000000'+x.toString(2)).slice(-k);
 let v=1,cap=0;
 /* v23 e sărită: jsQR (folosit de multe cititoare web) are tabelul ei greșit și nu o poate citi */
 for(;v<=40;v++){cap=share_total(v)-T.e[v-1]*T.b[v-1];if(v!==23&&4+(v<10?8:16)+8*bytes.length<=8*cap)break}
 if(v>40)return null;
 let bits='0100'+bin(bytes.length,v<10?8:16);for(const c of bytes)bits+=bin(c,8);
 bits+='0'.repeat(Math.min(4,8*cap-bits.length));bits+='0'.repeat((8-bits.length%8)%8);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8),2));
 for(let i=0;data.length<cap;i++)data.push(i%2?17:236);
 /* blocuri și întrețesere */
 const ne=T.e[v-1],nb=T.b[v-1],total=share_total(v),nShort=nb-total%nb,len=(total/nb|0)-ne,blocks=[],out=[];
 for(let i=0,k=0;i<nb;i++){const d=data.slice(k,k+=len+(i<nShort?0:1));blocks.push({d,e:share_ecc(d,ne)})}
 for(let i=0;i<=len;i++)for(const b of blocks)if(i<b.d.length)out.push(b.d[i]);
 for(let i=0;i<ne;i++)for(const b of blocks)out.push(b.e[i]);
 /* matricea și tiparele fixe */
 const n=17+4*v,m=[],fixed=[];for(let y=0;y<n;y++){m.push(new Uint8Array(n));fixed.push(new Uint8Array(n))}
 const set=(x,y,on)=>{m[y][x]=on?1:0;fixed[y][x]=1};
 for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const[cx,cy]of[[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy,r=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&y>=0&&x<n&&y<n)set(x,y,r!==2&&r!==4)}
 if(v>1){const k=(v/7|0)+2,step=v===32?26:2*Math.ceil((4*v+4)/(2*k-2)),pos=[6];for(let p=n-7;pos.length<k;p-=step)pos.splice(1,0,p);
  pos.forEach((cx,i)=>pos.forEach((cy,j)=>{if(!i&&!j||!i&&j===k-1||i===k-1&&!j)return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(cx+dx,cy+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}))}
 const format=mask=>{const d=T.f<<3|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=(d<<10|r)^0x5412,bit=i=>(b>>>i)&1;
  for(let i=0;i<6;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i));
  for(let i=0;i<8;i++)set(n-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,n-15+i,bit(i));set(8,n-8,1)};
 format(0);
 if(v>6){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=v<<12|r;for(let i=0;i<18;i++){const on=(b>>>i)&1,a=n-11+i%3,c=i/3|0;set(a,c,on);set(c,a,on)}}
 /* datele, în zigzag de jos-dreapta */
 for(let right=n-1,i=0;right>=1;right-=2){if(right===6)right=5;for(let s=0;s<n;s++)for(let j=0;j<2;j++){const x=right-j,y=(right+1)&2?s:n-1-s;if(!fixed[y][x]&&i<out.length*8){m[y][x]=(out[i>>>3]>>>(7-(i&7)))&1;i++}}}
 /* alege masca cu penalizarea cea mai mică */
 const flip=k=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fixed[y][x]&&share_MASK[k](x,y)===0)m[y][x]^=1};
 let best=0,low=Infinity;
 for(let k=0;k<8;k++){flip(k);format(k);const p=share_penalty(m);if(p<low){low=p;best=k}flip(k)}
 flip(best);format(best);
 return{n,v,m}}
/* M cât timp pătratele rămân mari pe ecran, altfel L */
function share_code(text){const a=share_qr(text,'M');return a&&a.v<=20?a:share_qr(text,'L')||a}
function share_svg(q,px){const make=(t,a)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);return e},w=q.n+8;
 let d='';q.m.forEach((row,y)=>{for(let x=0;x<q.n;x++)if(row[x]){let k=1;while(row[x+k])k++;d+=`M${x+4} ${y+4}h${k}v1h-${k}z`;x+=k}});
 const s=make('svg',{viewBox:`0 0 ${w} ${w}`,width:px,height:px,'shape-rendering':'crispEdges',role:'img','aria-label':'Cod QR'});
 s.append(make('rect',{width:w,height:w,fill:'#fff'}),make('path',{d,fill:'#000'}));return s}

/* ----- stratul mare, pentru telefon și televizor ----- */
function share_css(){if(document.getElementById('share_css'))return;const s=document.createElement('style');s.id='share_css';
 s.textContent='.share_ov{position:fixed;top:0;left:0;width:100%;height:100%;max-width:100%;max-height:100%;margin:0;border:0;border-radius:0;padding:0;overflow:auto;background:#04070f;color:#fff;z-index:2147483646;text-align:center;cursor:auto}.share_ov::backdrop{background:#04070f}'
 +'.share_box{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2vh 4vw;box-sizing:border-box}.share_ov h2{font-size:1.8rem;margin:.2em 0;color:#fff}.share_ov p,.share_ov li{font-size:1.2rem;margin:.35em 0;max-width:46em;color:#e8ecf5}.share_ov ul{text-align:left;padding-left:1.2em}'
 +'.share_ov svg{flex:none;margin:.4em 0;border-radius:6px}.share_ov p.share_url{font-size:1rem;word-break:break-all;max-height:4.6em;overflow:auto;-webkit-user-select:all;user-select:all}.share_ov button{font-size:1.2rem;margin:5px;padding:.55em 1.2em}.share_ov button:focus{outline:4px solid #fff;outline-offset:2px}.share_ov .share_x{background:#ffb703!important;color:#111!important;font-weight:700}'
 +'.share_toast{position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483647;background:#1d2740;color:#fff;padding:12px;border-radius:10px;text-align:center;font-size:1.1rem}.tvmode .share_tv{display:none!important}';
 s.textContent+='.social{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:640px;margin:1em 0}.social a,.social button{min-width:140px;min-height:48px;display:flex;align-items:center;justify-content:center;border:1px solid #ffffff55;border-radius:999px;padding:0 18px;background:#1d2740;color:#fff;text-decoration:none;font:inherit;margin:0}.social a:focus,.social button:focus{outline:3px solid #ffb703}';
 document.head.append(s)}
let share_dlg=null,share_off=null;
function share_close(){const d=share_dlg;if(!d)return false;share_dlg=null;try{d.close()}catch{}d.remove();share_off();return true}
/* cât e deschis stratul, tastele nu ajung la ecranul din spate; Escape și Înapoi îl închid */
function share_key(e){
 if(!share_dlg||e.ctrlKey||e.metaKey||e.altKey)return false;
 const k=e.keyCode;
 if(k===27||k===8||k===4||k===461||k===10009||e.key==='Escape'||e.key==='GoBack'||e.key==='BrowserBack'){share_close();return true}
 if(k===9||k>=112&&k<=123||k===19||k===179||k===415||k===10252)return false; /* Tab, F1–F12, taste media */
 if(e.repeat&&(k===13||k===32))return true;
 const b=Array.from(share_dlg.querySelectorAll('button:not([disabled]),a[href]')),i=b.indexOf(document.activeElement);
 if(k===13||k===32)(b[i]||b[b.length-1])?.click();
 else if(k>=37&&k<=40&&b.length)b[i<0?0:(i+(k<39?-1:1)+b.length)%b.length].focus();
 return true}
/* în ecran complet, elementele noi se văd sigur numai dacă stau în elementul afișat */
function share_host(){const f=document.fullscreenElement||document.webkitFullscreenElement;
 if(!f||f===document.documentElement||f===document.body||f.classList.contains('zap'))return document.body;
 if(/^(VIDEO|AUDIO|IFRAME|IMG|CANVAS)$/.test(f.tagName)){(document.exitFullscreen||document.webkitExitFullscreen).call(document)?.catch?.(()=>{});return document.body}
 return f}
function share_open(title,...kids){share_close();share_css();
 const prev=document.activeElement,x=el('button',{textContent:'✕ Închide',className:'share_x',onclick:share_close}),
  d=el('dialog',{className:'share_ov'},el('div',{className:'share_box'},el('h2',{textContent:title}),...kids,x));
 d.setAttribute('aria-label',title);d.addEventListener('close',()=>{if(share_dlg===d)share_close()});
 for(const t of['click','mousedown','pointerdown','pointerup','touchstart','touchend','wheel'])d.addEventListener(t,e=>e.stopPropagation(),{passive:true});
 /* captură: aplicația întreabă întâi window.tvgKey, deci ne punem în fața lui; butonul Înapoi din aplicații apelează ubqBack */
 const oldKey=window.tvgKey,oldBack=window.ubqBack,key=e=>share_key(e)||!!oldKey?.(e),back=()=>share_close()||!!oldBack?.(),
  cap=e=>{if(share_key(e)){e.preventDefault();e.stopImmediatePropagation()}};
 window.tvgKey=key;window.ubqBack=back;addEventListener('keydown',cap,true);
 share_off=()=>{removeEventListener('keydown',cap,true);if(window.tvgKey===key)window.tvgKey=oldKey;if(window.ubqBack===back)window.ubqBack=oldBack;if(prev&&prev.isConnected)prev.focus?.()};
 share_dlg=d;share_host().append(d);try{d.showModal()}catch{d.setAttribute('open','')}x.focus()}
function share_say(t){share_css();const p=el('div',{className:'share_toast',textContent:t});p.setAttribute('role','status');share_host().append(p);setTimeout(()=>p.remove(),9000)}

/* ----- Distribuie pe rețele: numai linkuri obișnuite, fără scripturi sau butoane ale rețelelor ----- */
function social_open(url,titlu){let u=String(url||'');const app=appUrl();
 if(u.startsWith(app)&&/^https?:\/\/(localhost|127\.|\[::1\]|appassets\.androidplatform\.net)/.test(app))u='https://ubiqua.fediverse.ro/'+u.slice(app.length);
 if(!/^https?:\/\//.test(u)){share_open(String(titlu),el('p',{textContent:'Conținutul acesta e numai pe aparatul tău, nu are un link de distribuit.'}));return}
 const t=titlu+' · UBIQUA',e=encodeURIComponent,info=el('p',{role:'status'});
 const L=[['WhatsApp','https://wa.me/?text='+e(t+' '+u)],['Telegram','https://t.me/share/url?url='+e(u)+'&text='+e(t)],['Facebook','https://www.facebook.com/sharer/sharer.php?u='+e(u)],
  ['X','https://twitter.com/intent/tweet?url='+e(u)+'&text='+e(t)],['LinkedIn','https://www.linkedin.com/sharing/share-offsite/?url='+e(u)],['Reddit','https://www.reddit.com/submit?url='+e(u)+'&title='+e(t)],['✉ E-mail','mailto:?subject='+e(t)+'&body='+e(u)]];
 share_open('📣 '+titlu,el('div',{className:'social'},...L.map(([n,h])=>el('a',{textContent:n,href:h,target:'_blank',rel:'noopener noreferrer'})),
  el('button',{textContent:'🔗 Copiază linkul',onclick:async()=>{info.textContent=await copy(u)?'✔ Link copiat':'Selectează și copiază linkul de mai jos.'}}),
  ...(navigator.share?[el('button',{textContent:'📤 Alte aplicații (Mastodon, Signal…)',onclick:()=>navigator.share({title:t,url:u}).catch(()=>{})})]:[])),el('p',{className:'share_url',textContent:u}),info)}
/* ----- Pe telefon ----- */
function qr_show(url,titlu){
 let u=String(url||'');const app=appUrl();
 /* aplicațiile împachetate servesc pagina local: telefonul are nevoie de adresa publică */
 if(u.startsWith(app)&&/^https?:\/\/(localhost|127\.|\[::1\]|appassets\.androidplatform\.net)/.test(app))u='https://ubiqua.fediverse.ro/'+u.slice(app.length);
 try{const p=new URL(u);u=/^https?:$/.test(p.protocol)?p.href:''}catch{u=''}
 const title=String(titlu||'Pe telefon');
 if(!u){share_open(title,el('p',{textContent:'Nu există un link care să poată fi deschis pe alt dispozitiv: conținutul acesta e numai pe aparatul tău.'}));return false}
 const q=share_code(u),room=Math.min(innerWidth*.9,innerHeight*.58),w=q?q.n+8:0,k=q?Math.floor(room/w):0;
 let shown=u;try{shown=decodeURI(u)}catch{}
 const copyB=el('button',{textContent:'📋 Copiază linkul',onclick:async()=>{if(await copy(u))copyB.textContent='✓ Link copiat'}});
 share_open(title,el('p',{textContent:q?'Scanează codul cu camera telefonului.':'Linkul e prea lung pentru un cod QR.'}),
  ...(q?[share_svg(q,k>=3?k*w:Math.round(room))]:[]),el('p',{className:'share_url',textContent:shown}),
  ...(document.documentElement.classList.contains('tvmode')?[]:[copyB]));
 return!!q}

/* ----- Trimite pe TV ----- */
const share_ERR={NotFoundError:'Nu am găsit niciun televizor compatibil. Verifică să fie pornit și în aceeași rețea Wi-Fi.',
 NotSupportedError:'Browserul spune că acest flux nu poate fi trimis la televizor (format sau protocol nepotrivit).',
 InvalidStateError:'Trimiterea este dezactivată pentru acest video.',OperationError:'Există deja o fereastră de alegere a televizorului deschisă.',
 InvalidAccessError:'Browserul cere o apăsare nouă: apasă din nou „Trimite pe TV”.'};
const share_TIPS=['iPhone, iPad sau Mac: Centrul de control → „Oglindire ecran”.','Android: „Proiectare ecran” sau „Smart View” din setările rapide.',
 'Chrome sau Edge pe calculator: meniul browserului → „Proiectează” (Cast), cu toată fila.','VLC („📲 Alt player”) poate trimite multe fluxuri la un Chromecast.','„📱 Pe telefon” deschide linkul pe alt dispozitiv.'];
function share_msg(text,...more){share_open('📺 Trimite pe TV',el('p',{textContent:text}),...more)}
function share_tips(){return el('ul',{},...share_TIPS.map(t=>el('li',{textContent:t})))}
function share_pick(v,air){
 v.disableRemotePlayback=false;
 if(air){try{v.webkitShowPlaybackTargetPicker();share_close()}catch{share_msg('Nu am putut deschide lista AirPlay.',share_tips())}return}
 let p;try{p=v.remote.prompt()}catch(e){p=Promise.reject(e)}
 p.then(()=>{share_close();share_say('Trimis la televizor. Dacă rămâne negru, televizorul nu poate deschide fluxul (blocare geografică, CORS sau format).')},
  e=>{const n=e?.name;if(n!=='NotAllowedError'&&n!=='AbortError')share_msg(share_ERR[n]||'Nu am putut trimite fluxul la televizor.',share_tips())})}
/* url (opțional): adresa reală a fluxului, folosită doar dacă player-ul n-o poate spune singur */
function cast_open(v,url){
 if(document.documentElement.classList.contains('tvmode'))return share_msg('Ești deja pe televizor: redarea se vede aici.');
 const src=v&&/^(VIDEO|AUDIO)$/.test(v.tagName)?v.currentSrc||v.getAttribute('src')||'':'';
 if(!src)return share_msg('Nu se redă acum un video al aplicației care să poată fi trimis. YouTube, paginile încorporate și imaginile de cameră nu trec pe aici.',share_tips());
 const air=typeof v.webkitShowPlaybackTargetPicker==='function';
 if(!air&&!v.remote?.prompt)return share_msg('Browserul acesta nu poate trimite video la televizor dintr-o pagină web.',share_tips());
 if(/^https?:/i.test(src))return share_pick(v,air);
 /* blob: = MSE (hls.js, dash.js, timeshift) sau fișier local: televizorul nu are ce adresă să deschidă */
 const h=v._hls,own=!!(h&&h.media===v),real=own&&h.url||v._tsSrc||url||'';
 if(!/^https?:/i.test(real)||/\.(mpd|ts|flv)([?#]|$)/i.test(real)||(own||/\.m3u8/i.test(real))&&!v.canPlayType('application/vnd.apple.mpegurl'))
  return share_msg('Acest flux nu poate fi trimis: e redat în browser prin MSE (de exemplu HLS cu hls.js) sau e un fișier local, deci televizorul nu are o adresă pe care să o deschidă.',share_tips());
 /* browserul știe HLS și singur: trecem pe adresa reală, apoi o apăsare nouă deschide lista de televizoare */
 const note=el('p',{}),go=el('button',{textContent:'🔁 Pregătește fluxul pentru TV'});note.setAttribute('role','status');
 share_msg('Acum fluxul e redat prin MSE și nu poate fi trimis așa. Îl pot trece pe redarea proprie a browserului; calitatea aleasă și timeshiftul se pierd.',note,go,share_tips());
 const dlg=share_dlg;
 go.onclick=()=>{go.disabled=true;note.textContent='Se pregătește…';
  v._t=(v._t||0)+1;v._tsOn=false;if(own)h.destroy(); /* oprește hls.js și paznicii din attach() */
  v.disableRemotePlayback=false;v.setAttribute('x-webkit-airplay','allow');
  let done=false,tm=0;
  const yes=()=>end(true),no=()=>end(false);
  function end(ok){if(done)return;done=true;clearTimeout(tm);v.removeEventListener('loadedmetadata',yes);v.removeEventListener('error',no);
   if(share_dlg!==dlg)return;
   if(!ok){note.textContent='Browserul nu poate reda direct acest flux, deci nu poate fi trimis. Alege din nou postul ca să revină redarea.';return}
   note.textContent='Gata. Apasă „Alege televizorul”.';go.textContent='📺 Alege televizorul';go.disabled=false;go.onclick=()=>share_pick(v,air);go.focus()}
  tm=setTimeout(no,15000);v.addEventListener('loadedmetadata',yes);v.addEventListener('error',no);v.src=real;v.play()?.catch(()=>{})}}

/* panou propriu (opțional) */
function mod_share(){start();share_css();
 const link=appUrl()+(/^#(tv|cam|live|post|fractal)=/.test(location.hash)?location.hash:'');
 panel('📱 Telefon și TV',P('Deschide UBIQUA pe telefon cu un cod QR sau trimite la televizor video-ul care se redă în player.'),
  el('div',{className:'bar'},B('📱 Pe telefon',()=>qr_show(link,'UBIQUA pe telefon')),el('button',{textContent:'📺 Trimite pe TV',className:'share_tv',onclick:()=>cast_open($('pl').querySelector('video'))})))}
