/* SPDX-License-Identifier: Apache-2.0
   ===== 🔋 Energie și mediu: cine produce curentul în Europa, soare și vânt la locul ales, lunile următoare,
   inundații pe 30 de zile, indicatori de mediu. Surse: Eurostat (CC BY 4.0), Open-Meteo (CC BY 4.0). */
const energie_ES='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/';
const energie_LIC='Eurostat (CC BY 4.0)';
const energie_LUNI=['ianuarie','februarie','martie','aprilie','mai','iunie','iulie','august','septembrie','octombrie','noiembrie','decembrie'];
const energie_BUC={la:44.4325,lo:26.1039,n:'București'};
const energie_M=new Map();
function energie_get(u){const h=energie_M.get(u);if(h&&Date.now()-h.at<36e5)return h.p;
 const p=hub_json(u,{signal:AbortSignal.timeout(40000)});energie_M.set(u,{at:Date.now(),p});p.catch(()=>energie_M.delete(u));return p}
const energie_nr=(v,d)=>v==null||!isFinite(v)?'—':v.toLocaleString('ro-RO',{maximumFractionDigits:d==null?1:d});
const energie_loc=()=>{const p=placeNow();return p&&isFinite(+p.la)&&isFinite(+p.lo)&&p.la!==''?{la:+p.la,lo:+p.lo,n:p.n,p}:energie_BUC};
const energie_sent=p=>'Coordonatele pentru '+p.n+' sunt trimise la Open-Meteo. ';
const energie_per=t=>/^\d{4}-\d\d$/.test(t)?energie_LUNI[t.slice(5)-1]+' '+t.slice(0,4):t;
const energie_zi=t=>new Date(t+'T12:00:00').toLocaleDateString('ro-RO',{weekday:'short',day:'numeric',month:'short'});

/* bare orizontale: rows=[[nume, valoare, evidențiat]] */
function energie_bars(title,rows,u,d){const all=rows.map(r=>r[1]),lo=Math.min(0,...all),R=Math.max(0,...all)-lo||1;
 return el('div',{className:'en-box'},el('h4',{textContent:title}),...rows.map(([n,v,h])=>{const b=el('b',{className:h?'hl':''});
  b.style.left=(Math.min(v,0)-lo)/R*100+'%';b.style.width=Math.abs(v)/R*100+'%';
  return el('div',{className:'en-row'},el('span',{className:'en-n',textContent:n}),el('span',{className:'en-t'},b),el('span',{className:'en-v',textContent:energie_nr(v,d)+(u||'')}))}))}
/* desen sub fișa deschisă */
function energie_under(btnText,job){return[btnText,async()=>{const d=document.querySelector('#xb .hub-detail')||document.querySelector('.hub-detail');if(!d)return;
 let s=d.querySelector('.en-add');if(!s){s=el('div',{className:'en-add'});d.append(s)}s.replaceChildren(P('Se încarcă…'));
 try{const n=await job();if(s.isConnected)s.replaceChildren(n)}catch(e){if(s.isConnected)s.replaceChildren(P(/429/.test(e&&e.message)?'Sursa limitează cererile; încearcă mai târziu.':'Indisponibil acum.'))}}]}

/* ---------- Eurostat ---------- */
async function energie_es(ds,q){const j=await energie_get(energie_ES+ds+'?format=JSON&lang=EN&'+q),ids=j.id,ix=d=>j.dimension[d].category.index,st=[];
 for(let k=ids.length-1,m=1;k>=0;k--){st[k]=m;m*=j.size[k]}
 const codes=d=>Object.keys(ix(d)).sort((a,b)=>ix(d)[a]-ix(d)[b]),t=codes('time');
 const get=sel=>{let o=0;for(let k=0;k<ids.length;k++){const d=ids[k];if(d==='time')continue;const i=d in sel?ix(d)[sel[d]]:0;if(i===undefined)return t.map(()=>null);o+=i*st[k]}
  const s=st[ids.indexOf('time')];return t.map((p,i)=>{const v=j.value[o+i*s];return v==null?null:v})};
 return{t,get,geos:codes('geo')}}
