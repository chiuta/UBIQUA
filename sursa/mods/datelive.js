/* SPDX-License-Identifier: Apache-2.0
   „Date în direct”: cifre actuale din date deschise, cu grafice mici (canvas și div-uri), fără biblioteci și fără chei.
   Electricitate: NESO Carbon Intensity (CC BY 4.0), RTE éCO2mix prin ODRÉ (Licence Ouverte 2.0), Elia (CC BY 4.0),
   Bundesnetzagentur | SMARD.de (CC BY 4.0), Eurostat. Climă: NOAA GML și NCEI (domeniu public). Fotbal, darts, hochei:
   OpenLigaDB (ODbL). Șah: Lichess. Populație, economie, internet: Eurostat. Wikipedia: Wikimedia (CC0). OSM: taginfo (ODbL).
   api.energy-charts.info nu permite apeluri din alte site-uri (CORS), deci nu e folosit. */
const datelive_ES='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/';
const datelive_OL='https://api.openligadb.de/';
const datelive_GML='https://gml.noaa.gov/aftp/products/trends/';
const datelive_NCEI='https://www.ncei.noaa.gov/access/monitoring/';
const datelive_LI='https://lichess.org/';
const datelive_CI='https://api.carbonintensity.org.uk/';
const datelive_ELIA='https://opendata.elia.be/api/explore/v2.1/catalog/datasets/';
const datelive_UA={headers:{'Api-User-Agent':'UBIQUA (https://ubiqua.fediverse.ro)'}};
const datelive_C1='#338ced',datelive_C2='#e76624',datelive_CG='#8a93a6';
const datelive_LUNI=['ian.','feb.','mar.','apr.','mai','iun.','iul.','aug.','sept.','oct.','nov.','dec.'];
const datelive_LIC='Eurostat (reutilizare cu menționarea sursei)';
const datelive_CSS=`.dl-box{margin:8px 0;padding:8px;border:1px solid var(--ln);border-radius:10px;overflow:hidden}.dl-box h4{margin:2px 0 6px;font-size:1rem}
.dl-leg{display:flex;flex-wrap:wrap;font-size:.85rem;margin-bottom:4px}.dl-leg span{margin:0 14px 2px 0}.dl-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}
.dl-plot{display:flex}.dl-y{flex:0 0 4.4rem;display:flex;flex-direction:column;justify-content:space-between;height:170px;font-size:.72rem;color:var(--mu);text-align:right;padding-right:5px;box-sizing:border-box;white-space:nowrap}
.dl-cv{flex:1 1 0;min-width:0}.dl-cv canvas{display:block;width:100%;height:170px}.dl-xl{display:flex;justify-content:space-between;margin-left:4.4rem;font-size:.72rem;color:var(--mu)}.dl-tip{min-height:1.3em;font-size:.8rem;color:var(--mu)}
.dl-row{display:flex;align-items:center;margin:3px 0;font-size:.85rem}.dl-n{flex:0 0 36%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding-right:6px}.dl-t{flex:1;position:relative;height:11px}
.dl-t b{position:absolute;top:0;bottom:0;border-radius:0 4px 4px 0;min-width:2px}.dl-v{flex:0 0 6.2em;text-align:right;white-space:nowrap}.dl-tbl{overflow:auto}.dl-tbl td,.dl-tbl th{white-space:nowrap}`;
const datelive_M=new Map();
function datelive_css(){if(!document.getElementById('dlcss'))document.head.append(el('style',{id:'dlcss',textContent:datelive_CSS}))}
/* o cerere pe adresă, ținută în memorie (implicit 10 minute) */
function datelive_get(u,ttl,text,opt){const h=datelive_M.get(u);if(h&&Date.now()-h.at<(ttl||6e5))return h.p;
 const p=fetch(u,Object.assign({signal:AbortSignal.timeout(30000)},opt)).then(r=>{if(!r.ok)throw Error(r.status);return text?r.text():r.json()});
 datelive_M.set(u,{at:Date.now(),p});p.catch(()=>datelive_M.delete(u));return p}
/* cel mult n cereri deodată */
async function datelive_pool(list,n,f){const out=[];let i=0;const worker=async()=>{while(i<list.length){const k=i++;try{out[k]=await f(list[k],k)}catch{out[k]=null}}};await Promise.all(Array.from({length:Math.min(n,list.length)},worker));return out}

/* ---------- formatare ---------- */
const datelive_f=(v,d=1)=>v==null||!isFinite(v)?'—':Math.abs(v)>=1e9?nf(v/1e9,2)+' mld.':Math.abs(v)>=1e6?nf(v/1e6,2)+' mil.':nf(v,Math.abs(v)>=1e4?0:d);
const datelive_per=p=>{const m=/^(\d{4})-(?:(\d\d)|Q(\d)|S(\d))$/.exec(p);return!m?String(p):m[2]?datelive_LUNI[m[2]-1]+' '+m[1]:m[3]?'T'+m[3]+' '+m[1]:'sem. '+m[4]+' '+m[1]};
const datelive_when=t=>new Date(t).toLocaleString('ro-RO',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const datelive_hour=t=>new Date(t).toLocaleTimeString('ro-RO',{hour:'2-digit',minute:'2-digit'});
const datelive_last=v=>{for(let i=v.length-1;i>=0;i--)if(v[i]!=null)return i;return-1};
const datelive_spark=v=>{const a=v.filter(x=>x!=null).slice(-12),lo=Math.min(...a),hi=Math.max(...a);return a.length<2?'':a.map(x=>'▁▂▃▄▅▆▇█'.charAt(hi>lo?Math.round((x-lo)/(hi-lo)*7):3)).join('')};
const datelive_ago=n=>{const d=new Date();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-n);return d.toISOString().slice(0,7)};
const datelive_two=n=>String(n).padStart(2,'0');

/* ---------- grafice ---------- */
/* linii: x = etichete, series = [{n, v:[număr|null]}], o = {u, d, zero, lab} */
function datelive_chart(title,x,series,o={}){
 const s=series.filter(k=>k.v.some(v=>v!=null)),d=o.d==null?1:o.d,u=o.u||'',lab=o.lab||datelive_per,F=v=>v==null?'—':datelive_f(v,d)+u;
 const box=el('div',{className:'dl-box'},el('h4',{textContent:title}));
 if(!s.length){box.append(P('Date indisponibile.'));return box}
 s.forEach((k,i)=>k.c=i?datelive_C2:datelive_C1);
 const all=[].concat(...s.map(k=>k.v.filter(v=>v!=null)));let lo=Math.min(...all),hi=Math.max(...all);
 if(o.zero){lo=Math.min(lo,0);hi=Math.max(hi,0)}if(hi===lo){hi+=1;lo-=1}
 const raw=(hi-lo)/4,p10=Math.pow(10,Math.floor(Math.log(raw)/Math.LN10)),step=p10*[1,2,2.5,5,10].find(m=>raw/p10<=m+1e-9);
 lo=Math.floor(lo/step+1e-9)*step;hi=Math.ceil(hi/step-1e-9)*step;
 const ticks=[];for(let k=Math.round((hi-lo)/step);k>=0;k--)ticks.push(lo+k*step);
 const n=x.length,H=170,cv=el('canvas'),tip=el('div',{className:'dl-tip'});
 const draw=m=>{const w=cv.clientWidth||600,r=Math.min(2,window.devicePixelRatio||1);cv.width=w*r;cv.height=H*r;const g=cv.getContext('2d');g.scale(r,r);
  const X=i=>n<2?w/2:5+i*(w-10)/(n-1),Y=v=>H-6-(v-lo)/(hi-lo)*(H-12);
  g.lineWidth=1;g.strokeStyle='rgba(128,140,170,.3)';g.beginPath();for(const v of ticks){g.moveTo(0,Y(v));g.lineTo(w,Y(v))}if(m!=null){g.moveTo(X(m),0);g.lineTo(X(m),H)}g.stroke();
  if(lo<0&&hi>0){g.strokeStyle='rgba(128,140,170,.8)';g.beginPath();g.moveTo(0,Y(0));g.lineTo(w,Y(0));g.stroke()}
  g.lineWidth=2;g.lineJoin=g.lineCap='round';
  for(const k of s){g.strokeStyle=g.fillStyle=k.c;g.beginPath();let on=false;k.v.forEach((v,i)=>{if(v==null)on=false;else{if(on)g.lineTo(X(i),Y(v));else g.moveTo(X(i),Y(v));on=true}});g.stroke();
   const i=m!=null?m:datelive_last(k.v);if(i>=0&&k.v[i]!=null){g.beginPath();g.arc(X(i),Y(k.v[i]),4,0,7);g.fill()}}};
 const move=e=>{const r=cv.getBoundingClientRect(),c=e.touches?e.touches[0]:e,i=Math.max(0,Math.min(n-1,Math.round((c.clientX-r.left-5)/(r.width-10)*(n-1))));
  tip.textContent=lab(x[i])+' — '+s.map(k=>k.n+': '+F(k.v[i])).join(' · ');draw(i)};
 cv.onmousemove=cv.ontouchstart=cv.ontouchmove=move;cv.onmouseleave=()=>{tip.textContent='';draw()};
 cv.setAttribute('role','img');cv.setAttribute('aria-label',title+': '+s.map(k=>{const i=datelive_last(k.v);return k.n+' '+F(k.v[i])+' ('+lab(x[i])+')'}).join(', '));
 const later=t=>{if(cv.isConnected&&cv.clientWidth)draw();else if(t<60)setTimeout(()=>later(t+1),150)};setTimeout(()=>later(0),0);
 let dd=0;while(dd<4&&Math.abs(step*Math.pow(10,dd)-Math.round(step*Math.pow(10,dd)))>1e-7)dd++;
 const leg=el('div',{className:'dl-leg'},...s.map(k=>{const i=datelive_last(k.v),sw=el('i');sw.style.background=k.c;return el('span',{},sw,k.n+': '+F(k.v[i])+' ('+lab(x[i])+')')}));
 const det=el('details',{},el('summary',{textContent:'📋 Tabel'}));
 det.ontoggle=()=>{if(det.open&&det.childNodes.length<2)det.append(el('div',{className:'dl-tbl'},el('table',{className:'stats'},el('tr',{},el('th',{textContent:'Perioada'}),...s.map(k=>el('th',{textContent:k.n}))),...x.map((t,i)=>i).reverse().filter(i=>s.some(k=>k.v[i]!=null)).slice(0,60).map(i=>el('tr',{},el('td',{textContent:lab(x[i])}),...s.map(k=>el('td',{textContent:F(k.v[i])})))))))};
 box.append(leg,el('div',{className:'dl-plot'},el('div',{className:'dl-y'},...ticks.map(v=>el('span',{textContent:datelive_f(v,dd)}))),el('div',{className:'dl-cv'},cv)),
  el('div',{className:'dl-xl'},el('span',{textContent:lab(x[0])}),el('span',{textContent:lab(x[Math.floor((n-1)/2)])}),el('span',{textContent:lab(x[n-1])})),tip,det);
 return box}
