// The question every client asks: did it work? Being honest and roughly right beats being impressive.
import { h } from '../dom.js';
import { portrait } from '../street.js';
import { observed, METHODS, CAVEATS, judgeReport, reference, WEEKS } from '../../engine/pilot.js';
import { solution } from '../../engine/proposal.js';
import { interviewReview } from '../../engine/interview.js';
import { reviewDiagnosis } from '../../engine/findings.js';
import { proposalReview } from '../../engine/proposal.js';
import { fromEngagement } from '../../engine/competency.js';
import { personOf } from '../../engine/engagement.js';
import { figure } from '../../engine/explore.js';
import { meaning, countOf, fromTable, PER_MONTH } from '../../engine/reading.js';
import { money, pct } from '../../engine/format.js';
import { sum } from '../../engine/format.js';
import { record } from '../../progress.js';
import { field, ticks, choice, toggled, say } from '../parts.js';

// One way to work it out. It says how, never how much.
const HOW = {
  share: ['Take the share that came through with your work, and take away the share that came through without it: the comparison group, or the usual week before.', 'Multiply by the number of people. That is how many are really yours.', 'Multiply by what one of them is worth in sales: the sales divided by those who came through.', 'Multiply by what is left of a sale after direct costs.', 'Four weeks are 28 days and a month is a little over 30, so add about a tenth.', 'Look at how few people that was, and give a range.'],
  change: ['Look for the row that shows the problem you set out to fix, and compare the usual week before with your weeks.', 'Turn the difference into money: what one of these costs them, from the working of your finding.', 'If it is extra sales, count only what is left after direct costs.', 'Leave out what can happen only once, like old work that was caught up, and say it separately.', 'Four weeks are 28 days and a month is a little over 30, so add about a tenth.', 'Say what else changed in these weeks, and give a range.'],
};

