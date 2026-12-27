/* ===== ⏰ Radio deșteptător ===== */
const alarm_KEY='ubq_alarm',alarm_LATE=6e5,alarm_MAX=18e5;
const alarm_DAYS=[[1,'Lu','luni'],[2,'Ma','marți'],[3,'Mi','miercuri'],[4,'Jo','joi'],[5,'Vi','vineri'],[6,'Sâ','sâmbătă'],[0,'Du','duminică']];
/* 10 ms de liniște: la prima atingere „deblochează” elementul audio (iPhone/iPad) */
const alarm_QUIET='data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
/* temporizator propriu (nu xT, pe care start() îl șterge) */
let alarm_cfg=null,alarm_ring=null,alarm_timer=0,alarm_ac=null,alarm_lock=null,alarm_locking=false,alarm_ui=null,alarm_hooked=false,alarm_primed=false;

const alarm_hm=t=>new Date(t).toLocaleTimeString('ro',{hour:'2-digit',minute:'2-digit'});
const alarm_when=t=>new Date(t).toLocaleDateString('ro',{weekday:'long',day:'numeric',month:'long'})+', ora '+alarm_hm(t);
function alarm_in(ms){const m=Math.max(1,Math.ceil(ms/6e4)),h=Math.floor(m/60);return h>=48?`peste ${Math.round(h/24)} zile`:`peste ${h?h+' h ':''}${m%60} min`}
/* prima oră HH:MM (locală) de după „from”, în zilele alese (0 = duminică); fără zile = prima ocazie */
function alarm_next(time,days,from){const[h,m]=time.split(':').map(Number);
 for(let k=0;k<8;k++){const d=new Date(from);d.setDate(d.getDate()+k);d.setHours(h,m,0,0);
  if(d.getTime()>from&&(!days.length||days.includes(d.getDay())))return d.getTime()}
 return 0}
function alarm_load(){const d={on:false,time:'07:00',days:[],src:'fav',cc:'',st:null,vol:.8,ramp:60,snooze:9,wake:false,next:0,zz:0},c=Object.assign({},d,store.get(alarm_KEY,d));
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.time))c.time=d.time;
 c.on=c.on===true;c.days=Array.isArray(c.days)?c.days.filter(x=>Number.isInteger(x)&&x>=0&&x<7):[];
 if(!c.st||typeof c.st.name!=='string'||!/^https?:\/\//i.test(c.st.url_resolved))c.st=null;
 if(!(c.vol>0&&c.vol<=1))c.vol=d.vol;
 for(const k of['ramp','next','zz'])if(!(Number.isFinite(c[k])&&c[k]>=0))c[k]=d[k];
 if(!(c.snooze>0&&c.snooze<=60))c.snooze=d.snooze;
 return c}
const alarm_save=()=>store.set(alarm_KEY,alarm_cfg);
function alarm_arm(){const need=!!(alarm_ring||alarm_cfg.on);
 if(need&&!alarm_timer)alarm_timer=setInterval(alarm_tick,1000);
 else if(!need&&alarm_timer){clearInterval(alarm_timer);alarm_timer=0}
 alarm_wake()}
function alarm_schedule(){const c=alarm_cfg;c.zz=0;c.next=c.on?alarm_next(c.time,c.days,Date.now()):0;alarm_save();alarm_arm();alarm_ui?.()}
/* după o sonerie încheiată: următoarea repetare sau oprire */
function alarm_advance(){const c=alarm_cfg;c.zz=0;
 if(c.on&&c.days.length)c.next=alarm_next(c.time,c.days,Date.now());else{c.on=false;c.next=0}
 alarm_save()}
function alarm_tick(){if(alarm_ring)return alarm_step();
 const c=alarm_cfg,now=Date.now();
 if(c.on){if(!c.next&&!c.zz){c.next=alarm_next(c.time,c.days,now);alarm_save()}
  const due=c.zz||c.next;
  if(now>=due){if(now-due<=alarm_LATE)return alarm_fire(c.zz?'snooze':'alarm');
   alarm_advance();alarm_note(`⏰ Alarma de ${alarm_when(due)} a fost ratată: aplicația era închisă sau suspendată.`)}}
 if(!c.on)alarm_arm();
 alarm_ui?.()}

function alarm_ctx(){try{const C=window.AudioContext||window.webkitAudioContext;if(C&&!alarm_ac)alarm_ac=new C();alarm_ac?.resume()?.catch(()=>{})}catch{}}
/* de apelat dintr-un gest al utilizatorului: permite apoi sunetul pornit de temporizator */
function alarm_prime(){alarm_ctx();
 if(alarm_primed||radios.length||au.getAttribute('src'))return;alarm_primed=true;
 const end=()=>{if(au.getAttribute('src')===alarm_QUIET){au.removeAttribute('src');au.load()}};
 au.src=alarm_QUIET;au.play()?.then(end,end)}
