/* 🔭 Cerul deasupra ta: treceri vizibile ISS (calculate pe dispozitiv cu satellite.js), eclipse 2027–2030 (NASA GSFC, F. Espenak),
   ploi de meteori (IMO Meteor Shower Calendar 2027) și memento-uri cât aplicația e deschisă. Fără cheie; poziția nu pleacă de pe dispozitiv. */
const skyev_KEY='fsl_skyev',skyev_TKEY='fsl_skyev_tle',skyev_R=Math.PI/180;
const skyev_DIR=['nord','nord-est','est','sud-est','sud','sud-vest','vest','nord-vest'],skyev_dir=a=>skyev_DIR[Math.round(a/45)%8];

/* satellite.js își pune obiectul în window.satellite, peste funcția satellite() a aplicației (butoanele 🛰 Satelit): le păstrăm pe amândouă */
const skyev_appSat=typeof satellite==='function'?satellite:null;
async function skyev_lib(){await loadSat();if(skyev_appSat&&window.satellite!==skyev_appSat)window.satellite=Object.assign(skyev_appSat,window.satellite);return window.satellite}

/* NASA „Solar Eclipses: 2021–2030”. Momentul maxim e în Timp Terestru (UTC = TT − 69 s).
   [maxim TT, fel, magnitudine, zone unde se vede, traseul fazei totale/inelare, durata ei] */
const skyev_SE=[
 ['2027-02-06T16:00:47','inelară',.928,'America de Sud, Antarctica, vestul și sudul Africii','Chile, Argentina, Oceanul Atlantic','7 min 51 s'],
 ['2027-08-02T10:07:49','totală',1.079,'Africa, Europa, Orientul Mijlociu, vestul și sudul Asiei','Maroc, Spania, Algeria, Libia, Egipt, Arabia Saudită, Yemen, Somalia','6 min 23 s'],
 ['2028-01-26T15:08:58','inelară',.921,'estul Americii de Nord, America Centrală și de Sud, vestul Europei, nord-vestul Africii','Ecuador, Peru, Brazilia, Surinam, Spania, Portugalia','10 min 27 s'],
 ['2028-07-22T02:56:39','totală',1.056,'Asia de Sud-Est, Indiile de Est, Australia, Noua Zeelandă','Australia, Noua Zeelandă','5 min 10 s'],
 ['2029-01-14T17:13:47','parțială',.871,'America de Nord și America Centrală'],
 ['2029-06-12T04:06:13','parțială',.458,'Arctica, Scandinavia, Alaska, nordul Asiei, nordul Canadei'],
 ['2029-07-11T15:37:18','parțială',.23,'sudul statului Chile și sudul Argentinei'],
 ['2029-12-05T15:03:57','parțială',.891,'sudul Argentinei, sudul statului Chile, Antarctica'],
 ['2030-06-01T06:29:13','inelară',.944,'Europa, nordul Africii, Orientul Mijlociu, Asia, Arctica, Alaska','Algeria, Tunisia, Grecia, Turcia, Rusia, nordul Chinei, Japonia','5 min 21 s'],
 ['2030-11-25T06:51:37','totală',1.047,'sudul Africii, sudul Oceanului Indian, Indiile de Est, Australia, Antarctica','Botswana, Africa de Sud, Australia','3 min 44 s']];