/* bare orizontale: rows = [[nume, valoare, evidențiat, culoare]] */
function datelive_bars(title,rows,o={}){
 const d=o.d==null?1:o.d,u=o.u||'',vals=rows.map(r=>r[1]),lo=Math.min(0,...vals),hi=Math.max(0,...vals),R=hi-lo||1,hl=rows.some(r=>r[2]);
 return el('div',{className:'dl-box'},el('h4',{textContent:title}),...rows.map(([n,v,h,c])=>{const b=el('b');b.style.left=(Math.min(v,0)-lo)/R*100+'%';b.style.width=Math.abs(v)/R*100+'%';b.style.background=c||(hl&&!h?datelive_CG:datelive_C1);
  return el('div',{className:'dl-row',title:n+': '+datelive_f(v,d)+u},el('span',{className:'dl-n',textContent:n}),el('div',{className:'dl-t'},b),el('span',{className:'dl-v',textContent:datelive_f(v,d)+u}))}))}
function datelive_more(node){const d=$('xb').querySelector('.hub-detail');if(!d)return;let s=d.querySelector('.dl-add');if(!s){s=el('div',{className:'dl-add'});d.append(s)}s.replaceChildren(node);node.scrollIntoView(false)}
function datelive_show(job){const b=el('div',{},P('Se încarcă…'));datelive_more(b);job().then(n=>{if(b.isConnected)b.replaceChildren(n)}).catch(()=>{if(b.isConnected)b.replaceChildren(P('Indisponibil acum. Încearcă din nou.'))})}
/* fișă pentru o serie: ultima valoare, variația, mini-grafic și butonul de grafic */
function datelive_card(name,x,v,o){const i=datelive_last(v);if(i<0)return null;const d=o.d==null?1:o.d,u=o.u||'',F=a=>datelive_f(a,d)+u;let j=i-1;while(j>=0&&v[j]==null)j--;
 const lab=o.lab||datelive_per,chg=j<0?'':(v[i]>v[j]?'▲ ':v[i]<v[j]?'▼ ':'= ')+datelive_f(Math.abs(v[i]-v[j]),d)+(u==='%'?' p.p.':u)+' față de '+lab(x[j]);
 return{t:name+': '+F(v[i]),s:[o.extra,lab(x[i]),chg,datelive_spark(v)].filter(Boolean).join(' · '),
  d:'Ultimele valori:\n'+x.map((p,k)=>v[k]==null?'':lab(p)+': '+F(v[k])).filter(Boolean).reverse().slice(0,12).join('\n'),lic:o.lic,href:o.href,hrefText:o.hrefText,
  actions:[['📈 Grafic',()=>datelive_more(datelive_chart(o.title||name,x,o.cmp?o.cmp.map(k=>({n:k.n,v:k.v})):[{n:name,v}],{u,d,zero:o.zero,lab:o.lab}))]]}}

/* ---------- Eurostat ---------- */
async function datelive_es(ds,q){const j=await datelive_get(datelive_ES+ds+'?format=JSON&lang=EN&'+q,36e5),ids=j.id,ix=d=>j.dimension[d].category.index;
 const codes=d=>Object.keys(ix(d)).sort((a,b)=>ix(d)[a]-ix(d)[b]),st=[];for(let k=ids.length-1,m=1;k>=0;k--){st[k]=m;m*=j.size[k]}
 const t=codes('time'),get=sel=>{let o=0;for(let k=0;k<ids.length;k++){const d=ids[k];if(d==='time')continue;const i=d in sel?ix(d)[sel[d]]:0;if(i===undefined)return t.map(()=>null);o+=i*st[k]}
  const ts=st[ids.indexOf('time')];return t.map((p,i)=>{const v=j.value[o+i*ts];return v==null?null:v})};
 return{t,codes,get}}
const datelive_nm=g=>/^EU/.test(g)?'UE':g==='EA'?'Zona euro':cName(g==='EL'?'GR':g==='UK'?'GB':g);
const datelive_here=()=>{const p=placeNow(),c=p&&iso(p),k=c?String(c).toUpperCase():'';return k==='GR'?'EL':k==='GB'?'UK':k};
const datelive_esURL=ds=>'https://ec.europa.eu/eurostat/databrowser/view/'+ds+'/default/table';
const datelive_esO=(ds,o)=>Object.assign({lic:datelive_LIC,href:datelive_esURL(ds),hrefText:'🌐 Datele la Eurostat'},o);
/* indicator în timp: România, UE, țara locului ales și vecinii din UE
   [id, nume, set, filtre, unitate, zecimale, din, compară cu UE, linie de zero] */
function datelive_ts([id,n,ds,q,u,d,since,eu,zero]){return{id,n,load:async()=>{
 const geos=Array.from(new Set(['RO',eu?'EU27_2020':'',datelive_here(),'BG','HU','PL'].filter(Boolean)));
 const e=await datelive_es(ds,q+geos.map(g=>'&geo='+g).join('')+'&sinceTimePeriod='+since);
 const ro=e.get({geo:'RO'}),a=Math.max(0,ro.findIndex(v=>v!=null)),x=e.t.slice(a),V=g=>e.get({geo:g}).slice(a),title=n.replace(/^\S+ /,'');
 const R={n:'România',v:ro.slice(a)};
 const items=geos.map(g=>{const v=V(g),nm=g==='RO'?'România':datelive_nm(g);return datelive_card(nm,x,v,datelive_esO(ds,{u,d,zero,title:title+(g==='RO'?' · România':''),cmp:g==='RO'?null:[R,{n:nm,v}]}))});
 return{items,note:datelive_chart(title,x,eu?[R,{n:'UE',v:V('EU27_2020')}]:[R],{u,d,zero})}}}}
const datelive_DEMO=[['pop','👥 Populația','demo_gind','indic_de=JAN','',0,'2000',0],
 ['migr','🧳 Migrația netă (la 1000 de locuitori)','demo_gind','indic_de=CNMIGRATRT',' ‰',1,'2000',1,1],
 ['viata','❤ Speranța de viață','demo_mlexpec','sex=T&age=Y_LT1',' ani',1,'2000',1],
 ['varsta','🎂 Vârsta mediană','demo_pjanind','indic_de=MEDAGEPOP',' ani',1,'2000',1],
 ['fert','🍼 Copii per femeie','demo_find','indic_de=TOTFERRT','',2,'2000',1],
 ['mama','🤱 Vârsta mamei la primul copil','demo_find','indic_de=AGEMOTH1',' ani',1,'2000',1]];
const datelive_ECO=[['infl','📈 Inflația anuală','prc_hicp_minr','coicop18=TOTAL&unit=RCH_A','%',1,'2023-01',1,1],
 ['alim','🍞 Scumpirea alimentelor','prc_hicp_minr','coicop18=CP01&unit=RCH_A','%',1,'2023-01',1,1],
 ['somaj','💼 Șomajul','une_rt_m','s_adj=SA&sex=T&age=TOTAL&unit=PC_ACT','%',1,'2019-01',1,1],
 ['tineri','🧑 Șomajul tinerilor (sub 25 de ani)','une_rt_m','s_adj=SA&sex=T&age=Y_LT25&unit=PC_ACT','%',1,'2019-01',1,1],
 ['pib','🏭 Creșterea PIB (față de anul trecut)','namq_10_gdp','unit=CLV_PCH_SM&s_adj=SCA&na_item=B1GQ','%',1,'2019-Q1',1,1],
 ['datorie','🏦 Datoria publică (% din PIB)','gov_10q_ggdebt','unit=PC_GDP&na_item=GD&sector=S13','%',1,'2015-Q1',1,1],
 ['industrie','⚙ Producția industrială (anual)','sts_inpr_m','indic_bt=PRD&nace_r2=B-D&s_adj=CA&unit=PCH_SM','%',1,'2022-01',1,1],
 ['comert','🛍 Vânzări cu amănuntul (anual)','sts_trtu_m','indic_bt=VOL_SLS&nace_r2=G47&s_adj=CA&unit=PCH_SM','%',1,'2022-01',1,1],
 ['case','🏠 Prețul locuințelor (anual)','prc_hpi_q','purchase=TOTAL&unit=RCH_A','%',1,'2019-Q1',1,1],
 ['salariu','💶 Salariul minim brut','earn_mw_cur','currency=EUR',' €',0,'2015-S1',0,1],
 ['turism','🏖 Nopți în cazări turistice','tour_occ_nim','unit=NR&c_resid=TOTAL&nace_r2=I551-I553','',0,'2022-01',0,1]];
/* nașteri și decese */
const datelive_births={id:'nat',n:'👶 Nașteri și decese',load:async()=>{const e=await datelive_es('demo_gind','indic_de=LBIRTH&indic_de=DEATH&geo=RO&geo=EU27_2020&sinceTimePeriod=2000'),x=e.t;
 const b=e.get({indic_de:'LBIRTH',geo:'RO'}),m=e.get({indic_de:'DEATH',geo:'RO'}),nat=b.map((v,i)=>v==null||m[i]==null?null:v-m[i]),o=datelive_esO('demo_gind',{d:0});
 return{note:datelive_chart('Nașteri și decese în România',x,[{n:'Nașteri',v:b},{n:'Decese',v:m}],{d:0,zero:true}),
  items:[datelive_card('Nașteri (România)',x,b,o),datelive_card('Decese (România)',x,m,o),datelive_card('Spor natural (România)',x,nat,Object.assign({zero:true},o)),
   datelive_card('Nașteri (UE)',x,e.get({indic_de:'LBIRTH',geo:'EU27_2020'}),o),datelive_card('Decese (UE)',x,e.get({indic_de:'DEATH',geo:'EU27_2020'}),o)]}}};

