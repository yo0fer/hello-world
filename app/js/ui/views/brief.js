import { h, md } from '../dom.js';
import { portrait } from '../street.js';
import { personOf } from '../../engine/engagement.js';
import { say } from '../parts.js';

export default function brief({ client, eng, go }) {
  const b = client.brief, from = personOf(client, b.from), facts = [['In business since', b.since], ['Size', b.people], ['Sales', b.sales], ['Budget', b.budget], ['Wants an answer within', `${b.weeks} weeks`]].filter(([, v]) => v);
  return [
    h('h1', null, client.name), h('p', { class: 'lead' }, b.about),
    h('article', { class: 'paper stack' }, h('div', { class: 'row' }, h('div', { style: { width: '64px' } }, portrait(from.look, { mood: 6, ground: client.look.accent, label: from.name })), h('div', null, h('strong', null, from.name), h('br'), h('small', null, `${from.role}, asking for your help`))), md(b.ask, { breaks: true })),
    h('dl', { class: 'facts' }, facts.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))),
    client.made ? say('', h('p', null, client.final ? h('strong', null, 'This is your first final. ') : null, client.final ? 'There are no hints, and your mentor stays silent until it is over.' : 'Nobody has met this client before you, so there are no hints.', ' A review tells you how well something is shown. It does not tell you whether it is the right problem.')) : client.tier <= 1 ? say('', h('p', null, h('strong', null, 'How to start. '), 'The owner has told you what they think is wrong. Treat it as a clue, not as the answer. Talk to at least three people, watch some of the work, and check what they say against the records. Write down a finding when two different kinds of evidence agree.')) : client.tier === 2 ? say('', h('p', null, 'You know the way by now: people, work, records, then a finding you can defend. The mentor will say less this time.')) : say('', h('p', null, 'Nobody will tell you here whether you have found the right problem. Decide for yourself when you know enough.')),
    h('div', { class: 'row' }, h('button', { type: 'button', onclick: () => go('people') }, Object.values(eng.people).some((p) => p.asked) ? 'Go back to the people' : 'Meet the people'), h('button', { type: 'button', class: 'second', onclick: () => go('records') }, 'Look at the records')),
    h('section', { class: 'stack' }, h('h2', null, 'Who is who'), h('ul', { class: 'lines' }, client.people.map((p) => h('li', null, h('div', { style: { 'grid-template-columns': '46px minmax(0,1fr) auto' } }, h('span', null, portrait(p.look, { mood: 5, ground: client.look.accent })), h('span', null, h('strong', null, p.name), h('br'), h('small', null, p.role)), h('span', { class: 'soft' }, p.years ? `${p.years} ${p.years === 1 ? 'year' : 'years'} here` : '')))))),
    h('section', { class: 'stack' }, h('h2', null, 'What they run on'), h('div', { class: 'wide' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'System'), h('th', null, 'Used for'), h('th', null, 'By'))), h('tbody', null, client.systems.map((s) => h('tr', null, h('td', null, h('strong', null, s.name)), h('td', null, s.what), h('td', null, s.who))))))),
  ];
}
