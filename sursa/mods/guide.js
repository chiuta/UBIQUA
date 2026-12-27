/* Ghidul locului ales: Wikivoyage (CC BY-SA) + Wikidata (CC0) pentru numerele de urgență */
const guide_WIKIS=['bn','de','el','en','eo','es','fa','fi','fr','he','hi','it','ja','nl','pl','ps','pt','ro','ru','sv','tr','uk','vi','zh'];
const guide_CATS=[
 ['👀 Ce vezi și ce faci',/^(see\b|do$|de văzut|ce să|vezi|de făcut|voir|faire|cosa (vedere|fare)|da vedere|ver$|hacer|veja|faça|sehen|sehenswürd|aktivitäten|достопримечательности|чем заняться|що (побачити|робити)|визначні|warto zobaczyć|zobacz|gör|yap|αξιοθέατα|vidi|fari|観る|する|观光|景点|活动)/i],
 ['🚌 Transport',/^(get (in|around|out)|transport|cum (ajungi|te )|aller|circuler|come (arrivare|spostarsi)|llegar|desplazarse|moverse|chegar|circular|anreise|mobilität|как добраться|транспорт|як дістатися|dojazd|komunikacja|ulaşım|ulaşmak|πώς να|μετακιν|aliri|veni|transporto|アクセス|着く|移動|抵达|到达|交通|市内)/i],
 ['🛡 Siguranță și sănătate',/^(stay (safe|healthy)|cope|connect|siguran|sănătate|rămâi|gérer|sécurité|santé|sicurezza|salute|seguridad|salud|seguran|saúde|sicherheit|gesundheit|безопасность|здоровье|безпека|здоров|bezpiecz|zdrow|güvenli|sağlık|ασφάλεια|υγεία|sekur|安全|健康)/i]];
const guide_PHR=/phrase|frase|frasario|expres|expression|redewend|sätze|wortschatz|фраз|zwrot|rozmówki|ifadeler|frazlisto|フレーズ|表現|短语|常用/i;
const guide_EMG=/emergenc|urgen|emergenz|notfall|полиц|экстрен|nagł|acil|緊急|紧急/i;

