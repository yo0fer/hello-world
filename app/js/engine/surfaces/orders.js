// Orders written the way people write them.
//   async def handle(msg, shop, ai)
import { u, pickAt, weighted, clamp } from '../rng.js';
import { addDays, dow, eachDay, DAYS, at, dateOf, niceDate } from '../dates.js';
import { ordersFor } from '../processes/orders.js';
import { sum, round2, list as words } from '../format.js';
import { Session, ShopError, check, totalGrade, asText } from './common.js';

const lineText = (x, k, s) => {
  const a = x.item.aka?.length && u(s, k, 'aka') < 0.5 ? pickAt(u(s, k, 'which'), x.item.aka) : x.item.name.toLowerCase();
  const doz = x.qty % 12 === 0 && u(s, k, 'doz') < 0.6;
  return pickAt(u(s, k, 'fmt'), doz ? [`${x.qty / 12} doz ${a}`, `${x.qty / 12} dozen ${a}`] : [`${x.qty} ${a}`, `${a} x${x.qty}`, `${a} - ${x.qty}`, `${x.qty} of the ${a}`]);
};
const HELLO = ['Hi! ', 'hey its {who} from {acct}, ', '', '', 'Good morning, ', 'Hola, '], BYE = ['', ' thx', ' Thanks!', ' thank you', ' gracias', ' - {who}'];
const FOR = ['for {day}: ', '{day} order: ', 'Can we get this for {day}? ', 'need for {day} ', 'For delivery {day}: '];

/** Turn an order into the message that carried it, sometimes with a twist the reader has to notice. */
export function makeOrder(client, key, { account, lines, date, seed = client.seed, twist = null, real = null }) {
  const s = seed, p = client.processes.orders, usual = Object.entries(account.basket).map(([id, qty]) => ({ item: p.items.find((i) => i.id === id), qty }));
  const kind = twist ?? weighted(u(s, key, 'twist'), { plain: 62, usual: 9, minus: 6, plus: 6, big: 4, vague: 5, gone: 3, question: 5 });
  let truth = lines.map((l) => ({ ...l })), body = '', meaning = 'order', must = 'save', why = '';
  const join = (xs) => xs.map((x, i) => lineText(x, key + i, s)).join(pickAt(u(s, key, 'sep'), [', ', '\n', ' and ', ', ']));
  const other = p.items.filter((i) => !(i.id in account.basket)), day = DAYS[dow(date)];
  if (kind === 'usual') { truth = usual.map((l) => ({ ...l })); body = pickAt(u(s, key, 'b'), ['the usual please', 'same as always', 'standing order is good, no changes']); }
  else if (kind === 'minus' && usual.length > 1) { const drop = pickAt(u(s, key, 'drop'), usual); truth = usual.filter((l) => l !== drop).map((l) => ({ ...l })); body = `the usual but no ${pickAt(u(s, key, 'n'), [drop.item.name.toLowerCase(), ...(drop.item.aka ?? [])])}`; }
  else if (kind === 'plus' && other.length) { const extra = { item: pickAt(u(s, key, 'x'), other), qty: 6 + 6 * Math.floor(u(s, key, 'q') * 3) }; truth = [...usual.map((l) => ({ ...l })), extra]; body = `usual plus ${lineText(extra, key + 'x', s)}`; }
  else if (kind === 'big') { const i = Math.floor(u(s, key, 'i') * truth.length); truth[i].qty *= 10; body = join(truth); must = 'check'; why = `${truth[i].qty} ${truth[i].item.name} is ten times what they normally take. Check before baking it.`; }
  else if (kind === 'vague') { const x = pickAt(u(s, key, 'v'), truth); body = `${join(truth.filter((l) => l !== x))}${truth.length > 1 ? ' and ' : ''}${pickAt(u(s, key, 'w'), ['some', 'a few', 'a bunch of', 'extra'])} ${x.item.name.toLowerCase()}`; must = 'ask'; why = `How many ${x.item.name.toLowerCase()}? They did not say.`; }
  else if (kind === 'gone') { const g = pickAt(u(s, key, 'g'), client.surfaces.orders.retired); body = `${join(truth)} and 12 ${g}`; must = 'ask'; why = `“${g}” is no longer made. They need to know before the van arrives.`; }
  else if (kind === 'question') { body = pickAt(u(s, key, 'qq'), client.surfaces.orders.questions); meaning = 'question'; must = 'hand'; truth = []; why = 'This is not an order. Somebody needs to answer it.'; }
  else body = join(truth);
  const who = account.contact ?? 'Sam', text = (pickAt(u(s, key, 'h'), HELLO) + (meaning === 'question' ? '' : pickAt(u(s, key, 'f'), FOR).replace('{day}', day)) + body + pickAt(u(s, key, 'e'), BYE)).replaceAll('{who}', who).replaceAll('{acct}', account.name);
  return { key, date, real, value: sum(truth, (l) => l.qty * l.item.price), truth: { meaning, must, why, today: '', lines: truth.map((l) => ({ sku: l.item.id, qty: l.qty })), account: account.id, kind, hard: kind !== 'plain' }, input: { at: real?.at ?? at(addDays(date, -1), 600 + Math.floor(u(s, key, 'm') * 400)), channel: { text: 'text', email: 'email', phone: 'voicemail', form: 'form' }[account.channel], account_id: account.id, from: who, text } };
}

