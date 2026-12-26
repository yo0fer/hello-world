// Builds a client's business: six months of records, and books that add up to them.
import { u } from './rng.js';
import { diffDays, monthKey, monthName, addDays } from './dates.js';
import { sum, round2 } from './format.js';
import { addTable } from './tables.js';
import * as inquiries from './processes/inquiries.js';
import * as quotes from './processes/quotes.js';
import * as billing from './processes/billing.js';
import * as appointments from './processes/appointments.js';
import * as orders from './processes/orders.js';
import * as production from './processes/production.js';
import * as questions from './processes/questions.js';
import * as customers from './processes/customers.js';
import * as tasks from './processes/tasks.js';

// Order matters: billing needs finished jobs.
const PROCESSES = { inquiries, quotes, appointments, orders, production, customers, questions, tasks, billing };

export function fullMonths(start, today) {
  const out = [], last = monthKey(today);
  for (let m = monthKey(start); m < last; m = monthKey(addDays(m + '-01', 32))) out.push(m);
  return out;
}

export function buildWorld(client) {
  const ctx = {
    client, seed: client.seed, start: client.start, today: client.today, monthsLong: diffDays(client.start, client.today) / 30.4,
    months: fullMonths(client.start, client.today), tables: {}, jobs: [], invoices: [], ledger: [], costs: {}, facts: {},
  };
  for (const [name, model] of Object.entries(PROCESSES)) if (client.processes[name]) model.history(ctx, client.processes[name]);
  for (const t of client.tables ?? []) addTable(ctx, t, t.rows);
  ctx.books = books(ctx, client);
  addTable(ctx, {
    id: 'pnl', title: 'Profit and loss', system: client.booksSystem ?? 'Accounting software', about: 'Money earned and spent each month, as the bookkeeper records it.',
    columns: ['line|Line|text', ...ctx.months.map((m) => `${m}|${monthName(m).slice(0, 3)}|money`), 'total|Six months|money'],
  }, ctx.books.lines.map((l) => ({ line: l.line, kind: l.kind, ...l.months, total: l.total })));
  ctx.tables.pnl.statement = true;
  return ctx;
}

/** Profit and loss by month. Every figure is a sum over the same records the learner can open. */
function books(ctx, client) {
  const lines = [];
  const add = (line, kind, value) => {
    const months = Object.fromEntries(ctx.months.map((m) => [m, Math.round(value(m))]));
    lines.push({ line, kind, months, total: sum(Object.values(months)) });
    return lines[lines.length - 1];
  };
  const total = (line, kind, parts) => add(line, kind, (m) => sum(parts, (p) => (p.sign ?? 1) * p.row.months[m]));
  const by = {};
  for (const e of ctx.ledger) {
    const k = e.account + '|' + e.line, m = monthKey(e.date);
    (by[k] ??= {})[m] = (by[k][m] ?? 0) + e.amount;
  }
  const group = (account, kind) => Object.keys(by).filter((k) => k.startsWith(account + '|')).map((k) => add(k.split('|')[1], kind, (m) => by[k][m] ?? 0));
  const revenue = group('Revenue', 'revenue');
  for (const extra of client.otherRevenue ?? []) revenue.push(add(extra.line, 'revenue', (m) => vary(ctx, extra, m)));
  const allRevenue = total('Total revenue', 'subtotal', revenue.map((row) => ({ row })));
  const direct = group('Direct costs', 'direct');
  const gross = total('Gross profit', 'subtotal', [{ row: allRevenue }, ...direct.map((row) => ({ row, sign: -1 }))]);
  const monthlyPay = sum(client.payroll, (x) => x.monthly * (x.count ?? 1));
  const pay = add('Wages and salaries', 'expense', () => monthlyPay);
  const tax = add('Payroll taxes and benefits', 'expense', () => monthlyPay * (client.payrollLoad ?? 0.11));
  const opex = client.opex.map((o) => add(o.line, 'expense', (m) => vary(ctx, o, m)));
  const costs = total('Total operating expenses', 'subtotal', [pay, tax, ...opex].map((row) => ({ row })));
  const net = total('Net profit', 'subtotal', [{ row: gross }, { row: costs, sign: -1 }]);
  const n = ctx.months.length;
  const unpaid = ctx.invoices.filter((i) => i.status !== 'Paid');
  return {
    lines, revenue: allRevenue.total / n, gross: gross.total / n, grossShare: gross.total / allRevenue.total, expenses: costs.total / n, net: net.total / n,
    owed: round2(sum(unpaid, (i) => i.amount)), overdue: round2(sum(unpaid.filter((i) => i.status === 'Overdue'), (i) => i.amount)),
  };
}
const vary = (ctx, o, m) => (o.months?.[+m.slice(5, 7)] ?? o.monthly) * (1 + (o.vary ?? 0.04) * (2 * u(ctx.seed, 'opex', o.line, m) - 1));
