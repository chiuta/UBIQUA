/* SPDX-License-Identifier: Apache-2.0
   🎞 Videoteca liberă: clipuri și filme redate în fișă, numai cu licență liberă verificată pe fiecare fișier.
   Surse: Wikimedia Commons (licență și autor per fișier, VP9/WebM ≤720p), NASA (images-api.nasa.gov, MP4),
   filmele deschise Blender (licența din Commons; MP4 de pe video.blender.org când există).
   Nimic nu se încarcă până nu deschide omul rubrica. */
const videoteca_UA='UBIQUA (https://ubiqua.fediverse.ro)';
const videoteca_PLAY='▶ Redă / ⏸';
/* licențe acceptate: CC0, CC BY, CC BY-SA, Free Art, atribuire, domeniu public (vezi regula de mai jos) */
const videoteca_LIC=/^(cc0\b|cc[ -]by(-sa)?(?![ -]?(nc|nd))|public domain|pd\b|attribution|fal\b|free art|copyrighted free use)/i;
/* neverificate, texte științifice de laborator, jocuri video: afară */
const videoteca_SKIP=/license review needed|deletion requests|media missing permission|copyright violation|media without a source|open access media importer|open-access scholarly|video ?games?\b/i;
/* potrivit pentru orice vârstă: se caută în titlu, descriere și categorii */
const videoteca_BAD=/\b(nude|nudes|nudity|nudist|naked(?! eye| mole)|sex(es|ual|uality|y)?|porn\w*|erotic\w*|genital\w*|penis|vulva|vagina|masturbat\w*|ejaculat\w*|orgasm|fetish\w*|bdsm|topless|nipples?|intercourse|fellatio|copulat\w*|copula|mating|childbirth|giving birth|abortion|surger\w*|surgical|autopsy|dissection|corpses?|cadavers?|execution\w*|behead\w*|suicid\w*|massacre|genocide|electrocut\w*|shooting(?![ -]star)|gunfire|warfare|war(?![ -]memorial)|world war|bombings?|airstrikes?|terroris\w*|torture|slaughter\w*|butcher\w*|bullfight\w*|corrida|venus berlin|erotikmesse|pornstar\w*|strippers?|strip ?tease|burlesque|lingerie|playboy|gravure|bikinis?|swimsuit\w*|sexy)\b|グラビア|水着|ビキニ|セクシー/i;
/* cuvinte care contează numai în titlu și descriere (în categorii pot fi nevinovate) */
const videoteca_BAD2=/\b(dead(?![ -](sea|end|wood|reckoning))|deaths?(?![ -]valley)|kills?|killed|killing|blood(?!hound|[ -](moon|orange))|gore|fatal\w*|accident\w*|injur\w*|wounded|drunk|drugs?|challenger|disaster memorial|day of remembrance|riot\w*|protest\w*|clash\w*|violen\w*|arrest\w*|police|attack\w*|eating (an? |the )?(mouse|mice|rat|bird|rabbit)|devour\w*|carcass\w*|roadkill)\b/i;
/* materiale militare: nu intră */
const videoteca_MIL=/\b(u\.?s\.? (army|navy|marine corps)|army(?! ants?| worms?)|marines|military|ministry of defen[cs]e|department of defen[cs]e|ministerstwo obrony|armed forces|soldiers?(?![ -](fly|flies|beetle|ants?))|artillery|howitzers?|himars|missiles?|weapons?|warplanes?|bombers?|fighter (jet|aircraft|plane)s?|airborne division|infantry|brigade combat|invasion|air force(?! (base|station)))\b/i;
/* în peisaje: fără discursuri și politică */
const videoteca_CALM=/\b(interview|president\w*|prime minister|speech|press conference|ceremony|election\w*|campaign|demonstration against|memorial service|funeral)\b/i;
const videoteca_alt=new Map();
let videoteca_cw=null,videoteca_nasaRes=null;