const energie_name=g=>/^EU/.test(g)?'Uniunea Europeană':g==='EA20'||g==='EA21'||g==='EA'?'Zona euro':g==='XK'?'Kosovo':cName(g==='EL'?'GR':g==='UK'?'GB':g);
const energie_skip=g=>/^EA|^EEA|^EU28|^EU15/.test(g);
const energie_here=()=>{const p=placeNow(),c=p&&iso(p),k=c?String(c).toUpperCase():'';return k==='GR'?'EL':k==='GB'?'UK':k||'RO'};
const energie_url=ds=>'https://ec.europa.eu/eurostat/databrowser/view/'+ds+'/default/table';
const energie_card=(ds,o)=>Object.assign({lic:energie_LIC,href:energie_url(ds),hrefText:'🌐 Datele la Eurostat'},o);
const energie_FUEL=[['RA100','Hidro','💧'],['RA300','Eolian','🌬'],['RA420','Solar','☀️'],['N9000','Nuclear','⚛️'],['G3000','Gaz natural','🔥'],['C0000','Cărbune','⛏'],['CF_R','Biomasă și biogaz','🌿'],['O4000XBIO','Petrol','🛢']];
/* producția pe surse, ultimele 12 luni disponibile ale fiecărei țări */
async function energie_mix(){const d=new Date();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-20);
 const e=await energie_es('nrg_cb_pem','unit=GWH&siec=TOTAL'+energie_FUEL.map(f=>'&siec='+f[0]).join('')+'&sinceTimePeriod='+d.toISOString().slice(0,7));
 const out=new Map();
 for(const g of e.geos){if(energie_skip(g))continue;const tot=e.get({siec:'TOTAL',geo:g});let i=tot.length-1;while(i>=0&&tot[i]==null)i--;
  if(i<11||tot.slice(i-11,i+1).some(v=>v==null))continue;
  const sum=a=>a.slice(i-11,i+1).reduce((s,v)=>s+(v||0),0),total=sum(tot);if(!total)continue;
  const f=energie_FUEL.map(([c,n])=>[n,sum(e.get({siec:c,geo:g}))/total*100]);
  f.push(['Altele',Math.max(0,100-f.reduce((s,x)=>s+x[1],0))]);
  out.set(g,{g,n:energie_name(g),total,end:e.t[i],f,months:e.t.slice(i-11,i+1),mv:tot.slice(i-11,i+1)})}
 return out}
const energie_mixCard=x=>{const top=x.f.slice().sort((a,b)=>b[1]-a[1]).filter(a=>a[1]>=.5);
 return energie_card('nrg_cb_pem',{t:x.n+': '+energie_nr(x.total/1000)+' TWh',ic:'⚡',s:top.slice(0,3).map(a=>a[0]+' '+energie_nr(a[1],0)+'%').join(' · ')+' · până în '+energie_per(x.end),
  d:'Producția netă din ultimele 12 luni disponibile, până în '+energie_per(x.end)+'.\n'+top.map(a=>a[0]+': '+energie_nr(a[1])+'%').join('\n'),
  actions:[energie_under('📊 Grafic',async()=>el('div',{},energie_bars(x.n+': surse (%)',top,'%'),energie_bars('Producția pe luni (GWh)',x.months.map((m,i)=>[energie_per(m),x.mv[i]]),'',0)))]})};
async function energie_one(g){const m=await energie_mix(),x=m.get(g)||m.get('RO'),ro=m.get('RO'),eu=m.get('EU27_2020');
 const top=x.f.slice().sort((a,b)=>b[1]-a[1]).filter(a=>a[1]>=.5);
 return{note:el('div',{},...(x.g!==g?[P('Nu există date lunare pentru țara locului ales; arăt România.')]:[]),energie_bars(x.n+': de unde vine curentul (12 luni până în '+energie_per(x.end)+')',top,'%')),
  items:[x,ro,eu].filter((v,i,a)=>v&&a.indexOf(v)===i).map(energie_mixCard)}}
async function energie_all({q}){const m=await energie_mix(),l=Array.from(m.values()).filter(x=>!q||norm(x.n).includes(norm(q))).sort((a,b)=>(b.g==='RO')-(a.g==='RO')||b.total-a.total);
 return{items:l.map(energie_mixCard),note:'Țările care raportează lunar la Eurostat, România prima, apoi după producție.'}}
