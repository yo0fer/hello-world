// Turning what was learned into claims that can be checked: what is wrong, how we know, what it costs.
import { personOf } from './engagement.js';
import { workOut, column, period } from './explore.js';
import { money, about } from './format.js';
import { clamp } from './rng.js';

const M = (id, area, name, explain) => ({ id, area, name, explain });
/** Ways small businesses lose money. The learner picks from all of them, whichever apply here. */
export const MECHANISMS = [
  M('unanswered-demand', 'Winning customers', 'People reach out and nobody gets back to them in time', 'Calls, forms and texts that go unanswered, or are answered after the customer has gone elsewhere.'),
  M('slow-quotes', 'Winning customers', 'Prices take too long to reach the customer', 'Requests for a quote sit in a queue while a competitor answers.'),
  M('weak-follow-up', 'Winning customers', 'Quotes go out and nobody follows up', 'Undecided customers never hear from the business again.'),
  M('too-few-leads', 'Winning customers', 'Not enough people know the business exists', 'Demand is genuinely thin, and existing capacity to serve it is idle.'),
  M('wrong-audience', 'Winning customers', 'Marketing money reaches people who would have bought anyway', 'Reported results look good but few sales were caused by the spending.'),
  M('reputation-leak', 'Winning customers', 'Poor reviews are turning people away', 'Prospects look the business up and choose somebody else.'),
  M('underpricing', 'Pricing', 'Prices are too low for the work', 'Customers would pay more, or some work is sold below cost.'),
  M('inaccurate-quotes', 'Pricing', 'Quotes are wrong, so some jobs lose money', 'Items are missed or miscounted when a price is put together.'),
  M('no-shows', 'Doing the work', 'Booked customers do not turn up', 'Reserved time goes unused and nobody else is offered it.'),
  M('idle-capacity', 'Doing the work', 'People or equipment stand idle', 'There is work to do, but it is arranged so that capacity is wasted.'),
  M('understaffed', 'Doing the work', 'There are not enough people', 'Everyone is fully used and work is being turned away.'),
  M('rework', 'Doing the work', 'Work has to be done twice', 'Faults or misunderstandings mean a second trip or a remake.'),
  M('low-performance', 'Doing the work', 'One person is underperforming', 'Results differ between people doing the same work under the same conditions.'),
  M('overproduction', 'Doing the work', 'Too much is made of some things and too little of others', 'What is made does not follow what sells.'),
  M('order-errors', 'Doing the work', 'Orders are taken down wrong', 'What the customer asked for and what was entered do not match.'),
  M('late-billing', 'Getting paid', 'Finished work is invoiced late, or never', 'Between the work and the invoice something waits or gets lost.'),
  M('slow-collections', 'Getting paid', 'Customers pay late and nobody chases', 'Invoices go out on time, then sit unpaid.'),
  M('cost-creep', 'Getting paid', 'A cost has crept up without anybody noticing', 'A supplier, subscription or material costs more than it used to and prices have not followed.'),
  M('knowledge-bottleneck', 'Running the place', 'Answers live in one person’s head', 'Work stops until somebody in particular can be asked.'),
  M('service-overload', 'Running the place', 'Staff drown in routine questions', 'Skilled people spend their day on requests that hardly vary.'),
  M('duplicate-entry', 'Running the place', 'The same information is typed in more than once', 'Systems do not talk to each other, so people carry data between them.'),
  M('document-chasing', 'Running the place', 'Time goes on chasing missing documents', 'Work cannot start until papers arrive, and somebody has to keep asking.'),
  M('reporting-gap', 'Running the place', 'Nobody can see the numbers they need', 'Decisions are made on instinct because the figures come late or not at all.'),
  M('silent-churn', 'Keeping customers', 'Regulars drift away and nobody notices', 'Customers stop buying without complaining, and nobody reaches out.'),
];
export const mechanism = (id) => MECHANISMS.find((m) => m.id === id);

