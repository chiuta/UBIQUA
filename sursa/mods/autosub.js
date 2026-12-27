/* Subtitrare automată din sunet: Whisper rulează pe dispozitiv (transformers.js într-un Web Worker).
   Limba se detectează din tokenii de limbă ai decodorului (altfel transformers.js presupune engleza),
   apoi se transcrie în limba vorbită (task „transcribe”, niciodată „translate”). Sunetul nu pleacă din browser.
   SPDX-License-Identifier: Apache-2.0 */
const autosub_LIB='https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
const autosub_HF='https://huggingface.co/',autosub_CACHE='transformers-cache',autosub_PREF='ubq_autosub_model';
/* mărimi în octeți din depozitele huggingface.co; EXTRA = tokenizer, ENG = motorul ONNX comprimat de pe jsDelivr */
const autosub_EXTRA=2763148,autosub_ENG={wasm:3000000,webgpu:5000000};
/* „tiny” lipsește intenționat: la test detecta româna drept italiană */
const autosub_MODELS={
 base:{repo:'onnx-community/whisper-base',rev:'27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c',name:'de bază (base)',wasm:76894629,webgpu:206070497},
 small:{repo:'onnx-community/whisper-small',rev:'36050c46d777d46dc4b5f43f6d90574fc38f8732',name:'precis (small)',wasm:249077005,webgpu:585975197}};
const autosub_DTYPE={wasm:{encoder_model:'q8',decoder_model_merged:'q8'},webgpu:{encoder_model:'fp32',decoder_model_merged:'q4'}};
const autosub_FILES={wasm:['onnx/encoder_model_quantized.onnx','onnx/decoder_model_merged_quantized.onnx'],webgpu:['onnx/encoder_model.onnx','onnx/decoder_model_merged_q4.onnx']};