const energie_rank=k=>async()=>{const m=await energie_mix(),n=energie_FUEL[k][1],l=Array.from(m.values()).map(x=>[x,x.f[k][1]]).filter(a=>a[1]>=.05).sort((a,b)=>b[1]-a[1]);
 return{note:energie_bars(n+': cât din producția fiecărei țări (%)',l.map(([x,v])=>[x.n,v,x.g==='RO']),'%'),
  items:l.slice(0,12).map(([x,v],i)=>Object.assign(energie_mixCard(x),{t:(i+1)+'. '+x.n+': '+energie_nr(v)+'%',ic:energie_FUEL[k][2]}))}};
/* consumul lunar: electricitate disponibilă pentru piața internă */
async function energie_use(){const here=energie_here(),geos=['RO',here,'BG','HU','PL','AT'].filter((g,i,a)=>a.indexOf(g)===i);
 const e=await energie_es('nrg_cb_em','nrg_bal=AIM&siec=E7000&unit=GWH&lastTimePeriod=25'+geos.map(g=>'&geo='+g).join(''));
 const items=geos.map(g=>{const v=e.get({geo:g});let i=v.length-1;while(i>=0&&v[i]==null)i--;if(i<0)return null;const old=v[i-12];
  return energie_card('nrg_cb_em',{t:energie_name(g)+': '+energie_nr(v[i],0)+' GWh',ic:'🔌',s:energie_per(e.t[i])+(old?' · '+(v[i]>old?'+':'')+energie_nr((v[i]/old-1)*100)+'% față de anul trecut':''),
   actions:[energie_under('📊 Grafic',async()=>energie_bars(energie_name(g)+': consum pe luni (GWh)',e.t.map((m,k)=>[energie_per(m),v[k]]).filter(a=>a[1]!=null),'',0))]})});
 return{items,note:'Curentul ajuns pe piața internă într-o lună (producție + import − export).'}}
/* cine consumă: bilanțul anual pe sectoare */
const energie_SECT=[['FC_IND_E','Industrie'],['FC_OTH_HH_E','Gospodării'],['FC_OTH_CP_E','Comerț și servicii publice'],['FC_TRA_E','Transport'],['FC_OTH_AF_E','Agricultură și păduri']];
async function energie_sectors(){const geos=['RO',energie_here(),'EU27_2020','BG','HU','DE','FR'].filter((g,i,a)=>a.indexOf(g)===i);
 const e=await energie_es('nrg_cb_e','siec=E7000&unit=GWH&lastTimePeriod=3'+energie_SECT.map(s=>'&nrg_bal='+s[0]).join('')+geos.map(g=>'&geo='+g).join(''));
 let ro;const items=geos.map(g=>{let i=e.t.length-1,r=[];for(;i>=0;i--){r=energie_SECT.map(([c,n])=>[n,e.get({geo:g,nrg_bal:c})[i]]);if(r[0][1]!=null&&r[1][1]!=null)break}
  if(i<0)return null;const sum=r.reduce((s,a)=>s+(a[1]||0),0),sh=r.map(a=>[a[0],(a[1]||0)/sum*100]).sort((a,b)=>b[1]-a[1]),n=energie_name(g),y=e.t[i];
  if(g==='RO')ro=energie_bars('România: cine consumă curentul, '+y,sh,'%');
  return energie_card('nrg_cb_e',{t:n+', '+y,ic:'🏭',s:sh.slice(0,3).map(a=>a[0]+' '+energie_nr(a[1],0)+'%').join(' · '),d:sh.map(a=>a[0]+': '+energie_nr(a[1])+'%').join('\n'),actions:[energie_under('📊 Grafic',async()=>energie_bars(n+', '+y,sh,'%'))]})});
 return{items,note:ro}}

