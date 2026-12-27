/* SPDX-License-Identifier: Apache-2.0
   ===== 🗂 Portaluri de date: data.gov.ro și data.europa.eu =====
   Explorator peste API-ul de căutare al portalului european (CORS, fără cheie), care preia și seturile din data.gov.ro
   (data.gov.ro nu trimite antete CORS verificabile și nu poate fi citit de aici). Licența apare numai dacă portalul o declară.
   Conținut din seturi cu licență verificată:
   - școli: Eurostat GISCO; licența pe țări în https://gisco-services.ec.europa.eu/pub/education/metadata.pdf
     (România: Ministerul Educației, data.gov.ro, OGL-ROU-1.0; Austria, Croația, Irlanda, Suedia: CC BY);
   - denumiri protejate: eAmbrosia, licența de reutilizare a Comisiei Europene (Decizia 2011/833/UE), conform
     https://data.europa.eu/data/datasets/eambrosia-eu-geographical-indications-register
   Nu se păstrează date de contact (telefon, e-mail, grupuri de producători).
   /date/*.json sunt copii compacte, opționale (date-ro.mjs); fără ele se citește sursa direct. */
const portaluri_API='https://data.europa.eu/api/hub/search/search';
const portaluri_DATE='https://ubiqua.fediverse.ro/date/';
const portaluri_GI='https://webgate.ec.europa.eu/eambrosia-api/api/v1/geographical-indications';
const portaluri_GISCO='https://gisco-services.ec.europa.eu/pub/education/';
const portaluri_INC='id,title,description.ro,description.en,modified,publisher.name,catalog.id,distributions.format.id,distributions.license,distributions.access_url,distributions.download_url,distributions.title.ro,distributions.title.en';
const portaluri_TARI='ro|România,at|Austria,be|Belgia,bg|Bulgaria,cz|Cehia,cy|Cipru,hr|Croația,dk|Danemarca,ee|Estonia,fi|Finlanda,fr|Franța,de|Germania,gr|Grecia,ie|Irlanda,it|Italia,lv|Letonia,lt|Lituania,lu|Luxemburg,mt|Malta,pl|Polonia,pt|Portugalia,sk|Slovacia,si|Slovenia,es|Spania,se|Suedia,nl|Țările de Jos,hu|Ungaria,al|Albania,ch|Elveția,is|Islanda,li|Liechtenstein,md|Republica Moldova,me|Muntenegru,no|Norvegia,rs|Serbia,gb|Regatul Unit,ua|Ucraina,inst|Instituțiile UE,all|Toate țările';
/* temele data.gov.ro (portalul european nu are temă pentru ele): căutare după cuvinte-cheie */
const portaluri_RO=[['agri','🌾','Agricultură și păduri','agricultură agricultura agricol silvic păduri paduri pescuit'],
 ['econ','💶','Economie și bani publici','buget bugetară plăți plati achiziții achizitii investiții firme'],
 ['educ','🎓','Educație și cultură','învățământ invatamant școli scoli universitar muzee muzeu biblioteca patrimoniu'],
 ['ener','⚡','Energie','energie energetic electrică gaze petrol'],['envi','🌳','Mediu','mediu poluanți deseuri deșeuri protejate emisii poluare'],
 ['gove','🏛','Administrație publică','funcționari functionari primăria primaria alegeri consiliul'],
 ['heal','🏥','Sănătate','sănătate sanatate spital spitale medicamente farmacii'],
 ['just','⚖','Justiție și siguranță','justiție justitie penitenciare anticorupție instanțe infracțiuni'],
 ['regi','🏘','Regiuni și localități','urbanism localități localitati cadastru regională'],
 ['soci','👥','Populație și social','șomaj somaj ANOFM populație populatie pensii refugiați'],
 ['tran','🚌','Transport','transport drumuri rutier feroviar aerian naval'],
 ['tech','🔬','Știință și digital','cercetare știință stiinta digitalizare comunicații informatică'],
 ['urg','🚒','Urgențe','pompieri incendii ISU inundații cutremur'],['tur','🏖','Turism','turism turistică turistica cazare']];
