/* SPDX-License-Identifier: Apache-2.0
   Joacă și învață: jocuri și chestionare din date deschise (Open Trivia DB, Lichess, Wikidata, Wikimedia Commons)
   și din camerele aplicației. Cu atingere, mouse sau telecomandă; scorul rămâne numai pe dispozitiv. */
const joaca_KEY='ubq_joaca',joaca_UA={'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'};
let joaca_root=null,joaca_card=null,joaca_otdbQ=Promise.resolve(),joaca_otdbAt=0,joaca_liQ=Promise.resolve(),joaca_liAt=0,joaca_liStop=0;
const joaca_memo=new Map(),joaca_pics=new Map(),joaca_decks=new Map(),joaca_seen=new Set(),joaca_strikes=new Map();
const joaca_CSS=`.hub-detail.joaca-d>img{max-height:38vh}.joaca-d .bar>button{flex:1 1 40%;min-height:3.2em;margin:4px;font-weight:700}
.joaca-d .bar>button.joaca-x{flex:0 0 auto;min-height:2.4em;font-weight:400}.joaca-d .bar>button img{height:56px;margin:0 auto;box-shadow:0 0 0 1px #8888}
.joaca-big{font-size:2.4rem;text-align:center;letter-spacing:6px;overflow-wrap:anywhere}
.joaca-chess{text-align:center}.joaca-chess .bar{justify-content:center}.joaca-board{max-width:480px;margin:8px auto;border:4px solid #6b4423;-webkit-user-select:none;user-select:none}
.joaca-row{display:flex}.joaca-board button.joaca-sq{position:relative;width:12.5%;height:0;padding:12.5% 0 0;margin:0;min-width:0;min-height:0;border:0;border-radius:0;background:#f0d9b5;color:#111}
.joaca-board button.joaca-sq.d{background:#b58863}.joaca-board button.joaca-sq.last{background-image:linear-gradient(rgba(255,235,0,.45),rgba(255,235,0,.45))}
.joaca-board button.joaca-sq.sel{box-shadow:inset 0 0 0 4px #1d4ed8}.joaca-board button.joaca-sq.hint{box-shadow:inset 0 0 0 4px #15803d}
.joaca-board button.joaca-sq:focus{outline:4px solid #e63946;outline-offset:-4px;z-index:1}
.joaca-sq span{position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;font-size:8vw;line-height:1}
@media(min-width:520px){.joaca-sq span{font-size:42px}}
.joaca-sq span.w{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 1px 3px #000}.joaca-sq span.n{color:#111;text-shadow:0 0 2px rgba(255,255,255,.8)}
.joaca-sq[data-r]::before,.joaca-sq[data-f]::after{content:attr(data-r);position:absolute;left:2px;top:1px;font-size:10px;line-height:1;opacity:.75;pointer-events:none}
.joaca-sq[data-f]::after{content:attr(data-f);left:auto;top:auto;right:2px;bottom:1px}`;

const joaca_rnd=n=>Math.random()*n|0,joaca_int=(a,b)=>a+joaca_rnd(b-a+1);
const joaca_mix=a=>{for(let i=a.length-1;i>0;i--){const j=joaca_rnd(i+1),t=a[i];a[i]=a[j];a[j]=t}return a};
/* varianta corectă și cel mult trei greșite, amestecate */
const joaca_opts=(good,pool)=>{const o=[good];for(const v of joaca_mix(pool.slice())){if(o.length>3)break;if(v!==undefined&&v!==''&&!o.includes(v))o.push(v)}joaca_mix(o);return{opts:o,ok:o.indexOf(good)}};
/* „pachet de cărți”: fără repetări până nu s-au folosit toate */
function joaca_deal(id,pool,n){let d=joaca_decks.get(id)||[];const out=[],max=Math.min(n,pool.length);
 for(let k=0;out.length<max&&k<pool.length*3;k++){if(!d.length)d=joaca_mix(pool.slice());const x=d.pop();if(!out.includes(x))out.push(x)}joaca_decks.set(id,d);return out}
const joaca_once=(k,f)=>{let p=joaca_memo.get(k);if(!p){p=f();joaca_memo.set(k,p);p.catch(()=>joaca_memo.delete(k))}return p};
const joaca_lang=()=>typeof UL==='string'?UL:'ro';
const joaca_point=v=>{const m=/^Point\((-?[\d.]+) (-?[\d.]+)\)/.exec(v||'');return m?{la:+m[2],lo:+m[1]}:{}};
const joaca_tail=u=>decodeURIComponent(String(u).split('/').pop());

/* ----- Wikidata și Wikimedia Commons ----- */
const joaca_sparql=q=>joaca_once(q,async()=>(await hub_json('https://query.wikidata.org/sparql?format=json&query='+encodeURIComponent(q),{headers:joaca_UA})).results.bindings);
/* numai licențe pentru care ajunge o linie de credit (GFDL cere și textul întreg al licenței: se sare) */
const joaca_FREE=/^(CC0|CC[ -]BY(-SA)?([ -]\d|$)|Public domain|PD\b|K?OGL(?! Type [234])|ODbL|No restrictions|Attribution|Copyrighted free use|FAL)/i;
/* imaginile de pe Commons: miniaturi la mărimi standard, autor și licență pe fiecare fișier */
async function joaca_files(files){const need=files.filter((f,i)=>f&&!joaca_pics.has(f)&&files.indexOf(f)===i);
 for(let i=0;i<need.length;i+=50){const j=await hub_json('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=960&iiextmetadatafilter=Artist|LicenseShortName&titles='+encodeURIComponent(need.slice(i,i+50).map(f=>'File:'+f).join('|')),{headers:joaca_UA});
  const from=new Map((j.query.normalized||[]).map(n=>[n.to,n.from]));
  for(const p of j.query.pages){const v=p.imageinfo&&p.imageinfo[0],m=v&&v.extmetadata||{},lic=hub_text(m.LicenseShortName&&m.LicenseShortName.value);if(!v||!joaca_FREE.test(lic))continue;
   const big=v.thumburl||v.url,by=hub_text(m.Artist&&m.Artist.value).replace(/.*file history.*/i,'').slice(0,60);
   /* original mai mic de 960 px: miniatura standard se cere totuși pentru grilă, nu originalul */
   const img=big.indexOf('/thumb/')>0?big.replace('/960px-','/330px-'):v.width>330?big.replace(/\/commons\/(\w\/\w\w)\/([^/?]+)/,'/commons/thumb/$1/$2/330px-$2'):big;
   joaca_pics.set((from.get(p.title)||p.title).slice(5),{img,big,lic0:`📷 ${lic} · Wikimedia Commons`,lic:`📷 ${by?by+' · ':''}${lic} · Wikimedia Commons`,page:v.descriptionurl})}}}