/* ---------- indicatori de mediu pe țări ---------- */
/* [id, pictogramă, nume, set, filtre, unitate, ce înseamnă] */
const energie_ENV=[
 ['deseuri','🗑','Gunoi pe locuitor','env_wasmun','wst_oper=GEN&unit=KG_HAB',' kg','Deșeuri municipale produse de un locuitor într-un an.'],
 ['reciclare','♻️','Reciclare','sdg_11_60','unit=PC','%','Cât din deșeurile municipale se reciclează.'],
 ['gaze','🏭','Gaze cu efect de seră','sdg_13_10','src_crf=TOTXMEMO&unit=T_HAB',' t','Emisii nete de gaze cu efect de seră pe locuitor, în tone de CO₂ echivalent.'],
 ['protejat','🦌','Arii protejate','sdg_15_20','unit=PC&areaprot=TPA','%','Cât din suprafața uscată este protejată.'],
 ['eco','🌾','Agricultură ecologică','sdg_02_40','unit=PC_UAA','%','Cât din terenul agricol este cultivat ecologic.'],
 ['apa','🚰','Presiunea asupra apei','sdg_06_60','unit=PC&statinfo=VAL_A','%','Indicele de exploatare a apei (WEI+): peste 20% înseamnă stres hidric.'],
 ['import','🛢','Dependența de import de energie','sdg_07_50','siec=TOTAL&unit=PC','%','Cât din energia necesară vine din import; sub zero: țară exportatoare.'],
 ['consum','🔋','Energie pe locuitor','sdg_07_10','unit=TOE_HAB',' tep','Consum de energie primară pe locuitor, în tone echivalent petrol.'],
 ['frig','🥶','Case prea puțin încălzite','sdg_07_60','hhcomp=TOTAL&rskpovth=TOTAL&unit=PC','%','Oameni care nu își permit să-și încălzească suficient locuința.']];
const energie_env=([id,ic,n,ds,q,u,info])=>({id,ic,n,load:async()=>{const e=await energie_es(ds,q+'&sinceTimePeriod=2010');
 const l=e.geos.filter(g=>!energie_skip(g)).map(g=>{const v=e.get({geo:g});let i=v.length-1;while(i>=0&&v[i]==null)i--;return i<0||+e.t[i]<new Date().getFullYear()-5?null:{g,n:energie_name(g),v,i}}).filter(Boolean).sort((a,b)=>b.v[b.i]-a.v[a.i]);
 const here=energie_here(),first=['RO','EU27_2020',here],order=l.filter(x=>first.includes(x.g)).sort((a,b)=>first.indexOf(a.g)-first.indexOf(b.g)).concat(l.filter(x=>!first.includes(x.g)));
 return{note:el('div',{},P(info),energie_bars(n+' (ultimul an raportat de fiecare țară)',l.map(x=>[x.n+' '+e.t[x.i],x.v[x.i],x.g==='RO']),u)),
  items:order.slice(0,12).map(x=>{const h=e.t.map((y,k)=>[y,x.v[k]]).filter(a=>a[1]!=null);
   return energie_card(ds,{t:x.n+': '+energie_nr(x.v[x.i])+u,ic,s:'în '+e.t[x.i]+(h.length>1?' · în '+h[0][0]+': '+energie_nr(h[0][1])+u:''),d:info,actions:[energie_under('📊 Evoluția',async()=>energie_bars(x.n+': '+n,h,u))]})})}}});

/* ---------- soare și vânt (Open-Meteo Ensemble) ---------- */
const energie_CITIES=[['București',44.4325,26.1039],['Constanța',44.17,28.63],['Tulcea',45.18,28.8],['Galați',45.44,28.05],['Iași',47.16,27.59],['Suceava',47.65,26.26],['Cluj-Napoca',46.77,23.6],['Oradea',47.05,21.92],['Timișoara',45.75,21.23],['Craiova',44.32,23.8],['Brașov',45.65,25.61],['Sibiu',45.8,24.15]];
const energie_OM={lic:'Open-Meteo (CC BY 4.0); ansambluri ICON (DWD) și GFS (NOAA)',href:'https://open-meteo.com/en/docs/ensemble-api',hrefText:'🌐 Despre prognoză'};
/* pe zile: mediana și intervalul membrilor */
function energie_days(j,v,f){const h=j.hourly,keys=Object.keys(h).filter(k=>k===v||k.indexOf(v+'_member')===0),days=[];
 h.time.forEach((t,i)=>{const d=t.slice(0,10);let x=days[days.length-1];if(!x||x.d!==d)days.push(x={d,i:[]});x.i.push(i)});
 return days.map(x=>{const r=keys.map(k=>x.i.map(i=>h[k][i]).filter(a=>a!=null)).filter(a=>a.length>=20).map(f).sort((a,b)=>a-b);
  return r.length?{d:x.d,m:r[r.length>>1],lo:r[Math.floor(r.length*.1)],hi:r[Math.floor(r.length*.9)]}:null}).filter(Boolean)}
