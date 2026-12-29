/* SPDX-License-Identifier: Apache-2.0
   🎧 DJ: muzică la cerere cu trecere lină între piese. Numai albume de netlabel și Musopen de pe Internet Archive
   marcate CC0, domeniu public, CC BY sau CC BY-SA. Nimic nu se cere până nu deschizi rubrica și alegi ceva. */
const dj_LIC='licenseurl:(*creativecommons.org\\/licenses\\/by\\/* OR *creativecommons.org\\/licenses\\/by-sa\\/* OR *creativecommons.org\\/publicdomain\\/* OR *creativecommons.org\\/licenses\\/publicdomain*)';
const dj_OK=/creativecommons\.org\/(licenses\/by(-sa)?\/|publicdomain\/|licenses\/publicdomain)/i;
const dj_BAD=/porn|goregrind|\bgore\b|xxx|erotic|\bsex\b|nsfw|fuck|nazi/i;
const dj_STARI=[['🎉 Petrecere','house OR disco OR dance OR funk'],['🌙 Relaxare','ambient OR chillout OR downtempo'],['📚 Concentrare','downtempo OR instrumental OR "lo-fi"'],['🏃 Energie','techno OR electro OR "drum and bass"'],['😴 Somn','ambient AND (sleep OR calm OR quiet)'],['🎷 Jazz','jazz'],['🎸 Rock','rock'],['🎤 Hip-hop','"hip hop" OR hiphop'],['🪕 Folk','folk OR acoustic'],['🎻 Clasică','classical'],['👾 8 biți','chiptune']];
/* cuvinte românești → etichete folosite în arhivă */
const dj_RO={petrecere:'dance',dans:'dance',dansant:'dance',relaxare:'ambient',relaxant:'ambient',linistit:'ambient',liniste:'ambient',calm:'ambient',somn:'sleep',pian:'piano',chitara:'guitar',vioara:'violin',flaut:'flute',clasica:'classical',clasic:'classical',electronica:'electronic',popular:'folk',populara:'folk',vesel:'happy',trist:'sad',meditatie:'meditation',craciun:'christmas',iarna:'winter',vara:'summer',noapte:'night',romaneasca:'romanian',romanesc:'romanian',rock:'rock',jazz:'jazz'};
const dj_STOP=/^(muzica|piese|piesa|cantec|cantece|ceva|vreau|pune|de|cu|la|si|o|un|pentru|sa|mi|te|rog|din)$/;
function dj_query(s){const w=String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[\s!-\/:-@\[-`{-~„”“«»’‘–—…]+/g,' ').trim().split(' ').filter(x=>x&&!dj_STOP.test(x)).slice(0,5);return w.map(x=>dj_RO[x]||x)}
const dj_amesteca=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0,t=a[i];a[i]=a[j];a[j]=t}return a};
async function dj_albume(expr,pagina){const u=new URL('https://archive.org/advancedsearch.php'),p=u.searchParams;
 p.set('q',['mediatype:audio','(collection:netlabels OR collection:musopen)',expr,dj_LIC,'-access-restricted-item:true'].join(' AND '));
 for(const f of['identifier','title','creator','licenseurl'])p.append('fl[]',f);p.append('sort[]','downloads desc');p.set('rows','40');p.set('page',String(pagina));p.set('output','json');
 const r=(await hub_json(u.href)).response;return(r&&r.docs||[]).filter(d=>/^[\w.-]+$/.test(d.identifier||'')&&dj_OK.test(String(d.licenseurl))&&!dj_BAD.test(d.title+' '+d.identifier))}
async function dj_piese(d){try{const j=await hub_json('https://archive.org/metadata/'+encodeURIComponent(d.identifier)),md=j.metadata||{};
  if(j.is_dark||String(md['access-restricted-item'])==='true'||!dj_OK.test(String(md.licenseurl)))return[];
  const l=(j.files||[]).filter(f=>/\.mp3$/i.test(f.name||'')&&f.private!=='true'&&!dj_BAD.test(f.name));
  const lic=String(md.licenseurl),n=/zero/.test(lic)?'CC0':/by-sa/.test(lic)?'CC BY-SA':/\/by\//.test(lic)?'CC BY':'Domeniu public';
  return dj_amesteca(l).slice(0,2).map(f=>({t:hub_text(String([].concat(f.title||f.name.split('/').pop().replace(/\.mp3$/i,''))[0])).slice(0,100),who:hub_text([].concat(d.creator||md.creator||[]).join(', ')).slice(0,60),
   lic:n,page:'https://archive.org/details/'+d.identifier,src:'https://archive.org/download/'+d.identifier+'/'+f.name.split('/').map(encodeURIComponent).join('/')}))}catch(e){return[]}}
/* o tură de piese pentru o cerere: câte cel mult două din șase albume */
async function dj_tura(cerere,vazute){
 let l=[];for(const e of cerere.expr){const pg=1+(Math.random()*cerere.pagini|0);l=await dj_albume(e,pg);if(!l.length&&pg>1)l=await dj_albume(e,1);if(l.length)break}
 let noi=l.filter(d=>!vazute.has(d.identifier));if(!noi.length){vazute.clear();noi=l}
 const ales=dj_amesteca(noi).slice(0,6);ales.forEach(d=>vazute.add(d.identifier));
 return dj_amesteca([].concat(...await Promise.all(ales.map(dj_piese))))}

function mod_dj(){start();
 const a=[el('audio',{preload:'auto'}),el('audio',{preload:'auto'})],vazute=new Set();
 let q=[],i=-1,activ=0,cerere=null,nr=0,umple=false,mix=+store.get('ubq_dj_mix',6),trece=null,erori=0;
 /* pe iPhone volumul nu se poate schimba din pagină: acolo trecerea este directă, cu un singur player */
 a[0].volume=.5;const fade=Math.abs(a[0].volume-.5)<.01;a[0].volume=1;
 const inp=el('input',{type:'search',placeholder:'ex.: pian liniștit, jazz, petrecere'}),stare=el('p',{role:'status'},'Scrie ce vrei să asculți sau alege o stare.'),
  acum=el('h4'),info=el('p'),bara=el('input',{type:'range',min:0,max:1000,value:0}),timp=el('small'),lista=el('ol');
 inp.setAttribute('aria-label','Ce vrei să asculți?');bara.setAttribute('aria-label','Poziția în piesă');bara.style.width='100%';
 const mmss=n=>isFinite(n)?Math.floor(n/60)+':'+('0'+Math.floor(n%60)).slice(-2):'–:–';
 const bp=B('▶ Redă',()=>{const x=a[activ];if(i<0)return;if(x.paused)canta(x);else{gata();x.pause()}});
 const canta=x=>{hub_stopRadio();const p=x.play();if(p&&p.catch)p.catch(()=>{stare.textContent='Apasă ▶ Redă pentru a porni.'})};
 const gata=()=>{if(!trece)return;clearInterval(trece.iv);const v=trece.vechi;v.pause();v.volume=1;a[activ].volume=1;trece=null};
 const arata=()=>{const s=q[i];if(!s)return;acum.textContent=s.t;info.replaceChildren((s.who?s.who+' · ':'')+s.lic+' · ',hub_link('albumul pe Internet Archive',s.page,''));
  lista.start=i+2;lista.replaceChildren(...q.slice(i+1,i+11).map((x,k)=>el('li',{},B(x.t+(x.who?' · '+x.who:''),()=>pune(i+1+k,false)))));
  if('mediaSession'in navigator&&window.MediaMetadata){try{navigator.mediaSession.metadata=new MediaMetadata({title:s.t,artist:s.who,album:'UBIQUA DJ'});navigator.mediaSession.setActionHandler('nexttrack',()=>pune(i+1,true))}catch(e){}}};
 const pune=(k,lin)=>{if(!q[k]){completeaza(true);return}gata();const vechi=a[activ],cu=lin&&fade&&mix>0&&!vechi.paused;i=k;
  if(cu){activ=1-activ}else vechi.pause();const x=a[activ];x.crossOrigin='anonymous';x.src=q[i].src;x.volume=cu?0:1;canta(x);
  if(cu){const t0=Date.now();trece={vechi,iv:setInterval(()=>{const r=Math.min(1,(Date.now()-t0)/(mix*1000));x.volume=r;vechi.volume=1-r;if(r>=1)gata()},100)};xT.push(trece.iv)}
  arata();if(q.length-i<4)completeaza(false)};
 const completeaza=async porneste=>{if(umple||!cerere)return;umple=true;const c=nr;try{const l=await dj_tura(cerere,vazute);if(c!==nr)return;const k=q.length;q.push(...l);if(porneste&&l.length)pune(k,true);else arata()}
   catch(e){if(c===nr)stare.textContent='Nu am putut încărca piese noi. Verifică internetul.'}finally{if(c===nr)umple=false}};
 const cere=async(nume,expr,pagini,dupa)=>{const c=++nr;umple=true;cerere={expr,pagini};stare.textContent='Caut „'+nume+'”…';
  try{const l=await dj_tura(cerere,vazute);if(c!==nr)return;
   if(!l.length){stare.textContent='N-am găsit nimic pentru „'+nume+'”. Încearcă un gen sau un cuvânt în engleză.';return}
   if(dupa&&i>=0){q.splice(i+1,q.length-i-1,...l);stare.textContent='Urmează: „'+nume+'”, după piesa curentă.';arata()}
   else{gata();a.forEach(x=>x.pause());q=l;i=-1;stare.textContent='Acum: '+nume;pune(0,false)}}
  catch(e){if(c===nr)stare.textContent='Nu am putut încărca. Verifică internetul și încearcă din nou.'}finally{if(c===nr)umple=false}};
 const cereText=dupa=>{const w=dj_query(inp.value);if(!w.length){inp.focus();return}
  const f=x=>`(title:(${x}) OR creator:(${x}) OR subject:(${x}))`;
  cere(inp.value.trim().slice(0,60),w.length>1?[f(w.join(' AND ')),f(w.join(' OR '))]:[f(w[0])],1,dupa)};
 inp.onkeydown=e=>{if(e.key==='Enter')cereText(false)};
 for(const x of a){x.ontimeupdate=()=>{if(x!==a[activ])return;bara.value=x.duration?x.currentTime/x.duration*1000:0;timp.textContent=mmss(x.currentTime)+' / '+mmss(x.duration);
    if(!trece&&fade&&mix>0&&x.duration>mix*3&&x.duration-x.currentTime<=mix&&q[i+1])pune(i+1,true)};
  x.onended=()=>{if(x===a[activ])pune(i+1,false)};x.onplaying=()=>{if(x===a[activ]){erori=0;bp.textContent='⏸ Pauză'}};x.onpause=()=>{if(x===a[activ]&&!x.ended)bp.textContent='▶ Redă'};
  x.onerror=()=>{if(!x.getAttribute('src'))return;if(x.crossOrigin){x.removeAttribute('crossorigin');const u=x.getAttribute('src');x.src=u;if(x===a[activ])canta(x);return}if(x===a[activ]&&++erori<5)pune(i+1,false)}}
 bara.oninput=()=>{const x=a[activ];if(x.duration){gata();x.currentTime=bara.value/1000*x.duration}};
 /* dacă pornește alt sunet din aplicație, DJ-ul se oprește */
 const altul=e=>{if(!a.includes(e.target)&&!e.target.muted){gata();a.forEach(x=>x.pause())}};document.addEventListener('play',altul,true);xW.push({destroy:()=>{gata();document.removeEventListener('play',altul,true)}});
 const sel=el('select',{},...[0,3,6,10].map(n=>el('option',{value:n,textContent:n?'Trecere lină: '+n+' s':'Fără trecere lină'})));sel.value=mix;sel.onchange=()=>{mix=+sel.value;store.set('ubq_dj_mix',mix)};
 panel('🎧 DJ · muzică la cerere',P('Cere un gen, un instrument, o stare sau un artist. Numai muzică cu licență liberă (netlabeluri și Musopen), nu hituri comerciale.'),
  el('div',{className:'bar'},inp,B('▶ Pune acum',()=>cereText(false)),B('➕ După piesa asta',()=>cereText(true))),
  el('div',{className:'bar'},...dj_STARI.map(([n,e])=>B(n,()=>cere(n,['subject:('+e+')'],3,false)))),
  stare,acum,info,bara,timp,el('div',{className:'bar'},bp,B('⏭ Următoarea',()=>{if(i>=0)pune(i+1,true)}),fade?sel:''),el('div',{className:'bar'},B('🌌 Fractali pe ritm',()=>{const u=fx_open(()=>i<0?null:a[activ],{next:()=>{if(i>=0)pune(i+1,true)}});xW.push({destroy:()=>{if(fx_inchide===u)u()}})})),el('h4',{textContent:'Urmează'}),lista,
  el('div',{className:'bar'},B('🎼 Piesele mele (Ecoul Stringurilor)',()=>openSec('ecoul'))),...a)}
