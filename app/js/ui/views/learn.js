// Everything there is to do, in five stages.
import { h } from '../dom.js';
import { STAGES, linkTo, ROUTE } from '../../../content/lessons/index.js';
import { done, nextItem } from '../../progress.js';
import { tick } from '../parts.js';

export default function learn(app, parts) {
  const next = nextItem(app), at = parts[0], total = ROUTE.length, finished = ROUTE.filter((k) => done(app, k)).length;
  if (at) requestAnimationFrame(() => document.getElementById('stage-' + at)?.scrollIntoView({ block: 'start' }));
  const row = (i) => {
    const ok = done(app, i.key), now = next?.key === i.key;
    return h('li', null, h('a', { href: linkTo(i), class: now ? 'now' : null, 'aria-current': now ? 'step' : null }, tick(ok), h('span', null, h('strong', null, i.title), h('br'), h('small', null, i.about)), h('span', { class: 'row', style: { 'justify-content': 'flex-end' } }, now ? h('span', { class: 'tag warn' }, 'Next') : null, i.kind === 'lesson' ? h('span', { class: 'soft num' }, `${i.minutes} min`) : i.kind === 'client' || i.kind === 'final' ? h('span', { class: 'tag sim' }, 'Simulated') : h('span', { class: 'tag real' }, 'Real'))));
  };
  return h('div', { class: 'band' }, h('div', { class: 'in stack loose' },
    h('header', { class: 'stack' }, h('h1', null, 'Your route'), h('p', { class: 'lead' }, 'Read a little, then do it. The stages overlap on purpose: you start looking for a real project while you are still learning to build.'), h('p', { class: 'soft' }, `${finished} of ${total} done. The one marked Next is where the route would take you now, but every door is open.`),
      h('div', { class: 'meter', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(finished), 'aria-label': 'Progress along the route', style: { 'max-width': '520px' } }, h('i', { style: { width: (finished / total) * 100 + '%' } }))),
    STAGES.map((s) => h('section', { class: 'stack', id: 'stage-' + s.id }, h('div', { class: 'row apart high' }, h('div', { class: 'grow stack tight' }, h('h2', null, s.name), h('p', null, s.about)), h('span', { class: 'soft' }, s.when)), h('ul', { class: 'lines panel route' }, s.items.map(row))))));
}