const energie_kwh=a=>a.reduce((s,v)=>s+v,0)/1000,energie_avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
async function energie_ens(l,v){const j=await energie_get('https://ensemble-api.open-meteo.com/v1/ensemble?latitude='+l.map(p=>p.la.toFixed(2))+'&longitude='+l.map(p=>p.lo.toFixed(2))+'&hourly='+v+'&models='+(v==='wind_speed_100m'?'gfs_seamless':'icon_seamless')+'&forecast_days=7&timezone=auto&wind_speed_unit=ms');return Array.isArray(j)?j:[j]}
const energie_KIND={sun:{v:'shortwave_radiation',f:energie_kwh,u:' kWh/m²',d:1,ic:'☀️',t:'Energia soarelui pe zi (kWh/m², pe orizontală)'},
 wind:{v:'wind_speed_100m',f:energie_avg,u:' m/s',d:1,ic:'🌬',t:'Vântul mediu la 100 m (m/s), înălțimea turbinelor'}};
const energie_place=(k,fixed)=>async()=>{const K=energie_KIND[k],p=fixed||energie_loc(),days=energie_days((await energie_ens([p],K.v))[0],K.v,K.f);
 const tail=x=>k==='sun'?'un panou de 3 kW ar da circa '+energie_nr(x.m*3*.8,0)+' kWh':x.m<3?'prea slab pentru turbine':x.m<7?'producție modestă':x.m<12?'vânt bun':'vânt puternic';
 return{note:el('div',{},P(energie_sent(p)+(k==='sun'?'Estimarea pentru panou e orientativă (orizontal, pierderi 20%).':'Turbinele pornesc de la circa 3 m/s.')),energie_bars(K.t,days.map(x=>[energie_zi(x.d),x.m]),K.u,K.d)),
  items:days.map(x=>Object.assign({t:energie_zi(x.d)+': '+energie_nr(x.m)+K.u,s:tail(x),d:'Între '+energie_nr(x.lo)+' și '+energie_nr(x.hi)+K.u+' în 8 din 10 variante de prognoză.',ic:K.ic,la:p.la,lo:p.lo},energie_OM))}};
const energie_cities=k=>async()=>{const K=energie_KIND[k],c=energie_CITIES.map(([n,la,lo])=>({n,la,lo})),j=await energie_ens(c,K.v);
 const l=c.map((p,i)=>{const days=energie_days(j[i],K.v,K.f);return{p,days,m:energie_avg(days.map(x=>x.m))}}).filter(x=>x.days.length).sort((a,b)=>b.m-a.m);
 if(!l.length)return{items:[]};
 return{note:energie_bars(K.t+', media pe '+l[0].days.length+' zile',l.map(x=>[x.p.n,x.m,x.p.n==='București']),K.u,K.d),
  items:l.map(x=>Object.assign({t:x.p.n+': '+energie_nr(x.m)+K.u,s:'media zilnică prognozată',d:x.days.map(y=>energie_zi(y.d)+': '+energie_nr(y.m)+K.u).join('\n'),ic:K.ic,la:x.p.la,lo:x.p.lo},energie_OM))}};

