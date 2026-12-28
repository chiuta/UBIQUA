// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Canalul YouTube pe care postul îl leagă chiar de pe site-ul lui, pentru posturile fără flux. Numai când pagina
// arată un singur canal și site-ul aparține unui singur post. Rezultat: community/youtube-site.json [nume, țară, id].
// Rulare: node scripts/youtube-site.mjs tv.json community/youtube-site.json
import {readFileSync, writeFileSync} from 'node:fs';
import {safeFetch, limited, UA} from './lib.mjs';

const [input, output] = process.argv.slice(2), d = JSON.parse(readFileSync(input, 'utf8')), tv = Array.isArray(d) ? d : d.tv;
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const uses = new Map();
for (const r of tv) { const h = host(r[5]); if (h) uses.set(h, (uses.get(h) || 0) + 1); }
const todo = tv.filter(r => !r[3].length && host(r[5]) && uses.get(host(r[5])) === 1 && !/(youtube|youtu|facebook|instagram|wikipedia|twitter|twitch|google)\./.test(host(r[5]) + '.'));
const simplu = x => String(x).normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const canale = html => new Set([...html.matchAll(/youtube(?:-nocookie)?\.com\/(embed\/live_stream\?channel=UC[\w-]{22}|channel\/UC[\w-]{22}|@[\w.-]{3,40}|user\/[\w-]{2,40}|c\/[\w%-]{2,60})(?![\w-])/g)].map(m => m[1].replace(/[.]+$/, '').replace(/^embed\/live_stream\?channel=/, 'channel/')));
const subpagini = (html, baza) => [...new Set([...html.matchAll(/href="([^"#]*(?:live|direct|en-vivo|directo|diretta|watch|contact)[^"#]{0,30})"/gi)].map(m => { try { return new URL(m[1], baza).href; } catch { return ''; } }))].filter(u => host(u) === host(baza)).slice(0, 3);
const get = async u => { const r = await safeFetch(u, {headers: {'user-agent': UA}, timeout: 12000}); if (!r.ok) throw new Error(r.status); return (await limited(r, 4e6)).toString('utf8'); };
// ce s-a găsit la rulările trecute rămâne (rândurile acelea au deja pagina YouTube, deci nu mai sunt de verificat)
let out = [];
try { out = JSON.parse(readFileSync(output, 'utf8')); } catch { /* prima rulare */ }
const stiut = new Set(out.map(x => x[1] + '|' + x[0]));
let i = 0, seen = 0;
const save = () => writeFileSync(output, JSON.stringify([...out].sort((a, b) => (a[1] + a[0] < b[1] + b[0] ? -1 : 1))).replaceAll('],[', '],\n['));
console.log('de verificat', todo.length);
await Promise.all(Array.from({length: 24}, async () => {
  while (i < todo.length) {
    const r = todo[i++];
    if (stiut.has(r[1] + '|' + r[0])) continue;
    try {
      const html = await get(r[5]);
      let links = canale(html);
      // prima pagină nu leagă niciun canal: încercăm paginile „live” / „contact” ale aceluiași site
      if (!links.size) for (const u of subpagini(html, r[5])) {
        try { links = canale(await get(u)); } catch { /* pagina lipsă */ }
        if (links.size) break;
      }
      // mai multe canale pe pagină: îl luăm numai pe cel al cărui nume se potrivește cu al postului
      if (links.size > 1) {
        const n = simplu(r[0]), l = [...links].filter(x => { const h = simplu(x.replace(/^(@|user\/|c\/)/, '')); return !x.startsWith('channel/') && n.length >= 5 && h.length >= 5 && (h.startsWith(n) || n.startsWith(h)); });
        links = new Set(l.length === 1 ? l : []);
      }
      if (links.size === 1) {
        const l = [...links][0];
        let id = /^(?:channel\/|embed\/live_stream\?channel=)(UC[\w-]{22})$/.exec(l)?.[1];
        if (!id) id = /<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/.exec(await get('https://www.youtube.com/' + l))?.[1];
        if (id) out.push([r[0], r[1], id]);

      }
    } catch { /* site indisponibil */ }
    if (++seen % 500 === 0) { save(); console.log(seen, out.length); }
  }
}));
save();
console.log('gata', seen, 'găsite', out.length);
process.exit(0);
