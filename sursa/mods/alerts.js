/* Alerte de urgență: GDACS (global), NWS (SUA), MeteoAlarm (Europa) */
let alerts_watch=null;
const alerts_SLUG={AD:'andorra',AT:'austria',BE:'belgium',BA:'bosnia-herzegovina',BG:'bulgaria',HR:'croatia',CY:'cyprus',CZ:'czechia',DK:'denmark',EE:'estonia',FI:'finland',FR:'france',DE:'germany',GR:'greece',HU:'hungary',IS:'iceland',IE:'ireland',IL:'israel',IT:'italy',LV:'latvia',LT:'lithuania',LU:'luxembourg',MT:'malta',MD:'moldova',ME:'montenegro',NL:'netherlands',MK:'republic-of-north-macedonia',NO:'norway',PL:'poland',PT:'portugal',RO:'romania',RS:'serbia',SK:'slovakia',SI:'slovenia',ES:'spain',SE:'sweden',CH:'switzerland',UA:'ukraine',GB:'united-kingdom',UK:'united-kingdom'};
const alerts_TYPE={TC:['🌀','Ciclon tropical'],FL:['🌊','Inundație'],EQ:['💥','Cutremur'],VO:['🌋','Vulcan'],DR:['🏜','Secetă'],WF:['🔥','Incendiu de vegetație'],TS:['🌊','Tsunami']};
const alerts_COL={3:'#d00000',2:'#f77f00',1:'#f2c200',0:'#2a9d4b'};
const alerts_LVL={Extreme:3,Severe:2,Moderate:1,Red:3,Orange:2,Green:0};
const alerts_SEV={Extreme:'extremă',Severe:'severă',Moderate:'moderată',Minor:'minoră'};

async function alerts_get(url,type){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
 try{const r=await fetch(url,{signal:c.signal,cache:'no-cache'});if(!r.ok)throw new Error('HTTP '+r.status);return type==='text'?await r.text():await r.json()}
 finally{clearTimeout(t)}
}
const alerts_https=u=>typeof u==='string'&&/^https:\/\//i.test(u)?u:'';
const alerts_date=s=>{const d=new Date(/(Z|[+-]\d\d:?\d\d)$/.test(s)?s:s+'Z');return isNaN(d)?'':d.toLocaleString('ro',{dateStyle:'medium',timeStyle:'short'})};

