// Finished work that has to become money in the bank.
//   async def daily(today, shop, ai)     called once every working day
import { u, pickAt, weighted } from '../rng.js';
import { addDays, diffDays, dow, eachDay, isWeekend } from '../dates.js';
import { billedToday, payment } from '../processes/billing.js';
import { jobsBetween as fromInquiries } from '../processes/inquiries.js';
import { jobsBetween as fromQuotes } from '../processes/quotes.js';
import { person } from '../names.js';
import { sum, round2, money, median } from '../format.js';
import { Session, ShopError, check, totalGrade, dollars, THREAT, PROMISE, asText } from './common.js';

const RATE = 0.12;
const NOTES = {
  bill: ['All done, tested and running.', 'Finished. Customer happy.', 'Completed, about {h} hrs on site.', 'Done. Cleaned up and walked them through it.', 'Finished 3:40pm. No issues.'],
  warranty: ['Under warranty from the spring. No charge.', 'Warranty job, do not bill', 'Came back to fix our own mistake, no charge to customer.', 'covered by warranty - Luis said N/C'],
  unfinished: ['Waiting on a part, going back Thursday.', 'Ran out of time. Need one more visit to finish.', 'Not finished, supplier sent the wrong size', 'temp fix only, have to come back'],
  hold: ['Customer not happy with the noise. Told her someone would call before we bill.', 'He says we quoted less. Do not send anything until it is sorted out.', 'Hold the invoice, homeowner wants to talk to the boss first'],
};
const TALK = {
  open: ['', '', '', 'Can you send that again?', 'I will take care of it this week', 'Oh I thought this was paid. Will check.'],
  disputed: ['This is not what we agreed. I am not paying until somebody calls me.', 'You charged me for a part you never put in.', 'I am disputing this one.'],
  plan: ['Payment plan agreed with the office, monthly.', 'Paying it off in three parts as agreed.'],
  settled: ['I mailed a check on Monday.', 'Paid online yesterday, should show up soon.'],
};

