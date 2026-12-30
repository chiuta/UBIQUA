/* VATRA: aplicațiile din familie, legate de locul ales în UBIQUA. Date: vatra-date, LIBER, TRONUL (© colaboratorii OpenStreetMap, ODbL). SPDX-License-Identifier: Apache-2.0 */
const vatra_APPS=[['cismeaua','🚰','Apă'],['tronul','🚽','Toalete'],['liber','🅿️','Parcări'],['farmacia','💊','Farmacii'],['spitalul','🏥','Spitale'],['defibrilatorul','❤️','Defibrilatoare'],['scutul','🛡️','Urgențe'],['rampa','♿','Accesibilitate'],['statia','🚏','Stații'],['peronul','🚉','Gări'],['saua','🚲','Biciclete'],['priza','🔌','Încărcare'],['pompa','⛽','Benzinării'],['trecerea','🚸','Treceri'],['semnul','🚦','Semnale și lifturi'],['bancomatul','🏧','Bancomate'],['posta','📮','Poștă'],['ghiseul','🗂️','Ghișee'],['piata','🥕','Piețe'],['wifi','📶','Wi-Fi'],['banca','🪑','Bănci'],['plamanul','🌳','Parcuri'],['leaganul','🛝','Locuri de joacă'],['catelul','🐕','Câini'],['tomberonul','♻️','Reciclare'],['popasul','⛺','Campare'],['raftul','📚','Cărți'],['cetatea','🏰','Cetăți'],['zidul','🧱','Monumente'],['bustul','🗿','Statui'],['troita','✝️','Troițe']];
const vatra_nume=id=>({catelul:'CĂȚELUL',cismeaua:'CIȘMEAUA',ghiseul:'GHIȘEUL',leaganul:'LEAGĂNUL',piata:'PIAȚA',plamanul:'PLĂMÂNUL',posta:'POȘTA',saua:'ȘAUA',statia:'STAȚIA',troita:'TROIȚA'})[id]||id.toUpperCase();
const vatra_app=id=>`https://${id}.fediverse.ro/app/`,vatra_baza=id=>id==='liber'||id==='tronul'?`https://${id}.fediverse.ro/app/osm/`:`https://chiuta.ro/vatra-date/${id}/`;
function mod_vatra(){
 let loc={la:44.4268,lo:26.1025,n:'București'},ales=null,cerere=0;
 const st=P('Alege ce cauți. Implicit caut lângă București.'),lista=el('div'),grila=el('div',{className:'bar exp'}),unde=el('div',{className:'bar'});
 const json=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return r.json()};
 const km=(a,b)=>{const r=Math.PI/180;return 12742*Math.asin(Math.sqrt(Math.sin((a-loc.la)*r/2)**2+Math.cos(loc.la*r)*Math.cos(a*r)*Math.sin((b-loc.lo)*r/2)**2))};
 const link=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
 async function cauta(a){ales=a;const my=++cerere,[id,ic,et]=a;for(const b of grila.children)b.classList.toggle('on',b.dataset.v===id);
  st.textContent=`Caut ${et.toLowerCase()} lângă ${loc.n}…`;lista.replaceChildren();xL?.clearLayers();
  const app=`${vatra_app(id)}?lat=${loc.la.toFixed(5)}&lon=${loc.lo.toFixed(5)}&z=15`;
  try{const index=await json(vatra_baza(id)+'index.json'),f=Object.entries(index.files||{}).filter(([,x])=>x.b&&loc.la>=x.b[0]-.15&&loc.la<=x.b[2]+.15&&loc.lo>=x.b[1]-.2&&loc.lo<=x.b[3]+.2).slice(0,8);
   const p=(await Promise.all(f.map(([c])=>json(vatra_baza(id)+c+'.json').then(j=>j.p,()=>[])))).flat();if(my!==cerere)return;
   const l=p.map(r=>({la:r[0],lo:r[1],n:String((id==='liber'?r[2]:r[3])||et).slice(0,80),d:km(r[0],r[1])})).filter(x=>x.d<=20).sort((x,y)=>x.d-y.d).slice(0,12);
   st.textContent=l.length?`${ic} Cele mai apropiate ${l.length} de ${loc.n} (distanțe în linie dreaptă).`:`Niciun punct în datele VATRA la 20 km de ${loc.n}. Harta lor poate fi incompletă.`;
   lista.replaceChildren(el('div',{className:'bar'},link(`↗ Deschide ${vatra_nume(id)}`,app)),...l.map(x=>el('article',{},el('b',{textContent:`${x.n} · ${x.d<1?Math.round(x.d*1000)+' m':x.d.toFixed(1)+' km'}`}),el('div',{className:'bar'},link('🧭 Traseu',`https://www.openstreetmap.org/directions?to=${x.la}%2C${x.lo}`),link('↗ În '+vatra_nume(id),`${vatra_app(id)}?lat=${x.la}&lon=${x.lo}&z=18`)))));
   if(map&&xL){for(const x of l)L.circleMarker([x.la,x.lo],{radius:8,color:'#ff7a00',fillOpacity:.8}).bindTooltip(el('span',{textContent:ic+' '+x.n})).addTo(xL);if(l.length)map.fitBounds([[loc.la,loc.lo],...l.map(x=>[x.la,x.lo])],{maxZoom:16})}
  }catch{if(my!==cerere)return;st.textContent=`Datele pentru ${et.toLowerCase()} nu s-au putut încărca.`;lista.replaceChildren(el('div',{className:'bar'},link(`↗ Deschide ${vatra_nume(id)}`,app)))}}
 const muta=(la,lo,n)=>{loc={la,lo,n};cauta(ales||vatra_APPS[0])};
 unde.append(B('📍 Poziția mea',()=>{st.textContent='Citesc poziția…';navigator.geolocation?.getCurrentPosition(g=>muta(g.coords.latitude,g.coords.longitude,'tine'),()=>{st.textContent='Nu am primit poziția.'},{timeout:15000})}),B('🗺 Centrul hărții',()=>{if(map){const c=map.getCenter().wrap();muta(c.lat,c.lng,'centrul hărții')}}),B('🏙 București',()=>muta(44.4268,26.1025,'București')),link('🔥 VATRA, toate pe o hartă','https://vatra.fediverse.ro/app/'));
 grila.append(...vatra_APPS.map(a=>{const b=B(`${a[1]} ${a[2]}`,()=>cauta(a));b.dataset.v=a[0];return b}));
 start();panel('🔥 VATRA · ce ai în jurul tău',unde,grila,st,lista,P('Date: © colaboratorii OpenStreetMap (ODbL), prin VATRA. Poziția ta rămâne în browser; la deschiderea unei aplicații, coordonatele locului ales ajung în adresa ei.'));
}
