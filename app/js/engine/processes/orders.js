// Standing customers who send orders in their own words, and what gets lost on the way to the order book.
//
// params: { accounts:[{id,name,kind,days,basket:{item:qty},channel,messy}], items:[{id,name,price,cost}], errorRate:{text,email,phone,form},
//   problems:{kind:weight}, credit, redelivery, enteredBy:[{name,weight}], minutesPerOrder, rate }
import { u, weighted } from '../rng.js';
import { eachDay, addDays, dow, at } from '../dates.js';
import { addTable } from '../tables.js';
import { round2, sum } from '../format.js';

export function ordersFor(ctx, p, date) {
  const s = ctx.seed, out = [];
  for (const a of p.accounts) {
    if (!a.days.includes(dow(date))) continue;
    const key = `ord-${date}-${a.id}`;
    if (u(s, key, 'skip') < 0.05) continue;
    const lines = Object.entries(a.basket).map(([id, qty]) => ({ item: p.items.find((x) => x.id === id), qty: Math.max(1, Math.round(qty * (0.75 + 0.5 * u(s, key, id)))) }));
    const total = round2(sum(lines, (l) => l.qty * l.item.price));
    out.push({ key, date, account: a, lines, total, at: at(addDays(date, -1), 540 + Math.floor(u(s, key, 'at') * 560)), slip: u(s, key, 'slip') < (p.errorRate[a.channel] ?? 0.02) * (a.messy ?? 1) });
  }
  return out;
}

export function history(ctx, p) {
  const rows = [];
  let cost = 0;
  for (const date of eachDay(ctx.start, ctx.today)) {
    for (const o of ordersFor(ctx, p, date)) {
      const s = ctx.seed, problem = o.slip ? weighted(u(s, o.key, 'problem'), p.problems) : '';
      const credit = problem ? round2(Math.min(o.total, Math.max(12, o.total * p.credit * (0.4 + 1.2 * u(s, o.key, 'credit'))))) : 0;
      const again = problem && u(s, o.key, 'again') < 0.45;
      if (problem) cost += credit + (again ? p.redelivery : 0);
      rows.push({
        id: 'O' + (9001 + rows.length), received: o.at, account: o.account.name, channel: { text: 'Text', email: 'Email', phone: 'Phone', form: 'Order form' }[o.account.channel], entered_by: weighted(u(s, o.key, 'by'), p.enteredBy).name,
        deliver_on: date, items: o.lines.length, total: o.total, problem, credit, redelivered: problem ? (again ? 'yes' : 'no') : '',
      });
      ctx.ledger.push({ date, account: 'Revenue', line: p.revenueLine ?? 'Wholesale', amount: o.total });
      ctx.ledger.push({ date, account: 'Direct costs', line: p.costLine ?? 'Ingredients and packaging', amount: sum(o.lines, (l) => l.qty * l.item.cost) });
      if (credit) ctx.ledger.push({ date, account: 'Revenue', line: 'Credits and refunds', amount: -credit });
      if (again) ctx.ledger.push({ date, account: 'Direct costs', line: 'Extra deliveries', amount: p.redelivery });
    }
  }
  const entry = (rows.length / ctx.monthsLong) * (p.minutesPerOrder / 60) * p.rate;
  ctx.costs['order-errors'] = cost / ctx.monthsLong + entry * 0.6;
  addTable(ctx, {
    id: 'orders', title: 'Wholesale orders', noun: 'orders', system: p.system ?? 'Order book (spreadsheet)', about: 'One row per order as it was entered. A problem is recorded when the customer complained.',
    columns: ['id|Order|id', 'received|Received|datetime', 'account|Account|category', 'channel|Came in by|category', 'entered_by|Entered by|category', 'deliver_on|Delivered|date', 'items|Lines|number', 'total|Order total|money', 'problem|Problem|category', 'credit|Credit given|money', 'redelivered|Second trip|category'],
  }, rows);
}
