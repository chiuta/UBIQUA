// generează poly_names.js: nume de țări/limbi (ro, en) pentru motoare fără Intl.DisplayNames și clase de litere/cifre/semne pentru motoare fără \p{…}
const fs = require('fs');
const AL = 'abcdefghijklmnopqrstuvwxyz';
const out = {};
for (const loc of ['ro', 'en']) {
  const R = new Intl.DisplayNames([loc], {type: 'region', fallback: 'none'}), L = new Intl.DisplayNames([loc], {type: 'language', fallback: 'none'});
  const reg = {}, lang = {};
  for (const a of AL) for (const b of AL) {
    const C = (a + b).toUpperCase(); let n = R.of(C); if (n && n !== C) reg[C] = n;
    n = L.of(a + b); if (n && n !== a + b) lang[a + b] = n;
  }
  const radio = JSON.parse(fs.readFileSync(__dirname + '/src/radio.json')), feeds = JSON.parse(fs.readFileSync(__dirname + '/src/feeds.json'));
  const codes = new Set();
  for (const f of feeds) for (const c of f.languages || []) codes.add(c);
  for (const c of ['ron','rum','eng','fra','fre','deu','ger','ita','spa','por','rus','ukr','pol','ces','cze','slk','slo','hrv','srp','bul','ell','gre','hun','tur','ara','heb','hin','ben','urd','fas','per','zho','chi','jpn','kor','vie','tha','ind','msa','may','swa','amh','nld','dut','swe','nor','dan','fin','est','lav','lit','slv','mkd','mac','sqi','alb','hye','arm','kat','geo','aze','kaz','uzb','mon','nep','sin','tam','tel','mal','kan','mar','guj','pan','afr','isl','ice','gle','cym','wel','eus','baq','cat','glg','mlt','ltz','bos','cnr','yid','rom','lat']) codes.add(c);
  for (const c of codes) if (c.length === 3) { const n = L.of(c); if (n && n !== c) lang[c] = n; }
  out[loc] = {region: reg, language: lang};
}
const pack = o => Object.entries(o).map(([k, v]) => k + ':' + v).join('|');
const data = {};
for (const loc in out) data[loc] = {region: pack(out[loc].region), language: pack(out[loc].language)};
// clase Unicode (literele, cifrele, semnele) ca intervale pentru expresii regulate cu steagul u
const hex = c => c > 0xffff ? '\\u{' + c.toString(16) + '}' : '\\u' + c.toString(16).padStart(4, '0');
const cls = re => { let s = '', a = -1; for (let c = 0; c <= 0x3134f; c++) { const ok = c < 0xd800 || c > 0xdfff ? re.test(String.fromCodePoint(c)) : false; if (ok) { if (a < 0) a = c } else if (a >= 0) { const z = c - 1; s += z === a ? hex(a) : hex(a) + '-' + hex(z); a = -1 } } return s };
const U = {L: cls(/\p{L}/u), N: cls(/\p{N}/u), M: cls(/\p{M}/u)};
console.log('L', U.L.length, 'N', U.N.length, 'M', U.M.length);
const src = '/* generat de gen-poly-names.js: nume de țări și limbi (Unicode CLDR, © Unicode, Inc., licența Unicode-3.0) pentru televizoare fără Intl.DisplayNames, clase Unicode pentru cele fără \\p{…} */\n' +
  'window.UBQ_NAMES=' + JSON.stringify(data) + ';\nwindow.UBQ_UC=' + JSON.stringify(U) + ';\n';
fs.writeFileSync(__dirname + '/poly_names.js', src);
console.log('poly_names.js', src.length, 'octeți;', Object.keys(out.ro.region).length, 'țări', Object.keys(out.ro.language).length, 'limbi');
