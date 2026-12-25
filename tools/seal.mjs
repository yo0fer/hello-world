// Turns readable client files in authoring/ (kept out of git) into sealed ones the platform loads.
//   node tools/seal.mjs            seal every client in authoring/
//   node tools/seal.mjs open ID    write authoring/ID.json from the sealed file. Spoils that client for you.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { seal, unseal } from '../app/js/engine/sealed.js';

const root = fileURLToPath(new URL('..', import.meta.url)), plain = join(root, 'authoring'), out = join(root, 'app/content/clients');
const [command, id] = process.argv.slice(2);

if (command === 'open') {
  mkdirSync(plain, { recursive: true });
  const file = join(plain, id + '.json');
  writeFileSync(file, JSON.stringify(unseal(readFileSync(join(out, id + '.sealed.txt'), 'utf8')), (k, v) => (v instanceof RegExp ? { $re: v.source, flags: v.flags } : v), 2));
  console.log(`Wrote ${file}`);
} else {
  if (!existsSync(plain)) { console.log('There is no authoring/ folder. Open a client first, or write a new one there.'); process.exit(0); }
  mkdirSync(out, { recursive: true });
  const revive = (v) => (v && typeof v === 'object' ? ('$re' in v ? new RegExp(v.$re, v.flags) : Array.isArray(v) ? v.map(revive) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)]))) : v);
  for (const f of readdirSync(plain).filter((x) => /^[a-z-]+\.(mjs|json)$/.test(x))) {
    const client = f.endsWith('.json') ? revive(JSON.parse(readFileSync(join(plain, f), 'utf8'))) : (await import(pathToFileURL(join(plain, f)))).default;
    if (!client?.id) continue;
    writeFileSync(join(out, client.id + '.sealed.txt'), seal(client));
    console.log(`Sealed ${client.id}`);
  }
}
