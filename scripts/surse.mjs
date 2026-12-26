// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Curățarea surselor TV: scot redistribuirile fără drept (CDN-uri pirat, proxy-uri, „panouri” IPTV pe adrese IP)
// și încerc prin https adresele http de pe domenii. Folosit de robotul de catalog, de build.py și inclus în aplicație.

const PIRAT_HOSTS = /(^|\.)(omxx\.net|rundle\.tv|yaskar661\.workers\.dev|vavoo\.to|geil\.to|tvnow247\.today|filegear-sg\.me|ranapkz\.site|freem3u\.xyz|[a-z0-9-]+\.cfd)\.?$/i;
const PIRAT_IP = /^(\d{1,3}\.){3}\d{1,3}$|^\[.*\]$/;
/* căi tipice pentru releu IPTV pe o adresă IP: Astra/Cesbo, udpxy, TVHeadend, coduri de abonament */
const PIRAT_CAI = /^\/(play\/[\w-]{1,16}\/|udp\/|rtp\/|stream\/channelid\/|live\/[0-9a-f]{16,}\/)/i;
/* mărci de posturi cu plată: un IP care le reemite alături de multe altele este un releu neautorizat */
const PIRAT_PLATA = /\b(hbo|cinemax|axn|disney|nick(elodeon|toons| jr)?|cartoon ?(network|ito)|boomerang|discovery|animal planet|tlc|history|nat(ional)? geo(graphic)?|espn|bein|sky (sport|sports|cinema|crime|one)|digi ?sport|prima sport|eurosport|arena ?\d|viasat|amc|paramount|starz|showtime|mtv|tcm|tnt|warner|sony|canal ?\+|movistar|directv|win sports|tyc|fox|film ?now|filmbox|eurochannel)\b/i;
const gazda = u => { try { return new URL(u).hostname.replace(/\.$/, ''); } catch (e) { return ''; } };

export function piratUrl(u) {
  let x;
  try { x = new URL(u); } catch (e) { return false; }
  const h = x.hostname.replace(/\.$/, '');
  if (PIRAT_HOSTS.test(h)) return true;
  if (/^raw\.githubusercontent\.com$/i.test(h) && /^\/yaskar661/i.test(x.pathname)) return true;
  return PIRAT_IP.test(h) && PIRAT_CAI.test(x.pathname);
}
/* furnizori care permit redarea numai pe pagina lor (afară dau un anunț în locul programului):
   posturile rămân în listă, cu buton spre pagina oficială, fără a ocoli restricția */
export const restrans = u => /(^|\.)netstreaming\.eu\.?$/i.test(gazda(u));
/* https pentru domenii pe portul obișnuit: browserul blochează http, iar multe servere răspund și criptat */
export const prinHttps = u => u.replace(/^http:\/\/(?=[^/:?#]*[a-z])([a-z0-9.-]+)(:80)?(?=[/?#]|$)/i, 'https://$1');

// tv: [nume, țară, categorii, adrese, limbi, pagină oficială]
export function curata(tv) {
  const ips = new Map();
  for (const r of tv) for (const u of r[3]) {
    const h = gazda(u);
    if (!PIRAT_IP.test(h)) continue;
    let e = ips.get(h);
    if (!e) ips.set(h, e = {nume: new Set(), plata: false});
    e.nume.add(r[0]);
    if (PIRAT_PLATA.test(r[0])) e.plata = true;
  }
  const releu = u => { const e = ips.get(gazda(u)); return !!e && e.plata && e.nume.size >= 4; };
  const out = [];
  for (const r of tv) {
    const bune = r[3].filter(u => !piratUrl(u) && !releu(u));
    if (!bune.length) continue;
    const urls = [...new Set([...bune.map(prinHttps), ...bune])].slice(0, 6);
    out.push([r[0], r[1], r[2], urls, ...r.slice(4)]);
  }
  return out;
}
export const curataRadio = radio => radio.filter(r => !piratUrl(r[1]));

// folosire din alt limbaj: node scripts/surse.mjs <intrare.json> <ieșire.json> cu {radio, tv} în forma catalogului
if (typeof process === 'object' && process.argv?.[1]?.endsWith('surse.mjs')) {
  const {readFileSync, writeFileSync} = await import('node:fs');
  const [input, output] = process.argv.slice(2), d = JSON.parse(readFileSync(input, 'utf8'));
  const radio = curataRadio(d.radio), tv = curata(d.tv);
  console.error(`surse neautorizate scoase: radio ${d.radio.length - radio.length}, posturi tv rămase fără sursă ${d.tv.length - tv.length}`);
  writeFileSync(output, JSON.stringify({radio, tv}));
}
