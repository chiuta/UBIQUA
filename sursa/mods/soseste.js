/* SOSESTE SPDX-License-Identifier: Apache-2.0 */
function soseste_loc(st,cb){
 let loc={la:44.4268,lo:26.1025,n:'București'};const unde=el('div',{className:'bar'});const muta=(la,lo,n)=>{loc={la,lo,n};hartaMut(la,lo,13);cb(loc)};
 unde.append(B('📍 Poziția mea',()=>{st.textContent='Citesc poziția…';navigator.geolocation?.getCurrentPosition(g=>muta(g.coords.latitude,g.coords.longitude,'tine'),()=>{st.textContent='Nu am primit poziția.'},{timeout:15000})}),B('🗺 Centrul hărții',()=>{if(map){const c=map.getCenter().wrap();muta(c.lat,c.lng,'centrul hărții')}}),B('🏙 București',()=>muta(44.4268,26.1025,'București')));
 return {unde,get:()=>loc};
}
const soseste_km=(l,a,b)=>{const r=Math.PI/180;return 12742*Math.asin(Math.sqrt(Math.sin((a-l.la)*r/2)**2+Math.cos(l.la*r)*Math.cos(a*r)*Math.sin((b-l.lo)*r/2)**2))};
const soseste_d=d=>d<1?Math.round(d*1000)+' m':d.toFixed(1)+' km';
const soseste_json=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return r.json()};
const soseste_link=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
function mod_soseste(){
 let index=null,cerere=0;const st=P('Apasă un buton de loc: arăt plecările planificate din stațiile apropiate (București și Ilfov).'),lista=el('div');
 const acum=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Bucharest',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return {zi:`${p.year}${p.month}${p.day}`,min:+p.hour*60+ +p.minute}};
 const active=zi=>{const d=new Date(Date.UTC(+zi.slice(0,4),+zi.slice(4,6)-1,+zi.slice(6))),w=(d.getUTCDay()+6)%7,s=new Set(index.cal.filter(c=>c[1][w]==='1'&&zi>=c[2]&&zi<=c[3]).map(c=>c[0]));for(const [id,data,tip] of index.exc)if(data===zi)tip===1?s.add(id):s.delete(id);return s};
 async function arata(loc){const my=++cerere;st.textContent='Caut…';lista.replaceChildren();xL?.clearLayers();
  try{index||=await soseste_json('date/soseste/index.json');
   const x=Math.floor(loc.la*50),y=Math.floor(loc.lo*50),chei=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=`${x+i}_${y+j}`;if(index.celule.includes(k))chei.push(k)}
   const s=(await Promise.all(chei.map(k=>soseste_json(`date/soseste/${k}.json`)))).flat().map(r=>({r,d:soseste_km(loc,r[0],r[1])})).filter(v=>v.d<=1).sort((a,b)=>a.d-b.d).slice(0,8);if(my!==cerere)return;
   const n=acum(),ieri=new Date(Date.UTC(+n.zi.slice(0,4),+n.zi.slice(4,6)-1,+n.zi.slice(6))-864e5).toISOString().slice(0,10).replaceAll('-',''),azi=active(n.zi),vechi=active(ieri);
   if(!azi.size&&!vechi.size){st.textContent='Orarul încărcat nu este valabil azi.';return}
   st.textContent=s.length?`Plecări PLANIFICATE (nu în timp real) în următoarele 90 de minute, lângă ${loc.n}.`:`Nicio stație la 1 km de ${loc.n} în datele TPBI.`;
   for(const {r,d} of s){const pl=[];for(const [linie,spre,serv,delta] of r[3]){let m=0;const t=delta.map(v=>m+=v);const lim=[];if(azi.has(serv))lim.push(...t);if(vechi.has(serv))lim.push(...t.filter(v=>v>=1440).map(v=>v-1440));for(const v of lim)if(v>=n.min&&v<=n.min+90)pl.push([v-n.min,linie,spre])}
    pl.sort((a,b)=>a[0]-b[0]);
    lista.append(el('article',{},el('b',{textContent:`🚏 ${r[2]} · ${soseste_d(d)}`}),...(pl.length?pl.slice(0,8).map(([min,l,h])=>el('p',{textContent:`${l} → ${h} · ${min<1?'acum':'în '+min+' min'}`})):[P('Nicio plecare în 90 de minute.')])));
    if(map&&xL)L.circleMarker([r[0],r[1]],{radius:7,color:'#0096c7',fillOpacity:.8}).bindTooltip(el('span',{textContent:'🚏 '+r[2]})).addTo(xL)}
   if(map&&s.length)map.fitBounds([[loc.la,loc.lo],...s.map(v=>[v.r[0],v.r[1]])],{maxZoom:17});
  }catch{if(my===cerere)st.textContent='Orarul nu este disponibil acum.'}}
 const loc=soseste_loc(st,arata);
 start();panel('🚌 SOSEȘTE · plecări din stațiile apropiate',el('div',{className:'bar'},el('a',{href:'https://soseste.fediverse.ro/',target:'_blank',rel:'noopener',textContent:'↗ SOSEȘTE ca aplicație separată, în 45 de limbi'})),loc.unde,st,lista,P('Data source: TPBI (Transport Public București-Ilfov). Orar planificat, fără întârzieri sau devieri în timp real.'),el('div',{className:'bar'},soseste_link('↗ Timp real pe mo-bi.ro','https://maps.mo-bi.ro/')));
}