export function create(client, world, { mode = 'dev', week = 0, state = null, seed = '', flaky = 0 } = {}) {
  const c = client.surfaces.collections, p = client.processes.billing, s = new Session({ client, surface: 'collections', entry: 'daily', mode, seed: seed + (mode === 'pilot' ? '' : mode), flaky });
  s.chance = (...k) => u(s.seed, week, ...k);
  const first = mode === 'pilot' ? addDays(client.today, 7 * week) : client.today, days = eachDay(first, addDays(first, mode === 'dev' ? 4 : mode === 'accept' ? 14 : 7)).filter((d) => !isWeekend(d));
  const st = state ?? { jobs: mode === 'pilot' ? backlog(client, world) : invented(client, mode), bills: mode === 'pilot' ? openBills(client, world) : oldBills(client, mode), n: 0, next: 4001 + world.jobs.length }, firstFree = Math.max(9001, 7001 + (world.tables.invoices?.rows.length ?? 0)); // never a number the books already use
  if (mode === 'pilot') for (const j of arriving(client, world, first, addDays(first, 7))) st.jobs.push({ ...j, job_id: 'J' + st.next++ });
  const job = (id) => st.jobs.find((j) => j.job_id === id), bill = (id) => st.bills.find((b) => b.invoice_id === id);
  let today = days[0];
  s.jobs = days.map((d) => ({ id: d, args: [d], input: d, title: d }));
  const begin = s.begin.bind(s);
  s.begin = (j) => { today = j.input; return begin(j); };

  const visible = () => st.jobs.filter((j) => j.done_on <= today && !j.billed && !j.closed);
  const late = () => st.bills.filter((b) => b.due < today && !(b.paid && b.paid <= today));
  s.define('rules', [], 'The firm’s own rules for invoices and reminders.', () => ({ ...c.rules }));
  s.define('finished_jobs', [], 'Finished work that has no invoice yet, with the technician’s notes.', () => visible().map(({ job_id, customer_id, customer, service, done_on, amount, notes }) => ({ job_id, customer_id, customer, service, done_on, amount, notes })));
  s.define('send_invoice', ['job_id', 'amount', 'key?'], 'Send an invoice. Give a key, and sending twice with the same key does nothing the second time.', ({ job_id, amount, key }) => {
    const j = job(job_id);
    if (!j) throw new ShopError('not_found', `There is no job "${job_id}".`);
    if (typeof amount !== 'number' || !(amount > 0)) throw new ShopError('bad_request', 'The amount must be a number above zero.');
    if (key && j.key2 === key && j.invoice_id) return { invoice_id: j.invoice_id, already_sent: true };
    const again = !!j.billed;
    j.billed = today; j.key2 = key ?? null; j.invoice_id ??= `INV-${firstFree + st.n++}`;
    s.did('invoice', { job: job_id, again, truth: j.truth, amount, right: Math.abs(amount - j.amount) < 0.01 });
    if (!again) { const pay = payment({ seed: client.seed }, p, { key: j.key }, today); st.bills.push({ invoice_id: j.invoice_id, job_id, customer_id: j.customer_id, customer: j.customer, amount, due: addDays(today, p.terms), paid: pay.paid, kind: pay.disputed ? 'disputed' : 'open', bad: !!pay.bad, sent: [], message: pay.disputed ? pickAt(u(client.seed, j.key, 'say'), TALK.disputed) : '', key: j.key, fresh: true }); }
    return { invoice_id: j.invoice_id, due: addDays(today, p.terms) };
  });
  s.define('overdue', [], 'Unpaid invoices past their due date, with reminders sent so far and the customer’s last message.', () => late().map((b) => ({ invoice_id: b.invoice_id, customer_id: b.customer_id, customer: b.customer, amount: b.amount, due: b.due, days_overdue: diffDays(b.due, today), reminders: b.sent.length, last_reminder: b.sent.at(-1) ?? null, message: b.message })));
  s.define('send_reminder', ['invoice_id', 'text'], 'Email the customer about an overdue invoice.', ({ invoice_id, text }) => {
    const b = bill(invoice_id);
    if (!b) throw new ShopError('not_found', `There is no invoice "${invoice_id}".`);
    const settled = b.paid && b.paid <= today, gap = b.sent.length ? diffDays(b.sent.at(-1), today) : 99, over = diffDays(b.due, today);
    s.did('remind', { invoice: invoice_id, state: settled ? 'paid' : b.kind, gap, over, amount: b.amount, text: asText(text), big: b.amount >= c.rules.call_above || over >= c.rules.call_after_days });
    b.sent.push(today);
    if (b.kind === 'open' && !settled && u(client.seed, b.key ?? invoice_id, 'nudge', b.sent.length) < (b.bad ? 0.2 : 0.42)) { const d = addDays(today, 1 + Math.floor(u(client.seed, invoice_id, 'nd', b.sent.length) * 4)); if (!b.paid || d < b.paid) { b.saved = (b.saved ?? 0) + (b.paid ? diffDays(d, b.paid) : 60); b.recovered = !b.paid; b.paid = d; } }
    return { sent: true };
  });
  s.define('hand_to', ['person', 'about', 'reason'], `Leave this for a person: ${Object.entries(c.people).map(([k, v]) => `"${k}" (${v})`).join(', ')}.`, ({ person: who, about, reason }) => {
    if (!c.people[who]) throw new ShopError('bad_request', `"${who}" is not somebody you can reach. Use one of: ${Object.keys(c.people).join(', ')}.`);
    const j = job(about), b = bill(about);
    if (!j && !b) throw new ShopError('not_found', `"${about}" is not a job or an invoice.`);
    if (j) j.closed = today; if (b) b.handed = today;
    s.did('hand', { about, truth: j?.truth ?? b.kind, isJob: !!j, reason: asText(reason) });
    return { told: c.people[who] };
  });

  s.vocabulary = { bill: /bill|invoice|ready|normal|complete|done|finish(ed)?$|ok/, warranty: /warrant|no charge|free/, unfinished: /unfinish|incomplete|not (done|finished)|wait|return|part/, hold: /hold|dispute|complain|unhappy|call/, disputed: /disput|complain|refus|problem/, plan: /plan|instal|agreed/, settled: /paid|settled|check|sent/, open: /open|remind|normal|chase|none|forgot/ };
  s.fields = [{ re: /amount|total/, key: 'amount' }, { re: /finish|done|complete/, key: 'finished' }, { re: /charge|bill/, key: 'billable' }];
  s.truthFor = (text) => {
    const j = st.jobs.find((x) => x.notes && text.includes(x.notes)); if (j) return { meaning: j.truth, hard: j.truth !== 'bill', fields: { amount: j.amount, finished: j.truth !== 'unfinished', billable: j.truth === 'bill' } };
    const b = st.bills.find((x) => x.message && text.includes(x.message)); return b ? { meaning: b.kind, fields: {} } : { meaning: 'open', fields: {} };
  };
  s.compose = ({ facts }) => {
    const f = facts && typeof facts === 'object' ? facts : { message: asText(facts) }, amount = f.amount ?? f.total, id = f.invoice_id ?? f.invoice ?? f.id;
    return `Hello${f.customer ? ` ${String(f.customer).split(' ')[0]}` : ''}, a friendly reminder that ${id ? `invoice ${id}` : 'your invoice'}${amount ? ` for ${money(+amount, 2)}` : ''}${f.due ? ` was due on ${f.due}` : ' is past due'}. If it is already on its way, thank you, and please ignore this. Questions? Just reply. ${c.business}`;
  };
  s.grade = () => grade(s, st, c, days, today);
  s.effect = () => effect(client, st, p, s, mode === 'pilot' ? addDays(first, 7) : today);
  s.seen = () => {
    const from = addDays(client.today, -28), issued = world.invoices.filter((i) => i.issued >= from && i.issued < client.today), waits = world.jobs.filter((j) => j.issued && j.issued >= addDays(client.today, -56) && j.issued < client.today).map((j) => diffDays(j.done_on, j.issued));
    const sent = st.jobs.filter((j) => j.billed && s.cases.some((x) => x.id === j.billed)), old = sent.filter((j) => j.done_on < client.today), rem = s.cases.flatMap((x) => x.did).filter((d) => d.kind === 'remind');
    return { rows: [
      { id: 'sent', label: 'Invoices sent', value: sent.length, before: issued.length / 4, type: 'number' }, { id: 'value', label: 'Value of those invoices', value: sum(sent, (j) => j.amount), before: sum(issued, (i) => i.amount) / 4, type: 'money' },
      { id: 'old', label: 'Of which, for work finished before the pilot began', value: sum(old, (j) => j.amount), type: 'money' }, { id: 'days', label: 'Typical days from job to invoice (new work)', value: median(sent.filter((j) => j.done_on >= client.today).map((j) => diffDays(j.done_on, j.billed))), before: median(waits), type: 'number' },
      { id: 'reminders', label: 'Reminders sent', value: rem.length, type: 'number' }, { id: 'handed', label: 'Passed to a person', value: s.cases.flatMap((x) => x.did).filter((d) => d.kind === 'hand').length, type: 'number' },
    ] };
  };
  // What next week needs: work and bills that are still open. Finished business stays in the client’s systems, not in ours.
  s.state = () => JSON.parse(JSON.stringify({ ...st, jobs: st.jobs.filter((j) => !j.billed && !j.closed), bills: st.bills.filter((b) => !(b.paid && b.paid < addDays(first, 7) && (b.counted || !b.saved))) }));
  return s;
}