/** Ways to build an estimate. Each is a chain of numbers multiplied together. */
export const ESTIMATES = [
  { id: 'sales', name: 'Sales that never happen', parts: [['How many times a month does it happen?', ''], ['Of those, what share is truly lost? (percent)', '', 0.01], ['What is one worth in sales? (dollars)', ''], ['How much of a sale is left after direct costs? (percent)', '', 0.01]] },
  { id: 'time', name: 'Time that is wasted', parts: [['How many times a month does it happen?', ''], ['How many minutes does each one take?', '', 1 / 60], ['What does an hour of that person cost? (dollars)', '']] },
  { id: 'waste', name: 'Things thrown away or done twice', parts: [['How many a month?', ''], ['What does each one cost? (dollars)', '']] },
  { id: 'money', name: 'Work that is never paid for', parts: [['How much of it is there in a month? (dollars)', ''], ['What share never arrives? (percent)', '', 0.01]] },
];
export const estimate = (f) => { const e = ESTIMATES.find((x) => x.id === f.kind) ?? ESTIMATES[0], v = f.steps ?? []; return e.parts.every((_, i) => Number.isFinite(parseFloat(v[i]))) ? Math.round(e.parts.reduce((x, p, i) => x * parseFloat(v[i]) * (p[2] ?? 1), 1)) : 0; };

const fieldsOf = (spec) => new Set([spec.field, spec.by, ...(spec.where ?? []).map((f) => f.f), ...(spec.is ?? []).map((f) => f.f)].filter(Boolean).map((f) => f.split(':')[0]));

/** Does this pinned item support this cause? */
export function supports(client, truth, p) {
  if (p.fact) return truth.proof.people.includes(p.fact) ? 'people' : null;
  if (p.doc) return (truth.proof.docs ?? []).includes(p.doc) ? 'records' : null;
  if (p.spec) {
    const need = truth.proof.data.find((d) => d.table === p.spec.table);
    if (!need) return null;
    const used = fieldsOf(p.spec);
    return !need.fields || need.fields.some((f) => used.has(f)) ? 'records' : null;
  }
  return null;
}

/** The true monthly cost, as a range where more than one way of counting is fair. */
export function trueCost(world, truth) {
  const full = world.costs[truth.mechanism], low = truth.low ? world.facts[truth.low] ?? full : full;
  return { low: Math.min(low, full), high: Math.max(low, full), mid: (low + full) / 2 };
}

export function judgeSize(world, truth, monthly) {
  if (!(monthly > 0)) return { score: 0, verdict: 'none' };
  const { low, high } = trueCost(world, truth), near = clamp(monthly, low, high), ratio = monthly / near;
  const margin = truth.pureProfit ? 1 : world.books.grossShare;
  const off = Math.max(ratio, 1 / ratio);
  if (off <= 1.25) return { score: 1, verdict: 'close', ratio };
  if (margin < 1 && ratio > 1.25 && Math.max(monthly * margin / clamp(monthly * margin, low, high), clamp(monthly * margin, low, high) / (monthly * margin)) <= 1.25) return { score: 0.5, verdict: 'revenue', ratio };
  if (off <= 2) return { score: 0.6, verdict: ratio > 1 ? 'high' : 'low', ratio };
  if (off <= 4) return { score: 0.25, verdict: ratio > 1 ? 'far-high' : 'far-low', ratio };
  return { score: 0, verdict: ratio > 1 ? 'far-high' : 'far-low', ratio };
}

const SIZE_LINE = {
  none: 'There is no figure yet. A rough estimate with the working shown beats none.',
  close: 'The size of your estimate holds up.',
  revenue: 'This looks like lost sales, not lost profit. The owner does not keep the whole sale. Take off what it would have cost to do the work.',
  high: 'Your figure is on the high side. Check whether every one of those cases was really lost.',
  low: 'Your figure is on the low side. Check whether you have counted a full month, and every route it happens through.',
  'far-high': 'Your figure is several times too big. Rebuild it step by step: how many, how often, worth how much, and how much of that is profit.',
  'far-low': 'Your figure is several times too small. Rebuild it step by step: how many, how often, worth how much.',
};

