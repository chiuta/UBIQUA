/* SPDX-License-Identifier: Apache-2.0
   „Țările lumii”: fișe pe continente și grupuri, topuri, indicatori (Banca Mondială), UE (Eurostat),
   cursuri (BCE și BNM prin Frankfurter), sărbători (Nager.Date; Moldova: OpenHolidays), comparații. Fără chei.
   Tabelul cod → regiune ONU M49, monedă, limbi oficiale: derivat din Unicode CLDR (Unicode License v3).
   Capitale, prefix, sens de circulație: Wikidata (CC0). Drapele: flagcdn.com (domeniu public). */
const tari_T='AD039EUR:ca|AE145AED:ar|AF034AFN:fa,ps|AG029XCD:en|AL039ALL:sq|AM145AMD:hy|AO017AOA:pt|AR005ARS:es|AT155EUR:de|AU053AUD:en|AZ145AZN:az|BA039BAM:bs,hr,sr|BB029BBD:en|BD034BDT:bn|BE155EUR:nl,fr,de|BF011XOF:fr|BG151EUR:bg|BH145BHD:ar|BI014BIF:rn,fr,en|BJ011XOF:fr|BN035BND:ms|BO005BOB:es,qu,ay|BR005BRL:pt|BS029BSD:en|BT034BTN:dz|BW018BWP:en,tn|BY151BYN:ru,be|BZ013BZD:en|CA021CAD:en,fr|CD017CDF:fr|CF017XAF:sg,fr|CG017XAF:fr|CH155CHF:de,fr,it,rm|CI011XOF:fr|CL005CLP:es|CM017XAF:fr,en|CN030CNY:zh|CO005COP:es|CR013CRC:es|CU029CUP:es|CV011CVE:pt|CY145EUR:el,tr|CZ151CZK:cs|DE155EUR:de|DJ014DJF:fr,ar|DK154DKK:da|DM029XCD:en|DO029DOP:es|DZ015DZD:ar,fr|EC005USD:es,qu|EE154EUR:et|EG015EGP:ar|ER014ERN:ti,en,ar|ES039EUR:es|ET014ETB:am|FI154EUR:fi,sv|FJ054FJD:en,fj,hi|FM057USD:en|FR155EUR:fr|GA017XAF:fr|GB154GBP:en|GD029XCD:en|GE145GEL:ka|GH011GHS:en|GM011GMD:en|GN011GNF:fr|GQ017XAF:es,fr,pt|GR039EUR:el|GT013GTQ:es|GW011XOF:pt|GY005GYD:en|HN013HNL:es|HR039EUR:hr|HT029HTG:ht,fr|HU151HUF:hu|ID035IDR:id|IE154EUR:en,ga|IL145ILS:he,ar|IN034INR:hi,en|IQ145IQD:ar|IR034IRR:fa|IS154ISK:is|IT039EUR:it|JM029JMD:en|JO145JOD:ar|JP030JPY:ja|KE014KES:sw,en|KG143KGS:ky,ru|KH035KHR:km|KI057AUD:en,gil|KM014KMF:ar,fr|KN029XCD:en|KP030KPW:ko|KR030KRW:ko|KW145KWD:ar|KZ143KZT:ru,kk|LA035LAK:lo|LB145LBP:ar|LC029XCD:en|LI155CHF:de|LK034LKR:si,ta|LR011LRD:en|LS018LSL:st,en|LT154EUR:lt|LU155EUR:fr,lb,de|LV154EUR:lv|LY015LYD:ar|MA015MAD:ar,fr,tzm|MC155EUR:fr|MD151MDL:ro|ME039EUR:sr|MG014MGA:mg,fr,en|MH057USD:en,mh|MK039MKD:mk|ML011XOF:fr|MM035MMK:my|MN030MNT:mn|MR011MRU:ar|MT039EUR:mt,en|MU014MUR:fr,en|MV034MVR:dv|MW014MWK:en,ny|MX013MXN:es|MY035MYR:ms|MZ014MZN:pt|NA018NAD:en|NE011XOF:fr|NG011NGN:en,yo|NI013NIO:es|NL155EUR:nl|NO154NOK:no|NP034NPR:ne|NR057AUD:en,na|NZ053NZD:en,mi|OM145OMR:ar|PA013PAB:es|PE005PEN:es,qu|PG054PGK:tpi,en,ho|PH035PHP:en,fil|PK034PKR:ur,en|PL151PLN:pl|PS145ILS:ar|PT039EUR:pt|PW057USD:pau,en|PY005PYG:gn,es|QA145QAR:ar|RO151RON:ro|RS039RSD:sr|RU151RUB:ru|RW014RWF:rw,en,fr|SA145SAR:ar|SB054SBD:en|SC014SCR:fr,en|SD015SDG:ar,en|SE154SEK:sv|SG035SGD:en,zh,ms,ta|SI039EUR:sl|SK151EUR:sk|SL011SLE:en|SM039EUR:it|SN011XOF:wo,fr|SO014SOS:so,ar|SR005SRD:nl|SS014SSP:en|ST017STN:pt|SV013USD:es|SY145SYP:ar|SZ018SZL:en,ss|TD017XAF:ar,fr|TG011XOF:fr|TH035THB:th|TJ143TJS:tg|TL035USD:pt,tet|TM143TMT:tk|TN015TND:ar,fr|TO061TOP:to,en|TR145TRY:tr|TT029TTD:en|TV061AUD:tvl,en|TW030TWD:zh,nan,hak|TZ014TZS:sw,en|UA151UAH:uk,ru|UG014UGX:sw,en|US021USD:en|UY005UYU:es|UZ143UZS:uz|VA039EUR:it,la|VC029XCD:en|VE005VES:es|VN035VND:vi|VU054VUV:bi,en,fr|WS061WST:sm,en|XK039EUR:sq,sr|YE145YER:ar|ZA018ZAR:zu,xh,af,en,nso,tn,st,ts,ss,ve,nr|ZM014ZMW:en|ZW014ZWG:sn,en,nd';
const tari_REG={'015':'Africa de Nord','011':'Africa de Vest','014':'Africa de Est','017':'Africa Centrală','018':'Africa Australă','021':'America de Nord','013':'America Centrală','029':'Caraibe','005':'America de Sud','030':'Asia de Est','034':'Asia de Sud','035':'Asia de Sud-Est','143':'Asia Centrală','145':'Asia de Vest','039':'Europa de Sud','151':'Europa de Est','154':'Europa de Nord','155':'Europa de Vest','053':'Australia și Noua Zeelandă','054':'Melanezia','057':'Micronezia','061':'Polinezia'};
const tari_KONT=[['eu','Europa','039,151,154,155'],['as','Asia','030,034,035,143,145'],['af','Africa','011,014,015,017,018'],['na','America de Nord','013,021,029'],['sa','America de Sud','005'],['oc','Oceania','053,054,057,061']];
const tari_GR=[['vec','Vecinii României','BG HU MD RS UA'],['ue','Uniunea Europeană','AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'],
 ['euro','Zona euro','AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'],['sch','Spațiul Schengen','AT BE BG CH CZ DE DK EE ES FI FR GR HR HU IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK'],
 ['nato','NATO','AL BE BG CA CZ DE DK EE ES FI FR GB GR HR HU IS IT LT LU LV ME MK NL NO PL PT RO SE SI SK TR US'],['see','Europa de Sud-Est','AL BA BG GR HR ME MK RO RS SI XK'],
 ['nord','Nordice și baltice','DK EE FI IS LT LV NO SE'],['orient','Orientul Mijlociu','AE BH CY EG IL IQ IR JO KW LB OM PS QA SA SY TR YE'],['asean','ASEAN','BN ID KH LA MM MY PH SG TH TL VN']];
