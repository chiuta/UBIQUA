// Generează imaginile de partajare (app/og/*.jpg) și paginile scurte app/s/<rubrică>/ care le anunță.
// Rulare: cd /root/w && NODE_PATH=$(npm root -g):/root/w/node_modules node /home/claude/ubiqua/sursa/og.js   (după build.py)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs');
const APP='/home/claude/ubiqua/app',HOST='https://ubiqua.fediverse.ro/';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PAL=[['#ff5f6d','#7b2ff7'],['#00c6ff','#0052d4'],['#f7971e','#d31027'],['#11998e','#1b4fd1'],['#fc466b','#3f5efb'],['#8e2de2','#e8467c'],['#0f9b8e','#38b000'],['#ff8008','#7a1fa2']];
const card=(s,k)=>{const [a,b]=PAL[k%PAL.length];
 let stele='';for(let i=0;i<70;i++)stele+=`<circle cx="${(i*197+k*61)%1200}" cy="${(i*89+k*37)%630}" r="${1+i%3}" fill="#fff" opacity="${.12+(i%5)*.1}"/>`;
 let glob='';for(const r of[60,130,195,250])glob+=`<ellipse cx="930" cy="315" rx="${r}" ry="250"/>`;for(const y of[-180,-90,0,90,180]){const w=Math.sqrt(250*250-y*y);glob+=`<ellipse cx="930" cy="${315+y}" rx="${w}" ry="${w*.12}"/>`}
 const fs1=s.t.length>24?58:s.t.length>15?70:88;
 return `<meta charset="utf-8"><style>body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:Inter,'Noto Sans','DejaVu Sans',sans-serif;color:#fff;background:radial-gradient(circle at 78% 50%,${a} 0,transparent 55%),radial-gradient(circle at 0 100%,${b} 0,transparent 70%),#0b1024}
svg{position:absolute;left:0;top:0}.i{position:absolute;left:790px;top:175px;width:280px;height:280px;border-radius:50%;background:rgba(255,255,255,.16);box-shadow:0 0 90px rgba(255,255,255,.35),inset 0 0 0 3px rgba(255,255,255,.55);display:flex;align-items:center;justify-content:center;font:160px 'Noto Color Emoji'}
.x{position:absolute;left:76px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center}.m{font-size:30px;font-weight:800;letter-spacing:8px}.m span{display:block;width:90px;height:8px;border-radius:4px;background:linear-gradient(90deg,${a},${b});margin-top:14px}
h1{font-size:${fs1}px;line-height:1.06;margin:34px 0 22px;text-shadow:0 4px 24px rgba(0,0,0,.45)}p{font-size:33px;line-height:1.35;margin:0;opacity:.92}.d{display:inline-block;align-self:flex-start;margin-top:40px;background:#fff;color:#0b1024;border-radius:40px;padding:14px 28px;font-size:28px;font-weight:800}</style>
<svg width="1200" height="630">${stele}<g fill="none" stroke="#fff" stroke-width="1.5" opacity=".22">${glob}</g></svg><div class="i">${s.ic}</div><div class="x"><div class="m">UBIQUA<span></span></div><h1>${esc(s.t)}</h1><p>${esc(s.d)}</p><div class="d">▶ ubiqua.fediverse.ro</div></div>`};
const stub=s=>{const u=HOST+'s/'+s.id+'/',img=HOST+'og/'+s.id+'.jpg',t=esc(s.t+' · UBIQUA'),d=esc(s.d);return `<!DOCTYPE html>
<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t}</title><meta name="description" content="${d}">
<meta property="og:type" content="website"><meta property="og:site_name" content="UBIQUA"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:url" content="${u}">
<meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${t}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${img}">
<script>var c=/[?&]c=([\\w@-]+)/.exec(location.search);location.replace('../../#sec=${s.id}'+(c?'/'+c[1]:''))</script></head>
<body><p><a href="../../#sec=${s.id}">Deschide „${esc(s.t)}” în UBIQUA</a></p></body></html>
`};
(async()=>{const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html;charset=utf-8');r.end(fs.readFileSync('/root/w/ubiqua.html'))}).listen(8767);
 const br=await chromium.launch(),p=await br.newPage({serviceWorkers:'block'});await p.goto('http://localhost:8767/');await p.waitForTimeout(5000);
 const sec=await p.evaluate(()=>[...document.querySelectorAll('details.sec')].map(s=>({id:s.id.slice(4),ic:s.querySelector('.ic').textContent.trim(),t:s.querySelector('summary b').textContent.trim(),d:(s.querySelector('summary small')||{}).textContent||''})));
 sec.forEach(s=>{if(!s.d)s.d='Deschide rubrica în UBIQUA, gratuit, direct în browser.'});
 const toate=[{id:'acasa',ic:'🌍',t:'Fii oriunde pe Pământ',d:'Camere web, radio, TV, hartă și mult mai mult, gratuit.'},...sec];
 fs.mkdirSync(APP+'/og',{recursive:true});const q=await br.newPage({viewport:{width:1200,height:630}});
 for(const [k,s] of toate.entries()){await q.setContent(card(s,k));await q.evaluate(()=>document.fonts.ready);await q.screenshot({path:`${APP}/og/${s.id}.jpg`,type:'jpeg',quality:84});
  if(s.id!=='acasa'){fs.mkdirSync(`${APP}/s/${s.id}`,{recursive:true});fs.writeFileSync(`${APP}/s/${s.id}/index.html`,stub(s))}}
 console.log(toate.length,sec.map(s=>s.id).join(' '));await br.close();srv.close()})();