/* ----- scor ----- */
function joaca_line(g){const r=store.get(joaca_KEY,{})[g];return r?`🏆 ${r.ok} corecte din ${r.n} · șir curent: ${r.st} · record: ${r.max}`:'🏆 Încă niciun răspuns aici.'}
function joaca_paint(g){if(joaca_root)joaca_root.querySelectorAll('[data-g="'+g+'"]').forEach(e=>e.textContent=joaca_line(g))}
function joaca_score(g,good){const s=store.get(joaca_KEY,{}),r=s[g]||{n:0,ok:0,st:0,max:0};r.n++;if(good){r.ok++;r.st++;r.max=Math.max(r.max,r.st)}else r.st=0;s[g]=r;store.set(joaca_KEY,s);joaca_paint(g)}
function joaca_note(g,extra){const t=el('b',{textContent:joaca_line(g)});t.setAttribute('data-g',g);
 return el('p',{},...(extra?[extra,el('br')]:[]),t,' ',B('🗑 Șterge scorul',()=>{const s=store.get(joaca_KEY,{});delete s[g];store.set(joaca_KEY,s);joaca_paint(g)}))}

/* ----- întrebări: fișa e întrebarea, butoanele din detaliu sunt variantele ----- */
const joaca_tag=(f,x)=>{f.quiz=x;return f};
function joaca_round(list){const l=list.map(q=>{const x={t:q.t,s:q.s,img:q.img,big:q.big,lic:q.lic,fit:q.fit,q};x.actions=q.opts.map((o,i)=>[o,joaca_tag(()=>joaca_answer(x,i),x)]);return x});for(const x of l)x.q.round=l;return l}
function joaca_answer(x,i){const q=x.q;if(q.done)return;q.done=true;q.good=i===q.ok;joaca_score(q.g,q.good);
 const more=q.after?q.after():{},done=q.round.filter(y=>y.q.done).length;Object.assign(x,more.set||{});
 x.t=(q.good?'✅ ':'❌ ')+q.t;
 x.d=[(q.good?'✅ Corect: ':'❌ Nu. Răspunsul corect: ')+q.opts[q.ok],more.d,done===q.round.length?`🏁 Runda: ${q.round.filter(y=>y.q.good).length} din ${done} corecte.`:''].filter(Boolean).join('\n');
 x.actions=[['▶ Următoarea',joaca_tag(joaca_next,x)],...(more.actions||[])];
 const c=joaca_card;if(c&&c.isConnected){const b=c.querySelector('b');if(b)b.textContent=x.t;c.click()}}
function joaca_next(){const c=joaca_card,g=c&&c.parentElement;if(!g||g.dataset.state==='load')return;if(c.nextElementSibling)return c.nextElementSibling.click();
 const more=g.nextElementSibling&&g.nextElementSibling.querySelector('button');if(!more)return;const at=g.children.length,first=g.firstElementChild;
 const mo=new MutationObserver(()=>{if(g.firstElementChild!==first)mo.disconnect();else if(g.children[at]){mo.disconnect();g.children[at].click()}});mo.observe(g,{childList:true});more.click()}
/* după ce rubrica a deschis fișa: variantele devin butoane mari, focalizate (telecomandă), iar „Închide” trece la final */
function joaca_dress(){const d=joaca_root.querySelector('.hub-detail'),bar=d&&d.querySelector('.bar');if(!bar)return;
 const btns=Array.from(bar.children).filter(b=>b.onclick&&b.onclick.quiz);if(!btns.length)return;const q=btns[0].onclick.quiz.q;
 d.classList.add('joaca-d');const close=bar.firstElementChild;close.classList.add('joaca-x');bar.append(close);
 if(q.draw)bar.before(q.draw());
 if(q.pics&&!q.done)btns.forEach((b,i)=>{b.textContent='';b.append(el('img',{src:q.pics[i],alt:'Varianta '+(i+1)}))});
 btns[0].focus({preventScroll:true})}

/* ----- drapele și capitale (Wikidata: state suverane) ----- */
const joaca_CONT=[['all','🌍','Toată lumea',''],['eu','🏰','Europa','Q46'],['as','🏯','Asia','Q48'],['af','🦁','Africa','Q15'],['na','🗽','America de Nord','Q49'],['sa','🌴','America de Sud','Q18'],['oc','🐨','Oceania','Q55643|Q538']];
const joaca_in=(c,qs)=>!qs||qs.split('|').some(q=>c.cont.has(q));
const joaca_countries=()=>joaca_once('countries',async()=>{const m=new Map();
 for(const r of await joaca_sparql(`SELECT ?cc ?capLabel ?at ?flag ?cont WHERE{?c wdt:P31 wd:Q3624078;wdt:P297 ?cc. OPTIONAL{?c wdt:P36 ?cap. OPTIONAL{?cap wdt:P625 ?at}} OPTIONAL{?c wdt:P41 ?flag} OPTIONAL{?c wdt:P30 ?cont} SERVICE wikibase:label{bd:serviceParam wikibase:language "${joaca_lang()},ro,mul,en". ?cap rdfs:label ?capLabel}}`)){
  const cc=r.cc.value;let c=m.get(cc);if(!c)m.set(cc,c={cc,caps:new Map(),cont:new Set()});
  if(r.capLabel&&!/^Q\d+$/.test(r.capLabel.value))c.caps.set(r.capLabel.value,r.at&&r.at.value);if(r.flag)c.flag=joaca_tail(r.flag.value);if(r.cont)c.cont.add(joaca_tail(r.cont.value))}
 return Array.from(m.values())});