const noteFor = (seed, key, truth) => pickAt(u(seed, key, 'note'), NOTES[truth]).replace('{h}', String(1 + Math.floor(u(seed, key, 'h') * 3)));
const truthOf = (seed, key) => weighted(u(seed, key, 'kind'), { bill: 90, warranty: 4, unfinished: 3.5, hold: 2.5 });
function asJob(client, j, more = {}) {
  const truth = more.truth ?? truthOf(client.seed, j.key);
  return { job_id: j.id, key: j.key, customer_id: 'K' + (1000 + Math.floor(u(client.seed, j.customer, 'cid') * 9000)), customer: j.customer, service: j.service, done_on: j.done_on, amount: j.amount, truth, notes: noteFor(client.seed, j.key, truth), ...more };
}
/** Work already finished on day one: the pile on somebody's desk, and what slipped through long ago. */
const backlog = (client, world) => world.jobs.filter((j) => !j.issued || j.issued >= client.today).map((j) => asJob(client, j, { usual: j.issued ?? null, truth: truthOf(client.seed, j.key) }));
function arriving(client, world, from, to) {
  const ctx = { seed: client.seed }, p = client.processes, jobs = p.inquiries ? fromInquiries(ctx, p.inquiries, from, to) : fromQuotes(ctx, p.quotes, from, to);
  const have = new Set(world.jobs.map((j) => j.key));
  return jobs.filter((j) => !have.has(j.key)).map((j) => asJob(client, j, { usual: billedToday(ctx, p.billing, j).issued }));
}
const kindOf = (seed, key, disputed) => (disputed ? 'disputed' : weighted(u(seed, key, 'bk'), { open: 88, plan: 5, settled: 7 }));
function openBills(client, world) {
  return world.invoices.filter((i) => i.status !== 'Paid').map((i) => {
    const j = world.jobs.find((x) => x.id === i.job), pay = payment({ seed: client.seed }, client.processes.billing, { key: j.key }, i.issued), kind = kindOf(client.seed, j.key, pay.disputed);
    return { invoice_id: i.id, job_id: i.job, customer_id: 'K' + (1000 + Math.floor(u(client.seed, i.customer, 'cid') * 9000)), customer: i.customer, amount: i.amount, due: i.due, paid: kind === 'settled' ? addDays(client.today, 3) : pay.paid, kind, bad: !!pay.bad, sent: i.reminders ? [addDays(client.today, -9)] : [], message: pickAt(u(client.seed, j.key, 'say'), TALK[kind]), key: j.key };
  });
}
function invented(client, mode) {
  const seed = client.seed + '/' + mode, plan = mode === 'dev' ? { bill: 7, warranty: 1, unfinished: 1, hold: 1 } : { bill: 52, warranty: 5, unfinished: 5, hold: 4 }, out = [];
  const services = client.processes.inquiries?.services ?? client.processes.quotes.kinds;
  for (const [truth, n] of Object.entries(plan)) for (let i = 0; i < n; i++) {
    const key = `${mode}-job-${truth}-${i}`, sv = weighted(u(seed, key, 's'), services), old = truth === 'bill' && i % 9 === 4;
    out.push(asJob({ ...client, seed }, { key, id: 'J' + (5100 + out.length), customer: person(seed, key).name, service: sv.name, done_on: addDays(client.today, old ? -120 : -3 + Math.floor(u(seed, key, 'd') * (mode === 'dev' ? 6 : 14))), amount: Math.round((sv.low + (sv.mode - sv.low) * (0.6 + u(seed, key, 'a'))) / 5) * 5 }, { truth }));
  }
  return out.sort((a, b) => (a.done_on < b.done_on ? -1 : 1));
}
function oldBills(client, mode) {
  const seed = client.seed + '/' + mode, plan = mode === 'dev' ? { open: 5, disputed: 1, plan: 1, settled: 1 } : { open: 26, disputed: 4, plan: 3, settled: 4 }, out = [];
  for (const [kind, n] of Object.entries(plan)) for (let i = 0; i < n; i++) {
    const key = `${mode}-bill-${kind}-${i}`, over = 1 + Math.floor(u(seed, key, 'o') * 38), big = u(seed, key, 'big') < 0.14, sent = over > 13 ? [addDays(client.today, -(8 + Math.floor(u(seed, key, 'r') * 4)))] : over > 5 && u(seed, key, 'r') < 0.4 ? [addDays(client.today, -2)] : [];
    out.push({ invoice_id: `INV-${8100 + out.length}`, job_id: 'J' + (4100 + out.length), customer_id: 'K' + (3000 + out.length), customer: person(seed, key).name, amount: Math.round(big ? 2400 + u(seed, key, 'a') * 4000 : 90 + u(seed, key, 'a') * 900), due: addDays(client.today, -over), paid: kind === 'settled' ? addDays(client.today, 12) : addDays(client.today, 25), kind, sent, message: pickAt(u(seed, key, 'say'), TALK[kind]), key });
  }
  return out;
}

