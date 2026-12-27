// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Regulile pentru surse (robotul de catalog, build.py și aplicația folosesc același fișier):
//  - TV: în UBIQUA se redă numai un flux cu dovadă că e oferit de post; altfel postul rămâne în listă, cu link la pagina lui;
//  - radio: se scot redistribuirile fără drept (adresele de radio sunt publicate de posturi pentru orice player);
//  - camere: imaginea se arată numai de la agenții publice, din surse cu licență deschisă sau prin playerul YouTube;
//    pentru rest rămâne linkul spre pagina operatorului.
import {gazdaRapida} from './interzise.mjs';

const PIRAT_HOSTS = /(^|\.)(omxx\.net|rundle\.tv|yaskar661\.workers\.dev|vavoo\.to|geil\.to|tvnow247\.today|filegear-sg\.me|ranapkz\.site|freem3u\.xyz|[a-z0-9-]+\.cfd)\.?$/i;
const PIRAT_IP = /^(\d{1,3}\.){3}\d{1,3}$|^\[.*\]$/;
/* căi tipice pentru releu IPTV pe o adresă IP: Astra/Cesbo, udpxy, TVHeadend, coduri de abonament */
const PIRAT_CAI = /^\/(play\/[\w-]{1,16}\/|udp\/|rtp\/|stream\/channelid\/|live\/[0-9a-f]{16,}\/)/i;
/* intermediari care redau fluxurile altora sau ocolesc aplicația proprietarului: proxy-uri, redirecționări, liste de pe GitHub, operatori IPTV */
const INTERMEDIARI = /(^|\.)(jmp2\.uk|mjh\.nz|n4ri\.xyz|githubusercontent\.com|github\.io|pluto\.tv|tvpass\.org|moveonjoy\.com|mxnticek\.eu|mcquack\.net|antik\.sk|bitel\.com\.pe|skygo\.mn|tangotv\.in|[a-z0-9-]+\.pw)\.?$/i;
/* „domeniu propriu” nu poate fi o platformă pe care își face pagină oricine */
const PLATFORME = /^(facebook|youtube|instagram|twitter|x|google|blogspot|wordpress|wixsite|weebly|tumblr|vk|ok|telegram|linkedin|tiktok|twitch|dailymotion|github)\.[a-z.]+$/i;
/* false: se redau din nou și fluxurile fără dovadă (catalog mai mare, cu risc juridic); redistribuirile fără drept rămân scoase */
export const STRICT = true;
/* alte adrese ale aceluiași proprietar, verificate: [„ȚARĂ|Nume”, gazda fluxului] */
export const PROPRIETAR = [
  [/^(RO|MD)\|TVR /, /^tvr-[a-z-]+\.lg\.mncdn\.com$/], // aceeași rețea ca fluxurile TVR din lista Free-TV
  [/^RO\|Digi 24/, /(^|\.)rcs-rds\.ro$/],
  [/^RO\|Kanal D/, /(^|\.)kanald\.ro$/],
  [/^RO\|Radio Rom[aâ]nia/, /(^|\.)srr\.ro$/],
  [/^RO\|Realitatea/, /(^|\.)realitatea\.net$/],
  [/^RO\|Alfa Omega TV$/, /^aom-live\.maghost\.ro$/], // playerul de pe alfaomega.tv/canal-tv
];
const gazda = u => gazdaRapida(u);
export function domeniu(u) {
  const p = gazda(u).split('.');
  return p.slice(p.length > 2 && p[p.length - 1].length === 2 && /^(co|com|net|org|gov|edu|ac)$/.test(p[p.length - 2]) ? -3 : -2).join('.');
}

export function piratUrl(u) {
  const h = gazda(u);
  if (!h) return false;
  if (PIRAT_HOSTS.test(h)) return true;
  const git = h === 'raw.githubusercontent.com';
  if (!git && !PIRAT_IP.test(h)) return false;
  // calea contează numai pentru adrese pe IP și pentru raw.githubusercontent.com
  let x;
  try { x = new URL(u); } catch (e) { return false; }
  return git ? /^\/yaskar661/i.test(x.pathname) : PIRAT_CAI.test(x.pathname);
}
export const intermediar = u => INTERMEDIARI.test(gazda(u));
/* dovada că fluxul e oferit de post: pe domeniul paginii lui, pe un domeniu al proprietarului,
   sau exact în lista verificată (Free-TV: numai posturi gratuite; corecturile din community/tv.json).
   Adresele pe IP și intermediarii nu se acceptă niciodată. */
export function dovedit(r, u, site, lista) {
  const h = gazda(u);
  if (!h || PIRAT_IP.test(h) || INTERMEDIARI.test(h) || piratUrl(u)) return false;
  const d = domeniu(u), s = site ? domeniu(site) : '';
  return !!s && d === s && !PLATFORME.test(s) || !!lista && lista.has(u) || PROPRIETAR.some(([n, g]) => n.test(r[1] + '|' + r[0]) && g.test(h));
}
// tv: [nume, țară, categorii, adrese, limbi, pagină oficială]; fără adresă dovedită și fără pagină, postul iese din listă
export function verifica(tv, site, lista) {
  const out = [];
  for (const r of tv) {
    const urls = r[3].filter(u => !STRICT || dovedit(r, u, site(r), lista));
    if (urls.length || r[5]) out.push([r[0], r[1], r[2], urls, r[4] || '', r[5] || '']);
  }
  return out;
}
/* furnizori care permit redarea numai pe pagina lor (afară dau un anunț în locul programului):
   posturile rămân în listă, cu buton spre pagina oficială, fără a ocoli restricția */