async function alerts_gdacs(){
 const j=await alerts_get('https://www.gdacs.org/gdacsapi/api/events/geteventlist/events4app');
 if(!Array.isArray(j?.features))throw new Error('format');
 return j.features.flatMap(f=>{const p=f.properties||{},c=f.geometry?.coordinates;
  if(String(p.iscurrent)==='false'||!Array.isArray(c)||!Number.isFinite(c[0])||!Number.isFinite(c[1]))return[];
  return[{id:'g'+p.eventtype+p.eventid+p.alertlevel,type:p.eventtype,lvl:alerts_LVL[p.alertlevel]??0,la:c[1],lo:c[0],
   title:((alerts_TYPE[p.eventtype]||['⚠','Eveniment'])[0])+' '+((alerts_TYPE[p.eventtype]||['','Eveniment'])[1])+' · '+(p.eventname||p.country||p.name||''),
   info:[p.name,p.severitydata?.severitytext,p.todate&&'actualizat până la '+alerts_date(p.todate)].filter(Boolean).join(' · '),
   cc:(Array.isArray(p.affectedcountries)?p.affectedcountries:[]).map(x=>x?.iso2),url:alerts_https(p.url?.report)}]})
}
async function alerts_nws(i){
 const j=await alerts_get('https://api.weather.gov/alerts/active?point='+(+i.la).toFixed(4)+','+(+i.lo).toFixed(4));
 if(!Array.isArray(j?.features))throw new Error('format');
 return j.features.flatMap(f=>{const p=f.properties||{};if(p.status!=='Actual'||p.messageType==='Cancel')return[];
  return[{id:'n'+p.id,lvl:alerts_LVL[p.severity]??0,title:'⚠ '+(p.event||'Alertă'),
   info:[alerts_SEV[p.severity]&&'severitate '+alerts_SEV[p.severity],p.areaDesc,p.sent&&'emisă '+alerts_date(p.sent),(p.ends||p.expires)&&'până la '+alerts_date(p.ends||p.expires),p.headline].filter(Boolean).join(' · '),
   url:'https://forecast.weather.gov/MapClick.php?lat='+(+i.la).toFixed(4)+'&lon='+(+i.lo).toFixed(4)}]})
}
async function alerts_meteo(slug){
 const x=new DOMParser().parseFromString(await alerts_get('https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-'+slug,'text'),'application/xml');
 if(x.getElementsByTagName('parsererror').length||!x.getElementsByTagName('feed').length)throw new Error('format');
 const seen=new Set();
 return[...x.getElementsByTagName('entry')].flatMap(e=>{
  const g=n=>e.getElementsByTagNameNS('urn:oasis:names:tc:emergency:cap:1.2',n)[0]?.textContent.trim()||'';
  const exp=Date.parse(g('expires')),sev=g('severity'),id='m'+g('identifier')+'|'+g('areaDesc')+'|'+g('event')+'|'+g('onset');
  if(seen.has(id)||(g('status')&&g('status')!=='Actual')||g('message_type')==='Cancel'||exp<Date.now())return[];
  seen.add(id);
  return[{id,lvl:alerts_LVL[sev]??0,title:'⚠ '+(g('event')||'Avertizare')+' · '+g('areaDesc'),
   info:[alerts_SEV[sev]&&'severitate '+alerts_SEV[sev],g('sent')&&'emisă '+alerts_date(g('sent')),g('onset')&&'de la '+alerts_date(g('onset')),g('expires')&&'până la '+alerts_date(g('expires'))].filter(Boolean).join(' · '),
   url:'https://www.meteoalarm.org/'}]
 }).sort((a,b)=>b.lvl-a.lvl)
}
async function alerts_load(i,cc){
 const slug=0/* fluxurile MeteoAlarm cer token pentru reutilizare: doar link */,us=['US','PR','VI','GU','AS','MP'].includes(cc);
 const safe=p=>p.then(v=>({ok:true,v}),()=>({ok:false,v:[]}));
 const[g,n,m]=await Promise.all([safe(alerts_gdacs()),us?safe(alerts_nws(i)):null,slug?safe(alerts_meteo(slug)):null]);
 for(const a of g.v){a.km=Math.round(km([i.la,i.lo],[a.la,a.lo]));a.near=a.km<=800||(!!cc&&a.cc.includes(cc==='UK'?'GB':cc))}
 g.v.sort((a,b)=>b.lvl-a.lvl||a.km-b.km);
 return{g,n,m}
}
function alerts_say(t){
 let b=$('alarm');if(!b){b=el('div',{id:'alarm',role:'alert'});document.body.append(b)}
 b.textContent='🔔 '+t+' (atinge pentru a închide)';b.onclick=()=>b.remove();
 if(window.Notification?.permission==='granted')try{new Notification('UBIQUA · alertă',{body:t})}catch{}
}
async function alerts_check(){
 const w=alerts_watch;if(!w||w.busy)return;w.busy=true;
 try{
  const d=await alerts_load(w.i,w.cc);if(alerts_watch!==w)return;
  const hit=[...d.g.v.filter(a=>a.lvl>=2&&a.near),...(d.n?.v||[]).filter(a=>a.lvl>=2),...(d.m?.v||[]).filter(a=>a.lvl>=2)];
  const fresh=hit.filter(a=>!w.seen.has(a.id));fresh.forEach(a=>w.seen.add(a.id));
  if(fresh.length)alerts_say(fresh.slice(0,3).map(a=>a.title).join('; ')+(fresh.length>3?` și încă ${fresh.length-3}`:''));
  const bad=[!d.g.ok&&'GDACS',d.n&&!d.n.ok&&'NWS',d.m&&!d.m.ok&&'MeteoAlarm'].filter(Boolean);
  w.last=new Date().toLocaleTimeString('ro')+(bad.length?' · indisponibil: '+bad.join(', '):'');
  w.ui?.()
 }finally{w.busy=false}
}

