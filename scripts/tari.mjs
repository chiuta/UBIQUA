// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Deduce țara unde lipsește. Camere: din coordonate. Radio: coordonate, domeniul site-ului, regiune, limbă, nume.
// Pentru radio rezultatul este o deducție, nu un fapt declarat de post.
// Folosire din alt limbaj: node scripts/tari.mjs cams|radio <intrare.json> <ieșire.json>
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {iso1A2Code} from '@rapideditor/country-coder';

const CITIES = JSON.parse(readFileSync(new URL('./orase.json', import.meta.url), 'utf8'));
const valid = c => /^[A-Z]{2}$/.test(c || '');
const names = new Intl.DisplayNames(['en'], {type: 'region', fallback: 'none'});
const isCountry = c => valid(c) && !['EU', 'EZ', 'UN', 'QO', 'ZZ', 'XA', 'XB', 'SU'].includes(c) && !!names.of(c);
const norm = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function fromPoint(lat, lon) {
  if (lat == null || lon == null || !Number.isFinite(+lat) || !Number.isFinite(+lon) || (!+lat && !+lon) || Math.abs(+lat) > 90 || Math.abs(+lon) > 180) return '';
  // „territory” păstrează codurile proprii (Hong Kong, Puerto Rico, Réunion etc.)
  const c = iso1A2Code([+lon, +lat], {level: 'territory'}) || '';
  // Crimeea este Ucraina (România și UE nu recunosc anexarea), chiar dacă biblioteca spune altceva
  if (c === 'RU' && +lat > 44.3 && +lat < 46.3 && +lon > 32.4 && +lon < 36.65) return 'UA';
  return isCountry(c) ? c : '';
}

const km = (a, b, c, d) => {
  const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(x)));
};
// camere: rânduri [nume, lat, lon, țară, …]; completează pe loc și întoarce câte a rezolvat
export function camCountries(rows) {
  const grid = new Map(), key = (i, j) => i + ',' + j;
  for (const c of rows) if (isCountry(c[3])) (grid.get(key(Math.floor(c[1] / 2), Math.floor(c[2] / 2))) || grid.set(key(Math.floor(c[1] / 2), Math.floor(c[2] / 2)), []).get(key(Math.floor(c[1] / 2), Math.floor(c[2] / 2)))).push(c);
  const near = (la, lo) => {
    let best = '', bd = 200;
    for (let i = -1; i <= 1; i++) for (let j = -2; j <= 2; j++) for (const c of grid.get(key(Math.floor(la / 2) + i, Math.floor(lo / 2) + j)) || []) {
      const d = km(la, lo, c[1], c[2]);
      if (d < bd) { bd = d; best = c[3]; }
    }
    for (const [cc, , a, b] of CITIES) { const d = km(la, lo, a, b); if (d < bd) { bd = d; best = cc; } }
    return best;
  };
  let n = 0;
  const found = [];
  for (const c of rows) if (!isCountry(c[3])) {
    const cc = fromPoint(c[1], c[2]) || near(c[1], c[2]);
    found.push([c, cc]);
  }
  // completăm după căutare, ca presupunerile să nu devină reper pentru alte presupuneri
  for (const [c, cc] of found) { c[3] = cc; if (cc) n++; }
  return n;
}