/* instituțiile cu cele mai multe seturi: nume exact în portal (inclusiv spațiile)|etichetă */
const portaluri_PUB=['Ministerul Dezvoltării Regionale și Administrației Publice|Dezvoltare regională','Inspectoratul General pentru Situaţii de Urgenţă|Situații de urgență',
 'Agenția Națională pentru Protecția Mediului|Protecția mediului','Agenția Națională pentru Ocuparea Forței de Muncă|Ocuparea forței de muncă','Ministerul Sănătății|Sănătate',
 'Ministerul Educației|Educație','Agenția Națională de Cadastru și Publicitate Imobiliară|Cadastru','Ministerul Finanțelor Publice|Finanțe','Institutul Național de Statistică|Statistică',
 'Institutul Național al Patrimoniului|Patrimoniu','Muzeul Național de Istorie a României|Muzeul de Istorie','Muzeul Naţional al Satului "Dimitrie Gusti"|Muzeul Satului',
 'Muzeul Național al Țăranului Român|Muzeul Țăranului','Oficiul Național al Registrului Comerțului|Registrul Comerțului','Ministerul Justiției|Justiție','Autoritatea Electorală Permanentă|Alegeri',
 'Inspectoratul General pentru Imigrări|Imigrări','Agenția Națională a Funcționarilor Publici |Funcționari publici','Administrația Națională de Meteorologie|Meteorologie',
 'Administraţia Naţională Apele Române|Apele Române','Ministerul Transporturilor|Transporturi','Ministerul Energiei|Energie','Consiliul Județean Cluj|CJ Cluj','Consiliul Județean Vrancea|CJ Vrancea'];
const portaluri_UE=[['AGRI','🌾','Agricultură, pescuit, păduri'],['ECON','💶','Economie și finanțe'],['EDUC','🎓','Educație, cultură, sport'],['ENER','⚡','Energie'],['ENVI','🌳','Mediu'],
 ['GOVE','🏛','Guvern și sector public'],['HEAL','🏥','Sănătate'],['INTR','🌍','Relații internaționale'],['JUST','⚖','Justiție și siguranță'],['REGI','🏘','Regiuni și orașe'],
 ['SOCI','👥','Populație și societate'],['TECH','🔬','Știință și tehnologie'],['TRAN','🚌','Transport']];
/* categoriile seturilor cu valoare ridicată (Regulamentul (UE) 2023/138) */
const portaluri_HVD=[['c_ac64a52d','🗺','Geospațiale'],['c_dd313021','🛰','Mediu și observarea Pământului'],['c_164e0bf5','🌦','Meteorologice'],['c_e1da4e07','📊','Statistice'],['c_a9135398','🏢','Societăți comerciale'],['c_b79e35eb','🚆','Mobilitate']];
/* școli: nume, centru de rezervă, chenar [lat min, lon min, lat max, lon max], oraș de rezervă, sursă și licență */
const portaluri_SC={ro:['România',44.4325,26.1039,[43.6,20.2,48.3,29.8],'București','Ministerul Educației (data.gov.ro), OGL-ROU-1.0'],
 at:['Austria',48.2082,16.3738,[46.3,9.5,49.1,17.2],'Viena','Statistik Austria, CC BY 4.0'],hr:['Croația',45.815,15.9819,[42.3,13.4,46.6,19.5],'Zagreb','Ministerul Educației din Croația, CC BY'],
 ie:['Irlanda',53.3498,-6.2603,[51.4,-10.7,55.5,-5.9],'Dublin','Department of Education, CC BY 4.0'],se:['Suedia',59.3293,18.0686,[55.2,10.9,69.1,24.2],'Stockholm','Skolverket, CC BY 4.0']};
/* județele după codul SIRUTA (primele cifre ale codului de unitate școlară) */
const portaluri_JUD='Alba,Arad,Argeș,Bacău,Bihor,Bistrița-Năsăud,Botoșani,Brașov,Brăila,Buzău,Caraș-Severin,Cluj,Constanța,Covasna,Dâmbovița,Dolj,Galați,Gorj,Harghita,Hunedoara,Ialomița,Iași,Ilfov,Maramureș,Mehedinți,Mureș,Neamț,Olt,Prahova,Satu Mare,Sălaj,Sibiu,Suceava,Teleorman,Timiș,Tulcea,Vaslui,Vâlcea,Vrancea,București'.split(',');
const portaluri_LV={0:'preșcolar',1:'primar',2:'gimnazial',3:'liceal',4:'postliceal'};
const portaluri_GIT={PDO:['DOP','Denumire de origine protejată (DOP): producția, prelucrarea și pregătirea au loc în zona de origine.'],
 PGI:['IGP','Indicație geografică protejată (IGP): cel puțin o etapă (producție, prelucrare sau pregătire) are loc în zona de origine.'],
 GI:['IG','Indicație geografică (IG) pentru băuturi spirtoase: calitatea sau reputația țin de locul de origine.']};