/* codul din worker: fără bare oblice inverse și fără interpolări, ca să treacă neschimbat prin esbuild */
const autosub_WORKER=`'use strict';
let T,processor,model,tok,sot,noSpeechId,langs=[],enc=null,chain=Promise.resolve();
const post=m=>self.postMessage(m);
self.onmessage=e=>{const m=e.data;chain=chain.then(()=>handle(m)).catch(x=>post({type:'error',id:m.id,message:String(x&&x.message||x)}))};
function release(list){for(const t of list)try{t.dispose()}catch(x){}}
function drop(){if(enc){release([enc.input_features,enc.encoder_outputs]);enc=null}}
/* reeșantionare cu filtru trece-jos (sinc cu fereastră), ca frecvențele înalte să nu se suprapună peste vorbire */
function resample(a,from,to){
 if(from===to)return a;
 const ratio=from/to,n=Math.floor(a.length/ratio),out=new Float32Array(n),cut=Math.min(1,to/from)*0.92,half=Math.ceil(12/cut),R=64,tab=new Float32Array((half+1)*R+1);
 for(let i=0;i<tab.length;i++){const d=i/R,x=Math.PI*d*cut;tab[i]=(x?Math.sin(x)/x:1)*(0.5+0.5*Math.cos(Math.PI*d/(half+1)))}
 for(let i=0;i<n;i++){const c=i*ratio,hi=Math.min(a.length-1,Math.floor(c+half));let s=0,w=0;
  for(let j=Math.max(0,Math.ceil(c-half));j<=hi;j++){const k=tab[Math.round(Math.abs(j-c)*R)];s+=a[j]*k;w+=k}
  out[i]=w?s/w:0}
 return out}
async function load(m){
 T=await import(m.lib);
 const env=T.env,wasm=env.backends.onnx.wasm;
 env.allowLocalModels=false;env.useWasmCache=false;wasm.numThreads=1;
 if(m.device==='wasm'&&wasm.wasmPaths&&wasm.wasmPaths.wasm){const s=u=>u.replace('.asyncify','');wasm.wasmPaths={mjs:s(wasm.wasmPaths.mjs),wasm:s(wasm.wasmPaths.wasm)}}
 processor=await T.AutoProcessor.from_pretrained(m.model,{revision:m.revision});
 model=await T.WhisperForConditionalGeneration.from_pretrained(m.model,{revision:m.revision,device:m.device,dtype:m.dtype,
  progress_callback:p=>{if(p.status==='progress_total')post({type:'progress',loaded:p.loaded,total:p.total})}});
 tok=processor.tokenizer;
 const g=model.generation_config;
 sot=g.decoder_start_token_id;noSpeechId=g.no_timestamps_token_id-1;
 /* fără latină: nu se vorbește la televizor, dar modelul o alege des pentru română */
 langs=Object.keys(g.lang_to_id).filter(k=>k!=='<|la|>').map(k=>[k.slice(2,-2),g.lang_to_id[k]]);
 /* ieșirea encoderului, calculată pentru detectare, se refolosește la transcriere */
 if(!model.forward_params.includes('encoder_outputs'))model.forward_params.push('encoder_outputs');
 if(m.device==='webgpu'){await probe(new Float32Array(16000),16000);await transcribe('en',4);drop()}
 return{type:'ready'}}
/* un singur pas al decodorului după <|startoftranscript|>: probabilitățile limbilor și a lipsei de vorbire */
async function probe(pcm,rate){
 drop();
 const f=await processor(resample(pcm,rate,16000));
 const mi=await model._prepare_encoder_decoder_kwargs_for_generation({inputs_tensor:f.input_features,model_inputs:{input_features:f.input_features},model_input_name:'input_features',generation_config:{guidance_scale:null}});
 enc={input_features:f.input_features,encoder_outputs:mi.encoder_outputs};
 const out=await model.forward({encoder_outputs:enc.encoder_outputs,decoder_input_ids:new T.Tensor('int64',BigInt64Array.from([BigInt(sot)]),[1,1])});
 const logits=out.logits.type==='float32'?out.logits:out.logits.to('float32'),v=logits.data;
 let top=-Infinity,all=0;
 for(let i=0;i<v.length;i++)if(v[i]>top)top=v[i];
 for(let i=0;i<v.length;i++)all+=Math.exp(v[i]-top);
 const noSpeech=Math.exp(v[noSpeechId]-top)/all;
 let lt=-Infinity,sum=0;
 for(const x of langs)if(v[x[1]]>lt)lt=v[x[1]];
 const probs=langs.map(x=>{const p=Math.exp(v[x[1]]-lt);sum+=p;return[x[0],p]});
 for(const x of probs)x[1]/=sum;
 probs.sort((a,b)=>b[1]-a[1]);
 release(Object.values(out));
 return{type:'probs',probs:probs.slice(0,5),noSpeech}}
async function transcribe(language,max){
 if(!enc)return{type:'text',text:''};
 const ids=await model.generate({inputs:enc.input_features,encoder_outputs:enc.encoder_outputs,language,task:'transcribe',max_new_tokens:max});
 const text=String(tok.batch_decode(ids,{skip_special_tokens:true})[0]||'').trim();
 release([ids]);
 return{type:'text',text}}
async function handle(m){
 const r=m.type==='load'?await load(m):m.type==='probe'?await probe(m.pcm,m.rate):await transcribe(m.lang,m.max);
 r.id=m.id;post(r)}
`;

/* ---------- decizii (fără DOM, testate în Node) ---------- */
/* adună sunetul și îl taie în bucăți de câteva secunde, de preferință într-o pauză */
function autosub_chunker(rate,min=4,max=9){
 let blocks=[],len=0,floor=-1;
 const quiet=()=>Math.max(.006,floor*2.2);
 return{
  /* dispozitiv lent: fragmente mai lungi (encoderul costă la fel pentru 4 s ca pentru 15 s) */
  slower(){min=Math.min(10,min+3);max=Math.min(18,max+4)},
  push(pcm){let s=0;for(let i=0;i<pcm.length;i++)s+=pcm[i]*pcm[i];const r=Math.sqrt(s/(pcm.length||1));
   floor=floor<0||r<floor?r:floor+(r-floor)*.02;blocks.push({pcm,r});len+=pcm.length;
   /* dacă dispozitivul nu ține pasul, se aruncă sunetul vechi: subtitrarea rămâne aproape de direct */
   while(blocks.length>1&&len-blocks[0].pcm.length>=rate*max*1.5){len-=blocks[0].pcm.length;blocks.shift()}},
  ready(){if(len<rate*min)return false;if(len>=rate*max)return true;
   let q=0;for(let i=blocks.length-1;i>=0&&blocks[i].r<quiet();i--)q+=blocks[i].pcm.length;return q>=rate*.3},
  take(){let cut=blocks.length;
   if(len>rate*max){let at=0,best=Infinity;cut=0;
    for(let i=0;i<blocks.length&&at<rate*max;i++){at+=blocks[i].pcm.length;if(at>=rate*min&&at<=rate*max&&blocks[i].r<=best){best=blocks[i].r;cut=i+1}}
    cut=cut||1}
   const part=blocks.splice(0,cut);let n=0,loud=0;for(const b of part){n+=b.pcm.length;if(b.r>.006)loud+=b.pcm.length}len-=n;
   const pcm=new Float32Array(n);let o=0;for(const b of part){pcm.set(b.pcm,o);o+=b.pcm.length}
   return{pcm,voiced:n?loud/n:0}}}}
