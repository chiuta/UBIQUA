/* ===== Polen și UV (Open-Meteo / CAMS) ===== */
const health_POL=[['alder_pollen','Arin'],['birch_pollen','Mesteacăn'],['grass_pollen','Graminee'],['mugwort_pollen','Pelin'],['olive_pollen','Măslin'],['ragweed_pollen','Ambrozie']];
/* treptele indicelui UV folosite de OMS; indicele se rotunjește la întreg */
const health_uvName=v=>{const r=Math.round(v);return r<=2?'scăzut':r<=5?'moderat':r<=7?'ridicat':r<=10?'foarte ridicat':'extrem'};
const health_num=v=>v.toLocaleString('ro',{maximumFractionDigits:1});
function health_peak(h,key,idx){let best=null;const a=h[key];if(Array.isArray(a))for(const k of idx)if(Number.isFinite(a[k])&&(!best||a[k]>best.v))best={v:a[k],t:String(h.time[k]).slice(11,16)};return best}
function mod_health(){start();const i=hereCam();
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const box=el('div',{'aria-live':'polite'}),again=B('🔄 Reîncarcă',()=>load());
 panel('🌼 Polen și UV',P(i?`${i.n}${i.c?' · '+i.c:''}. Alege alt loc din catalog sau de pe hartă și apasă din nou butonul modulului.`:'Niciun loc ales.'),el('div',{className:'bar'},again),box,
  P('Valorile sunt estimări din modele atmosferice, nu măsurători din locul acesta. Au rol informativ și nu sunt sfaturi medicale.'),
  el('div',{className:'bar exp'},link('Date: Open-Meteo (CC BY 4.0)','https://open-meteo.com/'),link('Model: CAMS ENSEMBLE, Copernicus','https://atmosphere.copernicus.eu/')));
 const load=async()=>{if(!i||!Number.isFinite(i.la)||!Number.isFinite(i.lo)||(!i.la&&!i.lo)){box.replaceChildren(P('Locul ales nu are coordonate. Alege alt loc.'));return}
  again.disabled=true;box.replaceChildren(P('Încarc prognoza…'));
  try{const j=await getJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${i.la}&longitude=${i.lo}&current=uv_index&hourly=uv_index,uv_index_clear_sky,${health_POL.map(p=>p[0]).join(',')}&forecast_days=4&timezone=auto`);
   if(!box.isConnected)return;const h=j.hourly;if(!h||!Array.isArray(h.time)||!h.time.length){box.replaceChildren(P('Sursa nu a trimis nicio prognoză pentru acest loc.'));return}
   const days=new Map();h.time.forEach((t,k)=>{const d=String(t).slice(0,10);if(!days.has(d))days.set(d,[]);days.get(d).push(k)});
   const label=d=>new Date(d+'T12:00').toLocaleDateString('ro',{weekday:'long',day:'numeric',month:'long'});
   const list=f=>el('ul',{},...[...days].map(([d,idx])=>el('li',{textContent:`${label(d)}: ${f(idx)}`})));
   const now=j.current?.uv_index,hasUV=!!health_peak(h,'uv_index',h.time.keys()),hasPol=health_POL.some(([k])=>health_peak(h,k,h.time.keys()));
   const out=[el('h3',{textContent:'☀️ Indice UV'})];
   if(Number.isFinite(now))out.push(P(`Acum: ${health_num(now)} (${health_uvName(now)}).`));
   if(hasUV)out.push(P('Maximul zilei, la ora locală a locului:'),list(idx=>{const u=health_peak(h,'uv_index',idx),c=health_peak(h,'uv_index_clear_sky',idx);return u?`${health_num(u.v)} (${health_uvName(u.v)}), în jur de ${u.t}${c?` · cu cer senin: ${health_num(c.v)}`:''}`:'fără date'}));
   else out.push(P('Nu există date UV pentru acest loc.'));
   out.push(P('Trepte OMS: 0–2 scăzut, 3–5 moderat, 6–7 ridicat, 8–10 foarte ridicat, 11+ extrem. De la 3 în sus, OMS recomandă protecție față de soare. Zăpada, apa și altitudinea pot crește expunerea.'),
    el('h3',{textContent:'🌿 Polen'}),P('Prognoza de polen există numai pentru Europa, în sezonul de polenizare.'));
   if(hasPol)out.push(P('Maximul orar al fiecărei zile, în granule pe m³ de aer:'),list(idx=>{const got=health_POL.map(([k,n])=>[n,health_peak(h,k,idx)]).filter(x=>x[1]);if(!got.length)return'fără date';const up=got.filter(x=>x[1].v>0).sort((a,b)=>b[1].v-a[1].v);return up.length?up.map(x=>`${x[0]} ${health_num(x[1].v)}`).join(' · '):'modelul indică zero pentru speciile cu date'}),
    P('Pragurile la care apar simptome diferă de la o specie și de la o persoană la alta, așa că aici nu se dau calificative. Pentru întrebări despre sănătate, adresează-te unui medic sau farmacist.'));
   else out.push(P('Nu există date de polen pentru acest loc și acest interval: locul poate fi în afara Europei sau în afara sezonului.'));
   box.replaceChildren(...out)}
  catch{if(box.isConnected)box.replaceChildren(P('Nu am putut încărca prognoza (rețea sau sursă indisponibilă). Apasă „Reîncarcă”.'))}
  finally{again.disabled=false}};
 load()}