function mod_guide(){
 start();
 const loc=hereCam(),ul=String(UL||'ro').toLowerCase(),wl=guide_WIKIS.includes(ul)?ul:'en';
 let cc=String(loc?iso(loc):'').toUpperCase();if(cc==='UK')cc='GB';
 const api=(l,q)=>getJSON(`https://${l}.wikivoyage.org/w/api.php?${new URLSearchParams({format:'json',formatversion:'2',origin:'*',...q})}`);
 const url=(l,t)=>`https://${l}.wikivoyage.org/wiki/${encodeURIComponent(t.replace(/ /g,'_'))}`;
 const a=(t,h)=>el('a',{className:'btn',textContent:t,href:h,target:'_blank',rel:'noopener noreferrer'});
 const status=P('Caut ghidul…'),pick=el('div',{className:'bar'}),body=el('div'),nums=el('div'),phr=el('div');
 const q=el('input',{type:'search',placeholder:'Alt oraș sau țară…'});q.setAttribute('aria-label','Caută un ghid de călătorie');
 const find=async()=>{const s=q.value.trim();if(!s)return;status.textContent='Caut…';
  try{let l=wl,r=(await api(l,{action:'query',list:'search',srsearch:s,srnamespace:'0',srlimit:'6'})).query?.search||[];
   if(!r.length&&l!=='en'){l='en';r=(await api(l,{action:'query',list:'search',srsearch:s,srnamespace:'0',srlimit:'6'})).query?.search||[]}
   if(!status.isConnected)return;status.textContent=r.length?'Alege un rezultat.':'Niciun ghid găsit pentru „'+s+'”.';
   pick.replaceChildren(...r.map(x=>B(x.title,()=>show(l,x.title))))}catch{status.textContent='Wikivoyage nu răspunde acum. Încearcă din nou.'}};
 q.onkeydown=e=>{if(e.keyCode===13){e.preventDefault();find()}};
 panel('🧳 Ghidul locului',P(loc?[loc.n,loc.c].filter(Boolean).join(' · '):'Niciun loc selectat'),el('div',{className:'bar'},q,B('Caută ghid',find)),status,pick,body,nums,phr);

 /* text simplu din HTML-ul paginii; documentul DOMParser e inert */
 const parse=async(l,title)=>{const j=await api(l,{action:'parse',page:title,prop:'text',redirects:'1',disableeditsection:'1',disabletoc:'1'});
  if(typeof j.parse?.text!=='string')throw Error('pagină lipsă');
  const d=new DOMParser().parseFromString(j.parse.text,'text/html');
  d.querySelectorAll('style,script,sup,.mw-editsection,.noprint,.listing-metadata,.mw-kartographer-maplink,.listing-map,.navbox,.pagebanner').forEach(n=>n.remove());
  return d};
 const clean=n=>n.textContent.replace(/\s+/g,' ').trim();
 const sections=d=>{const out=guide_CATS.map(()=>[]);let cat=-1;
  for(const n of d.querySelectorAll('h2,h3,h4,p,li,dt,dd')){const t=clean(n);
   if(n.tagName==='H2'){cat=guide_CATS.findIndex(c=>c[1].test(t));if(cat>=0)out[cat].push({h:t});continue}
   if(cat<0||!t||n.parentElement?.closest('li,p,dd'))continue;
   if(out[cat].length<45)out[cat].push(/^H/.test(n.tagName)?{h:t}:{t:t.length>400?t.slice(0,400)+'…':t})}
  return out.map(x=>x.some(y=>y.t)?x:[])};
 const langlink=async(title,to)=>{const j=await api('en',{action:'query',prop:'langlinks',titles:title,lllang:to,redirects:'1'});return j.query?.pages?.[0]?.langlinks?.[0]?.title||''};

 let seq=0;
 async function show(l,title){const my=++seq,live=()=>my===seq&&body.isConnected;status.textContent='Încarc „'+title+'”…';body.replaceChildren();
  try{
   /* pagina în limba utilizatorului, completată din engleză pe secțiunile lipsă */
   let main=null,en=null,enTitle=l==='en'?title:'',mainTitle=title;
   if(l!=='en'){main=sections(await parse(l,title));
    if(main.some(x=>!x.length))try{const j=await api(l,{action:'query',prop:'langlinks',titles:title,lllang:'en',redirects:'1'});enTitle=j.query?.pages?.[0]?.langlinks?.[0]?.title||'';if(enTitle)en=sections(await parse('en',enTitle))}catch{}}
   else{en=sections(await parse('en',title));
    if(wl!=='en')try{const t=await langlink(title,wl);if(t){main=sections(await parse(wl,t));mainTitle=t;l=wl}}catch{}}
   if(!live())return;
   let found=0;
   guide_CATS.forEach(([name],k)=>{const own=main?.[k]?.length?main[k]:null,list=own||en?.[k];if(!list?.length)return;found++;
    body.append(el('details',{open:!found||found===1},el('summary',{textContent:name+(!own&&wl!=='en'?' (în engleză)':'')}),...list.map(x=>x.h?el('h4',{textContent:x.h}):P(x.t))))});
   const links=el('div',{className:'bar'});
   if(main)links.append(a('Articolul complet ('+l+')',url(l,mainTitle)));
   if(enTitle&&en)links.append(a('Articolul în engleză',url('en',enTitle)));
   body.append(links,el('small',{textContent:'Text: contribuitorii Wikivoyage, licență CC BY-SA 4.0. Prescurtat; prețurile și programul pot fi depășite.'}));
   status.textContent=found?'Ghid: '+mainTitle:'Articolul „'+mainTitle+'” nu are secțiunile căutate. Deschide-l sau caută alt loc.';
  }catch{if(live())status.textContent='Ghidul nu a putut fi încărcat (rețea sau sursă indisponibilă). Încearcă din nou.'}}

 /* articole din apropiere (GeoData, rază maximă 10 km) */
 (async()=>{let failed=false;
  if(loc&&Number.isFinite(+loc.la)&&Number.isFinite(+loc.lo))for(const l of [...new Set([wl,'en'])]){
   try{const r=(await api(l,{action:'query',list:'geosearch',gscoord:`${+loc.la}|${+loc.lo}`,gsradius:'10000',gslimit:'6',gsnamespace:'0'})).query?.geosearch||[];
    if(!status.isConnected||seq)return;
    if(r.length){pick.replaceChildren(...r.map(x=>B(`${x.title} · ${Math.round(x.dist/1000)} km`,()=>show(l,x.title))));return show(l,r[0].title)}
   }catch{failed=true}}
  /* altfel: ghidul țării */
  if(!status.isConnected||seq)return;
  if(/^[A-Z]{2}$/.test(cc))try{const name=new Intl.DisplayNames(['en'],{type:'region'}).of(cc);await show('en',name);return}catch{}
  status.textContent=failed?'Wikivoyage nu răspunde acum. Încearcă din nou.':'Nu există ghid în raza de 10 km. Caută un oraș mai sus.'})();

 /* numere de urgență: Wikidata P2852 */
 (async()=>{const head=el('h3',{textContent:'🚨 Numere de urgență'+(cc?' · '+land(cc):'')}),list=el('ul'),note=P('Se încarcă…');
  nums.append(head,list,note,P('În Uniunea Europeană, 112 este numărul unic de urgență. Verifică numerele locale înainte de călătorie.'));
  if(!/^[A-Z]{2}$/.test(cc)){note.textContent='Țara locului nu e cunoscută.';return}
  try{const sq=`SELECT DISTINCT ?eLabel ?uLabel WHERE { ?c wdt:P297 "${cc}"; p:P2852 ?s. ?s ps:P2852 ?e; wikibase:rank ?r. FILTER(?r!=wikibase:DeprecatedRank) OPTIONAL { ?s pq:P366|pq:P518 ?u. } SERVICE wikibase:label { bd:serviceParam wikibase:language "${/^[a-z]{2,3}$/.test(ul)?ul+',':''}mul,en". } }`;
   const j=await getJSON('https://query.wikidata.org/sparql?format=json&query='+encodeURIComponent(sq));
   const m=new Map();for(const b of j.results?.bindings||[]){const n=b.eLabel?.value;if(!n)continue;if(!m.has(n))m.set(n,new Set());if(b.uLabel)m.get(n).add(b.uLabel.value)}
   list.replaceChildren(...[...m].map(([n,u])=>el('li',{},el('strong',{textContent:n}),u.size?' — '+[...u].join(', '):'')));
   note.textContent=m.size?'Sursa: Wikidata (CC0).':'Wikidata nu are numere pentru această țară.'}
  catch{note.textContent='Numerele nu au putut fi încărcate de la Wikidata.'}})();

 /* fraze în limba locală: ghidul de conversație Wikivoyage */
 (async()=>{if(!/^[A-Z]{2}$/.test(cc))return;
  const note=P('Se încarcă frazele…');phr.append(el('h3',{textContent:'💬 Câteva fraze'}),note);
  try{const loc_=new Intl.Locale('und-'+cc).maximize(),lg=loc_.language,name=new Intl.DisplayNames(['en'],{type:'language'}).of(lg);
   if(lg===ul){note.textContent='Limba locală principală este chiar limba ta.';return}
   if(lg==='en'){note.textContent='Limba locală principală este engleza.';return}
   const en=name+' phrasebook';
   const pairs=d=>{const all=[],main=[],sos=[];let h2='',h3='';
    for(const n of d.querySelectorAll('h2,h3,h4,dt')){if(n.tagName==='H2'){h2=clean(n);h3='';continue}if(n.tagName!=='DT'){h3=clean(n);continue}
     let v=n.nextElementSibling;if(!v&&n.parentElement?.tagName==='DL')v=n.parentElement.nextElementSibling?.querySelector('dd');
     if(!v||v.tagName!=='DD')continue;const p=[clean(n),clean(v)];if(!p[0]||!p[1]||p[1].length>160)continue;
     all.push(p);if(guide_EMG.test(h3))sos.push(p);else if(guide_PHR.test(h2))main.push(p)}
    return{main:(main.length?main:all).slice(0,18),sos:sos.slice(0,8)}};
   let res=null,l='en',title=en;
   if(wl!=='en')try{const t=await langlink(en,wl);if(t){const r=pairs(await parse(wl,t));if(r.main.length>=5){res=r;l=wl;title=t}}}catch{}
   if(!res)res=pairs(await parse('en',en));
   if(!note.isConnected)return;
   if(!res.main.length){note.textContent='Nu am putut extrage fraze din ghidul de conversație.';phr.append(a('Deschide ghidul de conversație',url(l,title)));return}
   note.textContent=`Limba: ${name}${l==='en'&&wl!=='en'?' (explicații în engleză)':''}. Text: Wikivoyage, CC BY-SA 4.0.`;
   const say=t=>{const s=window.speechSynthesis;if(!s)return;s.cancel();const u=new SpeechSynthesisUtterance(t.replace(/\([^)]*\)/g,'').trim());u.lang=lg+'-'+cc;s.speak(u)};
   const rows=x=>el('ul',{},...x.map(([k,v])=>el('li',{},el('span',{textContent:k+' → '}),el('strong',{textContent:v}),' ',B('🔈',()=>say(v)))));
   onStop(()=>window.speechSynthesis?.cancel());
   phr.append(rows(res.main),...(res.sos.length?[el('h4',{textContent:'În caz de urgență'}),rows(res.sos)]:[]),a('Ghidul de conversație complet',url(l,title)))}
  catch{note.textContent='Nu există un ghid de conversație disponibil pentru limba locală sau nu a putut fi încărcat.'}})();
}