/* ---------- electricitate (Eurostat) ---------- */
const datelive_FUEL=[['RA100','💧 Hidro'],['RA300','🌬 Eolian'],['RA420','☀ Solar'],['N9000','⚛ Nuclear'],['G3000','🔥 Gaz natural'],['C0000','⛏ Cărbune'],['CF_R','🌿 Biomasă și biogaz'],['O4000XBIO','🛢 Petrol']];
async function datelive_elRO(){const e=await datelive_es('nrg_cb_pem','geo=RO&unit=GWH&sinceTimePeriod='+datelive_ago(27)),x=e.t,tot=e.get({siec:'TOTAL'}),ren=e.get({siec:'RA000'}),i=datelive_last(tot),o=datelive_esO('nrg_cb_pem',{u:' GWh',d:0,zero:true});
 const mix=datelive_FUEL.map(([c,n])=>({n,v:e.get({siec:c})}));
 return{note:el('div',{},datelive_chart('Producția netă de electricitate a României',x,[{n:'Total',v:tot},{n:'Din surse regenerabile',v:ren}],{u:' GWh',d:0,zero:true}),
   datelive_bars('Din ce s-a produs în '+datelive_per(x[i]),mix.map(k=>[k.n,k.v[i]/tot[i]*100]).filter(r=>r[1]>.05).sort((a,b)=>b[1]-a[1]),{u:'%'})),
  items:mix.map(k=>{const s=k.v[i]!=null&&tot[i]?datelive_f(k.v[i]/tot[i]*100)+'% din total':'';return k.v.some(v=>v)?datelive_card(k.n,x,k.v,Object.assign({extra:s},o)):null})}}
async function datelive_elUse(){const since=datelive_ago(27),[e,p]=await Promise.all([datelive_es('nrg_cb_em','geo=RO&sinceTimePeriod='+since),datelive_es('nrg_cb_pem','geo=RO&siec=TOTAL&unit=GWH&sinceTimePeriod='+since)]);
 const x=e.t,cons=e.get({nrg_bal:'AIM'}),imp=e.get({nrg_bal:'IMP'}),exp=e.get({nrg_bal:'EXP'}),pv=p.get({}),pm=new Map(p.t.map((t,i)=>[t,pv[i]])),prod=x.map(t=>pm.has(t)?pm.get(t):null);
 const sold=exp.map((v,i)=>v==null||imp[i]==null?null:v-imp[i]),o=datelive_esO('nrg_cb_em',{u:' GWh',d:0,zero:true});
 return{note:el('div',{},datelive_chart('Consum și producție (GWh pe lună)',x,[{n:'Consum',v:cons},{n:'Producție',v:prod}],{u:' GWh',d:0,zero:true}),datelive_chart('Import și export',x,[{n:'Import',v:imp},{n:'Export',v:exp}],{u:' GWh',d:0,zero:true})),
  items:[datelive_card('Consum disponibil',x,cons,o),datelive_card('Producție netă',x,prod,datelive_esO('nrg_cb_pem',{u:' GWh',d:0,zero:true})),datelive_card('Import',x,imp,o),datelive_card('Export',x,exp,o),datelive_card('Sold export minus import',x,sold,o)]}}
async function datelive_prices(){const q=(ds,cons,extra)=>datelive_es(ds,'nrg_cons='+cons+'&tax=I_TAX&unit=KWH&'+extra),two='&geo=RO&geo=EU27_2020&sinceTimePeriod=2019-S1';
 const [a,all,g,lei]=await Promise.all([q('nrg_pc_204','KWH2500-4999','currency=EUR'+two),q('nrg_pc_204','KWH2500-4999','currency=EUR&lastTimePeriod=1'),q('nrg_pc_202','GJ20-199','currency=EUR'+two),q('nrg_pc_204','KWH2500-4999','currency=NAC&geo=RO&sinceTimePeriod=2019-S1')]);
 const ro=a.get({geo:'RO'}),eu=a.get({geo:'EU27_2020'}),gr=g.get({geo:'RO'}),ge=g.get({geo:'EU27_2020'}),o=(ds,u)=>datelive_esO(ds,{u,d:3,zero:true});
 const rows=all.codes('geo').filter(c=>c.length===2&&c!=='EA').map(c=>[datelive_nm(c),all.get({geo:c})[0],c==='RO']).filter(r=>r[1]!=null).sort((m,n)=>m[1]-n[1]);
 return{note:el('div',{},datelive_chart('Curentul casnic, cu taxe (€/kWh)',a.t,[{n:'România',v:ro},{n:'UE',v:eu}],{u:' €',d:3,zero:true}),datelive_chart('Gazul casnic, cu taxe (€/kWh)',g.t,[{n:'România',v:gr},{n:'UE',v:ge}],{u:' €',d:3,zero:true}),datelive_bars('Curent casnic pe țări, '+datelive_per(all.t[0]),rows,{u:' €',d:3})),
  items:[datelive_card('Curent, România (lei/kWh)',lei.t,lei.get({}),o('nrg_pc_204',' lei')),datelive_card('Curent, România',a.t,ro,o('nrg_pc_204',' €/kWh')),datelive_card('Curent, media UE',a.t,eu,o('nrg_pc_204',' €/kWh')),
   datelive_card('Gaz, România',g.t,gr,o('nrg_pc_202',' €/kWh')),datelive_card('Gaz, media UE',g.t,ge,o('nrg_pc_202',' €/kWh'))]}}
async function datelive_eu(){const e=await datelive_es('nrg_cb_pem','siec=TOTAL&siec=RA000&siec=N9000&siec=FE&unit=GWH&lastTimePeriod=4');
 const l=e.codes('geo').filter(g=>g.length===2&&g!=='EA').map(g=>{const t=e.get({siec:'TOTAL',geo:g}),i=datelive_last(t);if(i<0||!(t[i]>0))return null;const s=c=>(e.get({siec:c,geo:g})[i]||0)/t[i]*100;return{g,m:datelive_per(e.t[i]),t:t[i],r:s('RA000'),n:s('N9000'),f:s('FE')}}).filter(Boolean).sort((a,b)=>b.r-a.r);
 return{note:datelive_bars('Electricitate din surse regenerabile (ultima lună publicată)',l.map(c=>[datelive_nm(c.g),c.r,c.g==='RO']),{u:'%'}),
  items:l.map(c=>datelive_esO('nrg_cb_pem',{t:datelive_nm(c.g)+': '+datelive_f(c.r)+'% regenerabil',s:'Nuclear '+datelive_f(c.n)+'% · fosile '+datelive_f(c.f)+'% · '+c.m,
   d:'Producție netă în '+c.m+': '+datelive_f(c.t,0)+' GWh\nRegenerabile: '+datelive_f(c.r)+'%\nNuclear: '+datelive_f(c.n)+'%\nCombustibili fosili: '+datelive_f(c.f)+'%'}))}}

/* ---------- electricitate în direct ---------- */
const datelive_IDX={'very low':'foarte mică',low:'mică',moderate:'medie',high:'mare','very high':'foarte mare'};
const datelive_GBF={wind:'Eolian',solar:'Solar',hydro:'Hidro',nuclear:'Nuclear',gas:'Gaz',coal:'Cărbune',biomass:'Biomasă',imports:'Import',other:'Altele'};
const datelive_gbmix=m=>(m||[]).filter(k=>k.perc>0).sort((a,b)=>b.perc-a.perc).map(k=>[datelive_GBF[k.fuel]||k.fuel,k.perc]);
function datelive_gbcard(name,i,mix,when){const l=datelive_gbmix(mix);return{t:name+': '+datelive_f(i.forecast,0)+' g CO₂/kWh',s:'Intensitate '+(datelive_IDX[i.index]||i.index)+(l.length?' · '+l[0][0]+' '+datelive_f(l[0][1],0)+'%':''),
 d:'Intervalul: '+when+'\n'+l.map(k=>k[0]+': '+datelive_f(k[1])+'%').join('\n'),lic:'NESO Carbon Intensity API (CC BY 4.0)',href:'https://carbonintensity.org.uk/',hrefText:'🌐 Carbon Intensity'}}
async function datelive_gb({q}){
 if(q){const pc=q.trim().split(/\s+/)[0].toUpperCase();let j;try{j=await datelive_get(datelive_CI+'regional/postcode/'+encodeURIComponent(pc),3e5)}catch(e){if(e.message!=='400')throw e;return{items:[],note:'Cod poștal negăsit. Scrie prima parte, de exemplu SW1A sau RG10.'}}
  return{items:j.data.map(r=>datelive_gbcard(r.shortname+' ('+pc+')',r.data[0].intensity,r.data[0].generationmix,datelive_when(r.data[0].from)))}}
 const [now,gen,day,reg]=await Promise.all(['intensity','generation','intensity/date','regional'].map(p=>datelive_get(datelive_CI+p,3e5)));
 const n=now.data[0],h=day.data,r=reg.data[0],when=datelive_when(n.from);
 return{note:el('div',{},P('Acum, în Marea Britanie: '+datelive_f(n.intensity.actual!=null?n.intensity.actual:n.intensity.forecast,0)+' g CO₂ pe kWh (intensitate '+(datelive_IDX[n.intensity.index]||n.intensity.index)+').'),
   datelive_bars('Producția de acum ('+when+')',datelive_gbmix(gen.data.generationmix),{u:'%'}),
   datelive_chart('CO₂ pe kWh, astăzi',h.map(k=>k.from),[{n:'Măsurat',v:h.map(k=>k.intensity.actual)},{n:'Prognoză',v:h.map(k=>k.intensity.forecast)}],{u:' g',d:0,zero:true,lab:datelive_hour})),
  items:r.regions.map(k=>datelive_gbcard(k.shortname,k.intensity,k.generationmix,datelive_when(r.from)))}}
async function datelive_fr(){const j=await datelive_get('https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/eco2mix-national-tr/records?limit=96&order_by=date_heure%20desc&where=consommation%20is%20not%20null&select=date_heure,consommation,nucleaire,eolien,solaire,hydraulique,gaz,charbon,fioul,bioenergies,ech_physiques,taux_co2',3e5);
 const r=j.results.slice().reverse(),k=r[r.length-1],x=r.map(a=>a.date_heure),col=f=>r.map(a=>a[f]),sum=(a,f)=>f.reduce((t,c)=>t+Math.max(0,a[c]||0),0);
 const F=[['nucleaire','Nuclear'],['eolien','Eolian'],['solaire','Solar'],['hydraulique','Hidro'],['gaz','Gaz'],['bioenergies','Bioenergii'],['charbon','Cărbune'],['fioul','Păcură']],tot=sum(k,F.map(a=>a[0]));
 const ren=r.map(a=>sum(a,['eolien','solaire','hydraulique','bioenergies'])),o={u:' MW',d:0,zero:true,lab:datelive_when,lic:'RTE éCO2mix prin ODRÉ (Licence Ouverte 2.0)',href:'https://odre.opendatasoft.com/explore/dataset/eco2mix-national-tr/',hrefText:'🌐 ODRÉ'};
 return{note:el('div',{},datelive_bars('Franța: producția de la '+datelive_when(k.date_heure),F.map(a=>[a[1],Math.max(0,k[a[0]]||0)/tot*100]).filter(a=>a[1]>.05).sort((a,b)=>b[1]-a[1]),{u:'%'}),
   datelive_chart('Consum și producție regenerabilă (MW)',x,[{n:'Consum',v:col('consommation')},{n:'Regenerabile',v:ren}],o)),
  items:[datelive_card('Consum',x,col('consommation'),o),datelive_card('CO₂ pe kWh',x,col('taux_co2'),Object.assign({},o,{u:' g'})),datelive_card('Schimburi (negativ = export)',x,col('ech_physiques'),o),...F.map(a=>datelive_card(a[1],x,col(a[0]),o))]}}
