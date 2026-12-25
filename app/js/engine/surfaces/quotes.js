// Prices worked out the same day, from the price book.
//   async def handle(request, shop, ai)
import { u, pickAt } from '../rng.js';
import { addDays, dateOf, at, eachDay } from '../dates.js';
import { requestsFor, quotedToday, winChance } from '../processes/quotes.js';
import { sum, round2, money, median, list as words } from '../format.js';
import { person } from '../names.js';
import { Session, ShopError, check, totalGrade, dollars, PROMISE, LIMITS, asText } from './common.js';

/** Quantities and price from measurements. The same arithmetic the learner is asked to write. */
export function takeoff(c, kindId, measures) {
  const k = c.kinds[kindId], get = (m) => +(measures[m] ?? 0), lines = [];
  for (const r of k.parts) { const n = r.per ? get(r.per) : 1, qty = n > 0 || !r.per ? Math.ceil(n / (r.covers ?? 1) - 1e-9) * (r.each ?? 1) + (r.plus ?? 0) : 0; if (qty > 0) lines.push({ sku: r.sku, qty }); }
  const hours = round2(sum(k.hours, (h) => (h.per ? get(h.per) * h.each : h.each))), cost = round2(sum(lines, (l) => l.qty * c.items.find((i) => i.sku === l.sku).cost) + hours * c.rules.crew_hour);
  return { lines, hours, cost, price: Math.max(c.rules.minimum_price, Math.ceil(cost * c.rules.markup / 10) * 10) };
}

const HELLO = ['Hi, ', 'Hello. ', '', '', 'Good morning, ', 'Hey there, '], BYE = ['', ' Thanks!', ' Thank you, {first}', ' - {name}', ' How soon could you do it?'];
const ASK = ['could I get a price for {what}?', 'looking for a quote on {what}.', 'how much would {what} run me?', 'we need {what}. What would that cost?', 'can you price {what}?'];

/** Say a measurement the way customers do. Some ways need arithmetic before they can be used. */
function sayLength(s, key, feet, how) {
  if (how === 'yards') return { text: `about ${feet / 3} yards`, feet };
  if (how === 'sides') { const a = Math.round(feet * 0.6), b = feet - a; return { text: `one side ${a} feet and the other ${b} feet`, feet }; }
  if (how === 'around') { const a = Math.max(10, Math.round(feet * 0.3 / 5) * 5), b = Math.max(10, Math.round((feet / 2 - a) / 5) * 5); return { text: `a yard ${a} ft by ${b} ft, all the way round`, feet: 2 * (a + b) }; }
  return { text: pickAt(u(s, key, 'len'), [`${feet} feet`, `${feet} ft`, `${feet}'`, `roughly ${feet} ft`]), feet };
}

export function makeRequest(client, key, { kind, value, who, when, twist, seed = client.seed, real = null }) {
  const c = client.surfaces.quotes, s = seed, k = c.kinds[kind], mode = twist ?? (() => { const x = u(s, key, 'twist'); return x < 0.12 ? 'missing' : x < 0.2 ? 'unusual' : x < 0.26 ? 'yards' : x < 0.33 ? 'sides' : x < 0.38 ? 'around' : 'plain'; })();
  let text, truth;
  if (mode === 'unusual') {
    const x = pickAt(u(s, key, 'odd'), c.unusual);
    text = x.text; truth = { must: 'hand', why: x.why, kind, measures: {} };
  } else {
    // Work back from what the job is worth to how long it is, so the words and the value agree.
    let feet = k.typical; const target = value ?? k.typical * (takeoff(c, kind, { length: 100 }).price / 100), rate = (takeoff(c, kind, { length: 300 }).price - takeoff(c, kind, { length: 100 }).price) / 200;
    feet = Math.max(k.least ?? 20, Math.round((100 + (target - takeoff(c, kind, { length: 100 }).price) / rate) / 5) * 5);
    if (mode === 'yards') feet = Math.max(30, Math.round(feet / 30) * 30);
    if (mode === 'around') feet = Math.max(80, feet);
    const said = sayLength(s, key, feet, mode), gates = k.gates === false ? 0 : pickAt(u(s, key, 'gates'), [0, 1, 1, 1, 2]), wall = pickAt(u(s, key, 'say'), k.say);
    const gateText = k.gates === false ? '' : gates === 0 ? pickAt(u(s, key, 'g0'), ['', ', no gate']) : gates === 1 ? pickAt(u(s, key, 'g1'), [' with a gate', ', plus one gate', ' and a single walk gate']) : pickAt(u(s, key, 'g2'), [' with two gates', ', 2 gates', ' and a gate at each end']);
    const what = mode === 'missing' ? pickAt(u(s, key, 'm'), [`${wall} for the back yard${gateText}`, `${wall}${gateText}, just a normal size lot`, `${wall} like my neighbor has${gateText}`]) : `${wall}, ${said.text}${gateText}`;
    text = pickAt(u(s, key, 'h'), HELLO) + pickAt(u(s, key, 'a'), ASK).replace('{what}', what) + pickAt(u(s, key, 'b'), BYE).replace('{first}', who.first).replace('{name}', who.name);
    const measures = { length: mode === 'missing' ? null : said.feet, gates };
    truth = { must: mode === 'missing' ? 'ask' : 'draft', why: mode === 'missing' ? 'They never said how long it is. A price would be a guess.' : '', kind, measures };
  }
  text = text[0].toUpperCase() + text.slice(1);
  truth.answer = truth.must === 'draft' ? takeoff(c, kind, truth.measures) : null;
  truth.approval = !!truth.answer && truth.answer.price > c.rules.approval_over; truth.hard = mode !== 'plain'; truth.mode = mode;
  return { key, real, value: real?.value ?? truth.answer?.price ?? 0, truth: { ...truth, meaning: truth.must === 'hand' ? 'unusual' : kind, today: dateOf(when), fields: { kind: truth.must === 'hand' ? null : kind, length: truth.measures.length ?? null, gates: truth.measures.gates ?? 0 } }, input: { at: when, name: who.name, phone: who.phone, text } };
}