/* limba: indiciul din catalog e punctul de plecare; altfel se fixează când e foarte clară sau când două fragmente sunt de acord.
   Se schimbă numai după fragmente sigure la rând în altă limbă (3 față de catalog, 2 altfel); fragmentul străin nu se scrie în limba veche.
   Praguri din teste: la vorbire curată răspunsurile greșite au rămas sub 0,55, cele corecte mai ales peste 0,9. */
function autosub_decider(hint){
 let lock=hint||'',need=3,cand='',k=0,waits=0,n=0,w=0,acc={},seen={};
 const reset=()=>{lock='';cand='';k=0;waits=0;n=0;w=0;acc={};seen={}};
 const set=c=>{lock=c;need=2;cand='';k=0;waits=0};
 return{
  force(c){reset();set(c)},
  push(probs,noSpeech){
   if(noSpeech>.8||!probs||!probs.length)return{skip:true};
   const c=probs[0][0],p=probs[0][1],of=x=>(probs.find(y=>y[0]===x)||[x,0])[1];
   if(lock){
    if(c===lock||of(lock)>=.2||p<.75){cand='';k=0;waits=0;return{lang:lock}}
    if(c!==cand){cand=c;k=0}
    if(++k>=need){set(c);return{lang:c,switched:true}}
    if(++waits<5)return{wait:true,other:c};
    reset()}
   n++;w=w*.7+1;for(const x in acc)acc[x]*=.7;for(const[x,q]of probs)acc[x]=(acc[x]||0)+q;seen[c]=(seen[c]||0)+1;
   const r=Object.entries(acc).map(([x,s])=>[x,s/w]).sort((a,b)=>b[1]-a[1]).slice(0,3),t=r[0][0],a=r[0][1],b=r[1]?r[1][1]:0;
   if(p>=.975){set(c);return{lang:c,first:true}}
   if(seen[t]>=2&&a>=.6&&a-b>=.25){set(t);return{lang:t,first:true}}
   return n>=4?{ask:r}:{wait:true,guess:t}}}}
/* curăță halucinațiile tipice Whisper: adnotări, repetări în buclă, genericul unor subtitrări */
function autosub_clean(t){
 t=String(t||'').replace(/\[[^\]]*\]|\([^)]*\)|♪|🎵/g,' ').replace(/\s+/g,' ').trim();
 if(!RX_W.test(t)||/amara\.org/i.test(t))return'';
 t=t.replace(/(.{1,12}?)\1{5,}/gu,'$1');
 const w=t.split(' '),key=a=>a.join(' ').toLowerCase().replace(RX_NWSP,''),out=[];
 for(let i=0;i<w.length;){let hit=false;
  for(let n=1;n<=6&&!hit;n++){const g=key(w.slice(i,i+n));let r=1;while(i+(r+1)*n<=w.length&&key(w.slice(i+r*n,i+(r+1)*n))===g)r++;if(r>=3){out.push(...w.slice(i,i+n));i+=r*n;hit=true}}
  if(!hit)out.push(w[i++])}
 if(out.length>=12&&new Set(out.map(x=>key([x]))).size<out.length*.35)return'';
 t=out.join(' ');
 return t.length>220?'…'+t.slice(-200).replace(/^\S*\s/,''):t}