const datelive_DE=[['410','Consum'],['4067','Eolian pe uscat'],['1225','Eolian pe mare'],['4068','Solar'],['1226','Hidro'],['4066','Biomasă'],['1228','Alte regenerabile'],['4071','Gaz'],['1223','Lignit'],['4069','Huilă'],['1227','Alte convenționale'],['4070','Pompaj (turbinare)']];
async function datelive_de(){const S='https://www.smard.de/app/chart_data/',idx=await datelive_get(S+'410/DE/index_hour.json',3e5),T=idx.timestamps.slice(-2),get=(id,t)=>datelive_get(S+id+'/DE/'+id+'_DE_hour_'+t+'.json',3e5).then(j=>j.series);
 const load=await get('410',T[1]),both=load.filter(p=>p[1]!=null).length<24;
 const all=await datelive_pool(datelive_DE,3,async([id])=>{const b=await get(id,T[1]);return both?(await get(id,T[0])).concat(b):b});
 const maps=all.map(s=>new Map(s||[])),L=(all[0]||[]).filter(p=>p[1]!=null),x=L.map(p=>p[0]),full=x.filter(t=>[1,3,7,8].every(k=>maps[k].get(t)!=null)),ts=full.length?full[full.length-1]:x[x.length-1],col=k=>x.map(t=>{const v=maps[k].get(t);return v==null?null:v});
 const ren=x.map(t=>[1,2,3,4,5,6].reduce((s,k)=>s+(maps[k].get(t)||0),0));
 const mix=datelive_DE.slice(1).map((a,k)=>[a[1],maps[k+1].get(ts)||0]),tot=mix.reduce((s,a)=>s+a[1],0);
 const o={u:' MW',d:0,zero:true,lab:datelive_when,lic:'Bundesnetzagentur | SMARD.de (CC BY 4.0)',href:'https://www.smard.de/home',hrefText:'🌐 SMARD'};
 return{note:el('div',{},datelive_bars('Germania: producția de la '+datelive_when(ts),mix.map(a=>[a[0],a[1]/tot*100]).filter(a=>a[1]>.05).sort((a,b)=>b[1]-a[1]),{u:'%'}),datelive_chart('Consum și producție regenerabilă (MWh pe oră)',x,[{n:'Consum',v:L.map(p=>p[1])},{n:'Regenerabile',v:ren}],o)),
  items:datelive_DE.map((a,k)=>datelive_card(a[1],x,col(k),o))}}
const datelive_BEF={'Biofuels':'Biocombustibili','Energy Storage':'Stocare','Natural Gas':'Gaz','Nuclear':'Nuclear','Other':'Altele','Other Fossil Fuels':'Alte fosile','Solar':'Solar','Water':'Hidro','Wind Offshore':'Eolian pe mare','Wind Onshore':'Eolian pe uscat'};
async function datelive_be(){const [g,l]=await Promise.all([datelive_get(datelive_ELIA+'ods201/records?limit=100&order_by=datetime%20desc',3e5),datelive_get(datelive_ELIA+'ods002/records?limit=96&order_by=datetime%20desc&where=measured%20is%20not%20null&select=datetime,measured',3e5)]);
 const n={};for(const r of g.results)n[r.datetime]=(n[r.datetime]||0)+1;const max=Math.max(...Object.values(n)),T=g.results.find(r=>n[r.datetime]===max).datetime;
 const mix=g.results.filter(r=>r.datetime===T).map(r=>[datelive_BEF[r.fueltypepublication]||r.fueltypepublication,Math.max(0,r.generatedpower)]),tot=mix.reduce((s,a)=>s+a[1],0);
 const r=l.results.slice().reverse(),x=r.map(a=>a.datetime),o={u:' MW',d:0,zero:true,lab:datelive_when,lic:'Elia Open Data (CC BY 4.0)',href:'https://opendata.elia.be/pages/home/',hrefText:'🌐 Elia'};
 return{note:el('div',{},datelive_bars('Belgia: producția de la '+datelive_when(T),mix.map(a=>[a[0],a[1]/tot*100]).filter(a=>a[1]>.05).sort((a,b)=>b[1]-a[1]),{u:'%'}),datelive_chart('Consumul din ultimele 24 de ore (MW)',x,[{n:'Consum',v:r.map(a=>a.measured)}],o)),
  items:[datelive_card('Consum',x,r.map(a=>a.measured),o),...mix.sort((a,b)=>b[1]-a[1]).map(a=>({t:a[0]+': '+datelive_f(a[1],0)+' MW',s:datelive_f(a[1]/tot*100)+'% din producție · '+datelive_when(T),lic:o.lic,href:o.href,hrefText:o.hrefText}))]}}