const joaca_flags=(g,qs,rev)=>async({page})=>{const pool=(await joaca_countries()).filter(c=>c.flag&&joaca_in(c,qs));
 const t=joaca_deal(g,pool,10),sets=t.map(c=>joaca_opts(c,pool));await joaca_files(rev?sets.flatMap(s=>s.opts.map(c=>c.flag)):t.map(c=>c.flag));
 const list=t.map((c,k)=>{const s=sets[k],f=joaca_pics.get(c.flag),n=page*10+k+1,opts=s.opts.map(o=>land(o.cc));
  if(rev){const pics=s.opts.map(o=>(joaca_pics.get(o.flag)||{}).img);return f&&pics.every(Boolean)&&{g,t:`Întrebarea ${n}`,s:`Care este drapelul: ${land(c.cc)}?`,opts,ok:s.ok,pics,after:()=>({set:{img:f.img,big:f.big,fit:1,lic:[f.lic,...s.opts.map(o=>joaca_pics.get(o.flag)).filter(x=>x!==f&&!/^📷 (Public domain|CC0) /.test(x.lic0)).map(x=>x.lic)].join(' · '),href:f.page,hrefText:'🌐 Pagina imaginii'}})}}
  return f&&{g,t:`Întrebarea ${n}`,s:'Al cui este drapelul?',img:f.img,big:f.big,fit:1,lic:f.lic0,opts,ok:s.ok,after:()=>({set:{lic:f.lic,href:f.page,hrefText:'🌐 Pagina imaginii'}})}}).filter(Boolean);
 return{items:joaca_round(list),more:true,note:joaca_note(g)}};
/* capitalele contestate și cele care conțin numele țării (prea ușoare) nu intră în joc */
const joaca_easy=c=>{const a=norm(Array.from(c.caps.keys())[0]),b=norm(land(c.cc));return a.includes(b)||b.includes(a)};
const joaca_caps=(g,qs,rev)=>async({page})=>{const pool=(await joaca_countries()).filter(c=>c.caps.size===1&&!/^(IL|PS)$/.test(c.cc)&&!joaca_easy(c)&&joaca_in(c,qs));
 const t=joaca_deal(g,pool,10),cap=c=>Array.from(c.caps.keys())[0];if(!rev)await joaca_files(t.map(c=>c.flag));
 return{items:joaca_round(t.map((c,k)=>{const n=page*10+k+1,f=!rev&&joaca_pics.get(c.flag),o=joaca_opts(c,pool),at=joaca_point(c.caps.get(cap(c)));
  return{g,t:`Întrebarea ${n}`,s:rev?`${cap(c)} este capitala cărei țări?`:`Care este capitala: ${land(c.cc)}?`,img:f?f.img:'',big:f?f.big:'',fit:1,lic:f?f.lic0:'Date: Wikidata (CC0)',opts:o.opts.map(rev?x=>land(x.cc):cap),ok:o.ok,
   after:()=>({set:Object.assign({s:`${land(c.cc)} · capitala: ${cap(c)}`,lic:f?f.lic:'Date: Wikidata (CC0)'},at)})}})),more:true,note:joaca_note(g)}};