/* ---------- ce poate dispozitivul ---------- */
function autosub_why(){
 if(/Tizen|Web0S|webOS|SMART-?TV|HbbTV|BRAVIA|\bAFT[A-Z]|UbiquaTV|NetCast|Viera|VIDAA/i.test(navigator.userAgent)||document.documentElement.classList.contains('tvmode'))return'Detectarea limbii din sunet nu merge pe televizor (nu are destulă putere pentru model).';
 const p=window.HTMLMediaElement&&HTMLMediaElement.prototype;
 if(!p||!(p.captureStream||p.mozCaptureStream))return'Browserul acesta nu lasă aplicația să preia sunetul din video (de exemplu Safari, iPhone), deci limba nu poate fi detectată din sunet.';
 if(!window.Worker||!window.WebAssembly||!window.AudioContext)return'Browserul e prea vechi pentru detectarea limbii din sunet.';
 if(navigator.deviceMemory&&navigator.deviceMemory<2)return'Dispozitivul are prea puțină memorie pentru detectarea limbii din sunet.';
 return''}
async function autosub_device(){try{const a=navigator.gpu&&await navigator.gpu.requestAdapter();if(a&&!a.isFallbackAdapter&&!(a.info&&a.info.isFallbackAdapter))return'webgpu'}catch{}return'wasm'}
const autosub_mb=b=>Math.round(b/1e6);
const autosub_size=(k,dev)=>autosub_MODELS[k][dev]+autosub_EXTRA+autosub_ENG[dev];
async function autosub_cached(k,dev){try{const c=await caches.open(autosub_CACHE),m=autosub_MODELS[k];for(const f of autosub_FILES[dev])if(!await c.match(autosub_HF+m.repo+'/resolve/'+m.rev+'/'+f))return false;return true}catch{return false}}

/* ---------- motorul (un singur worker, ținut 3 minute după oprire) ---------- */
let autosub_engine=null,autosub_ctx=null;
const autosub_ac=()=>autosub_ctx&&autosub_ctx.state!=='closed'?autosub_ctx:(autosub_ctx=new AudioContext());
function autosub_kill(){const e=autosub_engine;if(!e)return;autosub_engine=null;clearTimeout(e.idle);e.dead=true;e.w.terminate();for(const p of e.pending.values())p.no(Error('motor oprit'));e.pending.clear()}
function autosub_idle(){const e=autosub_engine;if(e){clearTimeout(e.idle);e.idle=setTimeout(autosub_kill,180000)}}
function autosub_boot(key,dev,progress){
 let e=autosub_engine;
 if(e&&(e.key!==key||e.dev!==dev)){autosub_kill();e=null}
 if(e){clearTimeout(e.idle);e.progress=progress;return e.ready.then(()=>e)}
 const url=URL.createObjectURL(new Blob([autosub_WORKER],{type:'text/javascript'})),w=new Worker(url),pending=new Map();
 let seq=0;
 e=autosub_engine={w,key,dev,pending,progress,dead:false,
  call(m,transfer){return new Promise((ok,no)=>{if(e.dead)return no(Error('motor oprit'));const id=++seq;pending.set(id,{ok,no});w.postMessage(Object.assign({id},m),transfer||[])})}};
 w.onmessage=ev=>{const m=ev.data;if(m.type==='progress')return void(e.progress&&e.progress(m));const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.type==='error'?p.no(Error(m.message)):p.ok(m)};
 w.onerror=ev=>{if(ev.preventDefault)ev.preventDefault();if(autosub_engine===e)autosub_kill()};
 const M=autosub_MODELS[key];
 e.ready=e.call({type:'load',lib:autosub_LIB,model:M.repo,revision:M.rev,device:dev,dtype:autosub_DTYPE[dev]});
 e.ready.then(()=>URL.revokeObjectURL(url),()=>{URL.revokeObjectURL(url);if(autosub_engine===e)autosub_kill()});
 return e.ready.then(()=>e)}

