// Construiește catalogul zilnic în public/catalog/ și arhiva în archive/.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync, existsSync, cpSync, rmSync} from 'node:fs';
import {gzipSync, gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {epg} from './epg.mjs';
import {tvmaze} from './tvmaze.mjs';
import {arhive} from './arhive.mjs';
import * as freetv from './freetv.mjs';
import {camCountries, stationCountry} from './tari.mjs';
import {interzis} from './interzise.mjs';
import {curata, curataRadio, curataCams, verifica, retras} from './surse.mjs';
import {camere, uneste} from './camere.mjs';
import {oficiale, adreseTv} from './oficiale.mjs';
import {youtube} from './youtube.mjs';
import {bucatarii} from './bucatarii.mjs';
import {inregistrari} from './inregistrari.mjs';
import {json, okUrl, clean, r4, community, notes, UA, safeFetch, limited} from './lib.mjs';
const read = (f, d) => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d;
const LIMIT = +(process.env.CHECK_LIMIT || 45000);
const today = new Date().toISOString().slice(0, 10);
const RETRASE = read('community/retrase.json', {});

async function cams() {
  const d = await json('https://raw.githubusercontent.com/jaydenbarnescs-tech/open-webcam-atlas/main/data/cameras.json'), out = [];
  for (const c of Array.isArray(d) ? d : d.cameras) {
    if (c.src === 'Windy Webcams') continue;
    for (const f of ['url', 'embed', 'stream', 'video', 'img']) if (typeof c[f] === 'string') c[f] = c[f].replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    let k = '', m = '';
    if (c.stream) [k, m] = ['h', okUrl(c.stream)];
    else if (c.video) [k, m] = ['v', okUrl(c.video)];
    else if (/^https:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\//.test(c.embed || '')) [k, m] = ['y', okUrl(c.embed)];
    else if (c.img && /\.(jpe?g|png)(\?|$)|\/map\/Cctv\//i.test(c.img)) [k, m] = ['i', okUrl(c.img)];
    const page = okUrl(c.url) || okUrl(c.embed);
    if ((page || m) && r4(c.lat) != null && r4(c.lon) != null) out.push([clean(c.name), r4(c.lat), r4(c.lon), c.country || '', c.cat, c.src, page, m ? k : '', m]);
  }
  // camerele din date deschise oficiale (scripts/camere.mjs): o sursă care nu răspunde lipsește azi, restul rămân
  const toate = uneste(out, await camere());
  camCountries(toate); // țara lipsă se deduce din coordonate
  return curataCams(toate.concat(community(read('community/cameras.json', [])).out)).filter(r => !retras([r[6], r[8]].filter(Boolean), r[3] + '|' + r[0], RETRASE));
}
async function tv() {
  const [ch, st, bl, feeds, cities] = await Promise.all(['channels', 'streams', 'blocklist', 'feeds', 'cities'].map(n => json(`https://iptv-org.github.io/api/${n}.json`)));
  const blocked = new Set(bl.map(x => x.channel)), urls = {}, lg = {};
  for (const f of feeds) if (f.languages?.length && (f.is_main || !lg[f.channel])) lg[f.channel] = f.languages.slice(0, 3).join(',');
  for (const s of st) if (s.channel && okUrl(s.url) && !s.referrer && !s.user_agent) (urls[s.channel] ??= []).push(s.url);
  // SUA: fiecare post local (feed) apare separat, nu doar patru adrese pentru toată rețeaua
  const HOU = /Houston|\b(KTRK|KRIV|KHOU|KPRC|KIAH|KUHT|KTXH|KXLN|KTMD)\b/, area = new Map(feeds.map(f => [f.channel + '@' + f.id, f]));
  // orașul declarat al fiecărui post local, ca etichetă „@Oraș”
  const cn = new Map(cities.map(x => [x.code, x.name])), byFeed = new Map();
  for (const s of st) (byFeed.get(s.channel) || byFeed.set(s.channel, new Set()).get(s.channel)).add(s.feed || '');
  const tags = (id, fids) => [...new Set([...fids].flatMap(f => { const a = area.get(id + '@' + f)?.broadcast_area || []; return a.length <= 3 ? a.filter(x => x.startsWith('ct/')).map(x => cn.get(x.slice(3))).filter(Boolean).map(x => '@' + x) : []; }))].sort().slice(0, 3);
  const rows = [];
  for (const c of ch) {
    if (c.is_nsfw || c.closed || blocked.has(c.id) || c.categories.includes('xxx') || !urls[c.id]) continue;
    const cc = c.country === 'UK' ? 'GB' : c.country;
    if (cc !== 'US') { rows.push([c.name, cc, [...c.categories, ...tags(c.id, byFeed.get(c.id) || [])], urls[c.id].slice(0, 12), lg[c.id] || '']); continue; }
    const g = new Map();
    for (const s of st) if (s.channel === c.id && okUrl(s.url) && !s.referrer && !s.user_agent) (g.get(s.feed || '') || g.set(s.feed || '', []).get(s.feed || '')).push(s);
    for (const [id, l] of g) {
      const f = area.get(c.id + '@' + id); let name = !f || f.is_main || g.size === 1 ? c.name : clean(l[0].title) || c.name, cats = c.categories;
      if (HOU.test(name + ' ' + l[0].title) || String(f?.broadcast_area) === 'ct/USHOU') { cats = [...cats, 'Houston']; if (!name.includes('Houston')) name += ' · Houston'; }
      rows.push([name, cc, [...cats, ...tags(c.id, [id])], l.map(s => s.url).slice(0, 12), lg[c.id] || '']);
    }
  }
  let lista = '';
  try {
    const r = await safeFetch(freetv.FREETV, {headers: {'user-agent': UA}, timeout: 60000});
    if (!r.ok) throw new Error(r.status);
    const gone = new Set(ch.filter(c => blocked.has(c.id)).map(c => freetv.key(c.name, c.country === 'UK' ? 'GB' : c.country)));
    lista = (await limited(r, 2e7)).toString('utf8');
    freetv.merge(rows, freetv.parse(lista), gone);
  } catch (e) { console.warn('lista Free-TV indisponibilă:', e.message); }
  rows.sort((a, b) => a[0].localeCompare(b[0]));
  // fluxuri oficiale verificate manual, puse primele; restul rămân ca rezervă
  for (const x of read('community/tv.json', [])) {
    const row = rows.find(r => r[0] === x.name && r[1] === x.country);
    if (row && okUrl(x.url)) row[3] = [x.url, ...row[3].filter(u => u !== x.url)].slice(0, 12);
  }
  // a șasea coloană: pagina oficială (live pe YouTube/Twitch/Dailymotion, altfel site-ul postului)
  const live = freetv.oficial(lista), site = new Map(ch.filter(c => okUrl(c.website)).map(c => [freetv.key(c.name, c.country === 'UK' ? 'GB' : c.country), c.website]));
  for (const r of rows) { const k = freetv.key(r[0], r[1]), w = live.get(k) || site.get(k) || ''; r[5] = w.length <= 200 ? w : ''; }
  // posturi cu flux oficial verificat: marcate sau adăugate (după pagina oficială, ca să nu fie suprascrisă)
  const ofc = read('community/oficiale.json', []);
  oficiale(rows, [], ofc);
  // interdicția UE, apoi numai fluxurile dovedit oficiale (restul posturilor rămân doar cu pagina), apoi retragerile
  const lista2 = new Set(freetv.parse(lista).map(e => e.url).concat(read('community/tv.json', []).map(x => x.url), adreseTv(ofc)));
  const pagini = new Map(ch.filter(c => okUrl(c.website)).map(c => [freetv.key(c.name, c.country === 'UK' ? 'GB' : c.country), c.website]));
  const gata = curata(verifica(rows.filter(r => !interzis(r[0], r[1], r[3])), r => pagini.get(freetv.key(r[0], r[1])), lista2)).filter(r => !retras(r[3].concat(r[5] || []), r[1] + '|' + r[0], RETRASE));
  youtube(gata, [...read('community/youtube.json', []), ...read('community/youtube-site.json', []).map(x => [...x, 0]), ...read('community/youtube-motorsport.json', [])], (u, k) => retras(u, k, RETRASE));
  return gata.sort((a, b) => a[0].toLowerCase() < b[0].toLowerCase() ? -1 : a[0].toLowerCase() > b[0].toLowerCase() ? 1 : 0);
}
async function radio() {
  let d;
  for (const h of ['all', 'de1', 'de2', 'fi1']) try { d = await json(`https://${h}.api.radio-browser.info/json/stations?hidebroken=true&limit=200000&order=clickcount&reverse=true`, {tries: 2}); break; } catch {}
  if (!d) throw new Error('radio indisponibil');
  const seen = new Set(), out = [];
  for (const s of d) {
    const u = okUrl(s.url_resolved);
    if (!u || seen.has(u) || !clean(s.name)) continue;
    seen.add(u);
    out.push([clean(s.name), u, stationCountry(s), r4(s.geo_lat), r4(s.geo_long), String(s.tags || '').split(',').slice(0, 3).join(',').slice(0, 50), s.hls, String(s.language || '').split(',')[0].trim().toLowerCase().slice(0, 30)]);
  }
  oficiale([], out, read('community/oficiale.json', []));
  return curataRadio(out.filter(r => !interzis(r[0], r[2], [r[1]]))).filter(r => !retras([r[1]], r[2] + '|' + r[0], RETRASE)); // interdicția UE și retragerile
}
const urlOf = {cams: r => r[8], tv: r => r[3][0], radio: r => r[1]};

async function alive(url) {
  try {
    const r = await safeFetch(url, {headers: {'user-agent': UA, range: 'bytes=0-1023'}, timeout: 10000});
    await r.body?.cancel();
    // 401/403/429 pot însemna blocarea robotului, nu un flux mort
    return r.ok || [401, 403, 429].includes(r.status);
  } catch { return false; }
}
async function health(data) {
  const h = read('state/health.json', {cursor: 0, fails: {}});
  const all = Object.keys(urlOf).flatMap(k => data[k].map(urlOf[k]).filter(Boolean));
  const n = Math.min(LIMIT, all.length);
  const slice = Array.from({length: n}, (_, i) => all[(h.cursor + i) % all.length]);
  const retry = Object.keys(h.fails);
  // pop() ia de la coadă: întâi reluările, apoi felia de azi, în ordine
  const again = new Set(retry), fresh = [...new Set(slice)].filter(u => !again.has(u)), queue = [...fresh.slice().reverse(), ...retry];
  let freshDone = 0, freshDead = 0;
  let dead = 0;
  const deadline = Date.now() + 60000 * +(process.env.CHECK_MINUTES || 33);
  const before = {...h.fails};
  await Promise.all(Array.from({length: 80}, async () => {
    for (let u; Date.now() < deadline && (u = queue.pop());) {
      const ok = !okUrl(u) || await alive(u);
      if (!again.has(u)) { freshDone++; if (!ok) freshDead++; }
      if (ok) delete h.fails[u];
      else { h.fails[u] = (h.fails[u] || 0) + 1; dead++; }
    }
  }));
  // dacă aproape tot „moare” deodată, problema e rețeaua robotului, nu camerele
  const left = queue.length, freshLeft = fresh.length - freshDone;
  if (left) console.warn(`buget de timp atins: ${left} rămân pentru data viitoare`);
  if (freshDone > 100 && freshDead > freshDone * .7) { console.warn('prea multe eșecuri: rezultatul verificării este ignorat'); h.fails = before; }
  const current = new Set(all);
  for (const u of Object.keys(h.fails)) if (!current.has(u)) delete h.fails[u];
  // ce nu a încăput în buget se reia data viitoare
  h.cursor = all.length ? (h.cursor + n - Math.max(0, freshLeft)) % all.length : 0;
  console.log(`verificate ${n} + ${retry.length} reluări; ${dead} fără răspuns`);
  return h;
}

const data = {};
for (const [k, f] of Object.entries({cams, tv, radio})) data[k] = await f();
const h = await health(data);
mkdirSync('public/catalog', {recursive: true}); mkdirSync('state', {recursive: true}); mkdirSync('archive', {recursive: true});
const prev = read('state/seen.json', null), seen = {}, manifest = {date: today, counts: {}, hidden: {}, added: {}};
for (const [k, rows] of Object.entries(data)) {
  if (rows.length < (prev?.[k]?.length || 0) * .5) throw new Error(`${k}: sursa a întors sub jumătate din intrări; nu public`);
  const live = rows.flatMap(r => {
    if (!(h.fails[urlOf[k](r)] >= 3)) return [r];
    // un post TV cu altă adresă sau cu pagină oficială rămâne în listă
    if (k !== 'tv') return [];
    const rest = r[3].slice(1).filter(u => !(h.fails[u] >= 3));
    return rest.length || r[5] ? [[r[0], r[1], r[2], rest, ...r.slice(4)]] : [];
  });
  // posturile rămase fără flux după verificare primesc și ele canalul YouTube oficial
  if (k === 'tv') youtube(live, [...read('community/youtube.json', []), ...read('community/youtube-site.json', [])].map(x => [x[0], x[1], x[2], 0]), (u, i) => retras(u, i, RETRASE));
  manifest.counts[k] = live.length;
  manifest.hidden[k] = rows.length - live.length;
  seen[k] = rows.map(r => r[0]).sort();
  const old = new Set(prev?.[k] || seen[k]);
  manifest.added[k] = [...new Set(seen[k].filter(n => !old.has(n)))].slice(0, 200);
  writeFileSync(`public/catalog/${k}.json.gz`, gzipSync(JSON.stringify(live), {level: 9}));
}
// grila: TVmaze (CC BY-SA 4.0), completată cu ghiduri TV terțe (decizia autorului); oprire și eliminări în community/epg.json
{
  const cfg = read('community/epg.json', {terti: false, blocat: []}), dir = 'public/catalog/epg';
  rmSync(dir, {recursive: true, force: true});
  let base = {};
  try { base = await tvmaze(data.tv, dir); } catch (e) { console.warn('grila TVmaze indisponibilă:', e.message); }
  if (cfg.terti === true || cfg.blocat?.length) {
    rmSync(dir, {recursive: true, force: true}); // blocările se aplică și datelor TVmaze
    try { await epg(cfg.terti === true ? data.tv : [], dir, cfg.terti === true ? data.radio : [], {base, blocat: cfg.blocat || []}); }
    catch (e) { console.warn('grila de programe indisponibilă:', e.message); }
  }
}
try { const a = await arhive(); if (a.length) writeFileSync('public/catalog/arhive.json.gz', gzipSync(JSON.stringify(a), {level: 9})); } catch (e) { console.warn('arhive indisponibile:', e.message); }
try { await bucatarii('public/catalog/bucatarii.json', 'community/bucatarii.json'); } catch (e) { console.warn('restaurante:', e.message); }
try { await inregistrari('community/inregistrari.json', 'public/catalog/inregistrari.json'); } catch (e) { console.warn('înregistrări:', e.message); }
writeFileSync('public/catalog/notes.json', JSON.stringify(notes(read('community/notes.json', [])).out));
// playlisturile autorului: se reîmprospătează zilnic; dacă Suno nu răspunde, rămâne copia din app/date/
try { await (await import('./suno.mjs')).suno('public/date/suno.json'); } catch (e) { console.warn('playlisturile Suno indisponibile:', e.message); }
writeFileSync('public/catalog/manifest.json', JSON.stringify(manifest));
writeFileSync('state/health.json', JSON.stringify(h, null, 1));
writeFileSync('state/seen.json', JSON.stringify(seen, null, 1));

// arhiva planetei: cutremure + culoarea cerului
const day = {date: today, time: new Date().toISOString(), quakes: [], sky: []};
try {
  const q = await json('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson');
  day.quakes = q.features.filter(f => Number.isFinite(f?.properties?.mag) && f.geometry?.coordinates).map(f => [r4(f.geometry.coordinates[1]), r4(f.geometry.coordinates[0]), f.properties.mag]);
} catch (e) { console.warn(e.message); }
try {
  const {default: sharp} = await import('sharp');
  const cells = new Map();
  for (const c of data.cams) if (c[7] === 'i') cells.set(`${Math.floor(c[2] / 10)},${Math.floor(c[1] / 10)}`, c);
  await Promise.all([...cells.values()].slice(0, 200).map(async c => {
    try {
      const r = await safeFetch(c[8], {headers: {'user-agent': UA}, timeout: 15000});
      if (!r.ok) return;
      const img = sharp(await limited(r, 5e6), {limitInputPixels: 25e6});
      const {width, height} = await img.metadata();
      const px = await img.extract({left: 0, top: 0, width, height: Math.max(1, Math.round(height * .35))}).resize(1, 1, {fit: 'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer();
      day.sky.push([c[1], c[2], px[0], px[1], px[2]]);
    } catch {}
  }));
} catch (e) { console.warn('culoarea cerului indisponibilă:', e.message); }
writeFileSync(`archive/${today}.json`, JSON.stringify(day));
const idx = read('archive/index.json', []);
if (!idx.includes(today)) idx.push(today);
writeFileSync('archive/index.json', JSON.stringify(idx.sort()));
cpSync('archive', 'public/catalog/archive', {recursive: true});
// adresa veche /app/ trimite la pagina principală
mkdirSync('public/app', {recursive: true}); writeFileSync('public/app/index.html', '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=../"><a href="../">UBIQUA</a>');
if (existsSync('app')) cpSync('app', 'public', {recursive: true});
// orarul TPBI (SOSEȘTE) se reface zilnic; dacă sursa nu răspunde, secțiunea spune că orarul lipsește
try { execFileSync('python3', ['-I', 'sursa/soseste.py', 'public/date/soseste'], {stdio: 'inherit', timeout: 180000}); } catch (e) { console.warn('orarul TPBI indisponibil:', e.message); }
// pe site, radiourile stau într-un fișier separat: pagina pornește fără să le aștepte; ubiqua-complet.html le are înăuntru (pentru folosire offline)
try {
  const html = readFileSync('public/index.html', 'utf8'), m = html.match(/<script id="gz" type="text\/plain">([^<]*)<\/script>/);
  const lines = gunzipSync(Buffer.from(m[1], 'base64')).toString('utf8').split('\n').filter(Boolean), rest = []; let radio = null;
  for (const l of lines) { const o = JSON.parse(l); if (o.radio) { radio = o.radio; delete o.radio; } if (Object.keys(o).length) rest.push(JSON.stringify(o)); }
  if (!radio?.length) throw Error('fără radio');
  const bin = gzipSync(JSON.stringify({radio}), {level: 9}), name = `date/radio-${createHash('sha256').update(bin).digest('hex').slice(0, 12)}.bin`;
  mkdirSync('public/date', {recursive: true}); writeFileSync('public/' + name, bin);
  writeFileSync('public/ubiqua-complet.html', html);
  writeFileSync('public/index.html', html.replace(m[0], () => `<script id="gz" type="text/plain" data-radio="${name}">${gzipSync(rest.join('\n'), {level: 9}).toString('base64')}</script>`));
  const sw = readFileSync('public/sw.js', 'utf8'); writeFileSync('public/sw.js', sw.replace("'./icon-192.png'", `'./icon-192.png','./${name}'`).replace('lib=/', `lib=/\\/date\\/radio-\\w+\\.bin$/.test(u.pathname)||/`));
  console.log('radio separat:', name, bin.length);
} catch (e) { console.warn('radiourile rămân în pagină:', e.message); }
console.log(manifest.counts, manifest.hidden, `cer: ${day.sky.length}, cutremure: ${day.quakes.length}`);
// toate fișierele sunt scrise sincron; conexiunile rămase deschise de la fluxuri nu trebuie să țină procesul în viață
process.exit(0);
