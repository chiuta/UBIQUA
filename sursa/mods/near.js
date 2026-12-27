/* ===== 🅿️ Parcări și benzinării · 🧭 În apropiere (© colaboratorii OpenStreetMap, ODbL; prin Overpass) ===== */
const near_NOACC='["access"!="private"]["access"!="no"]';
const near_q=(k,v)=>`["${k}"="${v}"]${near_NOACC}`;
/* radii: raze în metri, mărite pe rând până ies cel puțin min rezultate */
const near_CARS=[
 {t:'🅿️ Parcări',color:'#2563eb',radii:[500,1500,5000],min:5,group:true,f:[near_q('amenity','parking'),near_q('amenity','parking_space')]},
 {t:'⛽ Benzinării',color:'#d97706',radii:[2000,7000,25000],min:3,f:[near_q('amenity','fuel')]},
 {t:'🔌 Încărcare electrică',color:'#16a34a',radii:[2000,7000,25000],min:3,f:[near_q('amenity','charging_station')]}];
const near_AROUND=[
 {t:'💊 Farmacii',radii:[800,2500,10000],min:5,f:[near_q('amenity','pharmacy')]},
 {t:'🏥 Spitale',radii:[3000,10000,40000],min:2,f:[near_q('amenity','hospital')]},
 {t:'🏧 Bancomate',radii:[500,1500,6000],min:5,f:[near_q('amenity','atm'),near_q('amenity','bank')+'["atm"="yes"]']},
 {t:'🚰 Apă potabilă',radii:[600,2000,8000],min:3,f:[near_q('amenity','drinking_water'),...[['amenity','fountain'],['man_made','water_tap'],['natural','spring']].map(([k,v])=>near_q(k,v)+'["drinking_water"="yes"]')]},
 {t:'🚻 Toalete',radii:[600,2000,8000],min:3,f:[near_q('amenity','toilets')]},
 {t:'🛒 Magazine alimentare',radii:[500,1500,6000],min:5,f:['["shop"~"^(supermarket|convenience|grocery|greengrocer|bakery|butcher)$"]'+near_NOACC]},
 {t:'👮 Poliție',radii:[3000,10000,40000],min:2,f:[near_q('amenity','police')]},
 {t:'📮 Poștă',radii:[1500,5000,20000],min:2,f:[near_q('amenity','post_office')]}];
const near_KIND={parking:'Parcare',parking_space:'Locuri de parcare',fuel:'Benzinărie',charging_station:'Stație de încărcare',pharmacy:'Farmacie',hospital:'Spital',atm:'Bancomat',bank:'Bancă cu bancomat',drinking_water:'Apă potabilă',fountain:'Fântână cu apă potabilă',water_tap:'Cișmea',spring:'Izvor',toilets:'Toaletă',police:'Poliție',post_office:'Oficiu poștal',supermarket:'Supermarket',convenience:'Magazin de cartier',grocery:'Băcănie',greengrocer:'Legume și fructe',bakery:'Brutărie',butcher:'Măcelărie'};
const near_PARK={surface:'la sol',underground:'subterană','multi-storey':'etajată',rooftop:'pe acoperiș',street_side:'la marginea străzii',lane:'pe carosabil',on_kerb:'pe trotuar',half_on_kerb:'parțial pe trotuar'};
const near_ACCESS={customers:'doar pentru clienți',permit:'numai cu permis',residents:'doar rezidenți',employees:'doar angajați',members:'doar membri',delivery:'doar livrări',destination:'doar cu destinația aici'};
const near_FUEL={diesel:'motorină',HGV_diesel:'motorină pentru camioane',GTL_diesel:'motorină GTL',biodiesel:'biodiesel',octane_91:'benzină 91',octane_92:'benzină 92',octane_95:'benzină 95',octane_98:'benzină 98',octane_100:'benzină 100',e5:'benzină E5',e10:'benzină E10',e85:'E85',lpg:'GPL',cng:'GNC',lng:'GNL',adblue:'AdBlue',h2:'hidrogen',electricity:'electricitate'};
const near_SOCK={type2:'Type 2',type2_cable:'Type 2 cu cablu',type2_combo:'CCS Combo 2',chademo:'CHAdeMO',type1:'Type 1',type1_combo:'CCS Combo 1',tesla_supercharger:'Tesla Supercharger',nacs:'NACS',schuko:'Schuko'};
const near_DAYS={Mo:'Lu',Tu:'Ma',We:'Mi',Th:'Jo',Fr:'Vi',Sa:'Sâ',Su:'Du',PH:'sărbători legale',off:'închis',closed:'închis',sunrise:'răsărit',sunset:'apus','24/7':'non-stop'};
const near_hours=s=>String(s).replace(/\b(24\/7|Mo|Tu|We|Th|Fr|Sa|Su|PH|off|closed|sunrise|sunset)\b/g,m=>near_DAYS[m]);
const near_kind=t=>near_KIND[t.amenity]||near_KIND[t.shop]||near_KIND[t.man_made]||near_KIND[t.natural]||'Loc';
const near_title=t=>t['name:ro']||t.name||t.brand||((t.amenity==='atm'||t.amenity==='bank')&&t.operator?`${near_kind(t)} ${t.operator}`:near_kind(t));
const near_a=(t,u)=>el('a',{className:'btnlink',textContent:t,href:u,target:'_blank',rel:'noopener noreferrer'});
const near_hosts=()=>{try{return OSM_URLS.map(u=>new URL(u).host).join(', ca rezervă ')}catch{return'public'}};
const near_msg=e=>e?.message==='429'?'Serverul Overpass cere o pauză (prea multe cereri). Încearcă peste un minut.':e?.name==='TimeoutError'||e?.message==='504'?'Serverul Overpass este aglomerat și nu a răspuns la timp. Încearcă din nou.':'Nu am putut interoga OpenStreetMap (rețea sau server indisponibil).';

