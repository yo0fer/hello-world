// Asking questions of a table without code: count, share, total, average or middle value, split any way, with filters.
//
// spec: { table, op:'count'|'share'|'sum'|'avg'|'median', field, is:[filter], by, where:[filter], per:'month'|'week'|'day' }
// filter: { f, is:[values] } | { f, not:[values] } | { f, min, max } | { f, empty:true|false }
// A field may name part of a date: "at:hour", "at:weekday", "at:week", "at:month".
import { DAYS, MONTHS, dow, monthName, longDate, addDays, diffDays } from './dates.js';
import { money, num, pct, median, sum, list, niceNumber } from './format.js';

export const OPS = { count: 'How many', share: 'What share', sum: 'Total of', avg: 'Average', median: 'Typical (middle)' };
export const DATE_PARTS = { hour: 'hour of the day', weekday: 'day of the week', week: 'week', month: 'month' };

export const column = (table, field) => table.columns.find((c) => c.key === field.split(':')[0]);
export function fieldLabel(table, field) {
  const c = column(table, field), part = field.split(':')[1];
  return c ? c.label + (part ? `, ${DATE_PARTS[part]}` : '') : field;
}
const shortDate = (d) => `${MONTHS[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}`;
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
const PART_OF = { hour: (xs) => (xs.length === 1 ? `between ${hourName(xs[0])} and ${hourName((xs[0] + 1) % 24)}` : `in the hour of ${list(xs.map(hourName), 'or')}`), weekday: (xs) => `on a ${list(xs.map((x) => DAYS[x]), 'or')}`, week: (xs) => `in the week of ${list(xs.map(shortDate), 'or')}`, month: (xs) => `in ${list(xs.map(monthName), 'or')}` };
/** One condition, as it can be read aloud: “Outcome is missed”, “When is on a Saturday”. */
export function describe(table, f) {
  const [key, part] = f.f.split(':'), c = column(table, f.f), name = c?.label ?? key, words = (xs) => list(xs.map((x) => show(f.f, x)), 'or');
  const figure = (x) => (c?.type === 'money' ? money(x) : f.f.includes(':') || typeof x === 'string' ? show(f.f, x) : num(x, Number.isInteger(x) ? 0 : 1));
  if ('empty' in f) return f.empty ? `${name} is blank` : `${name} is filled in`;
  if ((f.is ?? f.not)?.every(blank)) return `${name} is ${f.is ? 'blank' : 'filled in'}`;
  if (part && f.is) return `${name} is ${PART_OF[part](f.is)}`;
  if (part && f.not) return `${name} is not ${PART_OF[part](f.not)}`;
  if (part === 'hour') return f.min == null ? `${name} is before ${hourName(f.max + 1)}` : f.max == null ? `${name} is ${hourName(f.min)} or later` : `${name} is between ${hourName(f.min)} and ${hourName((f.max + 1) % 24)}`;
  if (f.is) return `${name} is ${words(f.is)}`;
  if (f.not) return `${name} is not ${words(f.not)}`;
  if (f.min != null && f.max != null) return `${name} is ${figure(f.min)} to ${figure(f.max)}`;
  return f.min != null ? `${name} is ${figure(f.min)} or more` : `${name} is ${figure(f.max)} or less`;
}

const PERIOD = { day: 1, week: 7, month: 30.4 };
/** The first and the last day in a log. A list, such as the list of customers, does not run over a time. */
export function span(table) {
  if (table.dated === false) return null;
  const c = table.columns.find((x) => x.key === table.dated) ?? table.columns.find((x) => x.type === 'datetime' || x.type === 'date');
  if (!c) return null;
  let lo = '9999', hi = '';
  for (const r of table.rows) { const v = r[c.key]?.slice(0, 10); if (v) { if (v < lo) lo = v; if (v > hi) hi = v; } }
  return hi ? { from: lo, to: hi, days: diffDays(lo, hi) + 1 } : null;
}