const tari_CMP=[['SP.POP.TOTL','Populație','',-1],['SP.DYN.LE00.IN','Speranța de viață',' ani',1],['NY.GDP.PCAP.PP.CD','PIB pe locuitor (PPP)',' $',0],['IT.NET.USER.ZS','Utilizatori de internet','%',1],['AG.LND.FRST.ZS','Păduri','%',1],['EN.GHG.CO2.PC.CE.AR5','CO₂ pe locuitor',' t',1],['SP.DYN.TFRT.IN','Copii per femeie','',2],['SP.POP.65UP.TO.ZS','Peste 65 de ani','%',1],['EN.POP.DNST','Densitate (loc./km²)','',0]];
/* topuri și indicatori: id, buton, cod Banca Mondială, unitate, zecimale (-1 = milioane), sens (-1 = descrescător) */
const tari_TOP=[['pop','👥 Cele mai populate','SP.POP.TOTL',' loc.',-1,-1],['popm','🧍 Cele mai puțin populate','SP.POP.TOTL',' loc.',-1,1],['mari','🗺 Cele mai întinse','AG.LND.TOTL.K2',' km²',0,-1],['mici','🔎 Cele mai mici','AG.LND.TOTL.K2',' km²',0,1],
 ['dens','🏙 Cele mai dens populate','EN.POP.DNST',' loc./km²',0,-1],['rare','🌵 Cele mai rar populate','EN.POP.DNST',' loc./km²',1,1],['cresc','📈 Cea mai rapidă creștere','SP.POP.GROW','% pe an',2,-1],['scad','📉 Populație în scădere','SP.POP.GROW','% pe an',2,1]];
const tari_IND=[['viata','❤ Speranța de viață','SP.DYN.LE00.IN',' ani',1,-1],['net','🌐 Internet','IT.NET.USER.ZS','%',1,-1],['paduri','🌲 Păduri (% din teritoriu)','AG.LND.FRST.ZS','%',1,-1],['co2','🏭 Emisii CO₂ pe locuitor','EN.GHG.CO2.PC.CE.AR5',' t',1,-1],
 ['regen','♻ Energie regenerabilă (% din consum)','EG.FEC.RNEW.ZS','%',1,-1],['pib','💰 PIB pe locuitor (PPP)','NY.GDP.PCAP.PP.CD',' $',0,-1],['arii','🏞 Arii protejate','ER.PTD.TOTL.ZS','%',1,-1],['inf','👶 Mortalitate infantilă (la 1000)','SP.DYN.IMRT.IN','‰',1,1],
 ['cerc','🔬 Cercetare (% din PIB)','GB.XPD.RSDV.GD.ZS','%',2,-1],['somaj','💼 Șomaj','SL.UEM.TOTL.ZS','%',1,-1]];
/* Eurostat: id, buton, set de date, filtre, unitate, zecimale */
const tari_ES=[['pop','👥 Populație','demo_pjan','sex=T&age=TOTAL','',-1],['salariu','💶 Salariu minim brut','earn_mw_cur','currency=EUR',' €',0],['somaj','💼 Șomaj','une_rt_a','age=Y15-74&sex=T&unit=PC_ACT','%',1],['inflatie','📈 Inflație anuală (ultima lună)','prc_hicp_minr','coicop18=TOTAL&unit=RCH_A','%',1],
 ['preturi','🛒 Nivelul prețurilor (UE = 100)','prc_ppp_ind','na_item=PLI_EU27_2020&ppp_cat=A01','',0],['pps','💰 PIB pe locuitor (PPS, UE = 100)','prc_ppp_ind','na_item=VI_PPS_EU27_2020_HAB&ppp_cat=GDP','',0],['viata','❤ Speranța de viață','demo_mlexpec','sex=T&age=Y_LT1',' ani',1],['regen','♻ Energie regenerabilă','nrg_ind_ren','nrg_bal=REN&unit=PC','%',1],
 ['studii','🎓 Studii superioare (25–34 ani)','edat_lfse_03','sex=T&age=Y25-34&isced11=ED5-8&unit=PC','%',1],['trafic','🚗 Decese în trafic (la 100.000)','sdg_11_40','unit=RT&tra_infr=TOTAL','',1]];
const tari_WB='https://api.worldbank.org/v2/country/',tari_FX='https://api.frankfurter.dev/v2/rates?base=EUR&providers=',tari_COL=['#ffb703','#4cc9f0','#90be6d','#f94144','#b388ff','#ff8fab'];
const tari_HT={Bank:'bancară',School:'școlară',Authorities:'instituții publice',Optional:'opțională',Observance:'comemorativă'};
const tari_MEM=new Map();let tari_L=null;