/* ---------- lunile următoare și 2050 ---------- */
async function energie_season(){const p=energie_loc(),j=await energie_get('https://seasonal-api.open-meteo.com/v1/seasonal?latitude='+p.la.toFixed(2)+'&longitude='+p.lo.toFixed(2)+'&monthly=temperature_2m_anomaly,precipitation_anomaly'),m=j.monthly;
 const l=m.time.map((t,i)=>({n:energie_per(t.slice(0,7)),T:m.temperature_2m_anomaly[i],R:m.precipitation_anomaly[i]})).filter(x=>x.T!=null),sg=v=>(v>0?'+':'')+energie_nr(v);
 return{note:el('div',{},P(energie_sent(p)+'Abateri față de normal. Prognoza sezonieră arată o tendință, nu vremea dintr-o anumită zi.'),energie_bars('Temperatura față de normal (°C)',l.map(x=>[x.n,x.T]),' °C')),
  items:l.map(x=>({t:x.n,s:(x.T>.5?'mai cald':x.T<-.5?'mai rece':'aproape normal')+' ('+sg(x.T)+' °C)'+(x.R==null?'':' · precipitații '+sg(x.R)+' mm'),ic:x.T>.5?'🌡':x.T<-.5?'❄️':'⛅',la:p.la,lo:p.lo,
   lic:'Open-Meteo (CC BY 4.0), prognoza sezonieră ECMWF',href:'https://open-meteo.com/en/docs/seasonal-forecast-api',hrefText:'🌐 Despre prognoză'}))}}
async function energie_future(){const p=energie_loc(),M=['EC_Earth3P_HR','MRI_AGCM3_2_S','MPI_ESM1_2_XR'];
 const get=(a,b)=>energie_get('https://climate-api.open-meteo.com/v1/climate?latitude='+p.la.toFixed(2)+'&longitude='+p.lo.toFixed(2)+'&models='+M+'&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&start_date='+a+'-01-01&end_date='+b+'-12-31');
 const stat=(j,years)=>{const d=j.daily,of=k=>M.map(m=>d[k+'_'+m]).filter(Boolean),each=f=>{const r=f.filter(x=>x!=null&&isFinite(x));return energie_avg(r)};
  const hi=of('temperature_2m_max'),lo=of('temperature_2m_min'),pr=of('precipitation_sum'),count=(s,t)=>each(s.map(a=>a.filter(t).length/years));
  return{max:each(hi.map(a=>energie_avg(a.filter(v=>v!=null)))),hot:count(hi,v=>v!=null&&v>=30),frost:count(lo,v=>v!=null&&v<0),trop:count(lo,v=>v!=null&&v>=20),rain:each(pr.map(a=>a.reduce((s,v)=>s+(v||0),0)/years))}};
 const [j0,j1]=[await get(1995,2014),await get(2031,2050)],a=stat(j0,20),b=stat(j1,20);
 const card=(t,k,u,d,ic)=>({t:t+': '+energie_nr(b[k],d)+u,s:'1995–2014: '+energie_nr(a[k],d)+u+' → 2031–2050: '+energie_nr(b[k],d)+u,ic,la:p.la,lo:p.lo,
  d:'Media a trei modele climatice (CMIP6, HighResMIP, scenariu cu emisii mari). Este o proiecție, nu o prognoză.',lic:'Open-Meteo Climate API (CC BY 4.0), modele CMIP6',href:'https://open-meteo.com/en/docs/climate-api',hrefText:'🌐 Despre modele'});
 return{note:P(energie_sent(p)+'Cum ar putea arăta clima în '+p.n+' spre 2050.'),items:[card('Maxima medie','max',' °C',1,'🌡'),card('Zile de caniculă (30 °C sau mai mult) pe an','hot','',0,'🥵'),card('Nopți tropicale pe an','trop','',0,'🌃'),card('Zile cu îngheț pe an','frost','',0,'🥶'),card('Precipitații pe an','rain',' mm',0,'🌧')]}}

