/* Aerul în jur: particule măsurate de senzorii puși de voluntari în proiectul Sensor.Community */
function mod_air(){start();
 let i=placeNow(),seq=0,ab=null,marks=[];
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 /* valorile-ghid OMS 2021 pentru media pe 24 de ore, în µg/m³ */
 const LIM={p25:15,p10:45},nr=v=>v.toLocaleString('ro',{maximumFractionDigits:v<10?1:0});
 const where=P(''),st=P(''),box=el('div'),list=el('div'),maplink=el('div',{className:'bar exp'});st.setAttribute('role','status');
 const color=v=>v<=15?'#16a34a':v<=35?'#d97706':v<=75?'#dc2626':'#7e22ce';
 const med=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y),n=s.length;return!n?null:n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};
 const parse=data=>{const by=new Map();
  for(const m of data){const id=m?.sensor?.id,L_=m?.location;if(id==null||!L_||+L_.indoor===1)continue;const v={};
   for(const x of m.sensordatavalues||[]){const f=parseFloat(x?.value);if((x?.value_type==='P1'||x?.value_type==='P2')&&f>=0&&f<1000)v[x.value_type]=f}
   if(v.P1==null&&v.P2==null)continue;const t=Date.parse(String(m.timestamp).replace(' ','T')+'Z'),o=by.get(id),la=parseFloat(L_.latitude),lo=parseFloat(L_.longitude);
   if(Number.isFinite(la)&&Number.isFinite(lo)&&(!o||t>o.t))by.set(id,{id,t,la,lo,p10:v.P1??null,p25:v.P2??null,d:km([i.la,i.lo],[la,lo])})}
  return[...by.values()].sort((a,b)=>a.d-b.d)};
 const fetchIn=async(r,signal)=>{const res=await fetch(`https://data.sensor.community/airrohr/v1/filter/area=${(+i.la).toFixed(2)},${(+i.lo).toFixed(2)},${r}`,{signal});
  if(!res.ok)throw Error(res.status);const d=await res.json();if(!Array.isArray(d))throw Error('format');return parse(d)};
 const value=(name,v,lim)=>{const d=el('div',{},el('div',{textContent:name}),el('b',{textContent:v==null?'—':nr(v)+' µg/m³'}),el('small',{textContent:v==null?'':v<=lim?'sub valoarea-ghid OMS':v<lim*1.5?'puțin peste valoarea-ghid OMS':'de '+nr(v/lim)+' ori peste valoarea-ghid OMS'}));
  d.style.cssText='flex:1 1 140px;padding:10px;border:1px solid #8884;border-left:6px solid '+(v==null?'#8884':color(name==='PM2,5'?v:v/3))+';border-radius:10px';d.querySelector('b').style.cssText='display:block;font-size:1.6em';return d};
 const load=async()=>{const n=++seq;ab?.abort();const ctl=ab=new AbortController();const tm=setTimeout(()=>ctl.abort(),25000);
  marks.forEach(m=>m.remove());marks=[];box.replaceChildren();list.replaceChildren();
  where.textContent=`${i.n}${i.c?' · '+i.c:''}`;st.textContent='Caut senzori în apropiere…';
  maplink.replaceChildren(link('🗺 Harta Sensor.Community',`https://maps.sensor.community/#12/${(+i.la).toFixed(3)}/${(+i.lo).toFixed(3)}`),link('🔧 Construiește un senzor','https://sensor.community/'));
  try{let r=5,s=await fetchIn(r,ctl.signal);
   if(s.length<3){if(n!==seq)return;r=25;st.textContent='Puțini senzori aproape; caut pe 25 km…';s=await fetchIn(r,ctl.signal)}
   if(n!==seq||!list.isConnected)return;
   if(!s.length){st.textContent=`Niciun senzor exterior activ pe o rază de ${r} km. Poți vedea harta mondială sau poți pune un senzor.`;return}
   const p25=med(s.map(x=>x.p25)),p10=med(s.map(x=>x.p10));
   st.textContent=`Valoarea mediană a ${s.length===1?'unui senzor':s.length+' senzori'} exteriori pe o rază de ${r} km, măsurată în ultimele minute:`;
   const row=el('div',{},value('PM2,5',p25,LIM.p25),value('PM10',p10,LIM.p10));row.style.cssText='display:flex;flex-wrap:wrap;gap:8px';box.replaceChildren(row);
   list.replaceChildren(el('h3',{textContent:'Senzori, cei mai apropiați primii'}),el('ul',{},...s.slice(0,15).map(x=>el('li',{textContent:`${kmText(x.d)} · PM2,5: ${x.p25==null?'—':nr(x.p25)} · PM10: ${x.p10==null?'—':nr(x.p10)} · ora ${Number.isFinite(x.t)?new Date(x.t).toLocaleTimeString('ro',{hour:'2-digit',minute:'2-digit'}):'—'}`}))));
   if(map){for(const x of s.slice(0,200)){const v=x.p25??x.p10/3;marks.push(L.circleMarker([x.la,x.lo],{radius:7,color:color(v),fillOpacity:.6}).bindTooltip(`PM2,5: ${x.p25==null?'—':nr(x.p25)} · PM10: ${x.p10==null?'—':nr(x.p10)}`).addTo(xL))}map.setView([i.la,i.lo],r===5?13:11)}
  }catch(e){if(n!==seq||!list.isConnected)return;st.textContent='Nu am putut citi senzorii (rețea sau server ocupat). Deschide harta Sensor.Community de mai jos.'}
  finally{clearTimeout(tm)}};
 const at=(la,lo,name)=>{i={la,lo,n:name,c:''};load()};
 onStop(()=>{seq++;ab?.abort()});
 panel('💨 Aerul în jur',P('Particule din aer (PM2,5 și PM10) măsurate acum de senzorii puși de voluntari lângă locul ales.'),where,
  el('div',{className:'bar exp'},B('📍 Poziția mea',()=>whereAmI().then(p=>{if(p&&list.isConnected)at(p.la,p.lo,p.n)})),...(map?[B('🗺 Caută în centrul hărții',()=>{const c=map.getCenter().wrap();at(c.lat,c.lng,`Centrul hărții (${c.lat.toFixed(2)}, ${c.lng.toFixed(2)})`)})]:[]),B('↻ Reîncarcă',load)),
  st,box,list,maplink,
  el('small',{textContent:'Date: Sensor.Community (licență DbCL 1.0). Sunt valori de moment de la senzori ieftini, nu medii pe 24 de ore și nu măsurători oficiale; în ceață sau umiditate mare pot arăta prea mult. Spre server pleacă poziția rotunjită la circa 1 km.'}));
 load()}
