/* ===== Deschizător universal, torrent și listă de redare =====
   Ideile de funcționare vin din Powder Player / Powder Web (Alexandru Brânză, jaruba), citite numai din documentația lor publică;
   codul este scris de la zero. Torrentele merg prin WebTorrent (MIT), încărcat numai la nevoie. */
var TOR=null,fileURLs=[];
const PW_TRK=['wss://tracker.openwebtorrent.com','wss://tracker.webtorrent.dev','wss://tracker.btorrent.xyz'];
const PW_AUD=/\.(mp3|m4a|aac|ogg|oga|opus|flac|wav)$/i,PW_MED=/\.(mp4|m4v|mov|mkv|webm|ogv|avi|ts|flv|mpd|mp3|m4a|aac|ogg|oga|opus|flac|wav)$/i,PW_SUB=/\.(srt|vtt)$/i;
const pw_isTorrent=s=>/^magnet:\?(\S*&)?xt=urn:btih:/i.test(s)||/^([0-9a-f]{40}|[a-z2-7]{32})$/i.test(s)||/^https?:\/\/\S+\.torrent(\?\S*)?$/i.test(s);
/* legături de pagină (YouTube, Vimeo etc.): se deschide playerul oficial al site-ului, nimic nu se extrage din el */
function pw_embed(s){let x;try{x=new URL(s)}catch{return null}if(!/^https?:$/.test(x.protocol))return null;
 const h=x.hostname.replace(/^(www|m|music)\./,''),p=x.pathname;let m,src='',name='';
 if(h==='youtube.com'||h==='youtu.be'||h==='youtube-nocookie.com'){m=/^\/(?:embed\/|live\/|shorts\/)([\w-]{11})/.exec(p);const id=h==='youtu.be'?p.slice(1,12):x.searchParams.get('v')||m&&m[1],list=x.searchParams.get('list'),okl=list&&/^[\w-]+$/.test(list);name='YouTube';
  if(id&&/^[\w-]{11}$/.test(id))src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1'+(okl?'&list='+list:'');else if(okl)src='https://www.youtube-nocookie.com/embed/videoseries?list='+list}
 else if(h==='vimeo.com'||h==='player.vimeo.com'){m=/^\/(?:video\/)?(\d+)/.exec(p);if(m){src='https://player.vimeo.com/video/'+m[1]+'?autoplay=1&dnt=1';name='Vimeo'}}
 else if(h==='dailymotion.com'||h==='dai.ly'){m=h==='dai.ly'?/^\/(\w+)/.exec(p):/^\/video\/(\w+)/.exec(p);if(m){src='https://www.dailymotion.com/embed/video/'+m[1]+'?autoplay=1';name='Dailymotion'}}
 else if(h==='archive.org'){m=/^\/(?:details|embed)\/([\w.-]+)/.exec(p);if(m){src='https://archive.org/embed/'+m[1];name='Internet Archive'}}
 else if(h==='videos.trom.tf'){m=/^\/(?:w|videos\/watch)\/([\w-]+)/.exec(p);if(m){src='https://videos.trom.tf/videos/embed/'+m[1]+'?autoplay=1';name='TROM PeerTube'}}
 else if(h==='twitch.tv'){m=/^\/(\w+)\/?$/.exec(p);if(m&&location.protocol==='https:'){src='https://player.twitch.tv/?channel='+m[1]+'&parent='+location.hostname;name='Twitch'}}
 return src?{src,name}:null}
/* un text lipit sau tras peste pagină */
function openText(s){s=String(s||'').trim();if(!s)return;omsg('');
 if(pw_isTorrent(s))return pw_ask(/^[a-z0-9]+$/i.test(s)?'magnet:?xt=urn:btih:'+s:s);
 const em=pw_embed(s);
 if(em)return openList([{name:em.name+' · '+s.replace(/^https?:\/\/(www\.)?/i,'').slice(0,60),sub:'Playerul oficial '+em.name,kind:'p',urls:[em.src],page:s}]);
 if(/^https?:\/\/\S+$/i.test(s)){$('ou').value=s;return $('ob').click()}
 omsg('Nu recunosc adresa. Lipește un link http(s), un link magnet sau un hash de torrent.')}
/* fișiere alese, trase peste pagină sau un dosar întreg */
const decodeSubs=b=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1250').decode(b)}};
function pw_useSubs(buf,name){const s=parseSubs(decodeSubs(buf));if(!s.length)return vmsg('Fișierul nu conține subtitrări SRT sau VTT.');subs=s;subShift=0;drawSubs();vmsg(s.length+' replici din '+name)}
const pw_subsFile=async f=>pw_useSubs(await f.arrayBuffer(),f.name);
async function openFiles(files){files=[...files];if(!files.length)return;omsg('');
 const tor=files.find(f=>/\.torrent$/i.test(f.name));if(tor)return pw_ask(tor);
 const base=n=>n.replace(/\.[^.]+$/,'').toLowerCase(),path=f=>f.webkitRelativePath||f.name,subsF=files.filter(f=>PW_SUB.test(f.name)),m3u=files.find(f=>/\.m3u8?$/i.test(f.name)),
  media=files.filter(f=>PW_MED.test(f.name)||/^(video|audio)\//.test(f.type)&&!/mpegurl|\.m3u/i.test(f.type+f.name)).sort((a,b)=>path(a).localeCompare(path(b),'ro',{numeric:true}));
 if(!media.length&&m3u){const s=await m3u.text();return s.includes('#EXT-X-')?omsg('Acesta e un manifest HLS: deschide-l cu adresa lui de pe server.'):fromList(s)}
 if(!media.length&&subsF.length)return vid()?pw_subsFile(subsF[0]):omsg('Pornește întâi un film, apoi adaugă subtitrarea.');
 if(!media.length)return omsg('Nu am găsit video, audio, listă M3U, subtitrare sau .torrent.');
 for(const u of fileURLs)URL.revokeObjectURL(u);fileURLs=[];
 const list=media.slice(0,2000).map(f=>{const u=URL.createObjectURL(f),x=(f.name.split('.').pop()||'').toLowerCase();fileURLs.push(u);
  return{name:f.name,sub:'Fișier local',kind:'f',urls:[u],page:'',ty:['ts','flv','mpd'].includes(x)?x:'mp4',subf:subsF.find(s=>base(s.name).startsWith(base(f.name)))||(media.length===1?subsF[0]:null)}});
 if(list.length>1)omsg(list.length+' fișiere în lista de redare (☰ Listă în player).');openList(list)}
/* un dosar tras peste pagină */
async function pw_walk(entries){const out=[];const walk=async en=>{if(out.length>=2000)return;
  if(en.isFile)out.push(await new Promise((ok,no)=>en.file(ok,no)));
  else if(en.isDirectory){const r=en.createReader();for(;;){const b=await new Promise((ok,no)=>r.readEntries(ok,no));if(!b.length||out.length>=2000)break;for(const x of b)await walk(x)}}};
 for(const en of entries)await walk(en).catch(()=>{});return out}
/* torrente */
function pw_say(t,stop){const o=$('om');o.textContent=t;if(stop)o.append(' ',el('button',{textContent:'✕ Oprește',onclick:()=>{pw_stop();o.textContent=''}}))}
function pw_ask(id){const box=$('tor_ask'),go=()=>{box.replaceChildren();pw_start(id)};reveal($('om'));
 if(store.get('ubq_torok',0))return go();
 box.replaceChildren(el('p',{textContent:'⚠ La torrent, ceilalți participanți îți pot vedea adresa IP, iar cât redai trimiți și tu bucăți din fișier. Deschide numai conținut pe care ai dreptul să-l vezi și să-l distribui.'}),
  el('div',{className:'bar'},el('button',{textContent:'Am înțeles, pornește',onclick:()=>{store.set('ubq_torok',1);go()}}),el('button',{textContent:'Renunță',onclick:()=>box.replaceChildren()})));
 box.scrollIntoView({block:'center'});box.querySelector('button').focus()}
async function pw_start(id){pw_say('Încarc motorul torrent…');
 try{await lib('wt')}catch{return pw_say('Motorul torrent nu a putut fi descărcat. Verifică legătura la internet.')}
 if(!window.WebTorrent?.WEBRTC_SUPPORT)return pw_say('Browserul acesta nu are WebRTC, deci nu poate primi torrente. Merge în Chrome, Edge sau Firefox recent.');
 pw_stop();let T;const bad=e=>{if(TOR!==T)return;pw_stop();pw_say('Torrentul nu poate fi deschis: '+String(e?.message||e).slice(0,160))};
 try{T=TOR={client:new WebTorrent(),ready:false,timers:[]};T.client.on('error',bad);T.t=T.client.add(id,{announce:PW_TRK})}catch(e){return bad(e)}
 T.t.on('error',bad);pw_say('Caut participanți (WebRTC sau „web seed”)…',true);
 T.timers.push(setTimeout(()=>{if(TOR===T&&!T.ready)pw_say('Încă nu am găsit pe nimeni. Multe torrente obișnuite nu merg în browser: trebuie participanți WebTorrent sau un „web seed”. Mai aștept.',true)},20000));
 T.t.on('ready',()=>{if(TOR!==T)return;T.ready=true;T.timers.forEach(clearTimeout);pw_list(T)})}
function pw_list(T){const t=T.t;t.files.forEach(f=>f.deselect());t.deselect(0,t.pieces.length-1,false);
 const media=t.files.filter(f=>PW_MED.test(f.name)).sort((a,b)=>a.path.localeCompare(b.path,'ro',{numeric:true}));
 if(!media.length){pw_stop();return pw_say('Torrentul nu conține fișiere video sau audio.')}
 const list=media.map((f,i)=>({name:f.name,sub:'Torrent · '+t.name,kind:'f',urls:['torrent:'+t.infoHash+'/'+i],page:'',tor:T,tf:f}));
 pw_say(list.length>1?`„${t.name}”: ${list.length} fișiere media. Redarea începe cu cel mai mare.`:`„${t.name}”: un fișier media.`);
 openList(list,list.reduce((a,x,i)=>x.tf.length>list[a].tf.length?i:a,0))}
function pw_play(m,e){const T=e.tor,f=e.tf;if(TOR!==T||!T.ready){$('pm').textContent='Torrentul a fost închis. Deschide linkul din nou.';return}
 T.t.files.forEach(x=>x.deselect());f.select();T.cur=f;
 const bad=err=>{if(err&&m.isConnected)$('pm').textContent='Browserul nu poate reda acest format ('+String(err.message||err).slice(0,80)+'). După descărcarea completă îl poți salva cu 💾 și deschide cu VLC.'};
 if(PW_AUD.test(f.name))f.getBlobURL((err,u)=>{if(err)return bad(err);if(m.isConnected){m.src=u;m.play()?.catch(()=>{})}});
 else f.renderTo(m,{autoplay:true,controls:true},bad);
 pw_subs(m,e);pw_watch(T,f,m)}
/* subtitrările din torrent: româna întâi, apoi engleza */
function pw_subs(m,e){const T=e.tor,stem=e.tf.path.replace(/\.[^./]+$/,'').toLowerCase(),vids=T.t.files.filter(f=>PW_MED.test(f.name)&&!PW_AUD.test(f.name)),
  list=T.t.files.filter(f=>PW_SUB.test(f.name)&&(vids.length<2||f.path.toLowerCase().startsWith(stem)));if(!list.length)return;
 const rank=f=>/(^|[^a-z])(ro|ron|rum|romanian|romana|română)([^a-z]|$)/i.test(f.name)?0:/(^|[^a-z])(en|eng|english)([^a-z]|$)/i.test(f.name)?1:2;list.sort((a,b)=>rank(a)-rank(b));
 const load=f=>f.getBuffer((err,b)=>{if(!err&&m.isConnected)pw_useSubs(b,f.name)});load(list[0]);
 if(list.length>1){const s=$('tx');s.replaceChildren(...list.map((f,i)=>el('option',{value:i,textContent:f.name.slice(-40)})));s.onchange=()=>load(list[+s.value]);s.hidden=false}}
const pw_rate=b=>b>1e6?(b/1e6).toFixed(1)+' MB/s':Math.round(b/1e3)+' kB/s';
function pw_watch(T,f,m){clearInterval(T.stat);const tick=()=>{if(TOR!==T||!m.isConnected)return clearInterval(T.stat);const t=T.t;
  $('tst').textContent=`🧲 ⇣ ${pw_rate(t.downloadSpeed)} · ⇡ ${pw_rate(t.uploadSpeed)} · ${t.numPeers} participanți · ${Math.floor(f.progress*100)} % din fișier`;$('tsave').hidden=f.progress<1};
 $('torbar').hidden=false;tick();T.stat=setInterval(tick,1000)}
function pw_save(){const f=TOR?.cur;if(!f)return;f.getBlobURL((err,u)=>{if(err)return;const a=el('a',{href:u,download:f.name});document.body.append(a);a.click();a.remove()})}
function pw_stop(){const T=TOR;if(!T)return;TOR=null;T.timers.forEach(clearTimeout);clearInterval(T.stat);$('torbar').hidden=true;try{T.client.destroy()}catch{}}
/* torrentul se oprește (deci nu mai trimite nimic) când playerul se închide sau redă altceva */
function pw_check(){if(!TOR)return;const e=vlist[vi];if($('player').hidden){if(TOR.ready)pw_stop()}else if(e?.tor!==TOR)pw_stop()}
$('tsave').onclick=pw_save;
/* lista de redare din player */
function pw_paint(){const q=norm($('plq').value),out=[];let n=0;
 for(let i=0;i<vlist.length;i++){if(q&&!norm(vlist[i].name).includes(q))continue;n++;if(out.length<200){const b=el('button',{textContent:(i===vi?'▶ ':'')+vlist[i].name,onclick:()=>{hunt=0;show(i)}});if(i===vi)b.setAttribute('aria-current','true');out.push(b)}}
 $('pli').replaceChildren(...out,...(n>out.length?[el('small',{textContent:`Arăt ${out.length} din ${n}. Caută după nume.`})]:n?[]:[el('small',{textContent:'Nimic găsit.'})]));
 $('plsave').hidden=!vlist.some(pw_web)}
const pw_web=e=>/^https?:/i.test(e.urls[0])&&!['i','p','y'].includes(e.kind);
function pw_sync(){$('plb').hidden=vlist.length<2;if(vlist.length<2)$('plist').hidden=true;if(!$('plist').hidden)pw_paint()}
$('plb').onclick=()=>{const o=$('plist').hidden=!$('plist').hidden;$('plb').setAttribute('aria-expanded',!o);if(!o)pw_paint()};
$('plq').oninput=pw_paint;
$('plsave').onclick=()=>{const t='#EXTM3U\n'+vlist.filter(pw_web).map(e=>'#EXTINF:-1,'+String(e.name).replace(/[\r\n]/g,' ')+'\n'+e.urls[0]+'\n').join(''),a=el('a',{href:URL.createObjectURL(new Blob([t],{type:'audio/x-mpegurl'})),download:'ubiqua-lista.m3u'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
/* filme libere prin torrent (Blender și WIRED, Creative Commons): lista de pe webtorrent.io/free-torrents */
for(const[n,h,f]of[['Sintel','08ada5a7a6183aae1e09d831df6748d566095a10','sintel'],['Big Buck Bunny','dd8255ecdc7ca55fb0bbf81323d87062db1f6d1c','big-buck-bunny'],['Tears of Steel','209c8226b299b308beaf2b9cd3fb49212dbd13ec','tears-of-steel'],['Cosmos Laundromat','c9e15763f722f23e98a29decdfae341b98d53056','cosmos-laundromat'],['CD-ul WIRED (muzică)','a88fda5954e89178c372716a6a78b8180ed4dad3','wired-cd']]){
 const q=encodeURIComponent,w='https://webtorrent.io/torrents/';
 $('torl').append(el('button',{textContent:'▶ '+n,onclick:()=>openText('magnet:?xt=urn:btih:'+h+'&dn='+q(n)+'&tr='+q('wss://tracker.openwebtorrent.com')+'&tr='+q('wss://tracker.btorrent.xyz')+'&ws='+q(w)+'&xs='+q(w+f+'.torrent'))}))}
/* tragere peste pagină și lipire */
{let inside=false;addEventListener('dragstart',()=>{inside=true});addEventListener('dragend',()=>{inside=false});
 const dz=el('div',{id:'dropz',hidden:true,textContent:'⬇ Dă drumul aici: film, muzică, dosar, listă M3U, subtitrare, .torrent sau link'});document.body.append(dz);
 const ok=e=>!inside&&!!e.dataTransfer&&[...e.dataTransfer.types].some(t=>t==='Files'||t==='text/uri-list'||t==='text/plain')&&!e.target.closest?.('input,textarea,[contenteditable]');
 addEventListener('dragover',e=>{if(!ok(e))return;e.preventDefault();e.dataTransfer.dropEffect='copy';dz.hidden=false});
 addEventListener('dragleave',e=>{if(!e.relatedTarget)dz.hidden=true});
 addEventListener('drop',e=>{dz.hidden=true;if(!ok(e))return;e.preventDefault();const d=e.dataTransfer,en=[...d.items||[]].map(i=>i.webkitGetAsEntry?.()).filter(Boolean);reveal($('om'));
  if(en.some(x=>x.isDirectory))return void pw_walk(en).then(openFiles);
  if(d.files.length)return void openFiles(d.files);
  const s=(d.getData('text/uri-list')||d.getData('text/plain')).split(/\r?\n/).find(x=>x.trim()&&!x.startsWith('#'));if(s)openText(s)});
 addEventListener('paste',e=>{if(e.target.closest?.('input,textarea,[contenteditable]'))return;const s=(e.clipboardData?.getData('text')||'').trim();if(s.length>31&&pw_isTorrent(s)){reveal($('om'));openText(s)}})}
