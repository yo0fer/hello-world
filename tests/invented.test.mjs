// The people of invented clients: they know their own subjects, have something to say to ordinary questions, and go on with a story.
// The names of these tests and their messages say nothing about what can be wrong at a client.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, draft } from '../app/js/engine/generator.js';
import { listener } from '../app/js/engine/listen.js';
import { ORDINARY } from '../app/js/engine/ordinary.js';
import { newEngagement } from '../app/js/engine/engagement.js';
import { ask } from '../app/js/engine/interview.js';
import { fresh } from '../tools/fresh.mjs';

const PARTS = 4, size = Math.ceil(KINDS.length / PARTS);
for (let part = 0; part < PARTS; part++) test(`invented clients, part ${part + 1} of ${PARTS}: people understand ordinary questions, and their own`, () => {
  for (const [i, kind] of KINDS.slice(part * size, (part + 1) * size).entries()) {
    const c = draft({ seed: `ears-${part}-${i}`, kind: kind.id, tier: 1 + ((part + i) % 3) }), ears = listener(c), said = new Set(); let all = 0, home = 0, plain = 0, right = 0;
    for (const p of c.people) {
      const boss = p.id === c.brief.from;
      for (const e of ORDINARY) {
        if (e.boss && !boss) continue; const meant = p.facts.filter((f) => f.every?.includes(e.id)); assert.ok(meant.length, `${kind.id}, ${p.role}: nothing about “${e.id}”`);
        for (const q of e.like.slice(0, 6)) { plain++; if (meant.includes(ears.rank(p.id, q)[0].fact)) right++; }
      }
      for (const f of p.facts) {
        for (const q of (f.like ?? []).filter((_, j) => j % 4 === part)) { all++; if (ears.rank(p.id, q)[0].fact.id === f.id) home++; }
        if (!f.id.startsWith(`${p.id}-small-`)) { assert.ok(f.like?.length, `${kind.id}: an answer without examples`); continue; }
        assert.ok(f.optional && !f.tags?.length && !f.opens?.length && !f.note, 'small talk that ends up in the notes'); assert.ok(!said.has(f.say), `${kind.id}: two people say the same`); said.add(f.say);
      }
    }
    assert.ok(home >= all * 0.95, `${kind.id}: ${home} of ${all} questions lead to their own answer`); assert.ok(right >= plain * 0.95, `${kind.id}: ${right} of ${plain} ordinary questions lead to the answer that is meant for them`);
  }
});

test('a chat with the people of an invented client', () => {
  for (const kind of [KINDS[1], KINDS[9], KINDS[16], KINDS[22]]) {
    const c = draft({ seed: 'chat', kind: kind.id, tier: 2 });
    for (const p of c.people) {
      const eng = newEngagement(c), say = (q) => ask(c, eng, p.id, q);
      assert.equal(say('Hi! Do you have a minute?').kind, 'hello');
      for (const q of ['What do you do here?', 'How long have you worked here?', 'What is the most annoying part of your day?', 'What happens when you are away?']) { const t = say(q); assert.equal(t.facts.length > 0 || t.kind === 'again' || t.kind === 'held', true, `${p.role}, “${q}”: ${t.kind}`); }
      assert.ok(['fact', 'held', 'done', 'redirect'].includes(say('And then?').kind)); assert.equal(say('Thanks, that helps.').kind, 'warm'); assert.equal(say('See you tomorrow.').kind, 'bye');
    }
  }
});

test('ordinary questions in new words: mostly answered or asked back, hardly ever answered wrongly', () => {
  const n = fresh(KINDS.filter((_, i) => i % 5 === 0)), share = (x) => x / n.all, say = JSON.stringify(n);
  assert.ok(share(n.right) > 0.36, say); assert.ok(share(n.right + n.back) > 0.7, say); assert.ok(share(n.wrong) < 0.06, say);
});