function tari_list(){return tari_L||(tari_L=tari_T.split('|').map(s=>({cc:s.slice(0,2),r:s.slice(2,5),cur:s.slice(5,8),lg:s.slice(9)})))}
const tari_by=cc=>tari_list().find(c=>c.cc===cc);
const tari_nm=cc=>cc==='EU'?'UE':cc==='1W'?'Lumea':cName(cc);
const tari_flag=(cc,w)=>'https://flagcdn.com/w'+w+'/'+cc.toLowerCase()+'.png';
const tari_mil=v=>v>=1e9?nf(v/1e9,2)+' mld.':v>=1e6?nf(v/1e6,1)+' mil.':nf(v);
const tari_val=(v,d)=>d<0?tari_mil(v):nf(v,d);
const tari_pl=(n,a,b)=>n===1?'1 '+a:nf(n)+(n>=20&&(n%100===0||n%100>=20)?' de ':' ')+b;
function tari_cur(c){try{return new Intl.DisplayNames(DL,{type:'currency'}).of(c)}catch{return c}}
function tari_memo(k,f){let p=tari_MEM.get(k);if(!p){p=f();tari_MEM.set(k,p);p.catch(()=>tari_MEM.delete(k))}return p}

/* ---- Banca Mondială ---- */
/* procentele din afara intervalului 0–100 sunt erori în sursă (ex. cercetare în Venezuela) */
const tari_ok=(ind,v)=>v!=null&&!(ind.slice(-3)==='.ZS'&&(v<0||v>100));
function tari_wb(ind){return tari_memo(ind,async()=>{const j=await hub_json(tari_WB+'all/indicator/'+ind+'?format=json&mrnev=1&per_page=400'),m=new Map();
 for(const r of j&&j[1]||[])if(tari_ok(ind,r.value))m.set(r.country.id,{v:r.value,y:r.date});if(!m.size)throw Error('gol');return m})}
const tari_wbcc=l=>l.filter(c=>c!=='TW'&&c!=='VA');
function tari_multi(ccs){const l=tari_wbcc(ccs).join(';');return tari_memo('m'+l,async()=>{const j=await hub_json(tari_WB+l+'/indicator/'+tari_CMP.map(x=>x[0]).join(';')+'?source=2&format=json&mrnev=1&per_page=1000'),m=new Map();
 for(const r of j&&j[1]||[])if(r.value!=null)m.set(r.country.id+'|'+r.indicator.id,{v:r.value,y:r.date});if(!m.size)throw Error('gol');return m})}

/* ---- Wikidata: capitală, coordonate, prefix, sens de circulație, articol (ținute 30 de zile) ---- */
function tari_facts(){return tari_memo('wd',async()=>{
 const lg=/^[a-z]{2,3}$/.test(UL)?UL:'ro',old=store.get('ubq_tari_f',null);
 if(old&&old.l===lg&&old.t>Date.now()-2592e6&&old.d)return old.d;
 const q='PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX schema: <http://schema.org/> '
  +`SELECT ?code ?c ?sl ?cap ?capc ?tel ?side ?wp WHERE{VALUES ?code{${tari_list().map(x=>'"'+x.cc+'"').join(' ')}} ?c wdt:P297 ?code; wikibase:sitelinks ?sl. FILTER NOT EXISTS{?c wdt:P576 ?g} OPTIONAL{?c wdt:P36 ?k. OPTIONAL{?k rdfs:label ?a FILTER(LANG(?a)="${lg}")} OPTIONAL{?k rdfs:label ?m FILTER(LANG(?m)="mul")} OPTIONAL{?k rdfs:label ?e FILTER(LANG(?e)="en")} BIND(COALESCE(?a,?m,?e) AS ?cap) OPTIONAL{?k wdt:P625 ?capc}} OPTIONAL{?c wdt:P474 ?tel} OPTIONAL{?c wdt:P1622 ?side} OPTIONAL{?wp schema:about ?c; schema:isPartOf <https://${lg}.wikipedia.org/>}}`;
 let j,err;for(const u of['https://query.wikidata.org/sparql','https://query-next.wikidata.org/sparql'])try{j=await hub_json(u+'?format=json&query='+encodeURIComponent(q),{headers:{'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'}});break}catch(e){err=e;if(/^(429|403)$/.test(e.message))break}
 if(!j)throw err;
 const best=new Map(),d={};
 for(const b of j.results.bindings){const k=b.code.value,s=+b.sl.value,x=best.get(k);if(!x||s>x.s)best.set(k,{s,q:b.c.value,r:[b]});else if(x.q===b.c.value)x.r.push(b)}
 best.forEach((x,k)=>{const u=f=>[...new Set(x.r.map(r=>r[f]&&r[f].value).filter(Boolean))],p=/point\s*\(\s*(\S+)\s+([^\s)]+)/i.exec(u('capc')[0]||''),w=u('wp')[0]||'';
  d[k]=[u('cap').join(', '),p?+p[2]:null,p?+p[1]:null,u('tel').join(', '),u('side').length&&u('side').every(v=>/11920728$/.test(v))?1:0,w.split('/wiki/')[1]||'']});
 if(!Object.keys(d).length)throw Error('gol');store.set('ubq_tari_f',{t:Date.now(),l:lg,d});return d})}

/* ---- date comune pentru fișe ---- */
async function tari_base(){
 const[f,p,a]=await Promise.all([tari_facts().catch(()=>({})),tari_wb('SP.POP.TOTL').catch(()=>new Map()),tari_wb('AG.LND.TOTL.K2').catch(()=>new Map())]);
 if(!p.size&&!Object.keys(f).length)throw Error('fără date');
 const cam=new Map(),rad=new Map(),tv=new Map(),add=(m,k,x)=>{if(!k)return;k=k==='UK'?'GB':k;const l=m.get(k);l?l.push(x):m.set(k,[x])};
 for(const i of items)add(cam,iso(i),i);for(const s of CAT&&CAT.radio||[])add(rad,s[2],s);for(const s of CAT&&CAT.tv||[])add(tv,s[1],s);
 return{f,p,a,cam,rad,tv}}