/* NASA „Lunar Eclipses: 2021–2030”: [maxim TT, fel, magnitudine umbrală, durata fazei de umbră (min), durata totalității (min), zone] */
const skyev_LE=[
 ['2027-02-20T23:14:06','penumbrală',-.057,0,0,'America de Nord și de Sud, Europa, Africa, Asia'],
 ['2027-07-18T16:04:09','penumbrală',-1.068,0,0,'estul Africii, Asia, Australia, Pacific'],
 ['2027-08-17T07:14:59','penumbrală',-.525,0,0,'Pacific, America de Nord și de Sud'],
 ['2028-01-12T04:14:13','parțială',.066,56,0,'America de Nord și de Sud, Europa, Africa'],
 ['2028-07-06T18:20:57','parțială',.389,141,0,'Europa, Africa, Asia, Australia'],
 ['2028-12-31T16:53:15','totală',1.246,209,71,'Europa, Africa, Asia, Australia, Pacific'],
 ['2029-06-26T03:23:22','totală',1.844,220,102,'America de Nord și de Sud, Europa, Africa, Orientul Mijlociu'],
 ['2029-12-20T22:43:12','totală',1.117,213,54,'America de Nord și de Sud, Europa, Africa, Asia'],
 ['2030-06-15T18:34:34','parțială',.502,144,0,'Europa, Africa, Asia, Australia'],
 ['2030-12-09T22:28:51','penumbrală',-.163,0,0,'America de Nord și de Sud, Europa, Africa, Asia']];
/* IMO 2027, tabelul 5: [cod, nume, activitate, longitudinea solară la maxim (J2000), radiant α, δ, ZHR] */
const skyev_MET=[
 ['QUA','Cuadrantide','28 decembrie – 12 ianuarie',283.15,230,49,'80+'],
 ['LYR','Lyride','14 – 30 aprilie',32.32,271,34,'18'],
 ['ETA','Eta Aquaride','19 aprilie – 28 mai',45.5,338,-1,'50'],
 ['CAP','Alfa Capricornide','3 iulie – 15 august',128,307,-10,'5'],
 ['SDA','Delta Aquaride de sud','12 iulie – 23 august',128,340,-16,'25'],
 ['PER','Perseide','17 iulie – 24 august',140,48,58,'110+'],
 ['DRA','Draconide','6 – 10 octombrie',195.4,263,56,'5'],
 ['ORI','Orionide','2 octombrie – 7 noiembrie',208,95,16,'20'],
 ['STA','Tauride de sud','20 septembrie – 20 noiembrie',223,52,15,'7'],
 ['NTA','Tauride de nord','20 octombrie – 10 decembrie',230,58,22,'5'],
 ['LEO','Leonide','6 – 30 noiembrie',235.27,152,22,'15+'],
 ['GEM','Geminide','4 – 20 decembrie',262.2,112,33,'150'],
 ['URS','Urside','17 – 26 decembrie',270.7,217,76,'10']];

/* Soarele (precizie ~0,01°): longitudinea ecliptică, declinația și longitudinea punctului subsolar */
function skyev_sun(t){const n=t/864e5-10957.5,r=skyev_R,g=(357.528+.9856003*n)*r,l=(280.46+.9856474*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*r,e=23.439*r,
 ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l))/r,gmst=280.46061837+360.98564736629*n;
 return{lam:((l/r)%360+360)%360,dec:Math.asin(Math.sin(e)*Math.sin(l))/r,lon:((ra-gmst)%360+540)%360-180}}
/* înălțimea (°) a unui astru cu declinația dec și punctul sub-astral la longitudinea sub */
function skyev_alt(la,lo,dec,sub){const r=skyev_R;return Math.asin(Math.sin(la*r)*Math.sin(dec*r)+Math.cos(la*r)*Math.cos(dec*r)*Math.cos((lo-sub)*r))/r}
function skyev_sunAlt(t,la,lo){const s=skyev_sun(t);return skyev_alt(la,lo,s.dec,s.lon)}

