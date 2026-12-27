/* SPDX-License-Identifier: Apache-2.0
   🚲 Mobilitate în direct: biciclete publice, trotinete, trenuri și nave.
   Surse și licențe (verificate la 27.12.2026), toate fără cheie și cu CORS:
   - Biciclete: fluxuri GBFS ale operatorului sau orașului, cu licență declarată (în flux sau pe pagina lor de date):
     nextbike (CC0), JCDecaux (Licence Ouverte), Beryl (CDLA-Permissive 2.0), levélo (ODbL), docomo/ODPT (CC BY 4.0),
     Oslo Bysykkel (NLOD 2.0), orașul Toronto (Open Government Licence – Toronto).
   - Trotinete: Flamingo (CC BY 4.0), Voi și Ryde prin Entur (NLOD).
   - Finlanda (trenuri) și AIS maritim: Fintraffic / digitraffic.fi (CC BY 4.0), antet Digitraffic-User.
   - Norvegia: Entur (NLOD), antet ET-Client-Name. Avioanele sunt deja în „Trafic live”. */
const mobil_UA={'Digitraffic-User':'UBIQUA/1.0'},mobil_ET={'ET-Client-Name':'fediverse_ro-ubiqua'};
const mobil_C=new Map();
/* JSON cu memorie temporară de ttl secunde */
async function mobil_get(u,ttl,opt){const k=u+(opt&&opt.body||''),c=mobil_C.get(k);if(c&&Date.now()-c.at<ttl*1000)return c.v;
 const v=await hub_json(u,opt);if(mobil_C.size>40)mobil_C.clear();mobil_C.set(k,{at:Date.now(),ttl,v});return v}
async function mobil_gql(u,hd,query,variables){const j=await mobil_get(u,60,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},hd),body:JSON.stringify({query,variables})});if(!j||!j.data)throw Error('format');return j.data}
const mobil_hm=(t,tz)=>{const d=new Date(t),o={hour:'2-digit',minute:'2-digit',timeZone:tz};if(isNaN(d))return'';try{return d.toLocaleTimeString('ro',o)}catch(e){return d.toLocaleTimeString('ro',{hour:'2-digit',minute:'2-digit'})}};
const mobil_osm=(la,lo)=>`https://www.openstreetmap.org/?mlat=${(+la).toFixed(5)}&mlon=${(+lo).toFixed(5)}#map=18/${(+la).toFixed(5)}/${(+lo).toFixed(5)}`;
const mobil_km=(p,la,lo)=>km([p.la,p.lo],[la,lo]);
/* „1 stație”, „5 stații”, „20 de stații” */
const mobil_nr=(n,one,many)=>n===1?'1 '+one:n.toLocaleString('ro',{maximumFractionDigits:1})+(Number.isInteger(n)&&n>0&&(n%100>=20||n%100===0)?' de ':' ')+many;
const mobil_bici=n=>mobil_nr(n,'bicicletă liberă','biciclete libere'),mobil_locuri=n=>mobil_nr(n,'loc gol','locuri goale');
const mobil_dir=(p,la,lo)=>['N','NE','E','SE','S','SV','V','NV'][(Math.round(Math.atan2((lo-p.lo)*Math.cos(p.la*Math.PI/180),la-p.la)*4/Math.PI)+8)%8];
function mobil_place(){const p=placeNow();return p&&Number.isFinite(+p.la)&&Number.isFinite(+p.lo)?{la:+p.la,lo:+p.lo,n:p.n||'locul ales'}:{la:44.43,lo:26.1,n:'București'}}
function mobil_reload(){mobil_C.forEach((v,k)=>{if(v.ttl<=60)mobil_C.delete(k)});mobil_mount();
 setTimeout(()=>{const b=document.querySelector('#mod-mobil .hub-subs button.on')||document.querySelector('#mod-mobil .hub-cats button.on');if(b)b.focus()},80)}
const mobil_note=t=>el('div',{},P(`${t} Actualizat la ${new Date().toLocaleTimeString('ro',{hour:'2-digit',minute:'2-digit'})}.`),B('🔄 Actualizează',mobil_reload));
/* spațiul de sub detaliul fișei, pentru liste cerute la apăsare */
function mobil_box(){const d=document.querySelector('#mod-mobil .hub-detail');if(!d)return null;let x=d.querySelector('.mobil-x');if(!x)d.append(x=el('div',{className:'mobil-x'}));x.replaceChildren(P('Încarc…'));return x}

