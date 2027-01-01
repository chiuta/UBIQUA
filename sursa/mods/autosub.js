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

/* „și originalul” lângă traducere */
const autosub_orig=()=>{try{return localStorage.getItem('ubq_cc_orig')!=='0'}catch{return true}};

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

function autosub_mic(stream,ac,push){
 const src=ac.createMediaStreamSource(stream),proc=ac.createScriptProcessor(4096,2,1),mute=ac.createGain();
 mute.gain.value=0;mute.connect(ac.destination);src.connect(proc);proc.connect(mute);
 proc.onaudioprocess=ev=>push(new Float32Array(ev.inputBuffer.getChannelData(0)));
 return{ok:()=>stream.getAudioTracks().some(t=>t.readyState==='live'),stop(){proc.onaudioprocess=null;src.disconnect();proc.disconnect()}}}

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
 const{video:v,forced,hint,target,live,off}=o,host=o.host||$('pm');
 let line='',ask=[],grant=[],drawn='';
 const render=()=>{if(!live())return;const acts=[...ask,...grant],sig=line+'|'+acts.map(a=>a[0]).join();
  if(sig===drawn&&host.textContent.startsWith(line))return;drawn=sig;host.replaceChildren(line+' ',...acts.map(([n,f])=>B(n,f)))};
 const say=(t,a)=>{line=t;if(a)ask=a;render()};
 const fail=t=>{say(t,[]);o.stop()};
 const why=o.stream?'':autosub_why();if(why)return fail(why);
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
 try{cap=o.stream?autosub_mic(o.stream,ac,pcm=>ch.push(pcm)):autosub_capture(v,ac,pcm=>ch.push(pcm))}catch(err){console.error(err);autosub_idle();if(o.blocked)return o.blocked();return fail('Sunetul acestui post nu poate fi preluat de browser (serverul nu permite).')}
 off.push(()=>{cap.stop();autosub_idle()});
 const dst=target==='-'?'':target,dec=forced?null:autosub_decider(hint);
 let lang=forced||'',other='',warn='',slow=0,errs=0,asked='';
 const status=()=>say((lang?(forced?'Limba aleasă: ':'Limba detectată: ')+langName(lang)+'. '+(dst?dst===lang?'':'Traducere în '+langName(dst)+'. ':'')+'Textul automat poate greși.'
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
 const out=o.sink?null:v._tr||(v._tr=v.addTextTrack('subtitles','Traducere',dst||lang||'ro'));if(out)out.mode='showing';
 const clear=()=>{while(out&&out.cues&&out.cues.length)out.removeCue(out.cues[0])};off.push(()=>{clear();if(out)out.mode='disabled'});
 const label=()=>{if(o.sink)return;const opt=[...$('trl').options].find(x=>x.value==='auto');if(opt&&!forced)opt.textContent='🎧 Automat: '+langName(lang)};
 const choose=c=>{dec.force(c);lang=c;asked='';ask=[];label();status()};
 const step=async chunk=>{
  if(chunk.voiced<.1)return;
  const secs=chunk.pcm.length/ac.sampleRate,began=performance.now();
  const r=await eng.call({type:'probe',pcm:chunk.pcm,rate:ac.sampleRate},[chunk.pcm.buffer]);if(!live())return;
  if(forced){if(r.noSpeech>(o.quiet||.8))return}
  else{const d=dec.push(r.probs,o.quiet&&r.noSpeech<=o.quiet?0:r.noSpeech);other=d.other||'';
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
  /* implicit se vede numai traducerea; originalul se adaugă deasupra doar la cerere */
  const shown=second&&second!==text?(autosub_orig()?text+'\n'+second:second):text;
  if(o.sink)return o.sink(shown);
  out.mode='showing';clear();
  out.addCue(new VTTCue(Math.max(0,v.currentTime-.5),v.currentTime+Math.max(7,secs+3),shown))};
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
  P('Peste tot: când se aude ceva, butonul „💬 CC” scrie ce se spune și îl traduce (implicit în română), pe TV, radio, filme și emisiuni. Nu merge pe televizor, pe iPhone, în playerele încorporate sau la posturile al căror server nu permite preluarea sunetului.'),
  P('Pentru traducere: pornește un post TV sau un film, apasă „💬 Traducere” și alege la limba vorbită „🎧 Detectare automată (din sunet)”.'),
  why?P('⚠ '+why):el('label',{},'Model preferat ',sel),
  box,msg,
  P('Sunetul și textul rămân pe dispozitiv. La descărcare, huggingface.co și cdn.jsdelivr.net văd adresa ta IP. Whisper (OpenAI), transformers.js și ONNX Runtime sunt libere. Textul automat greșește uneori, mai ales pe muzică, zgomot sau mai mulți vorbitori.'));
 draw()}

/* ---------- subtitrări live peste tot ----------
   Un singur buton „💬 CC” pentru orice sunet redat de aplicație (TV, radio, filme, emisiuni, muzică): text ca la YouTube,
   tradus (implicit în română). Playerele încorporate (YouTube etc.) nu dau acces la sunet: acolo se cer subtitrările lor. */
(()=>{
 const P_=window.HTMLMediaElement&&HTMLMediaElement.prototype;if(!P_||!document.body)return;
 if(/Tizen|Web0S|webOS|SMART-?TV|HbbTV|BRAVIA|\bAFT[A-Z]|UbiquaTV|NetCast|Viera|VIDAA/i.test(navigator.userAgent)||document.documentElement.classList.contains('tvmode'))return;
 const seen=new Set();let held=false,last=null,on=false,ses=null,forced='',hideT=0,waitKey='',waitAt=0,ext=null;
 const note=m=>{if(m.srcObject||seen.has(m))return;seen.add(m);m.addEventListener('playing',()=>{last=m})};
 const play=P_.play;P_.play=function(){note(this);return play.apply(this,arguments)};
 document.addEventListener('playing',e=>{if(e.target instanceof HTMLMediaElement){note(e.target);last=e.target}},true);
 /* crossOrigin pus de noi se scoate înainte de altă sursă, ca posturile fără CORS să meargă în continuare */
 const sd=Object.getOwnPropertyDescriptor(P_,'src');
 if(sd&&sd.set)Object.defineProperty(P_,'src',{configurable:true,enumerable:sd.enumerable,get:sd.get,set(u){if(this._ccUrl&&u!==this._ccUrl){this._ccUrl='';this.removeAttribute('crossorigin')}sd.set.call(this,u)}});

 const st=el('style');st.textContent='#ccfab{position:fixed;left:10px;bottom:14px;z-index:2147483000;min-width:52px;min-height:44px;border-radius:22px;border:2px solid #fff;background:#000c;color:#fff;font-weight:700;padding:6px 12px}#ccfab[aria-pressed=true]{background:#ffd400;color:#000;border-color:#000}#ccfab.incine{top:66px;bottom:auto;left:auto;right:8px}#ccbox{position:fixed;left:50%;transform:translateX(-50%);bottom:66px;z-index:2147483000;width:min(94vw,860px);text-align:center;pointer-events:none}#ccbox>*{pointer-events:auto}#ccline:empty{display:none}#ccbar{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;margin-top:6px;font-size:.8rem;color:#fff;transition:opacity .4s}#ccbox.quiet #ccline:not(:has(button)){display:none}#ccbox.quiet #ccbar{opacity:.25}#ccbox.quiet #ccbar:hover,#ccbox.quiet #ccbar:focus-within{opacity:1}#ccline,#ccbar select,#ccbar label{background:#000c;color:#fff;border-radius:8px;padding:3px 8px}#ccline button{margin:2px 4px}#ccbox.idle #ccbar:not(:has(button)){display:none}#ccline .cc-on{background:#ffd400;color:#000;border:2px solid #000;border-radius:22px;font-weight:700;min-height:44px;padding:8px 16px}#ccbox:not(.got):not([hidden]) #ccbar{display:flex!important;opacity:1!important}#ccbox:not(.got) #ccline{display:inline!important}#ccbox[hidden],#ccfab[hidden]{display:none}';
 document.head.append(st);
 const fab=el('button',{id:'ccfab',textContent:'💬 CC',title:'Subtitrări live, cu traducere',hidden:true}),
  text={set textContent(v){ubqSub.set(v)}},line=el('span',{id:'ccline',role:'status'}),
  sel=el('select',{'aria-label':'Limba vorbită'},el('option',{value:'',textContent:'🎧 Limbă: automat'}),...'ro en es fr de it pt nl pl hu bg sr el tr ru uk cs sk hr da sv no fi he ar fa hi id vi th zh ja ko am sw'.split(' ').map(c=>el('option',{value:c,textContent:langName(c)}))),
  tsel=el('select',{'aria-label':'Traducere în'},el('option',{value:'-',textContent:'Fără traducere'}),...[...sel.options].slice(1).map(x=>el('option',{value:x.value,textContent:'Traducere: '+x.textContent}))),
  orig=el('input',{type:'checkbox',checked:autosub_orig()}),
  box=el('div',{id:'ccbox',hidden:true},el('div',{id:'ccbar'},line,sel,tsel,el('label',{},orig,' și originalul')));
 const wanted=()=>{let v='';try{v=store.get('ubq_trt','')}catch{}return v||'ro'};
 tsel.value=wanted();if(tsel.selectedIndex<0)tsel.value='ro';
 fab.setAttribute('aria-pressed','false');document.body.append(box,fab);
 const say=t=>{line.textContent=t};
 let dimT=0;
 const show=(t,live)=>{box.classList.add('got');ubqSub.set(t,live);clearTimeout(hideT);hideT=setTimeout(()=>{text.textContent=''},12000);
  if(!dimT)dimT=setTimeout(()=>{if(!line.querySelector('button')&&!/Nu pot|nu există/.test(line.textContent))box.classList.add('quiet')},6000)};
 /* subtitrările stau peste imagine, în partea de jos a videoului */
 const place=m=>{const r=m&&m.tagName==='VIDEO'?m.getBoundingClientRect():null,ok=r&&r.width>240&&r.bottom>120&&r.top<innerHeight;
  box.style.left=ok?r.left+r.width/2+'px':'';box.style.width=ok?r.width*.94+'px':'';box.style.bottom=ok?Math.max(8,innerHeight-r.bottom+r.height*.04)+'px':''};
 const end=()=>{const s=ses;if(!s)return;ses=null;s.off.forEach(f=>{try{f()}catch{}})};
 const off=()=>{held=true;on=false;end();drop();box.hidden=true;text.textContent='';line.textContent='';fab.setAttribute('aria-pressed','false')};
 const audible=m=>!m.paused&&!m.ended&&!m.muted&&m.volume>0;
 const current=()=>{if(last&&audible(last))return last;for(const m of seen)if(audible(m))return m;return null};
 const frameNow=()=>[...document.querySelectorAll('#cfr,#pl iframe')].find(f=>f.getClientRects().length&&/^https?:/.test(f.src));
 /* sunetul de pe alt domeniu se poate prelua numai dacă serverul permite (CORS) */
 const readable=async m=>{const u=m.currentSrc||m.src;if(!/^https?:/i.test(u)||m.crossOrigin!=null||new URL(u).origin===location.origin)return true;
  const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  try{const r=await fetch(u,{signal:c.signal,cache:'no-store'});if(!r.ok)return false}catch{return false}finally{clearTimeout(t);c.abort()}
  if((m.currentSrc||m.src)!==u)return false;
  m._ccUrl=u;m.crossOrigin='anonymous';m.src=u;await m.play().catch(()=>{});return true};
/* indiciu pentru limbă: limba principală a țării postului (muzica și zgomotul nu strică detectarea) */
 const hintNow=m=>{let cc=(/^#(?:live=(?:tv|radio|cam)|post=)\/?([A-Z]{2})\//.exec(location.hash)||/^#post=([A-Z]{2})\//.exec(location.hash)||[])[1]||'';
  if(!cc&&m&&m.id==='au')try{cc=radios[ri].cc||''}catch{}
  if(!cc)return'';try{return new Intl.Locale('und-'+(cc==='UK'?'GB':cc)).maximize().language}catch{return''}};
 /* când browserul nu dă sunetul (server fără CORS, player încorporat, iPhone): microfonul sau sunetul filei, cu acordul tău */
 const drop=()=>{if(ext){ext.getTracks().forEach(t=>t.stop());ext=null}};
 const listen=async tab=>{
  autosub_ac().resume().catch(()=>{});
  try{let st;
   if(tab){st=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,preferCurrentTab:true,selfBrowserSurface:'include'});st.getVideoTracks().forEach(t=>t.enabled=false);
    if(!st.getAudioTracks().length){st.getTracks().forEach(t=>t.stop());return say('Nu am primit sunet: bifează „Distribuie și sunetul filei”.')}}
   else st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}});
   if(!on){st.getTracks().forEach(t=>t.stop());return}
   drop();ext=st;st.getAudioTracks()[0].onended=()=>{if(ext===st){drop();end();say('Ascultarea s-a oprit.')}};waitKey='';run(current(),keyNow())}
  catch{say('Nu am primit acces la sunet.');offer('')}};
 /* recunoașterea vocală a browserului: pe dispozitiv (din sunetul videoului) unde se poate, altfel prin microfon, cu acord */
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 const pref=v=>{try{if(v!==undefined)localStorage.setItem('ubq_cc_engine',v);return localStorage.getItem('ubq_cc_engine')||''}catch{return''}};
 const spoken=m=>forced||hintNow(m)||lang||'ro';
 const localSR=l=>Promise.race([localSR0(l),new Promise(ok=>setTimeout(ok,6000,false))]);
 const localSR0=async l=>{if(!SR||!SR.available)return false;try{const o={langs:[l],processLocally:true};let a=await SR.available(o);if(a==='downloadable'&&SR.install)a=await SR.install(o)?'available':a;return a==='available'}catch{return false}};
 const srRun=(m,key,track)=>{
  end();const s=ses={off:[],m,key,mic:!track},live=()=>ses===s&&on,l=spoken(m),to=tsel.value;let rec=null,tr=null,n=0,errs=0;
  text.textContent='';clearTimeout(dimT);dimT=0;box.classList.remove('quiet','got');box.hidden=false;
  const info=extra=>say('Recunoașterea din browser ('+langName(l)+(track?', pe dispozitiv':', prin microfon: volumul pe difuzor, fără căști')+'). Textul automat poate greși.'+(extra||''));
  info();
  if(to!=='-'&&to!==l){if(!window.Translator)info(' Browserul nu poate traduce: textul rămâne în limba vorbită.');
   else{const make=()=>Translator.create({sourceLanguage:l,targetLanguage:to}).then(t=>{if(live()){tr=t;info()}else t.destroy?.()});
    const no=()=>{if(live())info(' Nu pot traduce în '+langName(to)+'.')};
    make().catch(e=>{if(!live())return;if(e.name!=='NotAllowedError')return no();
     info(' Atinge ecranul o dată ca să pornesc traducerea în '+langName(to)+'.');
     const go=()=>{make().catch(no)};addEventListener('pointerdown',go,{once:true,capture:true});s.off.push(()=>removeEventListener('pointerdown',go,{capture:true}))})}}
  const start=()=>{if(!live())return;rec=new SR();rec.lang=l;rec.continuous=true;rec.interimResults=true;if(track)rec.processLocally=true;
   rec.onresult=async ev=>{errs=0;const x=ev.results[ev.results.length-1][0].transcript.trim().slice(-160),k=++n;if(!x)return;const y=tr?await tr.translate(x).catch(()=>''):'';if(live()&&k===n)show(y&&y!==x?(orig.checked?x+'\n'+y:y):x,true)};
   rec.onerror=ev=>{const c=ev.error;if(c==='no-speech'||c==='aborted')return;errs++;if(c==='not-allowed'||c==='service-not-allowed'||c==='language-not-supported'||errs>=3){errs=9;pref('');offer('Recunoașterea din browser nu merge aici ('+c+').')}};
   rec.onend=()=>{if(live()&&errs<9)setTimeout(start,400)};
   try{track&&track.readyState==='live'?rec.start(track):rec.start()}catch{errs=9;offer('Recunoașterea din browser nu a pornit.')}};
  /* fără text după 15 secunde: se spune de ce și ce altceva se poate */
  const mute=setTimeout(()=>{if(!live()||n)return;const tab=navigator.mediaDevices?.getDisplayMedia&&!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
   offer(track?'Recunoașterea din browser nu a dat încă niciun text.':'Nu aud nicio vorbă prin microfon (cu căști nu merge).'+(tab?' Alege „Ascultă sunetul filei”.':''))},15000);
  s.off.push(()=>clearTimeout(mute));
  s.off.push(()=>{if(rec){rec.onend=null;try{rec.abort()}catch{}}if(tr&&tr.destroy)tr.destroy()});
  start()};
 const useBrowser=()=>{pref('browser');waitKey='';drop();srRun(current(),keyNow())};
 const srButton=()=>B('🌐 Subtitrarea din browser (microfon)',useBrowser);
 const srNote=()=>el('small',{textContent:' La această variantă browserul poate trimite sunetul serverelor producătorului (în Chrome: Google).'});
 const offer=why=>{const md=navigator.mediaDevices,b=[];
  if(md&&md.getDisplayMedia&&!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent))b.push(B('🖥 Ascultă sunetul filei (merge și cu căști)',()=>listen(true)));
  if(SR)b.push(srButton(),srNote());
  if(md&&md.getUserMedia)b.push(B('🎤 Whisper prin microfon (rămâne pe dispozitiv)',()=>listen(false)));
  box.classList.remove('quiet');line.replaceChildren((why||line.textContent)+' ',...b,...(b.length?[el('small',{textContent:' Cu microfonul: dă volumul pe difuzor, fără căști.'})]:[]))};
 /* prima dată browserul cere un clic (microfon sau descărcarea limbii): un singur buton */
 const activate=async()=>{const m=current();if(!m)return;const l=spoken(m);
  if(await localSR(l)){const ok=await readable(m).catch(()=>false);if(ok&&on){pref('');begin(m);return}}
  if(on)useBrowser()};
 const need=()=>{const a=B('💬 Activează subtitrarea',activate);a.className='cc-on';box.classList.remove('quiet');
  line.replaceChildren(a,srNote(),' ',B('Alte variante',()=>{offer('Alege cum fac subtitrarea.');if(!autosub_why())line.append(' ',B('Whisper pe dispozitiv',()=>{pref('whisper');const m=current();if(m)begin(m)}))}))};
 const keyNow=()=>{const m=current(),f=frameNow();return m?m.currentSrc:f?f.src:''};
 const run=(m,key)=>{
  end();const s=ses={off:[],m,key,ext:true},live=()=>ses===s&&on;text.textContent='';clearTimeout(dimT);dimT=0;box.classList.remove('quiet','got');box.hidden=false;say('Pornesc subtitrările…');
  trStop();
  autosub_run({video:null,stream:ext,forced,hint:hintNow(m),target:tsel.value,quiet:.95,live,off:s.off,host:line,sink:show,stop:()=>{s.off.splice(0).forEach(f=>{try{f()}catch{}})}})};
 const begin=async m=>{
  end();const s=ses={off:[],m,key:''},live=()=>ses===s&&on;text.textContent='';clearTimeout(dimT);dimT=0;box.classList.remove('quiet','got');box.hidden=false;say('Pornesc subtitrările…');
  trStop();
  /* 1: subtitrările transmise de post, afișate de browser */
  const own=[...m.textTracks].find(t=>(t.kind==='subtitles'||t.kind==='captions')&&t.label!=='Traducere'&&t.cues&&t.cues.length);
  if(own){const prev=own.mode;own.mode='showing';s.key=m.currentSrc;s.off.push(()=>{own.mode=prev});say('Subtitrările postului, afișate de browser.');return}
  /* 2: recunoașterea vocală a browserului, la TV și radio */
  if(SR&&pref()!=='whisper'){
   const l=spoken(m);let track=null;
   if(await localSR(l)){const ok=await readable(m).catch(()=>false);if(!live())return;if(ok)try{track=(m.captureStream||m.mozCaptureStream).call(m).getAudioTracks()[0]}catch{}}
   if(!live())return;
   if(track){srRun(m,m.currentSrc,track);return}
   if(pref()==='browser'){srRun(m,m.currentSrc);return}
   s.key=m.currentSrc;need();return}
  const why=autosub_why();if(why){offer(why);return}
  const ok=await readable(m).catch(()=>false);if(!live())return;
  s.key=m.currentSrc;
  if(!ok){offer('Serverul acestui post nu lasă browserul să-i preia sunetul direct.');return}
  autosub_run({video:m,forced,hint:hintNow(m),target:tsel.value,quiet:.95,blocked:()=>offer('Sunetul acestui post nu poate fi preluat direct.'),live,off:s.off,host:line,sink:show,stop:()=>{s.off.splice(0).forEach(f=>{try{f()}catch{}})}})};
 /* pornește singură la TV și radio; dacă omul o închide, rămâne închisă */
 const auto=v=>{try{if(v!==undefined)localStorage.setItem('ubq_cc_auto',v);return localStorage.getItem('ubq_cc_auto')!=='0'}catch{return true}};
 const tvRadio=m=>!!m&&(m.id==='au'||m.id==='au2'||!!m.closest('#pl,#tvg,#radio')||!!m.closest('#cine')&&/^(tv|radio)$/.test($('cine').dataset.mode));
 let act=0;
 for(const ev of['pointermove','pointerdown','keydown'])addEventListener(ev,()=>{if(Date.now()<window.ubqMut)return;const was=Date.now()-act<4000;act=Date.now();if(!was)tick()},{capture:true,passive:true});
 addEventListener('ubqhide',()=>{act=0;tick()});
 const tick=()=>{
  const cine=$('cine'),m=current(),f=m?null:frameNow(),busy=Date.now()-act<4000||box.contains(document.activeElement);
  box.classList.toggle('idle',!busy);
  if(!on&&!held&&auto()&&tvRadio(m)){on=true;fab.setAttribute('aria-pressed','true');box.hidden=false;waitKey=''}
  fab.hidden=!(on||m||f)||!busy&&document.activeElement!==fab;fab.classList.toggle('incine',!!cine&&!cine.hidden);
  const fs=document.fullscreenElement,home=fs&&fs!==document.documentElement&&!/^(VIDEO|AUDIO|IFRAME|CANVAS|IMG)$/.test(fs.tagName)?fs:document.body;
  if(fab.parentNode!==home)home.append(box,fab);
  if(!on)return;
  place(m);
  if(ses&&ses.mic){const key=keyNow();if(!key||ses.key===key)return;
   if(waitKey!==key){waitKey=key;waitAt=Date.now();text.textContent='';return}
   if(Date.now()-waitAt>=900)srRun(m,key);return}
  if(ext){const key=keyNow();if(!key||ses&&ses.key===key)return;
   if(waitKey!==key){waitKey=key;waitAt=Date.now();text.textContent='';return}
   if(Date.now()-waitAt>=900)run(m,key);return}
  if(m){
   const key=m.currentSrc;
   if(ses&&ses.m===m&&(ses.key===key||!ses.key))return;
   /* la zapping se așteaptă ca sursa nouă să se așeze */
   if(waitKey!==key){waitKey=key;waitAt=Date.now();text.textContent='';return}
   if(Date.now()-waitAt>=900)begin(m);return}
  if(f){if(ses&&ses.key===f.src)return;end();ses={off:[],m:null,key:f.src};box.hidden=false;text.textContent='';
   if(/youtube(-nocookie)?\.com\/embed\//.test(f.src)){if(!/cc_load_policy=1/.test(f.src)){const to=tsel.value==='-'?'':'&cc_lang_pref='+tsel.value+'&hl='+tsel.value;f.src+=(f.src.includes('?')?'&':'?')+'cc_load_policy=1'+to}ses.key=f.src;offer('Player YouTube: am cerut subtitrările lui. Dacă nu apar:')}
   else offer('Player încorporat: aplicația nu are acces direct la sunet.')}};
 fab.onclick=()=>{if(on){auto('0');return off()}auto('1');held=false;on=true;fab.setAttribute('aria-pressed','true');box.hidden=false;waitKey='';
  autosub_ac().resume().catch(()=>{});const m=current();if(m)begin(m);else{say('Pornește un post sau un film.');tick()}};
 const again=()=>{const m=current();if(!on)return;if(ses&&ses.mic)srRun(m,keyNow());else if(ext)run(m,keyNow());else if(m)begin(m)};
 sel.onchange=()=>{forced=sel.value;again()};
 tsel.onchange=()=>{store.set('ubq_trt',tsel.value);again()};
 orig.onchange=()=>{try{localStorage.setItem('ubq_cc_orig',orig.checked?'1':'0')}catch{}again()};
 window.ccOff=off;
 setInterval(tick,700);
})();

