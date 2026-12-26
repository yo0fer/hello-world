// How well do the simulated people understand a question?
//   node tools/listening.mjs          measure, on questions from somebody who had not seen the examples
// First ordinary questions to invented clients, from tools/questions.txt. Never add those to the examples: then they measure nothing.
// Then questions to the written clients. Those need authoring/ (see tools/seal.mjs restore, which spoils the clients for you).
//   node tools/listening.mjs learn    also find out how much each signal should count, for WEIGHTS in app/js/engine/listen.js
// Prints numbers only.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { unseal } from '../app/js/engine/sealed.js';
import { listener, SIGNALS, WEIGHTS } from '../app/js/engine/listen.js';
import { newEngagement } from '../app/js/engine/engagement.js';
import { ask } from '../app/js/engine/interview.js';
import { fresh } from './fresh.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), held = join(root, 'authoring/like/held'), learn = process.argv[2] === 'learn', F = SIGNALS.length;
const n = fresh(), pc = (x) => `${Math.round(100 * x / n.all)}%`; console.log(`Ordinary questions to invented clients: ${pc(n.right)} answered, ${pc(n.back)} asked back with the right subject, ${pc(n.wrong)} answered wrongly, ${pc(n.nothing)} not understood, of ${n.all}.`);
if (!existsSync(held)) { console.log('There is no authoring/ folder here, and the questions to the written clients are in it.'); process.exit(0); }
const sets = []; for (const file of readdirSync(held).filter((f) => f.endsWith('.mjs'))) { const id = file.slice(0, -4); sets.push({ id, client: unseal(readFileSync(join(root, `app/content/clients/${id}.sealed.txt`), 'utf8')), questions: (await import(pathToFileURL(join(held, file)))).default }); }
const share = (n, of) => `${Math.round(n / Math.max(1, of) * 100)}%`.padStart(4), total = (row, w) => row.reduce((s, v, i) => s + v * w[i], 0);

/** A question as rows of signals, one per fact, and which of them would be a good answer. */
const asked = (set) => { const ears = listener(set.client); return set.questions.filter((q) => q.fits.length).map((q) => { const list = ears.signals(q.to, q.q); return { rows: list.map((x) => x.x), good: list.map((x) => q.fits.includes(x.fact.id)), weight: 1 }; }); };
/** Every fact's first example, while it is left out. Easier than a real question, so it counts for less. */
const examples = (set) => { const ears = listener(set.client); return set.client.people.flatMap((p) => p.facts.filter((f) => f.like?.length).map((f) => { const list = ears.signals(p.id, f.like[0], `${f.id}/0`); return { rows: list.map((x) => x.x), good: list.map((x) => x.fact.id === f.id), weight: 0.2 }; })); };
const rate = (list, w) => { let one = 0, two = 0; for (const q of list) { const order = q.rows.map((r, i) => [total(r, w), i]).sort((a, b) => b[0] - a[0]); if (q.good[order[0][1]]) one++; if (order.slice(0, 2).some(([, i]) => q.good[i])) two++; } return [one, two, list.length]; };
/** Softmax over the facts of one person, fitted with Adam. */
function fitted(list, steps = 250) {
  const w = new Array(F).fill(0), m = [...w], v = [...w], all = list.reduce((s, q) => s + q.weight, 0);
  for (let t = 1; t <= steps; t++) {
    const g = new Array(F).fill(0);
    for (const q of list) { const z = q.rows.map((r) => total(r, w)), top = Math.max(...z), e = z.map((x) => Math.exp(x - top)), sum = e.reduce((a, b) => a + b, 0), right = e.reduce((a, x, i) => a + (q.good[i] ? x : 0), 0); q.rows.forEach((r, i) => { const d = ((q.good[i] ? e[i] / right : 0) - e[i] / sum) * q.weight; if (d) for (let k = 0; k < F; k++) g[k] += d * r[k]; }); }
    for (let k = 0; k < F; k++) { const d = g[k] / all - 0.003 * w[k]; m[k] = 0.9 * m[k] + 0.1 * d; v[k] = 0.99 * v[k] + 0.01 * d * d; w[k] += 0.15 * (m[k] / (1 - 0.9 ** t)) / (Math.sqrt(v[k] / (1 - 0.99 ** t)) + 1e-6); }
  }
  return w;
}

console.log('A question in a fresh conversation, and what comes back:');
for (const { id, client, questions } of sets) {
  const n = { right: 0, back: 0, offered: 0, wrong: 0, nothing: 0, idle: 0 }; let on = 0, off = 0;
  for (const q of questions) { const eng = newEngagement(client); eng.people[q.to].trust = 6; for (let i = 0; i < 6; i++) eng.facts['before' + i] = {}; const t = ask(client, eng, q.to, q.q), got = [...t.facts.map((f) => f.id), t.held?.id].filter(Boolean), offered = t.others.some((o) => q.fits.includes(o.id)); if (!q.fits.length) { off++; if (got.length) n.idle++; continue; } on++; n[got.some((k) => q.fits.includes(k)) ? 'right' : offered && !got.length ? 'back' : offered ? 'offered' : got.length ? 'wrong' : 'nothing']++; }
  console.log(`  ${id.padEnd(12)} ${String(on).padStart(3)} questions: ${share(n.right, on)} answered, ${share(n.back, on)} asked back with the right subject, ${share(n.offered, on)} answered wrongly with the right subject offered, ${share(n.wrong, on)} wrong, ${share(n.nothing, on)} not understood. Of ${off} that nobody can answer, ${share(n.idle, off)} got an answer.`);
}
const lists = sets.map(asked), sum = (r) => r.reduce((a, x) => a.map((y, i) => y + x[i]), [0, 0, 0]), show = ([one, two, n]) => `${share(one, n)} first, ${share(two, n)} among the first two, of ${n}`;
console.log(`The right fact comes: ${show(sum(lists.map((l) => rate(l, WEIGHTS))))}`);
if (learn) {
  const extra = sets.map(examples); console.log(`Learned on the others, tried on the one left out: ${show(sum(lists.map((l, i) => rate(l, fitted([...lists, ...extra].filter((_, j) => j % sets.length !== i).flat())))))}`);
  const w = fitted([...lists, ...extra].flat()); console.log('Learned on all of them:'); SIGNALS.forEach((s, i) => console.log(`  ${s.padEnd(26)} ${w[i].toFixed(1).padStart(5)}   now ${WEIGHTS[i]}`));
}
