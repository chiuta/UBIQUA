// SPDX-License-Identifier: Apache-2.0 — © 2026 Alexio
// Playlisturile publice ale autorului (suno.com/@echo_of_the_strings): numai titluri și identificatori, în date/suno.json.
// Redarea se face exclusiv prin playerul oficial Suno (suno.com/embed/<id>). Folosire: node scripts/suno.mjs <fișier>
import {writeFileSync, mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const B = 'https://studio-api.prod.suno.com/api/', PROFIL = 'echo_of_the_strings';
const get = async u => { for (let k = 0; ; k++) { const r = await fetch(u, {signal: AbortSignal.timeout(30000)}); if (r.ok) return r.json(); if (k > 4) throw new Error('Suno ' + r.status); await new Promise(x => setTimeout(x, 3000 * (k + 1))); } };

export async function suno(file) {
  const lists = new Map();
  for (let p = 1; p < 20; p++) {
    const j = await get(B + 'profiles/' + PROFIL + '?page=' + p + '&playlists_sort_by=created_at&clips_sort_by=created_at');
    const noi = (j.playlists || []).filter(l => l.is_public && !lists.has(l.id));
    noi.forEach(l => lists.set(l.id, l));
    if (!noi.length) break;
  }
  const out = [], versuri = {};
  for (const l of lists.values()) {
    const songs = [], seen = new Set();
    for (let p = 1; p < 30; p++) {
      const j = await get(B + 'playlist/' + l.id + '/?page=' + p);
      let n = 0;
      for (const {clip: c} of j.playlist_clips || []) {
        if (!c || seen.has(c.id)) continue;
        seen.add(c.id); n++;
        if (!(c.is_public && !c.is_trashed && c.handle === PROFIL)) continue;
        songs.push([c.id, String(c.title || 'fără titlu').slice(0, 120), Math.round(c.metadata?.duration || 0)]);
        const v = String((!c.metadata?.make_instrumental && c.metadata?.prompt) || '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim();
        if (v) versuri[c.id] = v.slice(0, 6000);
      }
      if (!n) break;
      await new Promise(x => setTimeout(x, 300));
    }
    if (songs.length) out.push({id: l.id, n: String(l.name).slice(0, 100), songs});
  }
  if (!out.length) throw new Error('Suno: niciun playlist');
  mkdirSync(dirname(file), {recursive: true});
  writeFileSync(file, JSON.stringify(out));
  writeFileSync(file.replace(/\.json$/, '-versuri.json'), JSON.stringify(versuri));
  return out;
}

if (typeof process === 'object' && process.argv?.[1]?.endsWith('suno.mjs')) {
  const l = await suno(process.argv[2] || 'app/date/suno.json');
  console.log(l.length, 'playlisturi,', new Set(l.flatMap(x => x.songs.map(s => s[0]))).size, 'piese');
}
