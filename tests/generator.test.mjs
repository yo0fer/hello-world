// Clients nobody has seen: whatever the dice say, the client is complete, fair, and gives nothing away at the door.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, draft, familyOf, makeClient } from '../app/js/engine/generator.js';
import { HOW, SHAPES, example, order, toTrade } from '../app/js/engine/makers/custom.js';
import { validate } from '../app/js/engine/validate.js';
import { seal, unseal } from '../app/js/engine/sealed.js';
import { reviewDiagnosis, MECHANISMS } from '../app/js/engine/findings.js';
import { advice, silent } from '../app/js/engine/mentor.js';
import { investigate } from './play.mjs';
import { WISHES } from './wishes.mjs';

const ROOM = 230_000, plain = (x) => JSON.parse(JSON.stringify(x, (k, v) => (v instanceof RegExp ? String(v) : v)));
/** Every sentence somebody will read, with the place it comes from. */
function* sentences(x, path = '') { if (typeof x === 'string') yield [path, x]; else if (x && typeof x === 'object' && !(x instanceof RegExp)) for (const [k, v] of Object.entries(x)) yield* sentences(v, `${path}.${k}`); }
const SLIPS = [[/undefined|NaN|\[object|\bnull\b|%%|\$\{|\{(last|town|first)\}/, 'a hole in the text'], [/\p{Extended_Pictographic}/u, 'an emoji'], [/ — |—/, 'a long dash'], [/\b(a) (?=[aeio]\w)(?!one\b|once\b|uni|euro)/i, '“a” before a vowel'], [/\b(\w{3,}) \1\b(?! that)/i, 'a doubled word']];
const SPOKEN = /\.(facts|greeting|lines|ask|about|text|title|say|debrief|rootCause|body|what|role|rebuttal|hints)\b/;
function slips(client) { const out = []; for (const [path, s] of sentences(plain(client))) if (SPOKEN.test(path)) for (const [re, name] of SLIPS) { const m = re.exec(s); if (m && !/^(ha|very|knock|no|yes|bye|that|had)$/i.test(m[1] ?? '')) out.push(`${name} in ${path}: …${s.slice(Math.max(0, m.index - 30), m.index + 40)}…`); } return out; }

test('the page offers every kind of business once', () => {
  assert.ok(KINDS.length >= 24); assert.equal(new Set(KINDS.map((k) => k.id)).size, KINDS.length); assert.equal(new Set(KINDS.map((k) => k.name)).size, KINDS.length);
  assert.deepEqual([...new Set(KINDS.map((k) => k.family))].sort(), HOW.map((f) => f.id).sort());
});

test('every kind of business can be made, plays by the rules and reads well', () => {
  for (const [i, k] of KINDS.entries()) {
    const { client, why } = makeClient({ seed: `check-${k.id}`, kind: k.id, tier: 1 + (i % 3) }); assert.ok(client, `${k.id}: ${why.join(' | ')}`);
    assert.ok(client.made && /^made[a-z0-9]+$/.test(client.id), `${k.id}: ${client.id}`);
    const sealed = seal(client); assert.ok(sealed.length < ROOM, `${k.id} takes ${sealed.length} characters`);
    const back = unseal(sealed); assert.deepEqual(plain(back), plain(client), `${k.id} changes when it is put away`); if (i % 6 === 0) assert.ok(validate(back).ok, `${k.id} does not survive being put away`); assert.deepEqual(slips(client), [], k.id);
  }
});

test('the same seed makes the same client, and another seed another one', () => {
  const a = draft({ seed: 'twice', kind: 'dental' }), b = draft({ seed: 'twice', kind: 'dental' }), c = draft({ seed: 'thrice', kind: 'dental' });
  assert.deepEqual(plain(a), plain(b)); assert.notEqual(a.id, c.id); assert.notEqual(a.brief.ask + a.people[0].name, c.brief.ask + c.people[0].name);
});

test('the trade does not say what is wrong, and neither does anything seen on the first day', () => {
  for (const kind of [KINDS.find((k) => k.family === 'service'), KINDS.find((k) => k.family === 'visits'), KINDS.find((k) => k.family === 'kitchen'), KINDS.find((k) => k.family === 'shop')]) {
    const seen = new Map();
    for (let i = 0; i < 24; i++) { const c = draft({ seed: `door-${i}`, kind: kind.id, tier: 2 }), main = c.truths.map((t) => t.mechanism).sort().join('+'), door = JSON.stringify([c.systems.map((s) => s.name), c.tables_open, c.people.map((p) => p.role), c.shadow.length > 0]); seen.set(main, (seen.get(main) ?? new Set()).add(door)); }
    assert.ok(seen.size >= 2, `${kind.id} always has the same problem`); assert.equal(new Set([...seen.values()].map((s) => [...s].sort().join())).size, 1, `${kind.id}: what can be seen on the first day differs with the problem`);
  }
});

test('a review of a new client says how well something is shown, never whether it is true', () => {
  const { client } = makeClient({ seed: 'quiet', kind: 'donuts', tier: 1 }), g = investigate(client), right = g.eng.diagnosis.results, truths = client.truths.flatMap((t) => [t.mechanism, ...(t.also ?? [])]);
  g.eng.findings[0].mechanism = MECHANISMS.find((m) => !truths.includes(m.id)).id; const wrong = reviewDiagnosis(client, g.world, g.eng);
  assert.equal(right.summary, wrong.summary); assert.deepEqual(right.each[0].shown, wrong.each[0].shown); assert.notEqual(right.each[0].truth, wrong.each[0].truth);
  const say = (r) => { g.eng.diagnosis.results = r; return advice({ client, eng: g.eng }); }; assert.deepEqual(say(right), say(wrong));
});

test('nobody helps with a final until it is over', () => {
  const { client } = makeClient({ seed: 'silent', kind: 'yarn', tier: 2 }), g = investigate({ ...client, final: true });
  assert.ok(silent(g.client, g.eng)); assert.equal(advice({ client: g.client, eng: g.eng }).length, 1); g.eng.stage = 'done'; assert.ok(!silent(g.client, g.eng)); assert.ok(advice({ client: g.client, eng: g.eng }).length > 1);
});

test('a business that a learner describes becomes a client like any other', () => {
  for (const [family, answer] of Object.entries(WISHES)) {
    const { trade, wrong } = toTrade(family, answer); assert.deepEqual(wrong, [], family);
    for (const tier of [1, 3]) { const { client, why } = makeClient({ seed: `wish-${tier}`, trade, tier }); assert.ok(client, `${family}: ${why.join(' | ')}`); assert.equal(client.industry, answer.industry); assert.deepEqual(slips(client), [], family); }
  }
});

test('the example an AI is given is itself a good answer, and the request does not mention problems', () => {
  for (const { id } of HOW) {
    const ex = JSON.parse(JSON.stringify(example(id))), made = toTrade(id, ex); assert.deepEqual(made.wrong, [], id); assert.deepEqual(Object.keys(ex).sort(), Object.keys(SHAPES[id]).sort(), id);
    const asked = order(id, 'a shop that mends umbrellas'); assert.ok(asked.length < 12_000, `${id}: ${asked.length}`); for (const m of MECHANISMS) assert.ok(!asked.includes(m.id), `${id} mentions ${m.id}`);
  }
});

test('an answer with holes is turned away, and it says where they are', () => {
  const broken = (family, change) => { const x = JSON.parse(JSON.stringify(WISHES[family])); change(x); return toTrade(family, x); };
  for (const [family, change, where] of [['service', (x) => { delete x.urgent; }, 'urgent'], ['service', (x) => { x.services.pop(); }, 'services'], ['service', (x) => { x.services[1].low = 'cheap'; }, 'services[1].low'], ['visits', (x) => { x.privateWords = 'skin'; }, 'privateWords'], ['kitchen', (x) => { x.items[0] = 'candle'; }, 'items[0]'], ['shop', (x) => { x.averageSale = null; }, 'averageSale'], ['service', (x) => { x.emergencies[0] = { text: x.services[0].problems[0] }; }, 'emergencies']]) {
    const r = broken(family, change); assert.equal(r.trade, null, where); assert.ok(r.wrong.some((w) => w.startsWith(where)), `${where}: ${r.wrong.join(' | ')}`);
  }
  assert.equal(toTrade('shop', null).trade, null); assert.equal(toTrade('shop', 'Sure! Here is a shop').trade, null);
});

test('odd but usable answers are put right', () => {
  const x = JSON.parse(JSON.stringify(WISHES.shop)); Object.assign(x, { averageSale: '$1,000,000', daysBetweenVisits: -4, margin: 7, prop: 'spaceship', event: 'Fly-tying\u0000 night — with <b>pizza</b>', extra: 'ignored' });
  const { trade } = toTrade('shop', x); assert.equal(trade.order.median, 140); assert.equal(trade.every.median, 18); assert.equal(trade.margin, 0.6); assert.equal(trade.prop, 'van'); assert.ok(!/[\u0000—]/.test(trade.event)); assert.ok(!('extra' in trade));
  assert.ok(familyOf('coffee'));
});
