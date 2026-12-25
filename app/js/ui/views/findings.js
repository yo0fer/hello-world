// What is wrong, how you know, and what it costs. The mentor marks evidence and arithmetic, never the answer.
import { h, md } from '../dom.js';
import { MECHANISMS, mechanism, reviewDiagnosis } from '../../engine/findings.js';
import { personOf, spend, note } from '../../engine/engagement.js';
import { money } from '../../engine/format.js';
import { field, options, say, tick, cross, ticks, toggled } from '../parts.js';

const MOST = 6; // evidence is chosen, not collected

/** Ways to build an estimate. Each is a chain of numbers multiplied together. */
export const ESTIMATES = [
  { id: 'sales', name: 'Sales that never happen', parts: [['How many times a month does it happen?', ''], ['Of those, what share is truly lost? (percent)', '', 0.01], ['What is one worth in sales? (dollars)', ''], ['How much of a sale is left after direct costs? (percent)', '', 0.01]] },
  { id: 'time', name: 'Time that is wasted', parts: [['How many times a month does it happen?', ''], ['How many minutes does each one take?', '', 1 / 60], ['What does an hour of that person cost? (dollars)', '']] },
  { id: 'waste', name: 'Things thrown away or done twice', parts: [['How many a month?', ''], ['What does each one cost? (dollars)', '']] },
  { id: 'money', name: 'Work that is never paid for', parts: [['How much of it is there in a month? (dollars)', ''], ['What share never arrives? (percent)', '', 0.01]] },
];
export const estimate = (f) => { const e = ESTIMATES.find((x) => x.id === f.kind) ?? ESTIMATES[0], v = f.steps ?? []; return e.parts.every((_, i) => Number.isFinite(parseFloat(v[i]))) ? Math.round(e.parts.reduce((x, p, i) => x * parseFloat(v[i]) * (p[2] ?? 1), 1)) : 0; };

/** The next hint, about the most valuable thing not found yet. */
function hintFor(client, eng) {
  const found = new Set(eng.diagnosis.results?.found ?? []), t = [...client.truths].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1)).find((x) => !found.has(x.id)) ?? client.truths[0];
  const used = eng.hinted ??= {}, n = used[t.id] ?? 0; if (n >= t.hints.length) return null;
  used[t.id] = n + 1; eng.hints++; return t.hints[n];
}

