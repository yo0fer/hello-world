// Everything the learner could have found, now that it spoils nothing.
import { h, codeBlock } from '../dom.js';
import { debrief as reveal, truth, observed } from '../../engine/pilot.js';
import { mechanism, workedExample } from '../../engine/findings.js';
import { interviewReview } from '../../engine/interview.js';
import { allFacts, personOf } from '../../engine/engagement.js';
import { blankProposal, solution } from '../../engine/proposal.js';
import { COMPETENCIES } from '../../engine/competency.js';
import { money, num, pct, about } from '../../engine/format.js';
import { addsUp, fromTable, PER_MONTH } from '../../engine/reading.js';
import { figure } from '../../engine/explore.js';
import { stranger } from '../../engine/finals.js';
import { solutionFor } from '../../content.js';
import { bars } from '../charts.js';
import { say, tick } from '../parts.js';

/** Why a score is not a hundred. The low ones first, and open. */
function missing(shown) {
  const row = (e) => h('div', { class: 'stack tight' }, h('h4', null, `${COMPETENCIES.find((c) => c.id === e.c)?.name ?? e.c}: ${Math.round(100 * e.score)} of 100`), h('ul', null, e.why.map((x) => h('li', null, `${x.text} (${x.points} points)`)))), all = shown.filter((e) => e.why?.length).sort((a, b) => a.score - b.score), low = all.filter((e) => e.score < 0.7), rest = all.filter((e) => e.score >= 0.7);
  return all.length ? h('div', { class: 'stack', id: 'missing' }, low.length ? [h('h3', null, 'What is missing where it is grey'), low.map(row)] : null, rest.length ? h('details', null, h('summary', null, low.length ? 'And in the others' : 'What cost points'), h('div', { class: 'stack' }, rest.map(row))) : null) : null;
}

/** The way from the weeks to the true gain, and the way a consultant would have had to go. */
function sumOf(project, world, unit) {
  const a = addsUp(project), t = fromTable(project, world), line = (name, value, kind = '') => h('li', null, h('div', { class: kind, style: { 'grid-template-columns': 'minmax(0,1fr) auto' } }, h('span', null, name), h('strong', { class: 'num' }, money(value)))), yours = a.split ? a.split.came - a.split.anyway : 0;
  const gap = t?.value != null && Math.abs(a.four) > 1 ? Math.abs(t.value - a.four - a.once.reduce((s, x) => s + x.value, 0)) / Math.abs(a.four) : null;
  return h('details', { id: 'adds-up' }, h('summary', null, 'How the true gain adds up'), h('div', { class: 'stack' },
    a.split ? h('p', null, `${num(a.split.all)} ${unit} got your solution, and ${num(a.split.came)} came through. The simulator ran the same weeks a second time without it, and then ${num(a.split.anyway)} of the same people came through. So ${num(yours)} ${yours === 1 ? 'is' : 'are'} yours.`) : h('p', null, 'The simulator ran the same four weeks a second time, without your solution. This is the difference.'),
    h('ul', { class: 'lines' }, a.rows.map((r) => line(r.label, r.value)), line('Four weeks together', a.four), line(`One month, which is ${PER_MONTH.toFixed(2)} times four weeks`, a.monthly), a.once.map((r) => line(`${r.label}, not counted in the month`, r.value))),
    t ? h('p', null, h('strong', null, 'And from your table? '), t.text, t.value != null ? ` That makes ${about(t.value)} in four weeks. ${gap == null || gap <= 0.25 ? 'That is as close as a real pilot lets you get.' : 'The rest is chance: few people, and some of them worth much more than others. No real client could tell you, which is why a range is worth giving.'}` : '') : null));
}

