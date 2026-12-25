// Tables, statements and documents, and a way to question a table without writing code.
import { h } from '../dom.js';
import { query, OPS, DATE_PARTS, column, figure, value, period } from '../../engine/explore.js';
import { csv } from '../../engine/tables.js';
import { num } from '../../engine/format.js';
import { monthName } from '../../engine/dates.js';
import { pin } from '../../engine/engagement.js';
import { answerChart } from '../charts.js';
import { field, options, md, say } from '../parts.js';

const PAGE = 40, isDate = (c) => c.type === 'date' || c.type === 'datetime', isNum = (c) => c.type === 'number' || c.type === 'money';
const cell = (c, v) => (v == null || v === '' ? '' : c.type === 'money' ? figure('money', v) : c.type === 'number' ? num(v, Number.isInteger(v) ? 0 : 1) : c.type === 'datetime' ? String(v).replace('T', ' ') : String(v));

export function document_(d) {
  const stars = (n) => h('span', { role: 'img', 'aria-label': `${n} of 5 stars` }, '★'.repeat(n) + '☆'.repeat(5 - n));
  return h('article', { class: 'paper stack' }, h('div', null, h('h2', null, d.title), h('small', null, [d.type === 'reviews' ? 'Written by customers' : d.from && `From ${d.from}`, d.to && `to ${d.to}`, d.date].filter(Boolean).join(', '))),
    Array.isArray(d.body) ? d.body.map((r) => h('div', null, 'stars' in r ? h('div', { class: 'row' }, stars(r.stars), h('strong', null, r.who)) : null, h('p', null, r.text ?? String(r)))) : md(d.body, { breaks: true }));
}

function statement(t) {
  const months = t.columns.filter((c) => c.type === 'money');
  return h('div', { class: 'sheet' }, h('table', { class: 'statement' }, h('thead', null, h('tr', null, h('th', null, 'Dollars'), months.map((c) => h('th', { class: 'num' }, /^\d{4}-\d\d$/.test(c.key) ? monthName(c.key).replace(/ \d{4}$/, '') : 'Total')))), h('tbody', null, t.rows.map((r) => h('tr', { class: r.kind === 'subtotal' ? 'subtotal' : null }, h('td', null, r.line), months.map((c) => h('td', { class: 'num' }, r[c.key] == null ? '' : num(Math.round(r[c.key])))))))));
}

export default function records(ctx) {
  const { app, client, world, eng, save } = ctx, mem = (app.memory[client.id] ??= {}), tables = eng.open.map((id) => world.tables[id]).filter(Boolean), docs = client.docs;
  const want = mem.record ?? tables[0]?.id ?? docs[0]?.id, table = tables.find((t) => t.id === want), doc = !table && docs.find((d) => d.id === want);
  const open = (id) => { mem.record = id; mem.page = 0; mem.spec = null; mem.asked = null; app.refresh(); };
  const link = (id, name, about) => h('li', null, h('a', { href: `#client-${client.id}-records`, id: 'open-' + id, 'aria-current': id === want ? 'true' : null, onclick: (e) => { e.preventDefault(); open(id); }, style: { 'grid-template-columns': 'minmax(0,1fr)' } }, h('span', null, h('strong', null, name), h('br'), h('small', null, about))));
  const shelf = h('div', { class: 'three' }, h('section', { class: 'stack tight' }, h('h2', null, 'From their systems'), h('ul', { class: 'lines' }, tables.map((t) => link(t.id, t.title, t.statement ? t.system : [`${num(t.rows.length)} rows`, period(t)?.short, t.system.toLowerCase()].filter(Boolean).join(', ')))), Object.keys(world.tables).length > tables.length ? h('small', null, 'Some records only turn up when somebody mentions them.') : null), h('section', { class: 'stack tight' }, h('h2', null, 'Papers and messages'), h('ul', { class: 'lines' }, docs.map((d) => link(d.id, d.title, d.type === 'reviews' ? 'Written by customers' : d.from ? `From ${d.from}` : d.type)))));

  if (doc) {
    if (!eng.read.includes(doc.id)) { eng.read.push(doc.id); save(); }
    const pinned = eng.pins.some((p) => p.doc === doc.id);
    return [h('h1', null, 'Records'), shelf, document_(doc), h('div', { class: 'row' }, h('button', { type: 'button', disabled: pinned, onclick: () => { pin(eng, { kind: 'doc', doc: doc.id, title: doc.note ?? doc.title }); save(); app.toast('Added to your notes.'); app.refresh(); } }, pinned ? 'In your notes' : 'Add to your notes'))];
  }
  if (!table) return [h('h1', null, 'Records'), shelf];
  if (table.statement) return [h('h1', null, 'Records'), shelf, h('section', { class: 'stack' }, h('h2', null, table.title), h('p', { class: 'soft' }, table.about), statement(table), h('div', { class: 'row' }, h('button', { type: 'button', class: 'second', onclick: () => app.download(`${client.id}-${table.id}.csv`, csv(table), 'text/csv') }, 'Download as a spreadsheet file')))];
  return [h('h1', null, 'Records'), shelf, questions(ctx, table, mem), sheet(ctx, table, mem)];
}