/* ---------- inundații: ansamblul GloFAS pe 30 de zile ---------- */
const energie_DUN=[['Dunărea la Baziaș',44.76,21.49],['Dunărea la Drobeta-Turnu Severin',44.57,22.56],['Dunărea la Calafat',43.94,22.84],['Dunărea la Giurgiu',43.93,26.02],['Dunărea la Călărași',44.13,27.38],['Dunărea la Brăila',45.27,27.94],['Dunărea la Galați',45.43,28.1],['Dunărea la Tulcea',45.29,28.85]];
const energie_RIV=[['Oltul la Slatina',44.33,24.3],['Mureșul la Arad',46.12,21.21],['Siretul la Lungoci',45.45,27.6],['Prutul la Oancea',45.81,28.11],['Someșul la Satu Mare',47.79,22.97],['Argeșul la Budești',44.13,26.57],['Ialomița la Slobozia',44.61,27.47],['Jiul la Craiova',44.25,23.78]];
const energie_FL='https://flood-api.open-meteo.com/v1/flood?';
async function energie_flow(l){const j=await energie_get(energie_FL+'latitude='+l.map(x=>x[1])+'&longitude='+l.map(x=>x[2])+'&daily=river_discharge_median,river_discharge_p75,river_discharge_max&forecast_days=30');return Array.isArray(j)?j:[j]}
const energie_peak=a=>a.reduce((m,v)=>v!=null&&v>m?v:m,0);
/* compară vârful prognozat cu vârful aceleiași perioade din fiecare an 1995–2024 */
async function energie_history(la,lo,time,med,max){const j=await energie_get(energie_FL+'latitude='+la+'&longitude='+lo+'&daily=river_discharge&start_date=1995-01-01&end_date=2024-12-31');
 const want=new Set(time.map(t=>t.slice(5))),by={};j.daily.time.forEach((t,i)=>{const v=j.daily.river_discharge[i];if(v!=null&&want.has(t.slice(5))){const y=t.slice(0,4);by[y]=Math.max(by[y]||0,v)}});
 const s=Object.values(by).sort((a,b)=>a-b),over=v=>s.filter(x=>x<v).length;
 if(!s.length)return P('Nu există date istorice aici.');
 const verdict=med>s[Math.floor(s.length*.9)]?'⚠ Debit neobișnuit de mare pentru această perioadă.':med>s[Math.floor(s.length*.75)]?'Peste obișnuit pentru această perioadă.':med<s[Math.floor(s.length*.25)]?'Sub obișnuit pentru această perioadă.':'În limitele obișnuite pentru această perioadă.';
 return el('div',{},P(verdict+' Vârful median ('+energie_nr(med,0)+' m³/s) este peste '+over(med)+' dintre cei '+s.length+' ani din arhivă; cel mai pesimist scenariu ('+energie_nr(max,0)+' m³/s) este peste '+over(max)+'.'),
  energie_bars('Vârful acestei perioade, comparat (m³/s)',[['Cel mai mic an',s[0]],['An obișnuit',s[s.length>>1]],['Cel mai mare an',s[s.length-1]],['Prognoză (median)',med,true],['Prognoză (maxim)',max,true]],'',0))}
function energie_river([n,la,lo],j){const d=j.daily,med=energie_peak(d.river_discharge_median),p75=energie_peak(d.river_discharge_p75),max=energie_peak(d.river_discharge_max);
 if(!med)return null;const i=d.river_discharge_median.indexOf(med);
 return{t:n,s:'vârf probabil '+energie_nr(med,0)+' m³/s, pe '+energie_zi(d.time[i]),ic:'🌊',la,lo,d:'Următoarele 30 de zile.\nMedian: '+energie_nr(med,0)+' m³/s\nScenariu ridicat (3 din 4 sunt sub el): '+energie_nr(p75,0)+' m³/s\nCel mai pesimist: '+energie_nr(max,0)+' m³/s\nModel, nu măsurătoare. Avertizările oficiale: INHGA.',
  lic:'GloFAS (Copernicus) prin Open-Meteo, CC BY 4.0',href:'https://www.inhga.ro',hrefText:'⚠ Avertizări INHGA',
  actions:[energie_under('📊 Compară cu anii trecuți',()=>energie_history(la,lo,d.time,med,max)),energie_under('📈 Pe zile',async()=>energie_bars('Debit median (m³/s)',d.time.map((t,k)=>[energie_zi(t),d.river_discharge_median[k]]).filter(a=>a[1]!=null),'',0))]}}