const alarm_stations=cc=>(CAT?.radio||[]).filter(s=>s[2]===cc&&usable(s[1])&&!deadSet.has(s[1])).map(toRadio);
/* postul ales, apoi rezerve: favoritele și cele mai ascultate posturi din aceeași țară */
function alarm_list(){const c=alarm_cfg,seen=new Set(),out=[];
 for(const s of[c.st,...rfav,...alarm_stations(c.st?.cc||c.cc).slice(0,5)])if(s?.url_resolved&&!seen.has(s.url_resolved)){seen.add(s.url_resolved);out.push(s)}
 return out.slice(0,8)}
function alarm_level(){const c=alarm_cfg,p=c.ramp?Math.min(1,(Date.now()-alarm_ring.at)/(c.ramp*1000)):1;return c.vol*(.1+.9*p*p)}
function alarm_play(){const l=alarm_list();if(!l.length)return false;
 radios=l;au.muted=false;$('rm').textContent='🔊';rhunt=l.length-1;
 playRadio(0);au.volume=alarm_level();return true}
/* semnal de rezervă generat în browser, când radioul nu se aude */
function alarm_beep(v){const a=alarm_ac;if(!a)return false;if(a.state!=='running'){alarm_ctx();return false}
 for(let k=0;k<3;k++){const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+k*.25;o.type='triangle';o.frequency.value=k<2?880:1320;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.linearRampToValueAtTime(0,t+.18);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.2)}
 return true}

function alarm_fire(mode){if(alarm_ring)return;
 const c=alarm_cfg,now=Date.now(),test=mode==='test';
 $('alarm_note')?.remove();
 /* închide ce acoperă ecranul, prinde tastele sau scoate sunet */
 try{if(zap.active())zap.exit();if(!$('cine').hidden)$('cexit').click();for(let k=0;k<3&&!$('tvg').hidden;k++)window.tvgKey?.({keyCode:27});if(!$('viz').hidden)$('vzx').click()}catch{}
 if(document.fullscreenElement)document.exitFullscreen?.()?.catch(()=>{});
 /* temporizatorul de somn nu trebuie să oprească alarma */
 try{stopTV();document.querySelectorAll('audio,video').forEach(m=>{if(m!==au)m.pause()});sleep(0);for(const id of['sl','rsl'])if($(id))$(id).value='0'}catch{}
 const btn=(t,f)=>{const b=B(t,f);b.style.cssText='display:block;width:100%;max-width:480px;margin:10px auto;padding:20px;font-size:1.4rem;text-align:center';return b};
 const r=alarm_ring={mode,at:now,heard:now,pos:-1,tried:0,tap:0,blocked:false,radio:false,clock:el('div'),name:el('p'),say:el('p',{role:'status'})};
 r.clock.style.cssText='font-size:4rem;font-weight:700';
 r.go=btn('🔊 Apasă aici ca să pornească sunetul',alarm_unblock);r.go.style.background='#ffd166';r.go.style.color='#101828';
 r.goBox=el('div',{hidden:true},r.go);
 const off=btn(test?'⏹ Oprește testul':'⏹ Oprește alarma',()=>alarm_stop(false)),zz=test?null:btn(`😴 Amână ${c.snooze} min`,alarm_snooze);
 r.main=zz||off;
 r.dlg=el('dialog',{},el('h2',{textContent:test?'⏰ Test de alarmă':'⏰ Trezirea!'}),r.clock,r.name,r.say,r.goBox,...[zz,off,btn('📻 Oprește soneria, las radioul',()=>alarm_stop(true))].filter(Boolean));
 r.dlg.setAttribute('aria-label','Alarma sună');
 r.dlg.style.cssText='position:fixed;top:0;left:0;width:100%;height:100%;max-width:100%;max-height:100%;margin:0;padding:16px;box-sizing:border-box;overflow:auto;border:0;border-radius:0;background:#0b1220;color:#eef2fb;text-align:center;z-index:10000';
 /* Esc sau „Înapoi” pe telecomandă = amânare, nu oprire */
 r.dlg.onclose=()=>{if(alarm_ring===r)alarm_snooze()};
 document.body.append(r.dlg);if(r.dlg.showModal)r.dlg.showModal();else r.dlg.setAttribute('open','');
 /* dacă radioul nu poate fi pornit, alarma tot trebuie să sune */
 alarm_ctx();try{r.radio=alarm_play()}catch{}if(!r.radio)r.heard=0;
 r.name.textContent=r.radio?'📻 '+radios[0].name:'Niciun post disponibil';
 r.main.focus();alarm_arm();alarm_step()}