export function sheet({ app, client }, t, mem) {
  const pages = Math.max(1, Math.ceil(t.rows.length / PAGE)), at = Math.min(mem.page ?? 0, pages - 1), rows = t.rows.slice(at * PAGE, (at + 1) * PAGE), to = (p) => { mem.page = p; app.refresh(); };
  return h('section', { class: 'stack' }, h('h2', null, t.title), h('p', { class: 'soft' }, t.about),
    h('div', { class: 'sheet', tabindex: '0', role: 'region', 'aria-label': t.title }, h('table', null, h('thead', null, h('tr', null, t.columns.map((c) => h('th', { class: isNum(c) ? 'num' : null }, c.label)))), h('tbody', null, rows.map((r) => h('tr', null, t.columns.map((c) => ((v) => h('td', { class: isNum(c) ? 'num' : c.type !== 'text' || v.length < 22 ? 'one' : null }, v))(cell(c, r[c.key])))))))),
    h('div', { class: 'row apart' }, h('div', { class: 'row' }, h('button', { type: 'button', class: 'second small', id: 'prev', disabled: !at, onclick: () => to(at - 1) }, 'Earlier rows'), h('span', { class: 'num' }, `${num(at * PAGE + 1)} to ${num(Math.min(t.rows.length, (at + 1) * PAGE))} of ${num(t.rows.length)}`), h('button', { type: 'button', class: 'second small', id: 'next', disabled: at >= pages - 1, onclick: () => to(at + 1) }, 'Later rows')), h('button', { type: 'button', class: 'plain', onclick: () => app.download(`${client.id}-${t.id}.csv`, csv(t), 'text/csv') }, 'Download as a spreadsheet file')));
}