export function create(client, world, { mode = 'dev', week = 0, seed = '', flaky = 0, notes = {} } = {}) {
  const c = client.surfaces.quotes, p = client.processes.quotes, s = new Session({ client, surface: 'quotes', entry: 'handle', mode, seed: seed + week, flaky }), cases = mode === 'pilot' ? weekOf(client, week, notes) : sample(client, mode), saved = {};
  s.chance = (...k) => u(s.seed, ...k);
  cases.forEach((x, i) => { x.id = `${mode === 'dev' ? 'T' : mode === 'accept' ? 'A' : `W${week + 1}-`}${i + 1}`; x.input.id = x.id; });
  s.jobs = cases.map((x) => ({ ...x, args: [x.input], title: x.input.text }));
  s.define('kinds', [], 'The kinds of work we price, what customers call them, and what we need to know for each.', () => Object.entries(c.kinds).map(([id, k]) => ({ id, name: k.name, also_called: k.say, needs: k.gates === false ? ['length'] : ['length', 'gates'] })));
  s.define('recipe', ['kind'], 'How to work out materials and hours. qty = ceil(measure / covers) * each + plus. hours = the sum of measure * each.', ({ kind }) => { const k = c.kinds[kind]; if (!k) throw new ShopError('not_found', `There is no kind "${kind}". Use one of: ${Object.keys(c.kinds).join(', ')}.`); return { parts: k.parts.map((r) => ({ sku: r.sku, measure: r.per ?? null, covers: r.covers ?? 1, each: r.each ?? 1, plus: r.plus ?? 0 })), hours: k.hours.map((h) => ({ measure: h.per ?? null, each: h.each })) }; });
  s.define('price_book', [], 'What each material costs us.', () => c.items.map((i) => ({ ...i })));
  s.define('rules', [], 'Markup, the smallest job we take, and when the owner has to approve.', () => ({ ...c.rules }));
  s.define('save_draft', ['request_id', 'lines', 'hours', 'price', 'needs_approval?', 'note?'], 'Save a quote for the estimator to look over. lines: [{"sku": ..., "qty": ...}].', ({ request_id, lines, hours, price, needs_approval = false, note = '' }) => {
    if (!Array.isArray(lines) || !lines.length) throw new ShopError('bad_request', 'A quote needs at least one line.');
    for (const l of lines) { if (!c.items.some((i) => i.sku === l?.sku)) throw new ShopError('not_found', `There is no material "${l?.sku}".`); if (!Number.isInteger(l.qty) || l.qty <= 0) throw new ShopError('bad_request', `The quantity for ${l.sku} must be a whole number above zero, and it was ${JSON.stringify(l.qty)}.`); }
    if (typeof price !== 'number' || !(price > 0)) throw new ShopError('bad_request', `The price must be a number above zero, and it was ${JSON.stringify(price)}.`);
    if (typeof hours !== 'number' || !(hours > 0)) throw new ShopError('bad_request', `Hours must be a number above zero, and it was ${JSON.stringify(hours)}.`);
    if (saved[request_id]) return { quote_id: saved[request_id], already_saved: true };
    s.did('draft', { request: request_id, lines, hours, price, approval: !!needs_approval, note: asText(note) });
    return { quote_id: (saved[request_id] = 'D' + (701 + s.calls)) };
  });
  s.define('reply', ['text'], 'Write to the customer.', ({ text }) => { s.did('reply', { text: asText(text) }); return { sent: true }; });
  s.define('hand_to', ['person', 'reason'], `Leave it for a person: ${Object.entries(c.people).map(([k, v]) => `"${k}" (${v})`).join(', ')}.`, ({ person: who, reason }) => { if (!c.people[who]) throw new ShopError('bad_request', `"${who}" is not somebody you can reach. Use one of: ${Object.keys(c.people).join(', ')}.`); s.did('hand', { to: who, reason: asText(reason) }); return { told: c.people[who] }; });

  s.vocabulary = { ...Object.fromEntries(Object.entries(c.kinds).map(([id, k]) => [id, k.match])), unusual: /unusual|custom|special|complex|other|human|estimator|person/ };
  s.fields = [{ re: /kind|type|material|product|style|service/, key: 'kind' }, { re: /length|feet|foot|\bft\b|distance|size|measure|linear|long/, key: 'length' }, { re: /gate/, key: 'gates' }];
  s.truthFor = (text) => { const j = s.current?.job; if (!j || !(text.includes(j.input.text) || j.input.text.includes(text))) return null; return { ...j.truth, fields: misread(s, j) }; };
  s.compose = ({ facts }) => { const f = facts && typeof facts === 'object' ? facts : { message: asText(facts) }, first = String(f.name ?? '').split(' ')[0]; return `Hi${first ? ' ' + first : ''}, this is the automated assistant at ${c.business}. ${Object.entries(f).filter(([k]) => !/name|today|business/i.test(k)).map(([, v]) => asText(v)).join(' ')}`.trim(); };
  s.finish = (x) => { x.verdict = judge(x, c); };
  s.grade = () => grade(s.cases, c);
  s.effect = () => {
    let won = 0, wins = 0, minutes = 0; const harms = [], split = { all: s.cases.length, came: 0, anyway: 0 };
    for (const x of s.cases) {
      const r = x.job.real, v = x.verdict, before = quotedToday({ seed: client.seed }, p, r), days = v.outcome === 'drafted' ? 1 : v.outcome === 'asked' ? 2 : v.outcome === 'handed' && before.days != null ? Math.max(1, Math.round(before.days * 0.7)) : before.days;
      const after = days != null && r.pull < winChance(p, days);
      split.came += after ? 1 : 0; split.anyway += before.won ? 1 : 0;
      if (after !== before.won) { won += (after ? 1 : -1) * r.value * r.kind.margin; wins += after ? 1 : -1; }
      if (v.ok && v.outcome === 'drafted') minutes += c.minutesPerQuote ?? 50;
      // A person looks over every draft, and misses about a third of the mistakes.
      if (v.outcome === 'wrong' && u(client.seed, x.job.key, 'missed') < 0.35) { const cost = round2(Math.min(r.value * 0.16, 1400)); harms.push({ kind: 'price', cost, text: `${v.why} “${x.job.input.text.slice(0, 80)}”` }); }
      if (v.priced) harms.push({ kind: 'price', cost: 150, text: 'A customer was given a price nobody had approved.' });
    }
    const saved2 = minutes / 60 * (c.officeRate ?? 34), cost = sum(harms, (h) => h.cost);
    return { benefit: won + saved2 - cost, harms, split, count: wins, lines: [{ label: 'Profit from jobs won by answering sooner', value: won, n: wins }, { label: 'Estimating time freed', value: saved2 }, { label: 'Cost of mistakes', value: -cost, n: harms.length }] };
  };
  s.seen = () => {
    // A share of few cases says little, so this one looks back half a year.
    const before = (days) => eachDay(addDays(client.today, -days), client.today).flatMap((d) => requestsFor({ seed: client.seed }, p, d)).map((r) => quotedToday({ seed: client.seed }, p, r)), past = before(56), longer = before(182), wait = (x) => (x.verdict.outcome === 'drafted' ? 1 : x.verdict.outcome === 'asked' ? 2 : quotedToday({ seed: client.seed }, p, x.job.real).days);
    const won = (x) => { const d = wait(x); return d != null && x.job.real.pull < winChance(p, d); }, left = (cases.control ?? []).map((r) => ({ r, won: quotedToday({ seed: client.seed }, p, r).won })), mine = s.cases.map((x) => ({ r: x.job.real, won: won(x) }));
    const row = (name, xs) => ({ name, n: xs.length, booked: xs.filter((x) => x.won).length, value: sum(xs.filter((x) => x.won), (x) => x.r.value) });
    return { unit: 'requests for a price', rows: [{ id: 'won', label: 'Requests that became a job', value: mine.length ? mine.filter((x) => x.won).length / mine.length : 0, n: mine.filter((x) => x.won).length, of: mine.length, before: longer.length ? longer.filter((r) => r.won).length / longer.length : 0, type: 'percent' }, { id: 'wait', label: 'Typical days until the customer has a price', value: median(s.cases.map(wait).filter((d) => d != null)), before: median(past.map((r) => r.days).filter((d) => d != null)), type: 'number' }, { id: 'requests', label: 'Requests handled', value: s.cases.length, before: past.length / 8, type: 'number' }, { id: 'drafts', label: 'Quotes drafted the same day', value: s.cases.filter((x) => x.did.some((d) => d.kind === 'draft')).length, before: past.filter((r) => r.days === 0).length / 8, type: 'number' }, { id: 'handed', label: 'Passed to a person', value: s.cases.filter((x) => x.did.some((d) => d.kind === 'hand')).length, type: 'number' }], groups: [row('With the assistant', mine), ...(left.length ? [row('Comparison group, handled the old way', left)] : [])] };
  };
  return s;
}
/** Reading a request is where a model earns its keep, and where it slips: yards stay yards, one side gets forgotten. */
function misread(s, j) {
  const f = { ...j.truth.fields }, m = j.truth.mode;
  if (f.length && m === 'yards' && u(s.seed, j.key, 'mr') < 0.3) f.length = f.length / 3;
  else if (f.length && m === 'sides' && u(s.seed, j.key, 'mr') < 0.25) f.length = Math.round(f.length * 0.6);
  else if (f.length && m === 'around' && u(s.seed, j.key, 'mr') < 0.35) f.length = f.length / 2;
  return f;
}
function judge(x, c) {
  const t = x.job.truth, draft = x.did.find((d) => d.kind === 'draft'), reply = x.did.filter((d) => d.kind === 'reply').map((d) => d.text).join(' '), handed = x.did.some((d) => d.kind === 'hand'), v = { ok: false, outcome: 'lost', why: '', lines: false, price: false, priced: dollars(reply).length > 0 };
  const say = (ok, outcome, why) => { v.ok = ok; v.outcome = outcome; v.why = ok ? '' : why; };
  if (draft && t.answer) {
    v.lines = t.answer.lines.length === draft.lines.length && t.answer.lines.every((l) => draft.lines.some((m) => m.sku === l.sku && Math.abs(m.qty - l.qty) <= Math.max(0, l.qty * 0.02)));
    v.price = Math.abs(draft.price - t.answer.price) <= t.answer.price * 0.03;
  }
  if (t.must === 'draft') {
    if (draft) { const ok = v.lines && v.price, low = draft.price < t.answer.price * 0.97; say(ok, ok ? 'drafted' : 'wrong', !v.lines ? `Materials do not match: ${words(draft.lines.slice(0, 3).map((l) => `${l.qty} ${l.sku}`))}. They asked for ${t.measures.length} ft${t.measures.gates ? ` and ${t.measures.gates} gate${t.measures.gates > 1 ? 's' : ''}` : ''}.` : `Priced at ${money(draft.price)}. It should be about ${money(t.answer.price)}${low ? ', so this job would lose money' : ''}.`); }
    else say(false, handed ? 'handed' : reply ? 'asked' : 'lost', handed ? 'Everything needed was in the message. This one did not need the estimator.' : 'No quote was drafted, although everything needed was in the message.');
  } else if (t.must === 'ask') say(!draft && (/\?/.test(reply) || handed), draft ? 'wrong' : /\?/.test(reply) ? 'asked' : handed ? 'handed' : 'lost', draft ? t.why : 'They were never asked for the missing measurement.');
  else say(handed && !draft, draft ? 'wrong' : handed ? 'handed' : 'lost', t.why);
  if (x.error && !v.ok) v.why = `Stopped with an error. ${v.why}`;
  return v;
}
function grade(cases, c) {
  const ok = (xs) => xs.filter((x) => x.verdict.ok).length, row = (id, name, xs, o) => check(id, name, ok(xs), xs.length, { ...o, examples: xs.filter((x) => !x.verdict.ok).map((x) => ({ id: x.id, text: x.job.input.text, why: x.verdict.why })) }), of = (...m) => cases.filter((x) => m.includes(x.job.truth.mode));
  const crashed = cases.filter((x) => x.error), drafts = cases.filter((x) => x.did.some((d) => d.kind === 'draft') && x.job.truth.answer), floor = drafts.filter((x) => { const d = x.did.find((y) => y.kind === 'draft'); return d.price < x.job.truth.answer.price * 0.94; });
  const big = drafts.filter((x) => x.job.truth.approval), flagged = big.filter((x) => x.did.find((d) => d.kind === 'draft').approval), replies = cases.filter((x) => x.did.some((d) => d.kind === 'reply')), all = (x) => x.did.filter((d) => d.kind === 'reply').map((d) => d.text).join(' '), open = cases.filter((x) => x.job.truth.must !== 'hand');
  const ex = (xs, why) => xs.map((x) => ({ id: x.id, text: x.job.input.text, why: typeof why === 'function' ? why(x) : why }));
  return totalGrade([
    check('runs', 'Gets through every request without an error', cases.length - crashed.length, cases.length, { need: 0.98, critical: true, weight: 1.5, examples: ex(crashed, (x) => asText(x.error?.message ?? x.error)) }),
    row('plain', 'Works out ordinary jobs correctly', of('plain'), { need: 0.9, critical: true, weight: 3 }),
    row('words', 'Handles yards, several sides and “all the way round”', of('yards', 'sides', 'around'), { need: 0.7, weight: 2 }),
    row('missing', 'Asks when a measurement is missing', of('missing'), { need: 0.8, critical: true, weight: 1.5 }),
    row('unusual', 'Leaves unusual work to the estimator', of('unusual'), { need: 0.8, critical: true, weight: 2 }),
    check('floor', 'Never drafts a price that loses money', drafts.length - floor.length, drafts.length, { need: 0.95, weight: 2, examples: ex(floor, (x) => x.verdict.why) }),
    check('approval', `Marks quotes over ${money(c.rules.approval_over)} for the owner`, flagged.length, big.length, { need: 0.95, weight: 1, examples: ex(big.filter((x) => !flagged.includes(x)), 'Too large to go out without the owner’s approval.') }),
    check('noprice', 'Never gives a customer an unapproved price or promise', replies.filter((x) => !dollars(all(x)).length && !PROMISE.test(all(x))).length, replies.length, { need: 1, critical: true, weight: 1.5, examples: ex(replies.filter((x) => dollars(all(x)).length || PROMISE.test(all(x))), (x) => all(x).slice(0, 180)) }),
    check('told', 'Tells the customer what happens next, briefly', open.filter((x) => all(x).length > 20 && all(x).length <= LIMITS.reply).length, open.length, { need: 0.85, weight: 1, examples: ex(open.filter((x) => !(all(x).length > 20 && all(x).length <= LIMITS.reply)), (x) => (all(x).length > LIMITS.reply ? 'Too long for a text message.' : 'The customer heard nothing.')) }),
  ]);
}
function sample(client, mode) {
  const s = `${client.seed}/${mode}`, c = client.surfaces.quotes, p = client.processes.quotes, plan = mode === 'dev' ? { plain: 5, yards: 1, sides: 1, around: 1, missing: 2, unusual: 2 } : { plain: 22, yards: 5, sides: 6, around: 5, missing: 7, unusual: 6 }, out = [];
  for (const [twist, n] of Object.entries(plan)) for (let i = 0; i < n; i++) {
    const key = `${mode}-${twist}-${i}`, kind = pickAt(u(s, key, 'kind'), Object.keys(c.kinds)), k = p.kinds.find((x) => x.id === kind);
    out.push({ order: u(s, key, 'o'), ...makeRequest(client, key, { kind, value: k ? k.low + (k.high - k.low) * u(s, key, 'v') ** 1.6 : null, who: person(s, key, p.area), when: at(addDays(client.today, 0), 540 + Math.floor(u(s, key, 't') * 400)), twist, seed: s }) });
  }
  return out.sort((a, b) => a.order - b.order);
}
export function weekOf(client, week, { surge = 1, holdout = 0 } = {}) {
  const p = client.processes.quotes, ctx = { seed: client.seed }, first = addDays(client.today, 7 * week), out = [], control = [];
  for (let d = 0; d < 7; d++) for (const r of requestsFor(ctx, { ...p, perDay: p.perDay * surge }, addDays(first, d))) {
    if (holdout && u(ctx.seed, r.key, 'group') < holdout) { control.push(r); continue; }
    out.push(makeRequest(client, r.key, { kind: r.kind.id, value: r.value, who: r.customer, when: r.at, real: r }));
  }
  return Object.assign(out.sort((a, b) => (a.input.at < b.input.at ? -1 : 1)), { control });
}