export const restrans = u => /(^|\.)netstreaming\.eu\.?$/i.test(gazda(u));
/* https pentru domenii pe portul obișnuit: browserul blochează http, iar multe servere răspund și criptat */
export const prinHttps = u => u.replace(/^http:\/\/(?=[^/:?#]*[a-z])([a-z0-9.-]+)(:80)?(?=[/?#]|$)/i, 'https://$1');

export function curata(tv) {
  const out = [];
  for (const r of tv) {
    const bune = r[3].filter(u => !piratUrl(u) && !intermediar(u) && !restrans(u));
    if (!bune.length && !r[5]) continue;
    const urls = [...new Set([...bune.map(prinHttps), ...bune])].slice(0, 6);
    out.push([r[0], r[1], r[2], urls, ...r.slice(4)]);
  }
  return out;
}
export const curataRadio = radio => radio.filter(r => !piratUrl(r[1]) && !intermediar(r[1]));

/* agenții publice și surse cu licență deschisă din Open Webcam Atlas; serviciile private (ex. cam.krk.ru)
   și cele fără condiții cunoscute de refolosire (camerele de râuri din Japonia) rămân doar cu link */
const CAM_SURSE = /^(TfL JamCams|Digitraffic Finland|DriveBC|HK Transport Dept|LTA Singapore|Live Traffic NSW|QLDTraffic|NZTA|USGS HIVIS|Vegagerðin|Caltrans|NYC DOT|WSDOT|ODOT TripCheck|Iowa DOT|Florida 511|Georgia 511|UDOT Traffic|Ontario 511|511PA|Idaho 511|AZ 511|NVroads|511 Alberta|511 Louisiana|511 Wisconsin|New England 511|Alaska 511|CTroads|Kyoto Official Tourism|Comunitate|DGT|CITA Luxembourg|MeteoGalicia|MeteoSwiss|Grand Lyon|Loire-Atlantique|FGC Catalunya|Oulu|NOAA NDBC|USGS Volcano Hazards|NOAA GML|GeoNet NZ)$/;
const GAZDE_PUBLICE = /(\.gov(\.[a-z]{2})?|\.gc\.ca|\.govt\.nz|\.police\.uk|\.madrid\.es|\.tallinn\.ee|\.trafficnz\.info|\.digitraffic\.fi)$/i;
export const camMedia = (sursa, fel, u) => fel === 'y' || CAM_SURSE.test(sursa) || GAZDE_PUBLICE.test('.' + gazda(u));
// camere: [nume, lat, lon, țară, categorie, sursă, pagină, fel, imagine]
export function curataCams(cams) {
  const out = [];
  for (const r of cams) {
    if (!r[8] || camMedia(r[5], r[7], r[8])) out.push(r);
    else if (r[6]) out.push([...r.slice(0, 7), '', '']);
  }
  return out;
}
/* retrageri cerute de deținători: community/retrase.json = {adrese, domenii, posturi: ["RO|Nume"]} */
export function retras(urls, post, bl) {
  return !!bl && ((bl.posturi || []).indexOf(post) >= 0 || urls.some(u => (bl.adrese || []).indexOf(u) >= 0 || (bl.domenii || []).indexOf(domeniu(u)) >= 0));
}

// folosire din alt limbaj: node scripts/surse.mjs <intrare.json> <ieșire.json>
// intrare: {cams, radio, tv, pagini: {"ȚARĂ|Nume": site}, lista: [adrese], retrase}
if (typeof process === 'object' && process.argv?.[1]?.endsWith('surse.mjs')) {
  const {readFileSync, writeFileSync} = await import('node:fs');
  const [input, output] = process.argv.slice(2), d = JSON.parse(readFileSync(input, 'utf8')), bl = d.retrase;
  const lista = new Set(d.lista || []), pagini = d.pagini || {};
  const radio = curataRadio(d.radio).filter(r => !retras([r[1]], r[2] + '|' + r[0], bl));
  const tv = curata(verifica(d.tv, r => pagini[r[1] + '|' + r[0]], lista)).filter(r => !retras(r[3].concat(r[5] || []), r[1] + '|' + r[0], bl));
  const cams = curataCams(d.cams).filter(r => !retras([r[6], r[8]].filter(Boolean), r[3] + '|' + r[0], bl));
  console.error(`surse: radio scoase ${d.radio.length - radio.length}; tv ${tv.filter(r => r[3].length).length} cu flux dovedit, ${tv.filter(r => !r[3].length).length} numai cu pagină, ${d.tv.length - tv.length} scoase; camere fără imagine în aplicație ${cams.filter(r => !r[8]).length}`);
  writeFileSync(output, JSON.stringify({radio, tv, cams}));
}
