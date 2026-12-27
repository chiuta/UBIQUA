/* Sunetele locului: înregistrări de teren din proiectul radio aporee ::: maps, arhivate pe Internet Archive */
function mod_sounds(){start();
 let i=placeNow(),rad=25,seq=0,pseq=0,ab=null,found=[],shown=0,cur=-1,marks=[];
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const one=v=>Array.isArray(v)?v[0]:v;
 const lic=u=>{const m=/creativecommons\.org\/(licenses|publicdomain)\/([a-z-]+)(?:\/(\d\.\d))?/i.exec(u||'');if(!m)return'';const k=m[2].toLowerCase();
  return m[1].toLowerCase()==='publicdomain'?(k==='zero'?'CC0 (domeniu public)':'Domeniu public'):'CC '+k.toUpperCase()+(m[3]?' '+m[3]:'')};
 const where=P(''),st=P(''),now=P(''),audio=el('audio',{controls:true,preload:'none'}),list=el('div'),more=B('Mai multe',()=>page());
 st.setAttribute('role','status');now.setAttribute('role','status');audio.style.cssText='display:block;width:100%';now.hidden=audio.hidden=more.hidden=true;
 /* arhiva ține coordonatele ca text, iar căutarea ignoră semnul minus: cerem gradele întregi (fără semn) și filtrăm după distanță */
 const degs=(v,d)=>{const a=v-d,b=v+d,lo=a<=0&&b>=0?0:Math.min(Math.abs(a),Math.abs(b)),hi=Math.max(Math.abs(a),Math.abs(b)),r=[];for(let k=Math.floor(lo);k<=Math.floor(hi)&&r.length<60;k++)r.push(k);return r};
 const range=(f,a)=>'('+a.map(k=>`${f}:["${k}." TO "${k}/"]`).join(' OR ')+')';
 const fetchIn=async(r,signal)=>{const dy=r/111,dx=r/(111*Math.max(Math.cos(i.la*Math.PI/180),.1));
  const q=new URLSearchParams({q:`collection:radio-aporee-maps AND ${range('latitude',degs(i.la,dy))} AND ${range('longitude',degs(i.lo,dx))}`,rows:'1000',output:'json'});
  for(const f of['identifier','title','latitude','longitude','licenseurl'])q.append('fl[]',f);
  const res=await fetch('https://archive.org/advancedsearch.php?'+q,{signal});if(!res.ok)throw Error(res.status);
  const docs=(await res.json())?.response?.docs;if(!Array.isArray(docs))throw Error('format');
  return docs.map(d=>{const id=one(d?.identifier),la=parseFloat(one(d?.latitude)),lo=parseFloat(one(d?.longitude)),l=lic(one(d?.licenseurl));
    if(!/^[\w.-]+$/.test(id||'')||!Number.isFinite(la)||!Number.isFinite(lo)||!l)return null;
    return{id,la,lo,lic:l,title:String(one(d.title)||'Înregistrare fără titlu').slice(0,160),d:km([i.la,i.lo],[la,lo])}}).filter(x=>x&&x.d<=r).sort((a,b)=>a.d-b.d)};
 const goMap=x=>{map.setView([x.la,x.lo],15);x.mk?.openPopup();reveal($('map'));map.invalidateSize();$('map').scrollIntoView({block:'center'})};
 const card=(x,k)=>{const b=B('▶ Ascultă',()=>play(k));b.setAttribute('aria-label','Ascultă: '+x.title);
  const art=el('article',{},el('b',{textContent:x.title}),el('div',{textContent:`${kmText(x.d)} · ${x.lic}`}),el('div',{className:'bar'},b,...(map?[B('📍 Pe hartă',()=>goMap(x))]:[]),link('Pagina','https://archive.org/details/'+encodeURIComponent(x.id))));
  art.style.cssText='margin:8px 0;padding:8px;border:1px solid #8884;border-radius:10px';return art};
 const page=()=>{const to=Math.min(found.length,shown+20);for(;shown<to;shown++)list.append(card(found[shown],shown));more.hidden=shown>=found.length};
 const play=async k=>{if(k<0||k>=found.length)return;const x=found[k],n=++pseq;cur=k;now.hidden=audio.hidden=false;now.textContent='Se încarcă: '+x.title+'…';
  try{const res=await fetch('https://archive.org/metadata/'+encodeURIComponent(x.id),{signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(res.status);
   const j=await res.json();if(n!==pseq||!audio.isConnected)return;
   const fs=(j?.files||[]).filter(f=>/\.(mp3|ogg)$/i.test(f?.name||'')),best=fs.find(f=>/mp3$/i.test(f.name)&&f.source==='original')||fs.find(f=>/mp3$/i.test(f.name))||fs[0];
   if(!best)throw Error('fără audio');
   const who=[best.artist,j.metadata?.creator].map(one).find(v=>typeof v==='string'&&v.trim()&&!v.includes('@'))||'';
   audio.src='https://archive.org/download/'+encodeURIComponent(x.id)+'/'+best.name.split('/').map(encodeURIComponent).join('/');
   now.textContent=`🎧 ${x.title} · ${who?who.slice(0,80)+' · ':''}${x.lic} · ${kmText(x.d)}`;
   au.pause();$('pl')?.querySelector('video')?.pause();
   await audio.play();
  }catch(e){if(n!==pseq||!audio.isConnected)return;now.textContent=e.name==='NotAllowedError'?'▶ Apasă butonul de redare de mai jos.':'Nu pot reda înregistrarea „'+x.title+'” acum. Încearcă alta sau deschide pagina ei.'}};
 audio.onended=()=>play(cur+1);
 const load=async()=>{const n=++seq;ab?.abort();const ctl=ab=new AbortController();const tm=setTimeout(()=>ctl.abort(),30000);
  pseq++;audio.pause();audio.removeAttribute('src');audio.load();now.hidden=audio.hidden=true;cur=-1;
  marks.forEach(m=>m.remove());marks=[];found=[];shown=0;list.replaceChildren();more.hidden=true;
  where.textContent=`${i.n}${i.c?' · '+i.c:''}`;st.textContent='Caut înregistrări în apropiere…';
  try{let r=rad,f=await fetchIn(r,ctl.signal);
   while(!f.length&&r<500){r=r<25?25:r<100?100:500;if(n!==seq)return;st.textContent=`Nimic mai aproape; caut pe o rază de ${r} km…`;f=await fetchIn(r,ctl.signal)}
   if(n!==seq||!list.isConnected)return;found=f;
   if(!f.length){st.textContent=`Nu am găsit înregistrări cu licență liberă pe o rază de ${r} km.`;return}
   st.textContent=`${f.length} înregistrări pe o rază de ${r} km, cele mai apropiate primele. După ce se termină una, continuă cu următoarea.`;page();
   if(map){f.slice(0,200).forEach((x,k)=>{x.mk=L.circleMarker([x.la,x.lo],{radius:6,color:'#7c3aed'}).bindPopup(()=>el('div',{},el('b',{textContent:x.title}),el('br'),B('▶ Ascultă',()=>play(k)))).addTo(xL);marks.push(x.mk)});map.setView([i.la,i.lo],r<=5?13:r<=25?11:r<=100?9:7)}
  }catch(e){if(n!==seq||!list.isConnected)return;st.textContent='Nu am putut citi arhiva (rețea sau server ocupat). Încearcă din nou.'}
  finally{clearTimeout(tm)}};
 const rbar=el('div',{className:'bar exp'}),rb=[5,25,100,500].map(v=>{const b=B(v+' km',()=>{rad=v;mark();load()});b.dataset.v=v;return b});rbar.append(...rb);
 const mark=()=>rb.forEach(b=>{const on=+b.dataset.v===rad;b.setAttribute('aria-pressed',String(on));b.style.outline=on?'2px solid #22c55e':''});mark();
 const at=(la,lo,name)=>{i={la,lo,n:name,c:''};load()};
 onStop(()=>{seq++;pseq++;ab?.abort();audio.pause()});
 panel('🔔 Sunetele locului',P('Sunete înregistrate pe teren de oameni din toată lumea, aproape de locul ales: piețe, gări, păduri, clopote, valuri.'),where,
  el('div',{className:'bar exp'},B('📍 Poziția mea',()=>whereAmI().then(p=>{if(p&&list.isConnected)at(p.la,p.lo,p.n)})),...(map?[B('🗺 Caută în centrul hărții',()=>{const c=map.getCenter().wrap();at(c.lat,c.lng,`Centrul hărții (${c.lat.toFixed(2)}, ${c.lng.toFixed(2)})`)})]:[])),
  rbar,now,audio,st,list,more,
  el('small',{textContent:'Date: proiectul radio aporee ::: maps, prin Internet Archive; fiecare înregistrare are autorul și licența Creative Commons indicate. Spre archive.org pleacă numai gradele întregi ale zonei, nu poziția exactă.'}),
  el('div',{className:'bar exp'},link('radio aporee ::: maps','https://aporee.org/maps/'),link('Colecția pe Internet Archive','https://archive.org/details/radio-aporee-maps')));
 load()}