const energie_rivers=l=>async()=>{const j=await energie_flow(l);return{note:'Debit în următoarele 30 de zile. Deschide o fișă ca să îl compari cu anii trecuți.',items:l.map((r,i)=>energie_river(r,j[i]))}};
async function energie_near(){const p=energie_loc(),g=[];for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++)g.push(['',+(p.la+i*.05).toFixed(3),+(p.lo+k*.05).toFixed(3)]);
 const j=await energie_flow(g);let best=-1,bm=0;j.forEach((x,i)=>{const v=energie_peak(x.daily.river_discharge_median);if(v>bm){bm=v;best=i}});
 return{note:energie_sent(p)+'Caut cel mai mare curs de apă pe circa 20 km în jur.',items:best<0?[]:[energie_river(['Cel mai mare râu de lângă '+p.n,g[best][1],g[best][2]],j[best])]}}

const energie_CSS=`.en-box{margin:8px 0}.en-box h4{margin:6px 0}.en-row{display:flex;align-items:center;margin:3px 0;font-size:.88em}
.en-n{width:36%;padding-right:6px;box-sizing:border-box;overflow-wrap:anywhere}.en-t{position:relative;flex:1;height:12px;background:rgba(128,128,128,.18);border-radius:3px}
.en-t b{position:absolute;top:0;bottom:0;background:#3a86ff;border-radius:3px;min-width:1px}.en-t b.hl{background:#ffb703}.en-v{width:24%;text-align:right;white-space:nowrap}`;
function mod_energie(){start();
 if(!document.getElementById('energiecss'))document.head.append(el('style',{id:'energiecss',textContent:energie_CSS}));
 const sub=(id,ic,n,load,ph)=>({id,ic,n,load,ph});
 panel('🔋 Energie și mediu',hub({key:'ubq_energie',layer:()=>xL,intro:'Cine produce curentul în Europa, soare și vânt la locul ales, lunile următoare, inundații și starea mediului.',
  cats:[
   {id:'curent',ic:'⚡',n:'Curentul pe surse',subs:[sub('ro','🇷🇴','România',()=>energie_one('RO')),sub('loc','📍','Țara locului ales',()=>energie_one(energie_here())),sub('toate','🌍','Toate țările',energie_all,'Caută o țară…'),
    ...[[2,'solar'],[1,'eolian'],[0,'hidro'],[3,'nuclear'],[4,'gaz'],[5,'carbune']].map(([k,id])=>sub(id,energie_FUEL[k][2],energie_FUEL[k][1],energie_rank(k))),
    sub('consum','🔌','Consumul lunar',energie_use),sub('cine','🏭','Cine consumă',energie_sectors)]},
   {id:'soare',ic:'☀️',n:'Soare și vânt',subs:[sub('soare','☀️','Soare la locul ales',energie_place('sun')),sub('vant','🌬','Vânt la locul ales',energie_place('wind')),sub('soarebuc','🏙','Soare în București',energie_place('sun',energie_BUC)),sub('soarero','🇷🇴','Unde e mai mult soare',energie_cities('sun')),sub('vantro','💨','Unde bate vântul',energie_cities('wind'))]},
   {id:'clima',ic:'🔭',n:'Lunile și anii următori',subs:[sub('sezon','📅','Lunile următoare',energie_season),sub('2050','🕰','Clima spre 2050',energie_future)]},
   {id:'inundatii',ic:'🌊',n:'Prognoza de inundații',subs:[sub('dunare','🇷🇴','Dunărea, 30 de zile',energie_rivers(energie_DUN)),sub('rauri','🏞','Râurile din România',energie_rivers(energie_RIV)),sub('langa','📌','Lângă locul ales',energie_near)]},
   {id:'mediu',ic:'🌱',n:'Mediul în Europa',subs:energie_ENV.map(energie_env)}],
  foot:[hub_link('Eurostat (CC BY 4.0)','https://ec.europa.eu/eurostat/help/copyright-notice',''),hub_link('Open-Meteo (CC BY 4.0)','https://open-meteo.com/en/licence',''),hub_link('Copernicus GloFAS','https://global-flood.emergency.copernicus.eu',''),hub_link('Eurostat pe data.europa.eu','https://data.europa.eu/data/catalogues/estat?locale=ro','')]}))}