/** The question builder. Every choice reads as part of one sentence. */
export function questions({ app, client, eng, save }, t, mem, { notes = true } = {}) {
  const runs = period(t), spec = (mem.spec ??= { op: 'count', by: '', where: [] }), again = () => { mem.asked = null; app.refresh(); }, set = (k, v) => { spec[k] = v; again(); };
  const values = (key) => { const c = column(t, key); if (key.includes(':') || !isNum(c)) { const m = new Map(); for (const r of t.rows) { const v = value(r, key) ?? ''; m.set(v, (m.get(v) ?? 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([v]) => v); } return null; };
  const parts = t.columns.flatMap((c) => (isDate(c) ? Object.entries(DATE_PARTS).filter(([p]) => p !== 'hour' || c.type === 'datetime').map(([p, name]) => ({ id: `${c.key}:${p}`, name: `${c.label}, ${name}` })) : c.type === 'id' ? [] : [{ id: c.key, name: c.label }]));
  const groups = parts.filter((p) => { const c = column(t, p.id); return p.id.includes(':') || isNum(c) || c.type === 'category' || new Set(t.rows.slice(0, 400).map((r) => r[c.key])).size <= 40; }), numbers = t.columns.filter(isNum).map((c) => ({ id: c.key, name: c.label }));
  const name = (key, v) => { const r = query(t, { table: t.id, op: 'count', by: key }).rows.find((x) => x.filter.is?.[0] === v || (x.filter.is && (x.filter.is[0] ?? '') === v)); return r?.label ?? (v === '' ? '(blank)' : String(v)); };
  const labels = new Map(), listed = (key) => { if (!labels.has(key)) { const rows = query(t, { table: t.id, op: 'count', by: key }).rows; labels.set(key, rows.slice(0, 60).map((x, i) => ({ id: String(i), name: x.label, v: x.filter.is ? x.filter.is[0] : null }))); } return labels.get(key); };
  const filter = (f, i, list, id) => {
    const c = column(t, f.f), numeric = isNum(c) && !f.f.includes(':'), plainDate = isDate(c) && !f.f.includes(':'), kind = 'empty' in f ? (f.empty ? 'blank' : 'filled') : f.not ? 'not' : numeric ? (f.max != null ? 'max' : 'min') : 'is', put = (next) => { list[i] = next; again(); };
    const kinds = [...(plainDate ? [] : numeric ? [{ id: 'min', name: 'is at least' }, { id: 'max', name: 'is at most' }] : [{ id: 'is', name: 'is' }, { id: 'not', name: 'is not' }]), { id: 'blank', name: 'is blank' }, { id: 'filled', name: 'is filled in' }];
    return h('div', { class: 'row ask' }, h('select', { id: `${id}-f${i}`, 'aria-label': 'Column', onchange: (e) => put(start(e.target.value)) }, options([...parts, ...t.columns.filter(isDate).map((x) => ({ id: x.key, name: x.label }))], f.f)), h('select', { id: `${id}-k${i}`, 'aria-label': 'Condition', onchange: (e) => { const k = e.target.value; put(k === 'blank' ? { f: f.f, empty: true } : k === 'filled' ? { f: f.f, empty: false } : k === 'min' ? { f: f.f, min: f.max ?? 0 } : k === 'max' ? { f: f.f, max: f.min ?? 0 } : { f: f.f, [k]: f.is ?? f.not ?? [listed(f.f)[0]?.v ?? ''] }); } }, options(kinds, kind)),
      kind === 'min' || kind === 'max' ? h('input', { type: 'number', id: `${id}-v${i}`, 'aria-label': 'Value', value: String(f[kind] ?? ''), onchange: (e) => put({ f: f.f, [kind]: +e.target.value }) }) : kind === 'is' || kind === 'not' ? h('select', { id: `${id}-v${i}`, 'aria-label': 'Value', onchange: (e) => put({ f: f.f, [kind]: [listed(f.f)[+e.target.value].v] }) }, listed(f.f).map((o) => h('option', { value: o.id, selected: (f.is ?? f.not)[0] === o.v }, o.name))) : null,
      h('button', { type: 'button', class: 'plain small', onclick: () => { list.splice(i, 1); again(); } }, 'Remove'));
  };
  const start = (key) => { const c = column(t, key); return isNum(c) && !key.includes(':') ? { f: key, min: 0 } : isDate(c) && !key.includes(':') ? { f: key, empty: true } : { f: key, is: [listed(key)[0]?.v ?? ''] }; };
  const ready = { table: t.id, op: spec.op, ...(spec.op === 'share' ? { is: spec.is } : {}), ...(['sum', 'avg', 'median'].includes(spec.op) ? { field: spec.field ?? numbers[0]?.id } : {}), ...(spec.by ? { by: spec.by } : {}), ...(spec.where.length ? { where: spec.where } : {}), ...(spec.per && ['count', 'sum'].includes(spec.op) ? { per: spec.per } : {}) };
  if (spec.op === 'share') spec.is ??= [start(groups[0].id)];
  const r = query(t, { ...ready, ...(spec.op === 'share' ? { is: spec.is } : {}) }), pinned = eng.pins.some((p) => p.spec && p.title === r.sentence);
  return h('section', { class: 'panel stack' }, h('h2', null, `Ask the ${t.title.toLowerCase()} a question`),
    h('div', { class: 'three asks' },
      field('What do you want to know?', h('select', { id: 'op', onchange: (e) => { spec.op = e.target.value; if (spec.op === 'share') spec.is ??= [start(groups[0].id)]; again(); } }, options(Object.entries(OPS).filter(([k]) => numbers.length || ['count', 'share'].includes(k)).map(([id, n]) => ({ id, name: id === 'count' ? `How many ${t.noun}` : id === 'share' ? `What share of ${t.noun}…` : n })), spec.op))),
      ['sum', 'avg', 'median'].includes(spec.op) ? field('Of which number?', h('select', { id: 'field', onchange: (e) => set('field', e.target.value) }, options(numbers, spec.field ?? numbers[0]?.id))) : null,
      runs && ['count', 'sum'].includes(spec.op) ? field('Over what time?', h('select', { id: 'per', onchange: (e) => set('per', e.target.value) }, options([{ id: '', name: 'All of it' }, { id: 'day', name: 'Per day' }, { id: 'week', name: 'Per week' }, { id: 'month', name: 'Per month' }], spec.per))) : null,
      field('Split by', h('select', { id: 'by', onchange: (e) => set('by', e.target.value) }, options([{ id: '', name: 'Do not split' }, ...groups], spec.by)))),
    spec.op === 'share' ? h('div', { class: 'stack tight' }, h('strong', null, '…where'), spec.is.map((f, i) => filter(f, i, spec.is, 'is'))) : null,
    h('div', { class: 'stack tight' }, spec.where.length ? h('strong', null, 'Only count rows where') : null, spec.where.map((f, i) => filter(f, i, spec.where, 'where')), h('div', null, h('button', { type: 'button', class: 'plain small', id: 'add-filter', onclick: () => { spec.where.push(start(groups[0].id)); again(); } }, spec.where.length ? 'Add another condition' : 'Only look at some of the rows'))),
    h('div', { class: 'stack tight' }, h('p', null, h('span', { class: 'big' }, Number.isFinite(r.all.value) ? figure(r.type, r.all.value) : 'No data')), h('p', { class: 'soft' }, r.title + (r.all.n !== t.rows.length || spec.op !== 'count' ? `. From ${num(r.all.n)} ${t.noun}.` : '.'), runs ? h('span', { id: 'runs' }, ` The records run from ${runs.text}: ${runs.length}.`) : null)),
    answerChart(t, r, { onPick: spec.by && r.rows[0]?.filter ? (x) => { spec.where.push(x.filter); spec.by = ''; again(); } : null }), r.rows.length ? h('small', null, 'Pick a bar to look only at those rows.') : null,
    h('div', { class: 'row' }, !notes ? null : h('button', { type: 'button', id: 'pin', disabled: pinned, onclick: () => { pin(eng, { kind: 'data', spec: ready, table: t.id, title: r.sentence }); save(); app.toast('Added to your notes.'); app.refresh(); } }, pinned ? 'In your notes' : 'Add to your notes'), spec.where.length || spec.by || spec.op !== 'count' ? h('button', { type: 'button', class: 'plain', onclick: () => { mem.spec = null; again(); } }, 'Start over') : null));
}