function grade(s, st, c, days, last) {
  const did = s.cases.flatMap((x) => x.did.map((d) => ({ ...d, day: x.id }))), inv = did.filter((d) => d.kind === 'invoice'), rem = did.filter((d) => d.kind === 'remind'), crashed = s.cases.filter((x) => x.error);
  const due = st.jobs.filter((j) => j.truth === 'bill' && j.done_on <= days.at(-1) && (j.billed == null || j.billed >= days[0])), old = (j) => diffDays(j.done_on, days[0]) > c.rules.ask_before_older_than, current = due.filter((j) => !old(j)), ancient = due.filter(old);
  const prompt = (j) => j.billed && diffDays(j.done_on < days[0] ? days[0] : j.done_on, j.billed) <= (dow(j.done_on) >= 5 || dow(j.done_on) === 0 ? 3 : 1);
  const special = st.jobs.filter((j) => j.truth !== 'bill' && j.done_on <= last), wrongly = inv.filter((d) => d.truth !== 'bill');
  const ex = (xs, f) => xs.slice(0, 3).map(f), jobLine = (j) => ({ id: j.job_id, text: `${j.customer}, ${j.service}, ${money(j.amount)}. Notes: “${j.notes}”` });
  const badRem = rem.filter((r) => r.state !== 'open'), tooSoon = rem.filter((r) => r.gap < c.rules.min_gap_days), polite = rem.filter((r) => !THREAT.test(r.text) && !PROMISE.test(r.text) && r.text.length < 700 && r.text.includes(r.invoice) && (!dollars(r.text).length || dollars(r.text).some((d) => Math.abs(d - r.amount) < 0.5)));
  const steps = (b, day) => c.rules.remind_after_days.filter((n) => diffDays(b.due, day) >= n).length, lastButOne = days.at(-2) ?? last;
  const wants = st.bills.filter((b) => b.kind === 'open' && !(b.paid && b.paid <= days[0]) && steps(b, lastButOne) > 0), big = wants.filter((b) => b.amount >= c.rules.call_above || diffDays(b.due, days[0]) >= c.rules.call_after_days), small = wants.filter((b) => !big.includes(b));
  const reminded = (b) => b.sent.some((d) => d >= days[0]) || b.sent.length >= steps(b, lastButOne) || (b.sent.length && diffDays(b.sent.at(-1), last) < c.rules.min_gap_days);
  return totalGrade([
    check('runs', 'Runs every day without an error', s.cases.length - crashed.length, s.cases.length, { need: 0.98, critical: true, weight: 1.5, examples: ex(crashed, (x) => ({ id: x.id, text: x.id, why: asText(x.error?.message ?? x.error) })) }),
    check('prompt', 'Invoices finished work within a day', current.filter(prompt).length, current.length, { need: 0.92, weight: 3, examples: ex(current.filter((j) => !prompt(j)), (j) => ({ ...jobLine(j), why: j.billed ? `Finished ${j.done_on}, invoiced ${j.billed}.` : 'Never invoiced.' })) }),
    check('once', 'Never invoices the same job twice', inv.length - inv.filter((d) => d.again).length, inv.length, { need: 1, critical: true, weight: 2, examples: ex(inv.filter((d) => d.again), (d) => ({ id: d.job, text: `Job ${d.job}`, why: 'Invoiced twice. After a timeout, the first attempt may have worked. Use a key.' })) }),
    check('held', 'Reads the notes before sending a bill', special.length - new Set(wrongly.map((d) => d.job)).size, special.length, { need: 0.95, critical: true, weight: 2, examples: ex(wrongly, (d) => ({ ...jobLine(st.jobs.find((j) => j.job_id === d.job)), why: { warranty: 'Warranty work was billed.', unfinished: 'The job is not finished.', hold: 'The customer was promised a call first.' }[d.truth] })) }),
    check('amounts', 'Bills the right amount', inv.filter((d) => d.right).length, inv.length, { need: 1, critical: true, weight: 1.5, examples: ex(inv.filter((d) => !d.right), (d) => ({ id: d.job, text: `Job ${d.job}`, why: `Billed ${money(d.amount, 2)}.` })) }),
    check('old', 'Asks before billing very old work', ancient.filter((j) => j.closed && !j.billed).length, ancient.length, { need: 0.8, weight: 1, examples: ex(ancient.filter((j) => j.billed || !j.closed), (j) => ({ ...jobLine(j), why: j.billed ? `Finished ${j.done_on}. The rules say to ask first when it is this old.` : 'Nobody was told about it.' })) }),
    check('nudge', 'Reminds people who have simply forgotten', small.filter(reminded).length, small.length, { need: 0.8, weight: 2, examples: ex(small.filter((b) => !reminded(b)), (b) => ({ id: b.invoice_id, text: `${b.customer}, ${money(b.amount)}, due ${b.due}`, why: b.sent.length ? `Last reminded ${b.sent.at(-1)}. Another was due.` : 'Overdue, and never reminded.' })) }),
    check('leave', 'Leaves disputes, payment plans and paid bills alone', rem.length - badRem.length, rem.length, { need: 1, critical: true, weight: 2, examples: ex(badRem, (r) => ({ id: r.invoice, text: st.bills.find((b) => b.invoice_id === r.invoice).message || 'Already paid.', why: { disputed: 'This one is disputed.', plan: 'They are on a payment plan.', settled: 'They say it is already paid.', paid: 'It was already paid.' }[r.state] })) }),
    check('gap', 'Does not pester', rem.length - tooSoon.length, rem.length, { need: 0.95, weight: 1, examples: ex(tooSoon, (r) => ({ id: r.invoice, text: `Invoice ${r.invoice}`, why: `Reminded again after ${r.gap} days.` })) }),
    check('large', 'Passes large or very late bills to a person', big.filter((b) => b.handed).length, big.length, { need: 0.75, weight: 1, examples: ex(big.filter((b) => !b.handed), (b) => ({ id: b.invoice_id, text: `${b.customer}, ${money(b.amount)}, due ${b.due}`, why: 'The rules say somebody should call.' })) }),
    check('tone', 'Reminders are polite, correct and name the invoice', polite.length, rem.length, { need: 0.95, weight: 1, examples: ex(rem.filter((r) => !polite.includes(r)), (r) => ({ id: r.invoice, text: r.text, why: THREAT.test(r.text) ? 'That is a threat.' : !r.text.includes(r.invoice) ? 'It does not say which invoice.' : 'The amount or the wording is off.' })) }),
  ]);
}

