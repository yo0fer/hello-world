// Requests for a price, how long the answer takes, and what the wait costs.
//
// params: { perDay, season, kinds:[{id,name,low,mode,high,margin,weight,weeks}], days:{median,sigma}, never,
//   win:{base,decay}, by:[{name,weight}], extras:{share,size,billed}, area }
import { u, poisson, logn, tri, weighted } from '../rng.js';
import { eachDay, addDays, isWeekend, at } from '../dates.js';
import { person } from '../names.js';
import { addTable } from '../tables.js';

export function requestsFor(ctx, p, date) {
  if (isWeekend(date)) return [];
  const s = ctx.seed, out = [];
  for (let i = 0, n = poisson(u(s, 'rfq', date), p.perDay * (p.season?.[+date.slice(5, 7)] ?? 1)); i < n; i++) {
    const key = `rfq-${date}-${i}`, kind = weighted(u(s, key, 'kind'), p.kinds);
    out.push({
      key, date, kind, at: at(date, 480 + Math.floor(u(s, key, 'min') * 540)), customer: person(s, key, p.area),
      value: Math.round(tri(u(s, key, 'value'), kind.low, kind.mode, kind.high) / 10) * 10, pull: u(s, key, 'pull'),
    });
  }
  return out;
}

/** Chance of winning after a given wait. The first day costs nothing; after that people call somebody else. */
export const winChance = (p, days) => p.win.base * Math.exp(-p.win.decay * Math.max(0, days - 1));

export function quotedToday(ctx, p, r) {
  const s = ctx.seed;
  if (u(s, r.key, 'never') < p.never) return { days: null, won: false };
  const days = Math.max(0, Math.round(logn(u(s, r.key, 'days'), p.days.median, p.days.sigma)));
  return { days, won: r.pull < winChance(p, days) };
}

function jobOf(ctx, p, r, sent) {
  const s = ctx.seed, done = addDays(sent, Math.round(r.kind.weeks * 7 * (0.7 + 0.8 * u(s, r.key, 'len'))) + 3);
  return { key: r.key, booked_on: sent, done_on: isWeekend(done) ? addDays(done, 2) : done, customer: r.customer.name, phone: r.customer.phone, service: r.kind.name, source: 'Quote', crew: p.crew ? weighted(u(s, r.key, 'crew'), p.crew).name : '', hours: null, amount: r.value, margin: r.kind.margin };
}
/** Projects finishing between two dates if nothing about the business changes. */
export function jobsBetween(ctx, p, from, to) {
  const longest = Math.ceil(Math.max(...p.kinds.map((k) => k.weeks)) * 7 * 1.5) + 40, out = [];
  for (const date of eachDay(addDays(from, -longest), to)) for (const r of requestsFor(ctx, p, date)) { const q = quotedToday(ctx, p, r); if (q.won) out.push(jobOf(ctx, p, r, addDays(date, q.days))); }
  return out.filter((j) => j.done_on >= from && j.done_on < to).sort((a, b) => (a.done_on < b.done_on ? -1 : 1));
}

export function history(ctx, p) {
  const rows = [], jobs = [];
  let lost = 0;
  for (const date of eachDay(ctx.start, ctx.today)) {
    for (const r of requestsFor(ctx, p, date)) {
      const s = ctx.seed, q = quotedToday(ctx, p, r), sent = q.days == null ? '' : addDays(date, q.days);
      if (!q.won && r.pull < winChance(p, 2)) lost += r.value * r.kind.margin;
      const decided = sent && addDays(sent, 9) < ctx.today;
      rows.push({
        id: 'Q' + (501 + rows.length), asked: date, sent: sent && sent < ctx.today ? sent : '', days_to_quote: sent && sent < ctx.today ? q.days : null, customer: r.customer.name, type: r.kind.name,
        prepared_by: sent ? weighted(u(s, r.key, 'by'), p.by).name : '', amount: sent && sent < ctx.today ? r.value : null,
        status: !sent ? 'Never sent' : sent >= ctx.today ? 'Not sent yet' : !decided ? 'Waiting' : q.won ? 'Won' : u(s, r.key, 'why') < 0.42 ? 'Lost' : 'No reply',
        reason: decided && !q.won && u(s, r.key, 'why') < 0.42 ? weighted(u(s, r.key, 'reason'), q.days > 4 ? { 'Went with someone faster': 6, Price: 2, 'Project cancelled': 1.5 } : { 'Went with someone faster': 1, Price: 4, 'Project cancelled': 3 }) : '',
      });
      if (q.won && sent) jobs.push(jobOf(ctx, p, r, sent));
    }
  }
  const done = jobs.filter((j) => j.done_on < ctx.today).sort((a, b) => (a.done_on < b.done_on ? -1 : 1));
  done.forEach((j, i) => { j.id = 'J' + (3001 + i); });
  ctx.jobs = done;
  for (const j of done) {
    ctx.ledger.push({ date: j.done_on, account: 'Revenue', line: p.revenueLine ?? 'Projects', amount: j.amount, job: j.key });
    ctx.ledger.push({ date: j.done_on, account: 'Direct costs', line: p.costLine ?? 'Materials and subcontractors', amount: j.amount * (1 - j.margin) });
  }
  addTable(ctx, {
    id: 'quotes', title: 'Quote requests', noun: 'quote requests', system: p.system ?? 'Quote tracker (spreadsheet)', about: 'Every request for a price and what came of it.',
    columns: ['id|Quote|id', 'asked|Asked|date', 'sent|Sent|date', 'days_to_quote|Days to quote|number', 'customer|Customer|text', 'type|Type|category', 'prepared_by|Prepared by|category', 'amount|Amount|money', 'status|Status|category', 'reason|Reason lost|category'],
  }, rows);
  addTable(ctx, {
    id: 'jobs', title: 'Finished projects', noun: 'projects', system: p.jobSystem ?? 'Job board', about: 'Work completed in the period.',
    columns: ['id|Job|id', 'booked_on|Approved|date', 'done_on|Completed|date', 'customer|Customer|text', 'service|Type|category', 'crew|Crew|category', 'amount|Amount|money'],
  }, done);
  ctx.costs['slow-quotes'] = lost / ctx.monthsLong;
}
