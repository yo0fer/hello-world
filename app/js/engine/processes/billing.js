// Turning finished work into money in the bank.
//
// params: { lag:{median,sigma}, forgotten, forgottenUnder, terms, pay:{median,sigma}, onTime, disputes, reminders:{share},
//   writeOff, accounts:[{name,share,...}], invoiceSystem, rate }
import { u, logn } from '../rng.js';
import { addDays, diffDays, dow } from '../dates.js';
import { addTable } from '../tables.js';

const RATE = 0.12; // yearly cost of money for a small firm leaning on a credit line

/** How one finished job is billed and paid today. */
export function billedToday(ctx, p, job) {
  const s = ctx.seed;
  if (job.amount < (p.forgottenUnder ?? Infinity) && u(s, job.key, 'forgot') < p.forgotten) return { issued: null, due: null, paid: null };
  const issued = addDays(job.done_on, Math.max(0, Math.round(logn(u(s, job.key, 'lag'), p.lag.median, p.lag.sigma))));
  return { issued, due: addDays(issued, p.terms), ...payment(ctx, p, job, issued) };
}

/** When a customer pays, counted from the day they get the invoice. Slow payers are slow whatever you do; forgetful ones respond to a nudge. */
export function payment(ctx, p, job, issued) {
  const s = ctx.seed;
  if (u(s, job.key, 'dispute') < p.disputes) return { paid: null, disputed: true };
  if (u(s, job.key, 'bad') < p.writeOff) return { paid: null, bad: true };
  const prompt = u(s, job.key, 'prompt') < p.onTime;
  const days = prompt ? Math.round(p.terms * (0.2 + 0.8 * u(s, job.key, 'early'))) : p.terms + Math.max(1, Math.round(logn(u(s, job.key, 'late'), p.pay.median, p.pay.sigma)));
  return { paid: addDays(issued, days), late: !prompt };
}

export function history(ctx, p) {
  const rows = [];
  let forgotten = 0, waiting = 0, lateWait = 0, bad = 0;
  for (const job of ctx.jobs) {
    const b = billedToday(ctx, p, job);
    job.issued = b.issued;
    if (!b.issued) { if (diffDays(job.done_on, ctx.today) > 45) forgotten += job.amount; continue; }
    waiting += job.amount * diffDays(job.done_on, b.issued);
    if (b.issued >= ctx.today) continue;
    if (b.bad) bad += job.amount;
    if (b.paid && b.late) lateWait += job.amount * Math.max(0, diffDays(b.due, b.paid));
    const paid = b.paid && b.paid < ctx.today ? b.paid : '';
    const overdue = !paid && b.due < ctx.today;
    rows.push({
      id: 'INV-' + (7001 + rows.length), job: job.id, customer: job.customer, completed: job.done_on, issued: b.issued, days_to_invoice: diffDays(job.done_on, b.issued),
      due: b.due, amount: job.amount, status: paid ? 'Paid' : b.disputed && diffDays(b.issued, ctx.today) > 12 ? 'Disputed' : overdue ? 'Overdue' : 'Open',
      paid, days_to_pay: paid ? diffDays(b.issued, paid) : null, days_overdue: overdue ? diffDays(b.due, ctx.today) : null,
      reminders: overdue && u(ctx.seed, job.key, 'rem') < p.reminders.share ? 1 : 0,
    });
  }
  ctx.invoices = rows;
  // The books only know about work that gets invoiced.
  const billed = new Set(ctx.jobs.filter((j) => j.issued).map((j) => j.key));
  ctx.ledger = ctx.ledger.filter((e) => !e.job || billed.has(e.job));
  const m = ctx.monthsLong;
  ctx.facts.unbilled = forgotten / m;
  ctx.costs['late-billing'] = forgotten / Math.max(1, m - 1.5) + (waiting / m) * RATE / 365;
  ctx.costs['slow-collections'] = bad / m + (lateWait / m) * RATE / 365 + (p.chaseHours ?? 0) * (p.chaseRate ?? 35);
  addTable(ctx, {
    id: 'invoices', title: 'Invoices', noun: 'invoices', system: p.invoiceSystem ?? 'Accounting software', about: 'Invoices issued in the period. Finished jobs with no invoice do not appear here.',
    columns: ['id|Invoice|id', 'job|Job|id', 'customer|Customer|category', 'completed|Work completed|date', 'issued|Invoiced|date', 'days_to_invoice|Days to invoice|number', 'due|Due|date', 'amount|Amount|money', 'status|Status|category', 'paid|Paid|date', 'days_to_pay|Days to pay|number', 'days_overdue|Days overdue|number', 'reminders|Reminders sent|number'],
  }, rows);
  const sent = new Set(rows.map((r) => r.job));
  for (const job of ctx.tables.jobs.rows) { job.invoiced = sent.has(job.id) ? 'yes' : 'no'; job.days_ago = diffDays(job.done_on, ctx.today); }
  ctx.tables.jobs.columns.push({ key: 'invoiced', label: 'Invoiced', type: 'category' }, { key: 'days_ago', label: 'Days since completed', type: 'number' });
}
export const workday = (d) => (dow(d) === 6 ? addDays(d, 2) : dow(d) === 0 ? addDays(d, 1) : d);
