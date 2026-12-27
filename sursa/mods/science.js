/* Știință deschisă: lucrări open access noi și relevante.
   Surse fără cheie: Europe PMC (EMBL-EBI: rezumate, licențe, text integral JATS), OpenAlex (date CC0), Crossref (rezervă).
   arXiv: API fără antete CORS, deci doar legătură. PLOS și eLife sunt acoperite prin Europe PMC.
   Datele externe se afișează numai cu textContent. Cititorul (reader_open, reader_blocks) vine din reader.js. */
const science_KEY='ubq_science';
const science_EPMC='https://www.ebi.ac.uk/europepmc/webservices/rest/';
const science_FREE=['cc-by','cc-by-sa','cc0'];
const science_AI_LANGS=['en','es','ja','de','fr'];
const science_CACHE=new Map();
const science_ISO3={eng:'en',fre:'fr',ger:'de',spa:'es',por:'pt',ita:'it',chi:'zh',jpn:'ja',rus:'ru',rum:'ro',pol:'pl',hun:'hu',dut:'nl',tur:'tr',kor:'ko'};
const science_DOMAINS=[
 {id:'',n:'Toate domeniile'},
 {id:'med',n:'Medicină și sănătate',f:[27,29,30,35,36],epmc:'(ABSTRACT:health OR ABSTRACT:disease OR ABSTRACT:patients OR ABSTRACT:clinical)',kw:'health medicine'},
 {id:'bio',n:'Biologie, agricultură, veterinare',f:[11,13,24,34],epmc:'(ABSTRACT:species OR ABSTRACT:cells OR ABSTRACT:genes OR ABSTRACT:protein OR ABSTRACT:plants)',kw:'biology'},
 {id:'neuro',n:'Creier și psihologie',f:[28,32],epmc:'(ABSTRACT:brain OR ABSTRACT:neurons OR ABSTRACT:cognitive OR ABSTRACT:psychological)',kw:'neuroscience psychology'},
 {id:'env',n:'Mediu, climă, energie',f:[23,21],epmc:'(ABSTRACT:"climate change" OR ABSTRACT:ecosystem OR ABSTRACT:pollution OR ABSTRACT:"renewable energy")',kw:'environment climate energy'},
 {id:'phys',n:'Fizică și astronomie',f:[31],kw:'physics astronomy'},
 {id:'earth',n:'Pământ și planete',f:[19],kw:'earth science geology'},
 {id:'chem',n:'Chimie și materiale',f:[16,15,25],kw:'chemistry materials'},
 {id:'math',n:'Matematică',f:[26],kw:'mathematics'},
 {id:'cs',n:'Informatică și IA',f:[17],kw:'computer science'},
 {id:'eng',n:'Inginerie',f:[22],kw:'engineering'},
 {id:'soc',n:'Societate, economie, educație',f:[33,20,14,18],kw:'social science education economics'},
 {id:'hum',n:'Arte și științe umaniste',f:[12],kw:'humanities'}];
/* „ + ” leagă termeni care trebuie să apară împreună */
const science_TOPICS=[['Astronomie și exoplanete','exoplanet'],['Inteligență artificială','artificial intelligence'],['Schimbări climatice','climate change'],['Somn','sleep'],['Memorie și creier','memory + brain'],['Conștiință','consciousness'],['Longevitate','longevity'],['Nutriție','nutrition'],['Cancer','cancer'],['Vaccinuri','vaccine'],['Energie regenerabilă','renewable energy'],['Oceane','ocean'],['Biodiversitate','biodiversity'],['Fizică cuantică','quantum'],['Robotică','robotics'],['Educație','education'],['Arheologie','archaeology'],['Știință cetățenească','citizen science']];
const science_PERIODS=[['7','Ultimele 7 zile'],['30','Ultimele 30 de zile'],['90','Ultimele 3 luni'],['365','Ultimul an'],['1825','Ultimii 5 ani'],['0','Oricând']];
const science_SORTS=[['new','Cele mai noi'],['rel','Relevanță'],['cited','Cele mai citate']];
/* reviste care publică de obicei rezumate pentru public (eLife digest, PLOS author summary) */
const science_LAYJ='(JOURNAL:"eLife" OR JOURNAL:"PLoS biology" OR JOURNAL:"PLoS medicine" OR JOURNAL:"PLoS genetics" OR JOURNAL:"PLoS pathogens" OR JOURNAL:"PLoS computational biology" OR JOURNAL:"PLoS neglected tropical diseases")';
const science_SYS='You explain scientific research in plain language. Use only facts from the text; never invent numbers, results or advice. If the work is early, small, only in animals or cells, or a preprint, say so simply. Reply with the explanation only, in short plain paragraphs without markdown.';
const science_ASK={5:'Explain this research to a 5-year-old child: very short sentences, everyday words, one simple comparison, at most 90 words.',10:'Explain this research to a curious 10-year-old: what the researchers wanted to know, what they did, what they found and why it matters; explain any technical word; at most 170 words.'};

