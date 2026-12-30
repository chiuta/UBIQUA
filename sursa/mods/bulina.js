/* BULINA SPDX-License-Identifier: Apache-2.0 */
function bulina_loc(st,cb){
 let loc={la:44.4268,lo:26.1025,n:'București'};const unde=el('div',{className:'bar'});const muta=(la,lo,n)=>{loc={la,lo,n};hartaMut(la,lo,13);cb(loc)};
 unde.append(B('📍 Poziția mea',()=>{st.textContent='Citesc poziția…';navigator.geolocation?.getCurrentPosition(g=>muta(g.coords.latitude,g.coords.longitude,'tine'),()=>{st.textContent='Nu am primit poziția.'},{timeout:15000})}),B('🗺 Centrul hărții',()=>{if(map){const c=map.getCenter().wrap();muta(c.lat,c.lng,'centrul hărții')}}),B('🏙 București',()=>muta(44.4268,26.1025,'București')));
 return {unde,get:()=>loc};
}
const bulina_km=(l,a,b)=>{const r=Math.PI/180;return 12742*Math.asin(Math.sqrt(Math.sin((a-l.la)*r/2)**2+Math.cos(l.la*r)*Math.cos(a*r)*Math.sin((b-l.lo)*r/2)**2))};
const bulina_d=d=>d<1?Math.round(d*1000)+' m':d.toFixed(1)+' km';
const bulina_json=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return r.json()};
const bulina_link=(t,u)=>el('a',{className:'btn',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
const bulina_C={'1':['RsI (bulină roșie)','#d00000'],'2':['RsII','#e85d04'],'3':['RsIII','#e0a800'],'4':['RsIV','#2b9348'],'C':['consolidat','#1565c0'],'U':['categorie de urgență, neîncadrat în clasă','#7b2cbf'],'N':['neîncadrat','#777777']};
function mod_bulina(){
 let date=null,incarc=null;const st=P('Caută o adresă sau apasă un buton de loc.'),lista=el('div');
 const inp=el('input',{type:'search',placeholder:'Strada și numărul, de ex. Lipscani 70',ariaLabel:'Adresa căutată'});
 const gata=()=>incarc||=bulina_json('date/bulina.json').then(j=>date=j,e=>{incarc=null;throw e});
 const fara=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 function arata(l,titlu,loc){st.textContent=titlu;xL?.clearLayers();
  lista.replaceChildren(...l.map(({r,d})=>el('article',{},el('b',{textContent:`${r[2]}, ${r[3]} · ${bulina_C[r[4]][0]}${d!=null?' · '+bulina_d(d):''}`}),el('p',{textContent:[r[5]&&'construit '+r[5],r[6],r[7]&&'expertiză '+r[7],r[0]==null&&'fără poziție pe hartă'].filter(Boolean).join(' · ')}))));
  if(map&&xL){const pts=l.filter(x=>x.r[0]!=null);for(const {r} of pts)L.circleMarker([r[0],r[1]],{radius:7,color:bulina_C[r[4]][1],fillOpacity:.8}).bindTooltip(el('span',{textContent:`${r[2]} · ${bulina_C[r[4]][0]}`})).addTo(xL);if(pts.length)map.fitBounds([...pts.map(x=>[x.r[0],x.r[1]]),...(loc?[[loc.la,loc.lo]]:[])],{maxZoom:17})}}
 const eroare=()=>{st.textContent='Lista nu s-a putut încărca.'};
 const aproape=loc=>gata().then(()=>{const l=date.randuri.filter(r=>r[0]!=null&&r[4]!=='C').map(r=>({r,d:bulina_km(loc,r[0],r[1])})).filter(x=>x.d<=2).sort((a,b)=>a.d-b.d).slice(0,25);arata(l,l.length?`Cele mai apropiate ${l.length} imobile din listă neconsolidate (clase de risc, categorii de urgență, neîncadrate), la cel mult 2 km de ${loc.n}. Lista AMCCRS din ${date.actualizat}.`:`Nimic în listă la 2 km de ${loc.n}. Lista acoperă doar Bucureștiul și absența din ea nu înseamnă siguranță.`,loc)},eroare);
 const cauta=()=>{const q=fara(inp.value).split(' ').filter(x=>x&&!['strada','str','nr','bulevardul','bd','bdul','blvd','calea','soseaua','sos','splaiul','spl','piata','aleea','intrarea','no','numarul','sector'].includes(x));if(!q.length)return;gata().then(()=>{const l=date.randuri.filter(r=>{const w=fara(r[2]).split(' ');return q.every(t=>/^\d+$/.test(t)?w.includes(t):w.some(x=>x.startsWith(t)))}).slice(0,40).map(r=>({r}));arata(l,l.length?`${l.length} rezultate în lista din ${date.actualizat}.`:'Adresa nu apare în listă. Asta NU înseamnă că imobilul este sigur: poate nu a fost expertizat sau adresa este scrisă altfel.')},eroare)};
 inp.addEventListener('keydown',e=>{if(e.key==='Enter')cauta()});
 const loc=bulina_loc(st,aproape),f=el('div',{className:'bar'});f.append(inp,B('🔎 Caută',cauta));
 start();panel('🔴 BULINA · risc seismic în București',el('div',{className:'bar'},el('a',{href:'https://bulina.fediverse.ro/',target:'_blank',rel:'noopener',textContent:'↗ BULINA ca aplicație separată, în 45 de limbi'})),f,loc.unde,st,lista,P('Sursa: lista publică AMCCRS a imobilelor expertizate tehnic. Poziții: adrese © colaboratorii OpenStreetMap (ODbL); potrivire automată, pot exista greșeli. Aproximativ trei sferturi dintre imobile au poziție pe hartă. Verifică pe lista oficială înainte de orice decizie.'),el('div',{className:'bar'},bulina_link('↗ Lista oficială AMCCRS','https://amccrs-pmb.ro/lista-imobile-2/')));
}