function alarm_step(){const r=alarm_ring,c=alarm_cfg,now=Date.now();
 /* o alarmă reală are prioritate față de un test rămas deschis */
 if(r.mode==='test'&&c.on&&now>=(c.zz||c.next)){alarm_end(false);return alarm_tick()}
 if(now-r.at>alarm_MAX){alarm_stop(false);return alarm_note('⏰ Alarma a sunat 30 de minute și s-a oprit singură.')}
 const v=alarm_level(),t=au.currentTime,live=r.radio&&!au.paused&&au.readyState>2&&t!==r.pos;
 r.pos=t;au.volume=v;r.clock.textContent=alarm_hm(now);
 if(live){r.heard=now;r.blocked=false;r.name.textContent='📻 '+(radios[ri]?.name||'')}
 /* dacă radioul nu curge de 20 s, sună semnalul de rezervă */
 const mute=now-r.heard>2e4,beep=mute&&alarm_beep(v);
 if(r.radio&&au.paused&&now-r.at>1500&&now-r.tried>4000){r.tried=now;au.play()?.catch(e=>{if(e.name==='NotAllowedError')r.blocked=true})}
 const ask=(r.blocked||mute&&!beep)&&now-r.tap>3000;
 if(ask===r.goBox.hidden){r.goBox.hidden=!ask;(ask?r.go:r.main).focus()}
 /* „pauză” din căști sau de pe ecranul blocat = amânare */
 try{navigator.mediaSession?.setActionHandler('pause',alarm_snooze)}catch{}
 const msg=ask?'Browserul a blocat sunetul. Apasă butonul galben.':live?'Se aude radioul.':beep?'Radioul nu răspunde: sună semnalul de rezervă.':'Pornesc radioul…';
 if(r.say.textContent!==msg)r.say.textContent=msg}
function alarm_unblock(){const r=alarm_ring;if(!r)return;alarm_ctx();r.blocked=false;r.tap=Date.now();au.muted=false;
 if(r.radio){if(au.getAttribute('src')||au.firstElementChild)au.play()?.catch(()=>{if(alarm_ring===r)alarm_play()});else alarm_play()}
 r.goBox.hidden=true;r.main.focus()}
function alarm_end(keep){const r=alarm_ring;if(!r)return;alarm_ring=null;
 try{r.dlg.close?.()}catch{}r.dlg.remove();
 rhunt=0;au.volume=alarm_cfg.vol;try{navigator.mediaSession?.setActionHandler('pause',()=>au.pause())}catch{}
 if(!keep){stopRadio();$('radio').hidden=true}else if(au.paused)au.play()?.catch(()=>{});
 alarm_arm();alarm_ui?.()}
function alarm_stop(keep){if(!alarm_ring)return;if(alarm_ring.mode!=='test')alarm_advance();alarm_end(keep)}
function alarm_snooze(){const r=alarm_ring,c=alarm_cfg;if(!r)return;
 if(r.mode==='test')return alarm_stop(false);
 c.on=true;c.zz=Date.now()+c.snooze*6e4;alarm_save();alarm_end(false);
 alarm_note(`😴 Alarmă amânată: sună din nou la ${alarm_hm(c.zz)}.`,B('✖ Renunț la amânare',alarm_cancel))}
function alarm_cancel(){$('alarm_note')?.remove();alarm_advance();alarm_arm();alarm_ui?.()}
function alarm_note(text,...btns){$('alarm_note')?.remove();
 const x=B('✕',()=>n.remove()),n=el('div',{id:'alarm_note',role:'alert'},el('span',{textContent:text}),...btns,x);
 x.setAttribute('aria-label','Închide mesajul');
 n.style.cssText='position:fixed;top:8px;left:8px;right:8px;z-index:9998;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px;border:2px solid var(--ac);border-radius:10px;background:var(--card);color:var(--tx)';
 document.body.append(n);return n}

const alarm_awake=()=>!!(alarm_ring||alarm_cfg?.on&&alarm_cfg.wake);
async function alarm_wake(){
 if(!alarm_awake()){const l=alarm_lock;alarm_lock=null;l?.release()?.catch(()=>{});return}
 if(alarm_lock||alarm_locking||!navigator.wakeLock||document.visibilityState!=='visible')return;
 alarm_locking=true;
 try{const l=await navigator.wakeLock.request('screen');alarm_lock=l;l.addEventListener?.('release',()=>{if(alarm_lock===l){alarm_lock=null;alarm_ui?.()}})}catch{}
 alarm_locking=false;
 if(!alarm_awake())alarm_wake();else alarm_ui?.()}