/* ---------- sunetul din video ---------- */
function autosub_capture(v,ac,push){
 let c=v._autosub;
 if(!c){
  const stream=(v.captureStream||v.mozCaptureStream).call(v),proc=ac.createScriptProcessor(4096,2,1),mute=ac.createGain();
  mute.gain.value=0;mute.connect(ac.destination);
  c=v._autosub={stream,proc,mute,src:null,id:'',out:null};
  /* mozCaptureStream (Firefox) mută sunetul din player: îl redăm noi, cu volumul ales */
  if(!v.captureStream){const g=c.out=ac.createGain(),vol=()=>{g.gain.value=v.muted?0:v.volume};g.connect(ac.destination);v.addEventListener('volumechange',vol);vol()}}
 /* ScriptProcessor (nu AudioWorklet): nu cere script-src blob: în CSP */
 c.proc.onaudioprocess=ev=>{const b=ev.inputBuffer,a=b.getChannelData(0),d=b.numberOfChannels>1?b.getChannelData(1):a,m=new Float32Array(a.length);for(let i=0;i<a.length;i++)m[i]=(a[i]+d[i])/2;push(m)};
 c.proc.connect(c.mute);
 const wire=()=>{const t=c.stream.getAudioTracks().filter(x=>x.readyState==='live').pop();if(!t||t.id===c.id)return;if(c.src)c.src.disconnect();c.id=t.id;c.src=ac.createMediaStreamSource(new MediaStream([t]));c.src.connect(c.proc);if(c.out)c.src.connect(c.out)};
 wire();const poll=setInterval(wire,1000);
 return{ok:()=>!!c.src,stop(){clearInterval(poll);c.proc.onaudioprocess=null;c.proc.disconnect()}}}

/* ---------- acordul pentru descărcare ---------- */
async function autosub_consent(dev,o,say){
 const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
 const offer=dev==='webgpu'&&!mobile?['base','small']:['base'];
 let pref='';try{pref=localStorage.getItem(autosub_PREF)||''}catch{}
 if(!Object.hasOwn(autosub_MODELS,pref))pref='';
 const e=autosub_engine;
 for(const k of pref?[pref]:offer)if(e&&e.dev===dev&&e.key===k||await autosub_cached(k,dev))return k;
 if(!o.live())return null;
 const list=[...new Set(pref?[pref,...offer]:offer)].slice(0,2),net=navigator.connection;
 return new Promise(ok=>{
  o.off.push(()=>ok(null));
  say((o.note||'')+'Ca să aflu din sunet limba și să scriu ce se spune, trebuie să descarc o singură dată un model de recunoaștere vocală (Whisper), de pe huggingface.co și cdn.jsdelivr.net. Rulează pe dispozitivul tău ('+(dev==='webgpu'?'pe placa video':'pe procesor, deci mai lent')+'); sunetul nu pleacă din browser.'+(net&&(net.saveData||net.type==='cellular')?' Atenție: folosești date mobile.':''),
   [...list.map((k,i)=>[(i?'Alt model: ':'⬇ Descarcă modelul ')+autosub_MODELS[k].name+', ≈ '+autosub_mb(autosub_size(k,dev))+' MB',()=>{autosub_ac().resume().catch(()=>{});try{localStorage.setItem(autosub_PREF,k)}catch{}ok(k)}]),['Renunță',()=>ok(null)]])})}

/* ---------- sesiunea de subtitrare ----------
   o={video, forced (limba aleasă de om, altfel ''), hint (indiciu din catalog), target ('-' = fără traducere), live(), off:[], stop()} */
