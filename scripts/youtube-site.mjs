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
const get = async u => { const r = await safeFetch(u, {headers: {'user-agent': UA}, timeout: 12000}); if (!r.ok) throw new Error(r.status); return (await limited(r, 4e6)).toString('utf8'); };
const out = [];
let i = 0, seen = 0;
const save = () => writeFileSync(output, JSON.stringify([...out].sort((a, b) => (a[1] + a[0] < b[1] + b[0] ? -1 : 1))).replaceAll('],[', '],\n['));
console.log('de verificat', todo.length);
await Promise.all(Array.from({length: 24}, async () => {
  while (i < todo.length) {
    const r = todo[i++];
    try {
      const html = await get(r[5]);
      const links = new Set([...html.matchAll(/youtube\.com\/(channel\/UC[\w-]{22}|@[\w.-]{3,40}|user\/[\w-]{2,40}|c\/[\w%-]{2,60})(?![\w-])/g)].map(m => m[1].replace(/[.]+$/, '')));
      if (links.size === 1) {
        const l = [...links][0];
        let id = /^channel\/(UC[\w-]{22})$/.exec(l)?.[1];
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