/* ----- din ce țară e camera asta? (camerele din aplicație) ----- */
const joaca_EU=' AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK ';
const joaca_eu=c=>joaca_EU.includes(' '+c+' ');
const joaca_host=u=>u.split('/')[2];
const joaca_loads=u=>new Promise(ok=>{const m=new Image(),t=setTimeout(()=>{m.onload=m.onerror=null;m.src='';ok(false)},9000);m.onload=()=>{clearTimeout(t);ok(m.naturalWidth>120)};m.onerror=()=>{clearTimeout(t);ok(false)};m.src=u});
const joaca_cams=(g,inZone)=>async({page,alive})=>{for(let k=0;!CAT&&k<80&&alive();k++)await new Promise(r=>setTimeout(r,500));
 const by=new Map();for(const i of imgCams())if(/^https:\/\//.test(i.m)&&/^[A-Z]{2}$/.test(i.cc||'')&&inZone(i.cc)){let l=by.get(i.cc);if(!l)by.set(i.cc,l=[]);l.push(i)}
 const ccs=Array.from(by.keys()).filter(c=>by.get(c).length>2);if(ccs.length<4)throw Error('camere puține');
 /* țara se alege întâi, apoi camera: altfel SUA ar ieși aproape mereu. Intră numai camerele a căror imagine chiar se încarcă */
 const order=joaca_mix(ccs.slice()),tried=new Set(),good=[];let k=0;
 for(let pass=0;pass<3&&good.length<8&&alive();pass++){const cand=[];
  for(let n=0;cand.length<12-good.length&&n<120;n++,k++){const l=by.get(order[k%order.length]),c=l[joaca_rnd(l.length)];if(!tried.has(c)&&!(joaca_strikes.get(joaca_host(c.m))>1)){tried.add(c);cand.push(c)}}
  const ok=await Promise.all(cand.map(i=>joaca_loads(i.m)));cand.forEach((c,j)=>{if(ok[j])good.push(c);else{const h=joaca_host(c.m);joaca_strikes.set(h,(joaca_strikes.get(h)||0)+1)}})}
 const t=good.slice(0,8);if(!t.length)throw Error('fără imagini');
 return{items:joaca_round(t.map((i,k)=>{const o=joaca_opts(i.cc,ccs);return{g,t:`Camera ${page*8+k+1}`,s:'Din ce țară e imaginea?',img:i.m,big:i.m,lic:'📷 Cameră publică; sursa apare după răspuns',opts:o.opts.map(land),ok:o.ok,
   after:()=>({set:{s:`${i.n} · ${land(i.cc)}`,lic:`📷 Imagine: ${i.src||'cameră publică'}`,href:i.url,hrefText:'🌐 Pagina camerei',la:i.la,lo:i.lo},actions:[['▶ Vezi în player',()=>play(i)]]})}})),more:true,note:joaca_note(g,'Indicii: semne, plăcuțe, relief, lumină, partea de drum pe care se circulă.')}};

/* ----- monumente și animale (Wikidata + Commons) ----- */
const joaca_WORLD='243 10285 9141 12501 9202 79961 676203 12508 130958 5788 5859 41225 83125 45178 39054 48435 39671 10288 43473 82425 4152 129846 2981 12506 12512 12495 44440 83497 20350 80290 47476 20892 180901 64436 185382 125445 42798 204871 9188 71229 215003 4176 52505';
const joaca_RO='164150 917702 390275 384463 739802 3623938 2628659 755457 965491 910124 3656045 15629334 1151535 126576 638278 4463736 1075681 611070 1088525 2522104 12723726 1013551 3657086 1002426 1557132 956332 668463 3656151 1428093 3119683';
const joaca_values=s=>`VALUES ?i{${s.split(' ').map(n=>'wd:Q'+n).join(' ')}}`;
const joaca_class=(c,min)=>`?i wdt:P31 wd:Q${c};wikibase:sitelinks ?sl. FILTER(?sl>=${min})`;
const joaca_sights=where=>joaca_once('s'+where,async()=>{const m=new Map();
 for(const r of await joaca_sparql(`SELECT ?i ?iLabel ?img ?at ?cc ?ro ?en WHERE{${where} ?i wdt:P18 ?img. OPTIONAL{?i wdt:P625 ?at} OPTIONAL{?i wdt:P17/wdt:P297 ?cc} OPTIONAL{?ro schema:about ?i;schema:isPartOf <https://ro.wikipedia.org/>} OPTIONAL{?en schema:about ?i;schema:isPartOf <https://en.wikipedia.org/>} SERVICE wikibase:label{bd:serviceParam wikibase:language "${joaca_lang()},ro,mul,en".}}`)){
  const id=joaca_tail(r.i.value),name=r.iLabel&&r.iLabel.value;if(m.has(id)||!name||/^Q\d+$/.test(name))continue;
  m.set(id,{id,name,file:joaca_tail(r.img.value),at:r.at&&r.at.value,cc:r.cc&&r.cc.value,wiki:(r.ro||r.en||{}).value})}
 return Array.from(m.values())});
/* byCountry: se ghicește țara (pentru locuri mai puțin cunoscute), altfel numele */
const joaca_guess=(g,where,ask,byCountry,names)=>async({page})=>{let all=await joaca_sights(where);
 if(names)for(const x of all){const o=names.get(x.id);if(o){x.name=o[0];x.file=o[1]||x.file}}if(byCountry)all=all.filter(x=>x.cc);
 const t=joaca_deal(g,all,10);await joaca_files(t.map(x=>x.file));
 return{items:joaca_round(t.filter(x=>joaca_pics.has(x.file)).map((m,k)=>{const f=joaca_pics.get(m.file),o=byCountry?joaca_opts(m.cc,all.map(x=>x.cc)):joaca_opts(m.name,all.map(x=>x.name));
  return{g,t:`Întrebarea ${page*10+k+1}`,s:ask,img:f.img,big:f.big,lic:f.lic0,opts:byCountry?o.opts.map(land):o.opts,ok:o.ok,
   after:()=>({set:Object.assign({s:m.cc?`${m.name} · ${land(m.cc)}`:m.name,lic:f.lic,href:f.page,hrefText:'🌐 Pagina imaginii'},joaca_point(m.at)),actions:m.wiki?[['📖 Wikipedia',()=>openPage(m.wiki,m.name)]]:[]})}})),more:true,note:joaca_note(g)}};
/* fiecare animal: id Wikidata : nume românesc [: fișier Commons ales în locul imaginii implicite] */
const joaca_ANIMALS={wild:'140:leu;7378:elefant;862089:girafă:Giraffa camelopardalis angolensis.jpg;32789:zebră:Equus quagga burchellii - Etosha, 2014.jpg;19939:tigru;33602:panda uriaș;36101:koala;33609:urs polar;36341:urs brun;18498:lup;8332:vulpe;34505:hipopotam;34718:rinocer:Ceratotherium simum (21922261908).jpg;36611:gorilă;4126704:cimpanzeu:015 Chimpanzee at Kibale forest National Park Photo by Giles Laurent.jpg;23907:ghepard;43375:râs;35517:elan;81091:zimbru;6145:arici;4388:veveriță;47542:castor;121439:raton;134015:suricată',
 farm:'830:vacă;726:cal;7368:oaie;2934:capră;787:porc;780:cocoș;25348:rață sălbatică;19707:măgar;146:pisică;144:câine;25851:iepure;43794:curcan;42569:lamă:White Llama (Lama glama).jpg;79803:porcușor de Guineea',
 birds:'161829:pinguin;127216:acvilă:Bald Eagle (Haliaeetus leucocephalus) Kachemak Bay, Alaska.jpg;25222:bufniță;3901583:flamingo;61865:păun;25402:lebădă;25352:barză;2576337:struț;31431:papagal;19413:pelican:Pelecanus onocrotalus -Lake Nakuru, Kenya-8.jpg;1325045:tucan;43624:colibri',
 water:'174199:delfin;219329:broască țestoasă de mare;74363:căluț de mare;30178:meduză;3887135:leu-de-mare;25349:stea de mare;1038113:homar;40994:morsă;168745:crocodil;2142057:brotăcel',
 bugs:'11946202:fluture;30034:albină;159543:buburuză;7386:furnică:Formica rufa Quadrat.jpg;80066:libelulă;308841:melc;37686:cameleon;148595:șopârlă;124378:râmă:Eisenia foetida R.H. (8).JPG;1413947:păianjen:Araneus diadematus2.jpg;208786:rădașcă:Lucanus cervus male 2017 G1.jpg;167810:cosaș:Leptophyes punctatissima 20050808 028.jpg'};
const joaca_animals=(g,list)=>{const p=list.split(';').map(s=>s.split(':'));return joaca_guess(g,joaca_values(p.map(x=>x[0]).join(' ')),'Ce animal e acesta?',false,new Map(p.map(x=>['Q'+x[0],[x[1][0].toUpperCase()+x[1].slice(1),x[2]]])))};

/* ----- Open Trivia DB: cel mult o cerere la 5 secunde ----- */
const joaca_BAD=/\b(sex|sexy|sexual\w*|porn\w*|nude|naked|penis|vagina|orgasm|erotic\w*|condoms?|heroin|cocaine|suicide|rape[ds]?|prostitut\w*)\b/i;
function joaca_otdb(p,alive){const run=async()=>{for(let k=0;;k++){const w=joaca_otdbAt+5300-Date.now();if(w>0)await new Promise(r=>setTimeout(r,w));if(!alive())throw Error('anulat');joaca_otdbAt=Date.now();
  let j;try{j=await hub_json('https://opentdb.com/api.php?'+p)}catch(e){if(e.message!=='429'||k)throw e;continue}if(j.response_code===5){if(k)throw Error('429');continue}return j}};
 const r=joaca_otdbQ.then(run,run);joaca_otdbQ=r.catch(()=>{});return r}
const joaca_trivia=(g,p)=>async({page,alive})=>{const j=await joaca_otdb('amount=10&encode=url3986'+p,alive),d=decodeURIComponent,lvl={easy:'ușor',medium:'mediu',hard:'greu'};
 const list=(j.results||[]).map(r=>({s:d(r.question),good:d(r.correct_answer),bad:r.incorrect_answers.map(d),lvl:d(r.difficulty),bool:d(r.type)==='boolean',cat:d(r.category)})).filter(r=>!joaca_seen.has(r.s)&&!joaca_BAD.test([r.s,r.good,...r.bad].join(' ')));
 if(!list.length)throw Error('fără întrebări');
 return{items:joaca_round(list.map((r,k)=>{joaca_seen.add(r.s);const o=r.bool?{opts:['Adevărat','Fals'],ok:r.good==='True'?0:1}:joaca_opts(r.good,r.bad);
  return{g,t:`Întrebarea ${page*10+k+1}`,s:r.s,opts:o.opts,ok:o.ok,lic:`${r.cat} · ${lvl[r.lvl]||r.lvl} · Open Trivia DB, CC BY-SA 4.0`}})),more:true,note:joaca_note(g,'Întrebările și răspunsurile sunt în limba engleză.')}};
const joaca_TRIVIA=[['all','🎯','Amestecate',''],['easy','🟢','Ușoare','&difficulty=easy'],['hard','🔴','Grele','&difficulty=hard'],['tf','✔','Adevărat sau fals','&type=boolean'],
 ...'9:💡:Cultură generală;22:🌍:Geografie;23:📜:Istorie;17:🔬:Știință și natură;27:🐘:Animale;11:🎬:Film;12:🎵:Muzică;10:📚:Cărți;14:📺:Televiziune;32:🐭:Desene animate;15:🎮:Jocuri video;18:💻:Calculatoare;19:➗:Matematică;21:⚽:Sport;25:🎨:Artă;20:🐉:Mitologie;28:🚗:Vehicule;30:📱:Gadgeturi;29:💥:Benzi desenate;31:🍥:Anime și manga;16:🎲:Jocuri de societate;13:🎭:Teatru și musical;26:⭐:Celebrități;24:🏛:Politică'.split(';').map(s=>{const[id,ic,n]=s.split(':');return[id,ic,n,'&category='+id]})];

/* ----- șah: probleme de pe Lichess (o singură cerere odată; după 429, pauză un minut) ----- */
function joaca_lichess(path){const run=async()=>{if(path!=='daily'&&Date.now()<joaca_liStop)throw Error('429');
  const w=joaca_liAt+3000-Date.now();if(w>0)await new Promise(r=>setTimeout(r,w));joaca_liAt=Date.now();
  try{return await hub_json('https://lichess.org/api/puzzle/'+path)}catch(e){if(e.message==='429')joaca_liStop=Date.now()+61000;throw e}};
 const r=joaca_liQ.then(run,run);joaca_liQ=r.catch(()=>{});return r}
const joaca_PIECE={k:['♚','rege'],q:['♛','damă'],r:['♜','turn'],b:['♝','nebun'],n:['♞','cal'],p:['♟','pion']};
const joaca_THEME={mateIn1:'mat în 1',mateIn2:'mat în 2',mateIn3:'mat în 3',fork:'furculiță',pin:'legătură',skewer:'atac prin piesă',discoveredAttack:'atac descoperit',backRankMate:'mat pe ultima linie',hangingPiece:'piesă neapărată',sacrifice:'sacrificiu',promotion:'transformare',opening:'deschidere',middlegame:'joc de mijloc',endgame:'final'};
const joaca_sq=s=>(8-+s[1])*8+s.charCodeAt(0)-97;
const joaca_white=p=>p===p.toUpperCase();
function joaca_fen(f){const b=[];for(const c of f.split(' ')[0]){if(c==='/')continue;if(c>='1'&&c<='8')for(let k=0;k<+c;k++)b.push('');else b.push(c)}return b}
function joaca_move(b,u){const f=joaca_sq(u),t=joaca_sq(u.slice(2)),p=b[f],low=p.toLowerCase(),r=f-f%8;
 if(low==='p'&&f%8!==t%8&&!b[t])b[r+t%8]='';
 if(low==='k'&&(Math.abs(t%8-f%8)>1||b[t]&&joaca_white(b[t])===joaca_white(p))){const right=t%8>f%8,from=r+(right?7:0),rook=b[from];b[f]=b[from]='';b[r+(right?6:2)]=p;b[r+(right?5:3)]=rook;return}
 b[t]=u[4]?(joaca_white(p)?u[4].toUpperCase():u[4]):p;b[f]=''}
function joaca_same(b,from,to,u){const f=joaca_sq(u),t=joaca_sq(u.slice(2));if(from!==f)return false;if(to===t)return true;
 /* rocada se poate indica atât cu câmpul regelui, cât și cu turnul */
 return b[from].toLowerCase()==='k'&&Math.abs(t%8-f%8)>1&&Math.abs(to%8-f%8)>1&&(from/8|0)===(to/8|0)&&(to>from)===(t>f)}
/* mat altfel decât în soluție: Lichess îl acceptă (la mat în 1 pot fi mai multe mutări bune) */
const joaca_name=i=>'abcdefgh'[i%8]+(8-(i/8|0));
const joaca_DIRS={n:[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]],b:[[1,1],[-1,1],[-1,-1],[1,-1]],r:[[1,0],[0,1],[-1,0],[0,-1]]};joaca_DIRS.q=joaca_DIRS.k=joaca_DIRS.b.concat(joaca_DIRS.r);
/* câmpurile spre care poate merge piesa de pe i, fără a ține cont de șahul propriu (rocada nu scoate din șah) */
function joaca_reach(b,i,ep){const p=b[i],low=p.toLowerCase(),w=joaca_white(p),out=[],enemy=t=>b[t]&&joaca_white(b[t])!==w;
 const at=(dx,dy)=>{const x=i%8+dx,y=(i/8|0)+dy;return x<0||x>7||y<0||y>7?-1:y*8+x};
 if(low==='p'){const d=w?-1:1,t=at(0,d);if(t>=0&&!b[t]){out.push(t);const u=at(0,2*d);if((i/8|0)===(w?6:1)&&!b[u])out.push(u)}
  for(const dx of[-1,1]){const c=at(dx,d);if(c>=0&&(enemy(c)||c===ep))out.push(c)}}
 else for(const[dx,dy]of joaca_DIRS[low])for(let k=1;;k++){const t=at(dx*k,dy*k);if(t<0||b[t]&&!enemy(t))break;out.push(t);if(b[t]||low==='n'||low==='k')break}
 return out}
