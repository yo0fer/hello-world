// One lesson: a little reading, then something to do, over and over.
import { h, md, inline } from '../dom.js';
import { item, linkTo, ROUTE, ITEMS } from '../../../content/lessons/index.js';
import { EXERCISES, COUNTED } from '../exercises.js';
import { done, nextItem, record } from '../../progress.js';
import { COMPETENCIES } from '../../engine/competency.js';
import { say, tick } from '../parts.js';
import { addPython } from '../python.js';

export const load = (id) => import(`../../../content/lessons/${id}.js`).then((m) => m.default);
const skill = (id) => COMPETENCIES.find((c) => c.id === id)?.name;

export default async function lesson(app, parts) {
  const id = parts.join('-'), i = item(id);
  if (!i || i.kind !== 'lesson') { app.go('learn'); return h('div'); }
  const x = await load(id), key = 'lesson-' + id, saved = app.store.get(key) ?? { v: 1, work: {} }, p = app.profile();
  const counted = x.body.filter((b) => COUNTED.has(b.type) && !b.optional), state = (b) => (saved.work[b.id] ??= {}), left = () => counted.filter((b) => !saved.work[b.id]?.done);
  const save = () => app.store.put(key, saved);
  const finish = (skipped = false) => {
    const score = skipped ? null : counted.reduce((s, b) => s + (saved.work[b.id].score ?? 1), 0) / Math.max(1, counted.length);
    p.lessons[id] = { done: app.now(), ...(skipped ? { skipped: true } : { score }) }; app.saveProfile();
    if (!skipped) record(app, 'lesson:' + id, x.competencies.map((c) => ({ c, score, tier: 1, real: false, what: `Lesson: ${i.title}` })));
  };
  const env = (b) => ({ app, lesson: id, save: () => save(), refresh: () => app.refresh(), work: (other) => saved.work[other] ?? {}, block: (other) => x.body.find((o) => o.id === other), done(s, score) { s.done = true; s.score = score; save(); if (!left().length && (!p.lessons[id]?.done || p.lessons[id].skipped)) { finish(); app.say('Lesson finished.'); } } });

  const body = x.body.map((b) => (typeof b === 'string' ? md(b) : EXERCISES[b.type](b, state(b), env(b))));
  const over = p.lessons[id]?.done, next = nextItem(app, (n) => n.key !== id), here = ROUTE.indexOf(id), before = ROUTE.slice(0, here).reverse().map(item).find((n) => n.kind === 'lesson');
  const end = h('section', { class: 'panel stack', id: 'end' }, over && !p.lessons[id].skipped ? [
    h('h2', null, 'You can now'), h('ul', null, x.outcomes.map((o) => h('li', null, inline(o)))),
    h('p', null, 'Skills this counted towards: ', x.competencies.map(skill).join(', '), '. ', h('a', { href: '#portfolio' }, 'See your progress')),
    next ? h('div', { class: 'row' }, h('a', { class: 'button', href: linkTo(next) }, next.kind === 'lesson' ? `Next: ${next.title}` : next.title)) : null,
  ] : [h('h2', null, left().length === 1 ? 'One exercise left' : `${left().length} exercises left`), h('p', null, 'The lesson is finished when you have done them all. Your answers are saved as you go.'),
    h('ul', null, left().map((b) => h('li', null, h('a', { href: `#lesson-${id}`, onclick: (e) => { e.preventDefault(); document.getElementById('x-' + b.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, b.title ?? b.ask.replace(/\*\*/g, '').split(/(?<=[.?!]) /)[0])))),
    h('div', { class: 'row' }, over ? h('span', { class: 'soft' }, 'You skipped this one earlier.') : h('button', { type: 'button', class: 'plain', onclick: async () => { if (await app.confirm('Skip this lesson?', 'It will be ticked off, but it will not count towards your skills. You can come back whenever you like.', 'Skip it')) { finish(true); const n = nextItem(app); app.go(n ? linkTo(n).slice(1) : 'learn'); } } }, 'I know this already')), ]);

  const page = h('div', { class: 'band' }, h('article', { class: 'in lesson' },
    h('header', { class: 'stack' }, h('nav', { 'aria-label': 'Where this is' }, h('a', { href: '#learn-' + ITEMS.find((n) => n.key === id).stage }, 'Lessons')), h('h1', null, i.title), h('p', { class: 'lead' }, inline(x.why)), h('div', { class: 'row' }, over ? h('span', { class: 'row' }, tick(true), p.lessons[id].skipped ? 'Skipped' : 'Finished') : null, h('span', { class: 'soft' }, `About ${i.minutes} minutes, ${counted.length} exercises`))),
    body, end, x.sources?.length ? h('details', null, h('summary', null, 'Where this comes from'), h('ul', null, x.sources.map((s) => h('li', null, inline(s))))) : null,
    before ? h('p', null, h('a', { href: linkTo(before) }, `Back to: ${before.title}`)) : null));

  // Python is loaded ahead of time. Where the page comes without it, the first program says how to add it.
  const programs = x.body.filter((b) => b.type === 'lab' && !b.script), first = programs.find((b) => !saved.work[b.id]?.done) ?? programs[0];
  const tell = () => { const at = page.querySelector(`#x-${first.id} .labout`); if (at && !at.querySelector('.addpython')) at.prepend(addPython(app, { id: first.id + '-python' })); };
  if (first && app.lab.missing) tell(); else if (first) setTimeout(async () => { if (!(await app.lab.warm())) tell(); }, 600);
  return page;
}
