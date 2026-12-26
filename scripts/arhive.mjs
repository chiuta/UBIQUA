// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Selecția zilnică pentru „📼 Arhive TV publice” (se copiază ca scripts/arhive.mjs). Numai metadate: fișierele rămân la deținători.
// Rând: [sursă, titlu, dată, secunde, adrese, miniatură, pagină, licență, adresa licenței, credit, descriere]
import {okUrl, safeFetch, limited, UA} from './lib.mjs';

async function text(url, max = 2e7) {
  const r = await safeFetch(url, {headers: {'user-agent': UA}, timeout: 60000});
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await limited(r, max)).toString('utf8');
}
const ENT = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
const decode = s => String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e) => {
  if (e[0] !== '#') return ENT[e.toLowerCase()] ?? all;
  const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n <= 0x10ffff ? String.fromCodePoint(n) : all;
});
const short = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
// etichetele de bloc devin spațiu; cele din text (legături, aldine) dispar, ca un credit precum „ESO/Nume” să rămână neschimbat
const plain = (s, n = 400) => short(decode(String(s ?? '').replace(/<\/?(p|br|div|li|ul|ol|h\d)\b[^>]*>/gi, ' ').replace(/<[^>]*>/g, '')), n);
const https = (u, base) => { try { return okUrl(new URL(u, base).href.replace(/^http:/, 'https:')); } catch { return ''; } };