const joaca_check=(b,w)=>{const k=b.indexOf(w?'K':'k');return b.some((p,i)=>p&&joaca_white(p)!==w&&joaca_reach(b,i).includes(k))};
/* „tabla după mutarea from→to” dacă mutarea e legală și dă mat; altfel null */
function joaca_mating(b,from,to){const w=joaca_white(b[from]),pawn=b[from].toLowerCase()==='p';if(!joaca_reach(b,from).includes(to))return null;
 for(const prom of pawn&&(to<8||to>55)?['q','n','r','b']:['']){const c=b.slice();joaca_move(c,joaca_name(from)+joaca_name(to)+prom);
  const ep=pawn&&Math.abs(to-from)===16?(from+to)/2:-1;
  if(!joaca_check(c,w)&&joaca_check(c,!w)&&!c.some((p,i)=>p&&joaca_white(p)!==w&&joaca_reach(c,i,ep).some(t=>{const d=c.slice();d[t]=p;d[i]='';if(t===ep&&p.toLowerCase()==='p')d[to]='';return!joaca_check(d,!w)})))return c}
 return null}
function joaca_board(g,first,nextPath){
 const info=el('p'),msg=el('p',{role:'status'}),board=el('div',{className:'joaca-board'}),sq=[];let st=null,timer=0,level='normal';const counted=new Set();
 const count=good=>{if(!counted.has(st.z.id)){counted.add(st.z.id);joaca_score(g,good)}};
 const say=t=>msg.textContent=t;
 const paint=()=>{const flip=st.me==='b';for(let v=0;v<64;v++){const i=flip?63-v:v,b=sq[v],p=st.b[i],file='abcdefgh'[i%8],rank=8-(i/8|0),span=b.firstChild;
   b.setAttribute('data-i',i);b.className='joaca-sq'+((i%8+(i/8|0))%2?' d':'')+(st.last.includes(i)?' last':'')+(i===st.sel?' sel':'')+(i===st.hint?' hint':'');
   if(v%8===0)b.setAttribute('data-r',rank);else b.removeAttribute('data-r');if(v>55)b.setAttribute('data-f',file);else b.removeAttribute('data-f');
   span.textContent=p?joaca_PIECE[p.toLowerCase()][0]+'\uFE0E':'';span.className=p?joaca_white(p)?'w':'n':'';
   b.setAttribute('aria-label',file+rank+(p?` ${joaca_PIECE[p.toLowerCase()][1]} ${joaca_white(p)?'alb':'negru'}`:''))}};
 const over=()=>st.k>=st.z.solution.length;
 const step=()=>{const u=st.z.solution[st.k++];joaca_move(st.b,u);st.last=[joaca_sq(u),joaca_sq(u.slice(2))];st.sel=st.hint=-1;paint();return over()};
 const won=()=>{const clean=!st.fail&&!counted.has(st.z.id);count(clean);say(clean?'🎉 Bravo! Ai rezolvat problema.':'Gata! Punctul se dă numai din prima, fără greșeli și fără ajutor.')};
 const reply=()=>{if(step())return won();st.busy=true;timer=setTimeout(()=>{st.busy=false;if(step())won();else say('Bine! Continuă.')},700)};
 const tap=i=>{if(!st||st.busy||over())return;const p=st.b[i];
  if(st.sel>=0&&joaca_same(st.b,st.sel,i,st.z.solution[st.k]))return reply();
  if(p&&joaca_white(p)===(st.me==='w')){st.sel=st.sel===i?-1:i;paint();return}
  if(st.sel<0)return say('Alege întâi una dintre piesele tale.');
  const mate=joaca_mating(st.b,st.sel,i);
  if(mate){st.b=mate;st.last=[st.sel,i];st.k=st.z.solution.length;st.sel=st.hint=-1;paint();return won()}
  st.fail=true;count(false);st.sel=-1;paint();say('❌ Nu e mutarea căutată. Mai încearcă.')};
 for(let v=0;v<64;v++){const b=el('button',{type:'button'},el('span'));b.onclick=()=>tap(+b.getAttribute('data-i'));sq.push(b)}
 for(let r=0;r<8;r++)board.append(el('div',{className:'joaca-row'},...sq.slice(r*8,r*8+8)));
 const load=d=>{const z=d.puzzle;clearTimeout(timer);st={z,b:joaca_fen(z.fen),me:z.fen.split(' ')[1],k:0,sel:-1,hint:-1,fail:false,last:z.lastMove?[joaca_sq(z.lastMove),joaca_sq(z.lastMove.slice(2))]:[]};paint();
  say(`${st.me==='w'?'Albul':'Negrul'} mută. Alege piesa, apoi câmpul.`);
  info.textContent=`Problema ${z.id} · nivel ${z.rating} · ${(z.themes||[]).map(t=>joaca_THEME[t]).filter(Boolean).join(', ')}`;
  link.href='https://lichess.org/training/'+z.id};
 const link=hub_link('🌐 Deschide pe Lichess','https://lichess.org/training');
 const fetchNext=()=>{clearTimeout(timer);st=null;say('Se încarcă…');joaca_lichess(nextPath(level)).then(load,e=>say(e.message==='429'?'Lichess limitează cererile. Încearcă peste un minut.':'Nu am putut încărca problema. Apasă „Alta” din nou.'))};
 const lvl=(v,n)=>B(n,()=>{level=v;fetchNext()});
 const node=el('div',{className:'joaca-chess'},info,msg,board,
  el('div',{className:'bar'},B('💡 Indiciu',()=>{if(st&&!over()&&!st.busy){st.hint=joaca_sq(st.z.solution[st.k]);paint();say('Mută piesa încercuită cu verde.')}}),
   B('👁 Arată mutarea',()=>{if(!st||over()||st.busy)return;st.fail=true;count(false);say('Mutarea a fost făcută pentru tine.');reply()}),
   B('↺ De la început',()=>{if(st)load({puzzle:st.z})}),B('⏭ Alta',fetchNext),link),
  nextPath.levels?el('div',{className:'bar'},el('span',{textContent:'Următoarea:'}),lvl('easiest','Ușoară'),lvl('normal','Medie'),lvl('harder','Grea')):'',
  joaca_note(g));
 load(first);return node}
