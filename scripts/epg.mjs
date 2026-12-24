// Grila de programe: XMLTV public (epgshare01.online) redus la canalele din catalog, următoarele 48 de ore.
import {gunzipSync, gzipSync} from 'node:zlib';
import {mkdirSync, writeFileSync} from 'node:fs';
import {safeFetch, limited, UA} from './lib.mjs';

const FILES = {RO: ['RO1', 'RO2'], BG: ['BG1'], HU: ['HU1'], RS: ['RS1'], UA: ['UA1'], GR: ['GR1'], IT: ['IT1'], ES: ['ES1'], FR: ['FR1'], DE: ['DE1'], AT: ['AT1'], CH: ['CH1'], GB: ['UK1'], IE: ['IE1'], PL: ['PL1'], PT: ['PT1'], NL: ['NL1'], BE: ['BE2'], CZ: ['CZ1'], SK: ['SK1'], HR: ['HR1'], BA: ['BA1'], AL: ['AL1'], CY: ['CY1'], TR: ['TR1'], IL: ['IL1'], SE: ['SE1'], NO: ['NO1'], DK: ['DK1'], FI: ['FI1'], LT: ['LT1'], LV: ['LV1'], MT: ['MT1'], BR: ['BR1'], AR: ['AR1'], MX: ['MX1'], CA: ['CA2'], AU: ['AU1'], NZ: ['NZ1'], JP: ['JP1'], IN: ['IN1'], ZA: ['ZA1'], KR: ['KR1']};
// trebuie să fie identică cu epgKey din aplicație
export const epgKey = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\+/g, 'plus').replace(/\b(fhd|uhd|hd|sd|4k)\b/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const ent = s => s.replace(/&(amp|lt|gt|quot|apos|#\d+);/g, (_, e) => ({amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"})[e] ?? String.fromCodePoint(Math.min(+e.slice(1), 0x10ffff)));
const time = s => { const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d) ?([+-])(\d\d)(\d\d)/.exec(s); return m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) - (m[7] === '-' ? -1 : 1) * (m[8] * 60 + +m[9]) * 60000 : NaN; };

export async function epg(tv, dir) {
  mkdirSync(dir, {recursive: true});
  const now = Date.now(), from = now - 6 * 36e5, to = now + 48 * 36e5, index = [];
  for (const [cc, files] of Object.entries(FILES)) {
    const want = new Set(tv.filter(r => r[1] === cc).map(r => epgKey(r[0])));
    if (cc === 'RO') for (const r of tv) if (r[1] === 'MD') want.add(epgKey(r[0]));
    const out = {};
    for (const f of files) try {
      const r = await safeFetch(`https://epgshare01.online/epgshare01/epg_ripper_${f}.xml.gz`, {headers: {'user-agent': UA}, timeout: 60000});
      if (!r.ok) throw new Error(r.status);
      const x = gunzipSync(await limited(r, 4e7), {maxOutputLength: 3e8}).toString('utf8');
      const ids = new Map();
      for (const m of x.matchAll(/<channel id="([^"]*)">([\s\S]*?)<\/channel>/g)) {
        const names = [...m[2].matchAll(/<display-name[^>]*>([^<]*)</g)].map(n => ent(n[1]));
        names.push(ent(m[1]).replace(/\.\w\w\d?$/, '').replace(/\./g, ' '));
        const k = names.map(epgKey).flatMap(k => [k, k.replace(/^tv|tv$/g, '')]).find(k => want.has(k) || want.has(k + 'tv'));
        if (k) ids.set(m[1], want.has(k) ? k : k + 'tv');
      }
      const taken = new Set(Object.keys(out)), owner = {};
      for (const m of x.matchAll(/<programme ([^>]*)>([\s\S]*?)<\/programme>/g)) {
        const id = /channel="([^"]*)"/.exec(m[1])?.[1], k = ids.get(id);
        if (!k || taken.has(k) || (owner[k] ??= id) !== id) continue;
        const a = time(/start="([^"]*)"/.exec(m[1])?.[1] || ''), b = time(/stop="([^"]*)"/.exec(m[1])?.[1] || '');
        if (!(b > from && a < to && b > a)) continue;
        const cat = ent(/<category[^>]*>([^<]*)</.exec(m[2])?.[1] || '').slice(0, 30);
        const title = /erotic|adult|porn/i.test(cat) ? 'Program pentru adulți' : ent(/<title[^>]*>([^<]*)</.exec(m[2])?.[1] || '').slice(0, 90);
        if (title) (out[k] ??= []).push([Math.round(a / 6e4), Math.round((b - a) / 6e4), title, cat]);
      }
    } catch (e) { console.warn(`grila ${f}: ${e.message}`); }
    if (Object.keys(out).length) {
      for (const l of Object.values(out)) l.sort((a, b) => a[0] - b[0]);
      writeFileSync(`${dir}/${cc}.json.gz`, gzipSync(JSON.stringify(out), {level: 9}));
      index.push(cc);
      console.log(`grila ${cc}: ${Object.keys(out).length} canale`);
    }
  }
  writeFileSync(`${dir}/index.json`, JSON.stringify(index));
}
