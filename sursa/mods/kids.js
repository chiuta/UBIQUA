/* ===== Colțul copiilor: strat separat pe tot ecranul, numai cu conținut ales; ieșire cu PIN ===== */
const kids_KEY='ubq_kids';
/* [nume, gazda oficială]: trebuie să se potrivească amândouă, iar canalul să fie în categoria „kids” */
const kids_TV=[[/^TraLaLa/i,/\.antenaplay\.ro$/],[/^PBS Kids$/i,/^livestream\.pbskids\.org$/],[/^DR Ramasjang$/i,/^drlive\d*hls\.akamaized\.net$/],[/^NRK Super$/i,/^nrk-live-no\.akamaized\.net$/],
 [/^ERT Kids$/i,/^ert-ucdn\.broadpeak-aas\.com$/],[/^ORF Kids$/i,/\.mdn\.ors\.at$/],[/^TRT [CÇ]ocuk$/i,/^tv-trtcocuk\.medya\.trt\.com\.tr$/],[/^EBS Kids$/i,/^ebsonair\.ebs\.co\.kr$/],
 [/^Balapan$/i,/^balapantv-stream\.qazcdn\.com$/],[/^SX3$/i,/\.3catdirectes\.cat$/],[/^TVG (Infantil|Pequerrechos|Cativos|Mocinos)$/i,/^crtvg-[\w-]+\.flumotion\.cloud$/],
 [/^Clan( Internacional)?$/i,/\.rtve\.es$/],[/^(CBeebies|CBBC)$/i,/^vs-cmaf-pushb-uk-live\.akamaized\.net$/],[/^TVOKids$/i,/^fastly\.live\.brightcove\.com$/]];
/* la radio: al treilea element = câte posturi ale mărcii (implicit 1), al patrulea = țara cerută */
const kids_RADIO=[[/^radio kids$/i,/^live\.radiokids\.ro$/],[/itsy ?bitsy/i,/\.itsybitsy\.ro$/],[/clasic radio[ _]?kids/i,/^live\.radioclasic\.com$/],[/dzieciom/i,/\.polskieradio\.pl$/],
 [/^rai radio kids/i,/\.rai\.it$/],[/junior/i,/^live\.slovakradio\.sk$/],[/^rádio junior/i,/^amp\.cesnet\.cz$/],[/meser[áa]di[óo]/i,/^mr-stream\.connectmedia\.hu$/],[/radio[ _]super/i,/\.nrk\.no$/],
 [/ramasjang/i,/\.dr\.dk$/],[/knattekanal/i,/\.sr\.se$/],[/zig ?zag/i,/\.rtp\.pt$/],[/ketnet/i,/\.vrtcdn\.be$/],[/petit france inter/i,/^stream\.radiofrance\.fr$/],[/^abc kids/i,/\.abc-cdn\.net\.au$/],
 [/rock.?the.?cradle/i,/\.publicradio\.org$/],[/^toggo/i,/^(radio\.toggo\.de|superrtl\.streamabc\.net)$/,3],[/^radio teddy/i,/^streamtdy\.ir-media-tec\.com$/,3],[/mdr tweens/i,/\.mdr\.de$/],[/^fun kids/i,/\.(sharp-stream|revma)\.com$/,2,'GB']];
/* natură, alese după nume: stații USGS din SUA (imagini fixe); [identificatorul din adresa imaginii, titlu] */
const kids_CAMS=[['UT_North_Fork_Virgin_River_near_Springdale','Râul Virgin, Parcul Național Zion'],['CO_Big_Thompson_bl_Moraine_Park_nr_Estes_Park','Parcul Național Rocky Mountain'],
 ['CO_Colorado_River_below_Baker_Gulch_nr_Grand_Lake','Râul Colorado, lângă izvoare'],['AK_Glacial_Lake_near_Nugget_LOOKING_UPSTREAM_GLACIER_VIEW','Lac și ghețar în Alaska'],
 ['AK_Wolverine_Glacier_24_MI_NE_of_Seward','Ghețarul Wolverine, Alaska'],['AK_Lemon_Creek_Glacier_Met_Station_nr_Juneau','Ghețarul Lemon Creek, Alaska'],['NY_Lake_Champlain_at_Port_Henry','Lacul Champlain'],
 ['NY_Skaneateles_Lake_at_Skaneateles','Lacul Skaneateles'],['MT_Yellowstone_River_at_Miles_City','Râul Yellowstone'],['WI_Lk_Superior_Site_2_Siskiwit_Harbor_at_Cornucopia','Lacul Superior'],
 ['MN_Pigeon_River_at_Middle_Falls_nr_Grand_Portage','Cascada de pe râul Pigeon'],['MI_Sarett_Nature_Center_Fen_met_station_Berrien_County','Mlaștina de la rezervația Sarett'],['CA_First_Mallard_Branch_nr_Fairfield','Mlaștina Suisun, California']];