export default function findings(ctx) {
  const { app, client, world, eng, save, go } = ctx, mem = (app.memory[client.id] ??= {}), results = eng.diagnosis.results, owner = personOf(client, client.negotiation.owner);
  const fresh = () => { const f = { id: 'f' + (Math.max(0, ...eng.findings.map((x) => +x.id.slice(1))) + 1), mechanism: '', words: '', pins: [], kind: 'sales', steps: [], monthly: 0, at: eng.day }; eng.findings.push(f); mem.editing = f.id; save(); app.refresh(); };
  const review = () => { eng.diagnosis.attempts++; eng.diagnosis.results = reviewDiagnosis(client, world, eng); spend(eng, 20); note(eng, { kind: 'review', score: eng.diagnosis.results.score }); mem.editing = null; save(); app.refresh(); };
  const hint = async () => { if (!(await app.confirm('Ask for a hint?', 'The mentor will point you in a direction. It costs a few points on your discovery score, and there are three levels for each problem.', 'Give me a hint'))) return; const text = hintFor(client, eng); save(); await app.dialog('A hint', h('p', null, text ?? 'You have had every hint there is for what is still open. Go back to the people and compare what they say with the records.')); app.refresh(); };
  const ready = eng.findings.filter((f) => f.mechanism), stale = results && ready.some((f) => !results.each.some((r) => r.id === f.id));

  const card = (f) => {
    const m = mechanism(f.mechanism), r = results?.each.find((x) => x.id === f.id), pins = f.pins.map((id) => eng.pins.find((p) => p.id === id)).filter(Boolean);
    if (mem.editing === f.id) return edit(f);
    return h('section', { class: 'panel stack' }, h('div', { class: 'row apart high' }, h('h2', { class: 'grow' }, m ? m.name : 'A finding with no cause yet'), h('button', { type: 'button', class: 'second small', id: 'edit-' + f.id, onclick: () => { mem.editing = f.id; app.refresh(); } }, 'Change')), f.words ? h('p', null, f.words) : null,
      h('p', null, h('strong', { class: 'big' }, f.monthly ? money(f.monthly) : 'Not sized'), f.monthly ? ' a month in lost profit, by your estimate' : ''),
      pins.length ? h('ul', { class: 'pins' }, pins.map((p) => h('li', null, p.title, p.person ? h('small', null, ` ${personOf(client, p.person)?.name}`) : null))) : h('p', { class: 'soft' }, 'No evidence attached.'),
      r ? h('div', { class: 'stack tight' }, h('h3', null, 'What the mentor says'), r.lines.map((l, i) => h('div', { class: 'row high', style: { 'flex-wrap': 'nowrap' } }, r.truth ? tick(i === 0 ? r.evidence === 1 : r.size >= 1) : cross(), h('p', null, l)))) : null);
  };
  const edit = (f) => {
    const set = (k, v) => { f[k] = v; save(); }, e = ESTIMATES.find((x) => x.id === f.kind) ?? ESTIMATES[0], areas = [...new Set(MECHANISMS.map((m) => m.area))], total = h('strong', { class: 'big', id: 'total' }, f.monthly ? money(f.monthly) : '$0'), m = mechanism(f.mechanism);
    const count = () => { f.monthly = estimate(f); total.textContent = money(f.monthly); save(); };
    return h('section', { class: 'panel stack loose' },
      h('div', { class: 'stack tight' }, field('What is going wrong?', h('select', { id: 'mechanism', onchange: (x) => { set('mechanism', x.target.value); app.refresh(); } }, h('option', { value: '' }, 'Choose the closest one'), areas.map((a) => h('optgroup', { label: a }, options(MECHANISMS.filter((x) => x.area === a), f.mechanism)))), m?.explain), field('In your own words, as you would say it to the owner', h('textarea', { id: 'words', rows: 3, value: f.words, oninput: (x) => set('words', x.target.value) }), 'What happens, how often, and what it leads to. This goes into your proposal and your case study.')),
      h('div', { class: 'stack tight' }, eng.pins.length ? ticks('How do you know?', eng.pins.map((p) => ({ id: p.id, name: p.title, why: p.person ? personOf(client, p.person)?.name + (p.kind === 'saw' ? ', seen by you' : '') : 'From the records' })), f.pins, (id, on) => { if (on && f.pins.length >= MOST) { document.getElementById('evidence-' + id).checked = false; app.toast(`Six pieces at most. Keep the strongest, and leave the rest out.`); return; } set('pins', toggled(f.pins, id, on)); }, { id: 'evidence' }) : say('warn', h('p', null, 'You have no notes yet. Talk to people, or add something from the records.')), h('small', null, 'Choose the strongest, six at most. Two kinds of evidence are far stronger than one: what a person told you, and a record that shows it.')),
      h('div', { class: 'stack' }, h('h3', null, 'What does it cost them in a month?'), field('What kind of loss is it?', h('select', { id: 'kind', onchange: (x) => { f.kind = x.target.value; f.steps = []; f.monthly = 0; save(); app.refresh(); } }, options(ESTIMATES, f.kind))),
        h('div', { class: 'estimate' }, e.parts.map(([label], i) => [h('label', { for: 'step' + i }, label), h('input', { id: 'step' + i, type: 'number', step: 'any', inputmode: 'decimal', value: f.steps[i] ?? '', oninput: (x) => { f.steps[i] = x.target.value; count(); } })]), h('div', { class: 'total' }, h('span', null, 'Lost profit a month'), total)), h('small', null, 'Take the numbers from the records. If you are unsure, use the lower one, and say so.')),
      h('div', { class: 'row' }, h('button', { type: 'button', id: 'done', onclick: () => { mem.editing = null; app.refresh(); } }, 'Keep this finding'), h('button', { type: 'button', class: 'plain', onclick: async () => { if (await app.confirm('Delete this finding?', 'Your notes stay where they are.', 'Delete it')) { eng.findings = eng.findings.filter((x) => x !== f); mem.editing = null; save(); app.refresh(); } } }, 'Delete')));
  };
  const solid = results && results.each.some((r) => r.truth);
  return [
    h('h1', null, 'Findings'), h('p', { class: 'lead' }, 'A finding says what is wrong, how you know, and what it costs. Write one for each problem you can prove.'),
    results ? say(results.gotMain ? 'good' : 'warn', h('p', null, h('strong', null, 'The mentor: '), results.summary), stale ? h('p', null, 'You have changed your findings since. Ask for another review.') : null) : null,
    eng.findings.map(card),
    h('div', { class: 'row' }, h('button', { type: 'button', class: eng.findings.length ? 'second' : '', id: 'new-finding', onclick: fresh }, eng.findings.length ? 'Write another finding' : 'Write your first finding'), ready.length && !mem.editing ? h('button', { type: 'button', id: 'review', onclick: review }, results ? 'Ask for another review' : 'Ask the mentor to review this') : null, h('button', { type: 'button', class: 'plain', id: 'hint', onclick: hint }, 'I am stuck')),
    results && ready.length ? h('div', { class: 'row' }, h('button', { type: 'button', class: solid ? '' : 'second', id: 'to-proposal', onclick: () => { if (eng.stage === 'discovery') eng.stage = 'proposal'; save(); go('proposal'); } }, solid ? `Prepare a proposal for ${owner.name.split(' ')[0]}` : `Take it to ${owner.name.split(' ')[0]} anyway`)) : null,
  ];
}