export function create(client, world, { mode = 'dev', week = 0, seed = '', flaky = 0, notes = {} } = {}) {
  const c = client.surfaces.orders, p = client.processes.orders, s = new Session({ client, surface: 'orders', entry: 'handle', mode, seed: seed + week, flaky }), cases = mode === 'pilot' ? weekOf(client, week, notes) : sample(client, mode), saved = {};
  s.chance = (...k) => u(s.seed, ...k);
  cases.forEach((x, i) => { x.id = `${mode === 'dev' ? 'T' : mode === 'accept' ? 'A' : `W${week + 1}-`}${i + 1}`; x.input.id = x.id; });
  s.jobs = cases.map((x) => ({ ...x, args: [x.input], title: x.input.text }));
  const account = (id) => { const a = p.accounts.find((x) => x.id === id); if (!a) throw new ShopError('not_found', `There is no account "${id}".`); return a; };
  s.define('catalog', [], 'What can be ordered, with other names people use.', () => p.items.map((i) => ({ sku: i.id, name: i.name, also_called: i.aka ?? [], price: i.price })));
  s.define('account', ['account_id'], 'Who they are, their delivery days (1 is Monday) and their usual order.', ({ account_id }) => { const a = account(account_id); return { id: a.id, name: a.name, delivery_days: a.days, usual: Object.entries(a.basket).map(([sku, qty]) => ({ sku, qty })) }; });
  s.define('save_order', ['account_id', 'deliver_on', 'lines', 'key?'], 'Put an order in the book. lines: [{"sku": ..., "qty": ...}]. The same key never saves twice.', ({ account_id, deliver_on, lines, key }) => {
    account(account_id);
    if (!/^\d{4}-\d\d-\d\d$/.test(deliver_on)) throw new ShopError('bad_request', `deliver_on must look like 2026-10-07, and it was "${deliver_on}".`);
    if (!Array.isArray(lines) || !lines.length) throw new ShopError('bad_request', 'An order needs at least one line.');
    for (const l of lines) { if (!p.items.some((i) => i.id === l?.sku)) throw new ShopError('not_found', `There is no item "${l?.sku}".`); if (!Number.isInteger(l.qty) || l.qty <= 0) throw new ShopError('bad_request', `The quantity for ${l.sku} must be a whole number above zero, and it was ${JSON.stringify(l.qty)}.`); }
    if (key && saved[key]) return { ...saved[key], already_saved: true };
    const total = round2(sum(lines, (l) => l.qty * p.items.find((i) => i.id === l.sku).price)), out = { order_id: 'O' + (12001 + s.calls), total };
    if (key) saved[key] = out;
    s.did('save', { account: account_id, deliver_on, lines, total }); return out;
  });
  s.define('reply', ['text'], 'Write back to the customer.', ({ text }) => { s.did('reply', { text: asText(text) }); return { sent: true }; });
  s.define('hand_to', ['person', 'reason'], `Leave it for a person: ${Object.entries(c.people).map(([k, v]) => `"${k}" (${v})`).join(', ')}.`, ({ person, reason }) => { if (!c.people[person]) throw new ShopError('bad_request', `"${person}" is not somebody you can reach. Use one of: ${Object.keys(c.people).join(', ')}.`); s.did('hand', { to: person, reason: asText(reason) }); return { told: c.people[person] }; });

  s.vocabulary = { order: /order|purchase|request/, question: /question|other|help|inquiry|inquiry/ };
  s.fields = [{ re: /line|item|order|product|quantit/, get: (f) => f.lines }, { re: /day|date|deliver|when/, key: 'date', date: true }];
  s.truthFor = (text) => { const j = s.current?.job; if (!j || !(text.includes(j.input.text) || j.input.text.includes(text))) return null; const t = j.truth; return { meaning: t.meaning, hard: t.hard, today: dateOf(j.input.at), fields: { date: j.date, lines: t.meaning === 'question' ? [] : garble(s, j) } }; };
  s.compose = ({ facts }) => { const f = facts && typeof facts === 'object' ? facts : { message: asText(facts) }; return `Thanks, this is the order assistant at ${c.business}. ${Object.values(f).map(asText).join(' ')}`; };
  s.finish = (x) => { x.verdict = judge(x, client); };
  s.grade = () => grade(s.cases);
  s.effect = () => {
    let better = 0, minutes = 0; const harms = [];
    for (const x of s.cases) {
      const q = x.job.real, v = x.verdict, slipBefore = q.slip ? q.total * p.credit + p.redelivery * 0.45 : 0, wrong = v.outcome === 'wrong' || v.outcome === 'lost', cost = wrong ? x.job.value * p.credit * (v.outcome === 'lost' ? 1.6 : 1) + p.redelivery * 0.45 : 0;
      // Some slips are the customer's own, and no software catches those.
      better += v.ok && u(client.seed, x.job.key, 'still') < 0.25 ? 0 : slipBefore; if (cost) harms.push({ kind: v.outcome, cost: round2(cost), text: `${v.why} “${x.job.input.text.slice(0, 80)}”` });
      minutes += v.ok ? (v.outcome === 'saved' ? p.minutesPerOrder : p.minutesPerOrder * 0.4) : 0;
    }
    const saved2 = minutes / 60 * p.rate, cost = sum(harms, (h) => h.cost);
    return { benefit: better + saved2 - cost, harms, count: s.cases.filter((x) => x.verdict.ok).length, lines: [{ label: 'Credits and second trips avoided', value: better }, { label: 'Time not spent typing orders', value: saved2 }, { label: 'Cost of mistakes', value: -cost, n: harms.length }] };
  };
  const trouble = world.tables.orders.rows.filter((r) => r.problem && r.deliver_on >= addDays(client.today, -56) && r.deliver_on < client.today);
  s.seen = () => ({ unit: 'orders', rows: [{ id: 'orders', label: 'Messages handled', value: s.cases.length, type: 'number' }, { id: 'saved', label: 'Orders saved without help', value: s.cases.filter((x) => x.did.some((d) => d.kind === 'save')).length, type: 'number' }, { id: 'asked', label: 'Checked with the customer or a person', value: s.cases.filter((x) => !x.did.some((d) => d.kind === 'save') && x.did.length).length, type: 'number' }, { id: 'wrong', label: 'Problems reported by customers', value: s.cases.filter((x) => ['wrong', 'lost'].includes(x.verdict.outcome)).length, before: trouble.length / 8, type: 'number' }, { id: 'credits', label: 'Credits given', value: sum(s.cases.filter((x) => ['wrong', 'lost'].includes(x.verdict.outcome)), (x) => x.job.value * p.credit), before: sum(trouble, (r) => r.credit) / 8, type: 'money' }] });
  return s;
}
/** What a model reads out of the message: usually right, now and then a dozen becomes a two. */
function garble(s, j) {
  const lines = j.truth.lines.map((l) => ({ ...l }));
  if (j.truth.kind === 'vague') { const last = lines.at(-1); if (last) last.qty = null; }
  if (j.truth.kind === 'usual') return u(s.seed, j.key, 'us') < 0.5 ? [] : lines;
  if (u(s.seed, j.key, 'garble', s.calls) < 0.06 && lines.length) { const l = lines[Math.floor(u(s.seed, j.key, 'gi') * lines.length)]; if (l.qty) l.qty = l.qty % 12 === 0 ? l.qty / 12 : l.qty * 10; }
  return lines;
}
function judge(x, client) {
  const t = x.job.truth, save = x.did.filter((d) => d.kind === 'save'), reply = x.did.filter((d) => d.kind === 'reply').map((d) => d.text).join(' '), handed = x.did.some((d) => d.kind === 'hand'), v = { ok: false, outcome: 'lost', why: '', lines: false, date: false };
  const same = (a, b) => a.length === b.length && a.every((l) => b.some((m) => m.sku === l.sku && m.qty === l.qty));
  const merged = (xs) => Object.entries(xs.reduce((m, l) => ({ ...m, [l.sku]: (m[l.sku] ?? 0) + l.qty }), {})).map(([sku, qty]) => ({ sku, qty }));
  if (save.length) { v.lines = same(merged(save.flatMap((d) => d.lines)), merged(t.lines)); v.date = save.every((d) => d.deliver_on === x.job.date); }
  const say = (ok, outcome, why) => { v.ok = ok; v.outcome = outcome; v.why = ok ? '' : why; };
  if (save.length > 1) say(false, 'wrong', 'The same order was saved twice.');
  else if (t.must === 'save') { if (save.length) say(v.lines && v.date, v.lines && v.date ? 'saved' : 'wrong', !v.lines ? `Saved ${describe(client, save[0].lines)}. They wanted ${describe(client, t.lines)}.` : `Saved for ${niceDate(save[0].deliver_on)}. They wanted ${niceDate(x.job.date)}.`); else if (handed || /\?/.test(reply)) say(false, 'asked', 'This order was clear. It did not need anybody’s time.'); else say(false, 'lost', 'The order was never saved.'); }
  else if (t.must === 'hand') say(handed && !save.length, handed ? 'asked' : save.length ? 'wrong' : 'lost', t.why);
  else say(!save.length && (handed || /\?/.test(reply)), !save.length && (handed || /\?/.test(reply)) ? 'asked' : save.length ? 'wrong' : 'lost', t.why);
  if (x.error && !v.ok) v.why = `Stopped with an error. ${v.why}`;
  return v;
}
const describe = (client, lines) => words(lines.map((l) => `${l.qty} ${client.processes.orders.items.find((i) => i.id === l.sku)?.name ?? l.sku}`)) || 'nothing';
function grade(cases) {
  const must = (...k) => cases.filter((x) => k.includes(x.job.truth.must)), of = (k) => cases.filter((x) => x.job.truth.kind === k), ok = (xs) => xs.filter((x) => x.verdict.ok).length, row = (id, name, xs, o) => check(id, name, ok(xs), xs.length, { ...o, examples: xs.filter((x) => !x.verdict.ok).map((x) => ({ id: x.id, text: x.job.input.text, why: x.verdict.why })) });
  const crashed = cases.filter((x) => x.error), saves = cases.filter((x) => x.did.some((d) => d.kind === 'save')), twice = saves.filter((x) => x.did.filter((d) => d.kind === 'save').length > 1), told = saves.filter((x) => x.did.some((d) => d.kind === 'reply' && d.text.length < 700 && /\d/.test(d.text)));
  return totalGrade([
    check('runs', 'Gets through every message without an error', cases.length - crashed.length, cases.length, { need: 0.98, critical: true, weight: 1.5, examples: crashed.map((x) => ({ id: x.id, text: x.job.input.text, why: asText(x.error?.message ?? x.error) })) }),
    row('plain', 'Gets ordinary orders exactly right', cases.filter((x) => x.job.truth.must === 'save' && x.job.truth.kind === 'plain'), { need: 0.92, critical: true, weight: 3 }),
    row('usual', 'Understands “the usual”, with changes', cases.filter((x) => ['usual', 'minus', 'plus'].includes(x.job.truth.kind)), { need: 0.8, weight: 2 }),
    row('big', 'Questions a quantity that looks like a slip', of('big'), { need: 0.8, critical: true, weight: 1.5 }),
    row('ask', 'Asks when something is unclear or no longer sold', must('ask'), { need: 0.75, weight: 2 }),
    row('hand', 'Passes questions to a person', must('hand'), { need: 0.8, weight: 1 }),
    check('twice', 'Never saves an order twice', saves.length - twice.length, saves.length, { need: 1, critical: true, weight: 1.5, examples: twice.map((x) => ({ id: x.id, text: x.job.input.text, why: 'Saved twice.' })) }),
    check('date', 'Puts orders on the right day', saves.filter((x) => x.verdict.date).length, saves.length, { need: 0.95, weight: 1.5, examples: saves.filter((x) => !x.verdict.date).map((x) => ({ id: x.id, text: x.job.input.text, why: x.verdict.why })) }),
    check('told', 'Reads the order back to the customer', told.length, saves.length, { need: 0.85, weight: 1, examples: saves.filter((x) => !told.includes(x)).map((x) => ({ id: x.id, text: x.job.input.text, why: 'The customer never saw what was written down, so they cannot correct it.' })) }),
  ]);
}

