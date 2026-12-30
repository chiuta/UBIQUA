/* RACOARE SPDX-License-Identifier: Apache-2.0 */
function racoare_loc(st,cb){
 let loc={la:44.4268,lo:26.1025,n:'București'};const unde=el('div',{className:'bar'});const muta=(la,lo,n)=>{loc={la,lo,n};hartaMut(la,lo,13);cb(loc)};
 unde.append(B('📍 Poziția mea',()=>{st.textContent='Citesc poziția…';navigator.geolocation?.getCurrentPosition(g=>muta(g.coords.latitude,g.coords.longitude,'tine'),()=>{st.textContent='Nu am primit poziția.'},{timeout:15000})}),B('🗺 Centrul hărții',()=>{if(map){const c=map.getCenter().wrap();muta(c.lat,c.lng,'centrul hărții')}}),B('🏙 București',()=>muta(44.4268,26.1025,'București')));
 return {unde,get:()=>loc};
}
const racoare_km=(l,a,b)=>{const r=Math.PI/180;return 12742*Math.asin(Math.sqrt(Math.sin((a-l.la)*r/2)**2+Math.cos(l.la*r)*Math.cos(a*r)*Math.sin((b-l.lo)*r/2)**2))};
const racoare_d=d=>d<1?Math.round(d*1000)+' m':d.toFixed(1)+' km';
const racoare_json=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return r.json()};
const racoare_link=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
function mod_racoare(){
 let cerere=0;const st=P('Apasă un buton de loc: arăt cât de cald este și unde găsești apă și parcuri.'),lista=el('div');
 const puncte=async(id,loc)=>{const baza=`https://chiuta.ro/vatra-date/${id}/`,ix=await racoare_json(baza+'index.json'),f=Object.entries(ix.files||{}).filter(([,x])=>x.b&&loc.la>=x.b[0]-.1&&loc.la<=x.b[2]+.1&&loc.lo>=x.b[1]-.15&&loc.lo<=x.b[3]+.15).slice(0,6);
  return (await Promise.all(f.map(([c])=>racoare_json(baza+c+'.json').then(j=>j.p,()=>[])))).flat().map(r=>({la:r[0],lo:r[1],n:String(r[3]||''),d:racoare_km(loc,r[0],r[1])})).filter(x=>x.d<=3).sort((a,b)=>a.d-b.d).slice(0,6)};
 async function arata(loc){const my=++cerere;st.textContent='Caut…';lista.replaceChildren();xL?.clearLayers();
  const [t,apa,parc]=await Promise.allSettled([racoare_json(`https://api.open-meteo.com/v1/forecast?latitude=${loc.la.toFixed(3)}&longitude=${loc.lo.toFixed(3)}&current=temperature_2m,apparent_temperature&daily=apparent_temperature_max&forecast_days=1&timezone=auto`),puncte('cismeaua',loc),puncte('plamanul',loc)]);if(my!==cerere)return;
  st.textContent=t.status==='fulfilled'?`Lângă ${loc.n}: ${t.value.current.temperature_2m} °C, se simt ${t.value.current.apparent_temperature} °C; maxima resimțită azi ${t.value.daily.apparent_temperature_max[0]} °C.`:'Vremea nu este disponibilă.';
  const toate=[];for(const [r,ic,titlu,col] of [[apa,'🚰','Apă de băut','#0277bd'],[parc,'🌳','Parcuri','#2b9348']]){const l=r.status==='fulfilled'?r.value:[];
   lista.append(el('h4',{textContent:`${ic} ${titlu}`}),...(l.length?l.map(x=>el('article',{},el('b',{textContent:`${x.n||titlu} · ${racoare_d(x.d)}`}),el('div',{className:'bar'},racoare_link('🧭 Traseu',`https://www.openstreetmap.org/directions?to=${x.la}%2C${x.lo}`)))):[P(r.status==='fulfilled'?'Nimic în date la 3 km.':'Datele nu s-au putut încărca.')]));
   for(const x of l){toate.push([x.la,x.lo]);if(map&&xL)L.circleMarker([x.la,x.lo],{radius:7,color:col,fillOpacity:.8}).bindTooltip(el('span',{textContent:`${ic} ${x.n||titlu}`})).addTo(xL)}}
  if(map&&toate.length)map.fitBounds([[loc.la,loc.lo],...toate],{maxZoom:16});}
 const loc=racoare_loc(st,arata);
 start();panel('🌿 RĂCOAREA · apă și verdeață pe caniculă',el('div',{className:'bar'},el('a',{href:'https://racoarea.fediverse.ro/',target:'_blank',rel:'noopener',textContent:'↗ RĂCOAREA ca aplicație separată, în 45 de limbi'})),loc.unde,st,lista,P('Vreme: Open-Meteo (CC BY 4.0). Apă și parcuri: © colaboratorii OpenStreetMap (ODbL), prin VATRA. Nu avem date despre umbră sau copaci. La semne de insolație sună la 112.'));
}