const tari_popu=(cc,D)=>D.p.has(cc)?D.p.get(cc).v:{TW:23595300,VA:1000}[cc];
const tari_hay=(c,D)=>norm([tari_nm(c.cc),(D.f[c.cc]||[])[0],c.lg&&langName(c.lg),c.cur,tari_cur(c.cur),tari_REG[c.r]].join(' '));
function tari_card(c,D){const cc=c.cc,f=D.f[cc]||[],n=tari_nm(cc),pop=tari_popu(cc,D),ar=D.a.has(cc)?D.a.get(cc).v:{TW:36197,VA:.49}[cc];
 const d=[f[0]&&'Capitala: '+f[0],pop&&'Populație: '+nf(pop)+(D.p.has(cc)?' ('+D.p.get(cc).y+', Banca Mondială)':' (estimare)'),ar&&'Suprafața uscatului: '+nf(ar,ar<10?2:0)+' km²',pop&&ar&&'Densitate: '+nf(pop/ar,1)+' loc./km²',c.lg&&'Limbi oficiale: '+langName(c.lg),'Moneda: '+tari_cur(c.cur)+' ('+c.cur+')',f[3]&&'Prefix telefonic: '+f[3],cc!=='XK'&&'Domeniu internet: .'+(cc==='GB'?'uk':cc.toLowerCase()),f.length&&'Se circulă pe '+(f[4]?'stânga':'dreapta'),'Regiune (ONU): '+tari_REG[c.r],(cc==='IL'||cc==='PS')&&'Statutul Ierusalimului este disputat.'].filter(Boolean).join('\n');
 return{t:n,s:[f[0],pop&&tari_mil(pop)+' loc.'].filter(Boolean).join(' · '),img:tari_flag(cc,320),big:tari_flag(cc,640),fit:true,alt:'Drapel: '+n,d,la:f[1],lo:f[2],
  href:'https://'+(/^[a-z]{2,3}$/.test(UL)?UL:'ro')+'.wikipedia.org/'+(f[5]?'wiki/'+f[5]:'w/index.php?search='+encodeURIComponent(n)),hrefText:'📖 Wikipedia',
  lic:'Wikidata (CC0) · Banca Mondială (CC BY 4.0) · drapel: domeniu public',actions:tari_acts(c,D)}}

/* ---- butoanele din fișă ---- */
function tari_more(t,job){const d=$('xb').querySelector('.hub-detail');if(!d)return;
 let s=d.querySelector('.tari-x');if(!s){s=el('div',{className:'tari-x'});d.append(s)}
 const b=el('div',{},P('Se încarcă…'));s.replaceChildren(el('h4',{textContent:t}),b);s.scrollIntoView({block:'nearest'});
 new Promise(ok=>ok(job())).then(n=>{if(b.isConnected)b.replaceChildren(...[].concat(n))}).catch(()=>{if(b.isConnected)b.replaceChildren(P('Indisponibil acum. Încearcă din nou.'))})}
function tari_see(l){const p=l.filter(playable);if(p.length){play(p[0],p);return}
 /* fără flux în player: căutarea, cu numele de țară cel mai des folosit la aceste camere */
 const m=new Map();for(const x of l){const k=x.c.split('/')[0].trim();m.set(k,(m.get(k)||0)+1)}
 $('q').value=[...m].sort((a,b)=>b[1]-a[1])[0][0];pick()}
function tari_media(cc,f,m){const n=tari_nm(cc),s=$('cc');if(![].some.call(s.options,o=>o.value===cc))s.append(el('option',{value:cc,textContent:n}));openMedia({n,c:n,cc,la:f[1],lo:f[2]},m)}
function tari_acts(c,D){const cc=c.cc,f=D.f[cc]||[],cam=D.cam.get(cc),rad=D.rad.get(cc),tv=D.tv.get(cc),a=[];
 if(cam)a.push([`📷 Vezi camerele din țară (${cam.filter(playable).length||cam.length})`,()=>tari_see(cam)]);
 if(rad)a.push([`📻 Radio (${rad.length})`,()=>tari_media(cc,f,'radio')]);
 if(tv)a.push([`📺 TV (${tv.length})`,()=>tari_media(cc,f,'tv')]);
 a.push(['📊 Indicatori',()=>tari_more('📊 Față de România, UE și lume',()=>tari_table([...new Set([cc,'RO','EU','1W'])]))]);
 a.push(['🎉 Sărbători 2027',()=>tari_more('🎉 Sărbători legale 2027',()=>tari_holNodes(cc,2027))]);
 if(c.cur!=='RON')a.push(['💱 Curs',()=>tari_more('💱 '+tari_cur(c.cur),()=>tari_rateNodes(c.cur))]);
 if(ANTHEMS[cc])a.push(['🎵 Imnul',()=>tari_more('🎵 Imnul',()=>anthemBox(cc))]);
 if(WFILMS[cc])a.push(['🎬 Filme libere',()=>tari_more('🎬 Filme libere',()=>countryFilms(cc))]);
 return a}

/* ---- liste de țări ---- */
async function tari_show(pred,{q,page},extra){const D=await tari_base(),nq=norm(q||'').trim(),l=tari_list().filter(c=>pred(c)&&(!nq||tari_hay(c,D).includes(nq))).sort((a,b)=>tari_nm(a.cc).localeCompare(tari_nm(b.cc),'ro'));
 const tot=l.reduce((s,c)=>s+(tari_popu(c.cc,D)||0),0);
 return{items:l.slice(page*40,page*40+40).map(c=>{const x=tari_card(c,D);if(extra)extra(x,c);return x}),more:l.length>(page+1)*40,note:l.length?tari_pl(l.length,'țară','țări')+' · '+tari_mil(tot)+' locuitori. Apasă pe o țară pentru fișă.':''}}
async function tari_rank([,,ind,u,dc,dir],{q,page}){const[D,m]=await Promise.all([tari_base(),tari_wb(ind)]),nq=norm(q||'').trim();
 const l=tari_list().filter(c=>m.has(c.cc)).sort((a,b)=>dir*(m.get(a.cc).v-m.get(b.cc).v)),val=cc=>tari_val(m.get(cc).v,dc)+u,ro=l.findIndex(c=>c.cc==='RO');
 const sel=l.map((c,k)=>[c,k+1]).filter(([c])=>!nq||tari_hay(c,D).includes(nq));
 return{items:sel.slice(page*30,page*30+30).map(([c,k])=>{const x=tari_card(c,D),y=m.get(c.cc).y;
   x.t=k+'. '+x.t;x.s=val(c.cc)+' ('+y+')';x.d=`Locul ${k} din ${l.length}: ${val(c.cc)} (${y})\n`+x.d;
   x.actions.unshift(['📈 Evoluție',()=>tari_more('📈 Evoluție din 1990',()=>tari_wbHist(ind,[...new Set([c.cc,'RO','1W'])],dc))]);return x}),
  more:sel.length>(page+1)*30,note:[ro>=0&&`România: locul ${ro+1} din ${l.length} (${val('RO')}).`,m.has('EU')&&'UE: '+val('EU')+'.',m.has('1W')&&'Lume: '+val('1W')+'.'].filter(Boolean).join(' ')}}

