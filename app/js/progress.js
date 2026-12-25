// Where the learner is, and what is worth doing next.
import { ROUTE, item, linkTo } from '../content/lessons/index.js';
import { profile as skills } from './engine/competency.js';
import { realResult } from './engine/portfolio.js';

export const engagement = (app, id) => app.store.get('eng-' + id);
export const stateOf = (e) => (!e ? 'Not visited yet' : e.stage === 'done' ? 'Finished' : { discovery: 'Finding out', proposal: 'Proposal', build: 'Building', pilot: 'Live pilot', report: 'Reporting' }[e.stage] ?? 'In progress');
export const realProjects = (app) => app.store.ids('real-').map((id) => app.store.get(id)).filter(Boolean).sort((a, b) => (a.made < b.made ? -1 : 1));
export const finished = realResult;

export function done(app, key) {
  const [kind, id] = key.includes(':') ? key.split(':') : ['lesson', key], p = app.profile();
  if (kind === 'lesson') return !!p.lessons[id]?.done;
  if (kind === 'client') return engagement(app, id)?.stage === 'done';
  if (kind === 'final') return !!p.finals?.[id];
  if (id === 'project') return realProjects(app).some(finished);
  if (id === 'workshop') return !!p.application.workshops?.length;
  return !!p.application.sent;
}
export const nextItem = (app, want = () => true) => { const key = ROUTE.find((k) => want(item(k)) && !done(app, k)); return key ? item(key) : null; };

/** The words for the big sign over the street. */
export function nextStep(app, clients) {
  const active = clients.map((c) => ({ c, e: engagement(app, c.id) })).filter((x) => x.e && x.e.stage !== 'done').sort((a, b) => ((a.e.savedAt ?? '') < (b.e.savedAt ?? '') ? 1 : -1))[0];
  const next = nextItem(app, (i) => i.kind !== 'real');
  if (active && (!next || next.kind === 'client' || active.e.stage !== 'discovery')) {
    const { c, e } = active, met = Object.values(e.people).filter((p) => p.asked).length, project = e.projects.at(-1);
    const at = { build: [`Build the solution for ${c.name}`, 'They said yes. Now make it work, and prove it before a customer sees it.', 'build', 'Open the workshop'], pilot: [`Week ${(project?.pilot?.weeks?.filter(Boolean).length ?? 0) + 1} of 4 at ${c.name}`, 'It is live. Expect the unexpected.', 'pilot', 'Go to the pilot'], report: [`Tell ${c.name} what it was worth`, 'Four weeks are over, and the owner wants to know whether it worked.', 'report', 'Write the results'], proposal: [`Put your proposal to ${c.name}`, 'Answer the owner’s worries before they have to ask.', 'proposal', 'Open the proposal'] }[e.stage];
    if (at) return { title: at[0], text: at[1], href: `#client-${c.id}-${at[2]}`, button: at[3] };
    if (e.findings.length) return { title: `Finish your findings for ${c.name}`, text: `${e.findings.length === 1 ? 'One finding' : `${e.findings.length} findings`} so far. Check the evidence before you talk to the owner.`, href: `#client-${c.id}-findings`, button: 'Continue' };
    return { title: `Find out what is going on at ${c.name}`, text: met ? `You have talked to ${met} of ${c.people} people. Compare what they say with what the records show.` : 'You have read the brief. Now go and meet the people.', href: `#client-${c.id}-${met ? 'people' : ''}`.replace(/-$/, ''), button: 'Continue' };
  }
  if (!next) return { title: 'You have finished the route', text: 'Make a new client to practice on, or spend the time on real ones.', href: '#ready', button: 'Go to real work' };
  const first = !Object.keys(app.profile().lessons).length && !active;
  if (next.kind === 'client') return { title: `Walk into ${clients.find((c) => c.id === next.id)?.name ?? next.title}`, text: next.about, href: linkTo(next), button: 'Read the brief' };
  if (next.kind === 'final') return { title: 'Take the first final', text: next.about, href: linkTo(next), button: 'Make a client' };
  return first ? { title: 'Learn to fix small businesses, one shop at a time', text: 'Six shops on this street have a problem. Nobody will hand it to you. Start with a twelve-minute lesson, then walk into the first one.', href: linkTo(next), button: 'Start here' }
    : { title: next.title, text: `${next.about} About ${next.minutes} minutes.`, href: linkTo(next), button: 'Open the lesson' };
}
export const competencies = (app) => skills(app.profile().entries);
/** Replace what one source has shown, so repeating an engagement never counts twice. */
export function record(app, source, entries) { const p = app.profile(); p.entries = [...p.entries.filter((e) => e.from !== source), ...entries.map((e) => ({ ...e, from: source, at: app.now() }))]; app.saveProfile(); }