/* ===== Biciclete: numai fluxuri GBFS publicate de operator sau oraș, cu licență deschisă declarată ===== */
const mobil_NB='https://gbfs.nextbike.net/maps/gbfs/v2/nextbike_',mobil_BERYL='https://beryl-gbfs-production.web.app/v2_2/',mobil_CI={headers:{'Client-Identifier':'fediverse_ro-ubiqua'}};
/* [id, oraș, la, lo, sursă (n:=nextbike, j:=JCDecaux, b:=Beryl, altfel gbfs.json), licență] */
const mobil_RO=[['ai','Alba Iulia',46.07,23.57,'n:ai'],['bv','Buzău',45.15,26.82,'n:bv'],['rc','Câmpia Turzii',46.54,23.89,'n:rc'],['rv','Slatina',44.43,24.37,'n:rv'],['rw','Slobozia',44.56,27.36,'n:rw'],['rt','Topoloveni',44.81,25.08,'n:rt']];
const mobil_LUME=[['wien','Viena',48.208,16.373,'n:wr'],['berlin','Berlin',52.52,13.405,'n:bn'],['bxl','Bruxelles',50.85,4.352,'j:bruxelles'],['lux','Luxemburg',49.611,6.131,'j:luxembourg'],['dublin','Dublin',53.345,-6.264,'j:dublin'],['lyon','Lyon',45.76,4.835,'j:lyon'],['barcelona','Barcelona',41.387,2.17,'n:bs'],
 ['marsilia','Marsilia',43.296,5.374,'https://gbfs.omega.fifteen.eu/gbfs/3.0/marseille/en/gbfs.json','levélo · ODbL'],['valencia','Valencia',39.47,-0.376,'j:valence'],['lj','Ljubljana',46.056,14.508,'j:ljubljana'],['zagreb','Zagreb',45.81,15.978,'n:hd'],
 ['oslo','Oslo',59.913,10.752,'https://gbfs.urbansharing.com/oslobysykkel.no/gbfs.json','Oslo Bysykkel · NLOD 2.0'],['norwich','Norwich',52.629,1.297,'b:Norwich'],['bournemouth','Bournemouth',50.723,-1.877,'b:BCP'],
 ['toronto','Toronto',43.653,-79.383,'https://tor.publicbikesystem.net/ube/gbfs/v1/gbfs.json','Contains information licensed under the Open Government Licence – Toronto'],
 ['tokyo','Tokyo',35.681,139.767,'https://api-public.odpt.org/api/v4/gbfs/docomo-cycle-tokyo/gbfs.json','docomo bike share · ODPT · CC BY 4.0']];
function mobil_src(s){const x=s.slice(2);return s.startsWith('n:')?[mobil_NB+x+'/gbfs.json','nextbike · CC0 1.0']:s.startsWith('j:')?[`https://api.cyclocity.fr/contracts/${x}/gbfs/v3/gbfs.json`,'JCDecaux · Licence Ouverte']:s.startsWith('b:')?[mobil_BERYL+x+'/gbfs.json','Beryl · CDLA-Permissive 2.0']:[s]}
/* o stație GBFS (versiunile 1–3): x = informații, y = stare, upd = ora fluxului.
   last_reported poate însemna doar ultima schimbare de stare, deci contează numai când e mai vechi de o zi. */