const joaca_chess=(g,angle)=>async()=>{const next=level=>'next?'+(angle?'angle='+angle+'&':'')+'difficulty='+level;next.levels=true;
 const nextRandom=()=>'next';
 const d=await joaca_lichess(angle===null?'daily':next('normal'));
 return{items:[{t:'📖 Cum se joacă',s:'Atingi piesa, apoi câmpul unde o muți.',d:'Găsește mutarea cea mai bună. Adversarul răspunde singur.\n💡 arată piesa care trebuie mutată; 👁 face mutarea pentru tine.\nPunctul se dă numai din prima, fără greșeli și fără 👁.\nCulorile: câmpurile galbene arată ultima mutare.\nProblemele vin din partide jucate pe Lichess și sunt în domeniul public (CC0).',href:'https://lichess.org/training',lic:'Lichess puzzles · CC0'}],
  note:joaca_board(g,d,angle===null?nextRandom:next)}};

/* ----- socoteli pentru copii (generate pe loc, fără internet) ----- */
const joaca_lei=n=>n===1?'1 leu':n%100>=20||n&&n%100===0?`${n} de lei`:`${n} lei`;
function joaca_clock(h,m){const NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg');
 const add=(tag,a,text,to=s)=>{const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);if(text)e.textContent=text;to.appendChild(e);return e};
 for(const[k,v]of[['viewBox','0 0 100 100'],['width','170'],['height','170'],['role','img'],['aria-label','Ceas cu ace']])s.setAttribute(k,v);
 add('circle',{cx:50,cy:50,r:48,fill:'#fff',stroke:'#222','stroke-width':3});
 for(let i=1;i<=12;i++){const a=i*Math.PI/6;add('text',{x:50+38*Math.sin(a),y:53.5-38*Math.cos(a),'text-anchor':'middle','font-size':10,fill:'#111'},String(i))}
 const hand=(a,len,w,c)=>add('line',{x1:50,y1:50,x2:50+len*Math.sin(a),y2:50-len*Math.cos(a),stroke:c,'stroke-width':w,'stroke-linecap':'round'});
 hand((h%12+m/60)*Math.PI/6,21,5,'#111');hand(m*Math.PI/30,32,3,'#c1121f');add('circle',{cx:50,cy:50,r:3,fill:'#111'});
 return el('p',{className:'joaca-big'},s)}
