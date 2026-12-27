/* Hărți tematice: MapComplete (OpenStreetMap), deschise la locul ales, plus deschiderea locului în aplicații de hărți */
const themes_LIST=[['drinking_water','🚰','Apă potabilă'],['toilets','🚻','Toalete publice'],['benches','💺','Bănci'],['playgrounds','🤸','Locuri de joacă'],['aed','❤️','Defibrilatoare'],['healthcare','🏥','Sănătate'],['cyclofix','🚲','Pentru bicicliști'],['bicycle_rental','🚴','Închirieri de biciclete'],['charging_stations','🔌','Încărcare electrică'],['waste','♻️','Deșeuri și reciclare'],['food','🍽','Restaurante'],['cafes_and_pubs','☕','Cafenele și baruri'],['shops','🛍','Magazine'],['postboxes','📮','Poștă'],['bookcases','📚','Biblioteci de stradă'],['artwork','🎨','Artă în spațiul public'],['memorials','🕯','Memoriale'],['etymology','🔤','De unde vin numele străzilor'],['observation_towers','🗼','Turnuri de observație'],['climbing','🧗','Escaladă'],['nature','🌳','În natură'],['sports','⚽','Sport'],['pets','🐾','Animale de companie']];
function mod_themes(){start();
 let i=placeNow(),zoom=15;
 const tv=document.documentElement.classList.contains('tvmode'),ios=/iPad|iPhone|iPod/.test(navigator.userAgent);
 const lang=typeof UL==='string'?UL:'ro';
 const where=P(''),grid=el('div',{className:'bar exp'}),apps=el('div',{className:'bar exp'});
 const xy=()=>[(+i.la).toFixed(5),(+i.lo).toFixed(5)];
 const out=(t,u,title)=>tv?B(t,()=>qr_show(u,title||t)):el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const draw=()=>{const[la,lo]=xy();where.textContent=`${i.n}${i.c?' · '+i.c:''}`;
  grid.replaceChildren(...themes_LIST.map(([id,ic,t])=>out(`${ic} ${t}`,`https://mapcomplete.org/${id}.html?z=${zoom}&lat=${la}&lon=${lo}&language=${encodeURIComponent(lang)}`,t)));
  const list=[];
  if(!tv&&!ios)list.push(el('a',{href:`geo:${la},${lo}?q=${la},${lo}`,textContent:'📱 În aplicația de hărți',className:'btnlink'}));
  list.push(out('🌍 OpenStreetMap',`https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=16/${la}/${lo}`,'OpenStreetMap'));
  list.push(out('CoMaps (hărți offline)','https://www.comaps.app/','CoMaps'));
  apps.replaceChildren(...list)};
 const at=(la,lo,name)=>{i={la,lo,n:name,c:''};zoom=15;draw()};
 panel('🧭 Hărți tematice',P('Hărți cu un singur subiect, făcute de voluntari din OpenStreetMap și deschise pe MapComplete la locul ales: apă potabilă, toalete, bănci, locuri de joacă și altele. Poți și să completezi harta (cu un cont OpenStreetMap).'),
  where,el('div',{className:'bar exp'},B('📍 Poziția mea',()=>whereAmI().then(p=>{if(p&&grid.isConnected)at(p.la,p.lo,p.n)})),...(map?[B('🗺 Din centrul hărții',()=>{const c=map.getCenter().wrap();at(c.lat,c.lng,'Centrul hărții')})]:[])),
  grid,el('h3',{textContent:'Deschide locul în altă hartă'}),apps,
  el('small',{textContent:(tv?'Pe televizor, fiecare buton arată un cod QR pentru telefon. ':'Linkurile se deschid în altă filă sau aplicație; poziția pleacă doar când apeși. „În aplicația de hărți” deschide CoMaps, Organic Maps, OsmAnd sau altă aplicație instalată. ')+'Date: OpenStreetMap (ODbL).'}));
 draw()}