async function autosub_run(o){
 const{video:v,forced,hint,target,live,off}=o,host=$('pm');
 let line='',ask=[],grant=[],drawn='';
 const render=()=>{if(!live())return;const acts=[...ask,...grant],sig=line+'|'+acts.map(a=>a[0]).join();
  if(sig===drawn&&host.textContent.startsWith(line))return;drawn=sig;host.replaceChildren(line+' ',...acts.map(([n,f])=>B(n,f)))};
 const say=(t,a)=>{line=t;if(a)ask=a;render()};
 const fail=t=>{say(t,[]);o.stop()};
 const why=autosub_why();if(why)return fail(why);
 const dev=o.device||await autosub_device();if(!live())return;
 const key=await autosub_consent(dev,o,say);if(!live())return;
 if(!key)return fail('Nu am descărcat nimic. Poți alege limba vorbită din listă.');
 const ac=autosub_ac();ac.resume().catch(()=>{});
 say((o.note||'')+'Pregătesc recunoașterea vocală pe dispozitiv…',[]);
 let eng;
 try{eng=await autosub_boot(key,dev,p=>say('Încarc modelul: '+autosub_mb(p.loaded)+' din '+autosub_mb(p.total)+' MB…'))}
 catch(err){console.error(err);if(!live())return;
  if(dev==='webgpu')return autosub_run(Object.assign({},o,{device:'wasm',note:'Varianta pentru placa video nu a pornit. '}));
  return fail('Modelul nu a putut fi încărcat ('+String(err.message||err).slice(0,120)+'). Verifică internetul și memoria liberă.')}
 if(!live())return autosub_idle();
 const ch=autosub_chunker(ac.sampleRate);let cap;
 try{cap=autosub_capture(v,ac,pcm=>ch.push(pcm))}catch(err){console.error(err);autosub_idle();return fail('Sunetul acestui post nu poate fi preluat de browser (serverul nu permite).')}
 off.push(()=>{cap.stop();autosub_idle()});
 const dst=target==='-'?'':target,dec=forced?null:autosub_decider(hint);
 let lang=forced||'',other='',warn='',slow=0,errs=0,asked='';
 const status=()=>say((lang?(forced?'Limba aleasă: ':'Limba detectată: ')+langName(lang)+'. '+(dst?dst===lang?'Pentru o a doua linie alege altă limbă la traducere. ':'Dedesubt: traducerea în '+langName(dst)+'. ':'')+'Textul automat poate greși.'
   :'Ascult ca să aflu limba…')+(other?' Aud și '+langName(other)+'; aștept confirmarea înainte să schimb limba.':'')+(warn?' '+warn:'')+(slow>=4?' Dispozitivul ține greu pasul: subtitrarea vine cu întârziere.':''));
 /* traducerea: câte un traducător pe limbă-sursă; dacă browserul cere un clic ca să descarce, apare butonul */
 const trs={};off.push(()=>Object.values(trs).forEach(s=>s.t&&s.t.destroy&&s.t.destroy()));
 const translator=src=>{
  if(!dst||dst===src)return null;
  if(trs[src])return trs[src].t;
  const s=trs[src]={t:null},pair={sourceLanguage:src,targetLanguage:dst},no='Nu pot traduce din '+langName(src)+' în '+langName(dst)+'.';
  const make=async()=>{const t=await Translator.create(pair);if(live())s.t=t;else if(t.destroy)t.destroy()};
  (async()=>{
   if(!window.Translator){warn='Traducerea nu există în acest browser (merge în Chrome sau Edge recent).';return}
   if(await Translator.availability(pair)==='unavailable'){warn=no;return}
   try{await make()}catch(err){if(err.name!=='NotAllowedError')throw err;
    const label='⬇ Activează traducerea '+langName(src)+' → '+langName(dst);
    grant=[[label,()=>{grant=[];render();make().catch(()=>{warn=no;status()})}]];render()}})().catch(()=>{warn=no});
  return s.t};
 const out=v._tr||(v._tr=v.addTextTrack('subtitles','Traducere',dst||lang||'ro'));out.mode='showing';
 const clear=()=>{while(out.cues&&out.cues.length)out.removeCue(out.cues[0])};off.push(()=>{clear();out.mode='disabled'});
 const label=()=>{const opt=[...$('trl').options].find(x=>x.value==='auto');if(opt&&!forced)opt.textContent='🎧 Automat: '+langName(lang)};
 const choose=c=>{dec.force(c);lang=c;asked='';ask=[];label();status()};
 const step=async chunk=>{
  if(chunk.voiced<.1)return;
  const secs=chunk.pcm.length/ac.sampleRate,began=performance.now();
  const r=await eng.call({type:'probe',pcm:chunk.pcm,rate:ac.sampleRate},[chunk.pcm.buffer]);if(!live())return;
  if(forced){if(r.noSpeech>.8)return}
  else{const d=dec.push(r.probs,r.noSpeech);other=d.other||'';
   if(d.skip)return;
   if(d.ask){const top=d.ask.map(x=>x[0]),sig=top.join();if(sig!==asked){asked=sig;say('Nu sunt sigur ce limbă se vorbește. Alege limba sau lasă-mă să mai ascult.',[...d.ask.map(([c,p])=>[langName(c)+' ('+Math.round(p*100)+'%)',()=>choose(c)]),...(top.includes(UL)?[]:[[langName(UL),()=>choose(UL)]])])}return}
   if(d.wait)return status();
   if(d.lang!==lang){lang=d.lang;label()}
   ask=[];asked=''}
  const x=await eng.call({type:'text',lang,max:Math.min(220,Math.ceil(secs*8)+16)});if(!live())return;
  slow=(performance.now()-began)/1000>secs?slow+1:0;if(slow===2)ch.slower();
  const text=autosub_clean(x.text),tr=translator(lang);
  status();
  if(!text)return;
  const second=tr?await tr.translate(text).catch(()=>''):'';if(!live())return;
  out.mode='showing';clear();
  out.addCue(new VTTCue(Math.max(0,v.currentTime-.5),v.currentTime+Math.max(7,secs+3),second&&second!==text?text+'\n'+second:text))};
 let busy=false;const since=Date.now();
 const timer=setInterval(async()=>{
  if(busy||!live())return;
  if(!cap.ok()){if(Date.now()-since>15000)fail('Nu primesc sunetul acestui post (fluxul nu are pistă audio sau serverul nu permite preluarea).');return}
  if(!ch.ready())return;
  busy=true;
  try{await step(ch.take());errs=0}
  catch(err){console.error(err);if(live()&&(++errs>=3||eng.dead))fail('Recunoașterea vocală s-a oprit ('+String(err.message||err).slice(0,100)+'). Apasă din nou „💬”.')}
  busy=false},200);
 off.push(()=>clearInterval(timer));
 status()}

