const podcasts_CC='RO MD US GB IE DE AT CH FR BE IT ES PT NL SE NO DK FI PL CZ SK HU BG GR HR RS SI UA TR IL RU CA MX BR AR CL CO AU NZ IN JP KR CN HK TW ID PH VN TH ZA NG KE EG SA AE'.split(' ');
const podcasts_LANG='ro en de fr es it pt nl sv pl ru ca ar fa'.split(' ');
const podcasts_KEY='ubq_podcasts';
function mod_podcasts(){
 start();
 const load=()=>{try{const v=JSON.parse(localStorage.getItem(podcasts_KEY));return v&&Array.isArray(v.r)?v:{r:[]}}catch{return{r:[]}}};
 const persist=()=>{try{localStorage.setItem(podcasts_KEY,JSON.stringify(st))}catch{}};
 const st=load();
 let here='';try{here=iso(hereCam()).toUpperCase()}catch{}
 if(here==='UK')here='GB';
 let cc=SEL?.cc||st.cc||here||'RO',lang=podcasts_LANG.includes(st.lang)?st.lang:'',req=0,radioOff;
 const names=type=>{let d;try{d=new Intl.DisplayNames(DL,{type})}catch{}return c=>{try{return d.of(c)||c}catch{return c}}};
 const cName_=names('region'),lName=names('language');
 const msg=el('p',{role:'status'}),list=el('div',{className:'podlist'}),now=el('div'),recent=el('div',{className:'bar'}),src=el('p');
 const ext=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
 const web=u=>typeof u==='string'&&/^https?:\/\//i.test(u)?u:'';
 const time=s=>{s=Math.floor(s||0);const h=s/3600|0,m=(s/60|0)%60;return(h?h+':':'')+String(m).padStart(h?2:1,'0')+':'+String(s%60).padStart(2,'0')};
 const day=d=>{const x=new Date(d);return isNaN(x)?'':x.toLocaleDateString('ro')};
 const get=async(u,type='json')=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000),referrerPolicy:'no-referrer'});if(!r.ok)throw Error('HTTP '+r.status);return type==='json'?r.json():r.text()};

 /* redare + reluare */
 const audio=el('audio',{controls:true,preload:'metadata'}),title=el('b'),state=el('small',{role:'status'});
 let ep=null,lastSave=0;
 const remember=()=>{if(!ep)return;const t=audio.currentTime;if(!(t>5))return;
  ep.s=Math.floor(t);ep.d=Number.isFinite(audio.duration)?Math.floor(audio.duration):0;
  st.r=[{...ep},...st.r.filter(x=>x.u!==ep.u)].slice(0,30);persist()};
 const forget=u=>{st.r=st.r.filter(x=>x.u!==u);persist()};
 audio.ontimeupdate=()=>{if(Date.now()-lastSave>5000){lastSave=Date.now();remember()}};
 audio.onpause=()=>{if(!audio.ended)remember();drawRecent()};
 audio.onended=()=>{if(ep){forget(ep.u);state.textContent='Episod terminat.';drawRecent()}};
 audio.onerror=()=>{state.textContent='Fișierul audio nu poate fi redat (server indisponibil sau format nesuportat).'};
 const skip=s=>()=>{if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(audio.duration,audio.currentTime+s))};
 const play=e=>{
  if(ep&&!audio.paused)remember();
  stopRadio();$('radio').hidden=true;
  radioOff?.abort();radioOff=new AbortController();au.addEventListener('play',()=>audio.pause(),{signal:radioOff.signal});
  const old=st.r.find(x=>x.u===e.u),at=old?.s||0;
  ep={u:e.u,t:e.t,p:e.p,s:at};
  title.textContent=`${e.t} — ${e.p}`;state.textContent=at?`Reiau de la ${time(at)}.`:'';
  audio.onloadedmetadata=()=>{if(at&&!(at>audio.duration-10))audio.currentTime=at};
  audio.src=e.u;
  now.replaceChildren(title,audio,el('div',{className:'bar'},B('⏪ 15 s',skip(-15)),B('⏯ Redă / pauză',()=>{audio.paused?audio.play().catch(()=>{}):audio.pause()}),B('30 s ⏩',skip(30)),B('↺ De la început',()=>{audio.currentTime=0;forget(e.u);drawRecent()})),state);
  audio.play().catch(()=>{if(ep?.u===e.u&&!audio.error)state.textContent='Apasă „Redă / pauză” pentru a porni.'});
  now.scrollIntoView({block:'nearest'})};
 function drawRecent(){recent.replaceChildren(...(st.r.length?[el('b',{textContent:'Continuă ascultarea:'}),...st.r.slice(0,6).map(x=>B(`▶ ${String(x.t).slice(0,60)} (${time(x.s)}${x.d?' / '+time(x.d):''})`,()=>play(x))),B('🗑 Șterge istoricul',()=>{st.r=[];persist();drawRecent()})]:[]))}

 /* liste: fiecare cerere nouă o anulează pe cea veche */
 const run=async(wait,fn,fail)=>{const id=++req;msg.textContent=wait;list.replaceChildren();
  try{const done=await fn();if(id===req&&list.isConnected)done()}catch{if(id===req&&list.isConnected)msg.textContent=fail}};
 const showEps=(name,eps,extra,back)=>{
  msg.textContent=eps.length?`${name}: ${eps.length} episoade`:`${name}: nu am găsit episoade cu audio.`;
  list.replaceChildren(el('div',{className:'bar'},...(back?[B('← Înapoi la listă',back)]:[]),...extra),
   ...eps.map(e=>el('article',{},B('▶ '+e.t,()=>play(e)),el('small',{textContent:[day(e.date),e.dur?time(e.dur):''].filter(Boolean).join(' · ')}))))};
 const open=(s,back)=>run('Încarc episoadele…',async()=>{
  let eps;
  if(s.apple){const j=await get(`https://itunes.apple.com/lookup?id=${encodeURIComponent(s.id)}&country=${encodeURIComponent(s.cc)}&media=podcast&entity=podcastEpisode&limit=50`);
   eps=(j.results||[]).filter(x=>x.wrapperType==='podcastEpisode'&&web(x.episodeUrl)&&x.episodeContentType!=='video').map(x=>({u:x.episodeUrl,t:String(x.trackName||'Episod'),p:s.name,date:x.releaseDate,dur:x.trackTimeMillis/1000||0}))}
  else{const j=await get('https://api.fyyd.de/0.2/podcast/episodes?count=50&podcast_id='+encodeURIComponent(s.id));
   eps=(j.data?.episodes||[]).filter(x=>web(x.enclosure)).map(x=>({u:x.enclosure,t:String(x.title||'Episod'),p:s.name,date:x.pubdate,dur:+x.duration||0}))}
  return()=>showEps(s.name,eps,web(s.page)?[ext(s.apple?'Deschide în Apple Podcasts':'Pagina pe fyyd.de',s.page)]:[],back)},'Nu am putut încărca episoadele. Încearcă din nou.');
 const showList=(head,shows)=>{const back=()=>{req++;showList(head,shows)};
  msg.textContent=shows.length?`${head}: ${shows.length} podcasturi`:`${head}: niciun rezultat. Încearcă alt termen, altă țară sau altă limbă.`;
  list.replaceChildren(...shows.map(s=>el('article',{},B('🎙 '+s.name,()=>open(s,back)),el('small',{textContent:s.by}))))};
 const fromFyyd=a=>(Array.isArray(a)?a:[]).map(x=>({id:x.id,name:String(x.title||'?'),by:[x.author,x.language&&lName(x.language)].filter(Boolean).join(' · '),page:x.url_fyyd}));
 const top=()=>{
  if(lang){src.textContent='Sursa: fyyd.de (top pe limbă, indiferent de țară).';
   return run('Încarc topul…',async()=>{const j=await get('https://api.fyyd.de/0.2/feature/podcast/hot?count=30&language='+lang),a=fromFyyd(j.data);
    return()=>{showList('Top în '+lName(lang),a);if(!a.length)msg.textContent=`fyyd.de nu are un top pentru ${lName(lang)}. Folosește căutarea sau alege „după țară” pentru topul Apple.`}},'Nu am putut încărca topul de pe fyyd.de.')}
  src.textContent='Sursa: Apple Podcasts (top pe țară).';const c=cc.toLowerCase();
  return run('Încarc topul…',async()=>{const j=await get(`https://itunes.apple.com/${c}/rss/toppodcasts/limit=30/json`),a=[].concat(j.feed?.entry||[]).map(x=>({apple:true,cc:c,id:x.id?.attributes?.['im:id'],name:String(x['im:name']?.label||'?'),by:String(x['im:artist']?.label||''),page:x.id?.label})).filter(x=>x.id);
   return()=>showList('Top '+cName_(cc),a)},'Nu am putut încărca topul Apple pentru această țară.')};
 const q=el('input',{type:'search',placeholder:'Caută podcasturi…'});
 const search=()=>{const t=q.value.trim();if(!t)return top();
  if(lang){src.textContent='Sursa: fyyd.de (căutare pe limbă).';
   return run('Caut…',async()=>{const j=await get(`https://api.fyyd.de/0.2/search/podcast?count=30&language=${lang}&term=${encodeURIComponent(t)}`);return()=>showList(`„${t}” în ${lName(lang)}`,fromFyyd(j.data))},'Căutarea pe fyyd.de nu a reușit.')}
  src.textContent='Sursa: Apple iTunes Search API (catalogul țării).';const c=cc.toLowerCase();
  return run('Caut…',async()=>{const j=await get(`https://itunes.apple.com/search?media=podcast&limit=30&country=${c}&term=${encodeURIComponent(t)}`),a=(j.results||[]).map(x=>({apple:true,cc:c,id:x.collectionId,name:String(x.collectionName||'?'),by:String(x.artistName||''),page:x.collectionViewUrl})).filter(x=>x.id);
   return()=>showList(`„${t}” · ${cName_(cc)}`,a)},'Căutarea Apple nu a reușit (limita este de circa 20 de cereri pe minut). Încearcă peste puțin.')};
 q.onkeydown=e=>{if(e.key==='Enter')search()};

 /* flux RSS propriu; merge doar dacă serverul permite CORS */
 const rss=el('input',{type:'url',placeholder:'Adresa unui flux RSS (https://…)'});
 const openRss=()=>{const u=rss.value.trim();if(!/^https:\/\//i.test(u)){msg.textContent='Introdu o adresă care începe cu https://';return}
  run('Citesc fluxul…',async()=>{const x=new DOMParser().parseFromString(await get(u,'text'),'text/xml');
   if(x.querySelector('parsererror'))throw Error('XML');
   const name=x.querySelector('channel > title')?.textContent.trim()||'Flux RSS';
   const eps=[...x.querySelectorAll('item')].slice(0,100).map(i=>{const n=i.querySelector('enclosure'),d=i.getElementsByTagName('itunes:duration')[0]?.textContent.trim()||'';
    return{u:n?.getAttribute('url')||'',type:n?.getAttribute('type')||'',t:i.querySelector('title')?.textContent.trim()||'Episod',p:name,date:i.querySelector('pubDate')?.textContent,dur:d?d.split(':').reduce((a,v)=>a*60+(+v||0),0):0}}).filter(e=>web(e.u)&&!e.type.startsWith('video'));
   src.textContent='Sursa: fluxul RSS al autorului.';
   return()=>showEps(name,eps,[],top)},'Fluxul nu poate fi citit din browser: serverul nu permite CORS, adresa e greșită sau nu este RSS.')};
 rss.onkeydown=e=>{if(e.key==='Enter')openRss()};

 const selC=el('select',{'aria-label':'Țara'},...[...new Set([cc,...podcasts_CC])].map(c=>el('option',{value:c,textContent:cName_(c)})));
 const selL=el('select',{'aria-label':'Limba'},el('option',{value:'',textContent:'Orice limbă (după țară)'}),...podcasts_LANG.map(c=>el('option',{value:c,textContent:lName(c)})));
 selC.value=cc;selL.value=lang;
 selC.onchange=()=>{cc=st.cc=selC.value;lang=st.lang=selL.value='';persist();search()};
 selL.onchange=()=>{lang=st.lang=selL.value;persist();search()};
 panel('🎙 Podcasturi',el('div',{className:'bar'},el('label',{},'Țara ',selC),el('label',{},'Limba ',selL)),
  el('div',{className:'bar'},q,B('🔎 Caută',search),B('🏆 Top',()=>{q.value='';top()})),
  recent,now,msg,list,
  el('details',{},el('summary',{textContent:'Adaugă un flux RSS'}),el('div',{className:'bar'},rss,B('Deschide fluxul',openRss))),
  src,el('p',{},'Date: ',ext('Apple Podcasts','https://podcasts.apple.com/'),' ',ext('fyyd.de','https://fyyd.de/'),' — episoadele aparțin autorilor și se redau direct de pe serverele lor.'));
 drawRecent();top();
}
