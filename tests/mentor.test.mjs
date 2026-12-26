// The mentor without an AI: useful at every point, and never a step ahead of the learner.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clients, clone } from './helpers.mjs';
import { buildWorld } from '../app/js/engine/world.js';
import { newEngagement, pin } from '../app/js/engine/engagement.js';
import { advice, situation } from '../app/js/engine/mentor.js';
import { ask } from '../app/js/engine/interview.js';
import { joined } from '../app/js/ai/voice.js';

const start = (c) => { const client = clone(c); return { client, world: buildWorld(client), eng: newEngagement(client, { at: '2026-10-05' }), project: null }; };
const titles = (g) => advice(g).map((a) => a.title).join(' | ');

test('a beginner is sent to people first, then to records', () => {
  const g = start(clients[0]); assert.match(titles(g), /^Begin with/);
  const [a, b] = g.client.people; for (const q of ['Walk me through a normal week.', 'Tell me about the last time something went wrong.', 'What takes longer than it should?']) ask(g.client, g.eng, a.id, q);
  assert.match(titles(g), /does the work/); for (const p of g.client.people) { g.eng.people[p.id].today = 0; ask(g.client, g.eng, p.id, 'Walk me through a normal day, from the start.'); ask(g.client, g.eng, p.id, 'What happens when it gets really busy?'); }
  assert.doesNotMatch(titles(g), /does the work/); assert.ok(b);
  pin(g.eng, { kind: 'said', person: a.id, title: 'One' }); pin(g.eng, { kind: 'said', person: a.id, title: 'Two' }); assert.match(advice({ ...g }).map((x) => x.title).concat(titles(g)).join(), /watch|number/);
});
test('yes-or-no questions and early offers are noticed', () => {
  const g = start(clients[0]), id = g.client.people[0].id; g.eng.people[id].today = -500;
  for (const q of ['Is it busy?', 'Do you have a computer?', 'Are you happy?', 'Is it slow?', 'Do people call?', 'I can build you an AI chatbot that fixes this.']) ask(g.client, g.eng, id, q);
  const all = advice(g).map((a) => a.title).join(' | '); assert.match(all, /Keep your ideas|yes-or-no|closed up/);
});
test('every stage has something useful to say, in at most three points', () => {
  for (const stage of ['discovery', 'proposal', 'build', 'pilot', 'report', 'done']) for (const c of clients) {
    const g = start(c); g.eng.stage = stage; g.project = stage === 'discovery' ? null : { proposal: {}, rounds: [], build: { runs: 1, best: 20, source: 'x', tests: { mode: 'dev', score: 20, passed: false, checks: [{ id: 'a', name: 'Answers everybody', hits: 1, total: 9, passed: false }, { id: 'b', name: 'Leaves people alone who said stop', hits: 1, total: 2, passed: false, critical: true }] } } };
    const list = advice(g); assert.ok(list.length >= 1 && list.length <= 3, stage); assert.ok(list.every((a) => a.title && a.text.length > 30 && !/undefined|NaN/.test(a.title + a.text)));
    if (stage === 'build') assert.match(list[0].title, /said stop/, 'what protects customers comes first');
    assert.ok(situation(g).length < 24001);
  }
});
test('causes are only discussed after the debrief', () => {
  for (const c of clients) { const g = start(c), t = g.client.truths[0]; g.eng.stage = 'done'; assert.ok(!situation(g).includes(t.rootCause)); g.eng.debriefed = true; assert.ok(situation(g).includes(t.rootCause)); }
});
test('spoken words are added to what is already written', () => {
  assert.equal(joined('', ' Tell me'), 'Tell me'); assert.equal(joined('Tell me', 'about it'), 'Tell me about it'); assert.equal(joined('Tell me', ' about it'), 'Tell me about it'); assert.equal(joined('Tell me ', 'more'), 'Tell me more'); assert.equal(joined('Tell me', ', please'), 'Tell me, please');
});