/* ---------- secțiunea de setări ---------- */
function mod_autosub(){
 start();
 const box=el('div'),msg=el('p',{role:'status'}),why=autosub_why();
 const sel=el('select',{'aria-label':'Model preferat'},el('option',{value:'',textContent:'Automat (recomandat)'}),...Object.entries(autosub_MODELS).map(([k,m])=>el('option',{value:k,textContent:m.name})));
 try{sel.value=localStorage.getItem(autosub_PREF)||''}catch{}
 sel.onchange=()=>{try{sel.value?localStorage.setItem(autosub_PREF,sel.value):localStorage.removeItem(autosub_PREF)}catch{}};
 const draw=async()=>{
  let cache,keys=[];try{cache=await caches.open(autosub_CACHE);keys=await cache.keys()}catch{}
  const rows=Object.values(autosub_MODELS).map(m=>{const pre=autosub_HF+m.repo+'/resolve/'+m.rev+'/',mine=keys.filter(r=>r.url.startsWith(pre));
   return mine.some(r=>r.url.endsWith('.onnx'))?el('div',{className:'bar'},el('span',{textContent:'Descărcat: model '+m.name}),B('🗑 Șterge',async()=>{autosub_kill();await Promise.all(mine.map(r=>cache.delete(r)));msg.textContent='Model șters.';draw()})):null}).filter(Boolean);
  box.replaceChildren(...(rows.length?rows:[P('Niciun model descărcat.')]))};
 panel('💬 Subtitrare automată',
  P('Ascultă postul, află ce limbă se vorbește și scrie ce se spune în acea limbă, fără să traducă. Dedesubt pune traducerea (implicit în română), dacă browserul traduce pe dispozitiv (Chrome sau Edge recent).'),
  P('Pornește un post TV sau un film, apasă „💬 Traducere” și alege la limba vorbită „🎧 Detectare automată (din sunet)”.'),
  why?P('⚠ '+why):el('label',{},'Model preferat ',sel),
  box,msg,
  P('Sunetul și textul rămân pe dispozitiv. La descărcare, huggingface.co și cdn.jsdelivr.net văd adresa ta IP. Whisper (OpenAI), transformers.js și ONNX Runtime sunt libere. Textul automat greșește uneori, mai ales pe muzică, zgomot sau mai mulți vorbitori.'));
 draw()}
