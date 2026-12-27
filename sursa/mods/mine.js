/* ===== Ale mele: favorite, recente și mutare pe alt dispozitiv ===== */
const mine_KEY='ubq_mine_recent',mine_MAX=5e6,mine_PER=20;
const mine_ICON={radio:'📻',tv:'📺',cam:'📷',film:'🎬',show:'📼',cine:'🖥'};

/* validatori: întorc o copie curată a valorii sau undefined */
const mine_obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),
 mine_has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),
 mine_s=max=>v=>typeof v==='string'&&v.length<=max?v:undefined,
 mine_re=(re,max)=>v=>typeof v==='string'&&v.length<=max&&re.test(v)?v:undefined,
 mine_n=(min,max)=>v=>typeof v==='number'&&v>=min&&v<=max?v:undefined,
 mine_one=(...l)=>v=>l.includes(v)?v:undefined,
 mine_bool=v=>typeof v==='boolean'?v:undefined,
 mine_list=(max,item)=>v=>Array.isArray(v)?v.slice(0,max).map(x=>item(x)).filter(x=>x!==undefined):undefined,
 mine_dict=(keys,item)=>v=>{if(!mine_obj(v))return;const o={};for(const k of Object.keys(v).slice(0,500)){if(k in{}||!keys.test(k))continue;const x=item(v[k]);if(x!==undefined)o[k]=x}return o},
 /* obiect nou, numai cu câmpurile din schemă; cele cu „?” pot lipsi */
 mine_shape=spec=>v=>{if(!mine_obj(v))return;const o={};for(const f in spec){const opt=f.endsWith('?'),k=opt?f.slice(0,-1):f,x=mine_has(v,k)?spec[f](v[k]):undefined;if(x!==undefined)o[k]=x;else if(!opt)return}return o};
const mine_pub=v=>typeof v==='string'&&v.length<=2000&&pub_(v)||undefined,
 mine_web=v=>typeof v==='string'&&v.length<=2000&&url_(v)||undefined,
 mine_la=mine_n(-90,90),mine_lo=mine_n(-180,180),mine_t=mine_n(-1e14,1e14);

