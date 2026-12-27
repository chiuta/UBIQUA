// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Posturile aflate sub interdicția de difuzare a UE (Regulamentul 833/2014, anexa XV, 27 de mijloace de informare) și filialele lor.
// Lista oficială: https://www.consilium.europa.eu/en/policies/sanctions-against-russia/ (verificată în decembrie 2026).
// Fișierul este folosit de robotul de catalog, de build.py și este inclus în aplicație.

const BANNED_HOSTS = /(^|\.)(rt\.com|rttv\.com|rtarabic\.com|sputniknews\.[a-z.]+|sputnikglobe\.com|ria\.ru|rian\.ru|icecast-rian\.cdnvideo\.ru|iz\.ru|igi-hls\.cdnvideo\.ru|hls-igi\.cdnvideo\.ru|lenta\.ru|rg\.ru|ntv\.ru|ren\.tv|ren-tv\.com|riafan\.ru|1tv\.ru|1internet\.tv|tvc\.ru|tvzvezda\.ru|tvzvezda\.bonus-tv\.ru|zvezda-radio[a-z0-9-]*\.mediacdn\.ru|tsargrad\.tv|spastv\.ru|katehon\.com|news-front\.(info|su|ru|news)|rubaltic\.ru|southfront\.(org|press)|fondsk\.ru|eadaily\.com|strategic-culture\.(org|su|ru)|orientalreview\.(org|su)|journal-neo\.(org|su|ru)|voiceofeurope\.com)$/i;
// nume folosite numai de RT și filialele sale, în orice țară
const BANNED_ANY = /^(rtd?|rt (arabic|balkan|de|deutsch|france|documentary|doc|en espa[nñ]ol|espa[nñ]ol|india|news|international|uk|america|д русский))( hd| \(.*\))?$|^russia ?today(?![\p{L}])/iu;
// nume care în alte țări pot însemna altceva (ex. NTV în Turcia): se aplică numai posturilor din Rusia sau fără țară
const BANNED_RU = /^(channel one|первый канал|ntv|нтв|ren ?tv|рен ?тв|russia[ -]?(1|24)|россия[ -]?(1|24)|rtr[ -]?planeta|ртр[ -]?планета|россия ртр|(radio |радио )?(zvezda|звезда)|tsargrad|царьград|spas|телеканал спас|спас|izvestia|известия|tv ?cent(er|re)|tvc|твц|ria|риа|lenta|sputnik (arabic|brasil|mundo|news|belarus)|(radio|радио) sputnik|радио спутник)(?![\p{L}\p{N}])/iu;

// gazda dintr-o adresă: rapid pentru adresele obișnuite, exact (new URL) pentru orice altceva; rulează de sute de mii de ori la pornire
const GAZDA_SIMPLA = /^https?:\/\/([a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.[a-z][a-z0-9-]*)\.?(?::\d{1,4})?(?=[\/?#]|$)/;
export function gazdaRapida(u) {
  const m = GAZDA_SIMPLA.exec(u);
  if (m) return m[1];
  try { return new URL(u).hostname.replace(/\.$/, '').toLowerCase(); } catch (e) { return ''; }
}
export const interzisHost = h => BANNED_HOSTS.test(String(h || '').replace(/\.$/, ''));
export function interzis(name, cc, urls) {
  const n = String(name || '').trim();
  if ((urls || []).some(u => interzisHost(gazdaRapida(u)))) return true;
  return BANNED_ANY.test(n) || ((cc === 'RU' || !cc) && BANNED_RU.test(n));
}

// folosire din alt limbaj: node scripts/interzise.mjs <intrare.json> <ieșire.json> cu {radio, tv} în forma catalogului
if (typeof process === 'object' && process.argv?.[1]?.endsWith('interzise.mjs')) {
  const {readFileSync, writeFileSync} = await import('node:fs');
  const [input, output] = process.argv.slice(2), d = JSON.parse(readFileSync(input, 'utf8'));
  const radio = d.radio.filter(r => !interzis(r[0], r[2], [r[1]])), tv = d.tv.filter(r => !interzis(r[0], r[1], r[3]));
  console.error(`posturi interzise în UE scoase: radio ${d.radio.length - radio.length}, tv ${d.tv.length - tv.length}`);
  writeFileSync(output, JSON.stringify({radio, tv}));
}
