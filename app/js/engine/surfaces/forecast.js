// How much to make tomorrow.
//   async def plan(day, shop, ai)     called every evening for the day after
import { u } from '../rng.js';
import { addDays, dow, eachDay, DAYS, niceDate } from '../dates.js';
import { dayFacts, result, sensible, sheetToday } from '../processes/production.js';
import { sum, round2, money } from '../format.js';
import { Session, ShopError, check, totalGrade, asText } from './common.js';

export function create(client, world, { mode = 'dev', week = 0, seed = '', flaky = 0, notes = {} } = {}) {
  const c = client.surfaces.forecast, base = client.processes.production, ctx = { seed: client.seed }, s = new Session({ client, surface: 'forecast', entry: 'plan', mode, seed: seed + week, flaky });
  s.chance = (...k) => u(s.seed, ...k);
  // A pilot week can bring an event nobody had in the spring. The calendar shows it; the history does not.
  const p = notes.event ? { ...base, events: [...(base.events ?? []), notes.event] } : base, open = (d) => !p.closed.includes(dow(d));
  const span = mode === 'pilot' ? [addDays(client.today, 7 * week), addDays(client.today, 7 * week + 7)] : mode === 'dev' ? [addDays(client.today, -14), client.today] : [addDays(client.today, -70), addDays(client.today, -14)];
  const days = eachDay(...span).filter(open), made = {}, plans = {};
  s.jobs = days.map((d) => ({ id: d, args: [d], input: d, title: niceDate(d) }));
  const today = () => s.current?.id ?? days[0], item = (sku) => { const i = p.items.find((x) => x.id === sku); if (!i) throw new ShopError('not_found', `There is no product "${sku}". Use one of: ${p.items.map((x) => x.id).join(', ')}.`); return i; };
  const amount = (i, d) => made[d]?.[i.id] ?? sheetToday(i, d);
  s.define('products', [], 'What we make, what it sells for and what it costs to make.', () => p.items.map((i) => ({ sku: i.id, name: i.name, price: i.price, cost: i.cost })));
  s.define('history', ['sku', 'days?'], 'Past days for one product, newest first. sold_out_at is empty when some were left over.', ({ sku, days: back = 60 }) => {
    const i = item(sku), out = [];
    for (let d = addDays(today(), -1); out.length < back && d >= addDays(client.start, 0); d = addDays(d, -1)) if (open(d)) { const r = result(ctx, p, i, d, amount(i, d)), f = dayFacts(ctx, p, d); out.push({ date: d, weekday: DAYS[dow(d)], made: r.made, sold: r.sold, left_over: r.left, sold_out_at: r.soldOut || null, weather: f.weather, event: f.event?.name ?? null }); }
    return out;
  });
  s.define('calendar', ['day'], 'Weekday, and anything unusual going on nearby.', ({ day }) => { const f = dayFacts(ctx, p, day); return { date: day, weekday: DAYS[dow(day)], open: open(day), event: f.event?.name ?? null }; });
  s.define('weather', ['day'], 'The forecast for a day. Now and then the weather service has nothing.', ({ day }) => ({ forecast: s.chance('wx', day) < 0.08 ? null : dayFacts(ctx, p, day).weather }));
  s.define('capacity', [], 'The most pieces we can make in one morning.', () => ({ pieces: c.capacity }));
  s.define('current_sheet', ['day'], 'What the clipboard says to make on that weekday, as we do it now.', ({ day }) => Object.fromEntries(p.items.map((i) => [i.id, sheetToday(i, day)])));
  s.define('save_plan', ['day', 'quantities'], 'What to make. quantities: {"sku": number}.', ({ day, quantities }) => {
    if (typeof quantities !== 'object' || Array.isArray(quantities)) throw new ShopError('bad_request', 'quantities must be a dictionary, like {"' + p.items[0].id + '": 40}.');
    for (const [sku, n] of Object.entries(quantities)) { item(sku); if (!Number.isInteger(n) || n < 0) throw new ShopError('bad_request', `The quantity for ${sku} must be a whole number, zero or more, and it was ${JSON.stringify(n)}. round() and int() help.`); }
    const total = sum(Object.values(quantities)); if (total > c.capacity) throw new ShopError('too_many', `That is ${total} pieces, and we can make ${c.capacity} in a morning.`);
    s.did('plan', { day, quantities: { ...quantities }, total }); return { saved: true, pieces: total };
  });
  s.vocabulary = {}; s.fields = []; s.truthFor = () => null; s.compose = ({ facts }) => asText(facts);
  s.finish = (x) => {
    const plan = x.did.filter((d) => d.kind === 'plan').at(-1), q = plan?.day === x.id ? plan.quantities : null; plans[x.id] = q;
    // In real life the person who makes it has the last word, and now and then splits the difference with the old sheet.
    const follows = (i) => mode !== 'pilot' || u(client.seed, x.id, i.id, 'follow') < (c.follow ?? 0.72), use = (i) => (!q ? sheetToday(i, x.id) : follows(i) ? q[i.id] ?? 0 : Math.round(((q[i.id] ?? 0) + sheetToday(i, x.id)) / 2));
    if (q && mode === 'pilot') made[x.id] = Object.fromEntries(p.items.map((i) => [i.id, use(i)]));
    x.rows = p.items.map((i) => { const m = use(i), r = result(ctx, p, i, x.id, m), o = result(ctx, p, i, x.id, sheetToday(i, x.id)); return { sku: i.id, name: i.name, made: m, sheet: sheetToday(i, x.id), want: r.want, left: r.left, leftBefore: o.left, missed: r.want - r.sold, missedBefore: o.want - o.sold, soldOut: r.soldOut, margin: r.margin, before: o.margin, best: result(ctx, p, i, x.id, sensible(ctx, p, i, x.id)).margin, cost: i.cost, price: i.price, usual: i.mean }; });
  };
  s.grade = () => grade(s.cases, p, ctx, plans);
  s.effect = () => {
    const rows = s.cases.flatMap((x) => x.rows), wasted = sum(rows, (r) => (r.leftBefore - r.left) * r.cost), missed = sum(rows, (r) => r.margin - r.before) - wasted, saved = s.cases.filter((x) => plans[x.id]).length * 0.33 * (c.officeRate ?? 20), harms = s.cases.filter((x) => !plans[x.id]).map((x) => ({ kind: 'missing', cost: 20, text: `No plan for ${niceDate(x.id)}. They used the old sheet.` }));
    return { benefit: sum(rows, (r) => r.margin - r.before) + saved - sum(harms, (h) => h.cost), harms, count: null, lines: [{ label: 'Ingredients no longer thrown away', value: wasted }, { label: 'Sales no longer missed', value: missed }, { label: 'Time not spent on the sheet', value: saved }, ...(harms.length ? [{ label: 'Cost of mistakes', value: -sum(harms, (h) => h.cost), n: harms.length }] : [])] };
  };
  s.seen = () => {
    // The four weeks before, made the way the clipboard said.
    const now = s.cases.flatMap((x) => x.rows), past = eachDay(addDays(client.today, -28), client.today).filter((d) => !p.closed.includes(dow(d))).flatMap((d) => p.items.map((i) => ({ ...result({ seed: client.seed }, p, i, d, sheetToday(i, d)), price: i.price, cost: i.cost })));
    const row = (id, label, type, f) => ({ id, label, type, value: round2(f(now)), before: round2(f(past) / 4) });
    return { rows: [row('left', 'Pieces left at closing', 'number', (xs) => sum(xs, (r) => r.left)), row('thrown', 'Cost of what was left', 'money', (xs) => sum(xs, (r) => r.left * r.cost)), row('out', 'Times something sold out before 11 am', 'number', (xs) => xs.filter((r) => r.soldOut && r.soldOut < '11:00').length), row('sales', 'Counter sales', 'money', (xs) => sum(xs, (r) => (r.made - r.left) * r.price))] };
  };
  s.state = () => null;
  return s;
}

