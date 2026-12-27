const nature_API='https://api.inaturalist.org/v1/observations';
const nature_LIC='cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nd,cc-by-nc-sa,cc-by-nc-nd';
const nature_GROUPS=[['','🌍 Toate'],['Aves','🐦 Păsări'],['Mammalia','🦊 Mamifere'],['Amphibia,Reptilia','🐸 Amfibieni și reptile'],['Insecta,Arachnida','🦋 Insecte și păianjeni'],['Actinopterygii,Mollusca,Animalia','🐟 Alte animale'],['Plantae','🌿 Plante'],['Fungi','🍄 Ciuperci']];
function mod_nature(){start();
 let i=hereCam(),grp='',rad=25,snd=false,seq=0,aud=null,ab=null,layer=[];
 const lang=typeof UL==='string'?UL:'ro';
 const https=u=>/^https:\/\//.test(u||'')?u:'';
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const lic=c=>c?(c==='cc0'?'CC0 (domeniu public)':c.toUpperCase().replace('CC-','CC ')):'';
 const credit=(kind,m,who)=>`${kind}: ${m.attribution||who} · ${lic(m.license_code)}`;
 const day=s=>{const d=new Date(s+'T12:00:00');return isNaN(d)?'dată necunoscută':d.toLocaleDateString('ro')};
 const quiet=()=>{if(aud){aud.a.pause();aud.b.textContent=aud.t;aud=null}};
 const where=P(''),st=P(''),list=el('div',{className:'natlist'});
 st.setAttribute('role','status');
 const soundBtn=(s,who)=>{const t='▶ Ascultă sunetul',b=B(t,()=>{if(aud&&aud.b===b)return quiet();quiet();const a=new Audio(https(s.file_url));aud={a,b,t};b.textContent='⏹ Oprește sunetul';
   const fail=()=>{if(aud?.a!==a)return;quiet();b.textContent='Sunetul nu poate fi redat aici'};a.onended=()=>{if(aud?.a===a)quiet()};a.onerror=fail;a.play().catch(fail)});return b};
 const card=o=>{const tx=o.taxon||{},common=tx.preferred_common_name||'',sci=tx.name||'',name=common||sci||'Specie neidentificată',who=o.user?.name||o.user?.login||'autor necunoscut';
  const ph=(o.photos||[]).find(p=>p?.license_code&&https(p.url)),so=(o.sounds||[]).find(s=>s?.license_code&&https(s.file_url)),url=https(o.uri)||'https://www.inaturalist.org/observations/'+encodeURIComponent(o.id);
  const c=o.geojson?.coordinates,pos=Array.isArray(c)&&Number.isFinite(c[0])&&Number.isFinite(c[1])?[c[1],c[0]]:null;
  const img=()=>{const m=el('img',{src:ph.url.replace('/square.','/medium.'),alt:name,loading:'lazy'});m.style.cssText='display:block;width:100%;max-width:360px;border-radius:8px';return m};
  const art=el('article',{},el('b',{textContent:name}),el('div',{textContent:`${common&&sci?sci+' · ':''}${day(o.observed_on)}${o.place_guess?' · '+o.place_guess:''}${o.obscured?' · poziție aproximativă (protejată)':''}`}));
  art.style.cssText='margin:10px 0;padding:10px;border:1px solid #8884;border-radius:10px';
  if(ph)art.append(img(),el('small',{textContent:credit('Foto',ph,who)}));
  if(so)art.append(el('div',{className:'bar'},soundBtn(so,who)),el('small',{textContent:credit('Sunet',so,who)}));
  const acts=el('div',{className:'bar'},link('Observația pe iNaturalist',url));
  if(map&&pos){const pop=()=>{const d=el('div',{},el('b',{textContent:name}),el('div',{textContent:day(o.observed_on)+(o.obscured?' · poziție aproximativă':'')}));
     if(ph){const m=img();m.style.width='180px';d.append(m,el('small',{textContent:credit('Foto',ph,who)}),el('br'))}
     d.append(link('Detalii',url));return d};
   const mk=L.circleMarker(pos,{radius:7,color:tx.iconic_taxon_name==='Plantae'?'#15803d':tx.iconic_taxon_name==='Aves'?'#2563eb':'#d97706'}).bindPopup(pop,{maxWidth:220}).addTo(xL);layer.push(mk);
   acts.append(B('📍 Arată pe hartă',()=>{map.setView(pos,13);mk.openPopup();reveal($('map'));map.invalidateSize();$('map').scrollIntoView({block:'center'})}))}
  art.append(acts);return art};
 const load=async()=>{const n=++seq;ab?.abort();const ctl=ab=new AbortController();const tm=setTimeout(()=>ctl.abort(),20000);
  quiet();layer.forEach(m=>m.remove());layer=[];list.replaceChildren();
  where.textContent=`${i.n}${i.c?' · '+i.c:''} · rază ${rad} km`;st.textContent='Caut observații recente…';
  const q=new URLSearchParams({lat:(+i.la).toFixed(3),lng:(+i.lo).toFixed(3),radius:rad,order_by:'observed_on',order:'desc',per_page:60,locale:lang,verifiable:'true',captive:'false'});
  if(grp)q.set('iconic_taxa',grp);
  if(snd){q.set('sounds','true');q.set('sound_license',nature_LIC)}else{q.set('photos','true');q.set('photo_license',nature_LIC)}
  try{const r=await fetch(nature_API+'?'+q,{signal:ctl.signal});
   if(r.status===429)throw Error('429');if(!r.ok)throw Error(r.status);
   const j=await r.json();if(n!==seq||!list.isConnected)return;
   if(!Array.isArray(j?.results))throw Error('format');
   const res=j.results.filter(o=>o&&typeof o==='object');
   if(!res.length){st.textContent='Nicio observație găsită aici pentru acest filtru. Mărește raza sau alege altă categorie.';return}
   list.replaceChildren(...res.map(card));
   st.textContent=`Cele mai recente ${res.length} observații din ${(+j.total_results||res.length).toLocaleString('ro')} (după data observării).`;
  }catch(e){if(n!==seq||!list.isConnected)return;
   st.textContent=e.message==='429'?'iNaturalist cere o pauză (prea multe cereri). Încearcă peste un minut.':'Nu am putut încărca observațiile de la iNaturalist. Verifică rețeaua și încearcă din nou.'}
  finally{clearTimeout(tm)}};
 const toggle=(items,cur,set)=>{const bar=el('div',{className:'bar exp'});const bs=items.map(([v,t])=>{const b=B(t,()=>{set(v);bs.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));b.style.outline='2px solid #22c55e';bs.forEach(x=>{if(x!==b)x.style.outline=''});load()});b.setAttribute('aria-pressed',String(v===cur));if(v===cur)b.style.outline='2px solid #22c55e';return b});bar.append(...bs);return bar};
 const sb=B('🔊 Numai cu sunet: nu',()=>{snd=!snd;sb.textContent='🔊 Numai cu sunet: '+(snd?'da':'nu');sb.setAttribute('aria-pressed',String(snd));load()});
 onStop(()=>{seq++;ab?.abort();quiet()});
 panel('🌿 Natură în jur',P('Păsări, animale, plante și ciuperci observate recent de oameni în apropierea locului ales.'),where,
  toggle(nature_GROUPS,grp,v=>grp=v),toggle([[5,'5 km'],[25,'25 km'],[100,'100 km'],[500,'500 km']],rad,v=>rad=v),
  el('div',{className:'bar'},sb,...(map?[B('🗺 Caută în centrul hărții',()=>{const c=map.getCenter().wrap();i={la:c.lat,lo:c.lng,n:`Centrul hărții (${c.lat.toFixed(2)}, ${c.lng.toFixed(2)})`,c:''};load()})]:[])),
  st,list,
  el('small',{textContent:'Date: iNaturalist și observatorii săi. Sunt afișate numai fotografiile și sunetele cu licență Creative Commons, cu autorul indicat. Identificările pot fi neconfirmate. Nu deranja animalele și nu culege plante după aceste puncte.'}),
  el('div',{className:'bar exp'},link('iNaturalist','https://www.inaturalist.org/'),link('GBIF (arhiva mondială)','https://www.gbif.org/occurrence/map')));
 if(map&&Number.isFinite(+i.la))map.setView([i.la,i.lo],10);
 load()}
