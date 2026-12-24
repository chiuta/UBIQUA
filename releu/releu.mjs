#!/usr/bin/env node
// Releu UBIQUA: transformă fluxurile TALE (RTSP, RTMP, UDP, http, formate neobișnuite) în HLS pe care îl redă orice browser.
// Redă numai sursele trecute în releu.json (nu e proxy deschis). Cere Node 24+ și ffmpeg. Pune-l în spatele unui server HTTPS.
import {createServer} from 'node:http';
import {createHash,timingSafeEqual} from 'node:crypto';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const cfg=JSON.parse(readFileSync(process.argv[2]??new URL('releu.json',import.meta.url),'utf8'));
const {cheie,baza,port=8880,gazda='127.0.0.1',maxim=2,surse}=cfg;
if(!/^[\w-]{16,}$/.test(cheie??''))throw new Error('„cheie” trebuie să aibă cel puțin 16 litere sau cifre');
const running=new Map();

// cererile simultane pentru aceeași sursă așteaptă aceeași pornire
async function start(id){
  let r=running.get(id);
  if(!r){
    if(running.size>=maxim)return null;
    running.set(id,r={seen:Date.now()});
    r.ready=launch(id,r);
  }
  try{await r.ready}catch(e){running.delete(id);throw e}
  return r;
}
async function launch(id,r){
  const s=surse[id];
  r.dir=await mkdtemp(join(tmpdir(),'releu-'));
  const input=/^rtsp:/i.test(s.url)?['-rtsp_transport','tcp']:[];
  const codec=s.copiaza?['-c','copy']:['-c:v','libx264','-preset','veryfast','-tune','zerolatency','-pix_fmt','yuv420p','-vf',"scale='min(1280,iw)':-2",'-g','50','-c:a','aac','-ac','2','-b:a','128k'];
  r.proc=spawn('ffmpeg',['-nostdin','-loglevel','error',...input,'-i',s.url,'-map','0:v:0?','-map','0:a:0?',...codec,
    '-f','hls','-hls_time','2','-hls_list_size','6','-hls_flags','delete_segments+omit_endlist',join(r.dir,'index.m3u8')],{stdio:['ignore','ignore','inherit']});
  r.proc.on('error',e=>{r.done=true;console.error('ffmpeg:',e.message)});
  r.proc.on('close',()=>{r.done=true;setTimeout(()=>stop(id,r),15000)});
}
function stop(id,r){if(running.get(id)!==r)return;running.delete(id);r.proc?.kill('SIGKILL');if(r.dir)rm(r.dir,{recursive:true,force:true}).catch(()=>{})}
setInterval(()=>{for(const[id,r]of running)if(Date.now()-r.seen>60000)stop(id,r)},10000).unref();
for(const sig of['SIGINT','SIGTERM'])process.on(sig,()=>{for(const[id,r]of running)stop(id,r);setTimeout(()=>process.exit(0),300)});

const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
createServer(async(q,res)=>{
  const send=(code,body='',type='text/plain; charset=utf-8')=>{res.writeHead(code,{'content-type':type,'access-control-allow-origin':'*','cache-control':'no-store'});res.end(body)};
  try{
    const [,key,a,id,file]=q.url.split('?')[0].split('/');
    const h=x=>createHash('sha256').update(String(x)).digest();
    if(!timingSafeEqual(h(key),h(cheie)))return send(404);
    if(q.method!=='GET')return send(405);
    if(a==='lista.m3u')return send(200,'#EXTM3U\n'+Object.entries(surse).map(([i,s])=>`#EXTINF:-1,${s.nume}\n${baza}/${cheie}/s/${i}/index.m3u8`).join('\n')+'\n','audio/x-mpegurl');
    if(a!=='s'||!Object.hasOwn(surse,id)||!/^index(\d*\.ts|\.m3u8)$/.test(file??''))return send(404);
    const r=file==='index.m3u8'?await start(id):running.get(id);
    if(!r?.dir)return send(file==='index.m3u8'?503:404,'ocupat sau oprit');
    r.seen=Date.now();
    for(let n=0;n<60;n++){
      try{return send(200,await readFile(join(r.dir,file)),file.endsWith('.ts')?'video/mp2t':'application/vnd.apple.mpegurl')}catch{}
      if(r.done||file!=='index.m3u8')break;
      await wait(200);
    }
    send(502,'sursa nu răspunde');
  }catch(e){console.error(e);send(500)}
}).listen(port,gazda,()=>console.log(`Lista ta: ${baza}/${cheie}/lista.m3u`));
