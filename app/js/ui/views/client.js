// One client, from the first letter to the debrief. This file draws the frame; each stop on the way has its own file.
import { h } from '../dom.js';
import { shop } from '../street.js';
import { openClient, streetIndex } from '../../content.js';
import { newEngagement } from '../../engine/engagement.js';
import { solution } from '../../engine/proposal.js';
import { WEEKS } from '../../engine/pilot.js';
import { simTag, stars } from '../parts.js';
import { askMentor } from '../mentor.js';

export const STOPS = [['brief', 'Brief'], ['people', 'People'], ['records', 'Records'], ['findings', 'Findings'], ['proposal', 'Proposal'], ['build', 'Build'], ['pilot', 'Pilot'], ['report', 'Results'], ['debrief', 'Debrief']];
const FILES = { brief: './brief.js', people: './people.js', records: './records.js', findings: './findings.js', proposal: './proposal.js', build: './build.js', pilot: './pilot.js', report: './report.js', debrief: './debrief.js' };

/** What is open, what is finished. Looking around is always allowed. Later stops open when there is something to do there. */
export function route(eng, project) {
  const met = Object.values(eng.people).filter((p) => p.asked).length, a = project?.agreed, build = a && solution(a.solution).build, weeks = project?.pilot?.weeks?.filter(Boolean).length ?? 0;
  const s = {
    brief: { open: true, done: true }, people: { open: true, done: met >= 3 }, records: { open: true, done: eng.pins.some((p) => p.spec || p.doc) },
    findings: { open: true, done: eng.diagnosis.attempts > 0 }, proposal: { open: eng.diagnosis.attempts > 0, done: !!a, why: 'Opens once you have had a finding reviewed.' },
    build: { open: !!build, done: !!project?.build?.accepted, why: a && !build ? 'This solution needs no software.' : 'Opens once the owner has agreed.' }, pilot: { open: !!a && (!build || !!project.build?.accepted), done: weeks >= WEEKS, why: 'Opens once your solution has passed its acceptance test.' },
    report: { open: weeks >= WEEKS, done: !!project?.report?.judged, why: 'Opens after four weeks live.' }, debrief: { open: eng.stage === 'done', done: eng.stage === 'done' && !!eng.debriefed, why: 'Opens after your report.' },
  };
  if (eng.stage === 'done') for (const k of ['people', 'records', 'findings']) s[k].done = true;
  return s;
}

export default async function view(app, parts) {
  const [id, want = 'brief'] = parts;
  if (id === 'new') return (await import('./make.js')).default(app, parts.slice(1));
  if (!(await streetIndex(app.store)).some((c) => c.id === id)) return h('div', { class: 'band' }, h('div', { class: 'in stack' }, h('h1', null, 'This client is not here'), h('p', null, 'It may have been deleted, or it was made in another browser.'), h('div', null, h('a', { class: 'button', href: '#home' }, 'Back to the street'))));
  const { client, world } = await openClient(id, app.store), key = 'eng-' + id;
  let eng = app.store.get(key); if (!eng) { eng = newEngagement(client, { at: app.now() }); app.store.put(key, eng); }
  const project = eng.projects[eng.current ?? eng.projects.length - 1] ?? null, stops = route(eng, project), stop = stops[want]?.open ? want : 'brief';
  const ctx = { app, client, world, eng, project, stop, stops, save: () => app.store.put(key, eng), go: (to) => app.go(`client-${id}${to === 'brief' ? '' : '-' + to}`) };
  const body = await (await import(FILES[stop])).default(ctx), at = STOPS.findIndex(([k]) => k === stop);
  const side = h('aside', { class: 'side stack' },
    shop(client.look, { sign: client.look.sign ?? client.short, lit: true, label: `${client.name}, a storefront` }),
    h('div', { class: 'about stack tight' }, h('strong', null, client.name), h('span', { class: 'soft' }, `${client.industry}, ${client.place}`), h('span', { class: 'row' }, simTag(), client.final ? h('span', { class: 'tag warn' }, 'Your final') : null), client.final ? null : stars(client.tier), h('span', { class: 'soft' }, `Day ${eng.day + 1}, ${(eng.minutes / 60).toFixed(1)} hours used`)),
    h('button', { type: 'button', class: 'second small', id: 'mentor', onclick: () => askMentor(ctx) }, h('span', { class: 'room-wide' }, 'Ask your mentor'), h('span', { class: 'room-narrow' }, 'Mentor')),
    h('nav', { 'aria-label': `${client.name}, steps` }, h('ul', { class: 'stops' }, STOPS.map(([k, name]) => { const s = stops[k], cls = k === stop ? 'now' : s.done ? 'done' : ''; return h('li', { class: cls }, s.open ? h('a', { href: `#client-${id}${k === 'brief' ? '' : '-' + k}`, 'aria-current': k === stop ? 'step' : null }, h('i'), name) : h('span', { title: s.why }, h('i'), name)); }))));
  requestAnimationFrame(() => { const list = side.querySelector('.stops'), now = list?.children[at]; if (now && list.scrollWidth > list.clientWidth) list.scrollLeft = now.offsetLeft - list.clientWidth / 2 + now.offsetWidth / 2; });
  return h('div', { class: 'band' }, h('div', { class: 'in room' }, side, h('div', { class: 'stack loose' }, body)));
}
