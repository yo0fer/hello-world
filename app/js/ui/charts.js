// Charts, kept to three plain forms. Every number shown on hover is also on the page or in the table view.
import { h, esc, drawing } from './dom.js';
import { figure } from '../engine/explore.js';
import { num } from '../engine/format.js';

let tip = null;
export function hint(el, text) {
  const show = (x, y) => { tip ??= document.body.appendChild(h('div', { class: 'tip', role: 'presentation' })); tip.textContent = text; tip.hidden = false; const r = tip.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - r.width - 8, Math.max(8, x + 14)) + 'px'; tip.style.top = Math.max(8, y - r.height - 12) + 'px'; };
  const hide = () => { if (tip) tip.hidden = true; };
  el.addEventListener('pointermove', (e) => show(e.clientX, e.clientY)); el.addEventListener('pointerleave', hide);
  el.addEventListener('focus', () => { const r = el.getBoundingClientRect(); show(r.left + r.width / 2, r.top); }); el.addEventListener('blur', hide);
  return el;
}

/** rows: [{ label, value, n?, quiet? }] */
export function bars(rows, { type = 'number', noun = 'rows', onPick = null } = {}) {
  const top = Math.max(...rows.map((r) => (Number.isFinite(r.value) ? Math.abs(r.value) : 0)), 1e-9);
  return h('div', { class: 'chart' }, rows.map((r) => {
    const v = Number.isFinite(r.value) ? figure(type, r.value) : 'no data', text = `${r.label}: ${v}${r.n != null ? ` (${num(r.n)} ${noun})` : ''}`;
    const inside = [h('span', null, r.label), h('div', null, h('i', { style: { width: `${Number.isFinite(r.value) ? Math.max(0, Math.abs(r.value) / top) * 76 : 0}%` } }), h('b', null, v))];
    const el = onPick ? h('button', { type: 'button', class: 'bar pick' + (r.quiet ? ' quiet' : ''), onclick: () => onPick(r), 'aria-label': text }, inside) : h('div', { class: 'bar' + (r.quiet ? ' quiet' : ''), tabindex: '0', role: 'img', 'aria-label': text }, inside);
    return hint(el, text);
  }));
}

/** A row over time: weeks, months, hours. ref: { value, name } draws one dashed line. */
export function columns(rows, { type = 'number', noun = 'rows', ref = null, label = '' } = {}) {
  const W = Math.min(720, Math.max(310, innerWidth - 66)), H = W < 500 ? 220 : 250, L = W < 500 ? 50 : 62, B = 34, T = 14, top = Math.max(...rows.map((r) => (Number.isFinite(r.value) ? r.value : 0)), ref?.value ?? 0, 1e-9), low = Math.min(0, ...rows.map((r) => (Number.isFinite(r.value) ? r.value : 0)));
  const step = ((x) => { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; })((top - low) / 4), max = Math.ceil(top / step) * step, min = Math.floor(low / step) * step;
  const y = (v) => T + (H - T - B) * (1 - (v - min) / (max - min)), slot = (W - L - 8) / rows.length, wide = Math.min(24, slot * 0.72), every = Math.ceil(rows.length / Math.max(4, Math.floor(W / 60)));
  let lines = ''; for (let v = min; v <= max + step / 2; v += step) lines += `<path d="M${L} ${y(v)}H${W}" stroke="var(--grid)"/><text x="${L - 8}" y="${y(v) + 4.5}" text-anchor="end">${esc(figure(type, v))}</text>`;
  const marks = rows.map((r, i) => { const x = L + slot * i + (slot - wide) / 2, v = Number.isFinite(r.value) ? r.value : 0, a = y(Math.max(v, 0)), b = y(Math.min(v, 0)), q = Math.min(4, (b - a) / 2); return `<g class="col" data-i="${i}"><rect x="${L + slot * i}" y="${T}" width="${slot}" height="${H - T - B}" fill="transparent"/><path d="${v >= 0 ? `M${x} ${b}V${a + q}q0-${q} ${q}-${q}h${wide - 2 * q}q${q} 0 ${q} ${q}V${b}z` : `M${x} ${a}V${b - q}q0 ${q} ${q} ${q}h${wide - 2 * q}q${q} 0 ${q}-${q}V${a}z`}" fill="${r.quiet ? 'var(--quiet)' : 'var(--series)'}"/></g>${i % every ? '' : `<text x="${L + slot * (i + 0.5)}" y="${H - 12}" text-anchor="middle">${esc(r.short ?? r.label)}</text>`}`; }).join('');
  const line = ref ? `<path d="M${L} ${y(ref.value)}H${W}" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="6 5"/><text x="${W}" y="${y(ref.value) - 6}" text-anchor="end">${esc(ref.name)}: ${esc(figure(type, ref.value))}</text>` : '';
  const svg = drawing(`<svg viewBox="0 0 ${W} ${H}" class="columns" role="img" aria-label="${esc(label)}">${lines}${marks}<path d="M${L} ${y(0)}H${W}" stroke="var(--soft)"/>${line}</svg>`);
  svg.querySelectorAll('.col').forEach((g) => { const r = rows[+g.dataset.i]; hint(g, `${r.label}: ${Number.isFinite(r.value) ? figure(type, r.value) : 'no data'}${r.n != null ? ` (${num(r.n)} ${noun})` : ''}`); });
  return h('div', { class: 'wide' }, svg);
}

const TIME = /:(hour|week|month|weekday)$/;
/** The right form for a question asked of a table, with its table view underneath. */
export function answerChart(table, r, { onPick = null } = {}) {
  if (!r.rows.length) return null;
  const timed = TIME.test(r.spec.by ?? '') && !r.spec.by.endsWith(':weekday') && r.rows.length > 4, noun = table.noun;
  const tableView = h('details', null, h('summary', null, 'Show as a table'), h('div', { class: 'wide' }, h('table', null, h('thead', null, h('tr', null, h('th', null, r.title.split(', by ')[1] ?? 'Group'), h('th', { class: 'num' }, 'Value'), h('th', { class: 'num' }, `Number of ${noun}`))), h('tbody', null, r.rows.map((x) => h('tr', null, h('td', null, x.label), h('td', { class: 'num' }, Number.isFinite(x.value) ? figure(r.type, x.value) : 'no data'), h('td', { class: 'num' }, num(x.n))))))));
  const short = (l) => l.replace(/^\d{4}-(\d\d)-(\d\d)$/, (_, m, d) => `${+m}/${+d}`).replace(/ (\d{4})$/, '');
  return h('div', { class: 'stack tight' }, timed ? columns(r.rows.map((x) => ({ ...x, short: short(x.label) })), { type: r.type, noun, label: r.sentence }) : bars(r.rows.slice(0, 14), { type: r.type, noun, onPick }), r.rows.length > 14 && !timed ? h('p', { class: 'soft' }, `Showing 14 of ${r.rows.length}. The table has them all.`) : null, tableView);
}