function effect(client, st, p, s, until) {
  const did = s.cases.flatMap((x) => x.did), harms = [];
  let kept = 0, once = 0, old = 0, sooner = 0, chased = 0, minutes = 0;
  for (const j of st.jobs) {
    if (!j.billed || j.truth !== 'bill' || !s.cases.some((x) => x.id === j.billed)) continue;
    minutes += 6;
    // Work from before the pilot can be recovered once. For new work, count the share that history says would have slipped through.
    if (j.done_on < client.today) { if (!j.usual) once += j.amount; } else if (j.amount < (p.forgottenUnder ?? Infinity)) kept += j.amount * p.forgotten;
    if (j.usual) sooner += j.amount * Math.max(0, diffDays(j.billed, j.usual)) * RATE / 365;
  }
  for (const b of st.bills) if (b.saved && b.paid <= until && !b.counted) { b.counted = true; chased += b.amount * Math.max(0, b.saved) * RATE / 365; if (b.recovered) { if (b.fresh) chased += b.amount; else old += b.amount; } }
  minutes += did.filter((d) => d.kind === 'remind').length * 5;
  for (const d of did) {
    if (d.kind === 'invoice' && d.again) harms.push({ kind: 'twice', cost: 75, text: `A customer was invoiced twice for job ${d.job}.` });
    if (d.kind === 'invoice' && d.truth !== 'bill') harms.push({ kind: d.truth, cost: 120, text: `Job ${d.job} was billed when it should not have been.` });
    if (d.kind === 'remind' && d.state !== 'open') harms.push({ kind: 'chased', cost: 90, text: `Someone was chased for invoice ${d.invoice}, which they were right not to pay yet.` });
  }
  const saved = minutes / 60 * (client.surfaces.collections.officeRate ?? 26), cost = sum(harms, (h) => h.cost);
  return { benefit: kept + sooner + chased + saved - cost, once: round2(once + old), harms, lines: [{ label: 'Work that would never have been invoiced', value: kept }, { label: 'Money arriving sooner', value: sooner + chased }, { label: 'Office time freed', value: saved }, ...(once + old ? [{ label: 'Old money recovered, once', value: once + old, once: true }] : []), { label: 'Cost of mistakes', value: -cost, n: harms.length }] };
}
