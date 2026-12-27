// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Posturi cu flux publicat chiar de radiodifuzor sau instituție, verificate și notate în community/oficiale.json:
// cele existente sunt marcate „oficial ✔” (cu adresa oficială pusă prima), cele lipsă sunt adăugate.
// Folosire din alt limbaj: node scripts/oficiale.mjs <intrare.json> <ieșire.json> cu {tv, radio, lista} în forma catalogului.
export const ETICHETA = 'oficial ✔';
const cheie = (n, cc) => cc + '|' + String(n).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').replace(/(fhd|uhd|hd|sd)$/, '');
const curat = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
const https = u => (typeof u === 'string' && /^https:\/\/[^\s"<>\\]+$/.test(u) ? u : '');

export function valide(lista) {
  return (Array.isArray(lista) ? lista : []).map(x => x && ({tip: x.tip === 'radio' ? 'radio' : 'tv', name: curat(x.name), country: /^[A-Z]{2}$/.test(x.country || '') ? x.country : '', url: https(x.url),
    cats: (Array.isArray(x.cats) ? x.cats : []).map(c => curat(c).toLowerCase().replace(/,/g, ' ')).filter(c => c && c !== 'xxx').slice(0, 4), lang: curat(x.lang).toLowerCase().slice(0, 30), page: https(x.page).slice(0, 200)})).filter(x => x && x.name && x.url);
}

// rânduri TV: [nume, țară, categorii, adrese, limbi, pagină]; radio: [nume, url, țară, lat, lon, etichete, hls, limbă]
export function oficiale(tv, radio, lista) {
  const L = valide(lista), urlTv = new Map(), keyTv = new Map(), urlR = new Map(), keyR = new Map();
  tv.forEach(r => { for (const u of r[3]) urlTv.has(u) || urlTv.set(u, r); const k = cheie(r[0], r[1]); keyTv.has(k) || keyTv.set(k, r); });
  radio.forEach(r => { urlR.has(r[1]) || urlR.set(r[1], r); const k = cheie(r[0], r[2]); keyR.has(k) || keyR.set(k, r); });
  const n = {marcate: 0, adaugate: 0};
  for (const x of L) {
    const hls = /\.m3u8($|\?)/i.test(x.url) ? 1 : 0;
    if (x.tip === 'tv') {
      let r = urlTv.get(x.url) || keyTv.get(cheie(x.name, x.country));
      if (r) { n.marcate++; } else { r = [x.name, x.country, [], [], x.lang, x.page]; tv.push(r); keyTv.set(cheie(x.name, x.country), r); n.adaugate++; }
      r[2] = [...new Set([...r[2], ...x.cats, ETICHETA])]; r[3] = [x.url, ...r[3].filter(u => u !== x.url)].slice(0, 12); urlTv.set(x.url, r);
      if (!r[5] && x.page) r[5] = x.page;
    } else {
      let r = urlR.get(x.url) || keyR.get(cheie(x.name, x.country));
      if (r) { n.marcate++; if (r[1] !== x.url) { r[1] = x.url; r[6] = hls; } } else { r = [x.name, x.url, x.country, null, null, '', hls, x.lang]; radio.push(r); keyR.set(cheie(x.name, x.country), r); n.adaugate++; }
      const t = String(r[5] || '').split(',').filter(t => t && t !== ETICHETA);
      r[5] = [ETICHETA, ...new Set([...t, ...x.cats])].slice(0, 4).join(',').slice(0, 80); urlR.set(x.url, r);
    }
  }
  return n;
}
export const adreseTv = lista => valide(lista).filter(x => x.tip === 'tv').map(x => x.url);

if (typeof process === 'object' && process.argv?.[1]?.endsWith('oficiale.mjs')) {
  const {readFileSync, writeFileSync} = await import('node:fs');
  const [input, output] = process.argv.slice(2), d = JSON.parse(readFileSync(input, 'utf8'));
  const n = oficiale(d.tv, d.radio, d.lista);
  const low = r => r[0].toLowerCase();
  d.tv.sort((a, b) => (low(a) < low(b) ? -1 : low(a) > low(b) ? 1 : 0));
  console.error(`posturi oficiale: ${n.marcate} marcate, ${n.adaugate} adăugate`);
  writeFileSync(output, JSON.stringify({tv: d.tv, radio: d.radio}));
}