const videoteca_webm=()=>{if(videoteca_cw===null)videoteca_cw=!!document.createElement('video').canPlayType('video/webm; codecs="vp9, opus"');return videoteca_cw};
const videoteca_url=u=>hub_url(String(u||'').replace(/\?utm_[^#]*$/,'').replace(/^http:/,'https:'));
/* la NASA, numele de fișiere pot conține „?” sau „#” */
const videoteca_enc=u=>videoteca_url(encodeURI(String(u||'')).replace(/\?/g,'%3F').replace(/#/g,'%23'));
const videoteca_clock=s=>{s=Math.round(+s||0);if(!s)return'';const h=s/3600|0,m=(s/60|0)%60;return(h?h+':'+String(m).padStart(2,'0'):String(m))+':'+String(s%60).padStart(2,'0')};
const videoteca_cut=(s,n)=>s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,'')+'…':s;
/* textul scris de om, fără operatorii motorului de căutare */
const videoteca_q=q=>String(q||'').replace(/["\\:|()*~{}[\]]/g,' ').replace(/(^|\s)-+/g,'$1').replace(/\b(OR|AND|NOT)\b/g,x=>x.toLowerCase()).replace(/\s+/g,' ').trim().slice(0,80);
/* filmele aflate deja în rubrica „Filme gratuite” */
function videoteca_dup(){try{const s=new Set();Object.values(WFILMS).forEach(v=>v[1].forEach(f=>s.add(String(f[5]).replace(/_/g,' ').trim())));return s}catch{return new Set()}}

/* fără dubluri și cel mult trei bucăți dintr-o serie cu același nume */
function videoteca_uniq(items){const seen=new Set(),series={};return items.filter(x=>{const all=x.t.toLowerCase().replace(/\([^)]*\b1[89]\d\d\b[^)]*\)/g,'').replace(/\s[-–]\s(film|court métrage|louis lumière|yt)\b.*$/,'').replace(/^(la |le |les |l['’])/,'').replace(/[\s.,:;!?'"’‘“”()[\]{}|\/\\&#+*_–—-]+/g,''),k=all.replace(/\d+/g,'');
 if(seen.has(all)||(k.length>=16&&(series[k]=(series[k]||0)+1)>3))return false;seen.add(all);return true})}

/* ---------- Wikimedia Commons ---------- */
async function videoteca_api(params,again=true){
 const u='https://commons.wikimedia.org/w/api.php?'+new URLSearchParams(Object.assign({action:'query',format:'json',formatversion:'2',prop:'videoinfo',
  viprop:'url|size|mime|extmetadata|derivatives',viurlwidth:'400',viextmetadatafilter:'LicenseShortName|LicenseUrl|Artist|Credit|ImageDescription|ObjectName|DateTimeOriginal|Categories|Restrictions'},params,{origin:'*'}));
 const j=await hub_json(u,{headers:{'Api-User-Agent':videoteca_UA}});
 if(j.error){const c=String(j.error.code);
  if(/too-busy|ratelimit|maxlag/.test(c)){if(again){await new Promise(ok=>setTimeout(ok,3000));return videoteca_api(params,false)}throw Error(429)}
  throw Error(c)}
 return j}

/* cel mai bun fișier pentru browser: VP9/VP8 ≤720p; pe Apple vechi, varianta MPEG-4 (.mov) */
function videoteca_sources(v){
 const d=(v.derivatives||[]).map(x=>({src:videoteca_url(x.src),k:String(x.transcodekey||''),h:+x.height||0})).filter(x=>x.src);
 const webm=d.filter(x=>/^\d+p\.(vp9|vp8)\.webm$/.test(x.k)&&x.h<=720).sort((a,b)=>b.h-a.h);
 const mov=d.filter(x=>/\.mpeg4\.mov$/.test(x.k)&&x.h<=720)[0];
 const o=videoteca_url(v.url),oOk=/\.(webm|ogv|ogg|mp4)$/i.test(o)&&(+v.height||0)<=720;
 return{std:webm[0]?webm[0].src:(oOk?o:''),low:webm.length>1?webm[webm.length-1].src:'',mov:mov?mov.src:''}}

/* pagina Commons → fișă (sau null dacă nu trece filtrele);
   o: {pd:autori verificați, short:acceptă clipuri scurte, ales:listă aleasă cu mâna (rămâne numai licența), not:regex exclus} */
function videoteca_item(p,o){
 const v=p&&p.videoinfo&&p.videoinfo[0];if(!v||!(+v.width)||!/^(video\/|application\/ogg)/.test(v.mime||''))return null;
 if(!o.short&&v.duration<6)return null;
 const m=v.extmetadata||{},val=k=>hub_text(m[k]&&m[k].value);
 const lic=val('LicenseShortName'),cats=val('Categories'),desc=val('ImageDescription'),file=p.title.replace(/^File:/,''),artist=val('Artist')||val('Credit');
 if(!videoteca_LIC.test(lic)||videoteca_SKIP.test(cats))return null;
 const head=(file+' | '+val('ObjectName')+' | '+desc).replace(/_/g,' '),all=head+' | '+cats;
 if(o.pd&&/archive\.org/i.test(artist))return null;
 if(o.not&&o.not.test(head))return null;
 if(!o.ales&&(videoteca_BAD.test(all)||videoteca_BAD2.test(head)||videoteca_MIL.test(file+' | '+artist+' | '+cats)))return null;
 const date=val('DateTimeOriginal'),year=+((date.match(/\b(1[89]\d\d|20\d\d)\b/)||[])[1]||0);
 /* în UE, „domeniu public” în SUA nu ajunge: fără autori verificați, numai lucrări ale guvernului SUA sau puse liber de curând */
 if(/^(public domain|pd)/i.test(lic)&&!o.pd&&!/\bPD[ -](US[ -]?Gov|US Government|US FWS|NASA|USGS|NPS|NOAA|USFWS)/i.test(cats)&&!(year>=1996))return null;
 const s=videoteca_sources(v),std=videoteca_webm()?s.std:(s.mov||s.std);if(!std)return null;
 const alt=[s.low,s.mov,s.std].filter((x,i,a)=>x&&x!==std&&a.indexOf(x)===i);
 const title=videoteca_cut((val('ObjectName')||file).replace(/\.(webm|ogv|ogg|mp4|mov|mpe?g)$/i,'').replace(/_/g,' '),110);
 const who=videoteca_cut(artist||'autor nemenționat',70),licUrl=videoteca_url(val('LicenseUrl')),thumb=videoteca_url(v.thumburl),note=val('Restrictions');
 videoteca_alt.set(std,alt);
 const x={t:title,s:[videoteca_clock(v.duration),year||''].filter(Boolean).join(' · '),img:thumb,video:std,poster:thumb,href:videoteca_url(v.descriptionurl),hrefText:'Pagina fișierului (Wikimedia Commons)',
  d:[videoteca_cut(desc,600),'Autor: '+videoteca_cut(artist||'nemenționat',200),'Licență: '+lic+(licUrl?' · '+licUrl:''),note?'Atenție, pot exista și alte drepturi (nu de autor): '+note:''].filter(Boolean).join('\n\n'),
  lic:lic+' · '+who+' · Wikimedia Commons',actions:videoteca_actions(s.low&&s.low!==std?[['📶 Calitate mică',s.low],['🖼 Calitate standard',std]]:[])};
 return x}

/* butoanele din fișă (merg și cu telecomanda) */
function videoteca_video(){const b=document.getElementById('mod-videoteca');return b&&b.querySelector('.hub-detail video')}
function videoteca_toggle(){const v=videoteca_video();if(!v){videoteca_after(true);return}if(v.paused){const p=v.play();if(p)p.catch(()=>{})}else v.pause()}
function videoteca_full(){const v=videoteca_video();if(!v)return;const f=v.requestFullscreen||v.webkitRequestFullscreen||v.webkitEnterFullscreen;if(f)f.call(v)}
function videoteca_swap(src){const v=videoteca_video();if(!v||!src||v.getAttribute('src')===src)return;const t=v.currentTime,go=!v.paused;
 v.onloadedmetadata=()=>{v.onloadedmetadata=null;if(t>1)v.currentTime=t;if(go){const p=v.play();if(p)p.catch(()=>{})}};v.src=src}
function videoteca_actions(quality){return[[videoteca_PLAY,videoteca_toggle],['⛶ Ecran complet',videoteca_full],...quality.map(([n,u])=>[n,()=>videoteca_swap(u)])]}
/* dacă un fișier nu pornește, se încearcă varianta următoare */
function videoteca_guard(v){const list=(videoteca_alt.get(v.getAttribute('src'))||[]).slice();v.onerror=()=>{if(!v.getAttribute('src'))return;const n=list.shift();if(n)v.src=n}}

/* după deschiderea unei fișe: variante de rezervă, fișierul NASA și focusul pe „Redă” */
function videoteca_after(play){
 const box=document.getElementById('mod-videoteca'),d=box&&box.querySelector('.hub-detail');if(!d)return;
 const v=d.querySelector('video');
 if(v)videoteca_guard(v);
 else{const a=d.querySelector('a[href^="https://images.nasa.gov/details/"]');if(a)videoteca_nasaPlay(d,decodeURIComponent(a.href.split('/details/')[1]),play)}
 const btn=[...d.querySelectorAll('button')].filter(b=>b.textContent===videoteca_PLAY)[0];if(btn)btn.focus({preventScroll:true})}

/* ---------- NASA ---------- */
async function videoteca_nasaPlay(d,id,play){
 if(d.querySelector('.videoteca_st'))return;
 const st=el('p',{className:'videoteca_st',textContent:'Caut fișierul video…'}),bar=d.querySelector('.bar');d.insertBefore(st,bar);
 try{const j=await hub_json('https://images-api.nasa.gov/asset/'+encodeURIComponent(id));
  const all=((j.collection||{}).items||[]).map(x=>videoteca_enc(x.href)).filter(u=>/\.mp4$/i.test(u));
  const get=s=>all.filter(u=>u.endsWith('~'+s+'.mp4'))[0]||'';
  const med=get('medium'),small=get('small'),mob=get('mobile'),wide=window.innerWidth>=800;
  const list=(wide?[med,small,mob]:[small,med,mob]).filter(Boolean);
  if(!d.isConnected)return;
  if(!list.length){st.textContent='Nu am găsit un fișier la 720p sau mai mic. Deschide pagina NASA.';return}
  videoteca_alt.set(list[0],list.slice(1));
  const poster=d.querySelector('img'),v=el('video',{controls:true,preload:'metadata'});v.setAttribute('playsinline','');
  if(poster){v.poster=poster.src;poster.remove()}
  v.onplay=hub_stopRadio;v.src=list[0];videoteca_guard(v);d.insertBefore(v,st);st.remove();
  const low=mob||small,std=med||small;
  if(low&&std&&low!==std)bar.insertBefore(el('span',{},B('📶 Calitate mică',()=>videoteca_swap(low)),B('🖼 Calitate standard',()=>videoteca_swap(std))),bar.querySelector('a'));
  if(play){const p=v.play();if(p)p.catch(()=>{})}}
 catch{if(d.isConnected){st.textContent='Nu am putut lua fișierul de la NASA.';st.className='';}}}

const videoteca_NOTOURS=/©|\bcopyright(ed)?\b|\(c\) ?(19|20)\d\d|all rights reserved|used with permission|courtesy of (?!nasa)|getty images|shutterstock|reuters|associated press|\bAP video\b/i;
function videoteca_nasaItem(it){
 const x=(it.data||[])[0]||{},id=x.nasa_id,title=hub_text(x.title);if(!id||!title)return null;
 const desc=hub_text(x.description),who=hub_text(x.secondary_creator),all=title+' | '+desc+' | '+who+' | '+hub_text(x.photographer);
 /* fără fișiere brute numite cu coduri */
 if(!/\s/.test(title)||/^(iss|jsc)\d{3,}m/i.test(title)||videoteca_NOTOURS.test(all)||/news conference|press conference|teleconference|briefing|day of remembrance|challenger|columbia (disaster|accident)/i.test(title)||(/\bESA\b|\bESO\b/.test(who)&&!/NASA/.test(who)))return null;
 const links=(it.links||[]).filter(l=>l.render==='image'||/\.jpg$/i.test(l.href||''));
 const pic=(links.filter(l=>/~medium\.jpg$/.test(l.href))[0]||links.filter(l=>l.rel==='preview')[0]||links[0]||{}).href;
 const date=String(x.date_created||'').slice(0,10),center=hub_text(x.center);
 return{t:videoteca_cut(title,110),s:[center?'NASA '+center:'NASA',date.slice(0,4),'▶ video'].filter(Boolean).join(' · '),img:videoteca_enc(pic),
  d:[videoteca_cut(desc,600),'Credit: '+['NASA',center,who].filter(Boolean).join(' / '),date?'Data: '+date:'','Condiții: https://www.nasa.gov/nasa-brand-center/images-and-media/ (NASA nu susține această aplicație; muzica sau materialele altora pot avea drepturi proprii).'].filter(Boolean).join('\n\n'),
  href:'https://images.nasa.gov/details/'+encodeURIComponent(id),hrefText:'Pagina NASA',lic:'NASA · de regulă liber',
  actions:videoteca_actions([])}}
const videoteca_nasa=query=>async({q,page})=>{
 const s=videoteca_q(q),u='https://images-api.nasa.gov/search?media_type=video&page_size=24&page='+(page+1)+'&q='+encodeURIComponent(query+(s?' '+s:''));
 const j=await hub_json(u),c=j.collection||{};
 return{items:videoteca_uniq((c.items||[]).map(videoteca_nasaItem).filter(Boolean)),more:(c.links||[]).some(l=>l.rel==='next')&&page<20}};

/* ---------- subcategorii ---------- */
const videoteca_search=(expr,o={})=>async({q,page})=>{
 const s=videoteca_q(q);
 if(s&&(videoteca_BAD.test(s)||videoteca_BAD2.test(s)||videoteca_MIL.test(s)))return{items:[],note:'Acest termen nu este permis aici.'};
 const j=await videoteca_api({generator:'search',gsrnamespace:'6',gsrlimit:'30',gsroffset:String(page*30),gsrsearch:'filetype:video '+expr+(s?' '+s:'')});
 const dup=videoteca_dup(),pages=((j.query||{}).pages||[]).slice().sort((a,b)=>a.index-b.index).filter(p=>!dup.has(p.title.replace(/^File:/,'')));
 return{items:videoteca_uniq(pages.map(p=>videoteca_item(p,o)).filter(Boolean)),more:!!(j.continue&&j.continue.gsroffset)&&page<30,note:page?'':o.note}};
const videoteca_cat=(id,ic,n,cat,o)=>({id,ic,n,ph:'Caută în „'+n+'” (în engleză)',load:videoteca_search('deepcat:"'+cat+'"',o)});
const videoteca_nasaSub=(id,ic,n,query)=>({id,ic,n,ph:'Caută în „'+n+'” (în engleză)',load:videoteca_nasa(query)});

/* ---------- liste alese: [fișier Commons, titlu, descriere, MP4 de pe video.blender.org] ---------- */
const videoteca_B='https://video.blender.org/object-storage/web_videos/';
const videoteca_BLENDER=[
 ['Big Buck Bunny 4K.webm','Big Buck Bunny (2008)','Un iepure uriaș și blând le dă o lecție celor trei rozătoare care îl sâcâie.','bf1f3fb5-b119-4f9f-9930-8e20e892b898-480'],
 ['Caminandes- Llama Drama - Short Movie.ogv','Caminandes 1: Llama Drama (2013)','Koro, o lamă încăpățânată din Patagonia, vrea să treacă drumul.',''],
 ['Caminandes - Gran Dillama - Blender Foundation\'s new Open Movie.webm','Caminandes 2: Gran Dillama (2013)','Lama Koro și un gard electric.','fb70d459-48d2-4db5-adba-813c84f9200a-480'],
 ['Caminandes 3 - Llamigos - Blender Animated Short.webm','Caminandes 3: Llamigos (2016)','Iarna în Patagonia: Koro și pinguinul Oti se ceartă pe ultima boabă.','23f3ef79-15dc-44c5-aa45-cf92e78a4509-480'],
 ['Glass Half - Blender Open Movie-full movie.webm','Glass Half (2015)','Doi iubitori de artă se ceartă: paharul e pe jumătate plin sau gol?','64222c8a-c4c7-4b3b-9850-7fb2078edcf6-480'],
 ['The Daily Dweebs - Blender Open Movie-full movie.webm','The Daily Dweebs (2017)','Un minut din viața unui cățel extraterestru.','7b2eff2a-35f2-4403-9d88-d0dd6e4b5ba1-480'],
 ['Coffee Run - Blender Open Movie-full movie.webm','Coffee Run (2020)','O ceașcă de cafea și o alergare prin amintiri.','ff8fe61b-026f-4f07-b66b-2a790d6f6ab1-480'],
 ['WING IT! - Blender Open Movie-full movie.webm','Wing It! (2023)','Un câine și o pisică pornesc spre spațiu într-o rachetă făcută în pripă.','1be4c93c-1fd2-498d-adc7-50126823033e-480'],
 ['Elephants Dream (2006).webm','Elephants Dream (2006)','Primul film deschis Blender: doi oameni într-o mașinărie stranie.','cccc3e60-0291-4ecc-aa56-39b2e2c7d0d5-480'],
 ['HERO - Blender Open Movie-full movie.webm','HERO (2018)','Animație desenată direct în 3D (Grease Pencil), cu scene de acțiune.','6c79205c-bd3a-42b5-a8a2-ce7a2a166154-536'],
 ['SINGULARITY - Blender Open Movie-full movie.webm','Singularity','Aventură spațială pictată.',''],
 ['Sintel movie 4K.webm','Sintel (2010)','O tânără își caută prietenul, un pui de dragon. Scene de luptă și un final trist: pentru copii mai mari.','0eb052d0-fd51-43e6-aa33-ecdbf77a5d40-480'],
 ['Tears of Steel in 4k - Official Blender Foundation release.webm','Tears of Steel (2012)','Science fiction cu actori și roboți în Amsterdam. Scene de luptă: pentru copii mai mari.','8533ea43-4271-4a57-9694-e9d0b35e1aa1-480'],
 ['Charge - Blender Open Movie-full movie.webm','Charge (2022)','Într-o lume secătuită, un bătrân caută energie. Scene de luptă: pentru copii mai mari.','70528f27-fd51-479f-8146-abb5a7a81fff-720']];
const videoteca_CLASSIC=[
 ['La Fantasmagorie (1908).webm','Fantasmagorie (1908), Émile Cohl','Socotit printre primele desene animate din istorie.'],
 ['Le cauchemar de Fantoche (1908).webm','Le Cauchemar de Fantoche (1908), Émile Cohl','Aventurile unui omuleț desenat.'],
 ['Un drame chez les fantoches (1908).webm','Un drame chez les fantoches (1908), Émile Cohl','O poveste cu păpuși desenate.'],
 ['Les Allumettes ensorcelées (1913).webm','Les Allumettes ensorcelées (1913), Émile Cohl','Chibrituri animate cadru cu cadru.'],
 ['The Enchanted Drawing.ogv','The Enchanted Drawing (1900), J. Stuart Blackton','Un desenator și chipul care îi răspunde.'],
 ['Winsor McCay (1914)Gertie the Dinosaur.webm','Gertie the Dinosaur (1914), Winsor McCay','Dinozaurul Gertie, printre primele personaje animate cu personalitate.'],
 ['Winsor McCay (1921) Gertie on Tour.webm','Gertie on Tour (1921), Winsor McCay','Gertie pornește în turneu.']];
function videoteca_list(list,o){return async()=>{
 const j=await videoteca_api({titles:list.map(x=>'File:'+x[0]).join('|')});
 const norm_=new Map(((j.query||{}).normalized||[]).map(n=>[n.to,n.from]));
 const byName=new Map(((j.query||{}).pages||[]).map(p=>[(norm_.get(p.title)||p.title).replace(/^File:/,''),p]));
 const items=list.map(([file,title,desc,mp4])=>{const x=videoteca_item(byName.get(file),Object.assign({short:true},o));if(!x)return null;
  x.t=title;x.d=desc+'\n\n'+x.d;
  if(mp4){const m=videoteca_B+mp4+'.mp4',old=x.video;videoteca_alt.set(m,[old,...(videoteca_alt.get(old)||[])]);x.video=m;
   x.d+='\n\nRedare MP4 de pe video.blender.org (Blender Foundation), cu variantă WebM de pe Wikimedia Commons.';
   x.lic=x.lic.replace(' · Wikimedia Commons',' · Blender / Wikimedia Commons')}
  return x}).filter(Boolean);
 return{items,note:o.note}}}

/* ---------- rubrica ---------- */
function mod_videoteca(){
 start();
 const S=videoteca_cat,N=videoteca_nasaSub;
 const h=hub({key:'ubq_videoteca',
  intro:'Filme și clipuri cu licență liberă sau din domeniul public, redate direct de la Wikimedia Commons, NASA și Blender. Autorul și licența apar pe fiecare fișă. Lungmetrajele sunt în rubrica „Filme gratuite”.',
  cats:[
   {id:'anim',ic:'🎨',n:'Animație',subs:[
    {id:'blender',ic:'🐰',n:'Filmele deschise Blender',load:videoteca_list(videoteca_BLENDER,{ales:true,note:'Filme făcute cu programul liber Blender, sub Creative Commons. „Spring” e în rubrica „Filme gratuite”.'})},
    {id:'clasice',ic:'✏️',n:'Primele desene animate',load:videoteca_list(videoteca_CLASSIC,{ales:true,pd:true,note:'Autori morți de peste 70 de ani: domeniu public și în Europa.'})},
    S('cohl','🤡','Émile Cohl','Films by Émile Cohl',{pd:true,note:'Filmele lui Émile Cohl (1857–1938), pionier al animației.'}),
    S('fractali','🌀','Fractali în mișcare','Videos of fractals'),
    N('vizual','🛰','Animații științifice NASA','visualization animation')]},
   {id:'natura',ic:'🌋',n:'Natură',subs:[
    S('vulcani','🌋','Vulcani','Videos of volcanic eruptions'),
    S('cascade','💦','Cascade','Videos of waterfalls'),
    S('fulgere','⚡','Fulgere','Videos of lightning'),
    S('nori','☁️','Nori în time-lapse','Time-lapse videos of clouds'),
    S('gheizere','♨️','Yellowstone','Videos from Yellowstone National Park',{not:videoteca_CALM}),
    S('canion','🏜','Marele Canion','Videos from Grand Canyon National Park'),
    S('subapa','🐠','Sub apă','Underwater videos'),
    S('alpi','🏔','Munții Alpi','Videos of the Alps')]},
   {id:'animale',ic:'🦊',n:'Animale',subs:[
    S('pasari','🐦','Păsări','Videos of Aves'),
    S('feline','🐈','Feline','Videos of Felidae'),
    S('elefanti','🐘','Elefanți','Videos of Elephantidae'),
    S('delfini','🐬','Delfini','Videos of Delphinidae'),
    S('cerbi','🦌','Cerbi și căprioare','Videos of Cervidae'),
    S('maimute','🐒','Maimuțe','Videos of Cercopithecidae'),
    S('ursi','🐻','Urși','Videos of Ursidae'),
    S('albine','🐝','Albine și bondari','Videos of Apidae'),
    S('fluturi','🦋','Fluturi','Videos of Lepidoptera'),
    S('salbatic','🦅','Sălbăticia din SUA','Videos by the United States Fish and Wildlife Service')]},
   {id:'stiinta',ic:'🔬',n:'Știință',subs:[
    S('chimie','⚗️','Reacții chimice','Videos of chemical reactions',{note:'Experimente de laborator: nu le încercați singuri.'}),
    {id:'magnet',ic:'🧲',n:'Magneți',ph:'Caută în „Magneți” (în engleză)',load:videoteca_search('intitle:magnet -intitle:swallowing -intitle:finger -intitle:stingray -intitle:postcard')},
    S('valuri','🌊','Valuri','Videos of water waves'),
    S('bule','🎈','Baloane de săpun','Videos of soap bubbles'),
    S('pendul','🕰','Pendule','Videos of pendulums'),
    S('curcubee','🌈','Curcubee','Videos of rainbows'),
    S('mate','➗','Matematică','Videos of mathematics'),
    S('astro','🌌','Astronomie','Videos of astronomy')]},
   {id:'spatiu',ic:'🚀',n:'Spațiu',subs:[
    N('pamant','🌍','Pământul văzut din spațiu','earth from space station'),
    N('iss','🛰','Stația Spațială','international space station'),
    N('luna','🌕','Luna și Artemis','artemis moon'),
    N('marte','🔴','Marte','mars rover'),
    N('soare','☀️','Soarele','sun solar dynamics observatory'),
    N('planete','💫','Jupiter','jupiter'),
    N('webb','🔭','Telescopul Webb','webb telescope'),
    {id:'hubble',ic:'✨',n:'Hubblecast (ESA)',ph:'Caută în Hubblecast (în engleză)',load:videoteca_search('intitle:Hubblecast',{note:'Emisiunea telescopului Hubble, de la ESA (CC BY 4.0).'})},
    N('lansari','🚀','Lansări','rocket launch')]},
   {id:'istorie',ic:'📽',n:'Istorie',subs:[
    S('lumiere','🎥','Frații Lumière (1895…)','Films by Louis Lumière',{pd:true,short:true,not:/n[eè]gres?|negro/i,note:'Printre primele filme din lume. Autorii au murit de peste 70 de ani: domeniu public și în Europa.'}),
    S('melies','🎩','Georges Méliès','Films by Georges Méliès',{pd:true,not:/voyage dans la lune|trip to the moon|voyage [àa] travers|barbe[ -]bleue|blue ?beard|mille lieues|tentation/i,note:'Magia cinematografului de la 1900. „Voiajul în lună” și alte câteva sunt în „Filme gratuite”.'}),
    N('apollo','👨‍🚀','Programul Apollo','apollo 11'),
    N('naveta','🛫','Naveta spațială','space shuttle')]},
   {id:'calatorii',ic:'🗺',n:'Călătorii',subs:[
    S('drona','🚁','Văzut din aer','Aerial videos',{not:videoteca_CALM}),
    {id:'cabina',ic:'🚆',n:'Din cabina trenului',ph:'Caută o linie sau un oraș (în engleză)',load:videoteca_search('intitle:"cab ride"',{note:'Drumul văzut de mecanic. Bun de lăsat pe televizor.'})},
    S('dunare','⛵','Dunărea','Videos of the Danube',{not:videoteca_CALM}),
    S('orase','🌃','Orașe în time-lapse','Time-lapse videos of cities',{not:videoteca_CALM}),
    S('castele','🏰','Castele','Videos of castles',{not:videoteca_CALM}),
    S('faruri','🗼','Faruri','Videos of lighthouses',{not:videoteca_CALM}),
    S('lacuri','🏞','Lacuri','Videos of lakes',{not:videoteca_CALM}),
    S('plaje','🏖','Plaje','Videos of beaches',{not:videoteca_CALM}),
    S('apusuri','🌅','Apusuri','Videos of sunsets',{not:videoteca_CALM}),
    S('funiculare','🚠','Funiculare','Videos of funiculars',{not:videoteca_CALM})]},
   {id:'tehnica',ic:'⚙️',n:'Tehnică',subs:[
    S('abur','🚂','Locomotive cu abur','Videos of steam locomotives'),
    S('tramvaie','🚋','Tramvaie','Videos of trams'),
    S('tractoare','🚜','Tractoare','Videos of tractors'),
    S('excavatoare','🏗','Excavatoare','Videos of excavators'),
    S('motoare','🔩','Motoare cu abur','Videos of steam engines'),
    S('ceasuri','⏱','Ceasuri','Videos of clocks'),
    S('sticla','🏺','Sticlă suflată','Videos of glassblowing'),
    S('rachete','🛸','Rachete care decolează','Videos of rocket launches')]}],
  foot:[hub_link('Licențele pe Wikimedia Commons','https://commons.wikimedia.org/wiki/Commons:Licensing',''),
   hub_link('Condițiile media NASA','https://www.nasa.gov/nasa-brand-center/images-and-media/',''),
   hub_link('Filmele deschise Blender','https://studio.blender.org/films/',''),
   hub_link('video.blender.org','https://video.blender.org/','')]});
 /* rulează după clicul pe fișă (fișa e deja desenată) */
 h.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.hub-card'))videoteca_after(false)});
 panel('🎞 Videoteca liberă',h)}