/* ---- tabel și grafice ---- */
async function tari_table(ccs){const m=await tari_multi(ccs),t=el('table',{className:'stats',style:'font-size:.85em'},el('tr',{},el('th'),...ccs.map(c=>el('th',{textContent:tari_nm(c)}))));
 for(const[ind,n,u,dc]of tari_CMP)t.append(el('tr',{},el('th',{textContent:n}),...ccs.map(c=>{const x=m.get(c+'|'+ind);return el('td',{textContent:x?tari_val(x.v,dc)+u:'—'})})));
 return[el('div',{style:'overflow-x:auto'},t),el('small',{textContent:'Banca Mondială, ultimul an disponibil (CC BY 4.0).'})]}
function tari_chart(series,dec){series=series.filter(s=>s.p.length>1);if(!series.length)return P('Fără date pentru grafic.');
 const xs=[...new Set(series.reduce((a,s)=>a.concat(s.p.map(p=>p[0])),[]))].sort(),ys=series.reduce((a,s)=>a.concat(s.p.map(p=>p[1])),[]);
 let lo=Math.min(...ys),hi=Math.max(...ys);if(hi===lo){hi+=1;lo-=1}
 const cv=el('canvas',{width:640,height:300,role:'img','aria-label':'Grafic: '+series.map(s=>s.n).join(', ')}),g=cv.getContext('2d'),at=new Map(xs.map((x,i)=>[x,i])),X=i=>90+i/Math.max(1,xs.length-1)*540,Y=v=>260-(v-lo)/(hi-lo)*210,fm=v=>Math.abs(v)>=1e6?tari_mil(v):nf(v,dec<0?0:dec);
 cv.style.cssText='display:block;width:100%;max-width:640px;border-radius:8px';g.fillStyle='#0b1220';g.fillRect(0,0,640,300);g.font='14px sans-serif';g.strokeStyle='#334155';g.fillStyle='#cbd5e1';
 for(let k=0;k<3;k++){const v=lo+(hi-lo)*k/2,y=Y(v);g.lineWidth=1;g.beginPath();g.moveTo(90,y);g.lineTo(630,y);g.stroke();g.fillText(fm(v),4,y+5)}
 g.fillText(xs[0],90,288);g.textAlign='right';g.fillText(xs[xs.length-1],630,288);g.textAlign='left';
 series.forEach((s,k)=>{g.strokeStyle=g.fillStyle=tari_COL[k%6];g.lineWidth=2.5;g.beginPath();s.p.slice().sort((a,b)=>a[0]<b[0]?-1:1).forEach((p,j)=>{g[j?'lineTo':'moveTo'](X(at.get(p[0])),Y(p[1]))});g.stroke();g.fillText('● '+s.n,90+k%3*180,18+(k/3|0)*18)});
 return cv}
async function tari_wbHist(ind,ccs,dc){const l=tari_wbcc(ccs);const j=await hub_json(tari_WB+l.join(';')+'/indicator/'+ind+'?format=json&per_page=1000&date=1990:'+new Date().getFullYear());
 return[tari_chart(l.map(c=>({n:tari_nm(c),p:(j[1]||[]).filter(r=>r.country.id===c&&tari_ok(ind,r.value)).map(r=>[r.date,r.value])})),dc),el('small',{textContent:'Banca Mondială (CC BY 4.0).'})]}

/* ---- Eurostat (UE) ---- */
const tari_EC=cc=>cc==='GR'?'EL':cc;
const tari_per=t=>/^\d{4}-\d\d$/.test(t)?tari_fd(t+'-01',{month:'long',year:'numeric'}):t.replace(/^(\d{4})-S(\d)$/,'sem. $2, $1');
async function tari_es(ds,p){const j=await hub_json('https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'+ds+'?format=JSON&lang=EN&'+p),g=j.dimension.geo.category.index,t=j.dimension.time.category.index,mul={},o={};
 for(let k=j.id.length-1,m=1;k>=0;k--){mul[j.id[k]]=m;m*=j.size[k]}
 for(const G in g)for(const T in t){const v=j.value[g[G]*mul.geo+t[T]*mul.time];if(v!=null)(o[G]=o[G]||[]).push([T,v])}
 for(const G in o)o[G].sort((a,b)=>a[0]<b[0]?-1:1);return o}
async function tari_euro([,,ds,p,u,dc],{page}){const[D,o]=await Promise.all([tari_base(),tari_memo(ds+p,()=>tari_es(ds,p+'&lastTimePeriod=1'))]);
 const last=g=>o[g][o[g].length-1],val=g=>tari_val(last(g)[1],dc)+u,l=tari_GR[1][2].split(' ').filter(c=>o[tari_EC(c)]).sort((a,b)=>last(tari_EC(b))[1]-last(tari_EC(a))[1]);
 if(!l.length)throw Error('gol');const ro=l.indexOf('RO'),eu=o.EU27_2020?val('EU27_2020'):'';
 return{items:l.slice(page*30,page*30+30).map((cc,i)=>{const k=page*30+i+1,g=tari_EC(cc),x=tari_card(tari_by(cc),D),time=tari_per(last(g)[0]);
   x.t=k+'. '+x.t;x.s=val(g)+' ('+time+')';x.d=`Locul ${k} din ${l.length} state UE cu date: ${val(g)} (${time})`+(eu?'\nMedia UE: '+eu:'')+'\n'+x.d;
   x.lic='Eurostat (reutilizare cu menționarea sursei) · '+x.lic;x.href='https://ec.europa.eu/eurostat/databrowser/view/'+ds+'/default/table';x.hrefText='🌐 Datele la Eurostat';
   x.actions.unshift(['📈 Evoluție',()=>tari_more('📈 Evoluție',async()=>{const cs=[...new Set([cc,'RO'])],h=await tari_es(ds,p+'&lastTimePeriod=36'+cs.map(c=>'&geo='+tari_EC(c)).join('')+'&geo=EU27_2020');
     return[tari_chart(cs.map(c=>({n:tari_nm(c),p:h[tari_EC(c)]||[]})).concat({n:'media UE',p:h.EU27_2020||[]}),dc),el('small',{textContent:'Sursa: Eurostat, setul '+ds+'.'})]})]);return x}),
  more:l.length>(page+1)*30,note:[ro>=0&&`România: locul ${ro+1} din ${l.length} (${val('RO')}).`,eu&&'Media UE: '+eu+'.','Valorile cele mai mari sunt primele.'].filter(Boolean).join(' ')}}

