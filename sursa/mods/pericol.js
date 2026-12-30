/* PERICOL SPDX-License-Identifier: Apache-2.0 */
function pericol_loc(st,cb){
 let loc={la:44.4268,lo:26.1025,n:'București'};const unde=el('div',{className:'bar'});const muta=(la,lo,n)=>{loc={la,lo,n};hartaMut(la,lo,13);cb(loc)};
 unde.append(B('📍 Poziția mea',()=>{st.textContent='Citesc poziția…';navigator.geolocation?.getCurrentPosition(g=>muta(g.coords.latitude,g.coords.longitude,'tine'),()=>{st.textContent='Nu am primit poziția.'},{timeout:15000})}),B('🗺 Centrul hărții',()=>{if(map){const c=map.getCenter().wrap();muta(c.lat,c.lng,'centrul hărții')}}),B('🏙 București',()=>muta(44.4268,26.1025,'București')));
 return {unde,get:()=>loc};
}
const pericol_km=(l,a,b)=>{const r=Math.PI/180;return 12742*Math.asin(Math.sqrt(Math.sin((a-l.la)*r/2)**2+Math.cos(l.la*r)*Math.cos(a*r)*Math.sin((b-l.lo)*r/2)**2))};
const pericol_d=d=>d<1?Math.round(d*1000)+' m':d.toFixed(1)+' km';
const pericol_json=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return r.json()};
const pericol_link=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
function mod_pericol(){
 const st=P('Alege un strat. Se afișează pe hartă.');
 const EF='https://maps.effis.emergency.copernicus.eu/effis',GF='https://ows.globalfloods.eu/glofas-ows/ows.py';
 const S=[['🔥 Pericol de incendiu (ieri)',EF,'mf010.fwi',true],['🟤 Suprafețe arse, 7 zile',EF,'modis.ba.week'],['🌊 Zone inundabile (scenariu 100 de ani)',GF,'FloodHazard100y']];
 const bara=el('div',{className:'bar'});
 function arata(i){const [t,u,strat,zi]=S[i];if(!map||!xL)return;xL.clearLayers();
  const o={layers:strat,format:'image/png',transparent:true,version:'1.1.1',opacity:.65,attribution:'Copernicus Emergency Management Service'};if(zi)o.time=new Date(Date.now()-864e5).toISOString().slice(0,10);
  const w=L.tileLayer.wms(u,o);w.on('tileerror',()=>{st.textContent='Stratul nu răspunde acum.'});w.addTo(xL);map.setView([45.9,25],6);st.textContent=`Pe hartă: ${t}. Culorile sunt cele ale serviciului Copernicus.`;}
 S.forEach((s,i)=>bara.append(B(s[0],()=>arata(i))));bara.append(B('✖ Scoate stratul',()=>{xL?.clearLayers();st.textContent='Strat scos.'}));
 const a=(t,u)=>pericol_link(t,u);
 start();panel('⚠️ PERICOL · incendii și inundații',el('div',{className:'bar'},el('a',{href:'https://pericol.fediverse.ro/',target:'_blank',rel:'noopener',textContent:'↗ PERICOL ca aplicație separată, în 45 de limbi'})),bara,st,el('div',{className:'bar'},a('↗ EFFIS','https://forest-fire.emergency.copernicus.eu/'),a('↗ GloFAS','https://global-flood.emergency.copernicus.eu/'),a('↗ Fii pregătit (DSU)','https://fiipregatit.ro/')),P('Date: Copernicus Emergency Management Service. Sunt hărți de informare, NU avertizări. În pericol sună la 112 și urmează mesajele RO-Alert.'));
}
