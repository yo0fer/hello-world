// Questions inside the team: who asks, who has to stop and answer, and how long everyone waits.
//
// params: { perDay, askers:[{name,weight}], expert, others:[{name,weight}], expertShare, topics:[{id,name,weight,written}],
//   minutes:{median,sigma}, wait:{median,sigma}, expertRate, askerRate, blocked, system }
import { u, poisson, logn, weighted } from '../rng.js';
import { eachDay, at, isWeekend } from '../dates.js';
import { addTable } from '../tables.js';

export function questionsFor(ctx, p, date) {
  if (isWeekend(date)) return [];
  const s = ctx.seed, out = [];
  for (let i = 0, n = poisson(u(s, 'qs', date), p.perDay); i < n; i++) {
    const key = `q-${date}-${i}`;
    out.push({
      key, at: at(date, 490 + Math.floor(u(s, key, 'at') * 530)), from: weighted(u(s, key, 'from'), p.askers).name, topic: weighted(u(s, key, 'topic'), p.topics),
      to: u(s, key, 'to') < p.expertShare ? p.expert : weighted(u(s, key, 'other'), p.others).name,
      minutes: Math.max(1, Math.round(logn(u(s, key, 'min'), p.minutes.median, p.minutes.sigma))), wait: Math.max(1, Math.round(logn(u(s, key, 'wait'), p.wait.median, p.wait.sigma))),
    });
  }
  return out;
}

export function history(ctx, p) {
  const rows = [];
  let cost = 0;
  for (const date of eachDay(ctx.start, ctx.today)) {
    for (const q of questionsFor(ctx, p, date).sort((a, b) => (a.at < b.at ? -1 : 1))) {
      if (q.to === p.expert) cost += (q.minutes / 60) * p.expertRate + (Math.min(q.wait, 240) / 60) * p.askerRate * p.blocked;
      rows.push({ id: 'T' + (1 + rows.length), at: q.at, from: q.from, to: q.to, topic: q.topic.name, minutes: q.minutes, wait: q.wait });
    }
  }
  ctx.costs['knowledge-bottleneck'] = cost / ctx.monthsLong;
  addTable(ctx, {
    id: 'questions', title: 'Internal questions', noun: 'questions', system: p.system ?? 'Team chat export', about: 'Direct questions between colleagues. Minutes is time spent answering; wait is time until an answer came.',
    columns: ['id|Thread|id', 'at|When|datetime', 'from|Asked by|category', 'to|Asked of|category', 'topic|Topic|category', 'minutes|Minutes to answer|number', 'wait|Minutes waited|number'],
  }, rows);
}