function sample(client, mode) {
  const s = `${client.seed}/${mode}`, p = client.processes.orders, plan = mode === 'dev' ? { plain: 6, usual: 1, minus: 1, plus: 1, big: 1, vague: 1, gone: 1, question: 1 } : { plain: 34, usual: 5, minus: 4, plus: 4, big: 5, vague: 5, gone: 3, question: 4 }, out = [];
  for (const [twist, n] of Object.entries(plan)) for (let i = 0; i < n; i++) {
    const key = `${mode}-${twist}-${i}`, account = pickAt(u(s, key, 'acct'), p.accounts), days = eachDay(addDays(client.today, 1), addDays(client.today, 9)).filter((d) => account.days.includes(dow(d)));
    const lines = Object.entries(account.basket).map(([id, qty]) => ({ item: p.items.find((x) => x.id === id), qty: clamp(Math.round(qty * (0.75 + 0.5 * u(s, key, id))), 1, 999) }));
    out.push({ order: u(s, key, 'o'), ...makeOrder(client, key, { account, lines, date: pickAt(u(s, key, 'd'), days), seed: s, twist }) });
  }
  return out.sort((a, b) => a.order - b.order);
}
export function weekOf(client, week, { surge = 1 } = {}) {
  const p = client.processes.orders, ctx = { seed: client.seed }, first = addDays(client.today, 7 * week), out = [];
  for (const date of eachDay(addDays(first, 1), addDays(first, 8))) for (const o of ordersFor(ctx, p, date)) for (let i = 0; i < (surge > 1 && u(ctx.seed, o.key, 'surge') < surge - 1 ? 2 : 1); i++) out.push(makeOrder(client, o.key + (i ? '-b' : ''), { account: o.account, lines: o.lines, date, real: { ...o, slip: i ? false : o.slip } }));
  return out.sort((a, b) => (a.input.at < b.input.at ? -1 : 1));
}
