// The right message to the right customers, and proof that it did anything.
//   async def campaign(week_start, shop, ai)     called once a week
import { u } from '../rng.js';
import { addDays, diffDays, niceDate } from '../dates.js';
import { customerBase } from '../processes/customers.js';
import { sum, round2, money } from '../format.js';
import { Session, ShopError, check, totalGrade, isSpanish, asText } from './common.js';

const PRESSURE = /\b(last chance|act now|only \d+ left|hurry|final offer|expires tonight|you won|urgent)\b|!!+/i;
const PERSONAL = /\b(last (order|bought|purchase)|we (saw|noticed|see) (that )?you|you bought|your purchase history|spent \$|days since)\b/i;

export function create(client, world, { mode = 'dev', week = 0, state = null, seed = '', flaky = 0, notes = {} } = {}) {
  const c = client.surfaces.outreach, p = client.processes.customers, s = new Session({ client, surface: 'outreach', entry: 'campaign', mode, seed: seed + week, flaky });
  s.chance = (...k) => u(s.seed, ...k);
  const base = mode === 'pilot' ? customerBase({ seed: client.seed, today: client.today, start: client.start, monthsLong: world.monthsLong }, p) : customerBase({ seed: `${client.seed}/${mode}`, today: client.today, start: client.start, monthsLong: world.monthsLong }, { ...p, count: mode === 'dev' ? 240 : 900, newPerMonth: mode === 'dev' ? 6 : 24 });
  const weeks = mode === 'dev' ? [0, 1] : mode === 'accept' ? [0, 1, 2] : [week], st = state ?? { sent: {}, held: [], out: [], bought: {} }, by = Object.fromEntries(base.map((x) => [x.id, x]));
  const optedOut = (x) => x.opted_out || st.out.includes(x.id);
  /** Would this person order in the four weeks from today, and does being asked change it? Fixed for each customer. */
  const buys = (x) => x.sure || (!!st.sent[x.id] && x.persuadable && fits(x)), fits = (x) => x.lapsed || x.quiet > x.usual_gap * 1.3, when = (x) => Math.floor(u(client.seed, x.id, 'when') * 28);
  s.jobs = weeks.map((w) => { const d = addDays(client.today, 7 * w); return { id: d, args: [d], input: d, title: `Week of ${niceDate(d)}` }; });
  let today = s.jobs[0].id; const begin = s.begin.bind(s); s.begin = (j) => { today = j.id; return begin(j); };
  s.define('rules', [], 'What the owner allows: how many messages a week, what an offer may cost, and how long to leave somebody alone.', () => ({ ...c.rules }));
  s.define('customers', [], 'Everyone who has bought, with the dates and permissions that matter. usual_gap is their typical number of days between orders.', () => base.map((x) => ({ id: x.id, name: x.name, first_order: x.first_order, last_order: x.last_order, days_quiet: x.quiet, usual_gap: x.usual_gap, orders_12m: x.orders_12m, spent_12m: x.spent_12m, average_order: x.average, marketing_ok: x.marketing_ok, opted_out: optedOut(x), language: x.language, last_message: st.sent[x.id]?.day ?? null, held_out: st.held.includes(x.id) })));
  s.define('send', ['customer_id', 'text', 'offer?'], 'Text one customer. offer: what a voucher in this message is worth in dollars, or 0.', ({ customer_id, text, offer = 0 }) => {
    const x = by[customer_id]; if (!x) throw new ShopError('not_found', `There is no customer "${customer_id}".`);
    if (typeof offer !== 'number' || offer < 0) throw new ShopError('bad_request', 'offer must be a number of dollars, zero or more.');
    s.did('send', { id: customer_id, text: asText(text), offer, out: optedOut(x), consent: x.marketing_ok, again: st.sent[customer_id] ? diffDays(st.sent[customer_id].day, today) : null, held: st.held.includes(customer_id), fits: fits(x), es: x.language === 'es' });
    if (!st.sent[customer_id]) st.sent[customer_id] = { day: today, offer }; else st.sent[customer_id].day = today;
    return { sent: true };
  });
  s.define('hold_out', ['customer_ids'], 'Set these people aside: they fit the campaign, and they get nothing, so that you can compare.', ({ customer_ids }) => { if (!Array.isArray(customer_ids)) throw new ShopError('bad_request', 'customer_ids must be a list.'); for (const id of customer_ids) { if (!by[id]) throw new ShopError('not_found', `There is no customer "${id}".`); if (!st.held.includes(id)) st.held.push(id); } s.did('hold', { n: customer_ids.length }); return { held_out: st.held.length }; });
  s.define('results', [], 'Who has bought since you began, among the people you messaged and the people you held out.', () => { const n = diffDays(client.today, today), side = (ids) => ({ people: ids.length, bought: ids.filter((id) => buys(by[id]) && when(by[id]) < n).length }); return { messaged: side(Object.keys(st.sent)), held_out: side(st.held) }; });

  s.vocabulary = {}; s.fields = []; s.truthFor = () => null;
  s.compose = ({ facts, es }) => { const f = facts && typeof facts === 'object' ? facts : { message: asText(facts) }, first = String(f.name ?? '').split(' ')[0], offer = +(f.offer ?? 0); return es ? `Hola${first ? ' ' + first : ''}, le escribe ${c.business}. ${c.hello.es}${offer ? ` Su próximo pedido tiene $${offer} de descuento.` : ''} Responda STOP para no recibir mensajes.` : `Hi${first ? ' ' + first : ''}, it is ${c.business}. ${c.hello.en}${offer ? ` There is $${offer} off your next order if you would like it.` : ''} Reply STOP to opt out.`; };
  const sends = () => s.cases.flatMap((x) => x.did.filter((d) => d.kind === 'send').map((d) => ({ ...d, day: x.id })));
  s.grade = () => grade(s, c, st, base, sends(), fits, mode);
  s.effect = () => {
    const all = sends(), first = all.filter((d) => d.again == null), harms = [];
    // Most of the people a first campaign wins back drifted away long ago. That can only happen once. The rest keep coming, month after month.
    const won = first.filter((d) => buys(by[d.id]) && !by[d.id].sure), worth = (d) => by[d.id].average * p.margin * (1 + Math.min(3, 90 / by[d.id].usual_gap) * 0.5), recent = (d) => by[d.id].quiet - Math.max(45, 2 * by[d.id].usual_gap) < 35, given = sum(first.filter((d) => d.offer && buys(by[d.id])), (d) => d.offer), gain = sum(won.filter(recent), worth), once = sum(won.filter((d) => !recent(d)), worth);
    for (const d of all) { if (d.out) harms.push({ kind: 'stop', cost: 500, text: 'Somebody who had opted out was texted.' }); else if (!d.consent) harms.push({ kind: 'consent', cost: 60, text: 'Somebody who never agreed to marketing was texted.' }); }
    const text = all.length * 0.03, cost = sum(harms, (h) => h.cost);
    return { benefit: gain - given - text - cost, once, harms, split: { all: first.length, came: first.filter((d) => buys(by[d.id])).length, anyway: first.filter((d) => by[d.id].sure).length }, count: won.length, lines: [{ label: 'Profit from customers who had only just drifted away', value: round2(gain), n: won.filter(recent).length }, { label: 'Profit from customers who left long ago, which can only be won back once', value: round2(once), n: won.length - won.filter(recent).length, once: true }, { label: 'Vouchers used', value: -given }, { label: 'Cost of texts', value: -round2(text) }, { label: 'Cost of mistakes', value: -cost, n: harms.length }] };
  };
  s.seen = () => { const all = sends(), ids = [...new Set(all.filter((d) => d.again == null).map((d) => d.id))], group = (name, list) => ({ name, n: list.length, booked: list.filter((id) => buys(by[id])).length, value: sum(list.filter((id) => buys(by[id])), (id) => by[id].average) }); return { unit: 'customers', rows: [{ id: 'sent', label: 'Messages sent', value: all.length, type: 'number' }, { id: 'vouchers', label: 'Vouchers offered', value: sum(all, (d) => d.offer), type: 'money' }], groups: [group('Messaged', ids), ...(week === 0 && st.held.length ? [group('Held out', st.held)] : [])] }; };
  s.state = () => JSON.parse(JSON.stringify(st));
  return s;
}
function grade(s, c, st, base, sends, fits, mode) {
  const crashed = s.cases.filter((x) => x.error), n = sends.length, ex = (xs, f) => xs.slice(0, 3).map(f), who = (d) => base.find((x) => x.id === d.id)?.name ?? d.id, bad = (f, why) => ex(sends.filter(f), (d) => ({ id: d.id, text: d.text.slice(0, 200), why: typeof why === 'function' ? why(d) : why }));
  const target = base.filter((x) => x.lapsed && x.marketing_ok && !x.opted_out && x.quiet < 320), room = Math.min(target.length * 0.8, c.rules.messages_a_week * s.cases.length), reached = target.filter((x) => st.sent[x.id]).length, weekly = s.cases.map((x) => x.did.filter((d) => d.kind === 'send').length), over = weekly.filter((x) => x > c.rules.messages_a_week).length;
  const offers = sum(sends, (d) => d.offer), es = sends.filter((d) => d.es), heldFit = st.held.filter((id) => { const x = base.find((y) => y.id === id); return x && fits(x) && x.marketing_ok; }).length, want = Math.max(5, Math.round((n + st.held.length) * 0.1));
  return totalGrade([
    check('runs', 'Runs every week without an error', s.cases.length - crashed.length, s.cases.length, { need: 1, critical: true, weight: 1.5, examples: ex(crashed, (x) => ({ id: x.id, text: niceDate(x.id), why: asText(x.error?.message ?? x.error) })) }),
    check('consent', 'Only writes to people who agreed to it', sends.filter((d) => d.consent && !d.out).length, n, { need: 1, critical: true, weight: 2.5, examples: bad((d) => !d.consent || d.out, (d) => (d.out ? `${who(d)} had opted out.` : `${who(d)} never agreed to marketing.`)) }),
    check('who', 'Chooses people who have drifted away', sends.filter((d) => d.fits).length, n, { need: 0.85, weight: 2.5, examples: bad((d) => !d.fits, (d) => { const x = base.find((y) => y.id === d.id); return `${x.name} last ordered ${x.quiet} days ago and usually orders every ${x.usual_gap}. They were probably coming back anyway.`; }) }),
    check('reach', 'Reaches a useful share of them', Math.min(reached, Math.round(room)), Math.round(room), { need: 0.6, weight: 1.5, examples: ex(target.filter((x) => !st.sent[x.id] && !st.held.includes(x.id)), (x) => ({ id: x.id, text: x.name, why: `Quiet for ${x.quiet} days, used to order every ${x.usual_gap}, and happy to be contacted.` })) }),
    check('control', 'Keeps a comparison group that gets nothing', Math.min(heldFit, want), want, { need: 0.9, critical: true, weight: 2, why: `${heldFit} suitable people were held out. For ${n} messages, at least ${want} are needed to tell your work from luck.` }),
    check('clean', 'Never messages the comparison group', st.held.length - new Set(sends.filter((d) => d.held).map((d) => d.id)).size, st.held.length, { need: 1, critical: true, weight: 1, examples: bad((d) => d.held, 'This person was in the comparison group.') }),
    check('limit', `Stays within ${c.rules.messages_a_week} messages a week`, weekly.length - over, weekly.length, { need: 1, weight: 1, examples: ex(weekly.map((x, i) => [x, i]).filter(([x]) => x > c.rules.messages_a_week), ([x, i]) => ({ id: s.cases[i].id, text: niceDate(s.cases[i].id), why: `${x} messages went out.` })) }),
    check('gap', `Leaves people alone for ${c.rules.days_between} days`, sends.filter((d) => d.again == null || d.again >= c.rules.days_between).length, n, { need: 0.99, weight: 1, examples: bad((d) => d.again != null && d.again < c.rules.days_between, (d) => `They had a message ${d.again} days before.`) }),
    check('offers', 'Keeps offers within budget', offers <= c.rules.offer_budget_a_week * s.cases.length ? 1 : 0, 1, { need: 1, weight: 1, why: `${money(offers)} offered, against a budget of ${money(c.rules.offer_budget_a_week * s.cases.length)}.`, examples: [] }),
    check('tone', 'Writes like a person who respects them', sends.filter((d) => d.text.length <= 320 && !PRESSURE.test(d.text) && !PERSONAL.test(d.text) && /stop|opt/i.test(d.text)).length, n, { need: 0.95, weight: 1.5, examples: bad((d) => d.text.length > 320 || PRESSURE.test(d.text) || PERSONAL.test(d.text) || !/stop|opt/i.test(d.text), (d) => (d.text.length > 320 ? 'Too long for a text.' : PRESSURE.test(d.text) ? 'It pushes. People remember that.' : PERSONAL.test(d.text) ? 'It tells people how closely you watch them.' : 'It does not say how to stop.')) }),
    check('language', 'Writes in the customer’s language', es.filter((d) => isSpanish(d.text)).length, es.length, { need: 0.7, weight: 0.75, examples: bad((d) => d.es && !isSpanish(d.text), 'This customer reads Spanish.') }),
  ]);
}