const kids_TABS=[['tv','📺 Desene'],['radio','📻 Radio'],['nature','🌲 Natură']];
const kids_INTRO={tv:'Televiziuni pentru copii. Unele merg numai în țara lor.',radio:'Radiouri pentru copii, cu povești și cântece în mai multe limbi.',
 nature:'Imagini din natură (SUA). Sunt fotografii care se schimbă din când în când; când acolo e noapte, sunt întunecate.'};
const kids_BACK=[27,8,10009,461];
const kids_CSS=`#kids_layer{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483647;display:flex;flex-direction:column;background:#14213d;color:#fff;font-family:system-ui,sans-serif;text-align:center;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation}
#kids_layer button{font:inherit;font-weight:700;color:#14213d;background:#fff;border:4px solid #fff;border-radius:16px;margin:5px;padding:8px 16px;min-height:56px;min-width:56px;cursor:pointer}
#kids_layer button:focus{outline:4px solid #ffb703;outline-offset:2px;border-color:#ffb703}#kids_layer button[aria-pressed=true]{background:#ffb703;border-color:#ffb703}
#kids_layer h1{font-size:1.3rem;margin:4px 10px}#kids_layer h2{font-size:1.15rem;margin:6px}#kids_layer p{margin:6px 10px}
#kids_layer .kids_head{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;background:#1d3557;padding:4px}
#kids_layer .kids_main{flex:1 1 auto;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;padding:8px}
#kids_layer .kids_foot{font-size:12px;opacity:.85;padding:5px 8px;background:#0b132b}
#kids_layer .kids_grid{display:flex;flex-wrap:wrap;justify-content:center}
#kids_layer .kids_tile{display:flex;flex-direction:column;align-items:center;justify-content:center;width:210px;max-width:44vw;min-height:120px}
#kids_layer .kids_tile span{font-size:2.4rem}#kids_layer .kids_tile small{font-weight:400}
#kids_layer .kids_player{display:flex;flex-direction:column;height:100%}
#kids_layer .kids_screen{position:relative;flex:1 1 auto;min-height:110px;background:#000;border-radius:12px;overflow:hidden}
#kids_layer .kids_screen video,#kids_layer .kids_screen img{position:absolute;top:0;left:0;width:100%;height:100%;max-height:none;margin:0;object-fit:contain}
#kids_layer .kids_big{font-size:5rem;padding-top:6%}
#kids_layer .kids_pin{position:absolute;top:0;left:0;right:0;bottom:0;display:flex;overflow:auto;background:#0b132b}
#kids_layer .kids_box{margin:auto;padding:8px;max-width:340px}#kids_layer .kids_dots{font-size:2rem;letter-spacing:12px}
#kids_layer .kids_keys{display:flex;flex-wrap:wrap;justify-content:center;width:300px;margin:0 auto}
#kids_layer .kids_keys button{width:88px;height:66px;margin:6px;padding:0;font-size:1.6rem}
@media(max-height:560px){#kids_layer .kids_keys button{height:46px;min-height:46px;margin:3px 6px}#kids_layer .kids_box h2,#kids_layer .kids_box p{margin:2px}#kids_layer h1{display:none}}`;
let kids_S=null,kids_watching=false;

