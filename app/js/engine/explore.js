// Asking questions of a table without code: count, share, total, average or middle value, split any way, with filters.
//
// spec: { table, op:'count'|'share'|'sum'|'avg'|'median', field, is:[filter], by, where:[filter], per:'month'|'week'|'day' }
// filter: { f, is:[values] } | { f, not:[values] } | { f, min, max } | { f, empty:true|false }
// A field may name part of a date: "at:hour", "at:weekday", "at:week", "at:month".
import { DAYS, dow, monthName, addDays, diffDays } from './dates.js';
import { money, num, pct, median, sum, list, niceNumber } from './format.js';

export const OPS = { count: 'How many', share: 'What share', sum: 'Total of', avg: 'Average', median: 'Typical (middle)' };
export const DATE_PARTS = { hour: 'hour of day', weekday: 'day of week', week: 'week', month: 'month' };

export const column = (table, field) => table.columns.find((c) => c.key === field.split(':')[0]);
export function fieldLabel(table, field) {
  const c = column(table, field), part = field.split(':')[1];
  return c ? c.label + (part ? `, ${DATE_PARTS[part]}` : '') : field;
}
const hourName = (h) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;

export function value(row, field) {
  const [key, part] = field.split(':'), v = row[key];
  if (!part || v == null || v === '') return v;
  if (part === 'hour') return +v.slice(11, 13);
  if (part === 'weekday') return dow(v);
  if (part === 'week') return addDays(v.slice(0, 10), -((dow(v) + 6) % 7));
  return v.slice(0, 7);
}
const show = (field, v) => {
  const part = field.split(':')[1];
  if (v == null || v === '') return '(blank)';
  return part === 'hour' ? hourName(v) : part === 'weekday' ? DAYS[v] : part === 'month' ? monthName(v) : String(v);
};
const blank = (v) => v == null || v === '';

export function test(row, f) {
  const v = value(row, f.f);
  if ('empty' in f) return blank(v) === f.empty;
  if (f.is) return f.is.some((x) => x === v || (blank(x) && blank(v)));
  if (f.not) return !f.not.some((x) => x === v || (blank(x) && blank(v)));
  return !blank(v) && (f.min == null || v >= f.min) && (f.max == null || v <= f.max);
}
export function describe(table, f) {
  const name = fieldLabel(table, f.f), words = (xs) => list(xs.map((x) => show(f.f, x)), 'or'), c = column(table, f.f);
  const figure = (x) => (c?.type === 'money' ? money(x) : f.f.includes(':') || typeof x === 'string' ? show(f.f, x) : num(x, Number.isInteger(x) ? 0 : 1));
  if ('empty' in f) return f.empty ? `${name} is blank` : `${name} is filled in`;
  if (f.is) return `${name} is ${words(f.is)}`;
  if (f.not) return `${name} is not ${words(f.not)}`;
  if (f.min != null && f.max != null) return `${name} is ${figure(f.min)} to ${figure(f.max)}`;
  return f.min != null ? `${name} is ${figure(f.min)} or more` : `${name} is ${figure(f.max)} or less`;
}

const PERIOD = { day: 1, week: 7, month: 30.4 };
export function span(table) {
  const c = table.columns.find((x) => x.key === table.dated) ?? table.columns.find((x) => x.type === 'datetime' || x.type === 'date');
  if (!c) return null;
  let lo = '9999', hi = '';
  for (const r of table.rows) { const v = r[c.key]?.slice(0, 10); if (v) { if (v < lo) lo = v; if (v > hi) hi = v; } }
  return hi ? { from: lo, to: hi, days: diffDays(lo, hi) + 1 } : null;
}

function measure(rows, spec, scale) {
  if (spec.op === 'count') return rows.length / scale;
  if (spec.op === 'share') return rows.length ? rows.filter((r) => (spec.is ?? []).every((f) => test(r, f))).length / rows.length : NaN;
  const xs = rows.map((r) => r[spec.field]).filter((x) => typeof x === 'number');
  if (spec.op === 'sum') return sum(xs) / scale;
  return !xs.length ? NaN : spec.op === 'avg' ? sum(xs) / xs.length : median(xs);
}

export function query(table, spec) {
  const rows = (spec.where ?? []).length ? table.rows.filter((r) => spec.where.every((f) => test(r, f))) : table.rows;
  const scale = spec.per && (spec.op === 'count' || spec.op === 'sum') ? (span(table)?.days ?? 30.4) / PERIOD[spec.per] : 1;
  const type = spec.op === 'share' ? 'percent' : spec.op === 'count' ? 'number' : column(table, spec.field)?.type ?? 'number';
  const out = { spec, type, all: { value: measure(rows, spec, scale), n: rows.length }, rows: [] };
  if (spec.by) out.rows = split(table, rows, spec.by).map((g) => ({ label: g.label, value: measure(g.rows, spec, scale), n: g.rows.length, filter: g.filter }));
  out.title = title(table, spec);
  out.sentence = sentence(table, out);
  return out;
}

