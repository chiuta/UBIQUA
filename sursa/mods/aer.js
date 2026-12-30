/* AER SPDX-License-Identifier: Apache-2.0 */
function aer_loc(st,cb){
 let loc={la:44.4268,lo:26.1025,n:'București'};const unde=el('div',{className:'bar'});const muta=(la,lo,n)=>{loc={la,lo,n};hartaMut(la,lo,13);cb(loc)};
 unde.append(B('📍 Poziția mea',()=>{st.textContent='Citesc poziția…';navigator.geolocation?.getCurrentPosition(g=>muta(g.coords.latitude,g.coords.longitude,'tine'),()=>{st.textContent='Nu am primit poziția.'},{timeout:15000})}),B('🗺 Centrul hărții',()=>{if(map){const c=map.getCenter().wrap();muta(c.lat,c.lng,'centrul hărții')}}),B('🏙 București',()=>muta(44.4268,26.1025,'București')));
 return {unde,get:()=>loc};
}
const aer_km=(l,a,b)=>{const r=Math.PI/180;return 12742*Math.asin(Math.sqrt(Math.sin((a-l.la)*r/2)**2+Math.cos(l.la*r)*Math.cos(a*r)*Math.sin((b-l.lo)*r/2)**2))};
const aer_d=d=>d<1?Math.round(d*1000)+' m':d.toFixed(1)+' km';
const aer_json=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return r.json()};
const aer_link=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
function mod_aer(){
 let cerere=0;const st=P('Apasă un buton de loc.'),lista=el('div');
 const nivel=v=>v<=20?'bun':v<=40?'acceptabil':v<=60?'moderat':v<=80?'slab':v<=100?'foarte slab':'extrem de slab';
 async function arata(loc){const my=++cerere;st.textContent='Caut…';lista.replaceChildren();
  try{const j=await aer_json(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${loc.la.toFixed(3)}&longitude=${loc.lo.toFixed(3)}&current=european_aqi,pm2_5,pm10,nitrogen_dioxide,ozone&hourly=european_aqi&forecast_hours=24&timezone=auto`);if(my!==cerere)return;
   const c=j.current,h=j.hourly.european_aqi.filter(v=>v!=null),max=Math.max(...h);
   st.textContent=c.european_aqi==null?'Fără date pentru acest loc.':`Lângă ${loc.n}: indice european ${c.european_aqi} (${nivel(c.european_aqi)}). Vârf în următoarele 24 de ore: ${max} (${nivel(max)}).`;
   lista.replaceChildren(...[['PM2,5',c.pm2_5],['PM10',c.pm10],['Dioxid de azot',c.nitrogen_dioxide],['Ozon',c.ozone]].map(([n,v])=>P(`${n}: ${v??'–'} µg/m³`)));
  }catch{if(my===cerere)st.textContent='Calitatea aerului nu s-a putut încărca.'}}
 const loc=aer_loc(st,arata);
 start();panel('💨 AERUL · calitatea aerului',el('div',{className:'bar'},el('a',{href:'https://aerul.fediverse.ro/',target:'_blank',rel:'noopener',textContent:'↗ AERUL ca aplicație separată, în 45 de limbi'})),loc.unde,st,lista,P('Sursa: Open-Meteo, pe baza CAMS ENSEMBLE (CC BY 4.0). Sunt valori de model pe o zonă largă, nu măsurători de pe strada ta.'));
}
