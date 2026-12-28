// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Canalele YouTube ale posturilor TV, declarate în Wikidata (CC0, proprietatea P2397) pentru elemente care au și site oficial.
// Posturile fără flux dovedit se pot urmări prin playerul oficial YouTube (live, atunci când postul transmite).
// community/youtube.json: [nume, țară, id canal, 1 dacă elementul e post TV (poate fi adăugat), altfel 0]
// Folosire din alt limbaj: node scripts/youtube.mjs <intrare.json> <ieșire.json> cu {tv, lista}.
import {interzis} from './interzise.mjs';
const cheie = (n, cc) => cc + '|' + String(n).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').replace(/(fhd|uhd|hd|sd)$/, '');
const YT = /^https:\/\/(www\.)?youtube\.com\/channel\/UC[\w-]{22}/;

// rânduri TV: [nume, țară, categorii, adrese, limbi, pagină]; rândurile cu flux primesc canalul ca rezervă
export function youtube(tv, lista, retrase = () => false) {
  const K = new Map(), n = {completate: 0, adaugate: 0};
  for (const r of tv) { const k = cheie(r[0], r[1]); K.has(k) || K.set(k, []); K.get(k).push(r); }
  for (const [name, cc, id, post, cat] of lista) {
    if (!/^UC[\w-]{22}$/.test(id) || !/^[A-Z]{2}$/.test(cc)) continue;
    const url = 'https://www.youtube.com/channel/' + id + '/live';
    if (interzis(name, cc, [url]) || retrase([url], cc + '|' + name)) continue;
    const k = cheie(name, cc), l = K.get(k);
    // rândurile cu flux își păstrează pagina (dovada fluxului); se completează numai cele fără flux
    if (l) { for (const r of l) if (!r[3].length && !YT.test(r[5] || '')) { r[5] = url; n.completate++; } }
    else if (post) { const r = [String(name).replace(/[<>]/g, '').slice(0, 100), cc, cat ? [cat, 'youtube live'] : ['youtube live'], [], '', url]; tv.push(r); K.set(k, [r]); n.adaugate++; }
  }
  return n;
}

if (typeof process === 'object' && process.argv?.[1]?.endsWith('youtube.mjs')) {
  const {readFileSync, writeFileSync} = await import('node:fs');
  const {retras} = await import('./surse.mjs');
  const [input, output] = process.argv.slice(2), d = JSON.parse(readFileSync(input, 'utf8'));
  const n = youtube(d.tv, d.lista, (u, k) => retras(u, k, d.retrase));
  const low = r => r[0].toLowerCase();
  d.tv.sort((a, b) => (low(a) < low(b) ? -1 : low(a) > low(b) ? 1 : 0));
  console.error(`YouTube oficial: ${n.completate} completate, ${n.adaugate} adăugate`);
  writeFileSync(output, JSON.stringify({tv: d.tv}));
}