// domenii de țară folosite de oricine, deci care nu spun nimic despre post
const GENERIC = new Set('ac ad ai am cc cf co dj fm ga gg gq im io la li ly me ml ms nu pw sc sh st su tk to tv ws'.split(' '));
// directoare de posturi și găzduiri: domeniul lor nu spune de unde e postul
const DIRECTORY = /(^|\.)(radio\.(de|net|fr|es|it|pt|at|dk|se|pl)|blogspot\.[a-z.]+|wordpress\.com|wixsite\.com|weebly\.com|jimdo(free|site)?\.com|facebook\.com|instagram\.com|youtube\.com|wikipedia\.org|tunein\.com|onlineradiobox\.com|mytuner-radio\.com|radio-browser\.info|linktr\.ee|sites\.google\.com)$/i;
const PLATFORM = {'laut.fm': 'DE'};
const host = u => { try { return new URL(u).hostname.toLowerCase().replace(/\.$/, ''); } catch { return ''; } };
export function fromHost(u) {
  const h = host(u);
  if (!h || DIRECTORY.test(h) || /^[\d.]+$|^\[/.test(h)) return '';
  const p = h.split('.'), t = p.at(-1);
  if (t === 'co' && ['com', 'net', 'org', 'edu', 'gov'].includes(p.at(-2))) return 'CO';
  if (t === 'uk') return 'GB';
  return !GENERIC.has(t) && t.length === 2 && isCountry(t.toUpperCase()) ? t.toUpperCase() : '';
}
const platform = u => { const h = host(u); return Object.entries(PLATFORM).find(([d]) => h === d || h.endsWith('.' + d))?.[1] || ''; };

// numai limbile legate clar de o țară (sau la care o țară domină de departe)
export const LANG = {romanian: 'RO', hungarian: 'HU', polish: 'PL', czech: 'CZ', slovak: 'SK', slovenian: 'SI', croatian: 'HR', serbian: 'RS', bosnian: 'BA', macedonian: 'MK', albanian: 'AL', bulgarian: 'BG', greek: 'GR', turkish: 'TR', ukrainian: 'UA', russian: 'RU', german: 'DE', french: 'FR', italian: 'IT', dutch: 'NL', danish: 'DK', norwegian: 'NO', swedish: 'SE', finnish: 'FI', estonian: 'EE', latvian: 'LV', lithuanian: 'LT', icelandic: 'IS', japanese: 'JP', korean: 'KR', thai: 'TH', vietnamese: 'VN', indonesian: 'ID', tagalog: 'PH', filipino: 'PH', hebrew: 'IL', georgian: 'GE', armenian: 'AM', azerbaijani: 'AZ', kazakh: 'KZ', mongolian: 'MN', khmer: 'KH', burmese: 'MM', lao: 'LA', nepali: 'NP', sinhala: 'LK', amharic: 'ET', maltese: 'MT', luxembourgish: 'LU', catalan: 'ES'};

// nume de țări în mai multe limbi, apoi regiuni și orașe mari
const countryNames = new Map();
const CODES = [];
for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) { const c = String.fromCharCode(a, b); if (isCountry(c)) CODES.push(c); }
for (const l of ['en', 'ro', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'ru']) {
  const d = new Intl.DisplayNames([l], {type: 'region', fallback: 'none'});
  for (const c of CODES) { const n = norm(d.of(c)); if (n && !countryNames.has(n)) countryNames.set(n, c); }
}
const REGIONS = new Map();
const region = (cc, list) => { for (const n of list.split(';')) REGIONS.set(norm(n), cc); };
region('US', 'Alabama;Alaska;Arizona;Arkansas;California;Colorado;Connecticut;Delaware;Florida;Hawaii;Idaho;Illinois;Indiana;Iowa;Kansas;Kentucky;Louisiana;Maine;Maryland;Massachusetts;Michigan;Minnesota;Mississippi;Missouri;Montana;Nebraska;Nevada;New Hampshire;New Jersey;New Mexico;New York;North Carolina;North Dakota;Ohio;Oklahoma;Oregon;Pennsylvania;Rhode Island;South Carolina;South Dakota;Tennessee;Texas;Utah;Vermont;Virginia;Washington;West Virginia;Wisconsin;Wyoming');
region('CA', 'Ontario;Quebec;British Columbia;Alberta;Manitoba;Saskatchewan;Nova Scotia;New Brunswick;Newfoundland');
region('DE', 'Bayern;Bavaria;Baden-Württemberg;Berlin;Brandenburg;Bremen;Hamburg;Hessen;Niedersachsen;Nordrhein-Westfalen;NRW;Rheinland-Pfalz;Saarland;Sachsen;Sachsen-Anhalt;Schleswig-Holstein;Thüringen');
region('AU', 'New South Wales;Queensland;Tasmania;Western Australia;South Australia');
const cityNames = new Map();
for (const [cc, name, , , alt] of CITIES) for (const n of [name, ...String(alt || '').split('/')]) {
  const k = norm(n);
  // indicativele posturilor (scrise cu majuscule) nu sunt nume de oraș
  if (k.length >= 4 && n !== n.toUpperCase() && !cityNames.has(k)) cityNames.set(k, cc);
}
function fromState(state) {
  const parts = String(state || '').split(/[,;/|()-]+/).map(norm).filter(Boolean);
  for (const p of [...parts, norm(state)]) { const c = countryNames.get(p) || REGIONS.get(p) || cityNames.get(p); if (c) return c; }
  return '';
}
function fromName(name) {
  const w = norm(name).split(' ');
  for (let len = 3; len >= 1; len--) for (let i = 0; i + len <= w.length; i++) {
    const p = w.slice(i, i + len).join(' ');
    if (p.length < 6) continue;
    const c = countryNames.get(p) || cityNames.get(p);
    if (c) return c;
  }
  return '';
}

export function stationCountry(s) {
  if (isCountry(s.countrycode)) return s.countrycode;
  const lang = String(s.language || '').split(',')[0].trim().toLowerCase();
  return fromPoint(s.geo_lat, s.geo_long) || fromHost(s.homepage) || fromState(s.state) || (host(s.homepage) ? '' : fromHost(s.url_resolved)) ||
    platform(s.homepage) || platform(s.url_resolved) || (Object.hasOwn(LANG, lang) ? LANG[lang] : '') || fromName(s.name);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [kind, input, output] = process.argv.slice(2);
  const data = JSON.parse(readFileSync(input, 'utf8'));
  if (kind === 'cams') { const n = camCountries(data); console.error(`țări deduse la camere: ${n}`); writeFileSync(output, JSON.stringify(data.map(c => c[3]))); }
  else if (kind === 'radio') {
    const map = {};
    for (const s of data) if (!isCountry(s.countrycode)) { const c = stationCountry(s); if (c) map[s.url_resolved] = c; }
    console.error(`țări deduse la radio: ${Object.keys(map).length}`);
    writeFileSync(output, JSON.stringify(map));
  } else process.exit(2);
}
