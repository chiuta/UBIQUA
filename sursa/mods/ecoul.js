/* SPDX-License-Identifier: Apache-2.0
   Ecoul Stringurilor: playlisturile publice de pe Suno ale autorului, redate prin playerul oficial Suno, cu trecere
   automată la piesa următoare, versuri și vizualizare. Playerul Suno nu anunță sfârșitul piesei și nu dă acces la sunet:
   în modul Suno trecerea se face după durată, iar vizualizarea este decorativă. Cu fișierele proprii alese de pe
   dispozitiv, sfârșitul piesei și spectrul sunetului sunt cele reale. */
const ecoul_PROFIL='https://suno.com/@echo_of_the_strings';
const ecoul_CSS=`.ec-scena{position:relative;background:#07071a;color:#fff;border-radius:12px;overflow:hidden;margin:8px 0}
.ec-scena canvas{position:absolute;left:0;top:0;width:100%;height:100%}
.ec-versuri{position:relative;height:260px;overflow:auto;padding:14px;white-space:pre-line;text-align:center;line-height:1.6;font-size:1.1rem;text-shadow:0 0 6px #000,0 0 3px #000}
.ec-scena:fullscreen .ec-versuri{height:100%;box-sizing:border-box;font-size:1.8rem;padding:8vh 8vw}
.ec-lista button{width:100%;text-align:left;margin:2px 0}.ec-lista button[aria-pressed=true]{border-width:2px;border-color:#e5484d;font-weight:700}`;
const ecoul_cheie=s=>String(s).replace(/\.[a-z0-9]{2,4}$/i,'').replace(/\s*\(\d+\)$/,'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
function mod_ecoul(){start();
 if(!document.getElementById('eccss'))document.head.append(el('style',{id:'eccss',textContent:ecoul_CSS}));
 const box=el('div',{},P('se încarcă…'));panel('🎼 Ecoul Stringurilor',box);
 const get=async f=>{for(const u of['date/'+f,'https://ubiqua.fediverse.ro/date/'+f])try{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(r.ok)return await r.json()}catch(e){}return null};
 const load=async()=>{const l=await get('suno.json');
  if(!l||!l.length){box.replaceChildren(P('Lista nu s-a putut încărca.'),B('↻ Încearcă din nou',load),el('a',{className:'btn',textContent:'🌐 Deschide pe Suno',href:ecoul_PROFIL,target:'_blank',rel:'noopener noreferrer'}));return}
  const versuri=await get('suno-versuri.json')||{},mele=new Map();
  let list=l[0],cur=-1,auto=true,fx=!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches),t0=0,rest=0,pauza=false,AC=null,AN=null,raf=0;
  const sel=el('select',{}),player=el('div'),now=el('p',{role:'status'}),timp=el('small'),songs=el('ol',{className:'ec-lista'}),
   cv=el('canvas'),vers=el('div',{className:'ec-versuri',tabIndex:0}),scena=el('div',{className:'ec-scena'},cv,vers),audio=el('audio',{controls:true});
  sel.setAttribute('aria-label','Playlist');audio.style.width='100%';
  l.forEach((p,i)=>sel.append(el('option',{value:i,textContent:p.n+' ('+p.songs.length+')'})));
  const mmss=n=>Math.floor(n/60)+':'+('0'+Math.floor(n%60)).slice(-2);
  const play=i=>{const n=list.songs.length;cur=(i%n+n)%n;const s=list.songs[cur],f=mele.get(ecoul_cheie(s[1]));
   const a=document.getElementById('au');if(a&&!a.paused)a.pause();
   audio.pause();t0=Date.now();rest=0;pauza=false;bp.textContent='⏸ Oprește cronometrul';
   if(f){if(audio.dataset.u)URL.revokeObjectURL(audio.dataset.u);audio.src=audio.dataset.u=URL.createObjectURL(f);player.replaceChildren(audio);spectru();audio.play().catch(()=>{})}
   else{const fr=el('iframe',{src:'https://suno.com/embed/'+encodeURIComponent(s[0])+'?autoplay=1',title:s[1],allow:'autoplay; encrypted-media; fullscreen'});fr.style.cssText='width:100%;height:240px;border:0;border-radius:10px';player.replaceChildren(fr)}
   now.textContent=(cur+1)+'/'+n+' · '+s[1];vers.textContent=versuri[s[0]]||'(piesă fără versuri publice)';vers.scrollTop=0;
   [...songs.querySelectorAll('button')].forEach((b,k)=>b.setAttribute('aria-pressed',k===cur));
   if('mediaSession'in navigator&&window.MediaMetadata){navigator.mediaSession.metadata=new MediaMetadata({title:s[1],artist:'Ecoul Stringurilor',album:list.n});try{navigator.mediaSession.setActionHandler('nexttrack',()=>play(cur+1));navigator.mediaSession.setActionHandler('previoustrack',()=>play(cur-1))}catch(e){}}};
  /* sunetul real există numai pentru fișierele proprii */
  const spectru=()=>{try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;AC=new C();AN=AC.createAnalyser();AN.fftSize=256;AC.createMediaElementSource(audio).connect(AN);AN.connect(AC.destination)}AC.resume()}catch(e){AN=null}};
  audio.onended=()=>{if(auto)play(cur+1)};
  const tick=()=>{if(cur<0)return;const s=list.songs[cur],local=player.contains(audio),
    trec=local?audio.currentTime:(pauza?rest:rest+(Date.now()-t0)/1000),dur=local&&audio.duration?audio.duration:s[2];
   timp.textContent=dur?mmss(Math.min(trec,dur))+' / '+mmss(dur)+(auto?' · apoi piesa următoare':''):'';
   const h=vers.scrollHeight-vers.clientHeight;if(h>0&&dur&&!vers.matches(':hover'))vers.scrollTop=h*Math.max(0,Math.min(1,(trec/dur-.08)/.84));
   if(!local&&auto&&!pauza&&s[2]&&trec>s[2]+4)play(cur+1)};
  /* vizualizare: inele și particule lente, fără străfulgerări */
  const bins=new Uint8Array(128),stele=Array.from({length:90},(_,i)=>({a:i*2.39996,r:Math.sqrt((i+1)/90),v:.02+(i%7)*.006}));
  const draw=ms=>{if(!box.isConnected){cancelAnimationFrame(raf);return}raf=requestAnimationFrame(draw);
   const w=cv.clientWidth,h=cv.clientHeight;if(!w||document.hidden)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
   const g=cv.getContext('2d');g.fillStyle='rgba(7,7,26,.28)';g.fillRect(0,0,w,h);if(!fx||cur<0)return;
   const t=ms/1000,real=AN&&player.contains(audio)&&!audio.paused;if(real)AN.getByteFrequencyData(bins);
   const nivel=k=>real?bins[k%96]/255:.45+.25*Math.sin(t*(.6+k%5*.13)+k),R=Math.min(w,h)*.48,hue=(cur*47+t*6)%360;
   for(const [i,s] of stele.entries()){const n=nivel(i),a=s.a+t*s.v,r=s.r*Math.max(w,h)*.55*(1+n*.15);g.fillStyle='hsla('+(hue+i*2)%360+',90%,70%,'+(.25+n*.5)+')';g.beginPath();g.arc(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r,1+n*3,0,7);g.fill()}
   g.lineWidth=2;for(let k=0;k<4;k++){g.strokeStyle='hsla('+(hue+k*40)%360+',85%,60%,.55)';g.beginPath();for(let j=0;j<=72;j++){const a=j/72*6.2832,n=nivel(k*24+(j%72<36?j%72:72-j%72)),r=R*(.3+k*.18)*(1+n*.22*Math.sin(a*(3+k)+t*(k%2?-.7:.7)));g[j?'lineTo':'moveTo'](w/2+Math.cos(a)*r,h/2+Math.sin(a)*r)}g.stroke()}};
  const list_=()=>{cur=-1;audio.pause();player.replaceChildren();now.textContent='';timp.textContent='';vers.textContent='Alege o piesă.';
   songs.replaceChildren(...list.songs.map((s,i)=>el('li',{},B((mele.has(ecoul_cheie(s[1]))?'💾 ':'')+s[1]+(s[2]?' · '+mmss(s[2]):''),()=>play(i)))))};
  sel.onchange=()=>{list=l[sel.value];list_()};
  const bp=B('⏸ Oprește cronometrul',()=>{if(cur<0)return;if(pauza){t0=Date.now();pauza=false;bp.textContent='⏸ Oprește cronometrul'}else{rest+=(Date.now()-t0)/1000;pauza=true;bp.textContent='▶ Reia cronometrul'}});
  const ba=B('🔁 Trecere automată: da',()=>{auto=!auto;ba.textContent='🔁 Trecere automată: '+(auto?'da':'nu')}),
   bf=B('✨ Efecte: '+(fx?'da':'nu'),()=>{fx=!fx;bf.textContent='✨ Efecte: '+(fx?'da':'nu')}),
   bs=B('⛶ Versuri pe tot ecranul',()=>{if(document.fullscreenElement)document.exitFullscreen();else if(scena.requestFullscreen)scena.requestFullscreen().catch(()=>{})});
  const fisiere=el('input',{type:'file',accept:'audio/*',multiple:true});
  fisiere.onchange=()=>{for(const f of fisiere.files)mele.set(ecoul_cheie(f.name),f);list_()};
  box.replaceChildren(P('Muzica mea, compusă cu ajutorul AI. Alege o piesă; apoi urmează automat celelalte.'),el('div',{className:'bar'},sel),
   el('div',{className:'bar'},B('🌌 Fractali pe ritm',()=>fx_open(()=>cur>=0&&player.contains(audio)?audio:null,{next:()=>play(cur+1)}))),el('div',{className:'bar'},B('⏮ Anterioara',()=>play(cur<0?0:cur-1)),B('⏭ Următoarea',()=>play(cur+1)),ba,bp,bf,bs),now,player,timp,scena,
   el('details',{},el('summary',{textContent:'💾 Redare cu fișierele mele (efecte pe ritm)'}),P('Alege fișierele audio descărcate de pe Suno (numele ca titlul piesei). Rămân pe dispozitiv. Trecerea la următoarea și efectele urmează atunci sunetul real.'),fisiere),
   songs,el('a',{className:'btn',textContent:'🌐 Profilul pe Suno',href:ecoul_PROFIL,target:'_blank',rel:'noopener noreferrer'}));
  list_();const iv=setInterval(()=>{if(!box.isConnected){clearInterval(iv);audio.pause();return}tick()},1000);raf=requestAnimationFrame(draw)};
 load()}