/* numai ce există în date; textele din OSM ajung în pagină doar prin textContent */
function near_facts(x,title){const t=x.t,f=[],yes=v=>v==='yes'?'da':v==='no'?'nu':near_hours(v),add=(label,v)=>{if(v)f.push(label+v)};
 if(!title.includes(near_kind(t)))f.push(near_kind(t));
 add('',[t['addr:street'],t['addr:housenumber']].filter(Boolean).join(' '));
 if(t.amenity==='parking')add('',near_PARK[t.parking]);
 if(x.count)add('locuri marcate individual: ',x.count);else add('capacitate: ',t.capacity);
 const dis=x.dis??t['capacity:disabled'];if(dis)add('locuri pentru dizabilități: ',yes(String(dis)));
 add('taxă: ',[t.fee&&yes(t.fee),t['fee:conditional']&&near_hours(t['fee:conditional'])].filter(Boolean).join(', '));
 add('',near_ACCESS[t.access]);add('staționare maximă: ',t.maxstay);add('înălțime maximă: ',t.maxheight);
 add('carburanți: ',Object.keys(t).filter(k=>k.startsWith('fuel:')&&t[k]==='yes').map(k=>near_FUEL[k.slice(5)]||k.slice(5)).join(', '));
 add('prize: ',Object.entries(t).filter(([k,v])=>/^socket:[a-z0-9_]+$/i.test(k)&&v!=='no').map(([k,v])=>(near_SOCK[k.slice(7)]||k.slice(7))+(/^\d+$/.test(v)?' ×'+v:'')).join(', '));
 if(t.amenity==='hospital'&&t.emergency)add('primiri urgențe: ',yes(t.emergency));
 add('',{yes:'accesibil cu scaunul rulant',limited:'acces limitat cu scaunul rulant',no:'fără acces cu scaunul rulant'}[t.wheelchair]);
 if(t.changing_table==='yes')f.push('are masă de schimbat bebeluși');
 if(t.seasonal&&t.seasonal!=='no')f.push('funcționează sezonier');
 add('program: ',t.opening_hours&&near_hours(t.opening_hours));
 if(t.operator&&!title.includes(t.operator))add('operator: ',t.operator);
 return f.map(s=>s.length>140?s.slice(0,139)+'…':s)}