function alarm_hook(){if(alarm_hooked)return;alarm_hooked=true;
 const touch=()=>{if(!alarm_cfg.on&&!alarm_ring)return;alarm_prime();const n=$('alarm_note');if(n?.dataset.tap)n.remove()};
 addEventListener('click',touch,true);addEventListener('keydown',touch,true);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&(alarm_cfg.on||alarm_ring)){alarm_tick();alarm_wake()}});
 addEventListener('storage',e=>{if(e.key===alarm_KEY){Object.assign(alarm_cfg,alarm_load());alarm_arm();alarm_ui?.()}})}
/* de apelat o dată, după ce catalogul este încărcat */
function alarm_boot(){alarm_cfg??=alarm_load();alarm_hook();const c=alarm_cfg,now=Date.now();if(!c.on)return;
 /* recalculează ora viitoare (de exemplu, după schimbarea fusului orar) */
 if(!c.zz&&c.next>now+6e4){c.next=alarm_next(c.time,c.days,now);alarm_save()}
 alarm_arm();const due=c.zz||c.next;
 if(due>now&&!navigator.userActivation?.hasBeenActive)alarm_note(`⏰ Alarmă activă: ${alarm_when(due)}. Atinge o dată ecranul (sau apasă o tastă) ca sunetul să poată porni singur.`).dataset.tap='1';
 alarm_tick()}
/* true cât o reîncărcare automată a paginii ar strica alarma */
function alarm_busy(){return!!(alarm_ring||alarm_cfg?.on)}