/* Trecerile vizibile ISS: înălțime > 10°, Soarele sub −6° la observator, stația luminată (umbra Pământului aproximată cilindric) */
function skyev_passes(S,tle,la,lo,from,days){
 const r=skyev_R,rec=S.twoline2satrec(tle.line1,tle.line2),obs={latitude:la*r,longitude:lo*r,height:0},out=[],end=from+days*864e5;
 let cur=null,shadow=false;
 for(let t=from-9e5;cur||t<end;){
  const d=new Date(t),pv=S.propagate(rec,d);if(!pv||!pv.position){if(cur){out.push(cur);cur=null}t+=6e4;continue}
  const ecf=S.eciToEcf(pv.position,S.gstime(d)),lk=S.ecfToLookAngles(obs,ecf),h=lk.elevation/r,az=(lk.azimuth/r+360)%360;
  let lit=false,vis=false;
  if(h>10){const s=skyev_sun(t),x=Math.cos(s.dec*r)*Math.cos(s.lon*r),y=Math.cos(s.dec*r)*Math.sin(s.lon*r),z=Math.sin(s.dec*r),k=ecf.x*x+ecf.y*y+ecf.z*z;
   lit=k>0||Math.hypot(ecf.x-k*x,ecf.y-k*y,ecf.z-k*z)>6378;vis=lit&&skyev_sunAlt(t,la,lo)<-6}
  if(vis){if(!cur)cur={a:t,az1:az,h1:h,max:h,azm:az,fromShadow:shadow,toShadow:false};cur.b=t;cur.az2=az;cur.h2=h;if(h>cur.max){cur.max=h;cur.azm=az}}
  else if(cur){cur.toShadow=h>10&&!lit;out.push(cur);cur=null}
  shadow=h>10&&!lit;
  t+=h>-5?5e3:h>-20?3e4:12e4}
 return out.filter(p=>p.b>from&&p.a<end)}
async function skyev_tle(){const c=store.get(skyev_TKEY,null),ok=x=>x&&/^1 25544/.test(x.line1)&&/^2 25544/.test(x.line2);
 if(ok(c)&&Date.now()-c.at<36e5)return c;
 try{const j=await issTle();if(!ok(j))throw Error('format');const v={at:Date.now(),line1:j.line1,line2:j.line2};store.set(skyev_TKEY,v);return v}
 catch(e){if(ok(c)&&Date.now()-c.at<2592e5)return c;throw e}}

/* Maximul unei ploi de meteori în anul y: momentul în care Soarele ajunge la longitudinea lam0 (J2000) */
function skyev_peak(y,lam0){let t=Date.UTC(y,0,1)+((lam0-280+360)%360)/.985647*864e5;
 for(let k=0;k<5;k++){const l=skyev_sun(t).lam-1.396971*(t/864e5-10957.5)/36525;t-=(((l-lam0)%360+540)%360-180)/.985647*864e5}return t}
/* Noaptea maximului, în ora solară a locului: maxim înainte de 18:00 → noaptea care se încheie atunci, altfel cea care începe seara */
function skyev_night(peak,lo){const k=new Date(peak+lo*24e4-648e5),day=Date.UTC(k.getUTCFullYear(),k.getUTCMonth(),k.getUTCDate());
 return{day,evening:day+648e5-lo*24e4,morning:day+1080e5-lo*24e4}}
/* cel mai bun moment: radiantul cât mai sus pe cer întunecat */
function skyev_best(n,la,lo,ra,dec){for(const dark of[-12,-6]){let b=null;
  for(let t=n.evening;t<=n.morning+72e5;t+=9e5){if(skyev_sunAlt(t,la,lo)>dark)continue;const h=skyev_alt(la,lo,dec,ra-280.46061837-360.98564736629*(t/864e5-10957.5));if(!b||h>b.h)b={t,h}}
  if(b)return b}return null}
/* Eclipsa de Lună văzută din loc: Luna e aproape opusă Soarelui, deci înălțimea ei ≈ −înălțimea Soarelui */
function skyev_lunar(t,dur,tot,la,lo){const up=x=>-skyev_sunAlt(x,la,lo),three=d=>[t-d*3e4,t,t+d*3e4].map(up);
 if(!dur){const h=up(t);return h>2?'Din locul ales, Luna e deasupra orizontului la maxim.':h<-2?'Din locul ales nu se vede: la maxim Luna e sub orizont.':'Din locul ales, Luna e chiar la orizont la maxim.'}
 const s=three(dur);let r=s.every(h=>h>2)?'Din locul ales se vede toată faza de umbră.':s.every(h=>h<-2)?'Din locul ales nu se vede (Luna e sub orizont).':'Din locul ales se vede doar parțial sau foarte jos (Luna răsare sau apune în timpul eclipsei).';
 if(tot){const q=three(tot);r+=q.every(h=>h>2)?' Totalitatea se vede.':q.every(h=>h<2)?' Totalitatea nu se vede.':' Totalitatea se vede parțial.'}
 return r}