/* ---- Open Beelden (Sound & Vision): OAI-PMH, domeniu public sau Creative Commons ---- */
const OB = 'https://www.openbeelden.nl';
export function license(url) {
  const u = String(url || '');
  if (/publicdomain\/mark/.test(u)) return 'Domeniu public';
  if (/publicdomain\/zero/.test(u)) return 'CC0';
  const m = /creativecommons\.org\/licenses\/([a-z-]+)\/(\d\.\d)/.exec(u);
  return m ? `CC ${m[1].toUpperCase()} ${m[2]}` : '';
}
const seconds = s => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(String(s).trim()); return m ? Math.round((+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0)) : 0; };
export function parseOai(xml) {
  const rows = [];
  for (const [, rec] of xml.matchAll(/<record>([\s\S]*?)<\/record>/g)) {
    if (/<header[^>]*status=["']deleted["']/.test(rec)) continue;
    const all = tag => [...rec.matchAll(new RegExp(`<oi:${tag}(\\s[^>]*)?>([\\s\\S]*?)</oi:${tag}>`, 'g'))].map(m => ({a: m[1] || '', v: decode(m[2]).trim()})).filter(x => x.v);
    // engleza dacă există, altfel prima variantă (de regulă olandeză)
    const best = tag => { const l = all(tag); return (l.find(x => /xml:lang=["']en["']/.test(x.a)) || l[0])?.v || ''; };
    const media = all('medium'), of = re => media.filter(x => !/format=["']thumbnail["']/.test(x.a) && re.test(x.v)).map(x => https(x.v, OB)).filter(Boolean);
    const urls = [of(/\.mp4$/i)[0], of(/\.webm$/i)[0]].filter(Boolean);
    const lic = best('license'), title = plain(best('title'), 160), label = license(lic);
    // fără licență clară, nu se publică
    if (!title || !urls.length || !label) continue;
    const thumb = media.find(x => /format=["']thumbnail["']/.test(x.a))?.v;
    const credit = [...new Set([best('attributionName'), best('creator'), best('publisher')].filter(Boolean))].join(' / ');
    rows.push(['ob', title, short(best('date'), 10), seconds(best('extent')), urls, thumb ? https(thumb, OB) : '', https(best('attributionURL') || '/', OB), label, https(lic), plain(credit, 160) || 'Open Beelden', plain(best('description') || best('abstract'))]);
  }
  return {rows, token: decode(/<resumptionToken[^>]*>([^<]+)<\/resumptionToken>/.exec(xml)?.[1] || '').trim()};
}
// platforma cere să nu fie culeasă integral: cel mult `pages` pagini a câte 100, întâi cele modificate recent
async function harvest(first, pages) {
  const rows = [];
  let query = first;
  for (let i = 0; i < pages && query; i++) {
    const p = parseOai(await text(`${OB}/feeds/oai/?verb=ListRecords&${query}`));
    rows.push(...p.rows);
    query = p.token ? 'resumptionToken=' + encodeURIComponent(p.token) : '';
  }
  return rows;
}
export async function openBeelden(pages = 4) {
  const base = 'metadataPrefix=oai_oi&set=beeldengeluid', from = new Date(Date.now() - 730 * 864e5).toISOString().slice(0, 10);
  let rows = [];
  try { rows = await harvest(`${base}&from=${from}`, pages); } catch (e) { console.warn('Open Beelden (recente):', e.message); }
  if (rows.length < 100) rows = await harvest(base, pages);
  return rows;
}

/* ---- ESO: fluxul Data2Dome (JSON), CC BY 4.0 ---- */
export function parseD2d(j) {
  const rows = [];
  for (const v of j?.Collections || []) {
    if (!/Creative Commons Attribution 4/i.test(v.Rights || '')) continue;
    const res = (v.Assets || []).flatMap(a => a.Resources || []);
    const url = https(res.find(r => r.ResourceType === 'Preview' && /\.mp4(\?|$)/i.test(r.URL || ''))?.URL || '');
    const title = plain(v.Title, 160);
    if (!url || !title) continue;
    rows.push(['eso', title, short(v.PublicationDate, 10), 0, [url], https(res.find(r => r.ResourceType === 'Thumbnail')?.URL || ''), https(v.ReferenceURL || ''), 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/', plain(v.Credit, 300) || 'ESO', plain(v.Description)]);
  }
  return rows;
}
export async function eso(pages = 3) {
  const rows = [];
  let url = 'https://www.eso.org/public/videos/d2d/';
  for (let i = 0; i < pages && url; i++) {
    const j = JSON.parse(await text(url));
    rows.push(...parseD2d(j));
    url = https(j.Next || '');
  }
  return rows.sort((a, b) => b[2].localeCompare(a[2]));
}

/* ---- media.ccc.de: selecție pe câteva teme, ca rezervă pentru căutarea directă ---- */
export function parseCcc(j) {
  const rows = [];
  for (const e of j?.events || []) {
    const rank = r => (/mp4/.test(r.mime_type) ? 0 : 10) + (/sd/.test(r.folder || '') ? 0 : 1) + (String(r.language || '').startsWith(e.original_language || '') ? 0 : 3);
    const urls = (e.recordings || []).filter(r => /^video\//.test(r.mime_type || '') && https(r.recording_url || '')).sort((a, b) => rank(a) - rank(b)).slice(0, 3).map(r => https(r.recording_url));
    const title = plain(e.title, 160), page = https(e.frontend_link || '');
    if (!title || !urls.length || !page) continue;
    rows.push(['ccc', title, short(e.release_date || e.date, 10), Math.round(+e.duration || 0), urls, https(e.thumb_url || ''), page, 'licența: vezi pagina', '', plain((e.persons || []).join(', '), 200), plain(e.description)]);
  }
  return rows;
}
export async function ccc(topics = ['science', 'space', 'privacy', 'linux', 'climate', 'hardware']) {
  const seen = new Set(), rows = [];
  for (const q of topics) {
    try {
      const found = parseCcc(JSON.parse(await text('https://api.media.ccc.de/public/events/search?q=' + encodeURIComponent(q))));
      for (const r of found.sort((a, b) => b[2].localeCompare(a[2])).slice(0, 25)) if (!seen.has(r[6])) { seen.add(r[6]); rows.push(r); }
    } catch (e) { console.warn(`media.ccc.de (${q}):`, e.message); }
  }
  if (!rows.length) throw new Error('niciun rezultat');
  return rows.sort((a, b) => b[2].localeCompare(a[2]));
}

// o sursă căzută nu le oprește pe celelalte
export async function arhive(sources = {'Open Beelden': openBeelden, ESO: eso, 'media.ccc.de': ccc}) {
  const rows = [];
  for (const [name, load] of Object.entries(sources)) {
    try { const r = await load(); console.log(`arhive ${name}: ${r.length}`); rows.push(...r); }
    catch (e) { console.warn(`arhive ${name} indisponibil: ${e.message}`); }
  }
  return rows;
}
