// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
import {isIP, BlockList} from 'node:net';
import {lookup} from 'node:dns/promises';
export const UA = 'ubiqua-catalog-robot (+https://github.com/chiuta/UBIQUA)';
const priv = new BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) priv.addSubnet(a, n, 'ipv4');
for (const [a, n] of [['::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96], ['2002::', 16]]) priv.addSubnet(a, n, 'ipv6');
export const isPrivate = a => { const v = isIP(a); return !v || priv.check(a, v === 4 ? 'ipv4' : 'ipv6'); };
export const okUrl = u => {
  if (typeof u !== 'string' || !/^https?:\/\/[^\s"'<>\\`]+$/.test(u)) return '';
  try {
    const x = new URL(u), h = x.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
    // fără parole în adresă, nume locale sau adrese interne: robotul nu trebuie trimis în rețele interne
    if (x.username || x.password || /^(localhost|.*\.(localhost|local|internal|lan|home\.arpa))$/i.test(h) || (isIP(h) ? isPrivate(h) : !h.includes('.'))) return '';
    return u;
  } catch { return ''; }
};
// fiecare salt de redirecționare este verificat, inclusiv adresele la care se rezolvă numele
// termenul pentru răspuns începe după rezolvarea numelui, ca așteptarea în coadă să nu pară „flux mort”
const within = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('DNS prea lent')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
export async function safeFetch(url, {timeout = 15000, ...opts} = {}) {
  for (let hop = 0; hop < 5; hop++) {
    if (!okUrl(url)) throw new Error('adresă refuzată');
    const h = new URL(url).hostname.replace(/^\[|\]$/g, '');
    if (!isIP(h) && (await within(lookup(h, {all: true}), 20000)).some(a => isPrivate(a.address))) throw new Error('adresă internă refuzată');
    const r = await fetch(url, {...opts, redirect: 'manual', signal: AbortSignal.timeout(timeout)});
    if (r.status < 300 || r.status >= 400 || !r.headers.get('location')) return r;
    await r.body?.cancel();
    url = new URL(r.headers.get('location'), url).href;
  }
  throw new Error('prea multe redirecționări');
}
export async function limited(r, max) {
  const parts = []; let n = 0;
  for await (const c of r.body) { if ((n += c.length) > max) throw new Error('prea mare'); parts.push(c); }
  return Buffer.concat(parts);
}
export const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 80);
export const r4 = v => v == null || !Number.isFinite(+v) ? null : Math.round(+v * 1e4) / 1e4;
// erorile trecătoare (429, 5xx, conexiune întreruptă) se reîncearcă după 5, 20 și 45 s; un 404 sau un termen depășit, nu
export async function json(url, {tries = 4, wait = 5000} = {}) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, {headers: {'user-agent': UA}, signal: AbortSignal.timeout(300000)});
      if (r.ok) return await r.json();
      await r.body?.cancel();
      throw Object.assign(new Error(`${url}: ${r.status}`), {final: r.status !== 429 && r.status < 500});
    } catch (e) {
      if (e.final || e.name === 'TimeoutError' || i >= tries) throw e;
      console.warn(`${url}: ${e.message.replace(url + ': ', '')}; reîncerc (${i + 1}/${tries})`);
      await new Promise(ok => setTimeout(ok, wait * i * i));
    }
  }
}
export function community(list) {
  const out = [], bad = [];
  for (const [n, c] of list.entries()) {
    if (!c || typeof c !== 'object') { bad.push(n); continue; }
    const media = okUrl(c.stream) || okUrl(c.img), page = okUrl(c.page);
    if (!clean(c.name) || !Number.isFinite(c.lat) || !Number.isFinite(c.lon) || Math.abs(c.lat) > 90 || Math.abs(c.lon) > 180 || !/^[A-Z]{2}$/.test(c.country || '') || !(media || page)) { bad.push(n); continue; }
    out.push([clean(c.name), r4(c.lat), r4(c.lon), c.country, 'other', 'Comunitate', page, okUrl(c.stream) ? 'h' : media ? 'i' : '', media]);
  }
  return {out, bad};
}
export function notes(list) {
  const out = [], bad = [];
  for (const [i, n] of list.entries()) {
    const ok = n && typeof n.place === 'string' && typeof n.text === 'string' && n.text.trim().length >= 10 && n.text.length <= 400 && /^\d{4}-\d\d-\d\d$/.test(n.date || '') && Number.isFinite(n.lat) && Number.isFinite(n.lon) && Math.abs(n.lat) <= 90 && Math.abs(n.lon) <= 180;
    if (ok) out.push({place: clean(n.place), lat: r4(n.lat), lon: r4(n.lon), text: n.text.replace(/\s+/g, ' ').trim(), date: n.date}); else bad.push(i);
  }
  return {out, bad};
}