async function datelive_hz(){const j=await datelive_get(datelive_ELIA+'ods057/records?limit=100&order_by=datetime%20desc&select=datetime,actualfrequency',3e5),r=j.results.slice().reverse(),x=r.map(a=>a.datetime),v=r.map(a=>a.actualfrequency);
 const lab=t=>new Date(t).toLocaleString('ro-RO',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'}),lo=Math.min(...v),hi=Math.max(...v),av=v.reduce((s,a)=>s+a,0)/v.length;
 const card=(t,a,s)=>({t:t+': '+a.toLocaleString('ro-RO',{minimumFractionDigits:3,maximumFractionDigits:3})+' Hz',s,lic:'Elia Open Data (CC BY 4.0)',href:'https://opendata.elia.be/explore/dataset/ods057/',hrefText:'🌐 Elia'});
 return{note:el('div',{},P('Rețeaua electrică a Europei continentale, inclusiv a României, are aceeași frecvență peste tot. La 50 Hz producția și consumul sunt în echilibru. Elia publică măsurătorile cu întârziere.'),datelive_chart('Frecvența rețelei (Hz)',x,[{n:'Frecvență',v}],{d:3,u:' Hz',lab})),
  items:[card('Ultima valoare',v[v.length-1],lab(x[x.length-1])),card('Medie',av,'ultimele '+v.length+' măsurători'),card('Minim',lo,lab(x[v.indexOf(lo)])),card('Maxim',hi,lab(x[v.indexOf(hi)]))]}}

/* ---------- climă (NOAA) ---------- */
const datelive_rows=t=>t.split('\n').filter(l=>/^\s*\d/.test(l)).map(l=>l.trim().split(/[\s,]+/).map(Number));
/* serverul NOAA GML limitează conexiunile simultane: fișierele se cer pe rând, cu reîncercare */
async function datelive_gml(f){for(let k=0;;k++){try{return await datelive_get(datelive_GML+f,36e5,true)}catch(e){if(k)throw e;await new Promise(ok=>setTimeout(ok,2000))}}}
const datelive_noaa={lic:'NOAA GML (date publice; NOAA/GML)',href:'https://gml.noaa.gov/ccgg/trends/',hrefText:'🌐 NOAA'};
async function datelive_co2(){const m=await datelive_gml('co2/co2_mm_mlo.csv'),g=await datelive_gml('co2/co2_trend_gl.csv').catch(()=>'');
 const r=datelive_rows(m),x=r.map(a=>a[0]+'-'+datelive_two(a[1])),v=r.map(a=>a[3]),t=r.map(a=>a[4]),i=r.length-1,G=datelive_rows(g).pop();
 const card=(name,val,s,d)=>Object.assign({t:name+': '+datelive_f(val,2)+' ppm',s,d},datelive_noaa);
 const diff=k=>'+'+datelive_f(v[i]-v[k],2)+' ppm ('+datelive_f((v[i]/v[k]-1)*100,1)+'%) față de '+datelive_per(x[k]);
 return{note:datelive_chart('CO₂ în atmosferă, Mauna Loa (Hawaii)',x,[{n:'Medie lunară',v},{n:'Fără ciclul sezonier',v:t}],{u:' ppm',d:1}),
  items:[card('CO₂ în '+datelive_per(x[i]),v[i],diff(i-12),'Parte pe milion (ppm) din aerul uscat, măsurată la observatorul Mauna Loa. Valoarea urcă iarna și primăvara și scade vara, când plantele absorb carbon.'),
   G&&card('Media globală, ultima zi',G[3],G&&datelive_two(G[2])+' '+datelive_LUNI[G[1]-1]+' '+G[0]+' · medie netezită din rețeaua NOAA'),
   card('Acum 10 ani',v[i-120],diff(i-120)),card('Prima măsurătoare ('+x[0].slice(0,4)+')',v[0],diff(0)),
   Object.assign({t:'Înainte de industrie: circa 280 ppm',s:'Nivelul din secolul al XVIII-lea, din carote de gheață',d:'Aerul prins în gheața din Antarctica arată că, înainte de revoluția industrială, aerul conținea aproximativ 280 ppm de CO₂.'},datelive_noaa)]}}
const datelive_GAS=[['ch4/ch4_mm_gl.txt','Metan (CH₄)',' ppb',1,'Vine din agricultură (rumegătoare, orezării), din gropi de gunoi, din extracția gazului și din zone umede.'],['n2o/n2o_mm_gl.txt','Protoxid de azot (N₂O)',' ppb',2,'Vine mai ales din îngrășămintele cu azot.'],['sf6/sf6_mm_gl.txt','Hexafluorură de sulf (SF₆)',' ppt',2,'Izolator în echipamente electrice; un gaz cu efect de seră foarte puternic.']];
async function datelive_gases(){const l=[];for(const [f,n,u,d,info] of datelive_GAS){let raw;try{raw=await datelive_gml(f)}catch{continue}const r=datelive_rows(raw),x=r.map(a=>a[0]+'-'+datelive_two(a[1])),v=r.map(a=>a[3]),t=r.map(a=>a[5]>0?a[5]:null);l.push({n,u,d,info,x,v,t})}if(!l.length)throw Error('noaa');
 return{note:el('div',{},...l.map(k=>datelive_chart(k.n+', medie globală',k.x,[{n:'Lunar',v:k.v},{n:'Tendință',v:k.t}],{u:k.u,d:k.d}))),
  items:l.map(k=>{const i=k.v.length-1;return Object.assign({t:k.n+': '+datelive_f(k.v[i],k.d)+k.u,s:datelive_per(k.x[i])+' · +'+datelive_f(k.v[i]-k.v[i-12],k.d)+k.u+' într-un an',d:k.info+'\nPrima valoare din serie ('+datelive_per(k.x[0])+'): '+datelive_f(k.v[0],k.d)+k.u},datelive_noaa)})}}
async function datelive_anom(reg,ts,m,y0,y1){const j=await datelive_get(datelive_NCEI+'climate-at-a-glance/global/time-series/'+reg+'/land_ocean/'+ts+'/'+m+'/'+y0+'-'+y1+'/data.json',36e5),o=j.data||{},x=Object.keys(o).sort();
 return{x,v:x.map(k=>{const v=+o[k].departure;return v>-90?v:null})}}
/* anul curent până la ultima lună publicată (se încearcă luna trecută, apoi cele dinainte) */
async function datelive_ytd(reg){const now=new Date();let y=now.getUTCFullYear(),m=now.getUTCMonth();
 for(let i=0;i<3;i++,m--){if(m<1){m=12;y--}try{const a=await datelive_anom(reg,'ytd',m,y,y);if(a.v[0]!=null)return{y,m,v:a.v[0]}}catch{}}return null}
const datelive_ncei={lic:'NOAA NCEI, Climate at a Glance (domeniu public)',href:'https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/global/time-series',hrefText:'🌐 NOAA NCEI'};
const datelive_sgn=v=>(v>0?'+':'')+datelive_f(v,2)+' °C';
const datelive_tcard=(t,v,s)=>v==null?null:Object.assign({t:t+': '+datelive_sgn(v),s},datelive_ncei);
const datelive_hot=a=>a.v.reduce((b,v,i)=>v!=null&&(b<0||v>a.v[b])?i:b,-1);
async function datelive_temp(){const y=new Date().getUTCFullYear()-1;
 const [g,e,yg,ye]=await Promise.all([datelive_anom('globe','12','12',1850,y),datelive_anom('europe','12','12',1850,y),datelive_ytd('globe'),datelive_ytd('europe')]);
 const i=datelive_last(g.v),h=datelive_hot(g),he=datelive_hot(e),base='față de media 1901–2000';
 const tyd=t=>t?'ian.–'+datelive_LUNI[t.m-1]+' '+t.y+' · '+base:'';
 return{note:datelive_chart('Abaterea temperaturii anuale față de media 1901–2000',g.x,[{n:'Planeta',v:g.v},{n:'Europa',v:e.x.length===g.x.length?e.v:g.x.map(k=>{const p=e.x.indexOf(k);return p<0?null:e.v[p]})}],{u:' °C',d:2,zero:true}),
  items:[datelive_tcard('Planeta în '+g.x[i],g.v[i],base),datelive_tcard('Europa în '+e.x[datelive_last(e.v)],e.v[datelive_last(e.v)],base),yg&&datelive_tcard('Planeta în '+yg.y,yg.v,tyd(yg)),ye&&datelive_tcard('Europa în '+ye.y,ye.v,tyd(ye)),
   datelive_tcard('Cel mai cald an pe planetă: '+g.x[h],g.v[h],base),datelive_tcard('Cel mai cald an în Europa: '+e.x[he],e.v[he],base)]}}
async function datelive_near(){const p=placeNow();if(!p||!Number.isFinite(+p.la))return{items:[],note:'Alege întâi un loc: o cameră sau un punct de pe hartă.'};
 const la=Math.max(-87.5,Math.min(87.5,Math.floor(+p.la/5)*5+2.5)),lo=Math.floor((((+p.lo%360)+540)%360-180)/5)*5+2.5,reg=la+','+lo,y=new Date().getUTCFullYear()-1;
 let a,t;try{[a,t]=await Promise.all([datelive_anom(reg,'12','12',1900,y),datelive_ytd(reg)])}catch(e){if(e.message!=='404')throw e;return{items:[],note:'NOAA nu are date pentru această zonă.'}}
 const i=datelive_last(a.v),h=datelive_hot(a),cold=a.v.reduce((b,v,k)=>v!=null&&(b<0||v<a.v[b])?k:b,-1);if(i<0)return{items:[],note:'NOAA nu are date pentru această zonă.'};
 const avg=(from,to)=>{const l=a.v.filter((v,k)=>v!=null&&+a.x[k]>=from&&+a.x[k]<=to);return l.length?l.reduce((s,v)=>s+v,0)/l.length:null};
 const roll=a.v.map((v,k)=>{const l=a.v.slice(Math.max(0,k-9),k+1).filter(n=>n!=null);return l.length>7?l.reduce((s,n)=>s+n,0)/l.length:null});
 const where='caseta de 5°×5° din jurul locului („'+(p.n||'locul ales')+'”)';
 return{note:el('div',{},P('Temperatura în '+where+'. La NOAA ajunge doar centrul casetei ('+la+', '+lo+'). Comparație cu media 1991–2020.'),datelive_chart('Abaterea anuală în zonă',a.x,[{n:'An',v:a.v},{n:'Media pe 10 ani',v:roll}],{u:' °C',d:2,zero:true})),
  items:[datelive_tcard('În '+a.x[i],a.v[i],'față de 1991–2020'),t&&datelive_tcard('În '+t.y,t.v,'ian.–'+datelive_LUNI[t.m-1]+' · față de 1991–2020'),datelive_tcard('Cel mai cald an: '+a.x[h],a.v[h],'din '+a.x[0]+' încoace'),datelive_tcard('Cel mai rece an: '+a.x[cold],a.v[cold],'din '+a.x[0]+' încoace'),
   datelive_tcard('Media 1900–1929',avg(1900,1929),'față de 1991–2020'),datelive_tcard('Media ultimilor 10 ani',avg(y-9,y),'față de 1991–2020')]}}
async function datelive_ice(){const now=new Date();let m=now.getUTCMonth()||12,y=now.getUTCMonth()?now.getUTCFullYear():now.getUTCFullYear()-1;
 const get=(h,mm)=>datelive_get(datelive_NCEI+'snow-and-ice-extent/sea-ice/'+h+'/'+mm+'/data.json',36e5);
 let n=await get('N',m);if(!n.data[y]||n.data[y].value<0){m=m>1?m-1:12;if(m===12)y--;n=await get('N',m)}
 const [s,sep]=await Promise.all([get('S',m),get('N',9)]),x=Object.keys(n.data).sort(),val=(j,k)=>{const d=j.data[k];return d&&d.value>0?d.value:null},col=j=>x.map(k=>val(j,k));
 const unit=' mil. km²',o={u:unit,d:2,lic:datelive_ncei.lic,href:'https://www.ncei.noaa.gov/access/monitoring/snow-and-ice-extent/sea-ice',hrefText:'🌐 NOAA NCEI',lab:String},mn=datelive_LUNI[m-1];
 const rec=(j,name)=>{const l=x.filter(k=>val(j,k)!=null),k=l.reduce((b,a)=>val(j,a)<val(j,b)?a:b,l[0]);return Object.assign({},o,{t:name+': '+datelive_f(val(j,k),2)+unit,s:'în '+k})};
 return{note:el('div',{},datelive_chart('Gheața pe mări în '+mn+', an de an',x,[{n:'Arctica',v:col(n)},{n:'Antarctica',v:col(s)}],o)),
  items:[datelive_card('Arctica ('+mn+')',x,col(n),o),datelive_card('Antarctica ('+mn+')',x,col(s),o),datelive_card('Minimul de vară din Arctica (sept.)',x,col(sep),o),rec(n,'Record minim, Arctica ('+mn+')'),rec(s,'Record minim, Antarctica ('+mn+')')]}}

/* ---------- fotbal, darts, hochei (OpenLigaDB) ---------- */
const datelive_olL={lic:'OpenLigaDB (ODbL)'};
const datelive_season=()=>{const d=new Date();return d.getMonth()>=6?d.getFullYear():d.getFullYear()-1};
const datelive_TEAMS='Algerien:DZ|Argentinien:AR|Australien:AU|Belgien:BE|Bosnien und Herzegowina:BA|Brasilien:BR|Curaçao:CW|DR Kongo:CD|Deutschland:DE|Ecuador:EC|Elfenbeinküste:CI|Frankreich:FR|Ghana:GH|Haiti:HT|Irak:IQ|Iran:IR|Japan:JP|Jordanien:JO|Kanada:CA|Kap Verde:CV|Katar:QA|Kolumbien:CO|Kroatien:HR|Marokko:MA|Mexiko:MX|Neuseeland:NZ|Niederlande:NL|Norwegen:NO|Panama:PA|Paraguay:PY|Portugal:PT|Saudi Arabien:SA|Schweden:SE|Schweiz:CH|Senegal:SN|Spanien:ES|Südafrika:ZA|Südkorea:KR|Tschechien:CZ|Tunesien:TN|Türkei:TR|USA:US|Uruguay:UY|Usbekistan:UZ|Ägypten:EG|Österreich:AT';
const datelive_team=t=>{const n=t&&t.teamName||'?';if(n==='England')return'Anglia';if(n==='Schottland')return'Scoția';const m=('|'+datelive_TEAMS+'|').split('|'+n+':')[1];return m?cName(m.slice(0,2)):n};
const datelive_gr=s=>String(s||'').replace(/Gruppenphase (II|\d+)/,'Grupe, etapa $1').replace(/(\d+)\.\s*Spieltag/,'Etapa $1').replace(/(\d+)\.\s*Runde/,'Turul $1').replace('Sechzehntelfinale','Șaisprezecimi').replace('Achtelfinale','Optimi').replace('Viertelfinale','Sferturi').replace('Halbfinale','Semifinale').replace('Finale','Finală').replace('Hinspiele','(tur)').replace('Rückspiele','(retur)').replace(/^Gruppe /,'Grupa ');
const datelive_end=m=>{const r=m.matchResults||[];return r.find(x=>x.resultName==='Endergebnis')||r.slice().sort((a,b)=>b.resultOrderID-a.resultOrderID)[0]};
function datelive_match(m,comp){const r=datelive_end(m),a=datelive_team(m.team1),b=datelive_team(m.team2),sc=r?r.pointsTeam1+' – '+r.pointsTeam2:'–',when=datelive_when(m.matchDateTimeUTC);
 const past=Date.parse(m.matchDateTimeUTC)<Date.now(),state=m.matchIsFinished?'':past?(r?'în desfășurare':'fără rezultat încă'):'programat';
 const goals=(m.goals||[]).filter(g=>g.goalGetterName).map(g=>(g.matchMinute?g.matchMinute+"' ":'')+g.goalGetterName+(g.isPenalty?' (penalty)':'')+(g.isOwnGoal?' (autogol)':'')+' · '+g.scoreTeam1+':'+g.scoreTeam2);
 return Object.assign({t:a+(r?' '+sc+' ':' – ')+b,s:[comp,datelive_gr(m.group&&m.group.groupName),when,state].filter(Boolean).join(' · '),
  d:[(m.matchResults||[]).slice().sort((x,y)=>x.resultOrderID-y.resultOrderID).map(k=>k.resultName.replace('Halbzeit','La pauză').replace('Endergebnis','Final').replace('nach 90 Minuten','După 90 de minute').replace('nach Verlängerung','După prelungiri').replace('Elfmeterschießen','Lovituri de departajare').replace(/(\d)\.\s*Drittel/,'Repriza $1')+': '+k.pointsTeam1+' – '+k.pointsTeam2).join('\n'),goals.length?'Goluri:\n'+goals.join('\n'):'',m.location&&m.location.locationStadium||''].filter(Boolean).join('\n')},datelive_olL)}
const datelive_byDate=(a,b)=>a.matchDateTimeUTC.localeCompare(b.matchDateTimeUTC);
/* rezultatele recente (cele mai noi întâi), apoi meciurile care urmează */
const datelive_order=(m,comp,done=30,next=20)=>{const l=m.slice().sort(datelive_byDate),fin=l.filter(k=>k.matchIsFinished).reverse().slice(0,done),up=l.filter(k=>!k.matchIsFinished).slice(0,next);return fin.concat(up).map(k=>datelive_match(k,comp))};
const datelive_ol=(p,ttl)=>datelive_get(datelive_OL+p,ttl||3e5);
function datelive_table(t){const th=s=>el('th',{textContent:s});
 return el('details',{open:true,className:'dl-box dl-tbl'},el('summary',{textContent:'🏆 Clasament'}),el('table',{className:'stats'},el('tr',{},...['#','Echipa','M','V-E-Î','Goluri','Pct.'].map(th)),...t.map((r,i)=>el('tr',{},...[i+1,r.teamName,r.matches,r.won+'-'+r.draw+'-'+r.lost,r.goals+':'+r.opponentGoals,r.points].map(v=>el('td',{textContent:String(v)}))))))}
async function datelive_scorers(c,y){let g=[];try{g=await datelive_ol('getgoalgetters/'+c+'/'+y,6e5)}catch{}g=g.filter(k=>k.goalGetterName&&k.goalCount).sort((a,b)=>b.goalCount-a.goalCount);
 return g.length?Object.assign({t:'⚽ Golgheteri',s:g.slice(0,3).map(k=>k.goalGetterName+' '+k.goalCount).join(' · '),d:g.slice(0,20).map((k,i)=>(i+1)+'. '+k.goalGetterName+' – '+k.goalCount).join('\n')},datelive_olL):null}
/* o competiție: etapa curentă (și cea de dinainte ori următoarea), clasament și golgheteri */
function datelive_league(id,n,code,table){return{id,n,load:async()=>{const y=datelive_season(),c=encodeURIComponent(code.replace('{y}',y));
 let m=await datelive_ol('getmatchdata/'+c);if(!m.length)m=await datelive_ol('getmatchdata/'+c+'/'+y);if(!m.length)return{items:[],note:'Competiția nu are meciuri publicate acum.'};
 const g=m[0].group.groupOrderID,done=m.filter(k=>k.matchIsFinished).length;
 const extra=done<m.length/2&&g>1?g-1:done===m.length?g+1:0;
 if(extra)try{const e=await datelive_ol('getmatchdata/'+c+'/'+y+'/'+extra);m=m.concat(e.filter(k=>!m.some(o=>o.matchID===k.matchID)))}catch{}
 const [tb,sc]=await Promise.all([table?datelive_ol('getbltable/'+c+'/'+y,6e5).catch(()=>[]):[],datelive_scorers(c,y)]);
 return{note:el('div',{},P('Sezonul '+y+'/'+String(y+1).slice(2)+'.'),...(tb.length?[datelive_table(tb)]:[])),items:datelive_order(m,'').concat(sc||[])}}}}
const datelive_wm={id:'wm',n:'🌍 Cupa Mondială 2026',load:async()=>{const m=await datelive_ol('getmatchdata/wm26/2026',36e5),ko=m.filter(k=>!/Gruppen/.test(k.group.groupName)).sort(datelive_byDate).reverse();
 const finals=ko.filter(k=>k.group.groupName==='Finale'),f=finals[0];for(const k of finals.slice(1))k.group=Object.assign({},k.group,{groupName:'Finala mică'});
 const r=f&&datelive_end(f),win=r&&f.matchIsFinished?datelive_team(r.pointsTeam1>r.pointsTeam2?f.team1:f.team2):'',sc=await datelive_scorers('wm26',2026);
 return{note:'Cupa Mondială 2026 (SUA, Canada, Mexic), faza eliminatorie.'+(win?' Campioană: '+win+'.':''),items:(sc?[sc]:[]).concat(ko.map(k=>datelive_match(k,'')))}}};
const datelive_RO=/FCSB|Steaua|CFR|Craiova|Universitatea|Rapid Bucure|Dinamo Bucure|Sepsi|Farul|O[țt]elul|Petrolul|Hermannstadt|Boto[șs]ani|UTA Arad|Politehnica/i;
const datelive_ro={id:'ro',n:'🇷🇴 Echipele românești în Europa',load:async()=>{const y=datelive_season(),comps=[['ucl','Liga Campionilor'],['uel'+y,'Europa League'],['uecl'+y,'Conference League']];
 const l=await datelive_pool(comps,3,async([c,n])=>(await datelive_ol('getmatchdata/'+c+'/'+y,6e5)).filter(k=>datelive_RO.test(k.team1.teamName+'|'+k.team2.teamName)).map(k=>({k,n})));
 if(l.every(a=>a==null))throw Error('ol');
 const all=[].concat(...l.filter(Boolean)).sort((a,b)=>datelive_byDate(b.k,a.k));
 return{note:'Meciurile cluburilor din România în cupele europene '+y+'/'+String(y+1).slice(2)+' (după datele voluntarilor OpenLigaDB).',items:all.map(a=>datelive_match(a.k,a.n))}}};
const datelive_darts={id:'darts',n:'🎯 CM de darts (PDC)',load:async()=>{const d=new Date(),y=d.getUTCMonth()>=6?d.getUTCFullYear()+1:d.getUTCFullYear(),m=await datelive_ol('getmatchdata/PDCDWM/'+y);
 return{note:'Campionatul Mondial de darts '+y+', scor la seturi. Datele sunt introduse de voluntari.',items:datelive_order(m,'',40,20)}}};
const datelive_del={id:'del',n:'🏒 Hochei: DEL (Germania)',load:async()=>{const y=datelive_season();let m=await datelive_ol('getmatchdata/del');const g=m.length?m[0].group.groupOrderID:0;
 if(g>1)try{m=(await datelive_ol('getmatchdata/del/'+y+'/'+(g-1))).concat(m)}catch{}return{note:'Liga germană de hochei, etapa curentă și cea dinainte.',items:datelive_order(m,'')}}};
const datelive_chl={id:'chl',n:'🏒 Champions Hockey League',load:async()=>{const y=datelive_season(),m=await datelive_ol('getmatchdata/CHL/'+y,6e5);return{note:'Cupa europeană de hochei '+y+'/'+String(y+1).slice(2)+'.',items:datelive_order(m,'',24,12)}}};

/* ---------- șah (Lichess) ---------- */
const datelive_liL={lic:'Lichess'};
const datelive_game=g=>g.players.map(p=>(p.title?p.title+' ':'')+p.name+(p.rating?' ('+p.rating+')':'')).join(' – ')+'  ·  '+(g.status==='*'?'în joc':g.status);
const datelive_chess=[
 {id:'live',n:'♟ Turnee în direct',load:async()=>{const j=await datelive_get(datelive_LI+'api/broadcast/top',18e4);
  return{note:'Turnee adevărate, transmise pe Lichess. Rezultatele unei runde se văd din fișă.',items:(j.active||[]).map(b=>{const t=b.tour,r=b.round||{},i=t.info||{};
   return Object.assign({t:t.name,s:[r.name&&r.name+(r.ongoing?' (acum)':''),i.location,i.tc].filter(Boolean).join(' · '),d:[i.format&&'Format: '+i.format,i.players&&'Jucători: '+i.players,r.startsAt&&'Runda începe: '+datelive_when(r.startsAt)].filter(Boolean).join('\n'),href:hub_url(r.url||t.url),hrefText:'♟ Urmărește pe Lichess',
    actions:r.id?[['📋 Rezultatele rundei',()=>datelive_show(async()=>{const k=await datelive_get(datelive_LI+'api/broadcast/-/-/'+r.id,6e4);return el('div',{},el('h4',{textContent:r.name||'Runda'}),...(k.games||[]).map(g=>P(datelive_game(g))))})]]:[]},datelive_liL)})}}},
 {id:'top',n:'🏅 Cei mai buni pe Lichess',load:async()=>{const j=await datelive_get(datelive_LI+'api/player',36e5);
  return{items:[['bullet','⚡ Bullet'],['blitz','🔥 Blitz'],['rapid','⏱ Rapid'],['classical','🐢 Clasic'],['chess960','🔀 Chess960'],['ultraBullet','🚀 UltraBullet']].map(([k,n])=>{const l=j[k]||[],N=u=>(u.title?u.title+' ':'')+u.username+' ('+u.perfs[k].rating+')';
   return l.length?Object.assign({t:n+': '+N(l[0]),s:l.slice(1,3).map(N).join(' · '),d:l.map((u,i)=>(i+1)+'. '+N(u)).join('\n'),href:datelive_LI+'player/top/200/'+k,hrefText:'♟ Clasamentul complet'},datelive_liL):null})}}},
 {id:'arene',n:'🏟 Arene online acum',load:async()=>{const j=await datelive_get(datelive_LI+'api/tournament',12e4);
  return{note:'Turnee de tip arenă pe Lichess: oricine are cont poate intra.',items:(j.started||[]).concat((j.created||[]).slice().sort((a,b)=>a.startsAt-b.startsAt).slice(0,15)).map(t=>Object.assign({t:t.fullName,s:(t.status===20?'în desfășurare, până la '+datelive_hour(t.finishesAt):'începe '+datelive_when(t.startsAt))+' · '+t.clock.limit/60+'+'+t.clock.increment+' min · '+(t.variant&&t.variant.name||'')+' · '+t.nbPlayers+' jucători',href:datelive_LI+'tournament/'+t.id,hrefText:'♟ Vezi arena'},datelive_liL))}}}];

/* ---------- internet (Eurostat) ---------- */
/* mai mulți indicatori de același fel: [nume, set, indicator, filtre] */
function datelive_net(id,n,title,list){return{id,n,load:async()=>{
 const sets=Array.from(new Set(list.map(a=>a[1]+'|'+(a[3]||'ind_type=IND_TOTAL&unit=PC_IND'))));
 const res=await Promise.all(sets.map(k=>{const [ds,f]=k.split('|'),ii=list.filter(a=>a[1]===ds&&a[2]).map(a=>'&indic_is='+a[2]).join('');return datelive_es(ds,f+ii+'&geo=RO&geo=EU27_2020&sinceTimePeriod=2015')}));
 const rows=[],items=list.map(([name,ds,ind,f])=>{const e=res[sets.indexOf(ds+'|'+(f||'ind_type=IND_TOTAL&unit=PC_IND'))],sel=g=>e.get(ind?{indic_is:ind,geo:g}:{geo:g}),ro=sel('RO'),eu=sel('EU27_2020'),i=datelive_last(ro);if(i<0)return null;
  const k=eu[i]!=null?i:datelive_last(eu),ev=k<0?null:eu[k];rows.push([name,ro[i],false,datelive_C1]);if(ev!=null)rows.push(['↳ UE',ev,false,datelive_C2]);
  return datelive_card(name,e.t,ro,datelive_esO(ds,{u:'%',zero:true,extra:ev==null?'':'UE: '+datelive_f(ev)+'%',cmp:[{n:'România',v:ro},{n:'UE',v:eu}],title:name}))});
 return{note:el('div',{},P('Albastru: România. Portocaliu: media UE.'),datelive_bars(title,rows,{u:'%'})),items}}}}
const datelive_NET=[
 datelive_net('online','🌐 Cine e online','Folosirea internetului (% din oameni)',[['Zilnic','isoc_ci_ifp_fu','I_IDAY'],['În ultimele 3 luni','isoc_ci_ifp_iu','I_IU3'],['Niciodată','isoc_ci_ifp_iu','I_IUX'],['Gospodării cu internet','isoc_ci_in_h','','hhtyp=A1&unit=PC_HH']]),
 datelive_net('online2','📱 Ce facem online','Activități pe internet (% din oameni, ultimele 3 luni)',[['Rețele sociale','isoc_ci_ac_i','I_IUSNET'],['Apeluri audio-video','isoc_ci_ac_i','I_IUPH1'],['Mesagerie','isoc_ci_ac_i','I_IUCHAT1'],['Clipuri și TV','isoc_ci_ac_i','I_IUSTVV'],['Știri online','isoc_ci_ac_i','I_IUNW1'],['E-mail','isoc_ci_ac_i','I_IUEM'],['Banca pe internet','isoc_ci_ac_i','I_IUBK'],['Podcasturi','isoc_ci_ac_i','I_IUPCAST'],['Sănătate','isoc_ci_ac_i','I_IHIF']]),
 datelive_net('shop','🛒 Cumpărături, competențe, stat','Internetul în viața de zi cu zi (% din oameni)',[['Au cumpărat online (12 luni)','isoc_ec_ib20','I_BLT12'],['Au vândut online','isoc_ci_ac_i','I_IUSELL'],['Competențe digitale de bază','isoc_sk_dskl_i21','I_DSK2_BAB'],['Contact online cu statul','isoc_ciegi_ac','I_IUGOV1'],['Declarație de impozit online','isoc_ciegi_ac','I_IGOVTAX2']])];

/* ---------- Wikipedia ---------- */
const datelive_WK=['ro','en','de','fr','es','it','pl','uk','hu','bg','sr','ru'];
const datelive_wk={lic:'Wikimedia (date CC0)'};
const datelive_lang=l=>{const n=langName(l);return n.charAt(0).toUpperCase()+n.slice(1)};
const datelive_wkstats={id:'cifre',n:'📚 Wikipedia în cifre',load:async()=>{
 const r=await datelive_pool(datelive_WK,2,async l=>({l,s:(await datelive_get('https://'+l+'.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&meta=siteinfo&siprop=statistics',36e5,false,datelive_UA)).query.statistics}));
 const l=r.filter(Boolean).sort((a,b)=>b.s.articles-a.s.articles);if(!l.length)throw Error('429');
 return{note:datelive_bars('Articole pe limbi',l.map(k=>[datelive_lang(k.l),k.s.articles,k.l==='ro']),{d:0}),
  items:l.map(k=>Object.assign({t:datelive_lang(k.l)+': '+datelive_f(k.s.articles,0)+' articole',s:datelive_f(k.s.activeusers,0)+' editori activi în ultima lună',d:'Pagini (cu discuții și altele): '+datelive_f(k.s.pages,0)+'\nModificări de la început: '+datelive_f(k.s.edits,0)+'\nConturi: '+datelive_f(k.s.users,0)+'\nAdministratori: '+datelive_f(k.s.admins,0),href:'https://'+k.l+'.wikipedia.org/wiki/Special:Statistics',hrefText:'🌐 Statisticile complete'},datelive_wk))}}};
const datelive_wkviews={id:'trafic',n:'👀 Cât se citește Wikipedia',load:async()=>{const from=datelive_ago(36).replace('-','')+'0100',to=datelive_ago(0).replace('-','')+'0100';
 const r=await datelive_pool(['ro','en','hu','bg','uk'],2,async l=>{/* acest serviciu respinge cererea preliminară (OPTIONS), deci nu trimitem antetul Api-User-Agent */
  const j=await datelive_get('https://wikimedia.org/api/rest_v1/metrics/pageviews/aggregate/'+l+'.wikipedia/all-access/user/monthly/'+from+'/'+to,36e5);return{l,x:j.items.map(k=>k.timestamp.slice(0,4)+'-'+k.timestamp.slice(4,6)),v:j.items.map(k=>k.views)}});
 const l=r.filter(Boolean),ro=l.find(k=>k.l==='ro');if(!ro)throw Error('429');
 const al=k=>ro.x.map(t=>{const i=k.x.indexOf(t);return i<0?null:k.v[i]});
 return{note:datelive_chart('Pagini citite pe lună la Wikipedia în română',ro.x,[{n:'ro.wikipedia',v:ro.v}],{d:0,zero:true}),
  items:l.map(k=>datelive_card(datelive_lang(k.l),ro.x,al(k),{d:0,zero:true,lic:datelive_wk.lic,href:'https://stats.wikimedia.org/#/'+k.l+'.wikipedia.org',hrefText:'🌐 Statistici Wikimedia',cmp:k.l==='ro'?null:[{n:'Română',v:ro.v},{n:datelive_lang(k.l),v:al(k)}]}))}}};
const datelive_BAD=/\b(porno\w*|porn\b|sex\b|sexual\w*|erotic\w*|nud\b|nudit\w*|nudis\w*|vagin\w*|penis\w*|masturb\w*|orgasm\w*|prostitu\w*|bordel\w*|viol(ul|uri)?\b|violator\w*|omor\w*|crim(a|e|ei|ele|elor)\b|criminal\w*|masacr\w*|sinucid\w*|sinucig\w*|escort\w*|onlyfans|striptease|incest\w*|pedofil\w*|genital\w*|fetis\w*|dildo|hentai|xxx\b)/i;
const datelive_wktop={id:'citite',n:'🔥 Cele mai citite ieri',load:async()=>{
 const url=d=>'https://ro.wikipedia.org/api/rest_v1/feed/featured/'+d.getUTCFullYear()+'/'+datelive_two(d.getUTCMonth()+1)+'/'+datelive_two(d.getUTCDate());
 let mr;for(let k=0;k<2&&!mr;k++){const j=await datelive_get(url(new Date(Date.now()-k*864e5)),36e5,false,datelive_UA);mr=j.mostread}
 if(!mr)return{items:[],note:'Wikipedia nu a publicat încă lista.'};
 const l=(mr.articles||[]).filter(a=>{const t=(a.titles&&a.titles.normalized)||a.title||'';return t&&!/:/.test(t)&&!/^Pagina principal/i.test(t)&&!datelive_BAD.test(norm(t+' '+(a.description||'')+' '+(a.extract||'')))}).slice(0,30);
 return{note:'Cele mai citite articole din Wikipedia în română'+(mr.date?' ('+mr.date.slice(0,10)+')':'')+'. Subiectele nepotrivite pentru copii sunt ascunse automat.',
  items:l.map((a,i)=>{const v=(a.view_history||[]).map(h=>h.views);return{t:(i+1)+'. '+((a.titles&&a.titles.normalized)||a.title),s:datelive_f(a.views,0)+' citiri · '+(a.description||'')+' '+datelive_spark(v),d:hub_text(a.extract||''),lic:'Wikipedia (CC BY-SA 4.0)',href:hub_url(a.content_urls&&a.content_urls.desktop&&a.content_urls.desktop.page),hrefText:'📖 Citește articolul'}})}}};

/* ---------- OpenStreetMap (taginfo) ---------- */
const datelive_TAG='parking=Parcări|parking_space=Locuri de parcare|bench=Bănci de stat|restaurant=Restaurante|place_of_worship=Lăcașuri de cult|school=Școli|waste_basket=Coșuri de gunoi|bicycle_parking=Parcări de biciclete|fast_food=Fast-food|cafe=Cafenele|shelter=Adăposturi|fuel=Benzinării|recycling=Puncte de reciclare|toilets=Toalete|pharmacy=Farmacii|bank=Bănci|post_box=Cutii poștale|drinking_water=Apă potabilă|kindergarten=Grădinițe|grave_yard=Cimitire|atm=Bancomate|hunting_stand=Observatoare de vânătoare|bar=Baruri|charging_station=Stații de încărcare|waste_disposal=Containere de gunoi|vending_machine=Automate|fountain=Fântâni arteziene|hospital=Spitale|pub=Puburi|police=Poliție|post_office=Oficii poștale|library=Biblioteci|community_centre=Centre comunitare|doctors=Cabinete medicale|clinic=Clinici|townhall=Primării|fire_station=Pompieri|bicycle_rental=Închirieri de biciclete|car_wash=Spălătorii auto|dentist=Stomatologi|parking_entrance=Intrări în parcare|motorcycle_parking=Parcări moto|social_facility=Servicii sociale|water_point=Puncte de apă|clock=Ceasuri|theatre=Teatre|cinema=Cinematografe|marketplace=Piețe|university=Universități|college=Colegii|taxi=Stații de taxi|bus_station=Autogări|veterinary=Cabinete veterinare|convenience=Magazine de cartier|supermarket=Supermarketuri|clothes=Haine|hairdresser=Frizerii și coafor|bakery=Brutării|car_repair=Service auto|car=Mașini|beauty=Saloane de înfrumusețare|hardware=Fierării|mobile_phone=Telefonie mobilă|butcher=Măcelării|furniture=Mobilă|kiosk=Chioșcuri|alcohol=Băuturi|shoes=Încălțăminte|florist=Florării|electronics=Electronice|doityourself=Bricolaj|car_parts=Piese auto|optician=Optică|jewelry=Bijuterii|gift=Cadouri|books=Librării|bicycle=Biciclete|variety_store=Magazine mixte|department_store=Magazine universale|greengrocer=Legume și fructe|travel_agency=Agenții de turism|laundry=Spălătorii|pet=Animale de companie|sports=Articole sportive|stationery=Papetărie|toys=Jucării|cosmetics=Cosmetice|chemist=Drogherii|tobacco=Tutun|yes=Nespecificat|information=Informații turistice|hotel=Hoteluri|artwork=Opere de artă|attraction=Atracții|viewpoint=Puncte de belvedere|picnic_site=Locuri de picnic|guest_house=Pensiuni|camp_site=Campinguri|camp_pitch=Locuri de cort|museum=Muzee|apartment=Apartamente|hostel=Hosteluri|chalet=Cabane|motel=Moteluri|caravan_site=Locuri pentru rulote|alpine_hut=Refugii montane|wilderness_hut=Cabane izolate|gallery=Galerii|theme_park=Parcuri de distracții|zoo=Grădini zoologice|aquarium=Acvarii|tree=Copaci|water=Ape|wood=Păduri|scrub=Tufărișuri|wetland=Zone umede|grassland=Pajiști|peak=Vârfuri de munte|tree_row=Șiruri de copaci|coastline=Linii de coastă|cliff=Faleze și stânci|bare_rock=Stâncă goală|sand=Nisip|spring=Izvoare|stream=Pâraie|heath=Landă|scree=Grohotiș|beach=Plaje|rock=Stânci|shrub=Arbuști|saddle=Șei montane|cave_entrance=Intrări în peșteri|glacier=Ghețari|volcano=Vulcani|bay=Golfuri|memorial=Monumente comemorative|wayside_cross=Troițe|archaeological_site=Situri arheologice|wayside_shrine=Altare de drum|ruins=Ruine|monument=Monumente|castle=Castele|boundary_stone=Borne de hotar|manor=Conace|milestone=Borne kilometrice|church=Biserici|tomb=Morminte|city_gate=Porți de cetate|fort=Forturi|cannon=Tunuri|ship=Nave|lighthouse=Faruri|mine=Mine|building=Clădiri istorice|citywalls=Ziduri de cetate|house=Case|residential=Clădiri de locuit|detached=Case individuale|garage=Garaje|apartments=Blocuri|shed=Șoproane|hut=Colibe|industrial=Clădiri industriale|commercial=Clădiri comerciale|retail=Spații comerciale|semidetached_house=Case cuplate|terrace=Case înșiruite|roof=Acoperișuri|garages=Șiruri de garaje|farm_auxiliary=Anexe agricole|barn=Hambare|service=Clădiri tehnice|warehouse=Depozite|office=Birouri|construction=În construcție|greenhouse=Sere';
const datelive_tagN=v=>{const m=('|'+datelive_TAG+'|').split('|'+v+'=')[1];return m?m.split('|')[0]:v.replace(/_/g,' ')};
const datelive_tag={lic:'© contribuitorii OpenStreetMap (ODbL), taginfo'};
const datelive_wiki=(k,v)=>'https://wiki.openstreetmap.org/wiki/Tag:'+encodeURIComponent(k)+'%3D'+encodeURIComponent(v);
const datelive_tcount=(k,v,c,i)=>Object.assign({t:(i?i+'. ':'')+datelive_tagN(v)+': '+datelive_f(c,0),s:k+'='+v,href:datelive_wiki(k,v),hrefText:'📖 Ce înseamnă (wiki OSM)'},datelive_tag);
function datelive_osm(id,n,key){return{id,n,load:async()=>{const j=await datelive_get('https://taginfo.openstreetmap.org/api/4/key/values?key='+key+'&sortname=count&sortorder=desc&page=1&rp=31',36e5),l=j.data.filter(a=>!/[;:]/.test(a.value)&&a.value!=='no').slice(0,30);
 return{note:datelive_bars('Pe harta lumii, după număr (cheia '+key+')',l.slice(0,15).map(a=>[datelive_tagN(a.value),a.count]),{d:0}),items:l.map((a,i)=>datelive_tcount(key,a.value,a.count,i+1))}}}}
const datelive_osmfind={id:'cauta',n:'🔎 Caută un tip de obiect',ph:'ex.: fountain, castle, amenity=bench (în engleză)',load:async({q})=>{
 const T='https://taginfo.openstreetmap.org/api/4/',keys=/^(amenity|shop|tourism|leisure|natural|historic|man_made|highway|building|landuse|waterway|craft|office|sport|power|emergency|railway|aeroway|military|boundary|place|barrier)$/;
 if(!q)return{items:[datelive_tcount('amenity','bench',(await datelive_get(T+'tag/stats?key=amenity&value=bench',36e5)).data[0].count),datelive_tcount('natural','tree',(await datelive_get(T+'tag/stats?key=natural&value=tree',36e5)).data[0].count),datelive_tcount('man_made','lighthouse',(await datelive_get(T+'tag/stats?key=man_made&value=lighthouse',36e5)).data[0].count)],note:'Scrie un cuvânt în engleză (sau cheie=valoare) ca să afli câte obiecte de acel fel sunt cartografiate în lume.'};
 const m=/^\s*([\w:]+)\s*=\s*([\w-]+)\s*$/.exec(q);
 if(m){const j=await datelive_get(T+'tag/stats?key='+encodeURIComponent(m[1])+'&value='+encodeURIComponent(m[2]),36e5),c=j.data[0].count;return{items:c?[datelive_tcount(m[1],m[2],c)]:[]}}
 const j=await datelive_get(T+'search/by_value?query='+encodeURIComponent(q.trim().replace(/\s+/g,'_'))+'&sortname=count_all&sortorder=desc&page=1&rp=200',36e5);
 return{items:j.data.filter(a=>keys.test(a.key)).slice(0,30).map(a=>datelive_tcount(a.key,a.value,a.count_all))}}};

/* ---------- rubrica ---------- */
function mod_datelive(){start();datelive_css();
 const sub=(id,n,load)=>({id,n,load});
 panel('📊 Date în direct',hub({key:'ubq_datelive',
 intro:'Cifre actuale din date deschise, cu grafice. Sursa și licența sunt scrise pe fiecare fișă; apasă o fișă pentru detalii.',
 cats:[
  {id:'curent',ic:'⚡',n:'Electricitate',subs:[sub('ro','🇷🇴 România: producția',datelive_elRO),sub('consum','🇷🇴 Consum, import, export',datelive_elUse),sub('pret','💶 Prețul curentului și gazului',datelive_prices),sub('eu','🇪🇺 Regenerabile pe țări',datelive_eu),
   {id:'gb',n:'🇬🇧 Marea Britanie acum',ph:'Cod poștal britanic (ex.: SW1A)',load:datelive_gb},sub('fr','🇫🇷 Franța acum',datelive_fr),sub('de','🇩🇪 Germania acum',datelive_de),sub('be','🇧🇪 Belgia acum',datelive_be),sub('hz','〰 Frecvența rețelei',datelive_hz)]},
  {id:'clima',ic:'🌡',n:'Climă și CO₂',subs:[sub('co2','🫧 CO₂ în atmosferă',datelive_co2),sub('gaze','🧪 Metan și alte gaze',datelive_gases),sub('temp','🌍 Temperatura planetei',datelive_temp),sub('aici','📍 Încălzirea în zona ta',datelive_near),sub('gheata','🧊 Gheața de pe mări',datelive_ice)]},
  {id:'fotbal',ic:'⚽',n:'Fotbal',subs:[datelive_ro,datelive_league('ucl','🏆 Liga Campionilor','ucl',1),datelive_league('uel','🥈 Europa League','uel{y}',1),datelive_league('uecl','🥉 Conference League','uecl{y}',1),datelive_league('pl','🏴 Premier League','pl',1),datelive_league('bl1','🇩🇪 Bundesliga','bl1',1),datelive_league('bl2','🇩🇪 Bundesliga 2','bl2',1),datelive_league('ere','🇳🇱 Eredivisie','ere',1),datelive_league('dfb','🇩🇪 Cupa Germaniei','dfb',0),datelive_league('ffb','👩 Bundesliga feminină','ffb1',1),datelive_wm]},
  {id:'sport',ic:'🏅',n:'Alte sporturi',subs:[...datelive_chess,datelive_darts,datelive_del,datelive_chl]},
  {id:'oameni',ic:'👥',n:'Populație',subs:[datelive_ts(datelive_DEMO[0]),datelive_births,...datelive_DEMO.slice(1).map(datelive_ts)]},
  {id:'eco',ic:'📈',n:'Economie',subs:datelive_ECO.map(datelive_ts)},
  {id:'net',ic:'🌐',n:'Internet',subs:[...datelive_NET,datelive_wkstats,datelive_wkviews,datelive_wktop]},
  {id:'osm',ic:'🗺',n:'OpenStreetMap',subs:[datelive_osm('dotari','🚰 Dotări','amenity'),datelive_osm('magazine','🏪 Magazine','shop'),datelive_osm('turism','🏕 Turism','tourism'),datelive_osm('natura','🌳 Natură','natural'),datelive_osm('istorie','🏛 Istorie','historic'),datelive_osm('cladiri','🏘 Clădiri','building'),datelive_osmfind]}],
 foot:[hub_link('Eurostat','https://ec.europa.eu/eurostat/help/copyright-notice',''),hub_link('NOAA GML','https://gml.noaa.gov/ccgg/trends/',''),hub_link('NOAA NCEI','https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/',''),hub_link('Carbon Intensity (CC BY 4.0)','https://carbonintensity.org.uk/',''),hub_link('ODRÉ (Licence Ouverte)','https://odre.opendatasoft.com/explore/dataset/eco2mix-national-tr/',''),hub_link('Elia (CC BY 4.0)','https://opendata.elia.be/pages/licence/',''),hub_link('SMARD (CC BY 4.0)','https://www.smard.de/en/datennutzung',''),hub_link('OpenLigaDB (ODbL)','https://www.openligadb.de/',''),hub_link('Lichess','https://lichess.org/terms-of-service',''),hub_link('Wikimedia','https://wikimediafoundation.org/policies/terms-of-use/',''),hub_link('OpenStreetMap (ODbL)','https://www.openstreetmap.org/copyright','')]}))}