function split(table, rows, by) {
  const c = column(table, by), part = by.split(':')[1], groups = new Map();
  if (!part && ['number', 'money'].includes(c?.type)) return bins(rows, by, c.type);
  for (const r of rows) { const v = value(r, by), k = blank(v) ? '' : v; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  let list = [...groups].map(([v, rs]) => ({ v, label: show(by, v), rows: rs, filter: { f: by, is: [v] } }));
  if (part) list.sort((a, b) => (part === 'weekday' ? (a.v + 6) % 7 - (b.v + 6) % 7 : a.v < b.v ? -1 : 1));
  else if (c?.type === 'date' || c?.type === 'datetime') list.sort((a, b) => (a.v < b.v ? -1 : 1));
  else list.sort((a, b) => b.rows.length - a.rows.length);
  if (!part && list.length > 40) list = list.slice(0, 40);
  return list;
}
function bins(rows, by, type) {
  const xs = rows.map((r) => r[by]).filter((x) => typeof x === 'number').sort((a, b) => a - b);
  if (!xs.length) return [];
  const lo = xs[0], hi = xs[Math.floor(xs.length * 0.98)], step = niceStep((hi - Math.min(lo, 0)) / 8, type), from = Math.floor(lo / step) * step;
  const figure = type === 'money' ? money : (x) => num(x, step < 1 ? 1 : 0);
  const edges = [];
  for (let a = from, i = 0; a <= hi && i < 12; a += step, i++) edges.push(a);
  return edges.map((a, i) => {
    const last = i === edges.length - 1, b = a + step;
    const inside = rows.filter((r) => typeof r[by] === 'number' && r[by] >= a && (last || r[by] < b));
    return { label: last ? `${figure(a)} or more` : step === 1 ? figure(a) : `${figure(a)} to ${figure(b)}`, rows: inside, filter: last ? { f: by, min: a } : { f: by, min: a, max: b - (step < 1 ? 0.001 : type === 'money' ? 0.01 : 1) } };
  });
}
const niceStep = (raw, type) => {
  if (!(raw > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 5, 10].find((k) => k * p >= raw) * p;
  return type === 'number' ? Math.max(1, s) : s;
};

export const figure = (type, v) => (type === 'percent' ? pct(v, Math.abs(v) < 0.1 && v ? 1 : 0) : type === 'money' ? money(v, Math.abs(v) < 20 ? 2 : 0) : niceNumber(v));

export function title(table, spec) {
  const noun = table.noun ?? table.title.toLowerCase();
  const where = (spec.where ?? []).map((f) => describe(table, f));
  const what = spec.op === 'count' ? `Number of ${noun}` : spec.op === 'share' ? `Share of ${noun} where ${list((spec.is ?? []).map((f) => describe(table, f)))}` : `${OPS[spec.op]} ${fieldLabel(table, spec.field).toLowerCase()}`;
  return what + (spec.per && ['count', 'sum'].includes(spec.op) ? ` per ${spec.per}` : '') + (where.length ? `, only where ${list(where)}` : '') + (spec.by ? `, by ${fieldLabel(table, spec.by).toLowerCase()}` : '');
}
function sentence(table, r) {
  const f = (v) => figure(r.type, v), head = `${r.title}: ${f(r.all.value)}`;
  if (!r.rows.length) return `${head} (from ${num(r.all.n)} rows).`;
  const solid = r.rows.filter((x) => x.n >= 5 && !Number.isNaN(x.value));
  if (solid.length < 2) return `${head} overall.`;
  const top = solid.reduce((a, b) => (b.value > a.value ? b : a)), low = solid.reduce((a, b) => (b.value < a.value ? b : a));
  return `${head} overall. Highest: ${top.label} (${f(top.value)}). Lowest: ${low.label} (${f(low.value)}).`;
}

/** Multiply a chain of measured numbers into an estimate. Used to show a worked example after an engagement. */
export function workOut(ctx, sizing) {
  const parts = sizing.map((p) => {
    let v = p.value;
    if (p.q) v = query(ctx.tables[p.q.table], p.q).all.value;
    if (p.book) v = ctx.books[p.book];
    return { ...p, value: v * (p.times ?? 1), type: p.type ?? (p.q ? query(ctx.tables[p.q.table], p.q).type : 'number') };
  });
  return { parts, total: parts.reduce((x, p) => x * p.value, 1) };
}
