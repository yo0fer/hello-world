// Pieces that several pages share.
import { h, drawing, esc, inline, md } from './dom.js';

/** A small dial: how much of something is there. */
export const levelMark = (share) => { const a = Math.max(0, Math.min(1, share || 0)), r = 8, c = 2 * Math.PI * r; return drawing(`<svg viewBox="0 0 24 24" class="mark" aria-hidden="true"><circle cx="12" cy="12" r="${r}" fill="none" stroke="var(--line)" stroke-width="5"/><circle cx="12" cy="12" r="${r}" fill="none" stroke="var(--dial)" stroke-width="5" stroke-dasharray="${(a * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 12 12)"/></svg>`); };
export const tick = (ok) => drawing(ok ? '<svg viewBox="0 0 24 24" class="mark ok" role="img" aria-label="Passed"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M6.500 12.500l3.600 3.600 7.400-8" fill="none" stroke="var(--panel)" stroke-width="2.800"/></svg>' : '<svg viewBox="0 0 24 24" class="mark no" role="img" aria-label="Not yet"><circle cx="12" cy="12" r="9.500" fill="none" stroke="currentColor" stroke-width="3"/></svg>');
export const cross = () => drawing('<svg viewBox="0 0 24 24" class="mark stop" role="img" aria-label="Must be fixed"><path d="M7.500 1h9L23 7.500v9L16.500 23h-9L1 16.500v-9z" fill="currentColor"/><path d="M8 8l8 8M16 8l-8 8" stroke="var(--panel)" stroke-width="2.800"/></svg>');
export const stars = (n, of = 4) => h('span', { class: 'soft' }, `Difficulty ${n} of ${of}`);
export const simTag = () => h('span', { class: 'tag sim' }, 'Simulated');
export const realTag = (text = 'Real client') => h('span', { class: 'tag real' }, text);
export const say = (kind, ...kids) => h('div', { class: 'say ' + kind }, kids);
export const field = (label, control, help) => h('div', { class: 'field' }, h('label', { for: control.id }, label), control, help ? h('small', null, inline(help)) : null);
export const options = (list, value) => list.map((o) => h('option', { value: o.id, selected: String(o.id) === String(value ?? '') }, o.name));
export function choice(name, list, value, onpick, { id = name } = {}) {
  return h('fieldset', { id }, h('legend', null, name), list.map((o) => h('label', { class: 'tick' }, h('input', { type: 'radio', name: id, id: `${id}-${o.id}`, value: o.id, checked: o.id === value, onchange: () => onpick(o.id) }), h('span', null, o.name, o.why ? h('small', null, o.why) : null))));
}
export function ticks(name, list, chosen, onpick, { id = name } = {}) {
  return h('fieldset', { id }, h('legend', null, name), list.map((o) => h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: `${id}-${o.id}`, checked: chosen.includes(o.id), onchange: (e) => onpick(o.id, e.target.checked) }), h('span', null, o.name, o.why ? h('small', null, o.why) : null))));
}
/** After an answer that may have missed: what else the question could have been about. turn: the last answer. */
export const meant = (turn, onpick) => (turn?.others?.length && (turn.doubt || !['fact', 'again'].includes(turn.kind)) ? h('div', { class: 'row meant', role: 'group', 'aria-label': 'What did you mean?' }, h('small', null, ['fact', 'again'].includes(turn.kind) ? 'Not what you asked? Maybe you meant:' : 'Did you mean:'), turn.others.map((o, i) => h('button', { type: 'button', class: 'second small', id: 'meant-' + i, onclick: () => onpick(o) }, o.label))) : null);
export const toggled = (list, id, on) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));
export { esc, md };
