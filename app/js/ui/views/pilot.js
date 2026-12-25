// Four weeks live. Something happens every week, because it always does.
import { h, swap } from '../dom.js';
import { portrait } from '../street.js';
import { incidentsFor, conditions, choose, finishWeek, plainWeek, WEEKS, METHODS } from '../../engine/pilot.js';
import { solution } from '../../engine/proposal.js';
import { personOf } from '../../engine/engagement.js';
import { figure } from '../../engine/explore.js';
import { meaning, countOf, together } from '../../engine/reading.js';
import { plural } from '../../engine/format.js';
import { say, tick, cross } from '../parts.js';
import { addPython } from '../python.js';

const PLANS = [{ id: 'before', name: 'Compare with the weeks before', about: 'Easy. But the season, the weather and luck change too, and you cannot tell them apart.' }, { id: 'group', name: 'Leave one in four as they were', about: 'A quarter of cases, picked by chance, are handled the old way. You lose a little benefit and gain a fair comparison.' }, { id: 'watch', name: 'Just watch how it goes', about: 'The owner will ask how you know. You will not have an answer.' }];
const HOLDS = new Set(['intake', 'reminders']);
// What the program did when a field came under neither the old name nor the new one.
const PROBE = { handed: 'Your program handed it to a person. That is what calling for help looks like.', stopped: 'Your program stopped with an error, and the customer heard nothing. An error in a log is not an alarm. Notice that the field is missing, and hand the message to a person.', answered: 'Your program answered the customer, and told nobody that it could not read the calendar. Hand such a message to a person.', silent: 'Nothing happened. The customer got no answer, and nobody was told. Hand such a message to a person.' };

