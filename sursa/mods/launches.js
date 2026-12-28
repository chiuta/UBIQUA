/* 🚀 Lansări spațiale viitoare: Launch Library 2 (The Space Devs), fără cheie, max. 15 cereri/oră */
const launches_API='https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=20&mode=detailed&hide_recent_previous=true&format=json';
const launches_KEY='fsl_ll2',launches_TTL=9e5,launches_GAP=3e5;
const launches_ST={1:'Confirmată',2:'Dată neconfirmată',3:'Reușită',4:'Eșec',5:'Amânată (în așteptare)',6:'În zbor',7:'Eșec parțial',8:'În curs de confirmare',9:'Încărcătură eliberată'};
function launches_slim(j){
 const s=v=>typeof v==='string'?v:'',url=u=>/^https:\/\//i.test(s(u))?u:'';
 const links=a=>(Array.isArray(a)?a:[]).filter(v=>v&&url(v.url)).sort((a,b)=>(a.priority??99)-(b.priority??99)).map(v=>({u:v.url,t:s(v.title),p:s(v.publisher||v.source),of:/^official/i.test(s(v.type?.name??v.type))}));
 return j.results.filter(r=>r&&Number.isFinite(Date.parse(r.net))).map(r=>{const la=parseFloat(r.pad?.latitude),lo=parseFloat(r.pad?.longitude),v=links(r.vid_urls?.length?r.vid_urls:r.mission?.vid_urls),of=v.filter(x=>x.of);
  return{id:s(r.id),n:s(r.name),t:Date.parse(r.net),pr:r.net_precision?.id??null,st:r.status?.id??0,sn:s(r.status?.name),ag:s(r.launch_service_provider?.name),pad:s(r.pad?.name),loc:s(r.pad?.location?.name),
   la:Math.abs(la)<=90&&Math.abs(lo)<=180?la:null,lo:Math.abs(la)<=90&&Math.abs(lo)<=180?lo:null,d:s(r.mission?.description).slice(0,600),live:r.webcast_live===true,
   vid:(of.length?of:v).slice(0,3),info:links(r.info_urls?.length?r.info_urls:r.mission?.info_urls).slice(0,1)}})}
function launches_count(l,now){
 if(l.st===3||l.st===4||l.st===7||l.st===9)return'Lansare încheiată';
 if(l.st===6)return'🔥 În zbor';
 if(l.st===5)return'⏸ În așteptarea unei noi ore';
 if(![0,1,2].includes(l.pr))return'Ora exactă nu este încă anunțată';
 let d=Math.round((l.t-now)/1000);const sg=d>=0?'T−':'T+';d=Math.abs(d);
 const h=[d/3600%24,d/60%60,d%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':');
 return`${l.pr===2?'≈ ':''}${sg} ${d>=86400?Math.floor(d/86400)+' z ':''}${h}`}
function launches_when(l){const d=new Date(l.t);
 if(l.pr===0||l.pr===1)return d.toLocaleString('ro',{dateStyle:'full',timeStyle:'short'})+' (ora locală)';
 if(l.pr===2)return d.toLocaleDateString('ro',{dateStyle:'full'})+', ora '+d.getHours()+' (aproximativ, ora locală)';
 return'Cel mai devreme estimat: '+d.toLocaleDateString('ro',{dateStyle:'long',timeZone:'UTC'})+' (dată orientativă)'}