/* ---- cursuri (BCE; BNM pentru leul moldovenesc) ---- */
const tari_day=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const tari_src=pr=>pr==='ECB'?'BCE':'BNM';
function tari_fx(pr){return tari_memo('fx'+pr,async()=>{const j=await hub_json(tari_FX+pr+'&from='+tari_day(new Date(Date.now()-40*864e5))),by={},now={EUR:1},old={EUR:1},cut=tari_day(new Date(Date.now()-30*864e5));let date='';
 for(const x of j)(by[x.quote]=by[x.quote]||[]).push([x.date,x.rate]);
 for(const q in by){const l=by[q].sort((a,b)=>a[0]<b[0]?-1:1),z=l[l.length-1];now[q]=z[1];if(z[0]>date)date=z[0];old[q]=(l.find(p=>p[0]>=cut)||l[0])[1]}
 if(!date)throw Error('gol');return{now,old,date}})}
async function tari_hist(pr,c,home,years){const qs=[...new Set([c,home])].filter(x=>x!=='EUR').join(',');
 const j=await hub_json(tari_FX+pr+'&quotes='+qs+'&from='+tari_day(new Date(Date.now()-years*365.25*864e5))+'&group='+(years>1?'month':'week')),d={};
 for(const x of j){d[x.date]=d[x.date]||{EUR:1};d[x.date][x.quote]=x.rate}
 const p=Object.keys(d).filter(k=>d[k][c]&&d[k][home]).map(k=>[k,home==='EUR'?d[k][c]:d[k][home]/d[k][c]]);
 return[tari_chart([{n:home==='EUR'?'1 EUR în '+c:'1 '+c+' în '+home,p}],4),el('small',{textContent:'Curs de referință '+tari_src(pr)+', via Frankfurter.'})]}
async function tari_rateNodes(c){let pr='ECB',f=await tari_fx(pr);if(!f.now[c]){pr='NBM';f=await tari_fx(pr);if(!f.now[c]||!f.now.RON)return P('Nu avem un curs deschis pentru '+c+'.')}
 const v=f.now.RON/f.now[c],u=v<.1?100:1;return[P(`${u} ${c} = ${nf(v*u,4)} lei · 100 lei = ${nf(100/v,2)} ${c} (${tari_src(pr)}, ${tari_dmy(f.date)})`),...await tari_hist(pr,c,'RON',1)]}
function tari_conv(r){const codes=['EUR','RON','USD','GBP','CHF','MDL'].concat(Object.keys(r).sort()).filter((c,i,a)=>r[c]&&a.indexOf(c)===i);
 const a=el('input',{type:'number',value:'100',min:'0',step:'any','aria-label':'Suma'}),sel=(label,v)=>{const s=el('select',{'aria-label':label},...codes.map(c=>el('option',{value:c,textContent:c+' – '+tari_cur(c)})));s.value=v;return s},f=sel('Din moneda','EUR'),t=sel('În moneda','RON'),out=el('p',{role:'status'});
 const run=()=>{const v=parseFloat(a.value);out.textContent=isFinite(v)?`${nf(v,2)} ${f.value} = ${nf(v/r[f.value]*r[t.value],2)} ${t.value}`:''};a.oninput=f.onchange=t.onchange=run;run();
 return el('div',{},el('b',{textContent:'Convertor'}),el('div',{className:'bar'},a,f,el('span',{textContent:'→'}),t),out)}
async function tari_rates(pr,home){const{now,old,date}=await tari_fx(pr);if(!now[home])throw Error('fără curs');
 const top=['EUR','USD','GBP','CHF'],list=top.concat(Object.keys(now).filter(c=>top.indexOf(c)<0).sort()).filter(c=>c!==home&&now[c]),src=tari_src(pr),hn={RON:'lei',MDL:'lei moldovenești'}[home];
 let note=`Cursuri de referință ${src} din ${tari_dmy(date)}, pentru informare (nu sunt pentru tranzacții).`;
 if(home==='RON'){const md=await tari_fx('NBM').catch(()=>null),r=Object.assign({},now);if(md&&md.now.MDL&&md.now.RON)r.MDL=md.now.MDL*now.RON/md.now.RON;note=el('div',{},P(note+' Nu este cursul BNR.'),tari_conv(r))}
 return{items:list.map(c=>{const val=r=>home==='EUR'?r[c]:r[home]/r[c],v=val(now),u=home!=='EUR'&&v<.1?100:1,ch=(v/val(old)-1)*100;
   return{t:home==='EUR'?`1 EUR = ${nf(v,4)} ${c}`:`${u} ${c} = ${nf(v*u,4)} ${hn}`,s:tari_cur(c)+(isFinite(ch)?` · ${ch<0?'▼':'▲'} ${nf(Math.abs(ch),2)}% în 30 de zile`:''),img:c[0]==='X'?'':tari_flag(c==='EUR'?'eu':c.slice(0,2),320),ic:'💱',fit:true,
    d:`Curs de referință ${src} din ${tari_dmy(date)}.`+(home==='EUR'?'':`\n100 ${hn} = ${nf(100/v,2)} ${c}`),lic:(pr==='ECB'?'BCE (cu menționarea sursei)':'BNM (CC BY 4.0)')+' · Frankfurter',
    href:pr==='ECB'?'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html':'https://www.bnm.md/en/official_exchange_rates',hrefText:'🌐 '+src,
    actions:[1,5].map(y=>[`📈 ${y===1?'1 an':'5 ani'}`,()=>tari_more('📈 '+tari_cur(c),()=>tari_hist(pr,c,home,y))])}}),note}}

