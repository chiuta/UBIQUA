const books_KEY='ubq_books';
const books_LANGS=[['ro','Română','rum OR ron OR Romanian'],['en','English','eng OR en OR English'],['fr','Français','fre OR fra OR French'],['de','Deutsch','ger OR deu OR German'],['es','Español','spa OR Spanish'],['it','Italiano','ita OR Italian'],['pt','Português','por OR Portuguese'],['ru','Русский','rus OR Russian'],['pl','Polski','pol OR Polish'],['hu','Magyar','hun OR Hungarian'],['nl','Nederlands','dut OR nld OR Dutch'],['el','Ελληνικά','gre OR ell OR Greek'],['ja','日本語','jpn OR Japanese'],['zh','中文','chi OR zho OR Chinese'],['','Toate limbile','']];

function mod_books(){start();
 const link=(t,u)=>el('a',{href:u,target:'_blank',rel:'noopener noreferrer',textContent:t,className:'btnlink'});
 const str=v=>(Array.isArray(v)?v.join(', '):String(v??'')).slice(0,200);
 const getSaved=()=>{const s=store.get(books_KEY,{});return Array.isArray(s.list)?s.list.filter(b=>b&&typeof b.id==='string'&&/^[\w.-]+$/.test(b.id)&&Number.isFinite(b.k)&&Number.isFinite(b.t)):[]};
 const get=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(40000)});if(!r.ok)throw Error(r.status);return r.json()};

 const audio=el('audio',{controls:true,preload:'metadata'});audio.style.width='100%';
 const now=el('div',{role:'status'}),chap=el('select',{'aria-label':'Capitol'}),
  rate=el('select',{'aria-label':'Viteză'},...[.75,1,1.25,1.5,2].map(v=>el('option',{value:v,textContent:v+'×',selected:v===1})));
 let book=null,tracks=[],k=0,pending=0,lastSave=0,dead=false,openN=0;
 const save=()=>{if(!book||!tracks.length||pending)return;lastSave=Date.now();
  store.set(books_KEY,{list:[{id:book.id,title:book.title,by:book.by,k,t:Math.floor(audio.currentTime||0)},...getSaved().filter(b=>b.id!==book.id)].slice(0,20)})};
 const load=(n,at,go)=>{k=Math.max(0,Math.min(n,tracks.length-1));pending=at||0;chap.value=k;
  audio.src=`https://archive.org/download/${encodeURIComponent(book.id)}/${tracks[k].name.split('/').map(encodeURIComponent).join('/')}`;
  audio.playbackRate=+rate.value;now.textContent=`${book.title} · ${k+1}/${tracks.length} · ${tracks[k].title}`;
  if(go)audio.play().catch(()=>{now.textContent+=' · apasă ▶ pentru redare'})};
 audio.onloadedmetadata=()=>{if(pending){audio.currentTime=Math.min(pending,(audio.duration||pending+1)-1);pending=0}audio.playbackRate=+rate.value};
 audio.ontimeupdate=()=>{if(Date.now()-lastSave>5000)save()};
 audio.onpause=()=>{if(!dead){save();drawSaved()}};
 audio.onended=()=>{if(k<tracks.length-1){load(k+1,0,true);save()}};
 audio.onerror=()=>{if(!dead&&audio.getAttribute('src'))now.textContent='Capitolul nu poate fi redat acum. Încearcă altul sau mai târziu.'};
 audio.onplay=()=>{if(typeof stopRadio==='function'){stopRadio();if($('radio'))$('radio').hidden=true}if(typeof stopTV==='function')stopTV()};
 /* dacă pornește alt sunet din aplicație, cartea se oprește */
 const other=e=>{if(e.target!==audio)audio.pause()};document.addEventListener('play',other,true);
 xW.push({destroy(){save();dead=true;document.removeEventListener('play',other,true);audio.pause();audio.removeAttribute('src');audio.load()}});
 chap.onchange=()=>{load(+chap.value,0,true);save()};rate.onchange=()=>{audio.playbackRate=+rate.value};
 const skip=s=>{if(audio.src)audio.currentTime=Math.max(0,(audio.currentTime||0)+s)};
 const player=el('div',{},now,audio,el('div',{className:'bar'},B('⏮ Capitol',()=>{if(tracks.length){load(k-1,0,true);save()}}),B('⏪ 30 s',()=>skip(-30)),B('30 s ⏩',()=>skip(30)),B('Capitol ⏭',()=>{if(tracks.length){load(k+1,0,true);save()}}),chap,rate));
 player.hidden=true;

 const open=async(b,at)=>{const n=++openN;save();audio.pause();book=null;tracks=[];player.hidden=false;audio.removeAttribute('src');audio.load();chap.replaceChildren();now.textContent='Încarc capitolele…';player.scrollIntoView({block:'nearest'});
  try{const j=await get('https://archive.org/metadata/'+encodeURIComponent(b.id));if(dead||n!==openN)return;
   const files=(Array.isArray(j.files)?j.files:[]).filter(f=>f&&typeof f.name==='string'&&/\.mp3$/i.test(f.name));
   const pick=['VBR MP3','64Kbps MP3','128Kbps MP3'].map(fm=>files.filter(f=>f.format===fm)).find(a=>a.length)||files;
   if(!pick.length){now.textContent='Această carte nu are fișiere audio redabile.';return}
   tracks=pick.map(f=>({name:f.name,title:str(f.title)||f.name,n:parseInt(f.track,10)||0})).sort((x,y)=>x.n-y.n||x.name.localeCompare(y.name));
   book=b;chap.replaceChildren(...tracks.map((t,i)=>el('option',{value:i,textContent:`${i+1}. ${t.title}`})));
   const s=at||getSaved().find(x=>x.id===b.id);load(s?.k||0,s?.t||0,true)
  }catch{if(!dead&&n===openN)now.textContent='Nu am putut încărca această carte din Internet Archive.'}};

 const savedBox=el('div');
 const drawSaved=()=>{const l=getSaved().slice(0,5);savedBox.replaceChildren(...(l.length?[el('h3',{textContent:'⏯ Continuă ascultarea'}),el('div',{className:'bar'},...l.map(s=>B(`${str(s.title)} · cap. ${s.k+1}, ${Math.floor(s.t/60)}:${String(s.t%60).padStart(2,'0')}`,()=>open(s,s))))]:[]))};

 const lang=el('select',{'aria-label':'Limba cărții'},...books_LANGS.map(([v,t])=>el('option',{value:v,textContent:t})));
 lang.value=books_LANGS.some(l=>l[0]===UL)?UL:'en';
 const q=el('input',{type:'search',placeholder:'Titlu sau autor…'});
 const list=el('div'),st=el('p',{role:'status'}),more=B('Mai multe',()=>run(false));
 let kind='a',page=1,seq=0,ascunse=0;
 const card=(title,by,extra,...act)=>el('article',{},el('b',{textContent:title}),el('div',{textContent:by}),extra?el('small',{textContent:extra}):'',el('div',{className:'bar'},...act));
 const run=async reset=>{const n=++seq;if(reset){page=1;ascunse=0;list.replaceChildren()}more.hidden=true;st.textContent='Caut…';
  const words=q.value.toLowerCase().replace(RX_NWS,' ').trim().split(' ').filter(Boolean),ln=books_LANGS.find(l=>l[0]===lang.value);
  try{let cards,total,next=false;
   if(kind==='a'){const w=words.join(' AND ');
    const query=['collection:librivoxaudio',ln[2]&&`language:(${ln[2]})`,w&&`(title:(${w}) OR creator:(${w}))`].filter(Boolean).join(' AND ');
    const u=new URL('https://archive.org/advancedsearch.php');u.searchParams.set('q',query);for(const f of['identifier','title','creator'])u.searchParams.append('fl[]',f);
    u.searchParams.append('sort[]','downloads desc');u.searchParams.set('rows','20');u.searchParams.set('page',page);u.searchParams.set('output','json');
    const j=await get(u);if(!Array.isArray(j?.response?.docs))throw Error('format');total=+j.response.numFound||0;
    cards=j.response.docs.filter(d=>d&&/^[\w.-]+$/.test(d.identifier)).map(d=>{const b={id:d.identifier,title:str(d.title)||d.identifier,by:str(d.creator)};
     const img=el('img',{src:'https://archive.org/services/img/'+b.id,alt:'',loading:'lazy',width:80,height:80});
     const c=card(b.title,b.by,'',B('▶ Ascultă',()=>open(b)),link('Pagina cărții',`https://archive.org/details/${b.id}`));c.prepend(img);return c})}
   else{const u=new URL('https://gutendex.com/books/');if(ln[0])u.searchParams.set('languages',ln[0]);if(words.length)u.searchParams.set('search',words.join(' '));u.searchParams.set('page',page);
    const j=await get(u);if(!Array.isArray(j?.results))throw Error('format');total=+j.count||0;
    const lim=new Date().getFullYear()-71,liber=d=>[].concat(d.authors||[],d.translators||[]).every(a=>Number.isInteger(a?.death_year)?a.death_year<=lim:!Number.isInteger(a?.birth_year)||a.birth_year<lim-100);
    const toate=j.results.filter(d=>d&&Number.isInteger(d.id));ascunse+=toate.filter(d=>!liber(d)).length;next=!!j.next;
    cards=toate.filter(liber).map(d=>card(str(d.title),(Array.isArray(d.authors)?d.authors:[]).map(a=>str(a?.name)).join('; '),
     (Array.isArray(d.languages)?d.languages.join(', '):'')+(d.copyright===false?' · domeniu public în SUA':' · verifică drepturile de autor'),
     link('📖 Citește / descarcă (Project Gutenberg)',`https://www.gutenberg.org/ebooks/${d.id}`)))}
   if(n!==seq||dead)return;list.append(...cards);
   const shown=list.children.length;st.textContent=(shown?`${shown} din ${total} rezultate`:'Nu am găsit nimic. Încearcă alt cuvânt sau „Toate limbile”.')+(ascunse?` · ${ascunse} ascunse: posibil încă protejate în UE (autor sau traducător mort după ${new Date().getFullYear()-71})`:'');
   more.hidden=kind==='e'?!next:!cards.length||shown>=total;page++
  }catch{if(n!==seq||dead)return;st.textContent='Sursa nu răspunde acum (rețea sau serviciu indisponibil). Încearcă din nou.';more.hidden=false;more.textContent='Reîncearcă';return}
  more.textContent='Mai multe'};
 const tabA=B('🎧 Cărți audio',()=>tab('a')),tabE=B('📖 Cărți de citit',()=>tab('e'));
 const tab=t=>{kind=t;tabA.classList.toggle('on',t==='a');tabE.classList.toggle('on',t==='e');run(true)};
 lang.onchange=()=>run(true);q.onkeydown=e=>{if(e.key==='Enter')run(true)};
 panel('📚 Cărți libere',P('Cărți audio citite de voluntari (LibriVox) și cărți electronice (Project Gutenberg). Poziția de ascultare se păstrează pe acest dispozitiv.'),
  savedBox,player,el('div',{className:'bar'},tabA,tabE),el('div',{className:'bar'},el('label',{},'Limba ',lang),q,B('🔎 Caută',()=>run(true))),st,list,more,
  el('p',{},'Surse: ',link('LibriVox','https://librivox.org/'),link('Internet Archive','https://archive.org/details/librivoxaudio'),link('Project Gutenberg','https://www.gutenberg.org/'),link('catalog Gutendex','https://gutendex.com/')),
  P('Înregistrările LibriVox și cărțile Gutenberg sunt în domeniul public în SUA. În UE o operă e protejată încă 70 de ani după moartea autorului, așa că unele pot fi protejate aici.'));
 drawSaved();tab('a')}
