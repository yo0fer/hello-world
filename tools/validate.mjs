// Checks that every client is fair and solvable. Add --spoilers to see exactly what is wrong.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { unseal } from '../app/js/engine/sealed.js';
import { validate } from '../app/js/engine/validate.js';

const dir = fileURLToPath(new URL('../app/content/clients/', import.meta.url)), spoilers = process.argv.includes('--spoilers'), only = process.argv.slice(2).find((x) => !x.startsWith('--'));
let bad = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.sealed.txt') && (!only || x.startsWith(only)))) {
  const client = unseal(readFileSync(dir + f, 'utf8')), r = validate(client, { spoilers });
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${client.name}: ${r.reached} of ${r.of} facts reachable, ${client.truths.length} problems, revenue about $${Math.round(r.world.books.revenue / 1000)}K a month`);
  if (spoilers) console.log('     ', JSON.stringify(Object.fromEntries(Object.entries(r.sizes).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([a, b]) => [a, Math.round(b)]))]))));
  for (const p of r.problems) console.log('     - ' + p);
  bad += r.problems.length;
}
process.exitCode = bad ? 1 : 0;