/* ---------- subtitrările pe ecran: o singură casetă, mutată unde vrea omul ----------
   Primește textul de la „💬 CC” și pe cel al pistelor active din video (traducere, fișier, ale postului).
   În ecranul complet al unui element <video> rămân cele ale browserului, care nu se pot muta. */
const ubqSub=(()=>{
 const KEY='ubq_sub_pos';let pos={};try{pos=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
 let size=+pos.s>=.6&&+pos.s<=2.2?+pos.s:1,x=Number.isFinite(pos.x)?pos.x:null,y=Number.isFinite(pos.y)?pos.y:null;
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({x,y,s:size}))}catch{}};
 /* iPhone: playerul de sistem nu arată caseta paginii, deci subtitrările browserului rămân vizibile */
 const own=!/iPhone|iPad|iPod/.test(navigator.userAgent);
 const st=el('style');st.textContent='#subov{position:fixed;z-index:2147483001;transform:translateX(-50%);width:max-content;max-width:min(94vw,44ch);text-align:center;pointer-events:none;color:#fff;line-height:1.4;font-family:Roboto,"YouTube Noto",Arial,sans-serif}#subtx{display:inline;background:rgba(8,8,8,.72);padding:.08em .35em;white-space:pre-line;-webkit-box-decoration-break:clone;box-decoration-break:clone;pointer-events:auto;cursor:move;touch-action:none;user-select:none;-webkit-user-select:none}#subtools{display:flex;gap:6px;justify-content:center;margin-top:8px;pointer-events:auto}#subtools button{min-width:44px;min-height:40px;border-radius:20px;border:2px solid #fff;background:#000d;color:#fff;font:700 15px system-ui}#subov[hidden],#subtools[hidden]{display:none}'+(own?'html video::cue{visibility:hidden}html video:fullscreen::cue{visibility:visible}':'');
 document.head.append(st);
 const tx=el('span',{id:'subtx',title:'Trage ca să muți subtitrarea; atinge pentru mărime'}),tools=el('div',{id:'subtools',hidden:true}),box=el('div',{id:'subov',hidden:true},tx,tools);
 document.body.append(box);
 let cc='',ccLive=false,cur='',pages=[],at=0,since=0,drag=null,toolT=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const video=()=>[...document.querySelectorAll('video')].find(v=>v.getClientRects().length&&[...v.textTracks].some(t=>t.mode==='showing'&&t.activeCues&&t.activeCues.length));
 const cues=v=>v?[...v.textTracks].filter(t=>t.mode==='showing'&&(t.kind==='subtitles'||t.kind==='captions')).flatMap(t=>[...(t.activeCues||[])].map(c=>String(c.text||'').replace(/<[^>]*>/g,''))).join('\n').trim():'';
 /* cel mult două rânduri odată: textul lung se arată pe rând */
 const split=t=>{if(t.includes('\n')||t.length<=88)return[t];const out=[];let l='';for(const w of t.split(' ')){if(l&&(l+' '+w).length>84){out.push(l);l=w}else l=l?l+' '+w:w;if(l.length>40&&/[.!?…]$/.test(w)){out.push(l);l=''}}if(l)out.push(l);return out};
 const bar=()=>{const c=document.getElementById('cine'),cb=c&&!c.hidden&&!c.classList.contains('idle')&&c.querySelector('.cbot');let top=0;
  if(cb&&+getComputedStyle(cb).opacity>.1)for(const b of cb.querySelectorAll('button')){const q=b.getBoundingClientRect();if(q.height&&q.top>innerHeight*.45&&(!top||q.top<top))top=q.top}
  return top};
 /* cu meniul deschis, imaginea (și subtitrările din ea) urcă deasupra butoanelor; pe ecran lat */
 const lift=t=>{const v=document.getElementById('cvid');if(!v)return;const h=t&&innerWidth>innerHeight&&t>innerHeight*.6?Math.round(t-6)+'px':'';if(v.style.maxHeight!==h){v.style.transition='max-height .25s';v.style.maxHeight=h}};
 /* implicit: centrat jos, deasupra butoanelor din modul cinema */
 const auto=v=>{const r=v&&v.getBoundingClientRect(),seen=r&&r.width>240&&r.bottom>120&&r.top<innerHeight;
  const cx=seen?r.left+r.width/2:innerWidth/2;let low=seen?Math.min(innerHeight,r.bottom)-r.height*.05:innerHeight*.92;
  const t=bar();if(t&&t-12<low)low=t-12;
  return[cx,low]};
 /* x = mijlocul, y = marginea de jos, ca fracțiuni din ecran */
 const put=v=>{box.style.fontSize=clamp(innerWidth*.018,16,28)*size+'px';
  let[cx,low]=x==null?auto(v):[x*innerWidth,y*innerHeight];const t=bar();if(t&&low>t-8)low=t-12;const w=box.offsetWidth/2,h=box.offsetHeight;
  box.style.left=clamp(cx,w+4,Math.max(w+4,innerWidth-w-4))+'px';box.style.top=clamp(low-h,4,Math.max(4,innerHeight-h-4))+'px'};
 const draw=()=>{lift(bar());const v=video(),fs=document.fullscreenElement,home=fs&&fs!==document.documentElement&&!/^(VIDEO|AUDIO|IFRAME|CANVAS|IMG)$/.test(fs.tagName)?fs:document.body;
  if(box.parentNode!==home||(!box.hidden&&home.lastElementChild!==box&&!drag&&tools.hidden))home.append(box);
  const t=cues(v)||cc;
  if(t!==cur){cur=t;pages=t?split(t):[];at=ccLive?pages.length-1:0;since=Date.now()}
  else if(at<pages.length-1&&Date.now()-since>Math.max(1600,pages[at].length*50)){at++;since=Date.now()}
  const page=pages[at]||'';if(tx.textContent!==page)tx.textContent=page;
  box.hidden=!page;if(!page){tools.hidden=true;return}
  if(!drag)put(v)};
 const stay=()=>{clearTimeout(toolT);toolT=setTimeout(()=>{tools.hidden=true;draw()},5000)};
 const btn=(t,label,f)=>{const b=el('button',{type:'button',textContent:t,onclick:()=>{f();save();draw();stay()}});b.setAttribute('aria-label',label);return b};
 const move=d=>{const r=box.getBoundingClientRect();x=(r.left+r.width/2)/innerWidth;y=clamp((r.bottom+d*innerHeight)/innerHeight,.08,1)};
 tools.append(btn('A−','Text mai mic',()=>{size=Math.max(.6,size-.15)}),btn('A+','Text mai mare',()=>{size=Math.min(2.2,size+.15)}),btn('▲','Mută mai sus',()=>move(-.08)),btn('▼','Mută mai jos',()=>move(.08)),btn('↺','Poziția și mărimea implicite',()=>{x=y=null;size=1}));
 /* atingerile pe subtitrare nu trec la player (zapping, meniu) */
 for(const ev of['click','dblclick','touchstart','touchend','mousedown','mouseup'])box.addEventListener(ev,e=>e.stopPropagation());
 tx.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();const r=box.getBoundingClientRect();drag={id:e.pointerId,px:e.clientX,py:e.clientY,cx:r.left+r.width/2,low:r.bottom,moved:false};tx.setPointerCapture?.(e.pointerId)});
 tx.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.stopPropagation();const dx=e.clientX-drag.px,dy=e.clientY-drag.py;
  if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;
  const w=box.offsetWidth/2,h=box.offsetHeight,cx=clamp(drag.cx+dx,w+4,Math.max(w+4,innerWidth-w-4)),low=clamp(drag.low+dy,h+4,Math.max(h+4,innerHeight-4));
  x=cx/innerWidth;y=low/innerHeight;box.style.left=cx+'px';box.style.top=low-h+'px'});
 const drop=e=>{if(!drag||e.pointerId!==drag.id)return;const moved=drag.moved;drag=null;if(moved)save();else if(e.type==='pointerup'){tools.hidden=!tools.hidden;if(!tools.hidden)stay();draw()}};
 tx.addEventListener('pointerup',drop);tx.addEventListener('pointercancel',drop);
 setInterval(draw,250);
 return window.ubqSub={set(t,live){cc=t||'';ccLive=!!live;draw()}}
})();