export default function report(ctx) {
  const { app, client, world, eng, project, save, go } = ctx, owner = personOf(client, client.negotiation.owner), first = owner.name.split(' ')[0], o = observed(project), r = (project.report ??= { monthly: 0, low: 0, high: 0, method: '', caveats: [], advice: '', words: '' }), set = (k, v) => { r[k] = v; save(); };
  const f = eng.findings.find((x) => x.id === project.agreed.finding), margin = world.books.grossShare;
  const table = o.rows.length ? h('div', { class: 'wide' }, h('table', { class: 'fold', id: 'weeks' }, h('thead', null, h('tr', null, h('th', null, 'What the systems show'), Array.from({ length: WEEKS }, (_, i) => h('th', { class: 'num' }, `Week ${i + 1}`)), h('th', { class: 'num' }, 'Total'), o.rows.some((x) => x.before != null) ? h('th', { class: 'num' }, 'Usual week before') : null)), h('tbody', null, o.rows.map((x) => h('tr', null, h('td', null, x.label, meaning(project, x.id) ? h('small', null, meaning(project, x.id)) : null), Array.from({ length: WEEKS }, (_, i) => h('td', { class: 'num', 'data-of': `Week ${i + 1}` }, x.weeks[i] == null ? '' : figure(x.type ?? 'number', x.weeks[i]))), h('td', { class: 'num', 'data-of': 'Total' }, x.type !== 'percent' ? figure(x.type ?? 'number', sum(x.weeks)) : x.of ? [figure('percent', x.n / x.of), h('small', null, countOf(x))] : ''), o.rows.some((y) => y.before != null) ? h('td', { class: 'num', 'data-of': 'Usual week before' }, x.before == null ? '' : figure(x.type ?? 'number', x.before)) : null))))) : null;
  const groups = o.groups.length ? h('div', { class: 'wide' }, h('table', { class: 'fold', id: 'groups' }, h('thead', null, h('tr', null, h('th', null, 'Group'), h('th', { class: 'num' }, `Number of ${o.unit || 'cases'}`), h('th', { class: 'num' }, 'Came through'), h('th', { class: 'num' }, 'Share'), h('th', { class: 'num' }, 'Worth in sales'))), h('tbody', null, o.groups.map((g) => h('tr', null, h('td', null, g.name), h('td', { class: 'num', 'data-of': `Number of ${o.unit || 'cases'}` }, g.n), h('td', { class: 'num', 'data-of': 'Came through' }, g.booked), h('td', { class: 'num', 'data-of': 'Share' }, g.n ? pct(g.booked / g.n) : '–'), h('td', { class: 'num', 'data-of': 'Worth in sales' }, money(g.value))))))) : null;
  const facts = h('section', { class: 'panel stack' }, h('h2', null, 'What you can see'), table, groups, !table && !groups ? h('p', null, 'There were no counters, because nothing was built. Compare how things went with how they were, and be careful with your claims.') : null, h('dl', { class: 'facts' }, h('div', null, h('dt', null, 'You estimated the problem at'), h('dd', null, f?.monthly ? money(f.monthly) + ' a month' : 'nothing')), h('div', null, h('dt', null, 'You promised to remove'), h('dd', null, pct(project.agreed.capture))), h('div', null, h('dt', null, 'They pay each month'), h('dd', null, money(project.agreed.monthly))), h('div', null, h('dt', null, 'Kept from each sale after direct costs'), h('dd', null, pct(margin)))), h('small', null, 'These are the numbers a real pilot leaves behind. Some of what you see would have happened without you.'),
    r.judged ? null : h('details', { id: 'how-to' }, h('summary', null, 'How do I get from this table to a figure?'), h('ol', null, HOW[groups ? 'share' : 'change'].map((x) => h('li', null, x)))));

  if (r.judged) {
    const j = r.judged, ref = r.reference;
    return [h('h1', null, 'Your report'), h('section', { class: 'panel stack' }, h('div', { class: 'row apart' }, h('h2', null, 'How close you were'), h('span', { class: 'big' }, `${Math.round(j.score * 100)} of 100`)), j.lines.map((l) => h('p', null, l)), h('p', null, h('strong', null, j.verdict))), ref.level !== 'none' ? h('blockquote', { class: 'stack tight' }, h('div', { class: 'row high', style: { 'flex-wrap': 'nowrap' } }, h('div', { style: { width: '56px', flex: 'none' } }, portrait(owner.look, { mood: eng.people[owner.id].trust, ground: client.look.accent, label: owner.name })), h('div', null, h('p', null, '“' + ref.text + '”'), h('small', null, `${ref.by}, ${ref.role}. A simulated reference. You cannot use it in an application.`)))) : say('warn', h('p', null, `${first} would rather not give you a reference. Look back at what happened between you.`)), facts, h('div', { class: 'row' }, h('button', { type: 'button', id: 'to-debrief', onclick: () => go('debrief') }, 'See what was really going on'))];
  }
  const submit = () => {
    if (!r.monthly || !r.method || !r.advice) { app.toast('Fill in the figure, how you compared, and your advice.'); return; }
    const read = fromTable(project, world); r.judged = judgeReport(client, eng, project, r, { table: read?.value ? read.value * PER_MONTH : null }); r.reference = reference(client, eng, project); eng.stage = 'done';
    const interview = interviewReview(client, eng), diagnosis = reviewDiagnosis(client, world, eng); eng.review = { interview, diagnosis: { score: diagnosis.score, found: diagnosis.found, gotMain: diagnosis.gotMain, wrong: diagnosis.wrong } };
    record(app, 'eng-' + client.id, fromEngagement(client, eng, { interview, diagnosis, proposal: proposalReview(client, eng, project), project, report: r.judged })); save(); app.refresh();
  };
  const number = (id, label, help) => field(label, h('input', { id, type: 'number', step: 10, inputmode: 'numeric', value: r[id] || '', oninput: (e) => set(id, +e.target.value || 0) }), help);
  return [h('h1', null, `Tell ${first} how it went`), h('p', { class: 'lead' }, `${first} will ask three things: did it work, how do you know, and what now?`), facts,
    h('section', { class: 'panel stack loose' }, h('div', { class: 'stack' }, h('h2', null, 'Did it work?'), h('div', { class: 'three' }, number('monthly', 'Extra profit a month', 'What would not be there without your work, in dollars'), number('low', 'At the least', 'A cautious reading'), number('high', 'At the most', 'A generous reading'))), choice('How do you know?', METHODS, r.method, (v) => set('method', v), { id: 'method' }), ticks('What should they be careful about?', CAVEATS, r.caveats, (id, on) => set('caveats', toggled(r.caveats, id, on)), { id: 'caveats' }), choice('What now?', [{ id: 'keep', name: 'Keep it running' }, { id: 'fix', name: 'Keep it, but fix something first', why: 'Say what, and by when.' }, { id: 'stop', name: 'Switch it off', why: 'It is not worth what it costs.' }], r.advice, (v) => set('advice', v), { id: 'advice' }),
      field(`In your own words, to ${first}`, h('textarea', { id: 'report-words', rows: 5, value: r.words, oninput: (e) => set('words', e.target.value) }), 'The figure, how sure you are, what went wrong, and what you suggest.'), h('div', { class: 'row' }, h('button', { type: 'button', id: 'submit-report', onclick: submit }, `Send it to ${first}`)))];
}