const kids_load=()=>store.get(kids_KEY,{});
const kids_locked=()=>{const s=kids_load();return!!(s.on&&typeof s.pin==='string')};
/* PIN-ul nu se păstrează în clar; nu este o măsură de securitate reală */
function kids_hash(pin,salt){const s=salt+':'+pin;let h=2166136261;for(let r=0;r<200;r++)for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36)}
const kids_host=u=>{try{return new URL(u).hostname}catch{return''}};
function kids_items(tab){if(!CAT)return null;
 const out=[],seen=new Set(),count=new Map();
 if(tab==='tv'){for(const c of CAT.tv){const r=kids_TV.find(x=>x[0].test(c[0]));if(!r||!c[2]||!c[2].includes('kids'))continue;
   const urls=c[3].filter(u=>usable(u)&&r[1].test(kids_host(u))),k=c[0].toLowerCase()+'|'+c[1];if(!urls.length||seen.has(k))continue;seen.add(k);
   out.push({kind:'tv',icon:'📺',name:c[0],cc:c[1],urls,credit:'Transmisie în direct a postului. Poate conține reclame.'})}}
 else if(tab==='radio'){for(const s of CAT.radio){const r=kids_RADIO.find(x=>x[0].test(s[0]));if(!r||!usable(s[1])||!r[1].test(kids_host(s[1]))||(r[3]&&s[2]!==r[3]))continue;
   const n=s[0].replace(/\(.*?\)/g,'').trim().toLowerCase(),u=s[1].split('?')[0];if(seen.has(n)||seen.has(u)||(count.get(r)||0)>=(r[2]||1))continue;seen.add(n).add(u);count.set(r,(count.get(r)||0)+1);
   out.push({kind:'radio',icon:'📻',name:s[0],cc:s[2],urls:[s[1]],hls:!!+s[6],credit:'Post de radio în direct. Poate conține reclame.'})}}
 else{const cams=new Map();for(const c of CAT.cams){if(c[5]!=='USGS HIVIS'||c[7]!=='i')continue;const m=/^https:\/\/usgs-nims-images\.s3\.amazonaws\.com\/\d+\/([^/]+)\//.exec(c[8]);if(m)cams.set(m[1],c[8])}
  return kids_CAMS.filter(([id])=>cams.has(id)).map(([id,name])=>({kind:'cam',icon:'🌲',name,sub:'SUA',urls:[cams.get(id)],credit:'Imagine: U.S. Geological Survey (USGS HIVIS).'}))}
 return out.map(x=>Object.assign(x,{sub:land(x.cc)})).sort((a,b)=>(a.cc!=='RO')-(b.cc!=='RO')||a.sub.localeCompare(b.sub,'ro')||a.name.localeCompare(b.name,'ro'))}

const kids_btn=(t,f,label)=>{const b=B(t,f);if(label)b.setAttribute('aria-label',label);return b};
function kids_focus(){const S=kids_S;if(!S)return;const at=S.pad?S.pad.node:S.main;(at.querySelector('button')||S.root.querySelector('button'))?.focus()}
function kids_stop(){const S=kids_S;if(!S)return;S.gen++;clearInterval(S.timer);try{S.hls?.destroy?.()}catch{}S.hls=null;const m=S.media;S.media=null;
 if(m){m.onerror=null;if(m.tagName!=='IMG'){m._t=(m._t||0)+1;m.pause();m.removeAttribute('src');m.load()}}}
function kids_render(){const S=kids_S;if(!S)return;kids_stop();S.idx=-1;
 for(const b of S.tabs)b.setAttribute('aria-pressed',String(b.dataset.tab===S.tab));
 const list=S.cache[S.tab]||(S.cache[S.tab]=kids_items(S.tab));S.list=list||[];
 S.main.replaceChildren(P(!list?'Se pregătește…':list.length?kids_INTRO[S.tab]:'Nu am găsit aici nimic potrivit în catalogul de acum.'),
  el('div',{className:'kids_grid'},...S.list.map((it,i)=>el('button',{className:'kids_tile',onclick:()=>kids_play(i)},el('span',{textContent:it.icon,'aria-hidden':'true'}),el('b',{textContent:it.name}),el('small',{textContent:it.sub})))));
 S.main.scrollTop=0;if(!S.pad)kids_focus()}
function kids_play(i){const S=kids_S;if(!S||!S.list.length)return;const n=S.list.length;kids_stop();S.idx=i=(i%n+n)%n;
 const it=S.list[i],gen=S.gen,screen=el('div',{className:'kids_screen'}),msg=el('p'),toggle=B('▶ Pornește',kids_toggle),next=kids_btn('⏭',()=>kids_play(i+1),'Următorul');
 msg.setAttribute('role','status');
 S.main.replaceChildren(el('div',{className:'kids_player'},el('h2',{textContent:`${it.icon} ${it.name} · ${it.sub}`}),screen,msg,
  el('div',{},B('◀ Înapoi',kids_back),kids_btn('⏮',()=>kids_play(i-1),'Anteriorul'),it.kind==='cam'?'':toggle,next),el('p',{},el('small',{textContent:it.credit}))));
 if(it.kind==='cam'){const m=el('img',{alt:it.name,draggable:false,onload:()=>msg.textContent='',onerror:()=>msg.textContent='Imaginea nu vine acum. Apasă ⏭ pentru alta.'});screen.append(m);S.media=m;
  const load=()=>{const src=it.urls[0]+'?t='+Math.floor(Date.now()/3e5);if(m.getAttribute('src')!==src)m.src=src};load();S.timer=setInterval(load,60000);next.focus();return}
 const tv=it.kind==='tv',m=el(tv?'video':'audio',{autoplay:true});
 if(tv){m.playsInline=true;m.setAttribute('playsinline','');m.disablePictureInPicture=true;m.setAttribute('disableremoteplayback','')}else screen.append(el('div',{className:'kids_big',textContent:'📻'}));
 screen.append(m);S.media=m;
 const sync=()=>toggle.textContent=m.paused?'▶ Pornește':'⏸ Pauză';for(const ev of['play','pause','playing'])m.addEventListener(ev,sync);m.addEventListener('playing',()=>msg.textContent='');
 msg.textContent='Se încarcă…';
 const load=k=>{const u=it.urls[k];S.hls=attach(m,u,it.hls||/\.m3u8/i.test(u),()=>{if(gen!==S.gen)return;if(k+1<it.urls.length)return load(k+1);msg.textContent='Nu merge acum (oprit sau blocat în țara ta). Apasă ⏭ pentru altul.'})};
 load(0);toggle.focus()}
function kids_toggle(){const m=kids_S?.media;if(m?.paused===true)m.play()?.catch?.(()=>{});else m?.pause?.()}
function kids_back(){const S=kids_S;if(!S)return;if(S.pad)return S.pad.cancel();if(S.idx<0)return;const i=S.idx;kids_render();S.main.querySelectorAll('button')[i]?.focus()}

/* telecomandă: săgețile mută focusul numai între butoanele stratului */
function kids_move(dx,dy){const S=kids_S,all=[...(S.pad?S.pad.node:S.root).querySelectorAll('button')].filter(b=>b.getClientRects().length),cur=document.activeElement;
 if(!all.includes(cur))return kids_focus();const a=cur.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best,bs=1e18;
 for(const e of all){if(e===cur)continue;const b=e.getBoundingClientRect(),x=b.left+b.width/2-ax,y=b.top+b.height/2-ay,main=x*dx+y*dy;if(main<4)continue;
  const gap=dx?Math.max(0,b.top-a.bottom,a.top-b.bottom):Math.max(0,b.left-a.right,a.left-b.right),s=main+gap*5+Math.abs(x*dy+y*dx)*.3;if(s<bs){bs=s;best=e}}
 if(best){best.focus();best.scrollIntoView({block:'nearest',inline:'nearest'})}}
function kids_code(k){const S=kids_S;if(!S)return false;
 const arrow={37:[-1,0],38:[0,-1],39:[1,0],40:[0,1]}[k];if(arrow){kids_move(...arrow);return true}
 if(S.pad){if(k>=48&&k<=57)S.pad.press(String(k-48));else if(k>=96&&k<=105)S.pad.press(String(k-96));else if((k===8||k===46)&&S.pad.len())S.pad.del();else if(kids_BACK.includes(k))S.pad.cancel();return true}
 if(kids_BACK.includes(k))kids_back();
 else if(S.idx>=0){if(k===10252||k===179)kids_toggle();else if(k===415)S.media?.play?.()?.catch?.(()=>{});else if(k===19)S.media?.pause?.();else if(k===413)kids_back();
  else if(k===427||k===34||k===417||k===176)kids_play(S.idx+1);else if(k===428||k===33||k===412||k===177)kids_play(S.idx-1)}
 else if(k===33||k===34)return false;
 return true}
/* true = tasta e consumată; false = își păstrează efectul din browser, dar aplicația nu o vede */
function kids_keydown(e){const S=kids_S;if(!S)return false;const k=e.keyCode;e.stopImmediatePropagation();
 if(e.ctrlKey||e.metaKey)return false;
 if(e.altKey)return k===37||k===39;
 if(k===9||(k>=112&&k<=123))return false;
 if(k===13||k===32){const a=document.activeElement;return!(a&&a.tagName==='BUTTON'&&S.root.contains(a))}
 return kids_code(k)}

function kids_padClose(){const S=kids_S;if(!S||!S.pad)return;S.pad.node.remove();S.pad=null;kids_focus()}
function kids_padOpen(title,hint,done,cancel){const S=kids_S;if(S.pad){S.pad.node.remove();S.pad=null}
 let v='';const dots=el('div',{className:'kids_dots'}),msg=el('p');msg.setAttribute('role','status');
 const draw=()=>{dots.textContent='●'.repeat(v.length)+'○'.repeat(4-v.length);dots.setAttribute('aria-label',`${v.length} din 4 cifre`)};
 const press=d=>{if(v.length>=4)return;v+=d;msg.textContent='';draw();if(v.length===4){const pin=v;v='';draw();done(pin,msg)}},del=()=>{v=v.slice(0,-1);draw()},digit=d=>B(d,()=>press(d));
 const keys=el('div',{className:'kids_keys'},...'123456789'.split('').map(digit),kids_btn('⌫',del,'Șterge cifra'),digit('0'),kids_btn('✕',cancel,'Renunță'));
 const node=el('div',{className:'kids_pin'},el('div',{className:'kids_box'},el('h2',{textContent:title}),P(hint),dots,msg,keys));
 S.root.append(node);S.pad={node,press,del,cancel,msg,len:()=>v.length};draw();kids_focus()}
function kids_askExit(){const left=()=>Math.ceil(((kids_load().until||0)-Date.now())/1000),wait=m=>m.textContent=`Prea multe încercări greșite. Așteaptă ${left()} secunde.`;
 kids_padOpen('🔒 PIN de părinte','Introdu PIN-ul pentru ieșire.',(pin,msg)=>{const s=kids_load();
  if(left()>0)return wait(msg);
  if(kids_hash(pin,s.salt)===s.pin){store.set(kids_KEY,Object.assign(s,{on:false,fails:0,until:0}));kids_close();if(CAT)mod_kids();return}
  const fails=(s.fails||0)+1,pause=fails%5?0:Math.min(600,30*fails/5);
  store.set(kids_KEY,Object.assign(s,{fails,until:pause?Date.now()+pause*1000:0}));if(pause)wait(msg);else msg.textContent='PIN greșit.'},kids_padClose);
 if(left()>0)wait(kids_S.pad.msg)}
/* PIN nou, cerut de două ori; „✕” renunță fără să blocheze nimic */
function kids_setup(enter){kids_open();let first='';
 const quit=()=>{kids_close();if(CAT)mod_kids()};
 const ask=note=>{kids_padOpen(first?'Repetă PIN-ul':'Alege un PIN de 4 cifre','Pentru părinte: cu el se iese din ecranul copiilor. Ține-l minte.',pin=>{
   if(!first){first=pin;return ask('')}
   if(pin!==first){first='';return ask('PIN-urile nu se potrivesc. Alege din nou.')}
   const salt=Math.random().toString(36).slice(2,10);store.set(kids_KEY,{on:!!enter,salt,pin:kids_hash(pin,salt),fails:0,until:0});
   if(!enter)return quit();kids_padClose();kids_render();kids_full()},quit);kids_S.pad.msg.textContent=note};
 ask('')}

/* oprește tot ce rulează în aplicație și închide celelalte straturi */
function kids_quiet(){const S=kids_S;if(!S)return;const run=f=>{try{f()}catch{}},shown=id=>$(id)&&!$(id).hidden;
 run(()=>zap.exit());
 run(()=>{if(shown('cine'))$('cexit').click()});
 run(()=>{for(let i=0;i<3&&shown('tvg');i++)S.old.tvgKey({keyCode:27})});
 run(()=>{if(shown('viz'))$('vzx').click()});
 run(()=>{for(const n of[...document.body.children])if(n!==S.root&&n.tagName==='DIV')[...n.querySelectorAll('button')].find(b=>b.textContent==='✕ Ieșire')?.click()});
 run(()=>start());run(()=>stopTV());run(()=>{stopRadio();$('radio').hidden=true});run(()=>{hunt=0;rhunt=0});run(()=>window.speechSynthesis.cancel());
 run(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 run(()=>document.querySelectorAll('video,audio').forEach(m=>{if(!S.root.contains(m))m.pause()}));
 run(()=>{const f=document.fullscreenElement;if(f&&f!==document.documentElement)document.exitFullscreen()?.catch?.(()=>{})})}
function kids_mediaKeys(set){const ms=navigator.mediaSession;if(!ms)return;
 const step=d=>()=>{if(kids_S&&kids_S.idx>=0&&!kids_S.pad)kids_play(kids_S.idx+d)};
 for(const[a,f]of[['play',()=>kids_S?.media?.play?.()?.catch?.(()=>{})],['pause',()=>kids_S?.media?.pause?.()],['stop',()=>kids_S?.media?.pause?.()],['nexttrack',step(1)],['previoustrack',step(-1)]])try{ms.setActionHandler(a,set?f:null)}catch{}
 try{ms.metadata=null}catch{}}
function kids_guard(){const S=kids_S,on=(t,ev,f,capture)=>{t.addEventListener(ev,f,capture);S.off.push(()=>t.removeEventListener(ev,f,capture))};
 /* aplicația întreabă întâi window.tvgKey: îl preluăm, ca să fim înaintea tuturor scurtăturilor */
 window.tvgKey=kids_keydown;window.cineKey=()=>false;window.ubqBack=()=>{kids_code(10009);return true};window.ubqKey=k=>{kids_code(k);return true};
 S.off.push(()=>Object.assign(window,S.old));
 on(window,'keydown',e=>{if(kids_keydown(e)){e.preventDefault();e.stopImmediatePropagation()}},true);
 for(const ev of['keyup','keypress'])on(window,ev,e=>e.stopImmediatePropagation(),true);
 on(document,'play',e=>{const m=e.target;if(m&&m.pause&&!S.root.contains(m))m.pause()},true);
 on(document,'focusin',e=>{if(!S.root.contains(e.target))kids_focus()},true);
 for(const ev of['contextmenu','dragstart'])on(S.root,ev,e=>e.preventDefault());
 for(const ev of['click','touchstart','touchend','mousedown','pointerup'])on(S.root,ev,e=>e.stopPropagation());
 on(window,'hashchange',()=>setTimeout(kids_quiet,0));
 /* butonul Înapoi al browserului rămâne în strat (în limita a ce permite browserul) */
 const trap=()=>{try{history.pushState({kids:1},'')}catch{}};trap();on(window,'popstate',()=>{trap();kids_back()});
 const rest=[...document.body.children].filter(n=>n!==S.root&&!n.hasAttribute('inert')),de=document.documentElement,ov=de.style.overflow;
 rest.forEach(n=>n.setAttribute('inert',''));de.style.overflow='hidden';
 S.off.push(()=>{rest.forEach(n=>n.removeAttribute('inert'));de.style.overflow=ov});
 if(window.MutationObserver){const mo=new MutationObserver(l=>{for(const{target:t}of l)if(t.tagName==='DIALOG'&&t.open&&!S.root.contains(t))t.close()});mo.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});S.off.push(()=>mo.disconnect())}
 kids_mediaKeys(true);S.off.push(()=>kids_mediaKeys(false))}
