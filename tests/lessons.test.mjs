// Every lesson is complete, every exercise can be solved, and every lab can be passed and failed for the right reasons.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ITEMS, ROUTE, STAGES, item } from '../app/content/lessons/index.js';
import { COMPETENCIES } from '../app/js/engine/competency.js';
import { newEngagement } from '../app/js/engine/engagement.js';
import { ask } from '../app/js/engine/interview.js';
import { startPython } from '../lab/python-host.mjs';
import { tryScript } from '../app/js/engine/office.js';

const only = process.env.LESSON?.split(','), lessons = ITEMS.filter((i) => i.kind === 'lesson' && (!only || only.includes(i.id))), known = new Set(COMPETENCIES.map((c) => c.id));
const TYPES = new Set(['quiz', 'number', 'order', 'sort', 'lab', 'talk', 'scene', 'write', 'trial', 'table', 'paper', 'flow', 'chart']);
let py = null; const python = async () => (py ??= await startPython()); after(() => py?.stop());

test('the route names every lesson, client and real step exactly once', () => {
  assert.equal(new Set(ROUTE).size, ROUTE.length); assert.deepEqual([...ROUTE].sort(), ITEMS.map((i) => i.key).sort()); assert.equal(STAGES.length, 5);
  for (const k of ROUTE) assert.ok(item(k), k);
});

for (const i of lessons) test(`lesson: ${i.id}`, async (t) => {
  assert.ok(existsSync(new URL(`../app/content/lessons/${i.id}.js`, import.meta.url)), 'the file exists');
  const x = (await import(`../app/content/lessons/${i.id}.js`)).default;
  assert.ok(x.why?.length > 40 && x.outcomes?.length >= 3, 'says why it matters and what you can do afterwards'); assert.ok(x.competencies.length && x.competencies.every((c) => known.has(c)), 'counts towards real competencies');
  const blocks = x.body.filter((b) => typeof b !== 'string'), text = x.body.filter((b) => typeof b === 'string').join('\n'), ids = blocks.map((b) => b.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, 'exercise ids are unique'); assert.ok(blocks.filter((b) => !['table', 'paper', 'flow', 'chart'].includes(b.type)).length >= 3, 'has at least three exercises');
  assert.doesNotMatch(text, /—|\bsynerg|\bleverage\b|game.?chang|cutting.?edge|unlock/i, 'plain words');
  for (const [, href] of text.matchAll(/\]\((#[^)]+)\)/g)) { const id = href.replace(/^#lesson-/, ''); if (href.startsWith('#lesson-')) assert.ok(item(id), `the link to ${href} leads somewhere`); }
  for (const b of blocks) {
    assert.ok(TYPES.has(b.type), b.type); if (!['flow', 'chart'].includes(b.type)) assert.match(b.id ?? '', /^[a-z][a-z0-9-]*$/, 'has an id');
    if (b.type === 'quiz') { const right = b.options.filter((o) => o.ok).length; assert.ok(right >= 1 && right < b.options.length, `${b.id}: some right, some wrong`); assert.ok(b.options.every((o) => o.why), `${b.id}: every answer explains itself`); }
    if (b.type === 'number') { const a = typeof b.answer === 'function' ? b.answer() : b.answer, slack = b.within ?? Math.abs(a) * (b.share ?? 0.03); assert.ok(Number.isFinite(a), b.id); for (const n of b.near ?? []) { const v = typeof n.v === 'function' ? n.v() : n.v; assert.ok(Math.abs(v - a) > slack, `${b.id}: a common mistake is not accepted as right`); } assert.ok(b.why, b.id); }
    if (b.type === 'sort') { const bins = new Set(b.bins.map((y) => y.id)); assert.ok(b.items.every((y) => bins.has(y.bin) && y.why), b.id); assert.ok([...bins].every((y) => b.items.some((z) => z.bin === y)), `${b.id}: every bin is used`); }
    if (b.type === 'order') assert.ok(b.items.length >= 4 && new Set(b.items).size === b.items.length, b.id);
    if (b.type === 'scene') { assert.ok(b.steps.length >= 3 && b.steps.every((s) => s.options.length >= 2 && s.options.some((o) => o.ok === 1) && s.options.every((o) => o.why && o.ok >= 0 && o.ok <= 1)), b.id); assert.ok(b.steps.every((s) => b.people[s.who ?? b.who]), `${b.id}: somebody speaks`); }
    if (b.type === 'write') {
      for (const c of b.checks ?? []) { assert.ok(c.name && (c.min ?? c.max ?? c.has ?? c.not) != null, b.id); for (const r of [c.has, c.not]) if (r) assert.doesNotThrow(() => new RegExp(r, 'i'), `${b.id}: ${c.name}`); }
      const t = b.outline ?? '', n = (t.match(/\S+/g) ?? []).length; if (t) assert.ok((b.checks ?? []).some((c) => (c.min != null && n < c.min) || (c.has && !new RegExp(c.has, 'i').test(t))), `${b.id}: the empty outline does not pass by itself`);
    }
    if (b.type === 'trial') { assert.equal(blocks.find((y) => y.id === b.uses)?.type, 'write', 'the instructions are written in this lesson'); assert.equal(blocks.find((y) => y.id === b.paper)?.type, 'paper', 'and there is something to answer from'); }
    if (b.type === 'paper') assert.ok(b.title && b.text.length > 100 && /\.(txt|md|csv)$/.test(b.file), b.id);
    if (b.type === 'talk') { const p = b.client.people.find((y) => y.id === b.person); for (const g of b.goals) { const f = p.facts.find((y) => y.id === g.fact); assert.ok(f, g.fact); } const eng = newEngagement(b.client, { id: 't' }); for (const s of ['What happens when Abe has finished a bike?', 'What makes a Friday so busy?', 'What do people ring you about?']) ask(b.client, eng, b.person, s, {}); assert.ok(b.goals.every((g) => eng.facts[g.fact]), `${b.id}: three good questions are enough`); }
    if (b.type === 'lab') await t.test(`lab: ${b.id}`, async () => {
      const host = b.script ? null : await python(), run = (source) => (b.script ? tryScript(source, b) : host.exercise({ source, check: b.check, data: b.data })), first = await run(b.starter), best = await run(b.solution);
      assert.ok(!best.error, `the solution runs: ${JSON.stringify(best.error)}`); assert.ok(best.results.length >= 2, 'has at least two checks');
      for (const c of best.results) assert.ok(c.ok, `the solution passes “${c.name}”: ${c.message}`);
      assert.ok(first.error || first.results.some((c) => !c.ok), 'the starting version does not pass already'); assert.ok(b.hints?.length >= 1, 'has a hint');
    });
  }
});