function mod_alarm(){start();alarm_cfg??=alarm_load();alarm_hook();
 const c=alarm_cfg,cclist=[...new Set((CAT?.radio||[]).filter(s=>s[2]&&usable(s[1])).map(s=>s[2]))].sort((a,b)=>cName(a).localeCompare(cName(b),'ro'));
 if(!cclist.includes(c.cc))c.cc=[$('cc')?.value,radios[ri]?.cc,'RO'].find(x=>cclist.includes(x))||cclist[0]||'';
 if(!c.st&&!rfav.length)c.src='cc';
 const set=(e,t)=>{if(e.textContent!==t)e.textContent=t};
 const row=(...k)=>{const d=el('div',{},...k);d.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0';return d};
 const status=el('p'),awake=el('p'),picked=el('p');
 const saved=()=>{alarm_save();paint()},resched=()=>c.on?alarm_schedule():saved();
 const time=el('input',{type:'time',value:c.time,'aria-label':'Ora alarmei'});time.style.cssText='font-size:2rem;width:auto';
 time.onchange=()=>{if(/^\d\d:\d\d/.test(time.value)){c.time=time.value.slice(0,5);resched()}};
 const shift=m=>{const[h,i]=c.time.split(':').map(Number),t=(h*60+i+m+1440)%1440;c.time=time.value=[t/60|0,t%60].map(x=>String(x).padStart(2,'0')).join(':');resched()};
 const setDays=l=>{c.days=l;resched()};
 const days=alarm_DAYS.map(([d,s,full])=>{const b=B(s,()=>setDays(c.days.includes(d)?c.days.filter(x=>x!==d):[...c.days,d]));b.setAttribute('aria-label',full);return b});
 const src=el('select',{'aria-label':'De unde vine postul'},el('option',{value:'fav',textContent:`★ Din favorite (${rfav.length})`}),el('option',{value:'cc',textContent:'🌍 Din țara aleasă'}));src.value=c.src;
 const ccs=el('select',{'aria-label':'Țara posturilor'},...cclist.map(x=>el('option',{value:x,textContent:cName(x)})));ccs.value=c.cc;
 const ccBox=el('div',{},ccs),q=el('input',{type:'search',placeholder:'Filtrează posturile după nume'}),sts=el('select',{'aria-label':'Postul de radio'});
 let list=[];
 const source=()=>c.src==='fav'?rfav:alarm_stations(c.cc);
 const pick=s=>{if(s)c.st={name:s.name,url_resolved:s.url_resolved,cc:s.cc||'',hls:s.hls,lg:s.lg||''}};
 const fill=()=>{const f=norm(q.value.trim());list=source().filter(s=>!f||norm(s.name).includes(f)).slice(0,200);
  sts.replaceChildren(el('option',{value:-1,textContent:list.length?'— alege postul —':c.src==='fav'?'Nu ai favorite aici (apasă ☆ în bara radio)':'Niciun post'}),...list.map((s,i)=>el('option',{value:i,textContent:s.name})));
  sts.value=list.findIndex(s=>s.url_resolved===c.st?.url_resolved);
  ccBox.hidden=c.src!=='cc';
  set(picked,c.st?`Post ales: ${c.st.name}${c.st.cc?' · '+land(c.st.cc):''}`:'Niciun post ales: alarma va lua primul post din listă.')};
 sts.onchange=()=>{pick(list[+sts.value]);saved();fill()};
 src.onchange=()=>{c.src=src.value;saved();fill()};
 ccs.onchange=()=>{c.cc=ccs.value;q.value='';saved();fill()};
 q.oninput=fill;
 const choose=(label,vals,cur,fmt,put)=>{const s=el('select',{'aria-label':label},...vals.map(v=>el('option',{value:v,textContent:fmt(v)})));s.value=cur;if(s.selectedIndex<0)s.selectedIndex=0;s.onchange=()=>{put(+s.value);saved()};return el('label',{},label+': ',s)};
 const wake=el('input',{type:'checkbox',checked:c.wake,'aria-label':'Ține ecranul aprins cât alarma e activă'});wake.style.width='auto';
 wake.onchange=()=>{c.wake=wake.checked;saved();alarm_wake()};
 const ready=()=>{if(!c.st){pick(source()[0]||alarm_stations(c.cc)[0]||rfav[0]);alarm_save();fill()}alarm_prime()};
 const toggle=B('',()=>{c.on=!c.on;if(c.on)ready();alarm_schedule()});
 const zzBox=el('div',{},B('✖ Renunț la amânare',alarm_cancel));
 function paint(){if(!status.isConnected){if(alarm_ui===paint)alarm_ui=null;return}
  const due=c.zz||c.next,now=Date.now();
  set(status,!c.on?'⏹ Alarma este dezactivată.':c.zz?`😴 Amânată: sună la ${alarm_hm(c.zz)} (${alarm_in(c.zz-now)}).`:`✅ Sună ${alarm_when(due)} (${alarm_in(due-now)}${c.days.length?'':', o singură dată'}).`);
  set(toggle,c.on?'⛔ Dezactivează alarma':'✅ Activează alarma');
  set(awake,!c.on||!c.wake?'':alarm_lock?'Ecranul rămâne aprins.':'⚠ Ecranul nu este ținut aprins acum (browser neacceptat, economisire de energie sau fereastră ascunsă).');
  zzBox.hidden=!(c.on&&c.zz);
  alarm_DAYS.forEach(([d,s],k)=>{const on=c.days.includes(d);set(days[k],(on?'✓ ':'')+s);days[k].setAttribute('aria-pressed',on)});
  if(time.value!==c.time&&document.activeElement!==time)time.value=c.time}
 alarm_ui=paint;
 panel('⏰ Radio deșteptător',status,
  row(time,...[[-60,'−1 h'],[-5,'−5 min'],[5,'+5 min'],[60,'+1 h']].map(([m,t])=>B(t,()=>shift(m)))),
  el('h3',{textContent:'Zile de repetare'}),row(...days),
  row(B('Zile lucrătoare',()=>setDays([1,2,3,4,5])),B('Weekend',()=>setDays([6,0])),B('Zilnic',()=>setDays([0,1,2,3,4,5,6])),B('O singură dată',()=>setDays([]))),
  el('h3',{textContent:'Postul de trezire'}),row(src),ccBox,row(q),row(sts),picked,
  el('h3',{textContent:'Sunet'}),
  row(choose('Volum final',[.3,.5,.65,.8,1],c.vol,v=>Math.round(v*100)+'%',v=>c.vol=v),
   choose('Volum crescător',[0,30,60,180,300],c.ramp,v=>!v?'nu':v<60?v+' s':v/60+' min',v=>c.ramp=v),
   choose('Amânare',[5,9,10,15,20],c.snooze,v=>v+' min',v=>c.snooze=v)),
  el('label',{className:'chk'},wake,' Ține ecranul aprins cât alarma e activă'),awake,
  row(toggle,B('▶ Încearcă acum',()=>{ready();alarm_fire('test')})),zzBox,
  P('Limite: alarma sună numai cât UBIQUA rămâne deschisă (filă sau aplicație instalată) și dispozitivul nu o suspendă. Ține-l la încărcat, cu ecranul aprins; cu ecranul blocat sau fila în fundal, semnalul poate întârzia ori lipsi. După reîncărcarea paginii, atinge o dată ecranul, altfel browserul poate bloca sunetul.'),
  P('Pe iPhone și iPad volumul nu poate fi modificat din pagină, deci volumul crescător nu funcționează. Dacă postul nu răspunde se încearcă altele, apoi sună un semnal generat de aplicație. Pentru treziri importante pune și alarma telefonului.'));
 fill();paint()}

/* ===== 🕰 Ora în lume ===== */
const worldclock_KEY='ubq_wclock',worldclock_FMT=new Map();
const worldclock_CITIES=[['București','Europe/Bucharest'],['Chișinău','Europe/Chisinau'],['Londra','Europe/London'],['Dublin','Europe/Dublin'],['Lisabona','Europe/Lisbon'],['Madrid','Europe/Madrid'],['Paris','Europe/Paris'],['Bruxelles','Europe/Brussels'],['Berlin','Europe/Berlin'],['Roma','Europe/Rome'],['Viena','Europe/Vienna'],['Atena','Europe/Athens'],['Istanbul','Europe/Istanbul'],['Moscova','Europe/Moscow'],['Cairo','Africa/Cairo'],['Nairobi','Africa/Nairobi'],['Johannesburg','Africa/Johannesburg'],['Tel Aviv','Asia/Jerusalem'],['Dubai','Asia/Dubai'],['Delhi','Asia/Kolkata'],['Bangkok','Asia/Bangkok'],['Singapore','Asia/Singapore'],['Hong Kong','Asia/Hong_Kong'],['Beijing','Asia/Shanghai'],['Seul','Asia/Seoul'],['Tokyo','Asia/Tokyo'],['Sydney','Australia/Sydney'],['Auckland','Pacific/Auckland'],['Honolulu','Pacific/Honolulu'],['Los Angeles','America/Los_Angeles'],['Mexico City','America/Mexico_City'],['Chicago','America/Chicago'],['New York','America/New_York'],['Toronto','America/Toronto'],['São Paulo','America/Sao_Paulo'],['Buenos Aires','America/Argentina/Buenos_Aires']];
/* noapte, rezonabil, în intervalul ales */
const worldclock_CELL=['background:#2d333b;color:#cdd5e0','background:#f2cc60;color:#1f1600','background:#1a7f37;color:#fff;font-weight:700'];
const worldclock_2=n=>String(n).padStart(2,'0');
const worldclock_hm=m=>worldclock_2(m/60|0)+':'+worldclock_2(m%60);
const worldclock_utc=m=>(m<0?'−':'+')+(Math.abs(m)/60|0)+(m%60?':'+worldclock_2(Math.abs(m%60)):'');
function worldclock_valid(z){try{new Intl.DateTimeFormat('en-US',{timeZone:z});return true}catch{return false}}
/* ora din fusul z la momentul t: ziua locală (ca UTC), minutul zilei, decalajul față de UTC în minute */
function worldclock_at(z,t){let f=worldclock_FMT.get(z);
 if(!f){f=new Intl.DateTimeFormat('en-US',{timeZone:z,hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});worldclock_FMT.set(z,f)}
 const o={};for(const p of f.formatToParts(t))o[p.type]=+p.value;
 const day=Date.UTC(o.year,o.month-1,o.day),min=o.hour%24*60+o.minute;
 return{day,min,off:Math.round((day+min*6e4-Math.floor(t/6e4)*6e4)/6e4)}}
/* ora care începe la minutul „min”: 2 = toată în interval, 1 = între 07 și 23, 0 = noapte */
function worldclock_rank(min,from,to){const fits=(a,b)=>min>=a*60&&min+60<=b*60;return fits(from,to)?2:fits(Math.min(from,7),Math.max(to,23))?1:0}
function worldclock_spans(hours){const out=[];for(const h of hours){const l=out[out.length-1];if(l&&l[1]===h)l[1]=h+1;else out.push([h,h+1])}return out.map(([a,b])=>`${worldclock_hm(a*60)}–${worldclock_hm(b*60)}`).join(', ')}
function worldclock_load(me){const s=store.get(worldclock_KEY,{}),hour=(v,d,a,b)=>Number.isInteger(v)&&v>=a&&v<=b?v:d;
 let list=Array.isArray(s.list)?s.list.filter(x=>x&&typeof x.n==='string'&&typeof x.z==='string'&&worldclock_valid(x.z)).slice(0,12):null;
 if(!list){const name=z=>worldclock_CITIES.find(c=>c[1]===z)?.[0]||z.split('/').pop().replace(/_/g,' ');
  list=[...new Set([me,'Europe/London','America/New_York','Asia/Tokyo'])].map(z=>({z,n:name(z)}))}
 const from=hour(s.from,9,0,23),to=hour(s.to,18,1,24);
 return{list,from,to:to>from?to:from+1}}

function mod_worldclock(){start();
 let me='Europe/Bucharest';
 try{const z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(z&&worldclock_valid(z))me=z;worldclock_at(me,Date.now())}
 catch{return panel('🕰 Ora în lume',P('Browserul acesta nu știe să calculeze fusurile orare.'))}
 const cfg=worldclock_load(me),keep=()=>store.set(worldclock_KEY,cfg),set=(e,t)=>{if(e.textContent!==t)e.textContent=t};
 const row=(...k)=>{const d=el('div',{},...k);d.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0';return d};
 const link=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
 const today=()=>{const d=new Date();return`${d.getFullYear()}-${worldclock_2(d.getMonth()+1)}-${worldclock_2(d.getDate())}`};
 const list=el('ul'),note=el('p',{role:'status'}),found=el('div',{className:'bar'}),sum=el('p',{role:'status'}),wrap=el('div'),detail=el('div',{role:'status'});
 list.style.cssText='list-style:none;padding:0';wrap.style.overflowX='auto';
 const date=el('input',{type:'date',value:today(),'aria-label':'Ziua apelului'});
 const day=()=>{const[y,m,d]=(date.value||today()).split('-').map(Number);return{at:h=>new Date(y,m-1,d,h).getTime(),ref:Date.UTC(y,m-1,d)}};
 let rows=[],heads=[];
 const tick=()=>{const t=Date.now(),mine=worldclock_at(me,t),h=(date.value||today())===today()?new Date().getHours():-1;
  for(const r of rows){const l=worldclock_at(r.z,t),d=l.off-mine.off;
   set(r.time,worldclock_hm(l.min));
   set(r.info,`${l.min>=420&&l.min<1200?'☀️':'🌙'} ${new Date(l.day).toLocaleDateString('ro',{weekday:'long',timeZone:'UTC'})} · UTC${worldclock_utc(l.off)} · ${d?worldclock_utc(d)+' h față de tine':'aceeași oră cu tine'}`)}
  heads.forEach((b,k)=>b.style.boxShadow=k===h?'0 0 0 3px var(--ac)':'')};
 const show=h=>{const{at,ref}=day(),t=at(h);
  const text=new Date(t).toLocaleDateString('ro',{weekday:'long',day:'numeric',month:'long'})+`, ora mea ${worldclock_hm(new Date(t).getHours()*60)}: `+cfg.list.map(c=>{const l=worldclock_at(c.z,t),s=Math.round((l.day-ref)/864e5);return`${c.n} ${worldclock_hm(l.min)}${s?s>0?' (a doua zi)':' (cu o zi înainte)':''}`}).join(' · ');
  const cp=B('📋 Copiază',async()=>{try{await navigator.clipboard.writeText(text);cp.textContent='✓ Copiat'}catch{prompt('Copiază textul:',text)}});
  detail.replaceChildren(P(text),cp)};
 const paintGrid=()=>{detail.replaceChildren();heads=[];
  const{at,ref}=day(),n=cfg.list.length,hours=[...Array(24).keys()],count=hours.map(()=>0);
  if(!n){wrap.replaceChildren();return set(sum,'Adaugă cel puțin un oraș.')}
  const cell=(tag,text,css,...k)=>{const e=el(tag,{textContent:text},...k);e.style.cssText='text-align:center;padding:4px;border:1px solid var(--ln);'+css;return e};
  const name=t=>cell('th',t,'position:sticky;left:0;background:var(--card);text-align:left');
  const body=cfg.list.map(c=>el('tr',{},name(c.n),...hours.map(h=>{const l=worldclock_at(c.z,at(h)),r=worldclock_rank(l.min,cfg.from,cfg.to),s=Math.round((l.day-ref)/864e5);if(r===2)count[h]++;
    const td=cell('td',worldclock_2(l.min/60|0)+(l.min%60?':'+worldclock_2(l.min%60):''),worldclock_CELL[r]);
    if(s)td.append(el('sup',{textContent:s>0?'+1':'−1'}));return td})));
  heads=hours.map(h=>{const label=worldclock_2(new Date(at(h)).getHours()),b=B(label,()=>show(h));b.setAttribute('aria-label','Detalii pentru ora '+label);b.style.cssText='margin:0;padding:4px;min-width:34px;min-height:36px;width:auto;text-align:center';return b});
  const table=el('table',{},el('tr',{},name('Ora ta'),...heads.map(b=>cell('th','','',b))),...body,el('tr',{},name('Toți'),...count.map(x=>cell('td',x===n?'✓':String(x),x===n?worldclock_CELL[2]:''))));
  table.style.cssText='border-collapse:collapse;white-space:nowrap;font-size:.85rem';
  wrap.replaceChildren(table);
  const all=hours.filter(h=>count[h]===n),best=Math.max(...count),mineH=l=>worldclock_spans(l.map(h=>new Date(at(h)).getHours()));
  set(sum,all.length?`🟢 Ore bune pentru toți (ora ta): ${mineH(all)}.`:best?`Nicio oră nu prinde toate orașele în interval. Cel mai bine, ${best} din ${n}, la ora ta: ${mineH(hours.filter(h=>count[h]===best))}.`:'Niciun oraș nu este în intervalul ales în această zi.');
  tick()};
 const paintList=()=>{rows=cfg.list.map((c,k)=>{const time=el('b'),info=el('small'),del=B('✕',()=>{cfg.list.splice(k,1);keep();paintList();paintGrid();rows[Math.min(k,rows.length-1)]?.del.focus()});
   del.setAttribute('aria-label','Șterge '+c.n);time.style.cssText='font-size:1.5rem';
   const li=el('li',{},time,el('b',{textContent:c.n}),info,del);li.style.cssText='display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:4px 0;border-bottom:1px solid var(--ln)';
   return{z:c.z,time,info,del,li}});
  list.replaceChildren(...rows.map(r=>r.li))};
 const q=el('input',{type:'search',placeholder:'Adaugă un oraș sau un fus orar…'});
 const add=(n,z)=>{if(!worldclock_valid(z))return set(note,'Acest browser nu cunoaște fusul '+z+'.');
  if(cfg.list.some(c=>c.z===z&&c.n===n))return set(note,n+' este deja în listă.');
  if(cfg.list.length>=12)return set(note,'Lista are deja 12 orașe. Șterge unul.');
  cfg.list.push({n,z});keep();found.replaceChildren();q.value='';set(note,n+' a fost adăugat.');paintList();paintGrid();q.focus()};
 let seq=0;
 const search=async()=>{const s=q.value.trim(),k=norm(s),my=++seq;if(!s)return;
  let zones=[];try{zones=Intl.supportedValuesOf('timeZone')}catch{}
  const has=z=>norm(z.replace(/_/g,' ')).includes(k);
  const local=[...worldclock_CITIES.filter(([n,z])=>norm(n).includes(k)||has(z)).map(([n,z])=>[n,z,`${n} (${z})`]),
   ...zones.filter(z=>has(z)&&!worldclock_CITIES.some(c=>c[1]===z)).map(z=>[z.split('/').pop().replace(/_/g,' '),z,z])].slice(0,6);
  const buttons=l=>l.map(([n,z,label])=>B('＋ '+label,()=>add(n,z)));
  found.replaceChildren(...buttons(local));set(note,'Caut…');
  try{const j=await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=6&language=ro&name='+encodeURIComponent(s));
   if(my!==seq||!found.isConnected)return;
   const web=(Array.isArray(j?.results)?j.results:[]).filter(r=>typeof r?.name==='string'&&typeof r.timezone==='string').map(r=>[r.name,r.timezone,`${[r.name,r.admin1,r.country].filter(x=>typeof x==='string').join(', ')} (${r.timezone})`]);
   found.append(...buttons(web));set(note,local.length||web.length?'Alege un rezultat ca să-l adaugi.':'Nu am găsit orașul.')}
  catch{if(my===seq&&found.isConnected)set(note,local.length?'Căutarea online nu merge acum; vezi rezultatele de mai sus.':'Nu am găsit orașul în lista locală, iar căutarea online nu merge acum.')}};
 q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();search()}};
 const pickHour=(label,a,b,v,put)=>{const s=el('select',{'aria-label':label},...Array.from({length:b-a+1},(_,i)=>el('option',{value:a+i,textContent:worldclock_hm((a+i)*60)})));s.value=v;s.onchange=()=>{put(+s.value);from.value=cfg.from;to.value=cfg.to;keep();paintGrid()};return s};
 const from=pickHour('De la ora',0,23,cfg.from,v=>{cfg.from=v;if(cfg.to<=v)cfg.to=v+1}),to=pickHour('Până la ora',1,24,cfg.to,v=>{cfg.to=v;if(cfg.from>=v)cfg.from=v-1});
 date.onchange=paintGrid;
 panel('🕰 Ora în lume',list,row(q,B('🔎 Caută oraș',search)),found,note,
  el('h3',{textContent:'📞 Când putem suna?'}),row(el('label',{},'Ziua: ',date),el('label',{},'Între ',from),el('label',{},'și ',to)),sum,wrap,detail,
  P(`Coloanele sunt în ora ta (${me}). Verde: în intervalul ales; galben: în afara lui, dar între 07 și 23; gri: noapte. +1 / −1 înseamnă altă zi în orașul respectiv. Apasă o oră din capul tabelului ca să vezi și să copiezi propunerea.`),
  P('Orele vin din baza de fusuri a browserului, cu ora de vară inclusă. La „Caută oraș”, textul scris este trimis la Open-Meteo.'),
  el('p',{},link('Căutare orașe: Open-Meteo (CC BY 4.0)','https://open-meteo.com/'),' ',link('Date: GeoNames (CC BY 4.0)','https://www.geonames.org/')));
 paintList();paintGrid();
 xT.push(setInterval(()=>{if(list.isConnected)tick()},5000))}