function mod_alerts(){
 start();
 const i=hereCam();
 if(!i){panel('🚨 Alerte de urgență',P('Nu am un loc ales. Alege o cameră sau deschide harta și încearcă din nou.'));return}
 const cc=iso(i),name=i.n+(i.c?' · '+i.c:'');
 const link=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
 const st=P('Încarc alertele…'),ws=P(''),local=el('div'),world=el('div');
 let green=false,data;
 const item=a=>{
  const li=el('li',{},el('strong',{textContent:a.title}),el('div',{textContent:a.info+(a.km!=null?` · la ${a.km} km de locul ales`:'')}));
  li.style.cssText='border-left:6px solid '+alerts_COL[a.lvl]+';padding-left:8px;margin:8px 0;list-style:none';
  const bar=el('div',{className:'bar'});
  if(map&&a.la!=null)bar.append(B('🗺 Pe hartă',()=>{map.setView([a.la,a.lo],5);$('map').scrollIntoView({block:'center'})}));
  if(a.url)bar.append(link('Detalii oficiale ↗',a.url));
  li.append(bar);return li
 };
 const list=(a,empty)=>a.length?el('ul',{style:'padding:0'},...a.slice(0,60).map(item),...(a.length>60?[el('li',{textContent:`… încă ${a.length-60} (vezi sursa)`})]:[])):P(empty);
 const draw=()=>{
  if(!data||!st.isConnected)return;
  const{g,n,m}=data,vis=g.v.filter(a=>green||a.lvl>=2);
  local.replaceChildren(el('h3',{textContent:'📍 Lângă '+name}),
   !g.ok?P('GDACS nu a răspuns; nu pot spune dacă există evenimente în zonă.'):list(vis.filter(a=>a.near),'GDACS nu listează evenimente'+(green?'':' portocalii sau roșii')+' la sub 800 km sau în această țară.'));
  if(n)local.append(el('h4',{textContent:'Serviciul meteo din SUA (NWS)'}),n.ok?list(n.v,'NWS nu are alerte active pentru acest punct.'):P('NWS nu a răspuns. Verifică direct la weather.gov.'),link('weather.gov ↗','https://www.weather.gov/alerts'));
  if(alerts_SLUG[cc])local.append(P('Pentru avertizările meteo oficiale din Europa:'),link('meteoalarm.org ↗','https://www.meteoalarm.org/'));
  if(m)local.append(el('h4',{textContent:'MeteoAlarm · toată țara ('+land(cc)+')'}),m.ok?list(m.v,'Fluxul MeteoAlarm nu conține acum avertizări active.'):P('Fluxul MeteoAlarm nu a putut fi citit din aplicație. Consultă site-ul oficial.'),
   el('p',{},el('small',{textContent:'Sursă: EUMETNET – MeteoAlarm (CC BY 4.0). Time delays between this website and the www.meteoalarm.org website are possible. For the most up-to-date awareness information as published by the participating National Meteorological and Hydrological Services, please refer to www.meteoalarm.org.'})),
   link('meteoalarm.org ↗','https://www.meteoalarm.org/'),link('Termeni MeteoAlarm ↗','https://www.meteoalarm.org/en/live/page/terms-and-conditions'));
  if(!n&&!m)local.append(P('Pentru această țară nu am un flux oficial de avertizări meteo; rămân doar evenimentele majore GDACS. Urmărește serviciul meteo și protecția civilă locală.'));
  world.replaceChildren(el('h3',{textContent:'🌍 În lume (GDACS)'}),g.ok?list(vis,'Niciun eveniment curent în acest filtru.'):P('Datele GDACS nu sunt disponibile acum.'));
  xL?.clearLayers();
  if(map){
   L.circleMarker([i.la,i.lo],{radius:6,color:'#1d4ed8'}).bindTooltip('Locul ales').addTo(xL);
   for(const a of vis)L.circleMarker([a.la,a.lo],{radius:7+a.lvl*2,color:alerts_COL[a.lvl],weight:3}).bindTooltip(el('span',{textContent:a.title})).addTo(xL)
  }
 };
 const load=async()=>{
  st.textContent='Încarc alertele…';
  const d=await alerts_load(i,cc);if(!st.isConnected)return;
  data=d;st.textContent='Ultima actualizare: '+new Date().toLocaleTimeString('ro');draw()
 };
 const watchUi=()=>{
  if(!ws.isConnected)return;
  const w=alerts_watch,perm=window.Notification?.permission;
  ws.textContent=!w?'Notificări oprite.':`Urmăresc ${w.name}${w.last?' (verificat '+w.last+')':''}.`+(perm==='granted'?'':' Notificările de sistem nu sunt permise sau disponibile; anunțul apare doar în pagină.')
 };
 const on=async()=>{
  clearInterval(alerts_watch?.t);
  const w=alerts_watch={i:{la:i.la,lo:i.lo},cc,name,seen:new Set(),ui:null};
  w.t=setInterval(alerts_check,300000);
  try{if(window.Notification?.permission==='default')await Notification.requestPermission()}catch{}
  w.ui=watchUi;watchUi();alerts_check()
 };
 const off=()=>{clearInterval(alerts_watch?.t);alerts_watch=null;watchUi()};
 const gb=B('Arată și nivelul scăzut (verde/galben)',()=>{green=!green;gb.textContent=green?'Doar portocaliu și roșu':'Arată și nivelul scăzut (verde/galben)';draw()});
 panel('🚨 Alerte de urgență',
  P('Informativ: nu înlocuiește RO-ALERT, sirenele sau instrucțiunile autorităților. În pericol sună la 112.'),
  el('div',{className:'bar'},B('🔔 Notifică-mă',on),B('⏹ Oprește notificările',off),B('🔄 Reîmprospătează',load),gb),
  P('Notificările (nivel portocaliu/roșu pentru locul ales, verificare la 5 minute) funcționează numai cât aplicația e deschisă.'),
  ws,st,local,world,
  el('p',{},el('small',{textContent:'Evenimente: Global Disaster Awareness and Coordination System, GDACS (date orientative, unele generate automat). '}),link('gdacs.org ↗','https://www.gdacs.org/')));
 if(alerts_watch)alerts_watch.ui=watchUi;
 watchUi();load();
 xT.push(setInterval(load,300000))
}