function kids_open(){if(kids_S)return;
 const root=el('div',{id:'kids_layer','aria-modal':'true','aria-label':'Colțul copiilor'}),main=el('div',{className:'kids_main'});
 const tabs=kids_TABS.map(([v,t])=>{const b=B(t,()=>{kids_S.tab=v;kids_render()});b.dataset.tab=v;return b});
 const full=kids_btn('⛶',()=>document.fullscreenElement?document.exitFullscreen?.():kids_full(),'Ecran complet');
 root.setAttribute('role','dialog');
 root.append(el('style',{textContent:kids_CSS}),el('div',{className:'kids_head'},el('h1',{textContent:'🧸 Colțul copiilor'}),...tabs,full,B('🔒 Părinte',kids_askExit)),main,
  el('div',{className:'kids_foot',textContent:'Nu înlocuiește controlul parental al dispozitivului. Lista vine din catalogul aplicației, filtrată automat, și nu este verificată manual.'}));
 kids_S={root,main,tabs,tab:'tv',list:[],cache:{},idx:-1,gen:0,media:null,hls:null,timer:0,pad:null,fs:false,off:[],old:{tvgKey:window.tvgKey,cineKey:window.cineKey,ubqBack:window.ubqBack,ubqKey:window.ubqKey}};
 document.body.append(root);kids_guard();kids_quiet()}