export default function pilot(ctx) {
  const { app, client, world, eng, project, save, go } = ctx, a = project.agreed, sol = solution(a.solution), pl = project.pilot, events = incidentsFor(client, a), weeks = pl.weeks.filter(Boolean), at = weeks.length, e = events[at], owner = personOf(client, client.negotiation.owner);
  const plans = PLANS.filter((p) => p.id !== 'group' || HOLDS.has(a.solution)), face = (id) => { const p = personOf(client, id); return p ? portrait(p.look, { mood: eng.people[id].trust, ground: client.look.accent, label: p.name }) : null; };
  const numbers = (w, latest) => (w.seen?.rows?.length ? [h('dl', { class: 'facts' + (latest ? ' told' : '') }, w.seen.rows.map((r) => h('div', null, h('dt', null, r.label), h('dd', null, figure(r.type ?? 'number', r.value), countOf(r) || r.before != null ? h('small', null, ' ', [countOf(r), r.before != null ? `before: ${figure(r.type ?? 'number', r.before)}` : ''].filter(Boolean).join(', ')) : null), latest && meaning(project, r.id) ? h('small', { class: 'soft' }, meaning(project, r.id)) : null))), latest && together(project) ? h('p', { id: 'together' }, together(project)) : null] : h('p', { class: 'soft' }, 'No software, so no counters. You see it in how people work, and later in the books.'));
  const weekCard = (w, i) => {
    const ev = events[i], c = ev?.choices.find((x) => x.id === pl.choices[i]), names = (ids) => w.checks.filter((k) => ids.includes(k.id)).map((k) => k.name).join('; '), later = weeks.slice(i + 1), still = w.blocked?.filter((id) => later.some((x) => x.blocked?.includes(id))) ?? [];
    return h('section', { class: 'panel stack' }, h('div', { class: 'row apart' }, h('h2', null, `Week ${i + 1}`), w.blocked?.length ? h('span', { class: 'tag bad' }, 'Something went wrong') : h('span', { class: 'tag good' }, 'It ran')), ev ? h('div', { class: 'stack tight' }, h('h3', null, ev.title), c ? h('p', { class: 'soft' }, 'You chose: ' + c.text) : null, !c ? null : c.patch && w.kept === false ? (w.blocked?.length ? say('warn', h('p', null, 'You decided to change your program, but the old version was still the one running.')) : h('p', null, 'Your program already coped with it.')) : w.probe && w.probe !== 'handed' ? h('p', null, w.blocked?.length ? 'You changed your program, and it still did not get through this.' : 'It got through this change.') : h('p', null, c.result)) : null,
      w.probe ? say(w.probe === 'handed' ? 'good' : 'warn', h('p', { class: 'probe' }, h('strong', null, 'One request more was tried. '), 'This time the calendar gave neither the old name nor the new one. ', PROBE[w.probe], c?.alert && w.probe !== 'handed' ? ' You had promised an alarm.' : '')) : null, numbers(w, i === at - 1),
      w.harms.length ? say('bad', h('p', null, h('strong', null, `${plural(w.harms.length, 'mistake')} reached somebody.`)), h('ul', null, w.harms.slice(0, 5).map((x) => h('li', null, x.text))), w.harms.length > 5 ? h('p', null, `And ${w.harms.length - 5} more.`) : null) : null,
      w.blocked?.length ? h('p', null, 'Failed: ', names(w.blocked), '. ', i === WEEKS - 1 ? 'Be honest about it when you report, and say what you will do.' : !later.length ? [h('a', { href: `#client-${client.id}-build` }, 'Change your program'), ' before the next week.'] : still.length ? 'It failed again in a later week.' : 'It has not failed since.') : null, ev?.lesson ? h('p', { class: 'soft' }, ev.lesson) : null);
  };
  if (!pl.plan) return [h('h1', null, 'Before it goes live'), h('p', { class: 'lead' }, 'In four weeks the owner will ask whether it worked. Decide now how you will know, because afterwards it is too late.'), h('div', { class: 'cards' }, plans.map((p) => h('button', { type: 'button', class: 'card', id: 'plan-' + p.id, onclick: () => { pl.plan = p.id; save(); app.refresh(); } }, h('strong', null, p.name), h('small', null, p.about)))), HOLDS.has(a.solution) ? null : h('p', { class: 'soft' }, 'With this kind of solution you cannot leave some cases out, so think about how you will separate your effect from the season.')];

  const bar = h('div', { class: 'row', id: 'week-state', role: 'status' }), picked = pl.choices[at], choice = e?.choices.find((x) => x.id === picked), live = () => project.build?.live ?? project.build?.source, changed = choice?.patch && pl.promised?.week === at && pl.promised.source !== live();
  const run = async () => {
    const btn = document.getElementById('run-week'); btn.disabled = true; swap(bar, h('span', { class: 'busy' }), h('span', { id: 'week-count' }, 'The week is under way…'));
    try {
      const r = sol.build ? await app.lab.run({ client, surface: sol.surface, options: { mode: 'pilot', ...conditions(client, project, at) }, source: project.build.live ?? project.build.source }, { onCase: (m) => { const c = document.getElementById('week-count'); if (c && m.n % 5 === 0) c.textContent = `Case ${m.n} of ${m.of}`; } }) : plainWeek(client, world, eng, project, at);
      if (r.load) throw new Error('Your program did not load. ' + r.load.message);
      const w = finishWeek(client, eng, project, at, r); if (e && !sol.build) w.change = null; if (choice?.patch) w.kept = changed;
      save(); await app.refresh(); app.say(`Week ${at + 1} is over.`); document.getElementById('latest')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } catch (x) { swap(bar, x.code === 'no-python' ? addPython(app, { then: run }) : say('bad', h('p', null, x.message))); btn.disabled = false; }
  };
  const now = at < WEEKS ? h('section', { class: 'panel stack', id: 'now' }, h('h2', null, `Week ${at + 1} of ${WEEKS}`),
    e ? h('div', { class: 'stack' }, h('div', { class: 'turn' }, e.by ? face(e.by) : h('span'), h('div', null, h('h3', null, e.title), h('p', null, e.text))), picked ? h('div', { class: 'stack tight' }, h('p', { class: 'soft' }, 'You chose: ' + e.choices.find((x) => x.id === picked).text), choice.patch ? say('warn', h('p', null, h('strong', null, 'Now do it. '), changed ? 'A new version of your program is live. Run the week and see whether it holds.' : 'Your program does not change by itself. Open it, make the change, run the tests, and put the new version live. If you are sure it already copes, run the week and find out.')) : h('p', null, choice.result)) : h('div', { class: 'stack tight' }, h('strong', null, 'What do you do?'), h('div', { class: 'cards' }, e.choices.map((c) => h('button', { type: 'button', class: 'card', id: 'choice-' + c.id, onclick: () => { choose(client, eng, project, at, c.id); if (c.patch) pl.promised = { week: at, source: live() }; save(); app.refresh(); } }, c.text))))) : null,
    !e || picked ? h('div', { class: 'row' }, sol.build && choice?.patch && !changed ? h('a', { class: 'button', href: `#client-${client.id}-build` }, 'Open your program') : null, h('button', { type: 'button', id: 'run-week', class: sol.build && choice?.patch && !changed ? 'second' : '', onclick: run }, `Run week ${at + 1}`), sol.build && !choice?.patch ? h('a', { class: 'button second', href: `#client-${client.id}-build` }, 'Change your program first') : null) : null, bar) : null;
  return [h('h1', null, 'Four weeks live'), h('p', { class: 'soft' }, `${sol.name}. ${plans.find((p) => p.id === pl.plan)?.name ?? ''}.`), now,
    at >= WEEKS ? h('div', { class: 'row' }, h('button', { type: 'button', id: 'to-report', onclick: () => go('report') }, `Tell ${owner.name.split(' ')[0]} how it went`)) : null,
    [...weeks].map((w, i) => ({ w, i })).reverse().map(({ w, i }) => h('div', { id: i === at - 1 ? 'latest' : null }, weekCard(w, i)))];
}
