// Customers who come back, drift away, or were coming anyway, and what the advertising report says about them.
//
// params: { count, order:{median,sigma}, margin, every:{median,sigma}, drift, newPerMonth, channels:[{name,monthly,newShare,claims,clicks}],
//   consent, optedOut, spanish, response:{sure,persuadable}, area }
import { u, logn, weighted } from '../rng.js';
import { addDays, diffDays, monthKey, monthName } from '../dates.js';
import { person } from '../names.js';
import { addTable } from '../tables.js';
import { round2, sum } from '../format.js';

/** The customer base as it stands on the day the engagement starts, with each person's hidden response to being contacted. */
export function customerBase(ctx, p) {
  if (ctx.base) return ctx.base;
  const s = ctx.seed, out = [], orders = [];
  const newcomers = Math.round(p.newPerMonth * ctx.monthsLong), yearAgo = addDays(ctx.today, -365);
  for (let i = 0; i < p.count + newcomers; i++) {
    const key = `cust-${i}`, who = person(s, key, p.area), fresh = i >= p.count;
    const first = fresh ? addDays(ctx.start, Math.floor(u(s, key, 'join') * diffDays(ctx.start, ctx.today))) : addDays(ctx.start, -Math.floor(40 + u(s, key, 'join') * 900));
    const every = Math.max(9, logn(u(s, key, 'every'), p.every.median, p.every.sigma)), size = logn(u(s, key, 'size'), p.order.median, p.order.sigma);
    let day = first, n = 0, last = first, year = 0, spent = 0;
    while (day < ctx.today) {
      const amount = round2(size * (0.6 + 0.8 * u(s, key, 'amt', n)));
      last = day; if (day >= yearAgo) { year++; spent += amount; }
      if (day >= ctx.start) orders.push({ date: day, customer: 'K' + (2001 + i), first: n === 0, amount, key: `${key}-${n}` });
      if (u(s, key, 'drift', n) < p.drift) break;
      day = addDays(day, Math.max(4, Math.round(every * (0.6 + 0.9 * u(s, key, 'gap', n))))); n++;
    }
    const quiet = diffDays(last, ctx.today), lapsed = quiet > every * 2 && quiet > 45;
    out.push({
      key, id: 'K' + (2001 + i), ...who, first_order: first, last_order: last, orders_12m: year, spent_12m: round2(spent), usual_gap: Math.round(every), average: round2(size), lapsed, quiet,
      marketing_ok: u(s, key, 'ok') < p.consent, opted_out: u(s, key, 'out') < p.optedOut, language: u(s, key, 'lang') < (p.spanish ?? 0.1) ? 'es' : 'en',
      // Would they buy in the next four weeks with no message, and does a relevant message change that?
      sure: u(s, key, 'sure') < (lapsed ? p.response.sure * 0.25 : quiet > every * 0.6 ? p.response.sure * 2.2 : p.response.sure),
      persuadable: u(s, key, 'move') < (lapsed && quiet < 320 ? p.response.persuadable : p.response.persuadable * 0.18),
    });
  }
  ctx.base = out; ctx.orderRows = orders.sort((a, b) => (a.date < b.date ? -1 : 1));
  return out;
}

export function history(ctx, p) {
  const s = ctx.seed, base = customerBase(ctx, p), by = {};
  const rows = ctx.orderRows.map((o, i) => {
    const x = u(s, o.key, 'credit');
    let credited = 'Direct', left = x;
    if (o.first) credited = weighted(x, p.channels.map((c) => ({ ...c, weight: c.newShare }))).name;
    else for (const c of p.channels) { if (left < c.claims) { credited = c.name; break; } left -= c.claims; }
    const m = monthKey(o.date), k = m + '|' + credited;
    by[k] ??= { orders: 0, sales: 0, fresh: 0 };
    by[k].orders++; by[k].sales += o.amount; if (o.first) by[k].fresh++;
    ctx.ledger.push({ date: o.date, account: 'Revenue', line: p.revenueLine ?? 'Sales', amount: o.amount });
    ctx.ledger.push({ date: o.date, account: 'Direct costs', line: p.costLine ?? 'Cost of goods', amount: o.amount * (1 - p.margin) });
    return { id: 'S' + (60001 + i), date: o.date, customer: o.customer, first_order: o.first ? 'yes' : 'no', credited_to: credited, amount: o.amount };
  });
  addTable(ctx, {
    id: 'sales', title: 'Sales', noun: 'sales', system: p.salesSystem ?? 'Point of sale and online store', about: 'Every order. Credited to is what the advertising platforms claim.',
    columns: ['id|Sale|id', 'date|Date|date', 'customer|Customer|id', 'first_order|First order|category', 'credited_to|Credited to|category', 'amount|Amount|money'],
  }, rows);
  const months = [...new Set(rows.map((r) => r.date.slice(0, 7)))].filter((m) => m < monthKey(ctx.today));
  addTable(ctx, {
    id: 'campaigns', title: 'Marketing report', noun: 'lines', system: p.adSystem ?? 'Monthly report from the ad agency', about: 'Spend and results by channel, as the platforms report them.',
    columns: ['month|Month|category', 'channel|Channel|category', 'spend|Spend|money', 'clicks|Clicks|number', 'orders|Orders credited|number', 'credited|Sales credited|money', 'new_customers|New customers|number'],
  }, months.flatMap((m) => p.channels.filter((c) => c.monthly).map((c) => {
    const r = by[m + '|' + c.name] ?? { orders: 0, sales: 0, fresh: 0 }, spend = Math.round(c.monthly * (0.93 + 0.14 * u(s, m, c.name, 'spend')));
    return { month: monthName(m), channel: c.name, spend, clicks: Math.round(spend / c.perClick * (0.9 + 0.2 * u(s, m, c.name, 'clicks'))), orders: r.orders, credited: round2(r.sales), new_customers: r.fresh };
  })));
  addTable(ctx, {
    id: 'customers', title: 'Customer list', noun: 'customers', dated: false, system: p.listSystem ?? 'Loyalty program', about: 'Everyone who has bought, with permission to market to them.',
    columns: ['id|Customer|id', 'name|Name|text', 'first_order|First order|date', 'last_order|Last order|date', 'days_quiet|Days since last order|number', 'orders_12m|Orders, 12 months|number', 'spent_12m|Spent, 12 months|money', 'marketing_ok|Agreed to marketing|category', 'opted_out|Opted out|category'],
  }, base.map((c) => ({ id: c.id, name: c.name, first_order: c.first_order, last_order: c.last_order, days_quiet: c.quiet, orders_12m: c.orders_12m, spent_12m: c.spent_12m, marketing_ok: c.marketing_ok ? 'yes' : 'no', opted_out: c.opted_out ? 'yes' : 'no' })));
  // Money spent showing ads to people already on their way in.
  ctx.costs['wrong-audience'] = sum(p.channels, (c) => (c.monthly ?? 0) * (c.wasted ?? 0));
  // Margin that a timely, permitted nudge would bring back from people who drifted, spread over a year.
  ctx.costs['silent-churn'] = sum(base.filter((c) => c.lapsed && c.persuadable && !c.sure), (c) => c.average * p.margin * (365 / c.usual_gap) * 0.5) / 12;
}