// Every sum has two halves: how often, and how much each time. When one of them holds up, the mentor says so and points to the other.
const HALVES = {
  sales: { often: 'What one sale brings looks right. Check the first two numbers: how often it happens, and how many of those are really lost.', worth: 'How often it happens looks right. Check the last two numbers: what one is worth, and how much of that is left.' },
  time: { often: 'The pay looks right. Check how often it happens, and how long it takes.', worth: 'The hours look right. Check what an hour costs.' },
  waste: { often: 'What each one costs looks right. Check how many there are in a month.', worth: 'How many there are looks right. Check what each one costs.' },
  money: { often: 'The amount looks right. Check what share of it never arrives.', worth: 'The share looks right. Check how much of it there is in a month.' },
};
/** Which half of the learner's sum is off: 'often' or 'worth'. Null when both are, or when the two sums are built too differently to compare. */
export function offHalf(world, truth, finding) {
  const v = (finding.steps ?? []).map(parseFloat), kind = finding.kind ?? 'sales', e = ESTIMATES.find((x) => x.id === kind); if (!e || v.length < e.parts.length || !v.slice(0, e.parts.length).every((x) => x > 0)) return null;
  const { parts, total } = workOut(world, truth.sizing), money = parts.filter((p) => p.type === 'money'), margin = parts.filter((p) => p.book === 'grossShare');
  if (money.length !== 1 || (!truth.pureProfit && !margin.length)) return null;
  const worth = money[0].value * (margin[0]?.value ?? 1), often = total / worth, mine = kind === 'sales' ? [v[0] * v[1] / 100, v[2] * v[3] / 100] : kind === 'time' ? [v[0] * v[1] / 60, v[2]] : kind === 'waste' ? [v[0], v[1]] : [v[1] / 100, v[0]];
  const off = (a, b) => Math.max(a / b, b / a) > 1.25, o = off(mine[0], often), w = off(mine[1], worth);
  return o === w ? null : o ? 'often' : 'worth';
}
/** What the mentor says about the size of a figure. It names the number to look at again, and never the right one. */
function sizeLine(size, world, truth, finding) {
  const half = ['high', 'low', 'far-high', 'far-low'].includes(size.verdict) ? offHalf(world, truth, finding) : null; if (!half) return SIZE_LINE[size.verdict];
  const far = size.verdict.startsWith('far'), high = size.verdict.endsWith('high');
  return `Your figure is ${far ? `several times too ${high ? 'big' : 'small'}` : `on the ${high ? 'high' : 'low'} side`}. ${HALVES[finding.kind ?? 'sales'][half]}`;
}

/** From the third difficulty on, and with clients nobody has met, a review says how well something is shown, not whether it is true. */
export const quiet = (client) => client.tier >= 3 || !!client.made;
function shown(pins, monthly) {
  const people = pins.some((p) => p.person), records = pins.some((p) => p.spec || p.doc);
  return [
    { ok: people && records, text: people && records ? 'You have what people say and what the records show. Read both once more as somebody who hopes that you are wrong.' : people ? 'So far this rests on what people told you. Which record would show it, and which one would prove you wrong?' : records ? 'The records are there, but nobody has told you why it happens. Ask the people who do that work.' : 'Nothing is attached yet. What would convince a doubtful owner?' },
    { ok: monthly > 0, text: monthly > 0 ? 'You have a figure. Which step of it would the owner doubt first? Check that one again.' : SIZE_LINE.none },
  ];
}

/** Review one finding. The mentor's words never say what else is wrong. */
export function assess(client, world, eng, finding) {
  const truth = client.truths.find((t) => t.mechanism === finding.mechanism || (t.also ?? []).includes(finding.mechanism));
  const pins = (finding.pins ?? []).map((id) => eng.pins.find((p) => p.id === id)).filter(Boolean);
  const decoy = (client.decoys ?? []).find((d) => d.mechanism === finding.mechanism);
  if (!truth) {
    return { id: finding.id, truth: null, cause: 0, evidence: 0, size: 0, total: 0, people: false, records: false, solid: false, lines: [decoy?.rebuttal ?? 'I cannot find support for this in the records. What would you expect to see if it were true, and did you look?'] };
  }
  const kinds = pins.map((p) => supports(client, truth, p)), people = kinds.includes('people'), records = kinds.includes('records');
  const evidence = (people ? 0.5 : 0) + (records ? 0.5 : 0), exact = truth.mechanism === finding.mechanism, size = judgeSize(world, truth, +finding.monthly);
  const lines = [];
  lines.push(people && records ? 'You have both sides of the evidence: what people say, and what the records show.'
    : people ? 'So far this rests on what people told you. Find the records that would show it, and pin them.'
      : records ? 'The records point this way. Now find out from the people involved why it happens.' : pins.length ? 'The items you attached do not really bear on this. Which ones would convince a doubtful owner?' : 'Nothing is attached yet. What would convince a doubtful owner?');
  lines.push(sizeLine(size, world, truth, finding));
  const total = 0.4 * (exact ? 1 : 0.75) + 0.3 * evidence + 0.3 * size.score;
  return { id: finding.id, truth: truth.id, cause: exact ? 1 : 0.75, evidence, people, records, size: size.score, verdict: size.verdict, ratio: size.ratio ?? null, total, solid: evidence === 1 && size.score >= 0.5, lines };
}