export default async function debrief(ctx) {
  const { app, client, world, eng, project, save, go } = ctx, truths = reveal(client, eng), found = new Set(eng.review?.diagnosis.found ?? []), facts = allFacts(client), i = interviewReview(client, eng), t = truth(project), built = solution(project.agreed.solution);
  if (!eng.debriefed) { eng.debriefed = true; save(); }
  const better = built.build ? await solutionFor(client.id, built.surface, app.store) : null, shown = app.profile().entries.filter((e) => e.from === 'eng-' + client.id), open = truths.filter((x) => !eng.projects.some((p) => p.agreed && eng.findings.find((f) => f.id === p.proposal.finding)?.mechanism === x.mechanism));
  const again = () => { const f = eng.findings.find((x) => open.some((y) => y.mechanism === x.mechanism)); eng.projects.push({ id: 'p' + (eng.projects.length + 1), proposal: blankProposal(client, f), rounds: [] }); eng.current = eng.projects.length - 1; eng.stage = 'proposal'; save(); go(f ? 'proposal' : 'findings'); };
  const coaching = [i.open < 0.5 ? `${pct(i.open)} of your questions were open ones. Aim for two in three: they bring stories, and stories bring causes.` : `${pct(i.open)} of your questions were open ones. That is why people told you things.`, i.pitches ? `You offered a solution ${i.pitches === 1 ? 'once' : `${i.pitches} times`} before you understood the work. Everybody does it at first. Notice the urge, and ask one more question instead.` : null, i.watched ? 'You went to see the work. Many consultants never do.' : 'You did not go and watch anybody work. People leave out what has become normal to them. Next time, go and look.', i.people < i.of - 1 ? `You talked properly to ${i.people} of ${i.of} people. The one you skip often holds the missing piece.` : null, eng.hints ? `You used ${eng.hints === 1 ? 'one hint' : `${eng.hints} hints`}. Try the next client with fewer.` : null].filter(Boolean);
  const clue = (c) => { const f = facts.find((y) => y.id === c.id); return f ? h('div', { class: 'row high', style: { 'flex-wrap': 'nowrap' } }, tick(c.known), h('span', null, h('strong', null, personOf(client, f.person)?.name ?? 'You'), h('br'), h('small', null, f.note ?? f.say))) : null; };
  const clueList = (all) => { const missed = all.filter((c) => !c.known), knew = all.filter((c) => c.known); return [h('h3', null, missed.length ? 'What you did not hear' : 'You heard all of it'), missed.map(clue), knew.length ? h('details', null, h('summary', null, `What you did hear (${knew.length})`), h('div', { class: 'stack tight' }, knew.map(clue))) : null]; };
  const final = client.final ? stranger(client, world, eng, eng.projects[0]) : null, p = app.profile();
  if (final?.passed && !p.finals?.stranger) { (p.finals ??= {}).stranger = { client: client.id, name: client.name, at: app.now() }; app.saveProfile(); }
  return [h('h1', null, 'What was really going on'),
    final ? h('section', { class: 'panel stack', id: 'final' }, h('h2', null, final.passed ? 'You have passed your first final' : 'Your first final: not this time'), h('p', null, final.passed ? 'An unknown business, nobody to help you, and all five things right with one client.' : `${final.lines.filter((l) => l.ok).length} of 5 were right. All five have to be right with the same client. There are more strangers where this one came from.`), h('ul', { class: 'lines' }, final.lines.map((l) => h('li', null, h('div', { style: { 'grid-template-columns': 'auto minmax(0,1fr)' } }, tick(l.ok), h('span', null, h('strong', null, l.name), h('br'), h('small', null, l.detail))))))) : null,
    truths.map((x) => { const w = workedExample(world, x), mine = eng.findings.find((f) => f.mechanism === x.mechanism || (x.also ?? []).includes(f.mechanism)); return h('section', { class: 'panel stack' }, h('div', { class: 'row apart high' }, h('h2', { class: 'grow' }, x.title), found.has(x.id) ? h('span', { class: 'tag good' }, 'You found it') : h('span', { class: 'tag warn' }, 'You missed it')), h('p', null, x.debrief), x.rootCause ? h('p', null, h('strong', null, 'Underneath: '), x.rootCause) : null,
      h('div', { class: 'two' }, h('div', { class: 'stack tight' }, h('h3', null, 'What it cost them'), h('ul', { class: 'lines' }, w.parts.map((p) => h('li', null, h('div', { style: { 'grid-template-columns': 'minmax(0,1fr) auto' } }, h('span', null, p.label), h('strong', { class: 'num' }, figure(p.type, p.value)))))), h('p', null, `Multiplied together: about ${w.line}. Counted case by case in the simulator: ${w.range} a month.`), mine?.monthly ? h('p', { class: 'soft' }, `You said ${money(mine.monthly)}.`) : null),
        h('div', { class: 'stack tight' }, clueList(x.clues)))); }),
    h('section', { class: 'panel stack' }, h('h2', null, 'How your work did'), bars([{ label: 'True gain a month', value: t.monthly }, { label: 'What you reported', value: project.report?.monthly ?? 0, quiet: true }, { label: 'What they pay a month', value: project.agreed.monthly, quiet: true }], { type: 'money', noun: '' }), t.once > 100 ? h('p', null, `On top of that, about ${about(t.once)} of old money came in once.`) : null, h('p', { class: 'soft' }, 'The simulator ran the same customers twice, with your solution and without it. No real client can do that, which is why comparison groups matter.'), sumOf(project, world, observed(project).unit || 'cases')),
    h('section', { class: 'stack' }, h('h2', null, 'How you worked'), coaching.map((l) => h('p', null, l))),
    shown.length ? h('section', { class: 'panel stack' }, h('h2', null, 'What you showed'), bars(shown.map((e) => ({ label: COMPETENCIES.find((c) => c.id === e.c)?.name ?? e.c, value: e.score, quiet: e.score < 0.7 })), { type: 'percent', noun: '' }), h('p', { class: 'soft' }, 'Grey means not there yet. Showing something well on two different clients makes you competent. Doing it with a real one as well makes you professional.'), missing(shown)) : null,
    better ? h('details', { class: 'panel' }, h('summary', null, 'How an experienced builder did it'), h('p', { class: 'soft' }, 'One good way, not the only one. Look for what it checks before it acts, and what it leaves to a person.'), codeBlock(better)) : null,
    say('', h('p', null, h('strong', null, 'This was practice. '), 'Your portfolio marks it as simulated. To use what you learned in an application, do it once with somebody real.')),
    h('div', { class: 'row' }, h('a', { class: 'button', href: '#case-' + client.id }, 'Open your case study'), open.length ? h('button', { type: 'button', class: 'second', id: 'again', onclick: again }, 'Fix something else for them') : null, client.made ? h('a', { class: 'button second', href: '#client-new' }, 'Make another client') : null, h('button', { type: 'button', class: 'plain', onclick: async () => { if (await app.confirm('Start this client again?', 'Your work here, and the scores from it, will be deleted. Other clients stay as they are.', 'Delete and start again')) { const p = app.profile(); p.entries = p.entries.filter((e) => e.from !== 'eng-' + client.id); app.saveProfile(); app.store.remove('eng-' + client.id); delete app.memory[client.id]; app.go('client-' + client.id); } } }, 'Start again from day one'))];
}
