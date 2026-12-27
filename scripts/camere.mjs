// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Camere din date deschise oficiale: fișiere și API-uri publice, fără cheie și fără cont, cu licență de reutilizare
// (atribuirea e în NOTICE și în „Surse și licențe”). Folosite de scripts/build.mjs (catalogul zilnic) și,
// printr-un instantaneu, de sursa/build.py:
//   node scripts/camere.mjs <instantaneu.json>
//   node scripts/camere.mjs uneste <camere.json> <instantaneu.json> <ieșire.json>
// Rând, ca în catalog: [nume, lat, lon, țară, categorie, sursă, pagină, fel, imagine]. O sursă care nu răspunde se sare.
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {okUrl, clean, r4, safeFetch, limited, UA} from './lib.mjs';

const ZI = 864e5;

// descărcare cu limită de mărime; erorile trecătoare se reîncearcă de două ori
async function ia(url, {text = false, max = 3e7, ...opts} = {}) {
  for (let i = 1; ; i++) {
    try {
      const r = await safeFetch(url, {timeout: 60000, ...opts, headers: {'user-agent': UA, ...opts.headers}});
      if (!r.ok) { await r.body?.cancel(); throw Object.assign(new Error(`răspuns ${r.status}`), {final: r.status < 500 && r.status !== 429}); }
      const s = (await limited(r, max)).toString('utf8');
      return text ? s : JSON.parse(s);
    } catch (e) {
      if (e.final || i >= 3) throw e;
      await new Promise(ok => setTimeout(ok, 4000 * i));
    }
  }
}
// o adresă din date e primită numai dacă e pe gazdele declarate ale sursei
const de = (u, ...gazde) => { const x = okUrl(String(u || '').trim()); try { return x && gazde.includes(new URL(x).hostname) ? x : ''; } catch { return ''; } };
const entitati = s => String(s || '').replace(/&(amp|lt|gt|quot|apos|#(\d{1,6}));/g, (_, n, d) => d ? String.fromCodePoint(+d) : {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"}[n]);
const titlu = s => String(s || '').toLocaleLowerCase('es').replace(/(^|[\s\-/.(])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('es'));

function rand(sursa, nume, lat, lon, tara, cat, pagina, imagine = '') {
  const la = r4(lat), lo = r4(lon), n = clean(entitati(nume));
  if (!n || la == null || lo == null || (!la && !lo) || Math.abs(la) > 90 || Math.abs(lo) > 180 || !(pagina || imagine)) return null;
  return [n, la, lo, tara, cat, sursa, pagina || '', imagine ? 'i' : '', imagine || ''];
}

// coordonate elvețiene LV95 (EPSG:2056) în WGS84, formulele aproximative swisstopo (eroare de circa 1 m)
export function dinElvetia(E, N) {
  const y = (E - 2600000) / 1e6, x = (N - 1200000) / 1e6;
  const lon = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y * y * y;
  const lat = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.0140 * x * x * x;
  return [lat * 100 / 36, lon * 100 / 36];
}
// setul din Loire-Atlantique nu dă coordonate: poziții aproximative ale podului și ale celor două treceri cu bacul
const LOIRE = {
  psn: ['Pont de Saint-Nazaire (4 vues)', 47.2856, -2.1706],
  indre1: ['Bac de Loire Basse-Indre – Indret (1)', 47.1962, -1.677],
  indre2: ['Bac de Loire Basse-Indre – Indret (2)', 47.1962, -1.677],
  coueron1: ['Bac de Loire Couëron – Le Pellerin (1)', 47.2106, -1.7243],
  coueron2: ['Bac de Loire Couëron – Le Pellerin (2)', 47.2106, -1.7243],
};
// unele camere USGS nu au coordonate: se pune vârful vulcanului (numărul din catalogul Smithsonian)
const VARFURI = {321030: [46.853, -121.76], 332010: [19.421, -155.287], 332020: [19.475, -155.608]};
// observatoarele NOAA nu au listă în format deschis: camerele sunt cele de pe paginile lor
const GML = [
  ['NOAA Barrow Observatory, Utqiaġvik · town', 71.323, -156.6114, 'US', 'brw/webcam/town'],
  ['NOAA Barrow Observatory, Utqiaġvik · tower', 71.323, -156.6114, 'US', 'brw/webcam/tower'],
  ['NOAA Barrow Observatory, Utqiaġvik · solar radiation', 71.323, -156.6114, 'US', 'brw/webcam/solar_rad'],
  ['NOAA Barrow Observatory, Utqiaġvik · albedo rack', 71.323, -156.6114, 'US', 'brw/webcam/albedo_rack'],
  ['NOAA South Pole Observatory', -89.98, -24.8, 'AQ', 'spo/webcam/cmdlfullsize'],
  ['NOAA Mauna Loa Observatory · Mauna Kea', 19.5362, -155.5763, 'US', 'mlo/webcam/mkcam'],
  ['NOAA Mauna Loa Observatory · north', 19.5362, -155.5763, 'US', 'mlo/webcam/northcam'],
];

export const SURSE_CAMERE = {
  async DGT(s) {
    const x = await ia('https://nap.dgt.es/datex2/v3/dgt/DevicePublication/camaras_datex2_v37.xml', {text: true});
    return [...x.matchAll(/<(?:\w+:)?device\s[^>]*>([\s\S]*?)<\/(?:\w+:)?device>/g)].map(([, b]) => {
      const v = t => entitati((b.match(new RegExp(`<(?:\\w+:)?${t}>([^<]*)<`)) || [])[1]).trim();
      if (v('typeOfDevice') !== 'camera') return null;
      const km = v('kilometerPoint'), spre = titlu(v('roadDestination')), prov = titlu(v('province'));
      const nume = [v('roadName'), km && `km ${km}`, spre && `→ ${spre}`, prov && prov !== spre && `(${prov})`].filter(Boolean).join(' ');
      return rand(s, nume, v('latitude'), v('longitude'), 'ES', 'traffic', 'https://www.dgt.es/conoce-el-estado-del-trafico/camaras-de-trafico/', de(v('deviceUrl'), 'etraffic.dgt.es'));
    });
  },
  async 'CITA Luxembourg'(s) {
    const x = await ia('https://www.cita.lu/kml/cameras.kml', {text: true});
    return [...x.matchAll(/<Placemark id="camera_(\d+)">([\s\S]*?)<\/Placemark>/g)].map(([, id, b]) => {
      const nume = (b.match(/<name>([^<]*)<\/name>/) || [])[1] || `Camera ${id}`, c = b.match(/<coordinates>\s*(-?[\d.]+),(-?[\d.]+)/) || [];
      return rand(s, nume.replace(' - ', ' · '), c[2], c[1], 'LU', 'traffic', `https://www.cita.lu/webcam/map/${id}`, `https://www.cita.lu/info_trafic/cameras/images/cccam_${id}.jpg`);
    });
  },
  async MeteoGalicia(s) {
    const d = await ia('https://servizos.meteogalicia.gal/mgrss/observacion/jsonCamaras.action');
    return d.listaCamaras.map(c => rand(s, c.concello && c.concello !== c.nomeCamara ? `${c.nomeCamara} (${c.concello})` : c.nomeCamara, c.lat, c.lon, 'ES', 'weather', 'https://www.meteogalicia.gal/web/observacion/camaras', de(c.imaxeCamara, 'www.meteogalicia.gal')));
  },
  async MeteoSwiss(s) {
    const d = await ia('https://data.geo.admin.ch/ch.meteoschweiz.messnetz-webcams/ch.meteoschweiz.messnetz-webcams_en.json');
    if (!/2056/.test(d.crs?.properties?.name)) throw new Error('alt sistem de coordonate');
    return d.features.map(f => {
      const t = String(f.properties.description || '');
      if (!/Data Owner<\/strong><\/td><td>MeteoSwiss</.test(t)) return null;
      const img = (t.match(/https:\/\/backend\.roundshot\.com\/cams\/[0-9a-f]+\//) || [])[0];
      const pag = entitati((t.match(/https:\/\/www\.meteoswiss\.admin\.ch\/[^"'<>\s]+/) || [])[0]);
      const [la, lo] = dinElvetia(...f.geometry.coordinates);
      return rand(s, f.properties.station_name, la, lo, 'CH', 'weather', de(pag, 'www.meteoswiss.admin.ch'), img ? img + 'medium' : '');
    });
  },
  async 'Grand Lyon'(s) {
    const d = await ia('https://data.grandlyon.com/geoserver/metropole-de-lyon/ows?SERVICE=WFS&VERSION=2.0.0&request=GetFeature&typename=metropole-de-lyon:pvo_patrimoine_voirie.pvocameracriter&outputFormat=application/json&SRSNAME=EPSG:4326');
    return d.features.map(f => rand(s, f.properties.nom, f.geometry.coordinates[1], f.geometry.coordinates[0], 'FR', 'traffic', 'https://www.data.gouv.fr/datasets/cameras-web-criter-de-la-metropole-de-lyon', de(f.properties.url, 'download.data.grandlyon.com')));
  },
  async 'Loire-Atlantique'(s) {
    const set = '224400028_webcams-du-pont-de-saint-nazaire-et-des-bacs-de-loire-rt';
    const d = await ia(`https://data.loire-atlantique.fr/api/explore/v2.1/catalog/datasets/${set}/exports/json`);
    return d.map(x => {
      const k = String(x.file?.filename || '').replace(/\.jpe?g$/i, ''), p = LOIRE[k];
      return p ? rand(s, p[0], p[1], p[2], 'FR', k === 'psn' ? 'traffic' : 'water', `https://data.loire-atlantique.fr/explore/dataset/${set}/`, de(x.file.url, 'data.loire-atlantique.fr')) : null;
    });
  },
  async 'FGC Catalunya'(s) {
    const d = await ia('https://dadesobertes.fgc.cat/api/explore/v2.1/catalog/datasets/webcams-actives-tim/records?limit=100');
    // unele rânduri au coordonate greșite (în afara Cataloniei): se ia poziția stațiunii
    const bun = c => c && c.lat > 40.5 && c.lat < 43 && c.lon > 0.5 && c.lon < 3.5, statie = {};
    for (const r of d.results) if (bun(r.coordenadas)) statie[r.name_bu] ??= r.coordenadas;
    return d.results.map(r => {
      const c = bun(r.coordenadas) ? r.coordenadas : statie[r.name_bu];
      const img = de(r.url, 'media.turismefgc.cat', 'app.projecte4estacions.com'), pag = de(r.url, 'fgc.roundshot.com');
      return r.is_active && c && (img || pag) ? rand(s, `${r.name_bu} · ${r.nom_servei}`, c.lat, c.lon, 'ES', 'scenic', pag || 'https://dadesobertes.fgc.cat/explore/dataset/webcams-actives-tim/', img) : null;
    });
  },
  async Oulu(s) {
    const d = await ia('https://api.oulunliikenne.fi/proxy/graphql', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({query: 'query { cameras { name lat lon presets { imageUrl measuredTime } } }'})});
    // camerele de drum sunt deja în Digitraffic; aici numai intersecțiile orașului, cu imagine din ultimele 3 zile
    return d.data.cameras.map(c => {
      const p = c.presets.find(x => de(x.imageUrl, 'd2gakb5f3pwfh0.cloudfront.net') && Date.now() - Date.parse(x.measuredTime) < 3 * ZI);
      return p ? rand(s, `Oulu · ${c.name}`, c.lat, c.lon, 'FI', 'traffic', 'https://wp.oulunliikenne.fi/', p.imageUrl) : null;
    });
  },
  async 'NOAA NDBC'(s) {
    const d = await ia('https://www.ndbc.noaa.gov/buoycams.php');
    return d.filter(b => b.img && /^[A-Za-z0-9]{4,8}$/.test(b.id)).map(b => rand(s, `NDBC ${b.id} · ${b.name}`, b.lat, b.lng, '', 'water', `https://www.ndbc.noaa.gov/station_page.php?station=${b.id}`, `https://www.ndbc.noaa.gov/buoycam.php?station=${b.id}`));
  },
  async 'USGS Volcano Hazards'(s) {
    const d = await ia('https://volcview.wr.usgs.gov/ashcam-api/webcamApi/webcams'), acum = Date.now() / 1000;
    return d.webcams.map(w => {
      let g = '';
      try { g = w.externalUrl ? new URL(w.externalUrl).hostname : ''; } catch {}
      // numai camerele agențiilor federale (USGS, FAA, NPS): cele ale stațiunilor sau ale altora nu sunt în domeniul public
      if (w.hasImages !== 'Y' || !(acum - w.lastImageTimestamp < 3 * 86400) || (g && !/(^|\.)(usgs|faa|nps)\.gov$/.test(g))) return null;
      let n = String(w.webcamName || '').replace(/,\s*[\d,.]+\s*ft\]/, ']').replace(/^(?:kilauea|mauna-loa)-(\w+)-cam$/i, (_, c) => `${c.toUpperCase()} cam`);
      if (!n.includes(' ')) n = n.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
      const [la, lo] = !w.latitude && !w.longitude && VARFURI[w.vnum] || [w.latitude, w.longitude];
      return rand(s, w.vName && !n.includes(w.vName) ? `${w.vName} · ${n}` : n, la, lo, '', 'scenic', `https://volcview.wr.usgs.gov/ashcam-gui/webcam.html?webcam=${encodeURIComponent(w.webcamCode)}`, de(w.currentMediumImageUrl, 'volcview.wr.usgs.gov'));
    });
  },
  async 'NOAA GML'(s) {
    return Promise.all(GML.map(async ([n, la, lo, tara, f]) => {
      const img = `https://gml.noaa.gov/webdata/${f}.jpg`, st = f.slice(0, 3);
      // lista e fixă: o cameră dispărută sau oprită de peste o săptămână iese; dacă serverul nu răspunde acum, rămâne
      try {
        const r = await safeFetch(img, {method: 'HEAD', headers: {'user-agent': UA}, timeout: 30000});
        if (r.status === 404 || Date.now() - Date.parse(r.headers.get('last-modified')) > 7 * ZI) return null;
      } catch {}
      return rand(s, n, la, lo, tara, 'scenic', `https://gml.noaa.gov/obop/${st}/${st === 'mlo' ? 'livecam/livecam.html' : 'livecamera.html'}`, img);
    }));
  },
  async 'GeoNet NZ'(s) {
    const d = await ia('https://images.geonet.org.nz/volcano/cameras/all.json'), vazute = new Map();
    for (const f of d.flatMap(x => x.features || [])) vazute.set(f.id, f);
    return [...vazute.values()].map(f => {
      let [la, lo] = f.geometry.coordinates;
      if (Math.abs(la) > 90) [la, lo] = [lo, la]; // fișierul are ordinea [lat, lon]; dacă o corectează, merge și invers
      const img = String(f.properties['latest-image-large'] || '');
      return rand(s, f.properties.title, la, lo, 'NZ', 'scenic', `https://www.geonet.org.nz/volcano/cameras/${encodeURIComponent(f.id)}`, /^latest\/[\w-]+\.jpg$/.test(img) ? `https://images.geonet.org.nz/volcano/cameras/${img}` : '');
    });
  },
  // de aici în jos numai pagina oficială a camerei: imaginea nu poate fi arătată în altă parte
  async 'Québec 511'(s) {
    const d = await ia('https://ws.mapserver.transports.gouv.qc.ca/swtq?service=wfs&version=2.0.0&request=getfeature&typename=ms:infos_cameras&outfile=Camera&srsname=EPSG:4326&outputformat=geojson');
    return d.features.map(f => rand(s, f.properties.DescriptionLocalisationEn || f.properties.DescriptionLocalisationFr, f.geometry.coordinates[1], f.geometry.coordinates[0], 'CA', 'traffic', de(f.properties.URL_FLUX_DONNEE, 'www.quebec511.info')));
  },
  async Málaga(s) {
    const d = await ia('https://datosabiertos.malaga.eu/recursos/transporte/trafico/da_camarasTrafico-4326.geojson');
    return d.features.map(f => rand(s, f.properties.DESCRIPCION || f.properties.NOMBRE, f.geometry.coordinates[1], f.geometry.coordinates[0], 'ES', 'traffic', de(f.properties.URL, 'movilidad.malaga.eu')));
  },
  async Vigo(s) {
    const d = await ia('https://datos.vigo.org/data/trafico/camaras-trafico.geojson');
    return d.features.map(f => rand(s, f.properties.nombre, f.geometry.coordinates[1], f.geometry.coordinates[0], 'ES', 'traffic', de(String(f.properties.url || '').replace(/^http:/, 'https:'), 'camaras.vigo.org')));
  },
};

// aceeași adresă (fără schemă, „www.” și parametrul anti-cache) înseamnă aceeași cameră
const cheie = u => String(u || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/[?&](t|_|ts|rand)=\d+$/, '');
export async function camere(surse = SURSE_CAMERE) {
  const rez = await Promise.all(Object.entries(surse).map(async ([s, f]) => {
    let ceas;
    try {
      const termen = new Promise((_, no) => { ceas = setTimeout(() => no(new Error('prea lent')), 300000); });
      const rows = (await Promise.race([f(s), termen])).filter(Boolean);
      if (!rows.length) throw new Error('nicio cameră');
      return rows;
    } catch (e) {
      console.warn(`camere ${s} indisponibile: ${e.message}`);
      return [];
    } finally { clearTimeout(ceas); }
  }));
  const vazute = new Set();
  return rez.flat().filter(r => {
    const k = r[8] ? cheie(r[8]) : `${cheie(r[6])}|${r[1]}|${r[2]}`;
    return !vazute.has(k) && !!vazute.add(k);
  });
}
// rândul oficial îl înlocuiește pe cel vechi cu aceeași imagine (de exemplu cele din OpenStreetMap, rămase doar cu link)
export function uneste(vechi, noi) {
  const ale = new Set(noi.map(r => r[8]).filter(Boolean).map(cheie));
  return vechi.filter(r => ![r[6], r[8]].some(u => u && ale.has(cheie(u)))).concat(noi);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), citit = f => JSON.parse(readFileSync(f, 'utf8'));
  if (a[0] === 'uneste' && a[3]) writeFileSync(a[3], JSON.stringify(uneste(citit(a[1]), citit(a[2]))));
  else if (a.length === 1) {
    const r = await camere();
    writeFileSync(a[0], JSON.stringify(r));
    console.log(`camere oficiale: ${r.length}`);
    process.exit(0);
  } else { console.error('folosire: node camere.mjs <ieșire.json> | uneste <camere.json> <instantaneu.json> <ieșire.json>'); process.exit(2); }
}
