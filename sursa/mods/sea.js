/* 🌊 Starea mării și maree (Open-Meteo Marine, CC BY 4.0) */
const sea_PLACES=[['Sulina',45.16,29.75],['Sf. Gheorghe',44.89,29.62],['Mamaia',44.25,28.64],['Constanța',44.17,28.67],['Eforie',44.05,28.66],['Mangalia',43.81,28.60],['Vama Veche',43.75,28.59]];
const sea_URL=(la,lo)=>`https://marine-api.open-meteo.com/v1/marine?latitude=${la}&longitude=${lo}&current=wave_height,wave_direction,wave_period,sea_surface_temperature&hourly=wave_height,sea_level_height_msl&forecast_days=3&timezone=auto&cell_selection=sea`;
function mod_sea(){start();
 const first=hereCam(),head=el('h3'),out=el('div',{role:'status'}),found=el('div',{className:'bar'});
 const q=el('input',{type:'search',placeholder:'Caută o localitate de pe litoral…'});
 const link=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
 const num=(v,u,d=1)=>Number.isFinite(v)?v.toLocaleString('ro',{maximumFractionDigits:d,minimumFractionDigits:d})+' '+u:'—';
 const when=t=>`${t.slice(8,10)}.${t.slice(5,7)} ${t.slice(11,16)}`;
 const DIR=['N','NE','E','SE','S','SV','V','NV'];
 const state=h=>h<0.1?'mare calmă':h<0.5?'mare liniștită':h<1.25?'mare puțin agitată':h<2.5?'mare agitată':h<4?'mare foarte agitată':'furtună puternică';
 let seq=0,dot;
 const noSea=()=>out.replaceChildren(P('🏞 Nu există date marine pentru acest loc: pare a fi departe de mare. Alege o localitate de pe litoral (butoanele de mai sus) sau caută alta.'));
 const show=async(n,la,lo)=>{const my=++seq,alive=()=>my===seq&&out.isConnected;
  head.textContent=n;out.replaceChildren(P('Încarc starea mării…'));found.replaceChildren();
  dot?.remove();if(map){dot=L.circleMarker([la,lo],{radius:9,color:'#0284c7'}).bindTooltip(el('span',{textContent:n})).addTo(xL);map.setView([la,lo],8)}
  try{const j=await getJSON(sea_URL((+la).toFixed(3),(+lo).toFixed(3)));if(!alive())return;
   const c=j.current,h=j.hourly||{},t=Array.isArray(h.time)?h.time:[];
   if(!Number.isFinite(c.wave_height)&&!Number.isFinite(c.sea_surface_temperature))return noSea();
   const far=Number.isFinite(j.latitude)&&Number.isFinite(j.longitude)?km([+la,+lo],[j.latitude,j.longitude]):0;
   const now=String(c.time||'').slice(0,13),from=Math.max(0,t.findIndex(x=>String(x).slice(0,13)>=now));
   const rows=[P(Number.isFinite(c.wave_height)?`Acum: ${state(c.wave_height)}, valuri ${num(c.wave_height,'m')}`+(Number.isFinite(c.wave_direction)?` dinspre ${DIR[Math.round(c.wave_direction/45)%8]}`:'')+(Number.isFinite(c.wave_period)?`, perioadă ${num(c.wave_period,'s')}`:''):'Înălțimea valurilor nu este disponibilă.'),
    P(`🌡 Temperatura apei: ${num(c.sea_surface_temperature,'°C')}`)];
   if(far>25)rows.push(P(`⚠ Datele sunt din cel mai apropiat punct de mare al modelului, la circa ${Math.round(far)} km de locul ales.`));
   const waves=t.map((x,k)=>[String(x),h.wave_height?.[k]]).slice(from).filter((x,k)=>k%6===0&&Number.isFinite(x[1])).slice(0,9);
   if(waves.length)rows.push(el('h4',{textContent:'Valuri în următoarele zile (ora locală)'}),el('ul',{},...waves.map(([x,v])=>el('li',{textContent:`${when(x)}: ${num(v,'m')}`}))));
   const lv=h.sea_level_height_msl;rows.push(el('h4',{textContent:'Nivelul mării și maree'}));
   if(Array.isArray(lv)&&Number.isFinite(lv[from])){const ex=[];
    for(let k=Math.max(1,from);k<t.length-1;k++){const a=lv[k-1],b=lv[k],d=lv[k+1];if(![a,b,d].every(Number.isFinite))continue;
     if(b>a&&b>=d)ex.push(`▲ maxim ${when(t[k])}: ${num(b,'m',2)}`);else if(b<a&&b<=d)ex.push(`▼ minim ${when(t[k])}: ${num(b,'m',2)}`)}
    rows.push(P(`Acum: ${num(lv[from],'m',2)} față de nivelul mediu al mării (estimare de model).`));
    if(ex.length)rows.push(el('ul',{},...ex.slice(0,8).map(x=>el('li',{textContent:x}))));
    rows.push(P('Valorile includ și efectul vremii, nu doar mareea astronomică. La Marea Neagră mareea este foarte mică, iar vântul și presiunea contează de obicei mai mult.'))}
   else rows.push(P('Nivelul mării nu este disponibil pentru acest punct.'));
   out.replaceChildren(...rows)}
  catch(e){if(!alive())return;if(e?.message==='400')return noSea();
   out.replaceChildren(P('Nu am putut încărca datele marine (rețea sau sursă indisponibilă).'),B('Încearcă din nou',()=>show(n,la,lo)))}};
 const search=async()=>{const s=q.value.trim();if(!s)return;found.replaceChildren(P('Caut…'));
  try{const j=await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=5&language=ro&name='+encodeURIComponent(s)),l=(Array.isArray(j?.results)?j.results:[]).filter(r=>Number.isFinite(r.latitude)&&Number.isFinite(r.longitude));
   if(!found.isConnected)return;
   found.replaceChildren(...(l.length?l.map(r=>{const n=[r.name,r.admin1,r.country].filter(Boolean).join(', ');return B(n,()=>show(n,r.latitude,r.longitude))}):[P('Nu am găsit localitatea.')]))}
  catch{found.replaceChildren(P('Căutarea nu a reușit. Încearcă din nou.'))}};
 q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();search()}};
 panel('🌊 Starea mării și maree',
  P('⚠ NU folosiți aceste date pentru navigație sau pentru decizii de siguranță. Sunt estimări de model, cu precizie limitată lângă coastă. Respectați steagurile salvamarilor și avertizările oficiale.'),
  el('div',{className:'bar exp'},...sea_PLACES.map(([n,la,lo])=>B(n,()=>show(n,la,lo)))),
  el('div',{className:'bar'},q,B('🔎 Caută',search)),found,head,out,
  el('p',{},link('Date: Open-Meteo.com','https://open-meteo.com/'),' ',link('Licență CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'),' ',link('Modele și furnizori (DWD, ECMWF, Météo-France, Copernicus, NOAA)','https://open-meteo.com/en/licence')),
  el('small',{textContent:'Valorile sunt rotunjite, iar maximele și minimele sunt calculate în aplicație din datele orare.'}));
 if(first&&Number.isFinite(+first.la)&&Number.isFinite(+first.lo))show(first.n||'Locul selectat',+first.la,+first.lo);else show('Constanța',44.17,28.67)}
