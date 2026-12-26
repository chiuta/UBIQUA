// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Lista Free-TV/IPTV (github.com/Free-TV/IPTV): numai canale gratuite, oferite oficial. Se completează posturile din iptv-org.
import {isIP} from 'node:net';
import {okUrl, clean} from './lib.mjs';
export const FREETV = 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8';
// pagini care nu se pot reda direct și intermediari care redistribuie fluxurile altora
const SKIP = /(^|\.)(youtube\.com|youtu\.be|twitch\.tv|dailymotion\.com|facebook\.com|pluto\.tv|mjh\.nz|jmp2\.uk|mxnticek\.eu|mcquack\.net|tvpass\.org|moveonjoy\.com)$/i;
export const key = (name, cc) => cc + '|' + name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').replace(/(fhd|uhd|hd|sd)$/, '');
export function parse(text) {
  const out = [];
  let meta = null, needsHeaders = false;
  for (const line of text.split('\n').map(l => l.trim())) {
    if (line.startsWith('#EXTINF')) {
      const at = k => (line.match(new RegExp(`${k}="([^"]*)"`)) || [])[1] || '';
      const cc = at('tvg-country').toUpperCase().replace(/^UK$/, 'GB');
      meta = {name: clean(at('tvg-name') || line.split(',').pop()), cc: /^[A-Z]{2}$/.test(cc) ? cc : '', geo: line.includes('Ⓖ')};
      needsHeaders = false;
    } else if (line.startsWith('#EXTVLCOPT') || line.startsWith('#KODIPROP')) needsHeaders = true;
    else if (line && !line.startsWith('#')) {
      const u = okUrl(line);
      if (meta && u && meta.name && meta.cc && !needsHeaders) {
        const h = new URL(u).hostname;
        if (!isIP(h) && !SKIP.test(h)) out.push({...meta, url: u});
      }
      meta = null;
    }
  }
  return out;
}
// paginile oficiale în direct (YouTube, Twitch, Dailymotion), pentru posturile al căror flux nu pornește în browser
export function oficial(text) {
  const out = new Map();
  let k = '';
  for (const line of text.split('\n').map(l => l.trim())) {
    if (line.startsWith('#EXTINF')) {
      const at = a => (line.match(new RegExp(`${a}="([^"]*)"`)) || [])[1] || '';
      const cc = at('tvg-country').toUpperCase().replace(/^UK$/, 'GB'), name = clean(at('tvg-name') || line.split(',').pop());
      k = /^[A-Z]{2}$/.test(cc) && name ? key(name, cc) : '';
    } else if (line && !line.startsWith('#')) {
      if (k && !out.has(k) && /^https:\/\/(www\.)?(youtube\.com|youtu\.be|twitch\.tv|dailymotion\.com)\//i.test(line) && okUrl(line)) out.set(k, line);
      k = '';
    }
  }
  return out;
}
// rows: [nume, țară, categorii, adrese, limbi]; blocked: chei ale posturilor retrase la cererea deținătorilor
export function merge(rows, entries, blocked = new Set()) {
  const byKey = new Map(rows.map(r => [key(r[0], r[1]), r]));
  let added = 0, extended = 0;
  for (const e of entries) {
    const k = key(e.name, e.cc), row = byKey.get(k);
    if (blocked.has(k)) continue;
    if (row) {
      if (row[3].includes(e.url)) continue;
      // adresa din lista întreținută trece prima, în afară de cele limitate geografic
      row[3] = (e.geo ? [...row[3], e.url] : [e.url, ...row[3]]).slice(0, 12);
      extended++;
    } else {
      const n = [e.name, e.cc, [], [e.url], ''];
      rows.push(n);
      byKey.set(k, n);
      added++;
    }
  }
  console.log(`Free-TV: ${added} posturi noi, ${extended} completate`);
  return rows;
}