/** How long the records run. For everybody who has to turn a total into a month. */
export function period(table) {
  const s = span(table); if (!s) return null;
  const same = s.from.slice(0, 4) === s.to.slice(0, 4), months = s.days / PERIOD.month, near = Math.abs(months - Math.round(months)) < 0.05;
  const [a, b] = [s.from, s.to].map((d) => d.slice(0, 7));
  return { ...s, months, text: s.from === s.to ? longDate(s.from) : `${same ? shortDate(s.from) : longDate(s.from)} to ${longDate(s.to)}`, short: a === b ? monthName(a) : `${same ? monthName(a).slice(0, -5) : monthName(a)} to ${monthName(b)}`, length: months < 1.5 ? `${s.days} days` : `${num(months, near ? 0 : 1)} months` };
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
  const scale = timed(table, spec) ? span(table).days / PERIOD[spec.per] : 1;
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

const cap = (t) => t[0].toUpperCase() + t.slice(1), nounOf = (table) => table.noun ?? table.title.toLowerCase(), timed = (table, spec) => !!spec.per && ['count', 'sum'].includes(spec.op) && !!span(table);
const single = (noun) => (noun === 'people' ? 'person' : noun.replace(/ies$/, 'y').replace(/(ch|sh|x|ss)es$/, '$1').replace(/s$/, ''));
const some = (n, table, spec) => (n === 1 ? single(nounOf(table)) : nounOf(table)) + only(table, spec);
const only = (table, spec) => ((spec.where ?? []).length ? ` where ${list(spec.where.map((f) => describe(table, f)))}` : '');
/** What a split goes by. The name of the column is only needed when there are several dates. */
function byName(table, field) {
  const [, part] = field.split(':'), label = column(table, field)?.label ?? field; if (!part) return label.toLowerCase();
  return DATE_PARTS[part] + (table.columns.filter((c) => c.type === 'date' || c.type === 'datetime').length > 1 ? ` (${label.toLowerCase()})` : '');
}
/** The heading over a chart. */
export function title(table, spec) {
  const noun = nounOf(table), per = timed(table, spec) ? ` per ${spec.per}` : '', label = spec.field && fieldLabel(table, spec.field).toLowerCase();
  const what = spec.op === 'count' ? `${cap(noun)}${per}${only(table, spec)}` : spec.op === 'share' ? `${list((spec.is ?? []).map((f) => describe(table, f)))}, as a share of ${noun}${only(table, spec)}`
    : `${OPS[spec.op]} ${label}${per}${(spec.where ?? []).length ? `, for ${noun}${only(table, spec)}` : ''}`;
  return what + (spec.by ? `, by ${byName(table, spec.by)}` : '');
}
/** The answer as a sentence that can be read to somebody who has never seen the table. It goes into notes, proposals and case studies. */
function sentence(table, r) {
  const { spec } = r, f = (v) => figure(r.type, v), label = spec.field && fieldLabel(table, spec.field), per = timed(table, spec) ? ` a ${spec.per}` : '', when = period(table), v = r.all.value;
  const head = !Number.isFinite(v) || (spec.op !== 'count' && !r.all.n) ? `There are no ${some(0, table, spec)}` : spec.op === 'count' ? `${f(v)} ${per ? nounOf(table) + per + only(table, spec) : some(v, table, spec)}${!per && r.all.n < table.rows.length ? `, out of ${num(table.rows.length)}` : ''}` : spec.op === 'share' ? `For ${f(v)} of ${some(0, table, spec)}, ${list((spec.is ?? []).map((x) => describe(table, x)))}`
    : `${label}: ${spec.op === 'sum' ? f(v) + (per || ' in total') : spec.op === 'avg' ? `${f(v)} on average` : `typically ${f(v)}`}, for ${num(r.all.n)} ${some(r.all.n, table, spec)}`;
  const said = head + (when ? ` (${when.text}).` : '.'), solid = r.rows.filter((x) => x.n >= 5 && Number.isFinite(x.value));
  if (solid.length < 2) return said;
  const of = (x) => (/^(yes|no)$/i.test(x.label) ? `${column(table, spec.by).label} ${x.label}` : x.label);
  const top = solid.reduce((x, y) => (y.value > x.value ? y : x)), low = solid.reduce((x, y) => (y.value < x.value ? y : x)), [most, least] = spec.op === 'count' ? ['Most', 'Fewest'] : ['Highest', 'Lowest'];
  return f(top.value) === f(low.value) ? `${said} It is the same for each ${byName(table, spec.by)}.` : `${said} ${most}: ${of(top)} (${f(top.value)}). ${least}: ${of(low)} (${f(low.value)}).`;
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