/** Review the whole diagnosis. Early clients say plainly how much is still hidden; later ones leave the learner to judge. */
export function reviewDiagnosis(client, world, eng) {
  const each = eng.findings.map((f) => ({ ...assess(client, world, eng, f), ...(quiet(client) ? { shown: shown((f.pins ?? []).map((id) => eng.pins.find((p) => p.id === id)).filter(Boolean), +f.monthly) } : {}) })), found = new Set(each.filter((r) => r.truth).map((r) => r.truth));
  const weight = (t) => t.weight ?? 1, all = client.truths.reduce((s, t) => s + weight(t), 0);
  const best = client.truths.map((t) => ({ t, r: each.filter((x) => x.truth === t.id).sort((a, b) => b.total - a.total)[0] }));
  const wrong = each.filter((r) => !r.truth).length, raw = best.reduce((s, b) => s + weight(b.t) * (b.r?.total ?? 0), 0) / all;
  const main = client.truths.reduce((a, b) => (weight(b) > weight(a) ? b : a)), gotMain = found.has(main.id);
  let summary;
  if (quiet(client)) summary = 'Whether you have found the right problems is yours to judge, as it will be with a real client. Below you see how well each one is shown.';
  else if (client.tier <= 1) summary = !eng.findings.length ? 'Write down at least one finding first.' : gotMain ? (found.size === client.truths.length ? 'You have found what matters here. Decide which one you would fix first, and why.' : 'You have found something worth a lot to them. There is at least one more thing going on, if you want to keep digging.') : found.size ? 'That is real, but there is something bigger. Follow a customer from the first contact to the last dollar and look for where they drop out.' : 'Nothing here is holding the business back yet. Go and see where work waits, gets lost or gets done twice.';
  else summary = gotMain ? 'There is enough here to put in front of the owner.' : 'I would not take this to the owner yet. Ask yourself what would be different next month if you fixed it.';
  return { each, found: [...found], score: clamp(raw - wrong * 0.08, 0, 1), wrong, gotMain, summary };
}

/** The worked answer, shown only in the debrief. */
export function workedExample(world, truth) {
  const w = workOut(world, truth.sizing), cost = trueCost(world, truth);
  return { ...w, line: `${about(w.total)} a month`, truth: cost, range: cost.high - cost.low > cost.high * 0.1 ? `${about(cost.low)} to ${about(cost.high)}` : about(cost.mid) };
}

/** A note as the learner would say it. What people said and what was seen is already in words; a question to the records is not. */
export const inWords = (p) => (p.spec && p.words?.trim() ? p.words.trim() : p.title);
/** Where a record comes from, for people who want to look it up. */
export function sourceOf(world, p) { const t = p.spec && world.tables[p.spec.table], when = t && period(t); return t ? [t.title, when?.text].filter(Boolean).join(', ') : ''; }
export const evidenceLine = (client, p) => (p.person ? `${personOf(client, p.person)?.name}: ${p.title}` : inWords(p));
export const usesTable = (world, spec) => !!world.tables[spec.table] && [...fieldsOf(spec)].every((f) => column(world.tables[spec.table], f));
export const moneyLine = (f) => (f.monthly ? `${money(f.monthly)} a month` : 'not sized yet');