/* ----- recente ----- */
/* „h” spune cum se redeschide: adresa fluxului (radio, film), linkul intern #tv= / #cam=, id-ul canalului (emisiuni) sau „mod|grupă|nume” (cinema) */
const mine_H={radio:mine_pub,film:mine_pub,tv:mine_re(/^#tv=[\w%.~!*'()-]+$/,2000),cam:mine_re(/^#cam=[\w%.~!*'()-]+$/,2000),
 show:mine_re(/^[\w-]{5,60}$/,60),cine:mine_re(/^(tv|radio|cam|film|show)\|[^|]{1,80}\|[^\n]+$/,500)};
function mine_entry(v){
 if(!mine_obj(v)||typeof v.k!=='string'||!mine_has(mine_H,v.k))return;
 const n=mine_s(300)(v.n),h=mine_H[v.k](v.h),t=mine_t(v.t);
 if(n&&h&&t!==undefined)return{k:v.k,n,cc:mine_re(/^[A-Z]{2}$/,2)(v.cc)||'',h,t}}
const mine_read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const mine_recent=()=>mine_list(200,mine_entry)(mine_read(mine_KEY))||[];
/* cele mai noi primele, fără dubluri, cel mult mine_PER din fiecare tip */
const mine_trim=list=>{const seen=new Set(),n={};return list.slice().sort((a,b)=>b.t-a.t).filter(x=>{const id=x.k+' '+x.h;if(seen.has(id))return false;seen.add(id);return(n[x.k]=(n[x.k]||0)+1)<=mine_PER})};
/* de chemat când pornește ceva; nu aruncă niciodată, ca redarea să nu fie afectată */
function mine_note(o){try{const x=mine_entry({k:o.k,n:String(o.n||'').trim().slice(0,300),cc:o.cc,h:o.h,t:Date.now()});if(x)store.set(mine_KEY,mine_trim([x,...mine_recent()]))}catch{}}
const mine_filmCC=u=>Object.keys(WFILMS).find(c=>WFILMS[c][1].some(f=>f[4]===u))||'';
/* playerul principal: TV și camere din catalog (au link intern) și filme; adresele și listele proprii nu se rețin (pot conține parole) */
function mine_show(e,hl){try{if(e.own||e.tor)return;if(e.row||e.cam){if(hl)mine_note({k:e.row?'tv':'cam',n:e.name,cc:e.cc,h:hl})}else if(e.kind==='f'||e.kind==='p')mine_note({k:'film',n:e.name,cc:e.kind==='f'?mine_filmCC(e.urls[0]):'',h:e.urls[0]})}catch{}}
/* ghidul TV are doar nume și țară */
function mine_tv(n,cc){try{const row=CAT.tv.find(r=>r[0]===n&&r[1]===cc);if(row)mine_note({k:'tv',n,cc,h:hashOf({row})})}catch{}}
function mine_cine(mode,c,o){if(o)mine_note({k:'cine',n:o.n,cc:c,h:`${mode}|${c}|${o.n}`})}

/* ----- lista albă pentru export și import ----- */
/* t = numele din mesaj; id = cum se recunosc dublurile la îmbinare; fără id și merge: valoarea din fișier o înlocuiește pe cea veche.
   Lipsește intenționat ubq_feed (sursa catalogului), ca un fișier străin să nu o poată schimba. */
const mine_L=(t,max,item,id)=>({t,max,id,c:mine_list(max,item)});
const mine_union=(a,b,id,max)=>{const seen=new Set();return[...a,...(Array.isArray(b)?b:[])].filter(x=>{if(!x)return false;const i=id(x);if(seen.has(i))return false;seen.add(i);return true}).slice(0,max)};
const mine_keep=(old,add)=>Object.assign({},add,mine_obj(old)?old:{});
/* articolele salvate de cititor: doar text simplu, imagini https și linkuri http(s) */
const mine_href=v=>{if(typeof v!=='string'||v.length>2000)return;try{const u=new URL(v);return/^https?:$/.test(u.protocol)&&u.href===v?v:undefined}catch{}};
const mine_block=v=>{if(!mine_obj(v))return;if(v.t==='img'){const src=mine_href(v.src);return src&&src.startsWith('https:')?{t:'img',src,x:mine_s(300)(v.x)||''}:undefined}
 const t=mine_one('h','p','li','q')(v.t),x=mine_s(50000)(v.x);return t&&x?{t,x}:undefined};
const mine_article=mine_shape({id:mine_re(/^r[a-z0-9]{2,30}$/,32),t:mine_t,doc:mine_shape({title:mine_s(300),'by?':mine_s(300),'date?':mine_s(60),'source?':mine_s(300),'url?':mine_href,'license?':mine_s(300),'lang?':mine_s(40),blocks:mine_list(4000,mine_block)})});
/* limitele cititorului: 60 de articole, circa 2,5 milioane de caractere */
function mine_library(old,add){const out=Array.isArray(old)?old.filter(Boolean):[],seen=new Set(out.map(x=>x.id));let size=JSON.stringify(out).length;
 for(const x of add){const n=JSON.stringify(x).length+1;if(seen.has(x.id)||out.length>=60||size+n>2.5e6)continue;seen.add(x.id);size+=n;out.push(x)}return out}
/* pozițiile de citire: la același articol rămâne cea mai nouă */
function mine_positions(old,add){const m=Object.assign({},mine_obj(old)?old:{});for(const k in add)if(!m[k]||!(m[k].t>=add[k].t))m[k]=add[k];
 return Object.fromEntries(Object.entries(m).sort((a,b)=>(b[1]&&b[1].t||0)-(a[1]&&a[1].t||0)).slice(0,200))}
const mine_KEYS={
 fsl_fav:mine_L('camere favorite',5000,mine_s(400),x=>x),
 fsl_rfav:mine_L('radiouri favorite',1000,mine_shape({name:mine_s(300),url_resolved:mine_pub,'cc?':mine_s(3),'hls?':mine_n(0,1),'lg?':mine_s(120),'lat?':mine_la,'lon?':mine_lo,'tags?':mine_list(20,mine_s(100))}),x=>x.url_resolved),
 ubq_gfav:mine_L('canale TV favorite',2000,mine_re(/^[^|]{0,3}\|[^\n]+$/,300),x=>x),
 ubq_favx:mine_L('alte favorite (filme, emisiuni, fluxuri)',1000,v=>{const x=mine_shape({t:mine_one('tv','film','show','photo','link'),n:mine_s(300),u:mine_pub,'cc?':mine_s(3),'sub?':mine_s(200),'page?':mine_web,'kind?':mine_s(2),'own?':mine_one(0,1)})(v);return x&&!x.own?x:undefined},x=>x.u),
 ubq_favcat:{t:'categoriile tale de favorite',c:mine_dict(/^(tv|radio|cam|x)\|/,mine_s(130)),merge:mine_keep},
 fsl_mine:mine_L('camere adăugate de tine',1000,mine_shape({n:mine_s(300),c:mine_one('Adăugată de mine'),la:mine_la,lo:mine_lo,yt:mine_re(/^([\w-]{11})?$/,11),url:mine_re(/^(https:\/\/[^\s"'<>\\`]+)?$/,2000),cat:mine_one('Camerele mele'),sub:mine_one('Personale'),mine:mine_one(1)}),x=>[x.n,x.la,x.lo,x.yt,x.url].join(' ')),
 [mine_KEY]:{t:'recente',c:mine_list(200,mine_entry),merge:(old,add)=>mine_trim([...(mine_list(200,mine_entry)(old)||[]),...add])},
 fsl_stories:mine_L('povestiri',500,mine_shape({la:mine_la,lo:mine_lo,t:mine_s(2000)}),x=>[x.la,x.lo,x.t].join(' ')),
 fsl_caps:mine_L('momente salvate',200,mine_shape({when:mine_s(80),'place?':mine_s(300),'camera?':mine_web,'radio?':mine_s(300),'stream?':mine_web,'note?':mine_s(5000)}),x=>JSON.stringify([x.when,x.place,x.radio,x.note])),
 fsl_disc:mine_L('sunete și locuri pe „discul de aur”',10,mine_shape({t:mine_one('r','c'),n:mine_s(300),u:mine_s(2000)}),x=>x.u),
 fsl_lesson:mine_L('pași de lecție',5,mine_shape({n:mine_s(300),q:mine_s(500),la:mine_la,lo:mine_lo}),x=>x.n+' '+x.q),
 fsl_obs:{t:'misiuni',c:mine_dict(/^[a-z]{1,20}$/,mine_shape({when:mine_s(80),'what?':mine_s(300)})),merge:mine_keep},
 fsl_stamps:{t:'ștampile de pașaport',c:mine_dict(/^[A-Z]{2}$/,mine_s(40)),merge:mine_keep},
 ubq_trips:Object.assign(mine_L('timbre de călător',500,mine_shape({n:mine_s(300),la:mine_la,lo:mine_lo,'c?':mine_s(120),t:mine_t,'m?':mine_s(1000)}),x=>x.n+' '+(+x.la).toFixed(2)),{byTime:true}),
 ubq_caps:mine_L('capsule',500,mine_shape({t:mine_t,n:mine_s(300),la:mine_la,lo:mine_lo,'note?':mine_s(5000),'temp?':mine_n(-100,100),'aqi?':mine_n(0,1e4),'kp?':v=>typeof v==='number'?mine_n(0,10)(v):mine_re(/^\d+(\.\d+)?$/,8)(v)}),x=>x.t+' '+x.n),
 ubq_obs:mine_L('observații',500,mine_shape({t:mine_t,place:mine_s(300),la:mine_la,lo:mine_lo,'dir?':mine_s(20),'text?':mine_s(5000),ctx:mine_list(40,mine_s(500))}),x=>x.t+' '+x.place),
 ubq_home:{t:'fereastra de acasă',single:true,c:mine_shape({n:mine_s(120),la:mine_la,lo:mine_lo})},
 ubq_books:{t:'cărți începute',c:mine_shape({list:mine_list(20,mine_shape({id:mine_re(/^[\w.-]+$/,200),'title?':mine_s(300),'by?':mine_s(300),k:mine_n(0,1e5),t:mine_n(0,1e7)}))}),
  merge:(old,add)=>({list:mine_union(add.list,old&&old.list,x=>x.id,20)})},
 ubq_podcasts:{t:'episoade de podcast începute',c:mine_shape({'cc?':mine_re(/^[A-Z]{2}$/,2),'lang?':mine_re(/^[a-z]{0,3}$/,3),r:mine_list(30,mine_shape({u:mine_pub,t:mine_s(1000),p:mine_s(500),'s?':mine_n(0,1e7),'d?':mine_n(0,1e7)}))}),
  merge:(old,add)=>Object.assign({},old,add,{r:mine_union(add.r,old&&old.r,x=>x.u,30)})},
 ubq_reader_lib:{t:'articole salvate',c:mine_list(60,mine_article),merge:mine_library},
 ubq_reader_pos:{t:'poziții de citire',c:mine_dict(/^r[a-z0-9]{2,30}$/,mine_shape({'b?':mine_n(-1,1e5),'f?':mine_n(0,1),'p?':mine_n(0,100),t:mine_t})),merge:mine_positions},
 fsl_skyev:mine_L('memento-uri pentru cer',200,mine_shape({id:mine_s(60),title:mine_s(300),t:mine_t,end:mine_t,at:mine_list(10,mine_t)}),x=>x.id),
 /* setări */
 ubq_reader_cfg:{c:mine_shape({'theme?':mine_one('white','sepia','eink','black'),'font?':mine_one('serif','sans'),'size?':mine_n(14,44),'line?':mine_n(1.1,2.3),'margin?':mine_n(2,16),'width?':mine_n(20,64),'mode?':mine_one('paged','scroll'),'cols?':mine_one(1,2),'justify?':mine_bool,'hyph?':mine_bool,'images?':mine_bool,'rate?':mine_n(.5,2.1),'voice?':mine_s(200)})},
 fsl_lang:{c:mine_re(/^[a-z]{2,3}$/,3)},fsl_fs:{c:mine_n(13,24)},fsl_light:{c:mine_bool},fsl_simple:{c:mine_bool},
 ubq_bigvoice:{c:mine_bool},ubq_rvid:{c:mine_bool},ubq_auto:{c:mine_bool},ubq_upd_radio:{c:mine_bool},ubq_upd_days:{c:mine_one(0,1,7,30)},
 ubq_gas:{c:mine_one(0,1,2,3)},ubq_ov2:{c:mine_n(.15,1)},ubq_gcat:{c:mine_re(/^(★|[A-Z]{2})$/,2)},
 ubq_cine:{c:mine_shape({'mode?':mine_re(/^(tv|radio|cam|film|moon|show|photo|fav)$/,5),'cc?':mine_dict(/^(tv|radio|cam|film|moon|show|photo|fav)$/,mine_s(80)),'ix?':mine_dict(/^(tv|radio|cam|film|moon|show|photo|fav)$/,mine_n(0,1e6)),'auto?':mine_one(0,15,30,60)})}
};
const mine_size=(d,v)=>d.single?1:Array.isArray(v)?v.length:!mine_obj(v)?0:Array.isArray(v.list)?v.list.length:Array.isArray(v.r)?v.r.length:Object.keys(v).length;
/* ce există deja pe dispozitiv rămâne; din fișier se adaugă doar ce lipsește */
function mine_merge(d,old,add){
 if(d.merge)return d.merge(old,add);
 if(!d.id)return add;
 const base=Array.isArray(old)?old.filter(Boolean):[],out=mine_union(base,add,d.id,Math.max(base.length,d.max));
 return d.byTime?out.sort((a,b)=>b.t-a.t):out}
function mine_pack(){const data={};for(const k in mine_KEYS){const v=mine_read(k);if(v==null)continue;const c=mine_KEYS[k].c(v);if(c!==undefined&&!(Array.isArray(c)&&!c.length))data[k]=c}return{app:'UBIQUA',type:'ale-mele',v:1,at:new Date().toISOString(),data}}
/* {data,bad,unknown} sau {err}; nu scrie nimic */
function mine_parse(text){
 if(typeof text!=='string'||text.length>mine_MAX)return{err:'Fișierul este prea mare.'};
 let j;try{j=JSON.parse(text,(k,v)=>k==='__proto__'||k==='constructor'||k==='prototype'?undefined:v)}catch{return{err:'Fișierul nu este un JSON valid.'}}
 if(!mine_obj(j)||j.app!=='UBIQUA'||j.type!=='ale-mele'||j.v!==1||!mine_obj(j.data))return{err:'Fișierul nu este un export „Ale mele” din UBIQUA.'};
 const data={};let unknown=0,bad=0;
 for(const k of Object.keys(j.data)){
  if(!mine_has(mine_KEYS,k)){unknown++;continue}
  const d=mine_KEYS[k],c=d.c(j.data[k]);
  if(c===undefined){bad++;continue}
  bad+=Math.max(0,mine_size(d,j.data[k])-mine_size(d,c));data[k]=c}
 return Object.keys(data).length?{data,bad,unknown}:{err:'Fișierul nu conține nimic ce poate fi importat.'}}
/* scrie în browser; întoarce ce nu a încăput */
function mine_apply(data){const failed=[];for(const k in data){const d=mine_KEYS[k];try{const v=mine_merge(d,mine_read(k),data[k]);localStorage.setItem(k,JSON.stringify(v));
  if(d.merge===mine_library){const have=new Set(v.map(x=>x.id)),out=data[k].filter(x=>!have.has(x.id)).length;if(out)failed.push(`articole salvate (${out})`)}}catch{failed.push(d.t||'setări')}}return failed}
function mine_summary(r){const rows=[];let set=0;for(const k in r.data){const d=mine_KEYS[k];if(!d.t)set++;else rows.push(d.single?'• '+d.t:`• ${d.t}: ${mine_size(d,r.data[k])}`)}
 if(set)rows.push(`• setări (limbă, temă, redare): ${set}`);
 return`Se importă:\n${rows.join('\n')}${r.bad?`\n\nIntrări nevalide, ignorate: ${r.bad}`:''}${r.unknown?`\nChei necunoscute, ignorate: ${r.unknown}`:''}\n\nListele de aici se păstrează și se completează; setările, locul de acasă și pozițiile de ascultare din fișier au prioritate. Aplicația repornește. Continui?`}

/* ----- redeschidere (false = nu mai există în catalog) ----- */
const mine_scroll=()=>$('player').scrollIntoView({block:'nearest'});
const mine_station=x=>{const r=CAT.radio.find(r=>r[1]===x.h);return r?toRadio(r):rfav.find(s=>s.url_resolved===x.h)||{name:x.n,url_resolved:x.h,cc:x.cc,hls:/\.m3u8/i.test(x.h)?1:0,lg:''}};
function mine_playTV(row){const urls=row&&row[3].filter(usable);if(!urls||!(urls.length||row[5]))return false;playTV({name:row[0],cc:row[1],lang:tvLang(row),urls,row},0);mine_scroll();return true}
function mine_playCam(i){if(!i)return false;if(i.yt||i.k){play(i);mine_scroll()}else{$('q').value=i.n;pick()}return true}
function mine_playFilm(u){const a=TROM.findIndex(f=>'https://videos.trom.tf/'+(f[1]==='p'?'video-playlists':'videos')+'/embed/'+f[2]===u);if(a>=0){playFilm(a);return true}
 const cc=mine_filmCC(u);if(!cc)return false;playCountryFilm(cc,WFILMS[cc][1].findIndex(f=>f[4]===u));return true}
function mine_open(x,radioRec){
 if(x.k==='radio'){const l=radioRec&&radioRec.length?radioRec:[x];radios=l.map(mine_station);playRadio(Math.max(0,l.findIndex(y=>y.h===x.h)));return true}
 if(x.k==='tv'||x.k==='cam'){let id;try{id=decodeURIComponent(x.h.slice(x.h.indexOf('=')+1))}catch{return false}return x.k==='tv'?mine_playTV(tvIds().by.get(id)):mine_playCam(camIds().by.get(id))}
 if(x.k==='film')return mine_playFilm(x.h);
 if(x.k==='show'){const s=SHOWS.find(s=>s[1]===x.h);if(!s)return false;showOpen(s);return true}
 if(x.k==='cine'){const p=x.h.split('|'),mode=p[0],c=p[1];if(window.openCineAt)return window.openCineAt(mode,c,p.slice(2).join('|'));if(!window.openCine)return false;window.openCine(mode,c);return true}
 return false}
/* podcasturile și cărțile își țin singure poziția: se deschide modulul lor și se apasă butonul de reluare */
function mine_through(id,label){openSec(id);const b=[...$('sec-'+id).querySelectorAll('button')].find(b=>b.textContent.startsWith(label));if(b)b.click()}

/* ----- panoul ----- */
const mine_ago=t=>{const s=(Date.now()-t)/1000;return s<90?'acum':s<3600?`acum ${Math.round(s/60)} min`:s<86400?`acum ${Math.round(s/3600)} h`:new Date(t).toLocaleDateString('ro')};
function mine_group(title,entries){
 if(!entries.length)return'';
 const bar=el('div',{className:'bar exp'});let n=0;
 const add=()=>{more.remove();bar.append(...entries.slice(n,n+12).map(([t,f])=>B(t,f)));n+=12;if(n<entries.length)bar.append(more)};
 const more=B('⬇ Mai multe',()=>{const at=n;add();const b=bar.querySelectorAll('button')[at];if(b)b.focus()});
 add();return el('div',{},el('h3',{textContent:`${title} (${entries.length})`}),bar)}

function mod_mine(){start();
 const st=el('p',{role:'status'}),xs=el('p',{role:'status'}),say=t=>{xs.textContent=t};
 const run=(name,fn)=>()=>{st.textContent='';let ok;try{ok=fn()}catch{ok=false}if(ok===false){st.textContent='Nu am putut redeschide (nu mai este în catalog): '+name;st.scrollIntoView({block:'nearest'})}};

 const rec=mine_trim(mine_recent()),radioRec=rec.filter(x=>x.k==='radio');
 const recent=rec.map(x=>{const mode=x.k==='cine'?' '+mine_ICON[x.h.split('|')[0]]:'';return[`${mine_ICON[x.k]}${mode} ${x.n}${x.cc?' · '+land(x.cc):''} · ${mine_ago(x.t)}`,run(x.n,()=>mine_open(x,radioRec))]});

 const want=new Set(favs),found=new Map();for(const i of items){const k=key(i);if(want.has(k)&&!found.has(k))found.set(k,i)}
 const cams=[...found.values()].map(i=>[`📷 ${i.n} · ${i.c}`,run(i.n,()=>mine_playCam(i))]),lost=want.size-found.size;
 const stations=rfav.filter(s=>s&&typeof s.url_resolved==='string');
 const radio=stations.map((s,k)=>[`📻 ${s.name}${s.cc?' · '+land(s.cc):''}`,run(s.name,()=>{radios=stations.slice();playRadio(k)})]);
 const tv=(mine_KEYS.ubq_gfav.c(mine_read('ubq_gfav'))||[]).map(f=>{const cut=f.indexOf('|'),cc=f.slice(0,cut),n=f.slice(cut+1);return[`📺 ${n} · ${land(cc)}`,run(n,()=>mine_playTV(CAT.tv.find(r=>r[1]===cc&&r[0]===n)))]});

 const pods=((mine_KEYS.ubq_podcasts.c(mine_read('ubq_podcasts'))||{}).r||[]).slice(0,6),books=((mine_KEYS.ubq_books.c(mine_read('ubq_books'))||{}).list||[]).slice(0,5);
 const resume=[
  ...(typeof mod_podcasts==='function'?pods.map(x=>[`🎙 ${x.t.slice(0,60)} · ${x.p}`,()=>mine_through('podcasts',`▶ ${x.t.slice(0,60)} (`)]):[]),
  ...(typeof mod_books==='function'?books.map(b=>[`🎧 ${b.title} · cap. ${b.k+1}`,()=>mine_through('books',`${String(b.title).slice(0,200)} · cap. ${b.k+1},`)]):[])];
 const seen=typeof reader_positions==='function'?reader_positions():{};
 const articles=typeof reader_library==='function'&&typeof reader_open==='function'?reader_library().map(x=>{const p=seen[x.id]&&seen[x.id].p;return[`📖 ${String(x.doc.title).slice(0,80)}${p?` · ${p}%`:''}`,()=>reader_open(x.doc)]}):[];

 const file=el('input',{type:'file',accept:'.json,application/json',hidden:true});
 file.onchange=async()=>{const f=file.files&&file.files[0];file.value='';if(!f)return;
  if(f.size>mine_MAX)return say('Fișierul este prea mare (limita este de 5 MB).');
  say('Citesc fișierul…');let r;try{r=mine_parse(await new Response(f).text())}catch{r={err:'Nu am putut citi fișierul.'}}
  if(r.err)return say(r.err);
  if(!confirm(mine_summary(r)))return say('Import anulat: nu am schimbat nimic.');
  const failed=mine_apply(r.data);
  if(failed.length)alert('Nu au încăput în browser: '+failed.join(', ')+'.');
  location.reload()};
 const exportNow=()=>{const p=mine_pack();if(!Object.keys(p.data).length)return say('Nu este încă nimic de exportat.');
  const text=JSON.stringify(p);save(`ubiqua-ale-mele-${p.at.slice(0,10)}.json`,text);
  say(new Blob([text]).size>mine_MAX?'Fișierul depășește limita de import de 5 MB.':'Fișierul a fost trimis la descărcări. Mută-l pe celălalt dispozitiv și importă-l acolo.')};

 panel('⭐ Ale mele',P('Favoritele tale și ce ai deschis recent. Rămân numai pe acest dispozitiv.'),el('div',{className:'bar'},B('★ Toate favoritele, pe categorii',()=>favPanel())),st,
  rec.length?mine_group('🕘 Recente',recent):P('Încă nu ai nimic recent: ce pornești (radio, TV, camere, filme) apare aici.'),
  rec.length?el('div',{className:'bar'},B('🗑 Șterge istoricul',()=>{if(confirm('Ștergi lista „Recente”?')){store.set(mine_KEY,[]);mod_mine()}})):'',
  mine_group('⭐ Camere favorite',cams),lost?P(`Camere favorite care nu se mai găsesc: ${lost} (scoase din catalog sau salvate cu altă limbă a aplicației).`):'',
  mine_group('⭐ Radio favorit',radio),mine_group('⭐ TV favorit (din Ghidul TV)',tv),
  cams.length||radio.length||tv.length||lost||favX.length?'':P('Nu ai încă favorite. Apasă ☆ în player, la o cameră sau la radio; pe televizor, butonul galben (sau tasta F).'),
  mine_group('⏯ Continuă ascultarea',resume),mine_group('📖 Articole salvate',articles),
  el('h3',{textContent:'📦 Mutare pe alt dispozitiv'}),
  P('Salvezi într-un fișier favoritele, recentele, articolele salvate, jurnalele și setările, apoi îl imporți pe celălalt dispozitiv. Aplicația nu trimite fișierul nicăieri. El conține date personale (locuri, note): păstrează-l pentru tine.'),
  el('div',{className:'bar'},B('⬇ Exportă în fișier',exportNow),B('📂 Importă din fișier',()=>file.click()),file),xs)}
