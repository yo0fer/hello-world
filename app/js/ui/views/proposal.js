// An offer the owner can say yes to, and the conversation it takes to get there.
import { h } from '../dom.js';
import { portrait } from '../street.js';
import { SOLUTIONS, SAFEGUARDS, APPROVAL, solution, blankProposal, returns, workDays, present, proposalReview, offerLine, nextFinding, dealtWith } from '../../engine/proposal.js';
import { mechanism } from '../../engine/findings.js';
import { personOf } from '../../engine/engagement.js';
import { money, pct, plural } from '../../engine/format.js';
import { newPilot } from '../../engine/pilot.js';
import { bars } from '../charts.js';
import { field, options, say, ticks, toggled, choice } from '../parts.js';
import { feedback } from '../../ai/prompts.js';

export default function proposal(ctx) {
  const { app, client, eng, save, go } = ctx, owner = personOf(client, client.negotiation.owner), first = owner.name.split(' ')[0], sized = eng.findings.filter((f) => f.mechanism);
  let project = ctx.project; if (!project) { project = { id: 'p1', proposal: blankProposal(client, nextFinding(eng)), rounds: [] }; eng.projects.push(project); eng.current = eng.projects.length - 1; save(); }
  // A finding can be missing: it was deleted, or it was written after this offer was begun. The page must not show one that the offer does not have.
  if (!project.agreed && !project.closed && !sized.some((x) => x.id === project.proposal.finding)) { project.proposal.finding = (nextFinding(eng) ?? sized[0])?.id ?? ''; save(); }
  const p = project.proposal, f = eng.findings.find((x) => x.id === p.finding), sol = solution(p.solution), set = (k, v) => { p[k] = v; save(); }, redo = (k, v) => { set(k, v); app.refresh(); };
  const face = (id) => { const x = personOf(client, id); return portrait(x.look, { mood: eng.people[id].trust, ground: client.look.accent, label: x.name }); };
  const talk = project.rounds.map((r) => h('div', { class: 'stack tight' }, h('div', { class: 'turn me' }, h('div', null, h('div', { class: 'bubble' }, r.offer.message || `I would like to try this: ${solution(r.offer.solution)?.name.toLowerCase() ?? 'something'}. ${offerLine(r.offer)}.`))), r.lines.map((l) => h('div', { class: 'turn' }, face(l.by), h('div', null, h('div', { class: 'bubble' }, l.text), h('small', null, personOf(client, l.by).name))))));

  if (project.agreed) {
    const review = proposalReview(client, eng, project), build = sol.build;
    return [h('h1', null, 'Agreed'), h('div', { class: 'panel stack' }, talk), say('good', h('p', null, h('strong', null, `${first} said yes. `), `${sol.name}. ${offerLine(project.agreed)}.`), review.lines.map((l) => h('p', null, l))), h('div', { class: 'row' }, h('button', { type: 'button', onclick: () => go(build ? 'build' : 'pilot') }, build ? 'Start building' : 'Start the trial'))];
  }
  if (project.closed) return [h('h1', null, `${first} said no`), h('div', { class: 'panel stack' }, talk), say('warn', h('p', null, 'It happens, and it is worth more than a polite maybe. Read back what worried them. What would you do differently?')), h('div', { class: 'row' }, h('button', { type: 'button', onclick: () => { eng.projects.push({ id: 'p' + (eng.projects.length + 1), proposal: { ...blankProposal(client, f), message: '' }, rounds: [] }); eng.current = eng.projects.length - 1; save(); app.refresh(); } }, 'Come back in a month with a new idea'))];

  const r = returns(p, f), days = workDays(client, p), people = client.people.map((x) => ({ id: x.id, name: `${x.name}, ${x.role.toLowerCase()}` }));
  const sums = h('div', { class: 'stack', id: 'sums' });
  const total = () => {
    const x = returns(p, f), d = workDays(client, p);
    sums.replaceChildren(h('h2', null, 'The arithmetic'), f?.monthly ? bars([{ label: 'It costs them now', value: f.monthly, quiet: true }, { label: 'Your solution brings back', value: x.benefit }, { label: 'It costs to run', value: +p.monthly || 0, quiet: true }], { type: 'money', noun: 'a month' }) : h('p', { class: 'soft' }, 'Choose a finding with a figure to see the sums.'),
      h('dl', { class: 'facts' }, h('div', null, h('dt', null, 'Pays for itself in'), h('dd', null, !p.price ? 'Set a price' : x.payback === Infinity ? 'Never' : x.payback < 1 ? 'Under a month' : plural(Math.ceil(x.payback * 10) / 10, 'month'))), h('div', null, h('dt', null, 'Worth to them in a year'), h('dd', null, money(x.year))), h('div', null, h('dt', null, 'Your work'), h('dd', null, d ? `About ${plural(d, 'day')}` : 'Choose a solution')), h('div', null, h('dt', null, 'Your day rate'), h('dd', null, d && p.price ? money(p.price / d) : '–'))));
  };
  const number = (id, label, help, max) => field(label, h('input', { id, type: 'number', min: 0, max, step: id === 'monthly' ? 10 : 50, inputmode: 'numeric', value: p[id] || '', oninput: (e) => { set(id, +e.target.value || 0); total(); } }), help);
  const offer = async () => {
    const t = present(client, eng, project); if (t.decision === 'yes') project.pilot = newPilot();
    save(); await app.refresh(); app.say(t.lines.map((l) => l.text).join(' ')); document.getElementById('talk')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const last = project.rounds.at(-1), build = sol?.build;
  const pick = (s) => h('button', { type: 'button', class: 'card', id: 'sol-' + s.id, 'aria-pressed': String(p.solution === s.id), onclick: () => redo('solution', s.id) }, h('strong', null, s.name), h('small', null, s.about), h('small', null, `About ${plural(s.days, 'day')} of work. ${s.run ? `Runs for about ${money(s.run)} a month.` : 'No running cost.'}`));
  total();
  return [
    h('h1', null, `A proposal for ${first}`),
    talk.length ? h('section', { class: 'panel stack', id: 'talk' }, h('h2', null, 'Your conversation so far'), talk, last?.counter ? h('div', { class: 'row' }, h('button', { type: 'button', onclick: () => { p.price = last.counter.price; p.monthly = last.counter.monthly; save(); app.refresh(); } }, `Take ${money(last.counter.price)} and ${money(last.counter.monthly)} a month`)) : null, h('p', { class: 'soft' }, last?.decision === 'counter' ? 'Take the counter-offer, or change something else in return: less scope, half after the pilot, a testimonial.' : 'Change your offer so that it answers them, then put it to them again.')) : null,
    h('section', { class: 'panel stack' }, h('h2', null, 'The problem'), field('Which finding does this fix?', h('select', { id: 'finding', onchange: (e) => redo('finding', e.target.value) }, options(sized.map((x) => ({ id: x.id, name: `${mechanism(x.mechanism).name} (${x.monthly ? money(x.monthly) + ' a month' : 'not sized'})` })), p.finding))), f?.words ? h('p', { class: 'soft' }, f.words) : null, f && dealtWith(eng, f.id) ? say('warn', h('p', null, 'You have already agreed on a solution for this one. For something else, ', h('a', { href: `#client-${client.id}-findings` }, 'write another finding'), ' first.')) : null),
    h('section', { class: 'stack' }, h('h2', null, 'The solution'), h('p', { class: 'soft' }, 'Look at the simple ones first. A setting or a new habit is sometimes the better answer.'), h('h3', null, 'Without building anything'), h('div', { class: 'cards' }, SOLUTIONS.filter((s) => !s.build).map(pick)), h('h3', null, 'Something you build'), h('div', { class: 'cards' }, SOLUTIONS.filter((s) => s.build).map(pick))),
    sol ? h('div', { class: 'two wide-left' }, h('div', { class: 'stack loose' },
      h('section', { class: 'panel stack' }, h('h2', null, 'What it is worth, and what it costs'),
        h('div', { class: 'field' }, h('label', { for: 'capture' }, 'How much of the problem will it remove? '), h('div', { class: 'row', style: { 'flex-wrap': 'nowrap' } }, h('input', { type: 'range', id: 'capture', min: 5, max: 100, step: 5, value: Math.round(p.capture * 100), oninput: (e) => { set('capture', +e.target.value / 100); document.getElementById('cap').textContent = pct(p.capture); total(); } }), h('strong', { id: 'cap', class: 'num' }, pct(p.capture))), h('small', null, 'Claim what you are sure you can deliver. You will be measured against it.')),
        h('div', { class: 'three' }, number('price', 'Price to set it up', 'Dollars, once'), number('monthly', 'Price each month', 'Dollars, for running and looking after it')),
        h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'split', checked: p.split, onchange: (e) => { set('split', e.target.checked); } }), h('span', null, 'Half now, half after the four-week pilot', h('small', null, 'You share the risk, and it makes the first yes easier.'))),
        h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'exit', checked: p.exit, onchange: (e) => set('exit', e.target.checked) }), h('span', null, 'They can stop at any time and keep their data'))),
      (client.negotiation.scope ?? []).length && build ? h('section', { class: 'panel stack' }, h('h2', null, 'What is included'), ticks('Add to the basic version', client.negotiation.scope.map((s) => ({ id: s.id, name: s.name, why: (s.days ?? 1) < 1 ? 'Less than a day more' : `About ${plural(s.days ?? 1, 'day')} more` })), p.scope, (id, on) => { set('scope', toggled(p.scope, id, on)); total(); }, { id: 'scope' }), h('small', null, 'Every extra makes it later and harder to agree. Add only what they need.')) : null,
      build ? h('section', { class: 'panel stack' }, h('h2', null, 'How it stays safe'), choice('Who checks what it does?', APPROVAL, p.approval, (v) => set('approval', v), { id: 'approval' }), ticks('What do you promise about their data and customers?', SAFEGUARDS, p.safeguards, (id, on) => set('safeguards', toggled(p.safeguards, id, on)), { id: 'safe' })) : null,
      h('section', { class: 'panel stack' }, h('h2', null, 'How it lands'), field('Who looks after it once you are gone?', h('select', { id: 'champion', onchange: (e) => set('champion', e.target.value) }, options([{ id: '', name: 'Nobody yet' }, ...people], p.champion))), number('training', 'Hours you will spend teaching them', 'Include the person whose day changes most', 40), field('How will you both know it worked?', h('input', { id: 'metric', value: p.metric, oninput: (e) => set('metric', e.target.value) }), 'One number, where it comes from, and what it is today. The owner reads this too.'), field(`What you say to ${first}`, h('textarea', { id: 'message', rows: 6, value: p.message, oninput: (e) => set('message', e.target.value) }), 'Their problem first, in their words. Then what changes for them, who is involved, what it costs and what happens next. No jargon.'),
        app.model ? h('div', { class: 'stack tight' }, h('div', null, h('button', { type: 'button', class: 'second small', id: 'coach', onclick: async (e) => { const out = document.getElementById('coached'); e.target.disabled = true; out.textContent = 'Reading it…'; try { await feedback(app.model, { task: `Write a short message that offers a solution to ${owner.name}, ${owner.role} at ${client.name}. The solution: ${sol.name}. Finding: ${f?.words || mechanism(f?.mechanism)?.name}.`, rubric: ['Starts with the owner’s problem, in plain words', 'Says how you know, with one fact', 'Says what changes for them and their people', 'Gives the price and what happens next', 'Uses no technical words'], answer: p.message || '(nothing written yet)', onText: (t) => { out.textContent = t; } }); } catch (x) { out.textContent = x.message; } e.target.disabled = false; } }, 'Ask the mentor about this message')), h('p', { id: 'coached', style: { 'white-space': 'pre-wrap' } })) : null)),
      h('div', { class: 'stack' }, h('section', { class: 'panel stack', style: { position: 'sticky', top: '78px' } }, sums, h('button', { type: 'button', id: 'offer', onclick: offer }, project.rounds.length ? `Put the new offer to ${first}` : `Put it to ${first}`)))) : null,
  ];
}
