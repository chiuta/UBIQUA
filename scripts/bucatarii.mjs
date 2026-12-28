// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Restaurantele cu bucătărie declarată din jurul Bucureștiului (© contribuitorii OpenStreetMap, ODbL), pregătite
// o dată pe zi, ca pagina de țară să nu depindă de un server Overpass aglomerat în clipa deschiderii.
import {readFileSync, writeFileSync} from 'node:fs';
import {safeFetch, limited, UA} from './lib.mjs';

// QLever (Universitatea din Freiburg) servește datele OpenStreetMap ca bază de date deschisă
const K = {cuisine: 'cuisine', name: 'name', phone: 'phone', tel: 'contact%3Aphone', website: 'website', street: 'addr%3Astreet', nr: 'addr%3Ahousenumber', hours: 'opening_hours'};
const Q = 'PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:> PREFIX geo: <http://www.opengis.net/ont/geosparql#> PREFIX geof: <http://www.opengis.net/def/function/geosparql/> ' +
  'SELECT ?e ?g ' + Object.keys(K).map(k => '?' + k).join(' ') + ' WHERE { ?e osmkey:cuisine ?cuisine ; osmkey:name ?name ; osmkey:amenity ?a ; geo:hasGeometry/geo:asWKT ?g ' +
  'FILTER(geof:distance(?g, "POINT(26.1025 44.4268)"^^geo:wktLiteral) <= 25) ' +
  Object.entries(K).slice(2).map(([v, k]) => `OPTIONAL { ?e osmkey:${k} ?${v} }`).join(' ') + ' }';
const OUT = {name: 'name', cuisine: 'cuisine', phone: 'phone', tel: 'contact:phone', website: 'website', street: 'addr:street', nr: 'addr:housenumber', hours: 'opening_hours'};

async function proaspat() {
  try {
    const r = await safeFetch('https://qlever.dev/api/osm-planet?query=' + encodeURIComponent(Q), {headers: {'user-agent': UA, accept: 'application/sparql-results+json'}, timeout: 120000});
    if (!r.ok) throw new Error(r.status);
    const rows = JSON.parse((await limited(r, 2e7)).toString('utf8')).results.bindings, seen = new Set(), out = [];
    for (const x of rows) {
      // puncte și contururi: ajunge prima pereche de coordonate
      const m = /(-?\d+\.\d+) (-?\d+\.\d+)/.exec(x.g?.value || '');
      if (!m || seen.has(x.e.value)) continue;
      seen.add(x.e.value);
      out.push([+(+m[2]).toFixed(5), +(+m[1]).toFixed(5), Object.fromEntries(Object.entries(OUT).filter(([v]) => x[v]).map(([v, k]) => [k, String(x[v].value).slice(0, 120)]))]);
    }
    if (out.length > 100) return out;
  } catch (e) { console.warn('restaurante indisponibile:', e.message); }
  return null;
}
// dacă niciun server nu răspunde: ultima listă publicată, apoi copia din depozit
export async function bucatarii(out, seed) {
  let l = await proaspat();
  if (!l) try { l = await (await fetch('https://ubiqua.fediverse.ro/catalog/bucatarii.json', {signal: AbortSignal.timeout(30000)})).json(); } catch { /* nepublicată încă */ }
  if (!Array.isArray(l) || !l.length) l = JSON.parse(readFileSync(seed, 'utf8'));
  writeFileSync(out, JSON.stringify(l));
  return l.length;
}
