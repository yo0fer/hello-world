// How to read what a pilot leaves behind: what each number means, and, once everything may be told, how the true gain adds up.
import { sum, money, pct, about, num } from './format.js';
import { observed, truth, PER_MONTH } from './pilot.js';
import { solution } from './proposal.js';

const MEANS = {
  intake: {
    won: 'Of the people who asked about new work and did not reach a person at first.',
    messages: 'Everything your program answered, also what was not about new work.',
    handed: 'Fewer is not better by itself. Some messages belong with a person.',
  },
  quotes: {
    won: 'Of everybody who asked for a price that week. Some decide weeks later.',
    wait: 'Half of them wait longer than this, and half wait less.',
    drafts: 'Drafts that were ready for somebody to look over.',
    handed: 'Fewer is not better by itself. Unusual work belongs with a person.',
  },
  reminders: {
    empty: 'Missed, or cancelled too late for anybody else to come.',
    texts: 'What your program sent. It shows work, not success.',
    filled: 'Each of these would have been an empty hour.',
  },
  collections: {
    sent: 'A first week can be high because old work is caught up.',
    value: 'These are sales, not profit. Most of it would have been billed without you.',
    old: 'This can be caught up only once. Next month it will not be there.',
    days: 'Half of the invoices take longer than this, and half take less.',
    reminders: 'What your program sent. It shows work, not success.',
    handed: 'Fewer is not better by itself. Some bills need a phone call.',
  },
  orders: {
    saved: 'Nobody had to type these.',
    asked: 'Asking is cheaper than guessing wrong.',
    wrong: 'Only what somebody noticed and reported.',
    credits: 'Money given back for wrong or late orders.',
  },
  forecast: {
    left: 'Made, and not sold that day.',
    thrown: 'What the ingredients cost. The lost sales are not in here.',
    out: 'Read this together with what was left. Making less always cuts the waste, and always sells out more often.',
    sales: 'Part of this is the season and the weather.',
  },
  knowledge: {
    answered: 'With the document it comes from, so that people can check.',
    passed: 'Some questions belong with a person, so this should not go to zero.',
    complaints: 'Only the wrong answers that somebody noticed.',
    minutes: 'By everybody who used to be asked.',
  },
  outreach: {
    sent: 'What your program sent. It shows work, not success.',
    vouchers: 'What was offered. Only the ones that people use cost anything.',
  },
};
export const surfaceOf = (project) => solution(project.agreed.solution)?.surface ?? null;
export const meaning = (project, id) => MEANS[surfaceOf(project)]?.[id] ?? '';

/** A share says little without the number of people behind it. */
export const countOf = (r) => (r.type === 'percent' && r.of ? `${num(r.n)} of ${num(r.of)}` : '');

/** Weeks jump around when they hold few people. One sentence about all of them together. */
export function together(project) {
  const r = observed(project).rows.find((x) => x.type === 'percent' && x.of); if (!r || r.weeks.length < 2) return '';
  return `${r.label}, in ${r.weeks.length === 2 ? 'both weeks' : `all ${r.weeks.length} weeks`}: ${pct(r.n / r.of)} (${countOf(r)})${r.before != null ? `, and ${pct(r.before)} before` : ''}. One week holds few people, so its share jumps up and down. Judge the weeks together.`;
}

/** Everything the simulator counted, added up the way the true gain is. Only for the debrief. */
export function addsUp(project) {
  const weeks = project.pilot.weeks.filter(Boolean), t = truth(project), rows = [], once = [], split = { all: 0, came: 0, anyway: 0 };
  for (const w of weeks) {
    for (const l of w.lines ?? []) { const to = l.once || /\bonce\b/.test(l.label) ? once : rows, x = to.find((y) => y.label === l.label) ?? to[to.push({ label: l.label, value: 0, n: 0 }) - 1]; x.value += l.value; x.n += l.n ?? 0; }
    for (const k of Object.keys(split)) split[k] += w.split?.[k] ?? 0;
  }
  const lost = t.fourWeeks - sum(weeks, (w) => w.raw ?? w.benefit);
  if (Math.abs(lost) >= 1) rows.push({ label: 'Lost because people went around it, or did it the old way', value: lost, n: 0 });
  return { rows: rows.filter((r) => Math.abs(r.value) >= 0.5), once: once.filter((r) => Math.abs(r.value) >= 0.5), split: split.all ? split : null, four: t.fourWeeks, monthly: t.monthly };
}

/** The same question, answered the way a consultant has to: from the table alone. */
export function fromTable(project, world) {
  const o = observed(project), margin = world.books.grossShare, by = (id) => o.rows.find((r) => r.id === id), kind = surfaceOf(project), [mine, left] = o.groups;
  const change = (r) => r.before * r.weeks.length - sum(r.weeks);
  if (mine?.booked && mine.n) {
    const share = mine.booked / mine.n, row = o.rows.find((r) => r.type === 'percent' && r.before != null), base = left?.n ? left.booked / left.n : row ? (row.id === 'empty' ? 1 - row.before : row.before) : null;
    if (base == null) return null;
    const each = mine.value / mine.booked, value = (share - base) * mine.n * each * margin;
    return { value, text: `The share that came through, ${pct(share)}, less the ${pct(base)} ${left?.n ? 'in the group that did not get it' : 'of the weeks before'}. Times ${num(mine.n)} ${o.unit}, times ${money(each)} for each one that came through, times the ${pct(margin)} that is left after direct costs.` };
  }
  if (kind === 'forecast') { const value = change(by('thrown')) - change(by('sales')) * margin; return { value, text: `${about(change(by('thrown')))} less thrown away than in four usual weeks, and ${about(-change(by('sales')))} more sold, of which ${pct(margin)} is left after direct costs.` }; }
  if (kind === 'orders') { const value = change(by('credits')); return { value, text: `${about(value)} less given back in credits than in four usual weeks. The table does not show the time saved and the second trips.` }; }
  if (kind === 'knowledge') return { value: null, text: `${num(change(by('minutes')) / 60)} hours less spent on answering. What one of those hours is worth stands in the working of your finding.` };
  if (kind === 'collections') return { value: null, text: 'The table cannot show it directly, because an invoice that would have been forgotten looks like any other. Take the share that used to be forgotten, from the records, times the new work that was billed.' };
  return null;
}
export { PER_MONTH };
