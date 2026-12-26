// A time log: small jobs that fill an office day, and which of them nobody should have to do.
//
// params: { weeks, system, title, about, items:[{ task, who:[{name,weight}], perWeek, minutes:{median,sigma}, rate, mechanism?, share? , note? }] }
import { u, poisson, logn, weighted } from '../rng.js';
import { addDays, eachDay, isWeekend, at } from '../dates.js';
import { addTable } from '../tables.js';

export function history(ctx, p) {
  const rows = [], from = addDays(ctx.today, -7 * p.weeks);
  for (const item of p.items) if (item.mechanism) ctx.costs[item.mechanism] = (ctx.costs[item.mechanism] ?? 0) + item.perWeek * (365 / 7 / 12) * (item.minutes.median * Math.exp(item.minutes.sigma ** 2 / 2) / 60) * item.rate * (item.share ?? 1);
  for (const date of eachDay(from, ctx.today)) {
    if (isWeekend(date)) continue;
    p.items.forEach((item, i) => {
      for (let n = 0, k = poisson(u(ctx.seed, 'task', date, i), item.perWeek / 5); n < k; n++) {
        const key = `task-${date}-${i}-${n}`;
        rows.push({ at: at(date, 490 + Math.floor(u(ctx.seed, key, 'at') * 500)), who: weighted(u(ctx.seed, key, 'who'), item.who).name, task: item.task, minutes: Math.max(1, Math.round(logn(u(ctx.seed, key, 'min'), item.minutes.median, item.minutes.sigma))), from: item.from ?? '', to: item.to ?? '' });
      }
    });
  }
  rows.sort((a, b) => (a.at < b.at ? -1 : 1));
  const moves = p.items.some((x) => x.from);
  addTable(ctx, {
    id: 'time_log', title: p.title ?? 'Time log', noun: 'entries', system: p.system ?? 'Kept by hand', about: p.about ?? `Everything the office did over ${p.weeks} weeks, written down as it happened.`,
    columns: ['at|When|datetime', 'who|Who|category', 'task|Task|category', 'minutes|Minutes|number', ...(moves ? ['from|Copied from|category', 'to|Copied to|category'] : [])],
  }, rows.map((r, i) => ({ id: 'L' + (i + 1), ...r })));
}
