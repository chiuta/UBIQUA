// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Titlurile din fluxurile RSS/Atom ale listei implicite Pétrolette (scripts/fluxuri.json).
// Se publică numai titlul, legătura și data (plus sunetul la podcasturi). Imagini doar unde licența permite (NASA, xkcd).
// Folosire: node scripts/fluxuri.mjs <fișier.json>
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {okUrl, safeFetch, limited, UA} from './lib.mjs';

const ENT = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', laquo: '«', raquo: '»', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç'};
export const decode = s => String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (all, e) => {
  if (e[0] !== '#') return ENT[e] ?? ENT[e.toLowerCase()] ?? all;
  const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
});
const uncdata = s => String(s ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
// titlurile pot veni dublu codate (&amp;#8217;) și cu etichete HTML
export const text = (s, n = 200) => decode(decode(uncdata(s)).replace(/<[^>]*>/g, ' ')).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// Legea 69/2022: din publicațiile de presă se pot reda fără licență doar fragmente foarte scurte (cel mult 120 de caractere)
export const scurt = (s, n = 120) => {
  if (s.length <= n) return s;
  const t = s.slice(0, n - 1).replace(/[\uD800-\uDBFF]$/, ''), k = t.lastIndexOf(' ');
  return (k > n / 2 ? t.slice(0, k) : t).replace(/[\s,;:–—-]+$/, '') + '…';
};
// un text gol nu trebuie să devină adresa fluxului
const link = (u, base) => { const v = decode(uncdata(u)).trim(); if (!v) return ''; try { return okUrl(new URL(v, base).href); } catch { return ''; } };
const tag = (s, name) => new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(s)?.[1];
const attrs = t => Object.fromEntries([...t.matchAll(/([a-z:_-]+)\s*=\s*("([^"]*)"|'([^']*)')/gi)].map(m => [m[1].toLowerCase(), decode(m[3] ?? m[4])]));
const tags = (s, name) => [...s.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(m => attrs(m[0]));
const IMG_OK = /(^|\.)(nasa\.gov|xkcd\.com)$/i;
const host = u => { try { return new URL(u).hostname; } catch { return ''; } };

export function parseFeed(xml, base, max = 10) {
  const blocks = [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)].map(m => m[2]);
  // adresa site-ului stă în antet, înainte de primul articol
  const head = xml.slice(0, Math.max(0, xml.search(/<(item|entry)[\s>]/i)) || 4000);
  const atomSite = tags(head, 'link').find(a => a.href && (!a.rel || a.rel === 'alternate'));
  const site = link(atomSite?.href || tag(head, 'link') || '', base);
  const items = [];
  for (const b of blocks) {
    if (items.length >= max) break;
    const title = scurt(text(tag(b, 'title')));
    const atom = tags(b, 'link').filter(a => a.href);
    const guid = tag(b, 'guid');
    const enc = [...tags(b, 'enclosure'), ...atom.filter(a => a.rel === 'enclosure').map(a => ({url: a.href, type: a.type}))];
    const audio = link(enc.find(a => /^audio\//i.test(a.type || ''))?.url || '', base);
    // unele podcasturi nu au pagină pentru episod: rămâne legătura spre sunet
    const url = link(atom.find(a => !a.rel || a.rel === 'alternate')?.href || tag(b, 'link') || (/^\s*(<!\[CDATA\[)?\s*https?:/.test(guid || '') ? guid : '') || atom.find(a => !/^(enclosure|replies|self|edit)$/.test(a.rel || ''))?.href || '', base) || audio;
    if (!title || !url) continue;
    const when = Date.parse(text(tag(b, 'pubDate') || tag(b, 'dc:date') || tag(b, 'published') || tag(b, 'updated') || '', 60));
    let img = '';
    if (IMG_OK.test(host(url)) || IMG_OK.test(host(base))) {
      const cand = [...tags(b, 'media:thumbnail'), ...tags(b, 'media:content'), ...enc.filter(a => /^image\//i.test(a.type || ''))].map(a => a.url).concat(tags(decode(uncdata(tag(b, 'description') || tag(b, 'content:encoded') || tag(b, 'summary') || tag(b, 'content') || '')), 'img').map(a => a.src)).find(u => u && IMG_OK.test(host(link(u, base))));
      img = cand ? link(cand, base).replace(/^http:/, 'https:') : '';
    }
    items.push([title, url, Number.isFinite(when) ? Math.round(when / 1000) : 0, audio, img]);
  }
  return {site, items};
}

async function body(url) {
  const r = await safeFetch(url, {headers: {'user-agent': UA, accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5'}, timeout: 30000});
  if (!r.ok) throw new Error(String(r.status));
  const buf = await limited(r, 8e6);
  const enc = /encoding=["']([\w-]+)["']/i.exec(buf.subarray(0, 200).toString('latin1'))?.[1] || /charset=["']?([\w-]+)/i.exec(r.headers.get('content-type') || '')?.[1] || 'utf-8';
  try { return new TextDecoder(enc).decode(buf); } catch { return new TextDecoder().decode(buf); }
}

export async function fluxuri(out, {list = JSON.parse(readFileSync(new URL('./fluxuri.json', import.meta.url), 'utf8')).fluxuri, load = body, parallel = 10} = {}) {
  const res = new Array(list.length);
  let next = 0;
  await Promise.all(Array.from({length: parallel}, async () => {
    while (next < list.length) {
      const i = next++, [cat, name, url] = list[i];
      try {
        const p = parseFeed(await load(url), url);
        if (!p.items.length) throw new Error('fără articole');
        res[i] = [cat, name, url, p.site, 1, p.items];
      } catch (e) {
        res[i] = [cat, name, url, '', 0, []];
        console.warn(`flux ${url}: ${String(e?.message || e).slice(0, 80)}`);
      }
    }
  }));
  const ok = res.filter(x => x[4]).length;
  console.log(`fluxuri: ${ok}/${res.length}`);
  // dacă aproape nimic nu răspunde (rețea căzută), nu înlocuim datele bune cu unele goale
  if (ok < res.length / 4) throw new Error('prea puține fluxuri au răspuns');
  mkdirSync(dirname(out), {recursive: true});
  // text simplu: serverul îl comprimă la trimitere și îl pot citi și televizoarele vechi
  writeFileSync(out, JSON.stringify({t: Math.round(Date.now() / 1000), f: res}));
  return ok;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await fluxuri(process.argv[2] || 'out/fluxuri.json');