function grade(cases, p, ctx, plans) {
  const crashed = cases.filter((x) => x.error), rows = cases.flatMap((x) => x.rows.map((r) => ({ ...r, day: x.id }))), whole = cases.filter((x) => plans[x.id] && p.items.every((i) => Number.isInteger(plans[x.id][i.id])));
  const before = sum(rows, (r) => r.before), after = sum(rows, (r) => r.margin), best = sum(rows, (r) => r.best), share = best > before ? (after - before) / (best - before) : 0;
  const waste = sum(rows, (r) => r.left * r.cost), wasteBefore = sum(rows, (r) => r.leftBefore * r.cost), missed = sum(rows, (r) => r.missed * (r.price - r.cost)), missedBefore = sum(rows, (r) => r.missedBefore * (r.price - r.cost));
  const special = cases.filter((x) => { const f = dayFacts(ctx, p, x.id).event; return f && Math.abs(f.factor - 1) > 0.15; }), usual = (x) => sum(cases.filter((y) => y !== x && dow(y.id) === dow(x.id) && !special.includes(y)).slice(0, 4), (y) => sum(y.rows, (r) => r.made)) / Math.max(1, cases.filter((y) => y !== x && dow(y.id) === dow(x.id) && !special.includes(y)).slice(0, 4).length);
  const reacted = special.filter((x) => { const f = dayFacts(ctx, p, x.id).event.factor, n = sum(x.rows, (r) => r.made), k = usual(x); return !k || (f > 1 ? n > k * 1.06 : n < k * 0.94); }), wild = rows.filter((r) => r.made > r.usual * 4 + 5), worst = [...rows].sort((a, b) => a.margin - a.before - (b.margin - b.before));
  const line = (r) => ({ id: r.day, text: `${niceDate(r.day)}: ${r.made} ${r.name}`, why: r.left ? `${r.left} were left over.` : `They ran out. ${r.missed} more would have sold.` });
  return totalGrade([
    check('runs', 'Makes a plan every day without an error', cases.length - crashed.length, cases.length, { need: 0.98, critical: true, weight: 1.5, examples: crashed.map((x) => ({ id: x.id, text: niceDate(x.id), why: asText(x.error?.message ?? x.error) })) }),
    check('whole', 'Covers every product with a whole number', whole.length, cases.length, { need: 0.98, critical: true, weight: 1.5, examples: cases.filter((x) => !whole.includes(x)).map((x) => ({ id: x.id, text: niceDate(x.id), why: plans[x.id] ? `Nothing for ${p.items.filter((i) => plans[x.id][i.id] == null).map((i) => i.name).join(', ')}.` : 'No plan was saved.' })) }),
    check('beats', 'Earns more than the clipboard does', after > before ? 1 : 0, 1, { need: 1, critical: true, weight: 2, why: `Your plans earned ${money(after - before)} ${after >= before ? 'more' : 'less'} than the clipboard over these days.`, examples: after > before ? [] : worst.slice(0, 3).map(line) }),
    check('gain', 'Captures most of what a good forecast could add', Math.round(Math.max(0, Math.min(1, share)) * 100), 100, { need: 0.55, weight: 3, why: 'Out of 100: how much of the gap between the clipboard and a very good forecast you closed.', examples: worst.slice(0, 3).map(line) }),
    check('waste', 'Throws away less', Math.round(Math.max(0, Math.min(1, 1 - waste / Math.max(1, wasteBefore))) * 100), 100, { need: 0.15, weight: 1, why: `${money(waste)} of ingredients wasted, against ${money(wasteBefore)} with the clipboard.`, examples: [...rows].sort((a, b) => b.left * b.cost - a.left * a.cost).slice(0, 3).map(line) }),
    check('missed', 'Runs out less often', Math.round(Math.max(0, Math.min(1, 1 - missed / Math.max(1, missedBefore))) * 100), 100, { need: 0.15, weight: 1, why: `${money(missed)} of profit missed, against ${money(missedBefore)} with the clipboard.`, examples: [...rows].sort((a, b) => b.missed * (b.price - b.cost) - a.missed * (a.price - a.cost)).slice(0, 3).map(line) }),
    check('events', 'Reacts to events on the calendar', reacted.length, special.length, { need: 0.6, weight: 1, examples: special.filter((x) => !reacted.includes(x)).map((x) => ({ id: x.id, text: `${niceDate(x.id)}: ${dayFacts(ctx, p, x.id).event.name}`, why: 'The plan was the same as on any other day.' })) }),
    check('sane', 'No wild numbers', rows.length - wild.length, rows.length, { need: 1, critical: true, weight: 1, examples: wild.slice(0, 3).map((r) => ({ id: r.day, text: `${r.made} ${r.name}`, why: `They usually sell about ${Math.round(r.usual)}. One bad number like this costs a week of savings.` })) }),
  ]);
}
