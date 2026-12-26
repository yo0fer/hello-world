import test from 'node:test';
import assert from 'node:assert/strict';
import { u, poisson, tri, weighted, rng, normal } from '../app/js/engine/rng.js';
import * as D from '../app/js/engine/dates.js';
import * as F from '../app/js/engine/format.js';

test('randomness is fixed by its keys and evenly spread', () => {
  assert.equal(u(7, 'call', 12), u(7, 'call', 12));
  assert.notEqual(u(7, 'call', 12), u(7, 'call', 13));
  assert.notEqual(u(7, 'call', 12), u(8, 'call', 12));
  const xs = Array.from({ length: 20000 }, (_, i) => u(1, 'x', i));
  assert.ok(Math.abs(F.mean(xs) - 0.5) < 0.01);
  for (let d = 0; d < 10; d++) {
    const share = xs.filter((x) => x >= d / 10 && x < (d + 1) / 10).length / xs.length;
    assert.ok(Math.abs(share - 0.1) < 0.01, `decile ${d}: ${share}`);
  }
});

test('shapes have the averages they claim', () => {
  const xs = Array.from({ length: 20000 }, (_, i) => u(3, 's', i));
  assert.ok(Math.abs(F.mean(xs.map((p) => poisson(p, 6.5))) - 6.5) < 0.1);
  assert.ok(Math.abs(F.mean(xs.map((p) => tri(p, 100, 200, 600))) - 300) < 3);
  assert.ok(Math.abs(F.mean(xs.map((p) => normal(p, 10, 2))) - 10) < 0.05);
  const picks = xs.map((p) => weighted(p, { a: 3, b: 1 }));
  assert.ok(Math.abs(picks.filter((x) => x === 'a').length / xs.length - 0.75) < 0.01);
  assert.deepEqual(rng(5, 'k').shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
});

test('dates do not depend on the machine', () => {
  assert.equal(D.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(D.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(D.dayName('2026-09-28'), 'Monday');
  assert.equal(D.diffDays('2026-09-28', '2026-10-05'), 7);
  assert.equal(D.at('2026-09-28', 1505), '2026-09-29T01:05');
  assert.equal(D.hoursBetween('2026-09-28T23:00', '2026-09-29T01:30'), 2.5);
  assert.equal(D.plusHours('2026-09-28T23:00', 2.5), '2026-09-29T01:30');
  assert.equal(D.niceTime('2026-09-28T00:05'), '12:05 am');
  assert.equal(D.niceTime('2026-09-28T13:00'), '1 pm');
  assert.equal(D.eachDay('2026-09-28', '2026-10-01').length, 3);
});

test('numbers read the way people say them', () => {
  assert.equal(F.money(1234567), '$1,234,567');
  assert.equal(F.money(-42.5, 2), '-$42.50');
  assert.equal(F.money(-0.2), '$0');
  assert.equal(F.about(12437), '$12,400');
  assert.equal(F.about(184), '$184');
  assert.equal(F.pct(0.347), '35%');
  assert.equal(F.list(['a', 'b', 'c']), 'a, b, and c');
  assert.equal(F.median([5, 1, 9]), 5);
  assert.equal(F.num(undefined), '–');
});