/* locurile de parcare desenate unul câte unul: cele aflate la sub 50 m de primul formează o singură intrare */
function near_group(list){const out=[],groups=[];
 for(const x of list){if(x.t.amenity!=='parking_space'){out.push(x);continue}
  let g=groups.find(g=>km([g.la,g.lo],[x.la,x.lo])<.05);
  if(!g){g={...x,count:0,dis:0};groups.push(g);out.push(g)}
  const n=parseInt(x.t.capacity,10)||1;g.count+=n;if(x.t.parking_space==='disabled')g.dis+=n}
 return out}

async function near_find(o,c,alive){let out=null;
 for(const r of c.radii){
  try{let list=await osmNear(o.la,o.lo,r,c.f),used=r;
   /* cel mult 600 de elemente pe cerere: dacă s-a atins limita, cele apropiate se cer separat */
   if(list.length>=600&&alive())try{const close=await osmNear(o.la,o.lo,r/4,c.f);if(close.length){list=close;used=r/4}}catch{}
   out={list:c.group?near_group(list):list,r:used,cut:list.length>=600,dense:used<r}}
  catch(e){if(!out)throw e;out.partial=true;break}
  if(!alive()||out.dense||out.cut||out.list.length>=c.min)break}
 return out}

function near_ui(title,cats,first,opt){
 start();
 const here=hereCam(),place=here&&Number.isFinite(+here.la)&&Number.isFinite(+here.lo)?{la:+here.la,lo:+here.lo,label:`locul ales: ${here.n}`,n:here.n}:null;
 let cat=first,origin=null,seq=0,marks=[],locating=false;
 const st=P(first?'Apasă un buton de la „De unde”.':'Alege ce cauți (implicit lângă locul ales).'),list=el('div'),kinds=el('div',{className:'bar exp'}),from=el('div',{className:'bar exp'});
 st.setAttribute('role','status');
 const clear=()=>{marks.forEach(m=>m.remove());marks=[];list.replaceChildren()};
 const retry=()=>B('🔄 Încearcă din nou',()=>run());
 const show=(res,o,c)=>{
  const top=res.list.slice(0,25),radius=kmText(res.r/1000),dot=map&&xL;
  if(dot)marks.push(L.circleMarker([o.la,o.lo],{radius:10,color:'#e11d48',fillOpacity:.8}).bindTooltip('Punctul de căutare').addTo(xL));
  list.replaceChildren(...top.map(x=>{
   const name=near_title(x.t),facts=near_facts(x,name),walk=opt.walk&&x.km<2,url=dirURL(o,x),
    route=()=>near_a(walk?'🚶 Traseu pe jos':'🚗 Traseu',walk?url.replace('_osrm_car','_osrm_foot'):url);
   const acts=el('div',{className:'bar'},route()),phone=String(x.t.phone||x.t['contact:phone']||'').split(';')[0].trim(),tel=phone.replace(/[^\d+]/g,'');
   if(tel.length>2&&tel.length<20)acts.append(el('a',{className:'btnlink',textContent:'📞 '+phone.slice(0,30),href:'tel:'+tel}));
   if(dot){const mk=L.circleMarker([x.la,x.lo],{radius:7,color:c.color||'#7c3aed',fillOpacity:.7})
      .bindPopup(()=>el('div',{},el('b',{textContent:name}),el('div',{textContent:[kmText(x.km),...facts].join(' · ')}),route())).addTo(xL);
    marks.push(mk);acts.append(B('📍 Arată pe hartă',()=>{reveal($('map'));map.invalidateSize();map.setView([x.la,x.lo],17);mk.openPopup();$('map').scrollIntoView({block:'center'})}))}
   const card=el('article',{},el('b',{textContent:`${name} · ${kmText(x.km)}`}),el('div',{textContent:facts.join(' · ')}),acts);card.style.marginBottom='8px';return card}));
  if(dot){const size=map.getSize();
   if(top.length&&size.x&&size.y)map.fitBounds([[o.la,o.lo],...top.slice(0,8).map(x=>[x.la,x.lo])],{padding:[30,30],maxZoom:17});else map.setView([o.la,o.lo],14)}
  st.textContent=(top.length?`Rezultate: ${res.list.length}${res.list.length>top.length?` (afișate cele mai apropiate ${top.length})`:''} · rază ${radius} · lângă ${o.label}.`
    :`Nu am găsit nimic de acest fel pe o rază de ${radius}, lângă ${o.label}. Harta poate fi incompletă aici sau serverul a răspuns parțial.`)
   +(res.partial?' Raza nu a putut fi mărită, serverul nu a răspuns.':'')+(res.cut?' Sunt foarte multe elemente aici: lista poate fi incompletă.':'');
  if(!top.length||res.partial)list.append(retry())};
 const run=async()=>{locating=false;const my=++seq,alive=()=>my===seq&&list.isConnected,o=origin,c=cat;
  clear();if(!c){st.textContent=`De unde: ${o.label}. Alege acum ce cauți.`;return}
  st.textContent=`Caut ${c.t} lângă ${o.label}…`;
  try{const res=await near_find(o,c,alive);if(alive())show(res,o,c)}
  catch(e){if(!alive())return;st.textContent=near_msg(e);list.replaceChildren(retry())}};
 const me=async()=>{const my=++seq;locating=true;clear();st.textContent='Citesc poziția…';
  const p=await whereAmI();if(my!==seq||!list.isConnected)return;
  locating=false;if(!p){st.textContent='Nu am putut citi poziția și nu există un loc ales. Alege un loc din catalog sau folosește centrul hărții.';return}
  origin={...p,label:p.gps?`poziția ta (GPS${Number.isFinite(p.acc)?`, precizie de circa ${Math.round(p.acc)} m`:''})`:`locul ales: ${p.n} (poziția GPS nu a putut fi citită)`};run()};
 const chips=cats.map(c=>B(c.t,()=>{cat=c;mark();if(locating)return;origin??=place;if(origin)run();else st.textContent='Apasă acum un buton de la „De unde”.'}));
 const mark=()=>chips.forEach((b,k)=>{const on=cats[k]===cat;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 kinds.append(...chips);mark();
 from.append(B('📍 Cele mai apropiate de mine',me));
 if(place)from.append(B(`📌 Lângă locul ales: ${place.n}`,()=>{origin=place;run()}));
 if(map)from.append(B('🗺 Lângă centrul hărții',()=>{const c=map.getCenter().wrap();origin={la:c.lat,lo:c.lng,label:`centrul hărții (${c.lat.toFixed(3)}, ${c.lng.toFixed(3)})`};run()}));
 onStop(()=>{seq++});
 panel(title,P(opt.warn),el('h4',{textContent:'Ce cauți'}),kinds,el('h4',{textContent:'De unde'}),from,
  el('small',{textContent:`La căutare, coordonatele punctului (rotunjite la circa 100 m) sunt trimise unui server Overpass (${near_hosts()}), iar harta își încarcă imaginile zonei de la furnizorul ei. GPS-ul este citit numai când apeși „Cele mai apropiate de mine”. Un link de traseu trimite către openstreetmap.org plecarea (poziția exactă, dacă vine de la GPS) și destinația.`}),
  st,list,
  el('div',{className:'bar exp'},near_a('© colaboratorii OpenStreetMap (ODbL)','https://www.openstreetmap.org/copyright'),
   near_a('Serverul folosit: overpass.private.coffee','https://overpass.private.coffee/'),
   near_a('Serverele Overpass publice','https://wiki.openstreetmap.org/wiki/Overpass_API')))}

function mod_parking(){near_ui('🅿️ Parcări și benzinării',near_CARS,near_CARS[0],{
 warn:'⚠ Nu există date despre locurile libere în timp real și nici prețuri. „Taxă: da” arată doar că se plătește. Distanțele sunt în linie dreaptă. Datele sunt introduse de voluntari și pot fi incomplete sau vechi: urmează semnele de la fața locului. Nu folosi telefonul în timp ce conduci.'})}
function mod_near(){near_ui('🧭 În apropiere',near_AROUND,null,{walk:true,
 warn:'⚠ În urgențe sună la 112 (în UE). Datele sunt introduse de voluntari și pot fi incomplete sau vechi: programul, funcționarea și potabilitatea apei nu sunt verificate. Distanțele sunt în linie dreaptă.'})}
