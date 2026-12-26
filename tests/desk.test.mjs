// What the page does with news from the lab: passed exercises count towards skills once, and stay when the progress moves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAB } from '../app/content/lab.js';
import { EXERCISES } from '../lab/clients.mjs';
import { item } from '../app/content/lessons/index.js';
import { COMPETENCIES, profile } from '../app/js/engine/competency.js';
import { passed, takeOver } from '../app/js/desk.js';

function page() {
  const docs = new Map(), p = { lessons: {}, entries: [], prefs: {}, application: {} };
  return { store: { get: (id) => docs.get(id) ?? null, put: (id, d) => docs.set(id, structuredClone(d)) }, profile: () => p, saveProfile() {}, now: () => '2026-09-01', p };
}
const desk = (exercises, source = 'print(1)') => ({ exercises, exercise: async () => ({ source }) }), done = (at) => ({ checks: 8, on: at.slice(0, 10), at });

test('page and lab know the same five exercises, with real files, lessons and skills', () => {
  assert.deepEqual(LAB.map((x) => x.id), EXERCISES);
  for (const x of LAB) { assert.ok(readFileSync(new URL(`../lab/python/${x.file}`, import.meta.url), 'utf8').includes(`check.py ${x.id}`), x.file); assert.equal(item(x.lesson).kind, 'lesson'); for (const c of x.shows) assert.ok(COMPETENCIES.some((y) => y.id === c), c); }
});
test('a passed exercise counts once, however often the page looks', async () => {
  const app = page(), d = desk({ api: done('2026-09-01T10:00:00Z') });
  assert.equal(await takeOver(app, d), true); assert.equal(await takeOver(app, d), false); assert.equal(app.p.entries.length, 1); assert.equal(app.p.entries[0].from, 'lab'); assert.equal(app.p.entries[0].real, false);
  d.exercises.agent = done('2026-09-02T10:00:00Z'); assert.equal(await takeOver(app, d), true); assert.equal(app.p.entries.length, 3); assert.deepEqual(passed(app).map((x) => x.id), ['api', 'agent']); assert.equal(passed(app)[0].source, 'print(1)');
  // Without a client, exercises never show more than a beginning.
  assert.ok(profile(app.p.entries).every((c) => c.level <= 1));
});
test('passing again brings the newer program, and an empty lab takes nothing away', async () => {
  const app = page(); await takeOver(app, desk({ mcp: done('2026-09-01T10:00:00Z') }, 'old')); assert.equal(await takeOver(app, desk({ mcp: done('2026-09-03T10:00:00Z') }, 'new')), true); assert.equal(passed(app)[0].source, 'new');
  assert.equal(await takeOver(app, desk({})), false); assert.equal(passed(app).length, 1);
});
