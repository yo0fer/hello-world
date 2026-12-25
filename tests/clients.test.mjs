// Every client must be fair, reproducible and add up. Test names stay free of anything a learner should discover.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clients } from './helpers.mjs';
import { validate } from '../app/js/engine/validate.js';
import { buildWorld } from '../app/js/engine/world.js';
import { query, span, period } from '../app/js/engine/explore.js';
import { seal, unseal } from '../app/js/engine/sealed.js';
import { sum } from '../app/js/engine/format.js';

for (const client of clients) {
  test(`${client.name}: fair and solvable`, () => {
    const r = validate(client);
    assert.deepEqual(r.problems, []);
  });
  test(`${client.name}: same business every time`, () => {
    const a = buildWorld(client), b = buildWorld(client);
    assert.deepEqual(a.costs, b.costs);
    assert.deepEqual(Object.values(a.tables).map((t) => [t.id, t.rows.length, t.rows.at(-1)]), Object.values(b.tables).map((t) => [t.id, t.rows.length, t.rows.at(-1)]));
  });
  test(`${client.name}: the books add up`, () => {
    const { books } = buildWorld(client), get = (name) => books.lines.find((l) => l.line === name), kind = (k) => books.lines.filter((l) => l.kind === k);
    for (const m of Object.keys(get('Net profit').months)) {
      const revenue = sum(kind('revenue'), (l) => l.months[m]), direct = sum(kind('direct'), (l) => l.months[m]), spend = sum(kind('expense'), (l) => l.months[m]);
      assert.equal(get('Total revenue').months[m], revenue);
      assert.equal(get('Gross profit').months[m], revenue - direct);
      assert.equal(get('Net profit').months[m], revenue - direct - spend);
    }
  });
  test(`${client.name}: records stay inside the period`, () => {
    for (const t of Object.values(buildWorld(client).tables)) { const s = span(t); if (s) assert.ok(s.to < client.today || t.columns.some((c) => c.key === 'due' || c.key === 'at'), `${t.id} runs to ${s.to}`); }
  });
  test(`${client.name}: sealing loses nothing`, () => {
    const again = unseal(seal(client));
    assert.equal(JSON.stringify(again), JSON.stringify(client));
    assert.deepEqual(buildWorld(again).costs, buildWorld(client).costs);
  });
}

test('the explorer groups, filters and shares correctly', () => {
  const table = { id: 't', title: 'Visits', noun: 'visits', columns: [{ key: 'at', label: 'When', type: 'datetime' }, { key: 'kind', label: 'Kind', type: 'category' }, { key: 'amount', label: 'Amount', type: 'money' }], rows: [
    { at: '2026-10-05T09:15', kind: 'a', amount: 10 }, { at: '2026-10-05T09:45', kind: 'b', amount: 30 }, { at: '2026-10-06T14:00', kind: 'a', amount: 20 }, { at: '2026-10-07T14:30', kind: '', amount: null }] };
  assert.equal(query(table, { op: 'count' }).all.value, 4);
  assert.equal(query(table, { op: 'share', is: [{ f: 'kind', is: ['a'] }] }).all.value, 0.5);
  assert.equal(query(table, { op: 'sum', field: 'amount', where: [{ f: 'kind', is: ['a'] }] }).all.value, 30);
  assert.equal(query(table, { op: 'avg', field: 'amount' }).all.value, 20);
  assert.deepEqual(query(table, { op: 'count', by: 'at:hour' }).rows.map((r) => [r.label, r.value]), [['9 am', 2], ['2 pm', 2]]);
  assert.deepEqual(query(table, { op: 'count', by: 'at:weekday' }).rows.map((r) => r.label), ['Monday', 'Tuesday', 'Wednesday']);
  assert.equal(query(table, { op: 'count', where: [{ f: 'kind', empty: true }] }).all.value, 1);
  assert.equal(query(table, { op: 'avg', field: 'amount', where: [{ f: 'kind', is: ['zzz'] }] }).all.n, 0);
  const said = (spec, t = table) => query(t, spec).sentence;
  assert.equal(said({ op: 'share', is: [{ f: 'kind', is: ['a'] }] }), 'For 50% of visits, Kind is a (October 5 to October 7, 2026).');
  assert.equal(said({ op: 'count', where: [{ f: 'at:weekday', is: [1] }, { f: 'kind', not: ['b'] }] }), '1 visit where When is on a Monday and Kind is not b, out of 4 (October 5 to October 7, 2026).');
  assert.equal(said({ op: 'avg', field: 'amount', where: [{ f: 'at:hour', is: [9] }] }), 'Amount: $20 on average, for 2 visits where When is between 9 am and 10 am (October 5 to October 7, 2026).');
  assert.equal(said({ op: 'median', field: 'amount', where: [{ f: 'kind', is: ['zzz'] }] }), 'There are no visits where Kind is zzz (October 5 to October 7, 2026).');
  assert.equal(said({ op: 'sum', field: 'amount', where: [{ f: 'kind', empty: true }] }), 'Amount: $0.00 in total, for 1 visit where Kind is blank (October 5 to October 7, 2026).');
  assert.deepEqual([period(table).length, period(table).short], ['3 days', 'October 2026']);
  // A list of customers has dates in it, but it does not run from the first of them to the last.
  const list = { ...table, dated: false }; assert.equal(period(list), null); assert.equal(query(list, { op: 'count', per: 'month' }).all.value, 4); assert.equal(said({ op: 'count', per: 'month' }, list), '4 visits.');
});