/* ---- sărbători legale ---- */
const tari_date=s=>{const p=s.split('-');return new Date(p[0],p[1]-1,p[2])};
const tari_fd=(s,o)=>tari_date(s).toLocaleDateString('ro',o||{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const tari_dm=s=>tari_fd(s,{day:'numeric',month:'long'});
const tari_dmy=s=>tari_fd(s,{day:'numeric',month:'long',year:'numeric'});
function tari_when(s){const t=new Date();t.setHours(0,0,0,0);const n=Math.round((tari_date(s)-t)/864e5);return n===0?'azi':n===1?'mâine':n>1?'peste '+tari_pl(n,'zi','zile'):'a trecut'}
/* Nager.Date pentru toate țările; Moldova din OpenHolidays (ODbL), unde Nager include și zile ale orașelor */
function tari_hol(cc,y){return tari_memo('h'+cc+y,async()=>{
 if(cc==='MD'){const l=await hub_json(`https://openholidaysapi.org/PublicHolidays?countryIsoCode=MD&languageIsoCode=RO&validFrom=${y}-01-01&validTo=${y}-12-31`);
  if(l.length)return l.map(h=>({cc,d:h.startDate,e:h.endDate>h.startDate?h.endDate:'',n:h.name&&h.name[0]?h.name[0].text:'Sărbătoare',src:'OpenHolidays API (ODbL)',u:'https://www.openholidaysapi.org/'})).sort((a,b)=>a.d<b.d?-1:1)}
 const r=await fetch(`https://date.nager.at/api/v3/PublicHolidays/${y}/${cc}`,{signal:AbortSignal.timeout(25000)});if(r.status===404||r.status===204)return[];if(!r.ok)throw Error(r.status);
 return(await r.json()).map(h=>({cc,d:h.date,n:cc==='RO'?h.localName:h.name,loc:cc==='RO'?'':h.localName,r:h.global?'':(h.counties||[]).map(x=>x.slice(3)).join(', '),k:h.types&&h.types.indexOf('Public')<0?h.types.map(t=>tari_HT[t]||t).join(', '):'',src:'Nager.Date',u:'https://date.nager.at/'}))})}
async function tari_next(cc){const y=new Date().getFullYear(),t=tari_day(new Date()),a=await tari_hol(cc,y),b=await tari_hol(cc,y+1);return a.concat(b).filter(h=>(h.e||h.d)>=t)}
const tari_span=(h,o)=>h.e?tari_fd(h.d,{weekday:o,day:'numeric',month:'long'})+' – '+tari_fd(h.e,{day:'numeric',month:'long',year:'numeric'}):tari_fd(h.d,{weekday:o,day:'numeric',month:'long',year:'numeric'});
const tari_hcard=h=>({t:h.n,s:tari_span(h,'long')+' · '+tari_when(h.d),d:[h.loc&&h.loc!==h.n&&'Nume local: '+h.loc,h.k&&'Tip: '+h.k,h.r&&'Numai în: '+h.r].filter(Boolean).join('\n'),lic:h.src,href:h.u,hrefText:'🌐 Sursa'});
async function tari_holNodes(cc,y){const l=await tari_hol(cc,y);if(!l.length)return P('Nu avem date deschise pentru această țară.');
 return[el('ul',{},...l.map(h=>el('li',{textContent:tari_fd(h.d,{weekday:'short',day:'numeric',month:'long'})+(h.e?' – '+tari_dm(h.e):'')+': '+h.n+(h.r?' (numai: '+h.r+')':'')+(h.k?' ('+h.k+')':'')}))),el('small',{textContent:'Sursa: '+l[0].src})]}
async function tari_year(cc,y){const l=await tari_hol(cc,y);let wd=0,n=0;
 for(const h of l){if(h.r||h.k)continue;for(let d=tari_date(h.d),z=tari_date(h.e||h.d);d<=z;d.setDate(d.getDate()+1)){n++;if(d.getDay()%6)wd++}}
 return{items:l.map(tari_hcard),note:l.length?`${tari_nm(cc)}, ${y}: ${tari_pl(n,'zi liberă legală','zile libere legale')}, din care ${wd} în zile lucrătoare (luni–vineri).`:'Nu avem date deschise pentru această țară.'}}
async function tari_soon(){const out=[];for(const cc of['RO','BG','HU','MD','RS','UA'])try{out.push(...(await tari_next(cc)).slice(0,8))}catch{}
 if(!out.length)throw Error('fără date');out.sort((a,b)=>a.d<b.d?-1:1);
 return{items:out.slice(0,40).map(h=>Object.assign(tari_hcard(h),{s:tari_nm(h.cc)+' · '+tari_span(h,'short')+' · '+tari_when(h.d),img:tari_flag(h.cc,320),fit:true})),note:'Următoarele sărbători din România și din vecini.'}}
async function tari_world({page}){const l=await tari_memo('nw',()=>hub_json('https://date.nager.at/api/v3/NextPublicHolidaysWorldwide'));
 return{items:l.slice(page*40,page*40+40).map(h=>({t:h.name,s:tari_nm(h.countryCode)+' · '+tari_fd(h.date,{weekday:'short',day:'numeric',month:'long'})+' · '+tari_when(h.date),img:tari_flag(h.countryCode,320),fit:true,d:h.localName!==h.name?'Nume local: '+h.localName:'',lic:'Nager.Date',href:'https://date.nager.at/'})),more:l.length>(page+1)*40,note:'Sărbători din toată lumea în următoarele 7 zile.'}}
async function tari_weekend(){const l=await hub_json('https://date.nager.at/api/v3/LongWeekend/2027/RO');
 return{items:l.map(w=>({t:tari_dm(w.startDate)+' – '+tari_dm(w.endDate),s:tari_pl(w.dayCount,'zi','zile')+' libere'+(w.needBridgeDay?', dacă iei liber: '+w.bridgeDays.map(tari_dm).join(', '):', fără zile de concediu'),lic:'Nager.Date',href:'https://date.nager.at/',hrefText:'🌐 Sursa'})),note:'Weekenduri prelungite în România, 2027 (calculate de Nager.Date). Guvernul poate acorda și alte zile libere.'}}
async function tari_here(){const i=placeNow();let cc=i&&(iso(i)||ccOf(i))||'RO';if(cc==='UK')cc='GB';const l=await tari_next(cc);
 return{items:l.slice(0,30).map(tari_hcard),note:`Locul ales: ${i?i.n:'—'} (${tari_nm(cc)}). Sărbătorile legale care urmează.`+(l.length?'':' Nu avem date deschise pentru această țară.')}}

/* ---- comparații ---- */
async function tari_cmp(ccs){const m=await tari_multi(ccs);
 return tari_CMP.map(([ind,n,u,dc])=>{const v=ccs.map(c=>[c,m.get(c+'|'+ind)]),r=v.filter(a=>a[1]).sort((a,b)=>b[1].v-a[1].v),f=x=>x?tari_val(x.v,dc)+u:'—';
  return{t:n,s:v.map(([c,x])=>tari_nm(c)+': '+f(x)).join(' · '),d:'Clasament:\n'+r.map(([c,x],k)=>`${k+1}. ${tari_nm(c)}: ${f(x)} (${x.y})`).join('\n'),lic:'Banca Mondială (CC BY 4.0)',href:'https://data.worldbank.org/indicator/'+ind,hrefText:'🌐 Banca Mondială',
   actions:[['📈 Evoluție',()=>tari_more('📈 '+n,()=>tari_wbHist(ind,ccs,dc))]]}})}
function tari_find(s){const k=norm(s).trim();if(!k)return'';const al={sua:'US',usa:'US',america:'US',anglia:'GB','marea britanie':'GB',uk:'GB',olanda:'NL',coreea:'KR',moldova:'MD'};if(al[k])return al[k];
 const L=tari_list().map(c=>[c.cc,norm(tari_nm(c.cc))]),x=L.find(x=>x[1]===k)||L.find(x=>x[1].startsWith(k))||L.find(x=>x[1].includes(k));return x?x[0]:''}
async function tari_two({q}){let a='RO',b='FR';
 if(q){const t=norm(q);let p=t.split(/\s*(?:,|;|\bvs\b\.?)\s*/).filter(Boolean);if(p.length<2){const w=tari_find(t),m=t.split(/\s+si\s+/),r=m.slice(1).join(' si ');if(m.length>1&&!(w&&norm(tari_nm(w))===t)&&tari_find(m[0])&&tari_find(r)&&tari_find(m[0])!==tari_find(r))p=[m[0],r]}
  const c=p.slice(0,2).map(tari_find);a=c.length>1?c[0]:'RO';b=c.length>1?c[1]:c[0];if(!a||!b||a===b)return{items:[],note:'Scrie două țări diferite, de exemplu: România, Japonia.'}}
 return{items:await tari_cmp([a,b]),note:`${tari_nm(a)} față de ${tari_nm(b)}. Scrie alte țări în câmpul de căutare; apasă un indicator pentru clasament și grafic.`}}

function mod_tari(){start();
 const S=(id,n,load,ph)=>({id,n,load,ph}),Q='Caută: nume, capitală, limbă, monedă';
 const grp=(id,n,pred)=>S(id,n,a=>tari_show(pred,a),Q),inl=l=>{const s=' '+l+' ';return c=>s.indexOf(' '+c.cc+' ')>=0};
 const rank=(list,f,ph)=>list.map(d=>S(d[0],d[1],a=>f(d,a),ph));
 panel('🌍 Țările lumii',hub({key:'ubq_tari',layer:()=>xL,
  intro:'Fișa fiecărei țări: drapel, capitală, populație, limbi, monedă, sărbători, cursuri și indicatori deschiși. Din fișă vezi camerele, radioul și televiziunile din țara respectivă.',
  cats:[
   {id:'cont',ic:'🌍',n:'Continente',subs:tari_KONT.map(([id,n,r])=>grp(id,n,c=>r.indexOf(c.r)>=0)).concat(grp('toate','Toate țările',()=>true))},
   {id:'grup',ic:'🤝',n:'Regiuni și grupuri',subs:tari_GR.map(([id,n,l])=>grp(id,n,inl(l))).concat(grp('caraibe','Caraibe',c=>c.r==='029'))},
   {id:'limba',ic:'🗣',n:'După limbă',subs:[['ro','Română'],['fr','Franceză'],['en','Engleză'],['es','Spaniolă'],['pt','Portugheză'],['de','Germană'],['ar','Arabă'],['ru','Rusă']].map(([k,n])=>grp(k,n,c=>c.lg.split(',').indexOf(k)>=0))},
   {id:'top',ic:'🏆',n:'Topuri',subs:rank(tari_TOP,tari_rank,'Caută o țară în top')},
   {id:'ind',ic:'📊',n:'Indicatori',subs:rank(tari_IND,tari_rank,'Caută o țară în clasament')},
   {id:'ue',ic:'🇪🇺',n:'UE în cifre',subs:rank(tari_ES,tari_euro)},
   {id:'curs',ic:'💱',n:'Cursuri valutare',subs:[S('lei','În lei (BCE)',()=>tari_rates('ECB','RON')),S('mdl','În lei moldovenești (BNM)',()=>tari_rates('NBM','MDL')),S('eur','Față de euro (BCE)',()=>tari_rates('ECB','EUR'))]},
   {id:'sarb',ic:'🎉',n:'Sărbători',subs:[S('ro27','România 2027',()=>tari_year('RO',2027)),S('ro26','România 2026',()=>tari_year('RO',2026)),S('md27','Moldova 2027',()=>tari_year('MD',2027)),
     S('vecini','Urmează la noi și la vecini',tari_soon),S('lume','Urmează în lume',tari_world),S('weekend','Weekenduri prelungite 2027',tari_weekend),S('loc','📍 La locul ales',tari_here),
     S('tara','🔎 Alege țara',a=>tari_show(()=>true,a,(x,c)=>x.actions.splice(x.actions.findIndex(a=>a[0].indexOf('2027')>0),0,['🎉 Sărbători 2026',()=>tari_more('🎉 Sărbători legale 2026',()=>tari_holNodes(c.cc,2026))])),Q)]},
   {id:'comp',ic:'⚖',n:'Comparații',subs:[S('vecini','România și vecinii',async()=>({items:await tari_cmp(['RO','BG','HU','MD','RS','UA']),note:'Apasă un indicator pentru clasament și grafic.'})),
     S('ue','România, UE și lumea',async()=>({items:await tari_cmp(['RO','EU','1W']),note:'România față de media Uniunii Europene și a lumii.'})),S('doua','Alege două țări',tari_two,'ex.: România, Japonia')]}
  ],
  foot:[hub_link('Wikidata (CC0)','https://www.wikidata.org/wiki/Wikidata:Licensing',''),hub_link('Banca Mondială (CC BY 4.0)','https://datacatalog.worldbank.org/public-licenses',''),hub_link('Eurostat','https://ec.europa.eu/eurostat/help/copyright-notice',''),
   hub_link('BCE','https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html',''),hub_link('BNM (CC BY 4.0)','https://bnm.md/ro/printpdf/content/termeni-si-conditii-privind-utilizarea-datelor-si-statisticilor-publicate-pe-site-ul-web-al',''),hub_link('Frankfurter','https://frankfurter.dev/license/',''),
   hub_link('OpenHolidays (ODbL)','https://www.openholidaysapi.org/',''),hub_link('Nager.Date','https://nagerholidays.com/de/legal/termsofservice',''),hub_link('Unicode CLDR','https://www.unicode.org/license.txt',''),hub_link('Drapele: Flagpedia (domeniu public)','https://flagpedia.net/terms','')]}))}
