/* Live pe PeerTube: numai transmisiunile locale ale unor instanțe instituționale alese (fără indexuri globale) */
const ptlive_HOSTS=[['garr.tv','GARR (rețeaua de cercetare din Italia)'],['video.blender.org','Blender'],['framatube.org','Framasoft'],['videos.trom.tf','TROM'],['peertube.debian.social','Debian'],['video.linux.it','Italian Linux Society'],['media.fsfe.org','FSFE'],['tube-institutionnel.apps.education.fr','Ministerul Educației din Franța'],['peertube.heise.de','heise']];
function mod_ptlive(){start();
 let seq=0,ab=null,found=[];
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const st=P(''),list=el('div');st.setAttribute('role','status');list.style.cssText='display:flex;flex-wrap:wrap;gap:10px';
 const entry=v=>({name:v.name,sub:v.org+(v.lic?' · '+v.lic:''),kind:'p',urls:[v.embed],page:v.page});
 const watch=v=>{vlist=found.map(entry);show(found.indexOf(v));$('player').scrollIntoView({block:'nearest'})};
 const card=v=>{const art=el('article');art.style.cssText='flex:1 1 220px;max-width:340px;padding:8px;border:1px solid #8884;border-radius:10px';
  if(v.thumb){const m=el('img',{src:v.thumb,alt:'',loading:'lazy',onerror:()=>m.remove()});m.style.cssText='display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:6px';art.append(m)}
  const b=B('▶ Privește',()=>watch(v));b.setAttribute('aria-label','Privește: '+v.name);
  art.append(el('b',{textContent:v.name}),el('div',{textContent:[v.channel,v.org,v.lic].filter(Boolean).join(' · ')}),el('div',{className:'bar'},b,link('Pagina',v.page)));return art};
 const one=async([host,org],signal)=>{const res=await fetch(`https://${host}/api/v1/videos?isLive=true&isLocal=true&nsfw=false&count=30&sort=-publishedAt`,{signal});if(!res.ok)throw Error(res.status);
  const d=(await res.json())?.data;if(!Array.isArray(d))throw Error('format');
  return d.filter(v=>v&&v.isLive&&!v.nsfw&&/^[\w-]+$/.test(v.shortUUID||'')&&/^[\w-]+$/.test(v.uuid||'')).map(v=>({org,name:String(v.name||'Transmisiune').slice(0,160),channel:String(v.channel?.displayName||'').slice(0,80),lic:v.licence?.id?String(v.licence.label||''):'',
   thumb:/^\/[\w\/.-]+$/.test(v.thumbnailPath||'')?`https://${host}${v.thumbnailPath}`:'',embed:`https://${host}/videos/embed/${v.shortUUID}?autoplay=1&p2p=0`,page:`https://${host}/videos/watch/${v.uuid}`}))};
 const load=async()=>{const n=++seq;ab?.abort();const ctl=ab=new AbortController();const tm=setTimeout(()=>ctl.abort(),20000);
  found=[];list.replaceChildren();st.textContent='Întreb instanțele ce transmit acum…';const per=ptlive_HOSTS.map(()=>[]);let left=per.length,fails=0;
  const say=()=>{const c=found.length,t=`${c} ${c===1?'transmisiune':'transmisiuni'} în direct acum.`;
   st.textContent=left?(c?`${t} Mai aștept ${left===1?'o instanță':left+' instanțe'}…`:'Întreb instanțele ce transmit acum…'):c?t+(fails?fails===1?' O instanță nu a răspuns.':` ${fails} instanțe nu au răspuns.`:''):fails===per.length?'Nu am putut contacta nicio instanță. Verifică rețeaua și încearcă din nou.':'Acum nu transmite nimic în direct pe instanțele alese. Încearcă mai târziu.'};
  /* fiecare instanță apare cum răspunde, în ordinea din listă; cardurile deja afișate nu se refac, ca focusul să rămână */
  await Promise.all(ptlive_HOSTS.map(async(h,i)=>{let r=[];try{r=await one(h,ctl.signal)}catch(e){fails++}
   if(n!==seq||!list.isConnected)return;left--;per[i]=r;found=[].concat(...per);
   const next=[...list.children].find(c=>+c.dataset.h>i)||null;r.forEach(v=>{const a=card(v);a.dataset.h=i;list.insertBefore(a,next)});say()}));
  clearTimeout(tm)};
 onStop(()=>{seq++;ab?.abort()});
 panel('📡 Live pe PeerTube',P('Transmisiuni în direct de pe instanțe PeerTube ale unor instituții și proiecte libere: camere științifice, conferințe, evenimente. Fără cont și fără reclame.'),
  el('div',{className:'bar exp'},B('↻ Reîncarcă',load)),st,list,
  el('small',{textContent:'Numai din aceste instanțe, numai conținutul lor propriu: '+ptlive_HOSTS.map(h=>h[1]).join(', ')+'. Redarea e în playerul fiecărei instanțe, cu distribuirea P2P oprită.'}),
  el('div',{className:'bar exp'},link('Ce este PeerTube','https://joinpeertube.org/')));
 load()}
