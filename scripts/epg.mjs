// Grila de programe: XMLTV public (epgshare01.online, iptv-epg.org) redus la canalele din catalog, următoarele 48 de ore.
import {gunzipSync, gzipSync} from 'node:zlib';
import {mkdirSync, writeFileSync} from 'node:fs';
import {safeFetch, limited, UA} from './lib.mjs';

const FILES = {RO: ['RO1', 'RO2'], BG: ['BG1'], HU: ['HU1'], RS: ['RS1'], UA: ['UA1'], GR: ['GR1'], IT: ['IT1'], ES: ['ES1'], FR: ['FR1'], DE: ['DE1'], AT: ['AT1'], CH: ['CH1'], GB: ['UK1'], IE: ['IE1'], PL: ['PL1'], PT: ['PT1'], NL: ['NL1'], BE: ['BE2'], CZ: ['CZ1'], SK: ['SK1'], HR: ['HR1'], BA: ['BA1'], AL: ['AL1'], CY: ['CY1'], TR: ['TR1'], IL: ['IL1'], SE: ['SE1'], NO: ['NO1'], DK: ['DK1'], FI: ['FI1'], LT: ['LT1'], LV: ['LV1'], MT: ['MT1'], BR: ['BR1'], AR: ['AR1'], MX: ['MX1'], CA: ['CA2'], AU: ['AU1'], NZ: ['NZ1'], JP: ['JP1'], IN: ['IN1'], ZA: ['ZA1'], KR: ['KR1'], AE: ['AE1'], CL: ['CL1'], CO: ['CO1'], CR: ['CR1'], DO: ['DO1'], EC: ['EC1'], HK: ['HK1'], ID: ['ID1'], JM: ['JM1'], KE: ['KE1'], KZ: ['KZ1'], LU: ['LU1'], MN: ['MN1'], MY: ['MY1'], NG: ['NG1'], PA: ['PA1'], PE: ['PE1'], PH: ['PH2'], SA: ['SA2'], SG: ['SG1'], SV: ['SV1'], TH: ['TH1'], US: ['US2'], UY: ['UY1'], VN: ['VN1'], BB: ['BB1']};
// a doua sursă, pentru țările care lipsesc și pentru completare
const EXTRA = 'ae al am ar at au ba bd be bg bo br bs by ca cd ch cl cn co cr cw cz de dk do ec ee eg es et fi fr gb ge gh gr gt hk hn hr hu id ie il in ir is it jm jp ke kr lt lu lv me mk mm mt mx my ng ni nl no nz pa pe ph pk pl pt py ro rs ru sa se sg si sk sv th tr tt tw tz ug us uy ve vn xk za'.split(' ');
// trebuie să fie identică cu epgKey din aplicație
export const epgKey = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\+/g, 'plus').replace(/\b(fhd|uhd|hd|sd|4k)\b/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const ent = s => s.replace(/&(amp|lt|gt|quot|apos|#\d+);/g, (_, e) => ({amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"})[e] ?? String.fromCodePoint(Math.min(+e.slice(1), 0x10ffff)));
const time = s => { const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d) ?([+-])(\d\d)(\d\d)/.exec(s); return m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) - (m[7] === '-' ? -1 : 1) * (m[8] * 60 + +m[9]) * 60000 : NaN; };

// base: programul cu licență (TVmaze), folosit unde sursele terțe nu au canalul; blocat: "CC" sau "CC:cheie"
export async function epg(tv, dir, radio = [], {base = {}, blocat = []} = {}) {
  mkdirSync(dir, {recursive: true});
  const now = Date.now(), from = now - 6 * 36e5, to = now + 48 * 36e5, index = [];
  const share = f => `https://epgshare01.online/epgshare01/epg_ripper_${f}.xml.gz`;
  const all = new Set([...Object.keys(FILES), ...EXTRA.map(c => c.toUpperCase()), ...Object.keys(base)]);
  const stop = new Set(blocat.map(String));
  for (const cc of [...all].sort()) {
    const want = new Set(tv.filter(r => r[1] === cc || cc === 'RO' && r[1] === 'MD').map(r => epgKey(r[0])));
    // posturile de radio care apar în ghid (nume identic), sub chei separate
    const wantR = new Set(radio.filter(r => r[2] === cc || cc === 'RO' && r[2] === 'MD').map(r => epgKey(r[0])).filter(k => k.length >= 4));
    if (stop.has(cc) || !want.size && !wantR.size && !base[cc]) continue;
    const out = {};
    const urls = want.size || wantR.size ? (FILES[cc] || []).map(share) : [];
    if ((want.size || wantR.size) && EXTRA.includes(cc.toLowerCase())) urls.push(`https://iptv-epg.org/files/epg-${cc.toLowerCase()}.xml.gz`);
    for (const url of urls) try {
      const r = await safeFetch(url, {headers: {'user-agent': UA}, timeout: 90000});
      if (!r.ok) throw new Error(r.status);
      const x = gunzipSync(await limited(r, 9e7), {maxOutputLength: 5e8}).toString('utf8');
      const ids = new Map();
      for (const m of x.matchAll(/<channel id="([^"]*)">([\s\S]*?)<\/channel>/g)) {
        const names = [...m[2].matchAll(/<display-name[^>]*>([^<]*)</g)].map(n => ent(n[1]));
        names.push(ent(m[1]).replace(/\.\w\w\d?$/, '').replace(/\./g, ' '));
        const keys = names.map(epgKey).flatMap(k => [k, k.replace(/^tv|tv$/g, '')]);
        const t = keys.find(k => want.has(k) || want.has(k + 'tv')), rk = keys.find(k => wantR.has(k));
        const to_ = [t && (want.has(t) ? t : t + 'tv'), rk && /radio|\bfm\b/i.test(names.join(' ')) && 'r:' + rk].filter(Boolean);
        if (to_.length) ids.set(m[1], to_);
      }
      const taken = new Set(Object.keys(out)), owner = {};
      for (const m of x.matchAll(/<programme ([^>]*)>([\s\S]*?)<\/programme>/g)) {
        const id = /channel="([^"]*)"/.exec(m[1])?.[1], ks = ids.get(id)?.filter(k => !taken.has(k) && (owner[k] ??= id) === id);
        if (!ks?.length) continue;
        const a = time(/start="([^"]*)"/.exec(m[1])?.[1] || ''), b = time(/stop="([^"]*)"/.exec(m[1])?.[1] || '');
        if (!(b > from && a < to && b > a)) continue;
        const cat = ent(/<category[^>]*>([^<]*)</.exec(m[2])?.[1] || '').slice(0, 30);
        const title = /erotic|adult|porn/i.test(cat) ? 'Program pentru adulți' : ent(/<title[^>]*>([^<]*)</.exec(m[2])?.[1] || '').slice(0, 90);
        if (title) for (const k of ks) (out[k] ??= []).push([Math.round(a / 6e4), Math.round((b - a) / 6e4), title, cat]);
      }
    } catch (e) { console.warn(`grila ${url}: ${e.message}`); }
    for (const [k, l] of Object.entries(base[cc] || {})) out[k] ??= l;
    for (const k of Object.keys(out)) if (stop.has(`${cc}:${k.replace(/^r:/, '')}`)) delete out[k];
    if (Object.keys(out).length) {
      for (const l of Object.values(out)) l.sort((a, b) => a[0] - b[0]);
      writeFileSync(`${dir}/${cc}.json.gz`, gzipSync(JSON.stringify(out), {level: 9}));
      index.push(cc);
      console.log(`grila ${cc}: ${Object.keys(out).length} canale, din care radio ${Object.keys(out).filter(k => k[1] === ':').length}`);
    }
  }
  writeFileSync(`${dir}/index.json`, JSON.stringify(index));
}
