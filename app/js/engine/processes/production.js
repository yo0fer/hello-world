// Making things in the morning that must sell by night.
//
// params: { items:[{id,name,price,cost,mean,week:[7 factors],sheet:[7]|number}], closed:[dow], season, noise, open, close, events:[{date,name,factor}], weather,
//   planned: true when somebody already thinks about weekday, weather and events every evening }
import { u, logn, clamp } from '../rng.js';
import { eachDay, dow, clock } from '../dates.js';
import { addTable } from '../tables.js';

const WEATHER = [['Sunny', 1.05, 0.46], ['Cloudy', 1, 0.3], ['Rain', 0.82, 0.19], ['Storm', 0.62, 0.05]];
export function dayFacts(ctx, p, date) {
  let x = u(ctx.seed, 'weather', date), w = WEATHER[0];
  for (const option of WEATHER) { if (x < option[2]) { w = option; break; } x -= option[2]; }
  return { weather: w[0], lift: w[1], event: p.events?.find((e) => e.date === date) ?? null };
}
export const expected = (ctx, p, item, date) => {
  const f = dayFacts(ctx, p, date);
  return item.mean * item.week[dow(date)] * (p.season?.[+date.slice(5, 7)] ?? 1) * f.lift * (f.event?.factor ?? 1);
};
export const demand = (ctx, p, item, date) => (p.closed.includes(dow(date)) ? 0 : Math.round(expected(ctx, p, item, date) * logn(u(ctx.seed, 'dem', date, item.id), 1, p.noise)));
export const sheetToday = (item, date) => (Array.isArray(item.sheet) ? item.sheet[dow(date)] : item.sheet);

export function result(ctx, p, item, date, made) {
  const want = demand(ctx, p, item, date), sold = Math.min(want, made), out = want > made;
  return { made, want, sold, left: made - sold, soldOut: out ? clock((p.open + (p.close - p.open) * clamp(Math.pow(made / Math.max(1, want), 0.9), 0.02, 0.98)) * 60) : '', margin: sold * item.price - made * item.cost };
}
/** What someone who knew the pattern, but not the future, would make. */
export const sensible = (ctx, p, item, date) => Math.round(expected(ctx, p, item, date) * (1 + p.noise * 0.55 * ((item.price - item.cost) / item.price > 0.5 ? 1 : 0)));

export function history(ctx, p) {
  const rows = [];
  let gap = 0;
  for (const date of eachDay(ctx.start, ctx.today)) {
    if (p.closed.includes(dow(date))) continue;
    const f = dayFacts(ctx, p, date);
    for (const item of p.items) {
      const r = result(ctx, p, item, date, p.planned ? sensible(ctx, p, item, date) : sheetToday(item, date));
      gap += result(ctx, p, item, date, sensible(ctx, p, item, date)).margin - r.margin;
      rows.push({ id: `${date}-${item.id}`, date, item: item.name, made: r.made, sold: r.sold, left_over: r.left, sold_out_at: r.soldOut, weather: f.weather, event: f.event?.name ?? '' });
      ctx.ledger.push({ date, account: 'Revenue', line: p.revenueLine ?? 'Counter sales', amount: r.sold * item.price });
      ctx.ledger.push({ date, account: 'Direct costs', line: p.costLine ?? 'Ingredients and packaging', amount: r.made * item.cost });
    }
  }
  ctx.costs.overproduction = gap / ctx.monthsLong;
  addTable(ctx, {
    id: 'bake_sheet', title: p.tableTitle ?? 'Daily production sheet', noun: 'lines', system: p.system ?? 'Clipboard, typed up weekly', about: 'What was made and what was left at closing. Sold out at is when the last one went.',
    columns: ['date|Date|date', 'item|Item|category', 'made|Made|number', 'sold|Sold|number', 'left_over|Left over|number', 'sold_out_at|Sold out at|category', 'weather|Weather|category', 'event|Event|category'],
  }, rows);
}