const skyev_dt=t=>new Date(t).toLocaleString('ro',{weekday:'short',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
const skyev_hm=t=>new Date(t).toLocaleTimeString('ro',{hour:'2-digit',minute:'2-digit'});
const skyev_date=(t,o)=>new Date(t).toLocaleDateString('ro',Object.assign({day:'numeric',month:'long',year:'numeric'},o));
const skyev_nr=(n,one,many)=>n===1?`1 ${one}`:`${n}${n>=20&&(n%100===0||n%100>=20)?' de':''} ${many}`;
const skyev_dur=ms=>{const m=Math.max(1,Math.round(ms/6e4));return m<90?skyev_nr(m,'minut','minute'):m<2160?skyev_nr(Math.round(m/60),'oră','ore'):skyev_nr(Math.round(m/1440),'zi','zile')};

/* ---- memento-uri: păstrate în localStorage, verificate cât aplicația e deschisă ---- */
let skyev_timer=null,skyev_seen=false;
const skyev_list=()=>store.get(skyev_KEY,[]).filter(r=>r&&typeof r.id==='string'&&typeof r.title==='string'&&Number.isFinite(r.t)&&Number.isFinite(r.end)&&Array.isArray(r.at));
const skyev_match=(r,ev)=>r.id===ev.id||(ev.id.startsWith('iss')&&r.id.startsWith('iss')&&Math.abs(r.t-ev.t)<12e5);
function skyev_say(t){let b=$('skyev_note');
 if(!b){b=el('button',{id:'skyev_note',onclick:()=>b.remove()});b.setAttribute('role','alert');
  b.style.cssText='position:fixed;left:8px;right:8px;bottom:64px;z-index:9998;background:#1d3a8a;color:#fff;padding:14px;border-radius:10px;font-size:1.1rem';document.body.append(b)}
 b.textContent='🔔 '+t+' (apasă ca să închizi)';
 if(window.Notification?.permission==='granted')try{new Notification('UBIQUA · memento',{body:t})}catch{navigator.serviceWorker?.getRegistration?.().then(g=>g?.showNotification('UBIQUA · memento',{body:t})).catch(()=>{})}}
function skyev_tick(){const now=Date.now(),say=[];let changed=false;
 const all=skyev_list(),l=all.filter(r=>{if(now>=r.end){changed=true;return false}
  if(r.at.some(x=>x<=now)){r.at=r.at.filter(x=>x>now);changed=true;say.push(`${r.title} · ${r.t-now>6e4?'peste '+skyev_dur(r.t-now):'acum'}`)}
  return true});
 if(changed)store.set(skyev_KEY,l);
 if(say.length)skyev_say(say.join('; '));
 if(!l.length){clearInterval(skyev_timer);skyev_timer=null}}
/* de chemat la pornirea aplicației, ca mementourile salvate să funcționeze și fără să deschizi panoul */
function skyev_boot(){if(skyev_timer||!skyev_list().length)return;skyev_timer=setInterval(skyev_tick,2e4);
 if(!skyev_seen){skyev_seen=true;document.addEventListener('visibilitychange',()=>{if(!document.hidden&&skyev_timer)skyev_tick()})}
 skyev_tick()}
/* ev={id,title,t,end,at:[momentele anunțului]} */
function skyev_remBtn(ev,done){const on=skyev_list().some(r=>skyev_match(r,ev));
 return B(on?'✅ Memento pus (apasă ca să-l ștergi)':'🔔 Amintește-mi',()=>{
  if(on)store.set(skyev_KEY,skyev_list().filter(r=>!skyev_match(r,ev)));
  else{/* nu așteptăm răspunsul: unele browsere țin cererea în suspensie, iar mementoul trebuie salvat oricum */
   try{if(window.Notification?.permission==='default')Promise.resolve(Notification.requestPermission()).catch(()=>{})}catch{}
   const now=Date.now(),at=ev.at.filter(x=>x>now);
   store.set(skyev_KEY,skyev_list().filter(r=>!skyev_match(r,ev)).concat({id:ev.id,title:ev.title,t:ev.t,end:ev.end,at:at.length?at:[now]}))}
  skyev_boot();if(skyev_timer)skyev_tick();done()})}

function mod_skyev(){start();skyev_boot();
 const spot=c=>c&&Number.isFinite(+c.la)&&Number.isFinite(+c.lo)?{la:+c.la,lo:+c.lo,n:c.n||'locul ales',gps:false}:null;
 let at=spot(hereCam()),run=0,passes=null,issErr='';
 const div=()=>el('div',{className:'hamlist'}),where=P(''),iss=div(),ecl=div(),met=div(),rem=div();
 const card=(title,lines,...more)=>el('article',{},el('b',{textContent:title}),...lines.filter(Boolean).map(t=>el('div',{textContent:t})),...more);
 const link=(t,u)=>el('a',{textContent:t,href:u,target:'_blank',rel:'noopener noreferrer',className:'btnlink'});
 /* după un buton de memento redesenăm și păstrăm focalizarea (telecomandă TV) */
 const redraw=box=>{const i=Array.prototype.indexOf.call(box.querySelectorAll('button'),document.activeElement);drawIss();drawEcl();drawMet();drawRem();if(i>=0){const b=box.querySelectorAll('button');(b[i]||b[b.length-1])?.focus()}};

 function drawIss(){
  if(!at){iss.replaceChildren(P('Alege un loc în aplicație sau folosește GPS.'));return}
  if(issErr){iss.replaceChildren(P(issErr),B('🔄 Încearcă din nou',calc));return}
  if(!passes){iss.replaceChildren(P('Calculez trecerile…'));return}
  const now=Date.now(),l=passes.list.filter(p=>p.b>now);
  iss.replaceChildren(el('small',{textContent:`Elemente orbitale din ${skyev_dt(passes.epoch)}. Stația își mai corectează orbita: peste 3–4 zile orele sunt orientative.`}),
   ...l.slice(0,12).map(p=>card(skyev_dt(p.a)+(p.a-now>3456e5?' (orientativ)':''),[
     `Apare dinspre ${skyev_dir(p.az1)}${p.fromShadow?` (iese din umbra Pământului la ${Math.round(p.h1)}°)`:''}, dispare spre ${skyev_dir(p.az2)}${p.toShadow?` (intră în umbră la ${Math.round(p.h2)}°)`:''}`,
     `Vizibilă circa ${skyev_dur(p.b-p.a)} · cel mai sus ${Math.round(p.max)}°, spre ${skyev_dir(p.azm)}`],
    skyev_remBtn({id:'iss'+Math.round(p.a/6e4),t:p.a,end:p.b+6e4,at:[p.a-6e5],title:`ISS vizibilă la ${skyev_hm(p.a)}, dinspre ${skyev_dir(p.az1)} (maxim ${Math.round(p.max)}°)`},()=>redraw(iss)))));
  if(!l.length)iss.append(P(`Nicio trecere vizibilă în următoarele 10 zile pentru ${at.n}. ${Math.abs(at.la)>58?'La latitudini mari stația trece jos, iar vara cerul nu se întunecă destul.':'Trecerile din această perioadă sunt ziua sau în umbra Pământului; revino peste câteva zile.'}`))}

 function drawEcl(){const now=Date.now(),utc=s=>Date.parse(s+'Z')-69e3;
  const all=[...skyev_SE.map(([s,k,m,z,path,d])=>{const t=utc(s);return{t,end:t+108e5,id:'se'+s.slice(0,10),title:`Eclipsă ${k} de Soare · ${skyev_date(t)}`,at:[t-864e5,t-108e5],
    lines:[`Maximul eclipsei (global): ${skyev_hm(t)} – ora locală de la tine poate diferi cu ore`,`Se vede, cel puțin parțial: ${z}`,path?`Faza ${k} (cel mult ${d}): ${path}`:`Acoperire maximă: ${Math.round(m*100)}% din diametrul Soarelui`]}}),
   ...skyev_LE.map(([s,k,m,d,tot,z])=>{const t=utc(s),half=(d||240)*3e4;return{t,end:t+half,id:'le'+s.slice(0,10),title:`Eclipsă ${k} de Lună · ${skyev_date(t)}`,at:[t-864e5,t-half-18e5],
    lines:[d?`Faza de umbră ${skyev_hm(t-d*3e4)}–${skyev_hm(t+d*3e4)}${tot?`, totalitate ${skyev_hm(t-tot*3e4)}–${skyev_hm(t+tot*3e4)}`:''}; maxim ${skyev_hm(t)}`:`Maxim ${skyev_hm(t)} · ${m<-1?'practic imperceptibilă (Luna abia atinge penumbra)':'doar o umbrire slabă, greu de observat'}`,
     `Zone (NASA): ${z}`,at?skyev_lunar(t,d,tot,at.la,at.lo):'']}})].filter(e=>e.end>now).sort((a,b)=>a.t-b.t);
  ecl.replaceChildren(...all.map(e=>card(e.title,[`${e.t>now?'Peste '+skyev_dur(e.t-now):'Acum'}`,...e.lines],skyev_remBtn(e,()=>redraw(ecl)))));
  if(!all.length)ecl.append(P('Lista 2027–2030 s-a încheiat.'))}

 function drawMet(){const now=Date.now(),y=new Date(now).getUTCFullYear(),lo=at?at.lo:25;
  const all=skyev_MET.map(([code,name,act,lam,ra,dec,zhr])=>{for(const yy of[y-1,y,y+1,y+2]){const t=skyev_peak(yy,lam),n=skyev_night(t,lo);if(n.morning>now)return{t,n,code,name,act,ra,dec,zhr,yy}}}).filter(Boolean).sort((a,b)=>a.t-b.t);
  met.replaceChildren(...all.map(m=>{const b=at?skyev_best(m.n,at.la,at.lo,m.ra,m.dec):null,when=b?b.t:m.n.evening+216e5,lit=Math.round(moonLit(new Date(when))*100),moonUp=at&&moonAt(at,new Date(when)).e>0;
    const d1=skyev_date(m.n.day,{timeZone:'UTC',year:undefined}),d2=skyev_date(m.n.day+864e5,{timeZone:'UTC'});
    const title=`${m.name} · noaptea de ${d1} spre ${d2}`;
    return card(title,[`Maxim teoretic: ${skyev_dt(m.t)} (poate varia cu câteva ore)`,
      `Rată maximă teoretică (ZHR): ${m.zhr} meteori/oră în condiții ideale; în realitate se văd de obicei mult mai puțini`,
      !at?'':!b?'Din locul ales cerul nu se întunecă destul în acea noapte.':b.h<=0?'Din locul ales radiantul nu urcă deasupra orizontului.':`Din locul ales: cel mai bine pe la ${skyev_hm(b.t)} (radiantul la circa ${Math.round(b.h)}°)${b.h<15?' – foarte jos, șanse mici':''}`,
      `Luna: ${lit}% luminată${at?(moonUp?', deasupra orizontului la ora aceea':', sub orizont la ora aceea'):''}${lit>60&&(!at||moonUp)?' – lumina ei ascunde meteorii slabi':''}`,
      `Activă: ${m.act}`],
     skyev_remBtn({id:'met'+m.code+m.yy,title,t:when,end:Math.max(m.n.morning,when+36e5),at:[m.n.evening]},()=>redraw(met)))}))}

 function drawRem(){const l=skyev_list().sort((a,b)=>a.t-b.t);
  rem.replaceChildren(...l.map(r=>card(r.title,[r.at.length?'Te anunț: '+r.at.map(skyev_dt).join(' și '):'Anunțat.'],B('🗑 Șterge',()=>{store.set(skyev_KEY,skyev_list().filter(x=>x.id!==r.id));redraw(rem)}))));
  if(!l.length)rem.append(P('Niciun memento pus.'))}

 async function calc(){const my=++run,p=at;passes=null;issErr='';drawIss();if(!p)return;
  try{const S=await skyev_lib(),tle=await skyev_tle();if(my!==run||!iss.isConnected)return;
   await new Promise(ok=>setTimeout(ok,30));if(my!==run||!iss.isConnected)return;
   passes={list:skyev_passes(S,tle,p.la,p.lo,Date.now(),10),epoch:(S.twoline2satrec(tle.line1,tle.line2).jdsatepoch-2440587.5)*864e5}}
  catch(e){if(my!==run)return;issErr='Datele orbitale ISS nu sunt disponibile acum (rețea sau sursă indisponibilă).'}
  if(iss.isConnected)drawIss()}
 const place=note=>{where.textContent=(at?`Loc: ${at.n} (${at.la.toFixed(2)}, ${at.lo.toFixed(2)}${at.gps?', din GPS':''}).`:'Niciun loc ales.')+(note?' '+note:'')+' Orele sunt în fusul orar al dispozitivului.'};
 const use=(v,note)=>{at=v;place(note);drawEcl();drawMet();calc()};
 const gps=B('📌 Folosește GPS',async()=>{where.textContent='Cer poziția…';const w=await whereAmI();if(!where.isConnected)return;use(w||at,w&&w.gps?'':w?'GPS indisponibil: folosesc locul ales în aplicație.':'GPS indisponibil.')});

 panel('🔭 Cerul deasupra ta',
  P('Când trece Stația Spațială, ce eclipse urmează și când plouă cu meteori. Calculul se face pe dispozitiv: poziția ta nu este trimisă nicăieri.'),
  where,el('div',{className:'bar'},gps,B('📍 Locul ales în aplicație',()=>use(spot(hereCam())))),
  el('h3',{textContent:'🛰 Stația Spațială (ISS) – treceri vizibile'}),
  P('Arată ca o stea foarte strălucitoare care se mișcă lin, fără să clipească. Reper: pumnul strâns, cu brațul întins, acoperă circa 10°.'),iss,
  el('h3',{textContent:'🌒 Eclipse 2027–2030'}),
  P('⚠ Nu privi niciodată Soarele fără filtru solar (ochelari ISO 12312-2). Ochelarii de soare nu protejează. Nu folosi binoclu, telescop sau aparat foto fără filtru montat în fața obiectivului.'),
  link('Siguranța ochilor (NASA) ↗','https://science.nasa.gov/eclipses/safety/'),ecl,
  el('h3',{textContent:'☄️ Ploi de meteori'}),P('Privește de într-un loc întunecat, departe de lumini, cu ochii obișnuiți 20 de minute cu întunericul.'),met,
  el('h3',{textContent:'🔔 Mementourile tale'}),P('Funcționează numai cât aplicația e deschisă. Dacă notificările nu sunt permise, anunțul apare ca bandă în pagină.'),rem,
  el('p',{},el('small',{textContent:'Surse: Eclipse Predictions by Fred Espenak, NASA\'s GSFC; meteori – International Meteor Organization, calendarul 2027 (pentru alți ani data e calculată din longitudinea solară); orbita ISS – wheretheiss.at; calcul – satellite.js (MIT).'})),
  el('div',{className:'bar'},link('NASA: eclipse de Soare ↗','https://eclipse.gsfc.nasa.gov/SEdecade/SEdecade2021.html'),link('NASA: eclipse de Lună ↗','https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html'),link('Calendarul IMO ↗','https://www.imo.net/files/meteor-shower/cal2027.pdf'),link('wheretheiss.at ↗','https://wheretheiss.at/w/developer')));
 place();drawRem();drawEcl();drawMet();calc()}