function mobil_stCard({x,y,name,free,km:d},lic,upd){const at=v=>new Date(typeof v==='number'?v*1000:v||NaN),r=at(y.last_reported),t=at(upd),off=v=>v===false||v===0,
 zi=v=>v.toLocaleString('ro',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
 return{t:'🚲 '+name,s:[free!=null?mobil_bici(free):'',y.num_docks_available!=null?'🅿 '+mobil_locuri(y.num_docks_available):'',d!=null?'la '+kmText(d):''].filter(Boolean).join(' · '),
  d:[x.address,off(y.is_renting)?'Închirierea este oprită acum.':'',off(y.is_returning)?'Returnarea este oprită acum.':'',t-r>864e5?'Stația nu a mai raportat din '+zi(r):isNaN(t)?'':'Date din '+zi(t)].filter(Boolean).join('\n'),
  la:x.lat,lo:x.lon,href:mobil_osm(x.lat,x.lon),hrefText:'📍 OpenStreetMap',lic}}
/* stațiile unui oraș: lângă un punct, altfel cu cele mai multe biciclete primele */
async function mobil_bikes(o,page,from,lead){const [,city,,,src,own]=o,[u,lic]=mobil_src(src),hd=u.includes('urbansharing')?mobil_CI:undefined;
 const g=(await mobil_get(u,3600,hd)).data,f={};for(const x of g.feeds||(g.en||g[Object.keys(g)[0]]).feeds)f[x.name]=x.url;
 const [si,ss]=await Promise.all([mobil_get(f.station_information,3600,hd),mobil_get(f.station_status,60,hd)]);
 const st=new Map(ss.data.stations.map(s=>[s.station_id,s]));let total=0;
 const l=si.data.stations.map(x=>{const y=st.get(x.station_id);if(!y||y.is_installed===false||y.is_installed===0||!Number.isFinite(x.lat)||!Number.isFinite(x.lon))return null;
   const free=y.num_vehicles_available!=null?y.num_vehicles_available:y.num_bikes_available,name=String((Array.isArray(x.name)?(x.name[0]||{}).text:x.name)||'Stație');total+=free||0;
   return{x,y,name,free,km:from?mobil_km(from,x.lat,x.lon):null}}).filter(Boolean).sort((a,b)=>from?a.km-b.km:(b.free||0)-(a.free||0)||a.name.localeCompare(b.name,'ro'));
 return{items:l.slice(page*30,page*30+30).map(s=>mobil_stCard(s,own||lic,ss.last_updated)),more:l.length>(page+1)*30,
  note:mobil_note(`${lead||''}${city}: ${mobil_nr(l.length,'stație','stații')}, ${mobil_bici(total)} acum.${total?'':' Poate fi închis pentru sezonul rece.'}`)}}
const mobil_bikeSubs=l=>l.map(o=>({id:o[0],n:o[1],load:({page})=>mobil_bikes(o,page)}));

/* ===== Trotinete și e-biciclete (GBFS cu licență deschisă) =====
   [id, oraș, la, lo, tip: e=Entur (sisteme), f=Flamingo, sursă] */
const mobil_SYS=[['oslo','Oslo',59.913,10.752,'e',['voioslo','rydeoslo']],['bergen','Bergen',60.392,5.325,'e',['rydebergen']],['kristiansand','Kristiansand',58.146,7.995,'e',['voikristiansand']],['stavanger','Stavanger',58.97,5.733,'e',['voistavanger','rydestavanger']],
 ['auckland','Auckland',-36.849,174.763,'f','auckland'],['wellington','Wellington',-41.289,174.776,'f','wellington'],['christchurch','Christchurch',-43.531,172.636,'f','christchurch']];
/* vehicule libere grupate pe zone de circa 250 m */
function mobil_zones(list,c,where,lic,page,lead){const g=new Map();
 for(const v of list){if(!Number.isFinite(v.la)||!Number.isFinite(v.lo))continue;const k=Math.round(v.la/.0025)+'|'+Math.round(v.lo/.004);let z=g.get(k);
  if(!z)g.set(k,z={n:0,la:0,lo:0,r:0,nr:0,bk:0,op:{}});z.n++;z.la+=v.la;z.lo+=v.lo;if(v.r>0){z.r+=v.r;z.nr++}if(v.bike)z.bk++;z.op[v.op]=(z.op[v.op]||0)+1}
 const zs=[...g.values()].map(z=>{z.la/=z.n;z.lo/=z.n;z.km=mobil_km(c,z.la,z.lo);return z}).sort((a,b)=>a.km-b.km);
 const veh=n=>mobil_nr(n,'vehicul liber','vehicule libere');
 const what=z=>z.bk===z.n?['🚲',mobil_bici(z.n)]:!z.bk?['🛴',mobil_nr(z.n,'trotinetă liberă','trotinete libere')]:['🛴',veh(z.n)];
 return{items:zs.slice(page*30,page*30+30).map(z=>{const [ic,w]=what(z),rg=z.nr?`autonomie medie ${Math.round(z.r/z.nr/1000)} km`:'';
   return{t:`${ic} ${w}`,s:[`${kmText(z.km)} ${mobil_dir(c,z.la,z.lo)} de ${where}`,rg,Object.keys(z.op).join(', ')].filter(Boolean).join(' · '),
    d:Object.entries(z.op).map(([o,n])=>`${o}: ${n}`).join('\n')+(z.bk&&z.bk<z.n?`\nDintre ele, biciclete: ${z.bk}`:''),la:z.la,lo:z.lo,href:mobil_osm(z.la,z.lo),hrefText:'📍 OpenStreetMap',lic}}),
  more:zs.length>(page+1)*30,note:mobil_note(`${lead||''}${list.length?`${veh(list.length)} în ${mobil_nr(zs.length,'zonă','zone')}.`:'acum nu sunt vehicule libere (iarna, unele orașe le retrag).'}`)}}
async function mobil_sys(o,page,from,lead){const [,city,la,lo,type,src]=o,c=from||{la,lo},where=from?'locul ales':'centru';
 if(type==='e'){const d=await mobil_gql('https://api.entur.io/mobility/v2/graphql',mobil_ET,
   'query($la:Float!,$lo:Float!,$s:[String]){vehicles(lat:$la,lon:$lo,range:2000,count:5000,systems:$s){lat lon currentRangeMeters isReserved isDisabled system{id} vehicleType{formFactor}}}',{la:+c.la.toFixed(3),lo:+c.lo.toFixed(3),s:src});
  const all=d.vehicles||[],l=all.filter(v=>!v.isReserved&&!v.isDisabled).map(v=>({la:v.lat,lo:v.lon,r:v.currentRangeMeters,bike:/BICYCLE/.test(v.vehicleType&&v.vehicleType.formFactor),op:/^voi/.test(v.system.id)?'Voi':'Ryde'}));
  return mobil_zones(l,c,where,'Voi/Ryde prin Entur · NLOD · grupate pe zone',page,`${lead||''}${city}, ${all.length<5000?'pe o rază de 2 km':'în imediata apropiere'}: `)}
 const b=`https://data.rideflamingo.com/gbfs/3/${src}/`,[vs,vt]=await Promise.all([mobil_get(b+'vehicle_status.json',60),mobil_get(b+'vehicle_types.json',3600)]);
 const bikes=new Set((vt.data.vehicle_types||[]).filter(t=>/bicycle/.test(t.form_factor)).map(t=>t.vehicle_type_id));
 const l=vs.data.vehicles.filter(v=>!v.is_reserved&&!v.is_disabled).map(v=>({la:v.lat,lo:v.lon,r:v.current_range_meters,bike:bikes.has(v.vehicle_type_id),op:'Flamingo'}));
 return mobil_zones(l,c,where,'Flamingo · CC BY 4.0 · grupate pe zone',page,`${lead||''}${city}: `)}

/* ===== Trenuri în direct ===== */
const mobil_TZ={fi:'Europe/Helsinki',ch:'Europe/Zurich',no:'Europe/Oslo'};
const mobil_TLIC={fi:'Fintraffic / digitraffic.fi · CC BY 4.0',ch:'opentransportdata.swiss · transport.opendata.ch',no:'Entur · NLOD'};
/* [id, nume, la, lo] */
const mobil_ST={
 fi:[['HKI','Helsinki',60.172,24.941],['TPE','Tampere',61.498,23.773],['TKU','Turku',60.453,22.253],['LH','Lahti',60.976,25.657],['JY','Jyväskylä',62.241,25.752],['KUO','Kuopio',62.897,27.678],['JNS','Joensuu',62.6,29.761],['OL','Oulu',65.012,25.484],['ROI','Rovaniemi',66.498,25.707]],
 ch:[['8503000','Zürich HB',47.378,8.54],['8507000','Berna',46.949,7.439],['8501008','Geneva',46.21,6.142],['8500010','Basel SBB',47.547,7.59],['8501120','Lausanne',46.517,6.629],['8505000','Lucerna',47.05,8.31],['8507492','Interlaken Ost',46.691,7.87],['8506302','St. Gallen',47.423,9.37],['8505300','Lugano',46.006,8.947],['8509000','Chur',46.853,9.529]],
 no:[['59872','Oslo S',59.91,10.753],['58211','Aeroportul Oslo',60.193,11.098],['59952','Drammen',59.74,10.205],['420','Lillehammer',61.115,10.461],['59983','Bergen',60.39,5.334],['61291','Stavanger',58.967,5.733],['61608','Kristiansand',58.146,7.988],['59977','Trondheim S',63.436,10.399],['58952','Bodø',67.287,14.391]]};
const mobil_fiNames=async()=>new Map((await mobil_gql('https://rata.digitraffic.fi/api/v2/graphql/graphql',mobil_UA,'{stations(where:{passengerTraffic:{equals:true}}){name shortCode location}}')).stations.map(s=>[s.shortCode,{n:s.name.replace(/ asema$/,''),la:s.location[1],lo:s.location[0]}]));
const mobil_DEPS={
 fi:async code=>{const names=await mobil_fiNames(),nm=c=>(names.get(c)||{}).n||c,
   j=await mobil_get(`https://rata.digitraffic.fi/api/v1/live-trains/station/${code}?arrived_trains=0&arriving_trains=0&departed_trains=0&departing_trains=20&include_nonstopping=false&train_categories=Long-distance,Commuter`,60,{headers:mobil_UA});
  return j.map(t=>{const r=t.timeTableRows,i=r.findIndex(x=>x.stationShortCode===code&&x.type==='DEPARTURE'&&x.trainStopping);if(i<0)return null;const d=r[i];
    return{at:Date.parse(d.scheduledTime),est:Date.parse(d.liveEstimateTime||d.actualTime),dest:nm(r[r.length-1].stationShortCode),line:t.commuterLineID?'Linia '+t.commuterLineID:t.trainType+' '+t.trainNumber,track:d.commercialTrack,delay:d.differenceInMinutes||0,cancel:t.cancelled||d.cancelled,
     stops:r.slice(i+1).filter(x=>x.type==='ARRIVAL'&&x.trainStopping&&x.commercialStop).map(x=>mobil_hm(x.scheduledTime,mobil_TZ.fi)+' '+nm(x.stationShortCode))}}).filter(Boolean)},
 ch:async id=>{const j=await mobil_get(`https://transport.opendata.ch/v1/stationboard?id=${id}&limit=20&transportations%5B%5D=train`,60);
  return j.stationboard.map(x=>{const s=x.stop,p=s.prognosis||{};return{at:s.departureTimestamp*1000,est:Date.parse(String(p.departure||'').replace(/([+-]\d\d)(\d\d)$/,'$1:$2')),dest:x.to,line:`${x.category||''} ${x.number||''}`.trim(),track:p.platform||s.platform,delay:s.delay||0,
    stops:(x.passList||[]).slice(1).filter(a=>a.station&&a.station.name&&a.arrivalTimestamp).map(a=>mobil_hm(a.arrivalTimestamp*1000,mobil_TZ.ch)+' '+a.station.name)}})},
 no:async id=>{const d=await mobil_gql('https://api.entur.io/journey-planner/v3/graphql',mobil_ET,
   'query($id:String!){stopPlace(id:$id){estimatedCalls(numberOfDepartures:20,timeRange:43200,whiteListedModes:[rail]){aimedDepartureTime expectedDepartureTime cancellation destinationDisplay{frontText} quay{publicCode} serviceJourney{id line{publicCode authority{name}}}}}}',{id:'NSR:StopPlace:'+id});
  return d.stopPlace.estimatedCalls.map(c=>{const at=Date.parse(c.aimedDepartureTime),est=Date.parse(c.expectedDepartureTime),line=c.serviceJourney.line;
   return{at,est,dest:(c.destinationDisplay||{}).frontText,line:[line.publicCode,(line.authority||{}).name].filter(Boolean).join(' '),track:(c.quay||{}).publicCode,delay:Math.round((est-at)/6e4),cancel:c.cancellation,act:['🚉 Opririle trenului',()=>mobil_stopsNO(c.serviceJourney.id,c.aimedDepartureTime.slice(0,10))]}})}};
function mobil_stopList(box,l){if(box.isConnected)box.replaceChildren(...(l.length?[el('ul',{},...l.map(x=>el('li',{textContent:x})))]:[P('Nu am primit opririle.')]))}
async function mobil_stopsNO(id,date){const box=mobil_box();if(!box)return;
 try{const d=await mobil_gql('https://api.entur.io/journey-planner/v3/graphql',mobil_ET,'query($id:String!,$d:Date){serviceJourney(id:$id){estimatedCalls(date:$d){quay{stopPlace{name}} aimedDepartureTime cancellation}}}',{id,d:date});
  mobil_stopList(box,((d.serviceJourney||{}).estimatedCalls||[]).map(c=>`${mobil_hm(c.aimedDepartureTime,mobil_TZ.no)} ${c.quay.stopPlace.name}${c.cancellation?' — anulat':''}`))}
 catch(e){if(box.isConnected)box.replaceChildren(P('Nu am putut încărca opririle.'))}}
/* tabela unei gări: întâi gara (cu hartă), apoi plecările */
async function mobil_board(cc,id,name,la,lo,lead){const deps=(await mobil_DEPS[cc](id)).sort((a,b)=>a.at-b.at),lic=mobil_TLIC[cc],tz=mobil_TZ[cc];
 return{items:[{t:'🚉 '+name,s:deps.length?`${mobil_nr(deps.length,'plecare','plecări')} în direct (ora locală)`:'Nicio plecare anunțată acum',la,lo,href:mobil_osm(la,lo),hrefText:'📍 OpenStreetMap',lic}].concat(deps.map(x=>({
   t:`${mobil_hm(x.at,tz)} → ${x.dest||'?'}`,
   s:[x.line,x.track?'peron '+x.track:'',x.cancel?'⛔ ANULAT':x.delay>0?`⏱ +${x.delay} min${x.est?' (circa '+mobil_hm(x.est,tz)+')':''}`:'la timp'].filter(Boolean).join(' · '),
   d:x.stops&&x.stops.length?'Opriri:\n'+x.stops.join('\n'):'',actions:x.act?[x.act]:[],lic}))),note:mobil_note(lead||`Plecările din ${name}.`)}}
async function mobil_fiMoving(){const d=await mobil_gql('https://rata.digitraffic.fi/api/v2/graphql/graphql',mobil_UA,'{currentlyRunningTrains(where:{or:[{trainType:{trainCategory:{name:{equals:"Long-distance"}}}},{trainType:{trainCategory:{name:{equals:"Commuter"}}}}]}){trainNumber commuterLineid trainType{name} trainLocations(orderBy:{timestamp:DESCENDING},take:1){speed location} first:timeTableRows(orderBy:{scheduledTime:ASCENDING},take:1){station{name}} last:timeTableRows(orderBy:{scheduledTime:DESCENDING},take:1){station{name} differenceInMinutes}}}');
 const st=r=>((r&&r[0]&&r[0].station&&r[0].station.name)||'?').replace(/ asema$/,'');
 const l=d.currentlyRunningTrains.filter(t=>t.trainLocations[0]).map(t=>{const p=t.trainLocations[0],late=t.last[0]&&t.last[0].differenceInMinutes;
   return{v:p.speed,t:`🚆 ${t.commuterLineid?'Linia '+t.commuterLineid:t.trainType.name+' '+t.trainNumber} → ${st(t.last)}`,s:[`${p.speed} km/h`,'din '+st(t.first),late>0?`sosire estimată cu +${late} min`:''].filter(Boolean).join(' · '),la:p.location[1],lo:p.location[0],lic:mobil_TLIC.fi}}).sort((a,b)=>b.v-a.v);
 return{items:l,note:mobil_note(`${mobil_nr(l.length,'tren de călători','trenuri de călători')} pe traseu în Finlanda (cele mai rapide primele), toate pe hartă.`)}}
const mobil_trainSubs=cc=>mobil_ST[cc].map(([id,n,la,lo])=>({id,n,load:()=>mobil_board(cc,id,n,la,lo)}));

/* ===== Nave în Marea Baltică (AIS, Fintraffic) ===== */
const mobil_PORTS=[['helsinki','Helsinki',60.15,24.95,30],['tallinn','Tallinn',59.47,24.75,30],['turku','Turku și arhipelag',60.3,22.1,45],['aland','Åland (Mariehamn)',60.08,19.95,45],['kotka','Kotka–Hamina',60.45,27,35],['vaasa','Vaasa–Pori',62.35,21.3,100],['oulu','Oulu–Kemi (nord)',65.35,24.7,90]];
const mobil_MID={205:'BE',207:'BG',209:'CY',210:'CY',211:'DE',212:'CY',215:'MT',218:'DE',219:'DK',220:'DK',224:'ES',225:'ES',226:'FR',227:'FR',228:'FR',229:'MT',230:'FI',231:'FO',232:'GB',233:'GB',234:'GB',235:'GB',236:'GI',237:'GR',238:'HR',239:'GR',240:'GR',241:'GR',244:'NL',245:'NL',246:'NL',247:'IT',248:'MT',249:'MT',251:'IS',255:'PT',256:'MT',257:'NO',258:'NO',259:'NO',261:'PL',263:'PT',264:'RO',265:'SE',266:'SE',271:'TR',272:'UA',273:'RU',275:'LV',276:'EE',277:'LT',304:'AG',305:'AG',308:'BS',309:'BS',311:'BS',312:'BZ',314:'BB',338:'US',341:'KN',351:'PA',352:'PA',353:'PA',354:'PA',355:'PA',356:'PA',357:'PA',366:'US',367:'US',368:'US',369:'US',370:'PA',371:'PA',372:'PA',373:'PA',374:'PA',375:'VC',376:'VC',377:'VC',412:'CN',413:'CN',414:'CN',538:'MH',563:'SG',564:'SG',565:'SG',566:'SG',636:'LR',637:'LR'};
const mobil_STAT={0:'în mers',1:'la ancoră',2:'fără control',3:'manevră limitată',4:'limitată de pescaj',5:'acostată',6:'eșuată',7:'pescuiește',8:'sub pânze'};
const mobil_kind=t=>t>=60&&t<70?['⛴','pasageri']:t>=70&&t<80?['🚢','marfă']:t>=80&&t<90?['🛢','tanc']:t>=40&&t<50?['🚤','navă rapidă']:t===30?['🎣','pescuit']:t===36?['⛵','cu pânze']:t===37?['🛥','agrement']:t===51?['🛟','salvare']:t===31||t===32||t===52?['⚓','remorcher']:t===50?['⚓','pilot']:t===55?['🚓','autorități']:t===35?['⚓','militară']:['⚓','altă navă'];
async function mobil_ships(){const from=Math.floor((Date.now()-18e5)/3e5)*3e5;
 const [pos,ves]=await Promise.all([mobil_get('https://meri.digitraffic.fi/api/ais/v1/locations?from='+from,60,{headers:mobil_UA}),mobil_get('https://meri.digitraffic.fi/api/ais/v1/vessels',900,{headers:mobil_UA})]);
 const info=new Map(ves.map(v=>[v.mmsi,v]));
 return pos.features.map(f=>{const p=f.properties,c=f.geometry.coordinates,v=info.get(f.mmsi)||{};return{mmsi:f.mmsi,la:c[1],lo:c[0],sog:p.sog<102?p.sog:null,nav:p.navStat,at:p.timestampExternal,v}})}
function mobil_ship(x){const v=x.v,[ic,kind]=mobil_kind(v.shipType),name=String(v.name||'').trim()||'MMSI '+x.mmsi,cc=mobil_MID[Math.floor(x.mmsi/1e6)],dest=String(v.destination||'').trim(),e=v.eta||0,two=n=>String(n).padStart(2,'0'),
  eh=(e>>6)&31,em=e&63,eta=e>>16>=1&&e>>16<=12&&((e>>11)&31)?`${two((e>>11)&31)}.${two(e>>16)}${eh<24&&em<60?` ${two(eh)}:${two(em)} UTC`:''}`:'',len=(v.referencePointA||0)+(v.referencePointB||0),wid=(v.referencePointC||0)+(v.referencePointD||0),
  sp=x.sog!=null?mobil_nr(Math.round(x.sog*10)/10,'nod','noduri'):'';
 return{t:`${ic} ${name}`,s:[kind,sp,dest?'spre '+dest:''].filter(Boolean).join(' · '),
  d:[cc?'Pavilion: '+cName(cc):'',mobil_STAT[x.nav]?'Stare: '+mobil_STAT[x.nav]:'',dest?'Destinație declarată: '+dest:'',eta?'Sosire declarată: '+eta:'',len?`Lungime ${len} m, lățime ${wid} m`:'',v.draught?`Pescaj ${(v.draught/10).toLocaleString('ro')} m`:'',v.imo?'IMO '+v.imo:'',v.callSign?'Indicativ '+v.callSign:'','MMSI '+x.mmsi,x.at?'Poziție din '+mobil_hm(x.at,'Europe/Helsinki')+' (ora Finlandei)':''].filter(Boolean).join('\n'),
  la:x.la,lo:x.lo,lic:'Fintraffic / digitraffic.fi · CC BY 4.0'}}
/* alege navele, întâi cele în mers */
async function mobil_sea(pick,page,lead){const l=(await mobil_ships()).filter(pick).sort((a,b)=>(b.sog||0)-(a.sog||0));
 return{items:l.slice(page*30,page*30+30).map(mobil_ship),more:l.length>(page+1)*30,note:mobil_note(`${lead||''}${mobil_nr(l.length,'navă','nave')} (${l.filter(x=>x.sog>1).length} în mers), cu poziții din ultima jumătate de oră.`)}}
const mobil_port=([,n,la,lo,r],page,lead)=>mobil_sea(x=>km([la,lo],[x.la,x.lo])<=r,page,lead||`Lângă ${n} (${r} km): `);

/* ===== Lângă locul ales ===== */
const mobil_near=(l,p)=>l.map(x=>[mobil_km(p,x[2],x[3]),x]).sort((a,b)=>a[0]-b[0])[0];
const mobil_NEAR=[
 {id:'bk',ic:'🚲',n:'Biciclete',load:async({page})=>{const p=mobil_place(),[d,o]=mobil_near(mobil_RO.concat(mobil_LUME),p),close=d<25;
   return mobil_bikes(o,page,close?p:null,close?'':`Lângă ${p.n} nu există un flux deschis; cel mai apropiat e la ${kmText(d)}. `)}},
 {id:'sc',ic:'🛴',n:'Trotinete și e-biciclete',load:async({page})=>{const p=mobil_place(),[d,s]=mobil_near(mobil_SYS,p),close=d<20;
   return mobil_sys(s,page,close?p:null,close?(s[4]==='e'?'Poziția locului ales (rotunjită) pleacă spre Entur. ':''):`Lângă ${p.n} nu există un flux deschis; cel mai apropiat e la ${kmText(d)}. `)}},
 {id:'tr',ic:'🚆',n:'Gara apropiată',load:async()=>{const p=mobil_place(),names=await mobil_fiNames().catch(()=>new Map());
   const all=[];for(const cc of['ch','no'])for(const [id,n,la,lo] of mobil_ST[cc])all.push([cc,id,la,lo,n]);
   for(const [id,s] of names)all.push(['fi',id,s.la,s.lo,s.n]);
   const [d,[cc,id,la,lo,n]]=mobil_near(all,p);
   return mobil_board(cc,id,n,la,lo,`Cea mai apropiată gară cu plecări în direct de ${p.n}: ${n}, la ${kmText(d)}.${d>100?' Aici avem doar Finlanda, Elveția și Norvegia; pentru alte țări vezi „Transport public”.':''}`)}},
 {id:'sh',ic:'🚢',n:'Nave',load:async({page})=>{const p=mobil_place();
   if(p.la>57.5&&p.la<66&&p.lo>17&&p.lo<30.5)return mobil_sea(x=>mobil_km(p,x.la,x.lo)<=40,page,`Lângă ${p.n} (40 km): `);
   return mobil_port(mobil_PORTS[0],page,`${p.n} e în afara zonei acoperite (Golful Finlandei și Golful Botnic). Lângă Helsinki: `)}}];

function mobil_mount(){start();
 const h=hub({key:'ubq_mobil',layer:()=>xL,
  intro:'Biciclete, trotinete, trenuri și nave în direct, din date deschise. Lista se încarcă numai când o deschizi.',
  cats:[
   {id:'near',ic:'📍',n:'Lângă locul ales',subs:mobil_NEAR},
   {id:'ro',ic:'🇷🇴',n:'Biciclete în România',subs:mobil_bikeSubs(mobil_RO)},
   {id:'lume',ic:'🚲',n:'Biciclete în lume',subs:mobil_bikeSubs(mobil_LUME)},
   {id:'sc',ic:'🛴',n:'Trotinete și e-biciclete',subs:mobil_SYS.map(o=>({id:o[0],n:o[1],load:({page})=>mobil_sys(o,page)}))},
   {id:'fi',ic:'🚆',n:'Trenuri Finlanda',subs:[{id:'mv',ic:'🗺',n:'Pe traseu acum',load:mobil_fiMoving},...mobil_trainSubs('fi')]},
   {id:'ch',ic:'🚆',n:'Trenuri Elveția',subs:mobil_trainSubs('ch')},
   {id:'no',ic:'🚆',n:'Trenuri Norvegia',subs:mobil_trainSubs('no')},
   {id:'nave',ic:'🚢',n:'Nave în Baltica',subs:[...mobil_PORTS.map(o=>({id:o[0],n:o[1],load:({page})=>mobil_port(o,page)})),
     {id:'ferry',ic:'⛴',n:'Feriboturi în mers',load:({page})=>mobil_sea(x=>x.v.shipType>=60&&x.v.shipType<70&&x.sog>2,page,'Nave de pasageri în mers: ')},
     {id:'cargo',ic:'📦',n:'Marfă și tancuri în mers',load:({page})=>mobil_sea(x=>x.v.shipType>=70&&x.v.shipType<90&&x.sog>2,page,'Cargouri și tancuri în mers: ')}]}],
  foot:[hub_link('nextbike (CC0 1.0)','https://creativecommons.org/publicdomain/zero/1.0/',''),
   hub_link('JCDecaux (Licence Ouverte)','https://developer.jcdecaux.com/files/Open-Licence-fr.pdf',''),
   hub_link('docomo bike share / ODPT (CC BY 4.0)','https://creativecommons.org/licenses/by/4.0/',''),
   hub_link('Oslo Bysykkel (NLOD 2.0)','https://oslobysykkel.no/en/open-data/realtime',''),
   hub_link('City of Toronto (Open Government Licence – Toronto)','https://open.toronto.ca/open-data-licence/',''),
   hub_link('Flamingo (CC BY 4.0)','https://data.rideflamingo.com/gbfs/3/manifest.json',''),
   hub_link('Beryl (CDLA-Permissive 2.0)','https://cdla.dev/permissive-2-0/',''),
   hub_link('levélo (ODbL)','https://opendatacommons.org/licenses/odbl/1-0/',''),
   hub_link('Entur (NLOD)','https://data.norge.no/nlod/en/2.0',''),
   hub_link('Fintraffic / digitraffic.fi (CC BY 4.0)','https://www.digitraffic.fi/en/terms-of-service/',''),
   hub_link('opentransportdata.swiss','https://opentransportdata.swiss/en/terms-of-use/',''),
   hub_link('transport.opendata.ch','https://transport.opendata.ch/','')]});
 panel('🚲 Mobilitate în direct',h)}
function mod_mobil(){mobil_mount()}
