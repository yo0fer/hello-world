// Turns readable client files in authoring/ (kept out of git) into sealed ones the platform loads.
//   node tools/seal.mjs            seal every client in authoring/
//   node tools/seal.mjs open ID    write authoring/ID.json from the sealed file. Spoils that client for you.
//   node tools/seal.mjs keep       pack the whole authoring/ folder into tools/sources.sealed.txt, so that git has a copy
//   node tools/seal.mjs restore    unpack that copy into authoring/ again. Spoils every client for you.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { seal, solutionFile, unseal } from '../app/js/engine/sealed.js';
import { withQuestions } from './questions.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), plain = join(root, 'authoring'), out = join(root, 'app/content/clients');
const packed = join(root, 'tools/sources.sealed.txt');
const [command, id] = process.argv.slice(2);

if (command === 'keep') {
  const files = {};
  for (const f of readdirSync(plain, { recursive: true, withFileTypes: true })) if (f.isFile()) { const path = join(f.parentPath ?? f.path, f.name); files[relative(plain, path).split(sep).join('/')] = readFileSync(path, 'utf8'); }
  const text = gzipSync(JSON.stringify(Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)))), { level: 9 }).toString('base64');
  writeFileSync(packed, `# The authors' working files. They contain every answer. See tools/seal.mjs.\n${text.replace(/.{1,120}/g, '$&\n')}`);
  console.log(`Packed ${Object.keys(files).length} files.`);
} else if (command === 'restore') {
  const files = JSON.parse(gunzipSync(Buffer.from(readFileSync(packed, 'utf8').replace(/^#.*\n/gm, ''), 'base64')));
  let n = 0;
  for (const [name, text] of Object.entries(files)) {
    const path = resolve(plain, name);
    if (!path.startsWith(plain + sep)) throw new Error(`${name} would end up outside authoring/.`);
    // Whatever is there already may be newer. Only an empty place is filled.
    if (existsSync(path)) { if (readFileSync(path, 'utf8') !== text) console.log(`Kept your own ${name}, which differs from the packed one.`); continue; }
    mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); n++;
  }
  console.log(`Unpacked ${n} files into authoring/.`);
} else if (command === 'open') {
  mkdirSync(plain, { recursive: true });
  const file = join(plain, id + '.json');
  writeFileSync(file, JSON.stringify(unseal(readFileSync(join(out, id + '.sealed.txt'), 'utf8')), (k, v) => (v instanceof RegExp ? { $re: v.source, flags: v.flags } : v), 2));
  console.log(`Wrote ${file}`);
} else {
  if (!existsSync(plain)) { console.log('There is no authoring/ folder. Open a client first, or write a new one there.'); process.exit(0); }
  mkdirSync(out, { recursive: true });
  const revive = (v) => (v && typeof v === 'object' ? ('$re' in v ? new RegExp(v.$re, v.flags) : Array.isArray(v) ? v.map(revive) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)]))) : v);
  const street = [], outside = (c) => ({ id: c.id, name: c.name, short: c.short, industry: c.industry, place: c.place, tier: c.tier, look: c.look, people: c.people.length });
  for (const f of readdirSync(plain).filter((x) => /^[a-z-]+\.(mjs|json)$/.test(x) && x !== 'check.mjs')) {
    const bare = f.endsWith('.json') ? revive(JSON.parse(readFileSync(join(plain, f), 'utf8'))) : (await import(pathToFileURL(join(plain, f)))).default;
    if (!bare?.id) continue; const client = await withQuestions(bare, join(plain, 'like'));
    writeFileSync(join(out, client.id + '.sealed.txt'), seal(client));
    street.push(outside(client));
    console.log(`Sealed ${client.id}`);
  }
  // What anybody can see from the sidewalk, in the order they are best taken on.
  const order = (c) => c.tier * 10 + ['okafor', 'lakeline', 'brightcrumb', 'juniper', 'ironwood', 'harbor'].indexOf(c.id);
  writeFileSync(join(out, 'index.json'), JSON.stringify(street.sort((a, b) => order(a) - order(b)), null, 1) + '\n');
  // Reference solutions, shown after the debrief and used by the tests.
  const from = join(plain, 'solutions'), to = join(root, 'app/content/solutions');
  if (existsSync(from)) { const keep = new Set(); mkdirSync(to, { recursive: true });
    for (const f of readdirSync(from).filter((x) => x.endsWith('.py'))) { const [who, surface] = f.split('.'), file = solutionFile(who, surface); keep.add(file); writeFileSync(join(to, file), seal({ source: readFileSync(join(from, f), 'utf8') })); }
    for (const f of readdirSync(to)) if (f.endsWith('.sealed.txt') && !keep.has(f)) rmSync(join(to, f)); }
}
