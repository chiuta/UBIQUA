// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Emisiuni înregistrate pe care posturile fără flux le publică ele însele, în fluxul RSS de pe site-ul lor.
// Descoperire (manual):  node scripts/inregistrari.mjs tv.json community/inregistrari.json   → [nume, țară, flux RSS]
// La fiecare catalog:    inregistrari('community/inregistrari.json', 'public/catalog/inregistrari.json')
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {safeFetch, limited, UA, clean} from './lib.mjs';

const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const get = async u => { const r = await safeFetch(u, {headers: {'user-agent': UA}, timeout: 12000}); if (!r.ok) throw new Error(r.status); return (await limited(r, 4e6)).toString('utf8'); };
const dec = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');

export function episoade(xml) {
  const out = [];
  for (const [, it] of xml.matchAll(/<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/g)) {
    const e = [...it.matchAll(/<enclosure\b[^>]*>/g)].map(m => m[0]).find(t => /type="(video|audio)\//i.test(t));
    const url = dec(/url="([^"]+)"/.exec(e || '')?.[1] || '');
    // numai https: pagina este https, iar browserul ar bloca restul
    if (!/^https:\/\//i.test(url)) continue;
    const titlu = clean(dec(/<title[^>]*>([\s\S]*?)<\/title>/.exec(it)?.[1] || '')).slice(0, 120);
    const data = new Date(/<(?:pubDate|published|updated)>([^<]+)</.exec(it)?.[1] || 0);
    out.push([titlu || 'Emisiune', url.slice(0, 600), +data ? data.toISOString().slice(0, 10) : '']);
    if (out.length === 10) break;
  }
  return out;
}
async function paralel(lista, n, f) { let i = 0; await Promise.all(Array.from({length: n}, async () => { while (i < lista.length) { const x = lista[i++]; try { await f(x); } catch { /* sursă indisponibilă */ } } })); }

export async function inregistrari(lista, out) {
  const res = [];
  await paralel(JSON.parse(readFileSync(lista, 'utf8')), 16, async ([name, cc, feed]) => { const l = episoade(await get(feed)); if (l.length) res.push([name, cc, l]); });
  res.sort((a, b) => (a[1] + a[0] < b[1] + b[0] ? -1 : 1));
  writeFileSync(out, JSON.stringify(res));
  return res.length;
}

async function descopera(input, output) {
  const tv = JSON.parse(readFileSync(input, 'utf8')), uses = new Map(), out = [];
  for (const r of tv) { const h = host(r[5]); if (h) uses.set(h, (uses.get(h) || 0) + 1); }
  // numai site-ul unui singur post (nu agregatoare)
  const todo = tv.filter(r => !r[3].length && host(r[5]) && uses.get(host(r[5])) === 1 && !/(youtube|youtu|facebook|instagram|wikipedia|twitter|twitch|google)\./.test(host(r[5]) + '.'));
  console.log('de verificat', todo.length);
  await paralel(todo, 24, async r => {
    const html = await get(r[5]);
    const links = [...html.matchAll(/<link\b[^>]*type="application\/rss\+xml"[^>]*>/gi)].map(m => /href="([^"]+)"/.exec(m[0])?.[1]).filter(h => h && !/comment/i.test(h)).map(h => new URL(dec(h), r[5]).href);
    for (const f of [...new Set([...links, new URL('/feed/podcast', r[5]).href])].slice(0, 3)) {
      try { if (episoade(await get(f)).length) { out.push([r[0], r[1], f]); return; } } catch { /* alt flux */ }
    }
  });
  out.sort((a, b) => (a[1] + a[0] < b[1] + b[0] ? -1 : 1));
  writeFileSync(output, JSON.stringify(out).replaceAll('],[', '],\n['));
  console.log('gata, găsite', out.length);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { await descopera(process.argv[2], process.argv[3]); process.exit(0); }
