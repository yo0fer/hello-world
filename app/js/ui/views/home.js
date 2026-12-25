import { h } from '../dom.js';
import { street } from '../street.js';
import { streetIndex } from '../../content.js';
import { nextStep, engagement, competencies, realProjects, finished, done, nextItem } from '../../progress.js';
import { STAGES } from '../../../content/lessons/index.js';
import { levelMark } from '../parts.js';

const state = (e) => (!e ? 'Not visited yet' : e.stage === 'done' ? 'Finished' : { discovery: 'Finding out', proposal: 'Proposal', build: 'Building', pilot: 'Live pilot', report: 'Reporting' }[e.stage] ?? 'In progress');

export default async function home(app) {
  const shops = await streetIndex(app.store), next = nextStep(app, shops), real = realProjects(app), realNext = nextItem(app, (i) => i.kind === 'real');
  const drawn = street(shops.map((c) => { const e = engagement(app, c.id); return { look: c.look, sign: c.look.sign ?? c.short, lit: !!e }; }), { min: innerWidth });
  const strip = h('div', { class: 'strip', style: { width: drawn.width + 'px' } }, drawn.svg, shops.map((c, i) => h('a', { class: 'plot', href: '#client-' + c.id, style: { left: drawn.at(i) + 'px' }, 'aria-label': `${c.name}, ${c.industry}, difficulty ${c.tier} of 4. ${state(engagement(app, c.id))}` }, h('span', { class: 'plate' }, c.short, h('small', null, state(engagement(app, c.id)))))));
  const scroll = h('div', { class: 'scroll', tabindex: '-1' }, strip), active = shops.findIndex((c) => { const e = engagement(app, c.id); return e && e.stage !== 'done'; });
  requestAnimationFrame(() => { scroll.scrollLeft = Math.max(0, drawn.at(Math.max(0, active)) - Math.max(40, (scroll.clientWidth - drawn.w) / 2)); });
  let width = innerWidth; const grow = () => { if (innerWidth > width + 60) { width = innerWidth; app.refresh(); } };
  addEventListener('resize', grow); app.leave = () => removeEventListener('resize', grow);

  const lessons = STAGES.map((s) => ({ s, n: s.items.filter((i) => done(app, i.key)).length })), skills = competencies(app), shown = skills.filter((c) => c.count);
  return h('div', null,
    h('div', { class: 'gantry' }, h('div', { class: 'in signs' },
      h('section', { class: 'guide' }, h('h1', null, next.title), h('p', { class: 'lead' }, next.text), h('a', { class: 'button', href: next.href }, next.button)),
      h('section', { class: 'guide blue' }, h('h2', null, 'Real work'), h('p', null, real.some(finished) ? `${real.filter(finished).length === 1 ? 'One real result' : `${real.filter(finished).length} real results`} recorded. This is what the application asks about.` : real.length ? 'Your first real project is under way. Finish it, then measure it.' : 'The application asks for one real problem you solved. Start looking in week 3.'), h('a', { class: 'button', href: '#ready' }, realNext && real.length ? 'Continue' : 'See the plan')),
    ), h('div', { class: 'posts' })),
    h('nav', { class: 'street', 'aria-label': 'Clients' }, scroll),
    h('div', { class: 'band' }, h('div', { class: 'in stack loose' },
      h('div', { class: 'row apart high' }, h('p', { class: 'grow' }, h('span', { class: 'tag sim' }, 'Simulated'), ' ', 'Every business on this street is made up. The people, records and money are practice. What you learn is not.'), h('a', { class: 'button second', href: '#client-new' }, 'Make a new client')),
      h('div', { class: 'two' },
        h('section', { class: 'panel stack' }, h('h2', null, 'Your route'), h('ul', { class: 'lines' }, lessons.map(({ s, n }) => h('li', null, h('a', { href: '#learn-' + s.id }, levelMark(n / s.items.length), h('span', null, h('strong', null, s.name), h('br'), h('small', null, s.when)), h('span', { class: 'soft num' }, `${n} of ${s.items.length}`))))), h('a', { href: '#learn' }, 'See every lesson and client')),
        h('section', { class: 'panel stack' }, h('h2', null, 'What you have shown'), shown.length ? h('ul', { class: 'lines' }, [...shown].sort((a, b) => b.level - a.level || b.average - a.average).slice(0, 6).map((c) => h('li', null, h('div', null, levelMark(c.level / 4), h('span', null, h('strong', null, c.name), h('br'), h('small', null, c.levelName)), c.real ? h('span', { class: 'tag real' }, 'Real') : h('span', { class: 'soft' }, 'Simulated'))))) : h('p', null, 'Nothing yet. Skills appear here when you have demonstrated them, not when you have read about them. Your first client will show several at once.'), h('a', { href: '#portfolio' }, 'Open your portfolio'))),
    )));
}