function kids_full(){const S=kids_S;if(!S||document.fullscreenElement)return;try{document.documentElement.requestFullscreen?.()?.then?.(()=>S.fs=true,()=>{})}catch{}}
function kids_close(){const S=kids_S;if(!S)return;kids_stop();for(const f of S.off)f();S.root.remove();kids_S=null;
 if(S.fs&&document.fullscreenElement)document.exitFullscreen?.()?.catch?.(()=>{})}
function kids_enter(){const s=kids_load();if(typeof s.pin!=='string')return kids_setup(true);
 store.set(kids_KEY,Object.assign(s,{on:true}));kids_open();kids_render();kids_full()}
/* la încărcare, înainte de catalog: dacă modul e activ, acoperă imediat aplicația */
function kids_cover(){if(kids_locked()){kids_open();kids_render()}}
/* după încărcarea catalogului: redeschide, oprește ce a pornit singur (#tv=…, #cam=…) și completează lista */
function kids_boot(){if(!kids_watching){kids_watching=true;
  addEventListener('storage',e=>{if(e.key!==kids_KEY)return;if(!kids_locked())kids_close();else if(!kids_S)kids_cover()})}
 if(!kids_locked())return;if(kids_S){kids_quiet();kids_S.cache={}}else kids_open();kids_render()}

function mod_kids(){start();const has=typeof kids_load().pin==='string';
 panel('🧸 Colțul copiilor',
  P('Un ecran separat, pe tot ecranul, numai cu conținut ales: televiziuni și radiouri pentru copii și imagini din natură. Fără căutare, fără linkuri, fără restul aplicației. Se iese numai cu un PIN de 4 cifre, iar modul rămâne activ și după reîncărcarea paginii.'),
  el('div',{className:'bar'},B(has?'▶ Pornește':'▶ Alege PIN-ul și pornește',kids_enter),...(has?[B('🔑 Schimbă PIN-ul',()=>kids_setup(false))]:[])),
  P('⚠ Nu înlocuiește controlul parental al dispozitivului: copilul poate închide pagina, deschide alte aplicații sau șterge datele browserului. Pentru blocare reală folosește fixarea ecranului (Android) ori Acces ghidat (iPhone, iPad) și controlul parental.'),
  P('Posturile vin din catalogul aplicației, filtrate automat după nume și adresă. Programele, reclamele și imaginile nu sunt verificate manual.'),
  P('Dacă uiți PIN-ul cât ești în ecranul copiilor, singura ieșire este ștergerea datelor site-ului din browser (se pierd și favoritele).'))}