const joaca_num=(t,ans,s)=>{const o=joaca_opts(ans,[ans-1,ans+1,ans-2,ans+2,ans+10,ans-10,ans+3,ans-3].filter(v=>v>=0));return{t,s:s||'Alege rezultatul.',opts:o.opts.map(String),ok:o.ok}};
const joaca_MATH={
 count:()=>{const n=joaca_int(1,10),c='★●■▲♥♣'[joaca_rnd(6)],q=joaca_num(c.repeat(n),n,'Câte semne vezi?');q.draw=()=>el('p',{className:'joaca-big',textContent:c.repeat(n),'aria-hidden':'true'});return q},
 add10:()=>{const a=joaca_int(0,10),b=joaca_int(0,10-a);return joaca_num(`${a} + ${b} = ?`,a+b)},
 sub10:()=>{const a=joaca_int(1,10),b=joaca_int(0,a);return joaca_num(`${a} − ${b} = ?`,a-b)},
 to100:()=>{const a=joaca_int(10,90),b=joaca_int(1,100-a);return joaca_rnd(2)?joaca_num(`${a} + ${b} = ?`,a+b):joaca_num(`${a+b} − ${b} = ?`,a)},
 mul:()=>{const a=joaca_int(2,10),b=joaca_int(1,10);return joaca_num(`${a} × ${b} = ?`,a*b)},
 div:()=>{const a=joaca_int(2,10),b=joaca_int(1,10);return joaca_num(`${a*b} : ${a} = ?`,b)},
 cmp:()=>{const a=joaca_int(1,100),b=joaca_rnd(5)?joaca_int(1,100):a;return{t:`${a} ▢ ${b}`,s:'Ce semn se pune în căsuță?',opts:['< mai mic','= egal','> mai mare'],ok:a<b?0:a===b?1:2}},
 seq:()=>{const d=joaca_int(1,9),a=joaca_int(1,30),down=!joaca_rnd(3),l=[0,1,2,3].map(k=>down?a+d*(4-k):a+d*k);return joaca_num(l.join(', ')+', …',down?a:a+4*d,'Ce număr urmează?')},
 clock:k=>{const h=joaca_int(1,12),m=joaca_int(0,11)*5*(joaca_rnd(2)?1:0),f=(x,y)=>`${x}:${String(y).padStart(2,'0')}`,good=f(h,m),
  o=joaca_opts(good,[f(h%12+1,m),f((h+10)%12+1,m),f(h,(m+30)%60),f(h,(m+15)%60),f(m/5||12,h*5%60)]);return{t:`Ceasul ${k}`,s:'Cât arată ceasul?',opts:o.opts,ok:o.ok,draw:()=>joaca_clock(h,m)}},
 lei:k=>{const a=joaca_int(2,15),b=joaca_int(1,15),x=joaca_int(0,2),it=['o carte','o minge','un caiet','o jucărie'][joaca_rnd(4)];
  const q=x?joaca_num('',a+b,`O pâine costă ${joaca_lei(a)}, iar ${it} costă ${joaca_lei(b)}. Cât plătești în total?`):joaca_num('',b,`Ai ${joaca_lei(a+b)} și cumperi ${it} de ${joaca_lei(a)}. Cât rest primești?`);q.t=`Cumpărături ${k}`;
  q.opts=q.opts.map(v=>joaca_lei(+v));return q}};
