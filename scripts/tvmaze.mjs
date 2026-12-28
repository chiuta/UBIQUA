// Grila din TVmaze (https://www.tvmaze.com/api, CC BY-SA 4.0): un singur apel, redus la canalele din catalog, 48 de ore.
import {mkdirSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {safeFetch, limited, UA} from './lib.mjs';
import {epgKey} from './epg.mjs';

export async function tvmaze(tv, dir) {
  const r = await safeFetch('https://api.tvmaze.com/schedule/full', {headers: {'user-agent': UA}, timeout: 120000});
  if (!r.ok) throw new Error(r.status);
  const all = JSON.parse((await limited(r, 9e7)).toString('utf8'));
  const want = new Map();
  for (const row of tv) { const cc = row[1] === 'MD' ? 'RO' : row[1]; if (/^[A-Z]{2}$/.test(cc)) (want.get(cc) || want.set(cc, new Set()).get(cc)).add(epgKey(row[0])); }
  const now = Date.now(), from = now - 6 * 36e5, to = now + 48 * 36e5, out = {};
  for (const e of all) {
    const n = e._embedded?.show?.network, cc = n?.country?.code, a = Date.parse(e.airstamp), d = e.runtime;
    if (!cc || !d || !(a < to && a + d * 6e4 > from) || !want.has(cc)) continue;
    const k0 = epgKey(n.name), k = [k0, k0 + 'tv', k0.replace(/^tv|tv$/g, '')].find(x => want.get(cc).has(x));
    if (!k) continue;
    const show = e._embedded.show, title = [show.name, e.name && !/^(Episode \d+|\d{4}-\d\d-\d\d)$/.test(e.name) && e.name].filter(Boolean).join(' – ').slice(0, 90);
    ((out[cc] ??= {})[k] ??= []).push([Math.round(a / 6e4), d, title, String(show.type || '').slice(0, 30)]);
  }
  mkdirSync(dir, {recursive: true});
  for (const [cc, g] of Object.entries(out)) {
    for (const l of Object.values(g)) l.sort((a, b) => a[0] - b[0]);
    writeFileSync(`${dir}/${cc}.json.gz`, gzipSync(JSON.stringify(g), {level: 9}));
  }
  writeFileSync(`${dir}/index.json`, JSON.stringify(Object.keys(out).sort()));
  console.log(`grila TVmaze: ${Object.values(out).reduce((s, g) => s + Object.keys(g).length, 0)} canale, ${Object.keys(out).length} țări`);
  return out;
}