function mod_launches(){start();
 const st=P('Încarc lansările…'),list=el('div',{className:'hamlist'}),q=el('input',{type:'search',placeholder:'Misiune, agenție sau loc de lansare…'});
 q.setAttribute('aria-label','Caută în lansări');
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 let data=store.get(launches_KEY,null),clocks=[],err='',busy=false,shownAt=-1,marks=new Map();
 if(!data||!Array.isArray(data.l))data={at:0,tried:0,l:[]};
 const status=()=>{const when=data.at?new Date(data.at).toLocaleString('ro',{dateStyle:'short',timeStyle:'short'}):'';
  st.textContent=err?err+(when?` Arăt datele salvate la ${when}.`:''):data.l.length?`Actualizat la ${when} · reîmprospătare cel mult o dată la 15 minute`:busy?'Încarc lansările…':data.at?'Sursa nu a raportat nicio lansare viitoare.':'Nu există încă date. Reîncerc în câteva minute.'};
 const draw=()=>{const f=norm(q.value),l=data.l.filter(x=>!f||norm([x.n,x.ag,x.pad,x.loc].join(' ')).includes(f));
  clocks=[];marks.clear();if(map)xL?.clearLayers();
  list.replaceChildren(...l.map(x=>{
   const c=el('div',{className:'launches_clock'});c.style.cssText='font-size:1.4rem;font-variant-numeric:tabular-nums';c.textContent=launches_count(x,Date.now());clocks.push([c,x]);
   const bar=el('div',{className:'bar exp'});
   for(const v of x.vid)bar.append(link(`${v.of?'📺 Transmisia oficială':'📺 Transmisie neoficială'}${v.p?' · '+v.p:''}`,v.u));
   for(const v of x.info)bar.append(link('ℹ️ Pagina misiunii',v.u));
   if(map&&x.la!=null){const k=x.la+','+x.lo;let m=marks.get(k);
    if(!m){const tip=el('div',{},el('b',{textContent:x.pad}),el('div',{textContent:x.loc}));m=L.circleMarker([x.la,x.lo],{radius:7,color:'#f97316'}).bindPopup(tip).addTo(xL);marks.set(k,m)}
    m.getPopup().getContent().append(el('div',{textContent:'🚀 '+x.n}));
    bar.append(B('🗺 Rampa pe hartă',()=>{map.setView([x.la,x.lo],11);m.openPopup();$('map')?.scrollIntoView({block:'center'})}))}
   return el('article',{},el('b',{textContent:x.n}),c,el('div',{textContent:launches_when(x)}),
    el('div',{textContent:[x.ag,x.pad,x.loc].filter(Boolean).join(' · ')}),
    el('small',{textContent:(launches_ST[x.st]||x.sn||'Stare necunoscută')+(x.live?' · 🔴 transmisie în direct acum':'')}),
    x.d?el('details',{},el('summary',{textContent:'Despre misiune (în engleză)'}),P(x.d)):'',
    x.vid.length?'':el('div',{},el('small',{textContent:'Transmisia nu este încă anunțată.'})),bar)}));
  if(!l.length&&data.l.length)list.append(P('Nicio lansare nu se potrivește căutării.'));
  shownAt=data.at;status()};
 const load=async()=>{const now=Date.now(),saved=store.get(launches_KEY,null);
  if(saved&&Array.isArray(saved.l)&&saved.at>data.at)data=saved;
  const tried=Math.max(data.tried||0,saved?.tried||0);
  if(busy||now-data.at<launches_TTL||now-tried<launches_GAP){if(shownAt!==data.at)draw();else status();return}
  busy=true;data.tried=now;store.set(launches_KEY,data);status();
  try{const r=await fetch(launches_API,{signal:AbortSignal.timeout(30000)});
   if(r.status===429)throw new Error('limit');if(!r.ok)throw new Error('http');
   const j=await r.json();if(!Array.isArray(j?.results))throw new Error('format');
   data={at:Date.now(),tried:now,l:launches_slim(j)};store.set(launches_KEY,data);err=''}
  catch(e){err=e.message==='limit'?'Limita de cereri a sursei a fost atinsă; încerc mai târziu.':'Nu am putut încărca lansările (rețea sau sursă indisponibilă).'}
  busy=false;if(!list.isConnected)return;if(shownAt!==data.at)draw();else status()};
 q.oninput=draw;
 panel('🚀 Lansări spațiale',P('Următoarele lansări din lume, cu numărătoare inversă, transmisii (se deschid într-o filă nouă) și rampele pe hartă. Orele se pot schimba.'),q,st,list,
  el('p',{},el('small',{textContent:'Date: '}),link('Launch Library 2 · The Space Devs','https://thespacedevs.com/llapi')));
 if(data.l.length)draw();
 load();
 xT.push(setInterval(()=>{const n=Date.now();for(const[c,x]of clocks)c.textContent=launches_count(x,n)},1000));
 xT.push(setInterval(()=>{if(list.isConnected)load()},60000))}