const joaca_math=(g,kind)=>async({page})=>{const seen=new Set(),list=[];for(let k=0;list.length<10&&k<60;k++){const n=page*10+list.length+1,q=joaca_MATH[kind](n);if(seen.has(q.t+q.s))continue;seen.add(q.t+q.s);list.push(Object.assign(q,{g,lic:''}))}
 return{items:joaca_round(list),more:true,note:joaca_note(g)}};

function mod_joaca(){start();if(!document.getElementById('joacacss'))document.head.append(el('style',{id:'joacacss',textContent:joaca_CSS}));
 const subs=(cat,list,load)=>list.map(a=>({id:a[0],ic:a[1],n:a[2],load:load(cat+'.'+a[0],a)}));
 const cats=[
  {id:'flags',ic:'🚩',n:'Drapele',subs:[...subs('flags',joaca_CONT,(g,a)=>joaca_flags(g,a[3])),{id:'rev',ic:'🔁',n:'Alege drapelul',load:joaca_flags('flags.rev','',true)}]},
  {id:'caps',ic:'🏙',n:'Capitale',subs:[...subs('caps',joaca_CONT,(g,a)=>joaca_caps(g,a[3])),{id:'rev',ic:'🔁',n:'A cui e capitala?',load:joaca_caps('caps.rev','',true)}]},
  {id:'cam',ic:'📷',n:'Din ce țară?',subs:subs('cam',[['all','🌍','Camere din toată lumea',()=>true],['eu','🏰','Europa',joaca_eu],['out','🌏','În afara Europei',c=>!joaca_eu(c)]],(g,a)=>joaca_cams(g,a[3]))},
  {id:'mon',ic:'🏛',n:'Monumente',subs:[{id:'world',ic:'🌍',n:'Celebre în lume',load:joaca_guess('mon.world',joaca_values(joaca_WORLD),'Ce monument e acesta?')},
    {id:'ro',ic:'🇷🇴',n:'Din România',load:joaca_guess('mon.ro',joaca_values(joaca_RO),'Ce monument e acesta?',false,new Map([['Q3623938',['Sfinxul din Bucegi']]]))},
    ...subs('mon',[['castle','🏰','Castele: din ce țară?',23413,30],['palace','👑','Palate: din ce țară?',16560,30],['church','⛪','Catedrale: din ce țară?',2977,30],['abbey','🔔','Mănăstiri: din ce țară?',44613,30]],(g,a)=>joaca_guess(g,joaca_class(a[3],a[4]),'În ce țară se află?',true))]},
  {id:'animals',ic:'🐾',n:'Animale',subs:subs('animals',[['wild','🦁','Sălbatice'],['farm','🐄','Din gospodărie'],['birds','🦉','Păsări'],['water','🐬','De apă'],['bugs','🦋','Mici și târâtoare']],(g,a)=>joaca_animals(g,joaca_ANIMALS[a[0]]))},
  {id:'trivia',ic:'❓',n:'Trivia (engleză)',subs:subs('trivia',joaca_TRIVIA,(g,a)=>joaca_trivia(g,a[3]))},
  {id:'chess',ic:'♟',n:'Șah',subs:subs('chess',[['daily','📅','Problema zilei',null],['mix','🎲','La întâmplare',''],['m1','①','Mat în 1','mateIn1'],['m2','②','Mat în 2','mateIn2'],['fork','🍴','Furculiță','fork'],['pin','📌','Legătură','pin'],['back','🚧','Mat pe ultima linie','backRankMate'],['end','🏁','Finaluri','endgame']],(g,a)=>joaca_chess(g,a[3]))},
  {id:'math',ic:'🔢',n:'Socoteli',subs:subs('math',[['count','🍎','Numără'],['add10','➕','Adunare până la 10'],['sub10','➖','Scădere până la 10'],['to100','💯','Până la 100'],['mul','✖','Tabla înmulțirii'],['div','➗','Împărțire'],['cmp','⚖','Mai mare sau mai mic?'],['seq','🔢','Ce număr urmează?'],['clock','🕒','Cât e ceasul?'],['lei','💰','La cumpărături']],(g,a)=>joaca_math(g,a[0]))}];
 joaca_card=null;
 joaca_root=hub({key:'ubq_joaca_ui',intro:'Alege un joc, apoi o fișă-întrebare și un răspuns. Merge cu degetul și cu telecomanda. Scorul rămâne doar pe acest dispozitiv.',cats,
  foot:[hub_link('Open Trivia DB (CC BY-SA 4.0)','https://opentdb.com/',''),hub_link('Probleme Lichess (CC0)','https://database.lichess.org/#puzzles',''),hub_link('Wikidata (CC0)','https://www.wikidata.org/',''),hub_link('Imagini: Wikimedia Commons (licență pe fișă)','https://commons.wikimedia.org/','')]});
 joaca_root.addEventListener('click',e=>{const c=e.target.closest('.hub-card');if(c){joaca_card=c;joaca_dress()}});
 panel('🧩 Joacă și învață',joaca_root)}
