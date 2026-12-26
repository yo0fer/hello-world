// What the pages say about numbers: the way to the true gain, what cost points, and whether a promised alarm was really there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clients, clone } from './helpers.mjs';
import { deliver, investigate, negotiate, offer, report, sealedSolution } from './play.mjs';
import { startPython } from '../lab/python-host.mjs';
import { solution } from '../app/js/engine/proposal.js';
import { createSession, runSession } from '../app/js/engine/runner.js';
import { incidentsFor, observed } from '../app/js/engine/pilot.js';
import { addsUp, countOf, fromTable, meaning, together } from '../app/js/engine/reading.js';
import { beforeAfter } from '../app/js/engine/portfolio.js';
import { scored } from '../app/js/engine/competency.js';

const JUNK = /undefined|\bNaN\b|\[object|Infinity|\bnull\b/;

test('a score is a hundred less what was missing, the largest first', () => {
  assert.deepEqual(scored([]), { score: 1, why: [] });
  const s = scored([[0.1, 'b'], [0.3, 'a'], [0, 'nothing'], [0.02, 'too little to mention'], [0.05, '']]);
  assert.equal(s.score.toFixed(2), '0.53'); assert.deepEqual(s.why, [{ points: 30, text: 'a' }, { points: 10, text: 'b' }]); assert.equal(scored([[0.9, 'a'], [0.9, 'b']]).score, 0);
});

/** One engagement with four weeks behind it, in which the messages of customers are answered by a program. */
async function played(python, { source = (x) => x, choice } = {}) {
  for (const base of clients) for (const t of base.truths) {
    const g = investigate(clone(base), t.id), p = offer(g); if (!negotiate(g, p) || solution(p.agreed.solution).surface !== 'intake') continue;
    await deliver(g, p, { python, source: source(sealedSolution(base.id, 'intake')), choice }); return { g, p };
  }
  throw new Error('no client has such a program');
}

test('a promised alarm is tried, and the program has to call for help', async (t) => {
  const python = await startPython(); t.after(() => python.stop());
  const client = clients.find((c) => c.surfaces.intake), { world } = investigate(clone(client)), week = async (source, probe) => { const s = createSession(clone(client), world, 'intake', { mode: 'pilot', week: 1, notes: { change: 'slot', probe } }); await python.load(source, s.entry); return runSession(s, python); };
  const careful = sealedSolution(client.id, 'intake'), guard = /    if not all\(slot\.get[\s\S]*?\n        return\n/; assert.match(careful, guard);
  const without = careful.replace(guard, ''), silent = 'async def handle(msg, shop, ai):\n    return None\n', blind = 'async def handle(msg, shop, ai):\n    shop.reply("Hello, this is the automated assistant. You are booked.")\n';
  assert.equal((await week(careful, true)).probe, 'handed'); assert.equal((await week(without, true)).probe, 'stopped'); assert.equal((await week(silent, true)).probe, 'silent'); assert.equal((await week(blind, true)).probe, 'answered');
  // the extra request counts for nothing: not in the score, not in the money, not in the numbers
  const a = await week(careful, true), b = await week(careful, false); assert.equal(b.probe, null); assert.equal(a.cases.length, b.cases.length); assert.equal(Math.round(a.effect.benefit), Math.round(b.effect.benefit)); assert.equal(a.grade.score, b.grade.score); assert.deepEqual(a.seen, b.seen);
});

test('whoever promises an alarm and has none is told so, and it costs something', async (t) => {
  const python = await startPython(); t.after(() => python.stop());
  const alarm = (e) => (e.choices.find((c) => c.alert) ?? [...e.choices].sort((a, b) => b.score - a.score)[0]).id, bare = (x) => x.replace(/    if not all\(slot\.get[\s\S]*?\n        return\n/, '');
  const kept = await played(python, { choice: alarm }), broken = await played(python, { choice: alarm, source: bare }), at = incidentsFor(kept.g.client, kept.p.agreed).findIndex((e) => e?.change); assert.ok(at >= 0);
  assert.ok(incidentsFor(kept.g.client, kept.p.agreed)[at].choices.some((c) => c.alert), 'one of the choices promises an alarm');
  assert.equal(kept.p.pilot.weeks[at].probe, 'handed'); assert.equal(broken.p.pilot.weeks[at].probe, 'stopped'); assert.equal(kept.p.pilot.weeks.filter((w) => w.probe).length, 1, 'it is tried once');
  const change = ({ g, p }) => report(g, p).entries.find((e) => e.c === 'change'), good = change(kept), bad = change(broken); assert.ok(good.score > bad.score); assert.match(bad.why.map((x) => x.text).join(' '), /did not do what you had promised/);
});

test('careless work is told what it is missing', async (t) => {
  const python = await startPython(); t.after(() => python.stop());
  const { g, p } = await played(python); g.eng.hints = 3; const { judged, entries } = report(g, p, { monthly: 90000, low: 0, high: 0, method: 'none', caveats: [], advice: 'stop' }), of = (c) => entries.find((e) => e.c === c), text = (c) => of(c).why.map((x) => x.text).join(' ');
  assert.ok(judged.score < 0.3); assert.match(text('measurement'), /\$90,000/); assert.match(text('measurement'), /comparison/); assert.match(text('measurement'), /careful about/); assert.match(text('measurement'), /advice/); assert.match(text('discovery'), /open ones/); assert.match(text('discovery'), /3 hints/);
});

test('a report that says what the table says is not called overclaiming', async (t) => {
  const python = await startPython(); t.after(() => python.stop()); const { judgeReport, truth } = await import('../app/js/engine/pilot.js');
  const { g, p } = await played(python), real = truth(p).monthly, claim = (monthly, table) => judgeReport(g.client, g.eng, p, { monthly, method: 'before', caveats: ['short'], advice: 'keep' }, { table });
  assert.ok(claim(real * 1.7, real * 1.65).accuracy >= 0.9); assert.match(claim(real * 1.7, real * 1.65).lines.join(' '), /chance/); assert.ok(claim(real * 1.7, null).accuracy < 0.5); assert.ok(claim(real * 1.7, real * 3).accuracy < 0.5); assert.equal(claim(real, real * 3).accuracy, 1);
});

test('weeks that were played before these numbers existed can still be read', async (t) => {
  const python = await startPython(); t.after(() => python.stop());
  for (const base of clients.slice(0, 3)) {
    const g = investigate(clone(base)), p = offer(g); if (!negotiate(g, p)) continue; const { surface } = solution(p.agreed.solution); await deliver(g, p, { python, source: surface ? sealedSolution(base.id, surface) : null });
    for (const w of p.pilot.weeks) { delete w.split; delete w.probe; for (const l of w.lines ?? []) delete l.once; for (const r of w.seen?.rows ?? []) { delete r.n; delete r.of; } }
    const read = fromTable(p, g.world), sum = addsUp(p), words = [together(p), read?.text ?? '', ...observed(p).rows.flatMap((r) => [countOf(r), meaning(p, r.id)]), ...beforeAfter(p).map((r) => `${r.after}`)]; assert.equal(sum.split, null); assert.equal(together(p), '');
    for (const x of words) assert.ok(!JUNK.test(x), x); assert.ok(report(g, p).entries.length >= 8);
  }
});