/* ---------- text, licențe, surse ---------- */
const science_ymd=t=>new Date(t).toISOString().slice(0,10);
const science_http=u=>typeof u==='string'&&/^https?:\/\//i.test(u)?u:'';
const science_clean=s=>{let x=String(s||'').replace(/[\[\]{}()\\:^~!]/g,' ').replace(/\s+/g,' ').trim().slice(0,200);if((x.match(/"/g)||[]).length%2)x=x.replace(/"/g,'');return x};
function science_plain(s){s=String(s??'');if(/[<&]/.test(s))s=new DOMParser().parseFromString(s,'text/html').body.textContent;return s.replace(/\s+/g,' ').trim()}
function science_blocks(h){
 const s=String(h||'').replace(/<tex-math\b[\s\S]*?<\/tex-math>/g,'').replace(/<(\/?)jats:/g,'<$1').replace(/<(\/?)title\b/g,'<$1h4');
 let b=typeof reader_blocks==='function'?reader_blocks(s):[];
 if(!b.length){const x=science_plain(s);if(x)b=[{t:'p',x}]}
 if(b.length>1&&b[0].t==='h'&&/^(abstract|summary|rezumat)$/i.test(b[0].x))b=b.slice(1);
 return b.filter(x=>x.t!=='img')}
function science_lic(s){s=String(s||'').toLowerCase().trim();
 if(/publicdomain\/zero|^cc-?0\b|^public[- ]domain$/.test(s))return'cc0';
 const m=/(?:creativecommons\.org\/licenses\/|^cc[ -])(by(?:-nc)?(?:-nd|-sa)?)(?![a-z])/.exec(s);return m?'cc-'+m[1]:''}
const science_licName=l=>l==='cc0'?'CC0 / domeniu public':l?l.replace('cc-','CC ').toUpperCase():'nedeclarată';
const science_names=a=>{const l=a.map(science_plain).filter(Boolean);return l.slice(0,6).join(', ')+(l.length>6?' ș.a.':'')};
function science_date(d){d=String(d||'');if(!/^\d{4}-\d{2}-\d{2}/.test(d))return d;const t=new Date(d.slice(0,10)+'T12:00:00Z');return isNaN(t)?d:t.toLocaleDateString('ro-RO',{day:'numeric',month:'short',year:'numeric'})}
/* cuvânt inversat (OpenAlex) -> text */
function science_inv(o){if(!o||typeof o!=='object')return'';const w=[];for(const k in o)for(const i of[].concat(o[k]))if(i>=0&&i<6000)w[i]=k;return w.join(' ').replace(/\s+/g,' ').trim()}
function science_epmc(r){
 if(!r||typeof r!=='object'||/retract(ed|ion)/i.test([].concat(r.pubTypeList?.pubType||[]).join(';')))return null;
 const lic=science_lic(r.license),title=science_plain(r.title),abs=String(r.abstractText||''),doi=String(r.doi||'');
 if(!lic||!title||!abs)return null;
 const pdf=[].concat(r.fullTextUrlList?.fullTextUrl||[]).find(u=>u?.documentStyle==='pdf'&&/^(OA|F)$/.test(u.availabilityCode))?.url;
 return{doi,title,abs,lic,by:science_names(String(r.authorString||'').replace(/\.$/,'').split(', ')),
  journal:science_plain(r.journalInfo?.journal?.title||r.bookOrReportDetails?.publisher||(r.source==='PPR'?'Preprint':'')),
  date:String(r.firstPublicationDate||r.pubYear||''),lang:science_ISO3[r.language]||'en',
  fid:r.pmcid||(r.source==='PPR'&&r.fullTextIdList?.fullTextId?.[0])||'',preprint:r.source==='PPR',cited:+r.citedByCount||0,
  url:doi?'https://doi.org/'+encodeURI(doi):`https://europepmc.org/article/${encodeURIComponent(r.source)}/${encodeURIComponent(r.id)}`,
  pdf:science_http(pdf),src:'Europe PMC',looked:true}}
function science_oa(w){
 if(!w||typeof w!=='object')return null;
 const loc=w.best_oa_location||{},lic=science_lic(loc.license),title=science_plain(w.title),abs=science_inv(w.abstract_inverted_index).replace(/^abstract[:.]?\s+/i,'');
 const doi=String(w.doi||'').replace(/^https?:\/\/(dx\.)?doi\.org\//i,''),url=doi?'https://doi.org/'+encodeURI(doi):science_http(loc.landing_page_url)||science_http(w.id);
 if(!lic||!title||!abs||!url)return null;
 return{doi,title,abs,lic,by:science_names([].concat(w.authorships||[]).map(a=>a?.author?.display_name||'')),journal:science_plain((w.primary_location?.source||loc.source)?.display_name),
  date:String(w.publication_date||''),lang:w.language||'',fid:'',preprint:w.type==='preprint'||loc.version==='submittedVersion',cited:+w.cited_by_count||0,url,pdf:science_http(loc.pdf_url),src:'OpenAlex'}}
function science_cr(x){
 if(!x||typeof x!=='object'||!x.DOI)return null;
 const ls=[].concat(x.license||[]).filter(l=>science_lic(l?.URL)),lic=science_lic((ls.find(l=>l['content-version']!=='tdm')||ls[0])?.URL);
 const title=science_plain([].concat(x.title||[])[0]),abs=String(x.abstract||'');
 if(!lic||!title||!abs||/^(retracted|retraction)\b/i.test(title))return null;
 const dp=(x.published||x.issued)?.['date-parts']?.[0]||[],date=dp[0]?[dp[0],...dp.slice(1,3).map(n=>('0'+n).slice(-2))].join('-'):'';
 return{doi:String(x.DOI),title,abs,lic,by:science_names([].concat(x.author||[]).map(a=>[a.given,a.family].filter(Boolean).join(' ')||a.name||'')),
  journal:science_plain([].concat(x['container-title']||[])[0]),date,lang:'',fid:'',preprint:x.type==='posted-content',cited:+x['is-referenced-by-count']||0,url:'https://doi.org/'+encodeURI(x.DOI),pdf:'',src:'Crossref'}}

/* ---------- interogări ---------- */
function science_epmcURL(o,cursor,n){
 const t=o.terms,match=t&&(o.phrase?t.split(' + ').map(x=>`(TITLE:"${x.replace(/"/g,'')}" OR ABSTRACT:"${x.replace(/"/g,'')}")`).join(' AND '):`(${t})`);
 const q=[match,o.dom.epmc,o.lay&&science_LAYJ,'OPEN_ACCESS:y',o.ft&&'(LICENSE:"cc by" OR LICENSE:"cc0" OR LICENSE:"cc by-sa") AND HAS_FT:y',`FIRST_PDATE:[${o.from||'1900-01-01'} TO ${o.to}]`].filter(Boolean).join(' AND ')+(o.sort==='new'?' sort_date:y':'');
 return`${science_EPMC}search?query=${encodeURIComponent(q)}&format=json&resultType=core&pageSize=${n}&cursorMark=${encodeURIComponent(cursor)}`+(o.sort==='cited'||o.sort==='rel'&&!t?'&sort='+encodeURIComponent('CITED desc'):'')}
function science_oaURL(o,page,n){
 const t=o.terms&&(o.phrase?o.terms.split(' + ').map(x=>/\s/.test(x)?`"${x.replace(/"/g,'')}"`:x).join(' '):o.terms);
 const f=['best_oa_location.license:'+(o.ft?'cc-by|cc-by-sa|public-domain':'cc-by|cc-by-sa|cc-by-nc|cc-by-nc-sa|cc-by-nc-nd|cc-by-nd|public-domain'),'has_abstract:true','is_retracted:false','type:article|preprint|review','to_publication_date:'+o.to,o.from&&'from_publication_date:'+o.from,o.dom.f&&'primary_topic.field.id:'+o.dom.f.join('|')].filter(Boolean).join(',');
 const sort=o.sort==='new'?'publication_date:desc':o.sort==='cited'||!t?'cited_by_count:desc':'';
 return`https://api.openalex.org/works?${t?'search.title_abstract_keywords='+encodeURIComponent(t)+'&':''}filter=${encodeURIComponent(f)}&per_page=${n}&page=${page}&select=id,doi,title,publication_date,language,type,authorships,primary_location,best_oa_location,abstract_inverted_index,cited_by_count`+(sort?'&sort='+sort:'')}
function science_crURL(o,offset,n){
 const lic=(o.ft?['by','by-sa']:['by','by-sa','by-nc','by-nc-sa','by-nc-nd','by-nd']).map(k=>`licenses/${k}/4.0/`).concat('publicdomain/zero/1.0/').map(p=>`license.url:https://creativecommons.org/${p},license.url:http://creativecommons.org/${p}`).join(',');
 const f=`has-abstract:true,type:journal-article,type:posted-content,${lic},until-pub-date:${o.to}`+(o.from?',from-pub-date:'+o.from:'');
 const t=[o.terms,o.dom.kw].filter(Boolean).join(' ').replace(/"| \+/g,'');
 const sort=o.sort==='new'?'published':o.sort==='cited'||!t?'is-referenced-by-count':'relevance';
 return`https://api.crossref.org/works?${t?'query.bibliographic='+encodeURIComponent(t)+'&':''}filter=${encodeURIComponent(f)}&sort=${sort}&order=desc&rows=${n}&offset=${offset}&select=DOI,title,abstract,license,published,container-title,author,type,is-referenced-by-count`}
async function science_get(url,asText){
 const hit=science_CACHE.get(url);if(hit&&Date.now()-hit.at<18e5)return hit.v;
 const r=await fetch(url,{signal:AbortSignal.timeout(asText?45000:25000)});if(!r.ok)throw Error(String(r.status));
 const v=asText?await r.text():await r.json();
 science_CACHE.set(url,{at:Date.now(),v});if(science_CACHE.size>60)science_CACHE.delete(science_CACHE.keys().next().value);
 return v}
/* intercalează listele și scoate dublurile (DOI sau titlu) */
function science_merge(lists,seen){
 const out=[],max=lists.reduce((m,l)=>Math.max(m,l?l.length:0),0);
 for(let i=0;i<max;i++)for(const l of lists){const p=l&&l[i];if(!p)continue;
  const t=p.title.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g,''),keys=[p.doi.toLowerCase(),t.length>20&&t.slice(0,140)].filter(Boolean);
  if(keys.some(k=>seen.has(k)))continue;keys.forEach(k=>seen.add(k));out.push(p)}
 return out}
/* o pagină din Europe PMC + OpenAlex (Crossref dacă OpenAlex nu răspunde); st ține poziția */
async function science_query(o,st,n){
 const lists=[[],[]],notes=[],errors=[];
 const epmc=async()=>{
  if(st.epDone||!o.lay&&o.dom.id&&!o.dom.epmc)return;
  const cur=st.epCur||'*',j=await science_get(science_epmcURL(o,cur,n)),res=j?.resultList?.result;if(!Array.isArray(res))throw Error('format');
  lists[0]=res.map(science_epmc).filter(Boolean);st.epCur=j.nextCursorMark;st.epDone=res.length<n||!j.nextCursorMark||j.nextCursorMark===cur;
  notes[0]=`Europe PMC: ${(+j.hitCount||0).toLocaleString('ro-RO')} potriviri`};
 const other=async()=>{
  if(o.lay||st.otherDone)return;
  if(!st.useCR)try{
   const page=st.oaPage||1,j=await science_get(science_oaURL(o,page,n));if(!Array.isArray(j?.results))throw Error('format');
   lists[1]=j.results.map(science_oa).filter(Boolean);st.oaPage=page+1;st.otherDone=j.results.length<n||(page+1)*n>10000;
   notes[1]=`OpenAlex: ${(+j.meta?.count||0).toLocaleString('ro-RO')}`;return
  }catch(e){st.useCR=true;st.why=e.message==='429'?'limita zilnică fără cheie a OpenAlex a fost atinsă':'OpenAlex nu răspunde'}
  const off=st.crOff||0,j=await science_get(science_crURL(o,off,n)).catch(e=>{st.useCR=false;throw e}),res=j?.message?.items;if(!Array.isArray(res))throw Error('format');
  lists[1]=res.map(science_cr).filter(Boolean);st.crOff=off+n;st.otherDone=res.length<n||off+n>=10000;
  notes[1]=`Crossref (${st.why}): ${(+j.message['total-results']||0).toLocaleString('ro-RO')}`};
 const r=await Promise.allSettled([epmc(),other()]);
 if(r[0].status==='rejected')errors.push('Europe PMC nu răspunde');
 if(r[1].status==='rejected')errors.push('OpenAlex și Crossref nu răspund');
 const items=science_merge(lists.map(l=>l.filter(p=>p.date.slice(0,10)<=o.to)),st.seen);
 if(o.sort==='new')items.sort((a,b)=>b.date.localeCompare(a.date));else if(o.sort==='cited'||!o.terms)items.sort((a,b)=>b.cited-a.cited);
 const skipE=!o.lay&&o.dom.id&&!o.dom.epmc;
 return{items,errors,notes:notes.filter(Boolean),more:r[0].status==='fulfilled'&&!skipE&&!st.epDone||r[1].status==='fulfilled'&&!o.lay&&!st.otherDone}}

/* ---------- text integral JATS (Europe PMC) ---------- */
function science_jats(xml){
 const d=new DOMParser().parseFromString(xml,'application/xml');
 if(d.getElementsByTagName('parsererror').length||!d.documentElement)throw Error('xml');
 const root=d.documentElement,all=(n,t)=>Array.from(n.getElementsByTagName(t)),kids=n=>Array.from(n.childNodes).filter(c=>c.nodeType===1),kid=(n,t)=>kids(n).find(c=>c.localName===t);
 const one=c=>{if(c.nodeType===3||c.nodeType===4)return c.nodeValue;if(c.nodeType!==1)return'';const k=c.localName;
  if(/^(tex-math|object-id|fn|graphic|inline-graphic)$/.test(k)||k==='xref'&&c.getAttribute('ref-type')==='bibr')return'';
  return k==='break'?' ':txt(c)};
 const txt=n=>Array.from(n.childNodes,one).join('');
 const push=(out,t,x)=>{x=String(x).replace(/\[[\s,;–—-]*\]/g,'').replace(/\([\s,;]*\)/g,'').replace(/\s+/g,' ').replace(/ ([,.;:])/g,'$1').trim();if(x&&out.length<1500)out.push({t,x})};
 const BLOCK=/^(sec|list|fig|table-wrap|fig-group|table-wrap-group|disp-formula|disp-quote|boxed-text|def-list)$/;
 const block=(c,out)=>{const k=c.localName;
  if(/^(label|object-id|ref-list|fn-group|supplementary-material|sec-meta|table|graphic|media)$/.test(k))return;
  if(k==='title')return push(out,'h',txt(c));
  if(k==='p'){let buf='';for(const x of Array.from(c.childNodes)){if(x.nodeType===1&&BLOCK.test(x.localName)){push(out,'p',buf);buf='';block(x,out)}else buf+=one(x)}return push(out,'p',buf)}
  if(k==='list'){for(const li of kids(c))if(li.localName==='list-item')push(out,'li',txt(li));return}
  if(k==='fig'||k==='table-wrap'){const cap=kid(c,'caption'),lab=kid(c,'label');if(cap)push(out,'q',`${lab?txt(lab)+'. ':''}${kids(cap).map(txt).join(' ')} (${k==='fig'?'figura':'tabelul'}: vezi originalul)`);return}
  if(k==='disp-formula')return push(out,'p','[formulă: vezi originalul]');
  if(k==='disp-quote')return push(out,'q',txt(c));
  walk(c,out)};
 const walk=(n,out)=>{for(const c of kids(n))block(c,out)};
 const LAYT=/plain|lay|digest|simple|non-?technical|popular|executive|significance|interpretive|editor/i;
 const LAYH=/author summary|elife digest|plain[- ]?(language|english) summary|lay (summary|abstract)|simple summary|popular summary|non-?technical summary|^\s*significance( statement)?\s*$/i;
 const section=(a,head)=>{const blocks=[];for(const c of kids(a))if(c.localName!=='title')block(c,blocks);return{head,blocks}};
 const meta=all(root,'article-meta')[0],lay=[],main=[],trans=[];
 if(meta){for(const a of all(meta,'abstract')){const type=a.getAttribute('abstract-type')||'',t=kid(a,'title'),head=t?science_plain(txt(t)):'';
   if(/graphical|toc|teaser/i.test(type))continue;
   const s=section(a,head);if(s.blocks.length)(LAYT.test(type)||LAYH.test(head)?lay:main).push(s)}
  for(const a of all(meta,'trans-abstract')){const s=section(a,'');s.lang=(a.getAttribute('xml:lang')||'').slice(0,2);if(s.blocks.length)trans.push(s)}}
 const body=all(root,'body')[0];
 /* unele reviste pun rezumatul pentru public ca secțiune în text */
 if(!lay.length)for(const area of[body,all(root,'back')[0]])if(area)for(const s of all(area,'sec')){const t=kid(s,'title');if(t&&LAYH.test(txt(t))){const x=section(s,science_plain(txt(t)));x.inBody=area===body;if(x.blocks.length)lay.push(x)}}
 const lic=meta&&all(meta,'license')[0],ref=lic&&(all(lic,'ali:license_ref')[0]||all(lic,'license_ref')[0]),ext=lic&&all(lic,'ext-link')[0];
 const licURL=String(lic&&(lic.getAttribute('xlink:href')||ref?.textContent||ext?.getAttribute('xlink:href'))||'').trim();
 const blocks=[];
 for(const s of lay)if(!s.inBody){blocks.push({t:'h',x:s.head||'Rezumat pentru public'},...s.blocks)}
 if(main.length){blocks.push({t:'h',x:'Rezumat (Abstract)'});for(const s of main){if(s.head&&!/^abstract$/i.test(s.head))blocks.push({t:'h',x:s.head});blocks.push(...s.blocks)}}
 const before=blocks.length;if(body)walk(body,blocks);
 return{lay,trans,blocks,hasBody:blocks.length>before,licURL:science_http(licURL),lic:science_lic(licURL),lang:(root.getAttribute('xml:lang')||'').slice(0,2)}}
/* id-ul textului din Europe PMC; pentru alte surse îl caută după DOI */
async function science_fid(p){
 if(p.fid||!p.doi||p.looked)return p.fid||'';
 const doi=p.doi.replace(/"/g,''),j=await science_get(`${science_EPMC}search?query=${encodeURIComponent(`DOI:"${doi}"`)}&format=json&resultType=core&pageSize=1`),r=j?.resultList?.result?.[0];
 p.looked=true;if(r&&String(r.doi||'').toLowerCase()===doi.toLowerCase())p.fid=r.pmcid||'';
 return p.fid||''}

/* ---------- AI pe dispozitiv și prompt de copiat ---------- */
async function science_device(p,abs,lang,age,signal,say){
 const text=`Title: ${p.title}\n${p.preprint?'Note: this is a preprint, not peer reviewed.\n':''}Abstract: ${abs.map(b=>b.x).join('\n')}`.slice(0,7000);
 const inL=science_AI_LANGS.includes(lang)?lang:'en',outL=science_AI_LANGS.includes(UL)?UL:'en';
 const monitor=m=>m.addEventListener('downloadprogress',e=>say(`Se descarcă modelul (o singură dată)… ${Math.round((e.loaded||0)*100)}%`));
 const opt={expectedInputs:[{type:'text',languages:inL==='en'?['en']:['en',inL]}],expectedOutputs:[{type:'text',languages:[outL]}]};
 const sopt={type:'tldr',format:'plain-text',length:'long',expectedInputLanguages:[inL],outputLanguage:outL};
 let kind='';
 if(self.LanguageModel)try{if(await LanguageModel.availability(opt)!=='unavailable')kind='lm'}catch{}
 if(!kind&&self.Summarizer)try{if(await Summarizer.availability(sopt)!=='unavailable')kind='sum'}catch{}
 if(!kind)return null;
 /* toate create() pornesc imediat, cât apăsarea butonului mai permite descărcarea modelelor */
 const mk=(s,t)=>self.Translator?Translator.create({sourceLanguage:s,targetLanguage:t,monitor}).catch(()=>null):Promise.resolve(null);
 const pOut=outL===UL?null:mk(outL,UL),pIn=science_AI_LANGS.includes(lang)?null:mk(lang,'en');
 const s=await(kind==='lm'?LanguageModel.create({...opt,initialPrompts:[{role:'system',content:science_SYS}],monitor,signal}):Summarizer.create({...sopt,sharedContext:science_ASK[age],monitor,signal}));
 try{
  let input=text;if(pIn){const t=await pIn;if(!t)throw Error('lang');input=await t.translate(text);t.destroy?.()}
  say('Generez explicația pe dispozitiv…');
  const out=String(kind==='lm'?await s.prompt(`${science_ASK[age]}\n\n${input}`,{signal}):await s.summarize(input,{signal})).replace(/\*\*/g,'');
  const tr=pOut&&await pOut;let shown=out;
  if(tr){const l=[];for(const x of out.split(/\n+/))if(x.trim())l.push(await tr.translate(x));shown=l.join('\n');tr.destroy?.()}
  return{kind,text:shown,lang:tr?UL:outL,translated:!!tr}
 }finally{s.destroy?.()}}
function science_prompt(p,abs,age){
 return`${age===5?'Explică-mi această lucrare științifică așa cum ai explica unui copil de 5 ani (ELI5): propoziții foarte scurte, cuvinte de zi cu zi, o singură comparație simplă, cel mult 100 de cuvinte.':'Explică-mi această lucrare științifică așa cum ai explica unui copil curios de 10 ani (ELI10): ce au vrut cercetătorii să afle, ce au făcut, ce au găsit și de ce contează; explică fiecare cuvânt tehnic; cel mult 180 de cuvinte.'}
Folosește numai informațiile din rezumat; nu inventa cifre sau concluzii. Dacă rezultatele sunt preliminare, spune asta. Răspunde în limba: ${LNAMES[UL]||'Română'}.

Titlu: ${p.title}
Sursă: ${p.url} · licență: ${science_licName(p.lic)}${p.preprint?' · preprint neevaluat':''}
Rezumat: ${abs.map(b=>b.x).join('\n').slice(0,6000)}`}

/* ---------- preferințe locale ---------- */
function science_load(){
 const s=store.get(science_KEY,{}),str=(v,list,d)=>list.some(x=>x[0]===v)?v:d;
 return{topics:[].concat(s.topics||[]).filter(t=>t&&typeof t.l==='string'&&typeof t.q==='string').slice(0,8),
  saved:[].concat(s.saved||[]).filter(p=>p&&['title','abs','url','doi','date','lic'].every(k=>typeof p[k]==='string')&&science_http(p.url)).slice(0,100),
  dom:science_DOMAINS.some(d=>d.id===s.dom)?s.dom:'',days:str(s.days,science_PERIODS,'30'),sort:str(s.sort,science_SORTS,'new'),
  fdays:str(s.fdays,science_PERIODS,'30'),fsort:str(s.fsort,science_SORTS,'new'),ft:!!s.ft,lay:!!s.lay,trq:!!s.trq,compact:!!s.compact}}

function mod_science(){
 start();
 const pr=science_load(),keep=()=>store.set(science_KEY,pr);
 let alive=true,view='search',seqS=0,seqF=0,seqD=0;const aborts=new Set();
 xW.push({destroy(){alive=false;aborts.forEach(a=>a.abort());aborts.clear()}});
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const external=n=>{if(typeof reader_keep==='function')reader_keep(n);return n};/* textul lucrărilor nu se trece prin traducerea interfeței */
 const render=blocks=>blocks.map(b=>external(el(b.t==='h'?'h4':b.t==='q'?'blockquote':'p',{textContent:(b.t==='li'?'• ':'')+b.x,dir:'auto'})));
 const sel=(label,list,value,on)=>{const s=el('select',{'aria-label':label},...list.map(([v,t])=>el('option',{value:v,textContent:t})));s.value=value;s.onchange=()=>{on(s.value);keep()};return s};
 const check=(label,k,on)=>{const c=el('input',{type:'checkbox',checked:!!pr[k],'aria-label':label});c.style.width='auto';c.onchange=()=>{pr[k]=c.checked;keep();on?.()};return el('label',{},c,' '+label)};
 const langName=LNAMES[UL]||UL;

 /* carduri, salvate */
 const key=p=>(p.doi||p.url).toLowerCase(),isSaved=p=>pr.saved.some(s=>key(s)===key(p)),opened=new Map();
 const star=p=>{const text=()=>isSaved(p)?'★ Salvat':'☆ Salvează';
  const b=B(text(),()=>{if(isSaved(p))pr.saved=pr.saved.filter(s=>key(s)!==key(p));
   else if(pr.saved.length>=100){b.textContent='Lista e plină (100)';return}
   else{const{looked,topic,...s}=p;pr.saved.unshift({...s,abs:s.abs.slice(0,6000)})}
   keep();b.textContent=text();tabs.saved.textContent=`⭐ Salvate (${pr.saved.length})`});return b};
 const meta=p=>[p.topic&&'Temă: '+p.topic,p.preprint&&'⚠ preprint (neevaluat)','Licență: '+science_licName(p.lic),p.cited?p.cited+' citări':'',p.src].filter(Boolean).join(' · ');
 const card=p=>{
  const openB=B('📄 Deschide',()=>detailOpen(p));opened.set(key(p),openB);
  let snippet='';if(!pr.compact){const x=science_blocks(p.abs).filter(b=>b.t!=='h').map(b=>b.x).join(' ');snippet=x.length>260?x.slice(0,260)+'…':x}
  return el('article',{},external(el('h3',{textContent:p.title,dir:'auto'})),external(el('small',{textContent:[p.by,p.journal,science_date(p.date)].filter(Boolean).join(' · ')})),
   el('small',{textContent:meta(p)}),snippet?external(el('div',{textContent:snippet,dir:'auto'})):'',el('div',{className:'bar'},openB,star(p),link('↗ Original',p.url)))};

 /* ----- căutare ----- */
 let sItems=[],sState={seen:new Set()},sOpts=null;
 const q=el('input',{type:'search',placeholder:'Caută (de ex. sleep, exoplanet, CRISPR)…'});q.setAttribute('aria-label','Termeni de căutare');
 const sStat=el('p',{role:'status'}),sList=el('div',{className:'hamlist'}),crit=el('small'),arx=link('Caută și pe arXiv','https://arxiv.org/'),more=B('Mai multe',()=>search(true));more.hidden=true;
 const criterion=()=>{const t=q.value.trim();
  crit.textContent=pr.sort==='new'?'Ordine: data publicării, cele mai recente întâi (în fiecare pagină de rezultate).':pr.sort==='cited'?'Ordine: numărul de citări raportat de sursă (lucrările foarte noi au puține).':t?'Relevanță: potrivirea textului cu termenii. Europe PMC folosește scorul său; OpenAlex combină potrivirea din titlu, rezumat și cuvinte-cheie cu citările (cel mult +50%). Cele două liste se intercalează (Crossref, când e folosit ca rezervă, are scorul său).':'Fără termeni de căutare, „relevanță” înseamnă cele mai citate din perioada aleasă.';
  arx.href=t?'https://arxiv.org/search/?searchtype=all&query='+encodeURIComponent(t):'https://arxiv.org/'};
 const search=async next=>{
  const n=++seqS;more.hidden=true;let note='';
  if(!next){criterion();sItems=[];sOpts=null;sState={seen:new Set()};sList.replaceChildren();opened.clear();sStat.textContent='Caut…';
   let terms=science_clean(q.value);
   if(terms&&pr.trq&&self.Translator&&UL!=='en')try{const t=await Translator.create({sourceLanguage:UL,targetLanguage:'en'}),en=science_clean(await t.translate(terms));t.destroy?.();if(en){note=`Caut în engleză: „${en}” (tradus automat). `;terms=en}}catch{note='Nu am putut traduce termenii. '}
   if(!alive||n!==seqS)return;
   const days=+pr.days;
   sOpts={terms,dom:science_DOMAINS.find(d=>d.id===pr.dom)||science_DOMAINS[0],sort:pr.sort,from:days?science_ymd(Date.now()-days*864e5):'',to:science_ymd(Date.now()),ft:pr.ft,lay:pr.lay}}
  if(!sOpts)return;sStat.textContent=note+'Caut…';
  const r=await science_query(sOpts,sState,25);if(!alive||n!==seqS)return;
  sItems.push(...r.items);sList.append(...r.items.map(card));
  if(sOpts.lay)note+='Numai eLife și PLOS (din Europe PMC). ';else if(sOpts.dom.id&&!sOpts.dom.epmc)note+='Domeniul ales nu e acoperit de Europe PMC. ';
  sStat.textContent=note+[sItems.length?`${sItems.length} afișate`:r.errors.length?'':'Niciun rezultat: lărgește perioada sau schimbă termenii (în engleză dau mai multe).',...r.notes,...r.errors].filter(Boolean).join(' · ');
  more.hidden=!(r.more||r.errors.length);more.textContent=r.errors.length?'Reîncearcă / mai multe':'Mai multe'};
 q.onkeydown=e=>{if(e.key==='Enter'||e.keyCode===13){e.preventDefault();search()}};
 q.oninput=criterion;
 const searchBox=el('div',{},el('div',{className:'bar'},q,B('🔎 Caută',()=>search())),
  el('div',{className:'bar'},sel('Domeniu',science_DOMAINS.map(d=>[d.id,d.n]),pr.dom,v=>{pr.dom=v;search()}),sel('Perioada',science_PERIODS,pr.days,v=>{pr.days=v;search()}),sel('Sortare',science_SORTS,pr.sort,v=>{pr.sort=v;search()})),
  el('div',{className:'bar'},check('Numai cu licență pentru text integral (CC BY, BY-SA, CC0)','ft',()=>search()),check('Numai reviste cu rezumat pentru public (eLife, PLOS)','lay',()=>search()),
   self.Translator&&UL!=='en'?check('Tradu căutarea în engleză, pe dispozitiv','trq'):''),
  crit,sStat,sList,more,el('div',{className:'bar'},arx,link('Caută și în DOAJ','https://doaj.org/search/articles')));

 /* ----- pentru tine ----- */
 let fItems=[];
 const fStat=el('p',{role:'status'}),fList=el('div',{className:'hamlist'}),chips=el('div',{className:'bar'});
 const own=el('input',{type:'text',placeholder:'Temă proprie, în engleză (de ex. black holes)',maxLength:60});own.setAttribute('aria-label','Temă proprie');
 const feed=async()=>{
  const n=++seqF;fItems=[];fList.replaceChildren();
  if(!pr.topics.length){fStat.textContent='Alege una sau mai multe teme (cel mult 8).';return}
  const days=+pr.fdays,from=days?science_ymd(Date.now()-days*864e5):'',to=science_ymd(Date.now()),lists=[],errors=new Set();
  /* temă cu temă, ca să nu depășim limitele surselor */
  for(const[i,t]of pr.topics.entries()){
   fStat.textContent=`Adun lucrările… tema ${i+1} din ${pr.topics.length}`;
   const r=await science_query({terms:t.q,phrase:true,dom:science_DOMAINS[0],sort:pr.fsort,from,to},{seen:new Set()},8);
   if(!alive||n!==seqF)return;
   lists.push(r.items.map(p=>({...p,topic:t.l})));r.errors.forEach(e=>errors.add(e))}
  fItems=science_merge(lists,new Set());fList.replaceChildren(...fItems.map(card));
  fStat.textContent=[fItems.length?`${fItems.length} lucrări, câte una din fiecare temă pe rând`:errors.size?'':'Nimic nou în perioada aleasă.',...errors].filter(Boolean).join(' · ')};
 const toggle=t=>{const i=pr.topics.findIndex(x=>x.q===t.q);if(i>=0)pr.topics.splice(i,1);else if(pr.topics.length<8)pr.topics.push(t);else{fStat.textContent='Cel mult 8 teme.';return}
  keep();drawChips(t.q);feed()};
 const drawChips=focus=>{
  const list=science_TOPICS.map(([l,x])=>({l,q:x})).concat(pr.topics.filter(t=>!science_TOPICS.some(x=>x[1]===t.q)));
  chips.replaceChildren(...list.map(t=>{const on=pr.topics.some(x=>x.q===t.q),b=B((on?'✓ ':'')+t.l,()=>toggle(t));b.className=on?'on':'';b.setAttribute('aria-pressed',String(on));if(t.q===focus)setTimeout(()=>b.focus(),0);return b}))};
 const add=()=>{const x=science_clean(own.value).replace(/"/g,'').toLowerCase();if(!x)return;own.value='';if(!pr.topics.some(t=>t.q===x))toggle({l:x,q:x})};
 own.onkeydown=e=>{if(e.key==='Enter'||e.keyCode===13){e.preventDefault();add()}};
 const feedBox=el('div',{},P('Temele alese rămân pe acest dispozitiv; la surse pleacă doar cuvintele temei.'),chips,el('div',{className:'bar'},own,B('➕ Adaugă',add)),
  el('div',{className:'bar'},sel('Perioada',science_PERIODS,pr.fdays,v=>{pr.fdays=v;feed()}),sel('Sortare',science_SORTS,pr.fsort,v=>{pr.fsort=v;feed()}),B('🔄 Actualizează',()=>{science_CACHE.clear();feed()})),
  el('small',{textContent:'Pentru fiecare temă: până la 8 lucrări din Europe PMC și 8 din OpenAlex care o au în titlu, rezumat sau cuvinte-cheie, în perioada și ordinea alese („relevanță” = scorul fiecărei surse).'}),fStat,fList);

 /* ----- salvate ----- */
 const vList=el('div',{className:'hamlist'});
 const drawSaved=()=>vList.replaceChildren(...(pr.saved.length?pr.saved.map(card):[P('Nu ai lucrări salvate. Apasă „☆ Salvează” la o lucrare.')]));
 const savedBox=el('div',{},P('Lista rămâne numai în acest browser.'),vList);

 /* ----- vizualizator ----- */
 const detail=el('div',{className:'hamlist'});detail.hidden=true;
 const detailClose=p=>{seqD++;aborts.forEach(a=>a.abort());aborts.clear();detail.hidden=true;detail.replaceChildren();boxes[view].hidden=false;tabbar.hidden=false;redraw();
  const b=opened.get(key(p));if(b){b.focus();b.scrollIntoView({block:'center'})}};
 const redraw=()=>{opened.clear();if(view==='search')sList.replaceChildren(...sItems.map(card));else if(view==='feed')fList.replaceChildren(...fItems.map(card));else drawSaved()};
 /* bloc de text cu traducere pe dispozitiv, la cerere */
 const readable=(blocks,from)=>{
  const text=el('div',{},...render(blocks)),box=el('div',{},text);
  if(self.Translator&&from!==UL){const note=el('small');let done=null,shown=false;
   const paint=t=>{shown=t;text.replaceChildren(...render(t?done:blocks));b.textContent=t?'Arată originalul':'🌐 Tradu în '+langName;note.textContent=t?' Tradus automat pe dispozitiv; poate conține greșeli.':''};
   const b=B('🌐 Tradu în '+langName,async()=>{
    if(done)return paint(!shown);
    b.disabled=true;note.textContent=' Traduc pe dispozitiv…';
    try{const t=await Translator.create({sourceLanguage:from,targetLanguage:UL}),out=[];for(const x of blocks)out.push({t:x.t,x:await t.translate(x.x)});t.destroy?.();done=out;paint(true)}
    catch(e){note.textContent=e.name==='NotAllowedError'?' Apasă din nou, ca să pornească descărcarea modelului.':' Traducerea din această limbă nu e disponibilă în browser.'}
    b.disabled=false});
   box.append(b,note)}
  return box};
 const detailOpen=p=>{
  const n=++seqD,live=()=>alive&&n===seqD,free=science_FREE.includes(p.lic),abs=science_blocks(p.abs);
  const lang=String(p.lang||'').slice(0,2)||typeof reader_guess==='function'&&reader_guess(abs.map(b=>b.x).join(' '))||'en';
  const layBox=el('div'),ai=el('div',{'aria-live':'polite'}),st=el('p',{role:'status'}),promptBox=el('div',{role:'status'});
  let art=null,gen=0,layShown=false,laySections=[];
  const article=()=>art||(art=(async()=>{const fid=await science_fid(p);return fid?science_article(fid):null})().catch(e=>{art=null;if(e.message==='404')return null;throw e}));
  const usable=a=>a&&(!a.lic||science_FREE.includes(a.lic));
  const read=blocks=>reader_open({title:p.title,by:p.by,date:p.date,source:[p.journal,p.src].filter(Boolean).join(' · '),url:p.url,license:science_licName(p.lic),lang,blocks});

  const copyPrompt=async age=>{const t=science_prompt(p,abs,age);
   try{await navigator.clipboard.writeText(t);promptBox.replaceChildren(`Promptul ELI${age} e copiat. Lipește-l în asistentul AI pe care îl folosești.`)}
   catch{const a=el('textarea',{rows:8,value:t,readOnly:true,'aria-label':'Prompt de copiat'});promptBox.replaceChildren('Copiază textul de mai jos:',a);a.focus();a.select()}};
  const copyBar=()=>el('div',{className:'bar'},B('📋 Copiază prompt ELI5',()=>copyPrompt(5)),B('📋 Copiază prompt ELI10',()=>copyPrompt(10)));
  const showLay=a=>{
   if(layShown)return true;
   if(!a||!a.lay.length)return false;
   const ro=a.trans.find(t=>t.lang===UL);
   layBox.replaceChildren(el('h4',{textContent:'📗 Pe înțelesul tuturor (scris de autori/editori, nu de AI)'}),...(ro?render(ro.blocks):[]),...a.lay.map(s=>readable(s.blocks,a.lang||lang)));
   laySections=a.lay.flatMap(s=>[{t:'h',x:s.head||'Pe înțelesul tuturor'},...s.blocks]);return layShown=true};
  const generate=async age=>{
   const m=++gen,ac=self.AbortController?new AbortController():null;if(ac)aborts.add(ac);const note=P('Pregătesc explicația…');ai.replaceChildren(note);
   try{const r=await science_device(p,abs,lang,age,ac?.signal,t=>{note.textContent=t});
    if(!live()||m!==gen)return;
    if(!r)ai.replaceChildren(P('Acest browser sau dispozitiv nu are AI local (Prompt API: Chrome 148 sau mai nou, pe calculator, cu destulă memorie). Copiază promptul de mai jos într-un asistent AI.'));
    else ai.replaceChildren(el('h4',{textContent:`${age===5?'🧒':'🧑'} ELI${age} · generat automat, poate greși`}),
     el('div',{},...r.text.split(/\n+/).filter(x=>x.trim()).map(x=>external(el('p',{textContent:x.trim(),dir:'auto',lang:r.lang})))),
     el('small',{textContent:(r.kind==='lm'?'Model local din browser (Prompt API).':'Rezumat local (Summarizer API); poate să nu fie la nivelul de vârstă cerut.')+(r.translated?' Tradus automat.':r.lang!==UL?' Traducerea în '+langName+' nu e disponibilă.':'')+' Verifică în textul original.'}))
   }catch(e){if(!live()||m!==gen)return;
    ai.replaceChildren(P(e.name==='NotAllowedError'?'Mai apasă o dată butonul ELI, ca să pornească descărcarea modelului.':e.message==='lang'?'Modelul local nu știe limba rezumatului. Copiază promptul de mai jos.':'AI-ul local nu a putut genera explicația. Copiază promptul de mai jos.'))}
   finally{if(ac)aborts.delete(ac)}};
  /* întâi rezumatul scris de oameni, dacă există */
  const eli=async age=>{const m=++gen;ai.replaceChildren(P('Caut un rezumat scris de autori…'));
   const a=await article().catch(()=>null);if(!live()||m!==gen)return;
   if(a&&showLay(a)){ai.replaceChildren(P('📗 Există deja o explicație pentru public scrisă de autori/editori (mai jos).'),B(`🤖 Vreau și mai simplu, cu AI (ELI${age})`,()=>generate(age)));layBox.scrollIntoView({block:'nearest'});return}
   generate(age)};
  const full=B('📖 Citește textul integral',async()=>{
   if(!free){st.textContent=`Licența ${science_licName(p.lic)} nu permite afișarea textului integral aici. Deschide originalul.`;return}
   if(typeof reader_open!=='function'){st.textContent='Cititorul nu e disponibil.';return}
   full.disabled=true;st.textContent='Încarc textul integral…';
   try{const a=await article();if(!live())return;
    if(!usable(a)||!a.hasBody)st.textContent='Textul integral nu e disponibil aici într-un format citibil. Deschide originalul.';
    else{st.textContent='';reader_open({title:p.title,by:p.by,date:p.date,source:[p.journal,'text din Europe PMC'].filter(Boolean).join(' · '),url:p.url,license:science_licName(a.lic||p.lic)+(a.licURL?' · '+a.licURL:''),lang:a.lang||lang,blocks:a.blocks})}
   }catch{if(live())st.textContent='Nu am putut încărca textul (rețea sau sursă indisponibilă). Încearcă din nou.'}
   full.disabled=false});
  const bar=el('div',{className:'bar'},B('🧒 ELI5',()=>eli(5)),B('🧑 ELI10',()=>eli(10)),full);
  if(typeof reader_open==='function')bar.append(B('📖 Rezumatele în cititor',()=>read([...laySections,{t:'h',x:'Rezumat'},...abs])));
  bar.append(star(p),link('↗ Original',p.url));if(p.pdf)bar.append(link('⬇ PDF',p.pdf));
  const back=B('← Înapoi la listă',()=>detailClose(p));
  detail.replaceChildren(el('div',{className:'bar'},back),external(el('h3',{textContent:p.title,dir:'auto'})),
   external(el('p',{textContent:[p.by,p.journal,science_date(p.date)].filter(Boolean).join(' · ')})),el('small',{textContent:meta(p)}),
   p.preprint?P('⚠ Preprint: nu a trecut încă prin evaluarea colegială.'):'',bar,st,ai,copyBar(),promptBox,layBox,el('h4',{textContent:'Rezumat (de la autori)'}),readable(abs,lang),
   el('small',{textContent:`Licența lucrării: ${science_licName(p.lic)}. ${p.doi?'DOI: '+p.doi:''}`}));
  boxes[view].hidden=true;tabbar.hidden=true;detail.hidden=false;back.focus();detail.scrollIntoView({block:'start'});
  layBox.replaceChildren(el('small',{textContent:'Caut un rezumat pentru public scris de autori…'}));
  article().then(a=>{if(live()&&!showLay(a))layBox.replaceChildren(el('small',{textContent:'Fără rezumat separat pentru public în textul disponibil.'}))})
   .catch(()=>{if(live()&&!layShown)layBox.replaceChildren(el('small',{textContent:'Rezumatul pentru public nu a putut fi căutat acum.'}))})};

 /* ----- file ----- */
 const boxes={search:searchBox,feed:feedBox,saved:savedBox};
 let loaded={};
 const show=v=>{view=v;for(const k in boxes){boxes[k].hidden=k!==v;tabs[k].classList.toggle('on',k===v);tabs[k].setAttribute('aria-pressed',String(k===v))}
  if(v==='saved')return drawSaved();
  if(loaded[v])return redraw();loaded[v]=true;if(v==='search')search();else{drawChips();feed()}};
 const tabs={search:B('🔎 Caută',()=>show('search')),feed:B('✨ Pentru tine',()=>show('feed')),saved:B(`⭐ Salvate (${pr.saved.length})`,()=>show('saved'))};
 const tabbar=el('div',{className:'bar'},...Object.values(tabs),check('Listă compactă','compact',()=>redraw()));
 panel('🔬 Știință deschisă',P('Lucrări cu acces deschis, cu licența afișată. Textul integral apare aici doar pentru CC BY, CC BY-SA și CC0. Termenii căutați ajung la Europe PMC, OpenAlex și, ca rezervă, Crossref.'),
  tabbar,searchBox,feedBox,savedBox,detail,
  el('p',{},'Surse: ',link('Europe PMC','https://europepmc.org/'),link('OpenAlex','https://openalex.org/'),link('Crossref','https://www.crossref.org/'),' Drepturile asupra lucrărilor aparțin autorilor, în condițiile licenței indicate.'));
 show(pr.topics.length?'feed':'search')}
async function science_article(fid){return science_jats(await science_get(`${science_EPMC}${encodeURIComponent(fid)}/fullTextXML`,true))}
