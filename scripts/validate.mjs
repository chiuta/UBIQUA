import {readFileSync} from 'node:fs';
import {community, notes} from './lib.mjs';
let failed = false;
for (const [file, check] of [['community/cameras.json', community], ['community/notes.json', notes]]) {
  const list = JSON.parse(readFileSync(file, 'utf8'));
  const {bad} = check(list);
  if (bad.length) { console.error(`${file}: intrări invalide (poziții):`, bad.join(', ')); failed = true; }
  else console.log(`${file}: ${list.length} intrări valide.`);
}
if (failed) process.exit(1);