const portaluri_PR={FOOD:'Aliment',WINE:'Vin',SPIRIT:'Băutură spirtoasă'};
const portaluri_ST={registered:'înregistrată',applied:'cerere depusă, încă neînregistrată',published:'publicată, în perioada de opoziție'};
/* pictograma după codul vamal (NC) */
const portaluri_CN={'0409':'🍯','02':'🍖','03':'🐟','04':'🧀','07':'🥒','08':'🍎','09':'🌿','10':'🌾','16':'🍖','17':'🍬','18':'🍫','19':'🍞','20':'🍯','2203':'🍺','2204':'🍷','2208':'🍸','22':'🍹'};
let portaluri_sel=null,portaluri_gps=null,portaluri_redo=null;
const portaluri_mem=new Map();
const portaluri_once=(k,f)=>{let p=portaluri_mem.get(k);if(!p){p=f();portaluri_mem.set(k,p);p.catch(()=>portaluri_mem.delete(k))}return p};
const portaluri_cc=()=>portaluri_sel?portaluri_sel.value:'ro';
const portaluri_t=o=>typeof o==='string'?o:o?o.ro||o.en||o[Object.keys(o)[0]]||'':'';
const portaluri_cut=(s,n)=>s.length>n?s.slice(0,n-1).trim()+'…':s;
const portaluri_zi=s=>s?String(s).slice(0,10).split('-').reverse().join('.'):'';
const portaluri_href=u=>{const v=String(u||'').trim().replace(/^http:\/\/data\.gov\.ro/i,'https://data.gov.ro').replace(/ /g,'%20');return /^https?:\/\/[^\s"<>\\]+$/i.test(v)?v:''};
const portaluri_open=u=>window.open(u,'_blank','noopener,noreferrer');
const portaluri_one=v=>Array.isArray(v)?v[0]:v;
const portaluri_fmt=f=>String(f||'').replace(/^\.+|\.+$/g,'').replace(/_SRVC$/i,'').replace(/^word$/i,'DOC').toUpperCase().slice(0,12);
function portaluri_lic(l){
 const s=String(l&&(l.resource||l.id||l.label)||''),u=s.toLowerCase();if(!s)return'';
 let m=u.match(/creativecommons\.org\/licenses\/(by(?:-[a-z]{2})*)\/?(\d\.\d)?/)||u.match(/^cc_(by(?:_(?:sa|nc|nd))*)_(\d_\d)/);
 if(m)return'CC '+m[1].toUpperCase().replace(/_/g,'-')+(m[2]?' '+m[2].replace('_','.'):'');
 if(/cc0|cc-zero|publicdomain\/zero/.test(u))return'CC0';
 if(/com_reuse|2011\/833/.test(u))return'Reutilizare Comisia Europeană';
 if(/dl-de\/by|dl-by-de/.test(u))return'DL-DE BY (Germania)';if(/dl-de\/zero|dl-zero/.test(u))return'DL-DE Zero';
 if(/etalab|licence-ouverte|lov2/.test(u))return'Licence Ouverte (Franța)';if(/odbl/.test(u))return'ODbL';if(/iodl/.test(u))return'IODL (Italia)';if(/ogl|open-government-licen/.test(u))return'OGL';
 if(/noconditionsapply/.test(u))return'fără condiții (INSPIRE)';if(/conditionsunknown/.test(u))return'';
 const lab=String(l.label||l.id||'');if(lab&&!/^https?:/i.test(lab))return portaluri_cut(lab.replace(/_/g,' '),40);
 m=u.match(/^https?:\/\/(?:www\.)?([^\/]+)/);return m?'vezi '+m[1]:portaluri_cut(s,40)}

/* ===== Explorator data.europa.eu ===== */
function portaluri_url(o){
 const f={};if(o.cc==='inst')f.superCatalog=['european-union-open-data-portal'];else if(o.cc&&o.cc!=='all')f.country=[o.cc];
 if(o.cat)f.categories=[o.cat];if(o.hvd)f.hvdCategory=[o.hvd];if(o.ishvd)f.is_hvd=['true'];if(o.ro)f.catalog=['data-gov-ro'];if(o.pub)f.publisher=[o.pub];
 const p={filter:'dataset',limit:24,page:o.page||0,facets:JSON.stringify(f),includes:portaluri_INC};
 if(o.q)p.q=o.q;if(o.sort)p.sort='modified+desc';
 return portaluri_API+'?'+Object.keys(p).map(k=>k+'='+encodeURIComponent(p[k])).join('&')}
async function portaluri_find(o){const j=await hub_json(portaluri_url(o)),r=j&&j.result;if(!r||!Array.isArray(r.results))throw Error('răspuns');return r}
function portaluri_card(x,ic){
 const ds=x.distributions||[],files=[],seen=new Set(),fm=new Set(),lic=new Set();
 for(const d of ds){const f=portaluri_fmt(d.format&&d.format.id);if(f)fm.add(f);const l=portaluri_lic(d.license);if(l)lic.add(l);
  const a=portaluri_href(portaluri_one(d.download_url))||portaluri_href(portaluri_one(d.access_url));if(a&&!seen.has(a)){seen.add(a);files.push([a,f,hub_text(portaluri_t(d.title))])}}
 const pub=x.publisher&&hub_text(x.publisher.name)||'',desc=hub_text(portaluri_t(x.description)),date=portaluri_zi(x.modified),l=[...lic].join(', '),f=[...fm].slice(0,4).join(', ');
 const actions=files.slice(0,4).map(([a,f,n])=>['⬇ '+(f||'fișier')+(n?' · '+portaluri_cut(n,30):'')+' · '+a.split('/')[2],()=>portaluri_open(a)]);
 if(x.catalog&&x.catalog.id==='data-gov-ro')actions.push(['🇷🇴 Pe data.gov.ro',()=>portaluri_open('https://data.gov.ro/dataset/'+encodeURIComponent(x.id))]);
 return{t:hub_text(portaluri_t(x.title))||x.id,s:[pub,f].filter(Boolean).join(' · '),
  d:[portaluri_cut(desc,700),'Licență: '+(l||'nedeclarată în portalul european; verifică pe pagina setului')+'.',date&&'Actualizat: '+date+'.',files.length&&'Fișiere și servicii: '+files.length+'.'].filter(Boolean).join('\n'),
  ic,lic:l||'licență nedeclarată',href:'https://data.europa.eu/data/datasets/'+encodeURIComponent(x.id)+'?locale=ro',hrefText:'🇪🇺 Pagina setului',actions}}
/* o subcategorie de seturi; dacă pentru țara aleasă e goală, caută în toate țările și spune asta */
function portaluri_sets(id,ic,n,o,ph,extra){const st=new Map();let wide=false;
 return{id,ic,n,ph,load:async({q,page})=>{
  let seen=st.get(q);if(!page||!seen){seen=new Set();st.set(q,seen)}
  const p=Object.assign({},o,{page},q?{q}:{});if(o.byCountry)p.cc=wide?'all':portaluri_cc();
  let r=await portaluri_find(p);
  if(!r.count&&!page&&!q&&o.byCountry&&p.cc!=='all'){p.cc='all';wide=true;r=await portaluri_find(p)}
  const items=r.results.filter(x=>x&&x.id&&!seen.has(x.id)&&seen.add(x.id)).map(x=>portaluri_card(x,ic));
  const note=[wide?'Pentru țara aleasă portalul nu are seturi în această rubrică: arăt toate țările.':'',extra||'',r.count?Number(r.count).toLocaleString('ro-RO')+' rezultate în portal.':''].filter(Boolean).join(' ');
  return{items,more:(page+1)*24<r.count&&r.results.length>0,note}}}}

/* ===== Denumiri protejate (eAmbrosia) ===== */
const portaluri_giRow=x=>[x.giIdentifier,(x.protectedNames||[]).join(' / ').trim(),(x.countries||[]).join(','),x.giType,x.productType,x.status,x.euProtectionDate||'',(x.cnClassification&&x.cnClassification[0]&&x.cnClassification[0].cnText)||'',x.fileNumber||''];
function portaluri_gi(){return portaluri_once('gi',async()=>{
 try{const j=await hub_json(portaluri_DATE+'gi.json',{signal:AbortSignal.timeout(8000)});if(j&&j.items&&j.items.length)return{rows:j.items,date:portaluri_zi(j.dataDate)}}catch(e){}
 const a=await hub_json(portaluri_GI,{signal:AbortSignal.timeout(60000)});if(!Array.isArray(a)||!a.length)throw Error('răspuns');
 return{rows:a.filter(x=>x&&!x.removedFlag).map(portaluri_giRow),date:portaluri_zi(new Date().toISOString())}})}
function portaluri_tara(c){try{return new Intl.DisplayNames(['ro'],{type:'region'}).of(c)||c}catch(e){return c}}
function portaluri_giCard(r){
 const t=portaluri_GIT[r[3]]||[r[3],''],cn=String(r[7]).replace(/\s/g,''),ic=portaluri_CN[cn.slice(0,4)]||portaluri_CN[cn.slice(0,2)]||(r[4]==='WINE'?'🍷':r[4]==='SPIRIT'?'🍸':'🍲'),where=r[2].split(',').map(portaluri_tara).join(', ');
 return{t:r[2]==='RO'?r[1].replace(/Ş/g,'Ș').replace(/ş/g,'ș').replace(/Ţ/g,'Ț').replace(/ţ/g,'ț'):r[1],s:[t[0],portaluri_PR[r[4]]||r[4],where,r[5]!=='registered'?portaluri_ST[r[5]]:''].filter(Boolean).join(' · '),
  d:[t[1],'Țara: '+where+'.','Stare: '+(portaluri_ST[r[5]]||r[5])+'.',r[6]&&(r[5]==='registered'?'Protejată în UE din ':'Data din registru: ')+portaluri_zi(r[6])+'.',r[8]&&'Dosar: '+r[8]+'.'].filter(Boolean).join('\n'),
  ic,lic:'eAmbrosia · © Uniunea Europeană',href:'https://ec.europa.eu/agriculture/eambrosia/geographical-indications-register/details/'+encodeURIComponent(r[0]),hrefText:'📜 Fișa din registrul UE',
  actions:[['📖 Caută pe Wikipedia',()=>portaluri_open('https://ro.wikipedia.org/w/index.php?search='+encodeURIComponent(r[1].split(' / ')[0]))]]}}
function portaluri_giSub(id,ic,n,pick,byDate){
 return{id,ic,n,ph:'Caută un produs…',load:async({q,page})=>{
  const d=await portaluri_gi(),cc=portaluri_cc().toUpperCase();let L=d.rows,note='';
  if(cc!=='ALL'&&cc!=='INST'){L=L.filter(r=>r[2].split(',').indexOf(cc)>=0);if(!L.length){L=d.rows;note='Țara aleasă nu are denumiri în registru; arăt toate țările. '}}
  /* registrul are uneori mai multe intrări cu același nume: rămâne cea mai veche înregistrare */
  const best=new Map();for(const r of L){if(!pick(r))continue;const k=norm(r[1])+'|'+r[3]+r[4]+r[2],o=best.get(k);if(!o||(o[5]!=='registered'&&r[5]==='registered')||(o[5]===r[5]&&r[6]<o[6]))best.set(k,r)}
  L=[...best.values()];if(q){const w=norm(q);L=L.filter(r=>norm(r[1]).includes(w))}
  L.sort(byDate?(a,b)=>String(b[6]).localeCompare(String(a[6])):(a,b)=>a[1].localeCompare(b[1],'ro'));
  return{items:L.slice(page*24,page*24+24).map(portaluri_giCard),more:(page+1)*24<L.length,note:note+L.length+' denumiri în registrul UE (eAmbrosia)'+(d.date?', date din '+d.date:'')+'.'}}}}

/* ===== Școli (Eurostat GISCO) ===== */
function portaluri_csv(t){const rows=[],re=/("(?:[^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/g;let r=[],m;
 while((m=re.exec(t))){let v=m[1];if(v.charAt(0)==='"')v=v.slice(1,-1).replace(/""/g,'"');r.push(v);if(m[2]===',')continue;if(r.length>1||r[0])rows.push(r);r=[];if(!m[2])break}
 return rows}
/* „ȘCOALA GIMNAZIALĂ NR.1” → „Școala Gimnazială Nr.1” (numai pentru textele scrise integral cu majuscule) */
function portaluri_titlu(s){s=String(s||'').replace(/Ş/g,'Ș').replace(/Ţ/g,'Ț').replace(/ş/g,'ș').replace(/ţ/g,'ț').replace(/\s+/g,' ').trim();if(!s||s!==s.toUpperCase())return s;
 return s.toLowerCase().replace(/(^|[\s"„”'(\-.\/])([^\s"„”'(\-.\/]+)/g,(m,p,w)=>p+(/^(ii|iii|iv|vi|vii|viii|ix|xi|xii)$/.test(w)?w.toUpperCase():p===' '&&/^(de|din|și|cu|la|pe|în|al|a|ale|cel|lui)$/.test(w)?w:w.charAt(0).toUpperCase()+w.slice(1)))}
function portaluri_rows(text,cc){
 const a=portaluri_csv(text.replace(/^\ufeff/,'')),h=a[0]||[],I={};for(const k of['id','name','city','lat','lon','levels','public_private','ref_date'])I[k]=h.indexOf(k);
 if(I.name<0||I.lat<0||I.lon<0)throw Error('format');
 const rows=a.slice(1).map(r=>{const la=+r[I.lat],lo=+r[I.lon],pp=r[I.public_private];if(!r[I.name]||!la||!lo)return null;
  return[portaluri_titlu(r[I.name]),portaluri_titlu(r[I.city]),Math.round(la*1e5)/1e5,Math.round(lo*1e5)/1e5,r[I.levels]||'',pp==='PRIVATE'?1:pp==='PUBLIC'?0:-1,cc==='ro'?+('000000000'+String(r[I.id]).slice(3)).slice(-10).slice(0,2):0]}).filter(Boolean);
 return{rows,ref:((a[1]||[])[I.ref_date]||'').replace(/\//g,'.')}}
const portaluri_jud=c=>c>=1&&c<=40?portaluri_JUD[c-1]:c===51?'Călărași':c===52?'Giurgiu':'';
/* copie compactă din /date/ (pe județe pentru România), altfel fișierul GISCO întreg; get(loc) → rândurile din jur sau toate */
function portaluri_scoli(cc){return portaluri_once('sc-'+cc,async()=>{
 try{const j=await hub_json(portaluri_DATE+'scoli-'+cc+'.json',{signal:AbortSignal.timeout(8000)});
  if(j&&j.items&&j.items.length){const ref=portaluri_zi(j.dataDate);if(!j.items[0].f)return{ref,get:async()=>j.items};
   return{ref,get:async c=>{const L=j.items.filter(p=>!c||(c.la>p.bbox[0]-.6&&c.la<p.bbox[2]+.6&&c.lo>p.bbox[1]-.85&&c.lo<p.bbox[3]+.85));
    const a=[];for(let i=0;i<L.length;i+=6)a.push(...await Promise.all(L.slice(i,i+6).map(p=>portaluri_once('f-'+p.f,()=>hub_json(portaluri_DATE+p.f)))));return[].concat(...a.map(x=>x.items))}}}}catch(e){}
 const r=await fetch(portaluri_GISCO+'last/csv/'+cc.toUpperCase()+'.csv',{signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error(r.status);
 const d=portaluri_rows(await r.text(),cc);return{ref:d.ref,get:async()=>d.rows}})}
function portaluri_loc(cc){const S=portaluri_SC[cc],b=S[3],p=portaluri_gps||placeNow();
 if(p&&+p.la>=b[0]&&+p.la<=b[2]&&+p.lo>=b[1]&&+p.lo<=b[3])return{la:+p.la,lo:+p.lo,n:p.n||'locul ales',pre:''};
 return{la:S[1],lo:S[2],n:S[4],pre:'Locul ales nu este în '+S[0]+'. '}}
function portaluri_scNote(c,extra){
 const info=P(c.pre+'Lângă: '+c.n+'. '+extra),bar=el('div',{className:'bar'},B('📍 Lângă poziția mea (GPS)',()=>{info.textContent='Aștept GPS-ul…';whereAmI().then(p=>{if(!document.getElementById('sec-portaluri').open)return;if(p&&p.gps){portaluri_gps=p;portaluri_redo()}else info.textContent='Nu am putut afla poziția prin GPS. Alege un loc pe hartă.'})}));
 if(portaluri_gps)bar.append(B('↩ Înapoi la locul ales',()=>{portaluri_gps=null;portaluri_redo()}));
 return el('div',{},info,bar)}
function portaluri_school(r,dist,c,cc,ref){
 const S=portaluri_SC[cc],lv=r[4].split('-'),names=lv.map(x=>portaluri_LV[x]).filter(Boolean),jud=portaluri_jud(r[6]);
 const x={t:r[0],s:[r[1],jud&&'jud. '+jud,kmText(dist)].filter(Boolean).join(' · '),
  d:[names.length&&'Niveluri: '+names.join(', ')+'.',r[5]===1?'Privată.':r[5]===0?'Publică.':'',ref&&'Date de referință: '+ref+'.','Poziție geocodată de Eurostat: pot exista erori.'].filter(Boolean).join('\n'),
  ic:lv.indexOf('3')>=0?'🎓':r[4]==='0'?'🧸':'🏫',la:r[2],lo:r[3],lic:S[5]+' · Eurostat GISCO',href:portaluri_GISCO+'metadata.pdf',hrefText:'📄 Sursa și licența',
  actions:[['🧭 Traseu',()=>portaluri_open(dirURL(c,{la:r[2],lo:r[3]}))]]};
 if(cc==='ro')x.actions.push(['🇷🇴 Rețeaua școlară pe data.gov.ro',()=>portaluri_open('https://data.gov.ro/en/dataset/retea-scolara-2025-2026')]);
 return x}
function portaluri_scSub(id,ic,n,pick,ph){
 return{id,ic,n,ph,load:async({q,page})=>{
  let cc=portaluri_cc(),warn='';if(!portaluri_SC[cc]){cc='ro';warn='Școli cu licență deschisă verificată: România, Austria, Croația, Irlanda, Suedia; arăt România. '}
  const d=await portaluri_scoli(cc),c=portaluri_loc(cc),w=q?norm(q):'';
  let L=await d.get(q?null:c);if(pick)L=L.filter(pick);
  if(w)L=L.filter(r=>(r.h||(r.h=norm(r[0]+' '+r[1]+' '+portaluri_jud(r[6])))).includes(w));
  let M=L.map(r=>[r,km([c.la,c.lo],[r[2],r[3]])]);if(!q)M=M.filter(x=>x[1]<60);M.sort((a,b)=>a[1]-b[1]);
  const items=M.slice(page*24,page*24+24).map(x=>portaluri_school(x[0],x[1],c,cc,d.ref));
  const why=pick&&id==='priv'&&(cc==='hr'||cc==='ie')?'Sursa nu spune care școli sunt private în '+portaluri_SC[cc][0]+'. ':'';
  return{items,more:(page+1)*24<M.length,note:portaluri_scNote(c,warn+why+(q?M.length+' potriviri în toată țara, cele mai apropiate primele.':M.length+' în raza de 60 km.')+(d.ref?' Date din '+d.ref+'.':'')+' Se filtrează pe dispozitiv: poziția nu pleacă nicăieri.')}}}}
const portaluri_has=l=>r=>l.some(x=>r[4].split('-').indexOf(x)>=0);

/* ===== Rubrica ===== */
function portaluri_hub(){
 const S=portaluri_sets,find='Caută în data.gov.ro…';
 return hub({key:'ubq_portaluri',layer:()=>xL,intro:'Date deschise din data.gov.ro și din portalul european data.europa.eu (textul căutat este trimis la data.europa.eu), plus școli și produse din seturi cu licență verificată.',
 cats:[
  {id:'ro',ic:'🇷🇴',n:'România pe teme',subs:[S('nou','🆕','Actualizate recent',{ro:1,sort:1},find),...portaluri_RO.map(([id,ic,n,q])=>S(id,ic,n,{ro:1,q},'',  'După cuvinte-cheie, din data.gov.ro.')),S('toate','🔎','Caută în tot',{ro:1},find)]},
  {id:'inst',ic:'🏛',n:'Instituții din România',subs:portaluri_PUB.map((x,i)=>{const [pub,n]=x.split('|');return S('i'+i,'🏛',n,{ro:1,pub,sort:1},'Caută în seturile instituției…')})},
  {id:'ue',ic:'🇪🇺',n:'Teme UE',subs:[S('all','📚','Toate temele',{byCountry:1,sort:1},'Caută în portal…'),...portaluri_UE.map(([cat,ic,n])=>S(cat.toLowerCase(),ic,n,{byCountry:1,cat,sort:1},'Caută în temă…'))]},
  {id:'hvd',ic:'💎',n:'Valoare ridicată',subs:[S('all','💎','Toate',{byCountry:1,ishvd:1,sort:1},'Caută…',  'Seturi cu valoare ridicată (Regulamentul (UE) 2023/138).'),...portaluri_HVD.map(([hvd,ic,n])=>S(hvd,ic,n,{byCountry:1,hvd,sort:1},'Caută…'))]},
  {id:'produse',ic:'🧀',n:'Produse cu nume protejat',subs:[portaluri_giSub('food','🧀','Alimente',r=>r[4]==='FOOD'),portaluri_giSub('wine','🍷','Vinuri',r=>r[4]==='WINE'),portaluri_giSub('spirit','🍸','Băuturi spirtoase',r=>r[4]==='SPIRIT'),
   portaluri_giSub('new','🆕','Cele mai noi',()=>true,1),portaluri_giSub('wait','⏳','În curs de aprobare',r=>r[5]!=='registered',1)]},
  {id:'scoli',ic:'🏫',n:'Școli',subs:[portaluri_scSub('near','📍','Lângă locul ales',null,'Caută școală, localitate sau județ…'),portaluri_scSub('gradi','🧸','Grădinițe',portaluri_has(['0']),'Caută o grădiniță sau localitate…'),
   portaluri_scSub('primar','✏','Primar și gimnazial',portaluri_has(['1','2']),'Caută o școală sau localitate…'),portaluri_scSub('licee','🎓','Licee',portaluri_has(['3']),'Caută un liceu sau localitate…'),
   portaluri_scSub('post','🛠','Postliceale',portaluri_has(['4']),'Caută o școală sau localitate…'),portaluri_scSub('priv','🔑','Private',r=>r[5]===1,'Caută o școală sau localitate…')]}],
 foot:[hub_link('data.europa.eu','https://data.europa.eu/ro',''),hub_link('data.gov.ro','https://data.gov.ro',''),hub_link('Eurostat GISCO · Educație','https://gisco-services.ec.europa.eu/pub/education/metadata.pdf',''),
  hub_link('eAmbrosia (reutilizare Comisia Europeană)','https://data.europa.eu/data/datasets/eambrosia-eu-geographical-indications-register?locale=ro','')]})}
function mod_portaluri(){start();
 const box=el('div');
 portaluri_sel=el('select',{},...portaluri_TARI.split(',').map(x=>{const [v,t]=x.split('|');return el('option',{value:v,textContent:t})}));
 portaluri_sel.setAttribute('aria-label','Țara pentru teme UE, școli și produse');
 const saved=store.get('ubq_portaluri_tara','ro');if(portaluri_TARI.split(',').some(x=>x.split('|')[0]===saved))portaluri_sel.value=saved;
 portaluri_redo=()=>{if(xL)xL.clearLayers();box.replaceChildren(portaluri_hub())};
 portaluri_sel.onchange=()=>{store.set('ubq_portaluri_tara',portaluri_sel.value);portaluri_redo()};
 panel('🗂 Portaluri de date',el('div',{className:'bar'},el('label',{},'🌍 Țara (pentru teme UE, școli, produse): ',portaluri_sel)),box);
 portaluri_redo()}
