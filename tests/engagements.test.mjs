// Whole engagements, played from the first question to the last document, with real Python in the middle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clients, clone } from './helpers.mjs';
import { investigate, offer, negotiate, deliver, report, sealedSolution } from './play.mjs';
import { startPython } from '../lab/python-host.mjs';
import { solution, present } from '../app/js/engine/proposal.js';
import { createSession, runSession } from '../app/js/engine/runner.js';
import { truth, observed, WEEKS } from '../app/js/engine/pilot.js';
import { addsUp, countOf, fromTable, meaning, together } from '../app/js/engine/reading.js';
import { gather, caseStudy, proposalDocument, handbook, slides, architecture, toMarkdown, asText, withText } from '../app/js/engine/portfolio.js';
import { advice, situation } from '../app/js/engine/mentor.js';
import { allFacts, knows } from '../app/js/engine/engagement.js';
import { BUILDS } from '../app/content/builds.js';

/** Weekly numbers whose name says everything. */
const PLAIN = new Set(['Questions asked', 'Requests handled', 'Messages handled']);
const LIMIT = 230_000, bytes = (x) => Buffer.byteLength(JSON.stringify(x)), JUNK = /undefined|\bNaN\b|\[object|Infinity|\bnull\b/;
const papers = (g, project) => { const ctx = { ...g, project }, a = project.agreed, s = a && solution(a.solution), drawing = s?.build && project.build ? architecture(s.surface, project.build.source, { reference: createSession(g.client, g.world, s.surface, { mode: 'dev' }).reference(), approval: a.approval }) : null; return { story: caseStudy(ctx, { drawing }), offer: proposalDocument(ctx, { by: 'A Learner', date: '2026-10-08' }), how: handbook(ctx, { drawing }), deck: slides(ctx, { by: 'A Learner', drawing }) }; };
/** Words that would tell the learner what they have not found out for themselves. */
const secrets = (g) => [...g.client.truths.flatMap((t) => [t.title, t.rootCause, t.debrief, ...t.hints]), ...allFacts(g.client).filter((f) => !knows(g.eng, f.id)).flatMap((f) => [f.note, f.say])].filter((x) => typeof x === 'string' && x.length > 24);

for (const [n, base] of clients.entries()) test(`client ${n + 1}: an engagement can be won, built, run and written up`, { concurrency: true }, async (t) => {
  const python = await startPython(); t.after(() => python.stop());
  for (const [i, wrong] of base.truths.entries()) {
    const g = investigate(clone(base), wrong.id), where = `client ${n + 1}, problem ${i + 1}`;
    assert.equal(g.eng.diagnosis.results.each[0].truth, wrong.id, `${where}: careful work is recognized`);
    const quiet = [JSON.stringify(advice({ ...g })), situation({ ...g })].join('\n'); for (const s of secrets(g)) assert.ok(!quiet.includes(s), `${where}: the mentor gives something away`);
    const project = offer(g), yes = negotiate(g, project); assert.ok(yes, `${where}: a good offer is accepted`); assert.ok(project.rounds.length <= (g.client.negotiation.rounds ?? 5));
    const s = solution(yes.solution), source = s.build ? sealedSolution(g.client.id, s.surface) : null; if (s.build) assert.ok(source, `${where}: there is a worked solution`);
    assert.equal(gather({ ...g, project }).stage, 'building'); assert.ok(!/ran for/.test(toMarkdown(papers(g, project).story)), `${where}: nothing is called live before it is`);
    await deliver(g, project, { python, source }); assert.equal(project.pilot.weeks.filter(Boolean).length, WEEKS);
    if (s.build) { assert.ok(project.build.accepted, `${where}: the worked solution is accepted`); assert.ok(project.build.accepted.score >= 80); }
    const true_ = truth(project); assert.ok(true_.monthly > project.agreed.monthly, `${where}: doing it well pays for itself`);
    const { judged, entries } = report(g, project); assert.ok(judged.score >= 0.8, `${where}: an honest report scores ${judged.score}`); assert.ok(entries.length >= 8 && entries.every((e) => !e.real), `${where}: practice never counts as real`);
    // what the learner is told about the numbers: nothing left out, and nothing that is not meant for people
    const sum_ = addsUp(project), near = (a, b) => Math.abs(a - b) < 2, words = []; assert.ok(near(sum_.rows.reduce((n, r) => n + r.value, 0), true_.fourWeeks), `${where}: the lines of the true gain do not add up`); assert.ok(near(sum_.once.reduce((n, r) => n + r.value, 0), true_.once), `${where}: money that comes once`);
    if (sum_.split) assert.ok(sum_.split.anyway <= sum_.split.came && sum_.split.came <= sum_.split.all, `${where}: ${JSON.stringify(sum_.split)}`);
    for (const r of observed(project).rows) { if (s.build) { assert.ok(meaning(project, r.id) || PLAIN.has(r.label), `${where}: nobody explains “${r.label}”`); words.push(meaning(project, r.id)); } if (r.type === 'percent') { assert.ok(r.of > 0 && r.n <= r.of, `${where}: a share without the people behind it`); words.push(countOf(r)); } }
    const read = fromTable(project, g.world); if (read) words.push(read.text); if (observed(project).rows.some((r) => r.type === 'percent')) assert.match(together(project), /all 4 weeks: \d+%/);
    for (const e of entries) { const lost = (e.why ?? []).reduce((n, x) => n + x.points, 0); assert.ok(e.score > 0.95 || e.why?.length, `${where}: ${e.c} has ${e.score}, and nobody says why`); assert.ok(Math.abs(100 * (1 - e.score) - lost) < 14, `${where}: ${e.c}: ${lost} points explained, ${100 * (1 - e.score)} lost`); words.push(...(e.why ?? []).map((x) => x.text)); }
    words.push(together(project)); for (const x of words) assert.ok(!JUNK.test(x), `${where}: ${x}`);
    assert.ok(bytes(g.eng) < LIMIT, `${where}: the record has ${bytes(g.eng)} bytes`);
    const d = papers(g, project); assert.equal(gather({ ...g, project }).stage, 'done');
    for (const [name, doc] of Object.entries({ story: d.story, offer: d.offer, how: d.how })) { const text = toMarkdown(doc); assert.equal(doc.blocks[0].t, 'note', `${where}: ${name} begins with the practice note`); assert.match(text, /\*\*Practice\.\*\*/); assert.ok(!JUNK.test(text), `${where}: ${name}: ${text.match(/.{0,40}(undefined|\bNaN\b|\[object|Infinity|\bnull\b).{0,40}/)?.[0]}`); assert.ok(text.length > 600, `${where}: ${name} is too thin`); }
    const spoken = d.deck.map((x) => [x.title, toMarkdown({ title: x.title, blocks: x.blocks })].join('\n')).join('\n'); assert.ok(d.deck.length >= 6 && !JUNK.test(spoken), `${where}: slides: ${spoken.match(/.{0,40}(undefined|\bNaN\b|\[object|Infinity|\bnull\b).{0,40}/)?.[0]}`); assert.ok(d.deck.every((x) => x.kind === 'sim'), `${where}: every slide is marked as practice`);
    const changed = withText(d.story, asText(d.story).replace(/\*\*Practice\.\*\*[^\n]*/g, '') + '\n\nAnd one more thing.'); assert.equal(changed.blocks[0].t, 'note', `${where}: the practice note cannot be edited away`); assert.match(toMarkdown(changed), /one more thing/);
  }
});

test('the first version of every program is not good enough, and doing nothing is worth nothing', async (t) => {
  const python = await startPython(); t.after(() => python.stop());
  for (const base of clients) for (const surface of Object.keys(base.surfaces)) {
    const g = investigate(clone(base)), s = createSession(g.client, g.world, surface, { mode: 'accept' }), load = await python.load(BUILDS[surface].starter, s.entry); assert.ok(!load.error, `${surface}: the starter loads`);
    const r = await runSession(s, python); assert.equal(r.grade.passed, false, `${surface}: the starter must not pass`);
    const idle = createSession(g.client, g.world, surface, { mode: 'pilot', week: 0 }); await python.load(`async def ${idle.entry}(*args):\n    return None\n`, idle.entry); const quiet = await runSession(idle, python); assert.ok(quiet.effect.benefit <= 1, `${surface}: a program that does nothing earned ${quiet.effect.benefit}`); assert.equal(quiet.grade.passed, false);
  }
});

test('an owner who is asked for too much says no, and the record says so', () => {
  for (const base of clients) {
    const g = investigate(clone(base)), project = offer(g), n = g.client.negotiation; Object.assign(project.proposal, { price: n.budget.setup * 10, monthly: n.budget.monthly * 10, scope: [], safeguards: [], exit: false, champion: null, message: '' });
    for (let i = 0; i < 12 && !project.closed && !project.agreed; i++) present(g.client, g.eng, project); assert.equal(project.closed, true); assert.ok(!project.agreed);
    const facts = gather({ ...g, project }), d = papers(g, project), text = toMarkdown(d.story); assert.equal(facts.stage, 'refused'); assert.match(text, /said no/); assert.ok(!JUNK.test(text)); assert.ok(!/tested|accepted with|ran for|Paid back/.test(text), 'a refused offer claims no result'); assert.ok(advice({ ...g, project }).length);
  }
});

test('the same program gives the same weeks, however often they are played', async (t) => {
  const python = await startPython(); t.after(() => python.stop());
  for (const base of clients) for (const surface of Object.keys(base.surfaces)) {
    const source = sealedSolution(base.id, surface); if (!source) continue; const g = investigate(clone(base)), totals = [];
    for (let again = 0; again < 2; again++) { let state = null; const sum = []; for (let week = 0; week < 3; week++) { const s = createSession(g.client, g.world, surface, { mode: 'pilot', week, state: state && JSON.parse(JSON.stringify(state)) }); await python.load(source, s.entry); const r = await runSession(s, python); state = r.state; sum.push(Math.round(r.effect.benefit * 100)); } totals.push(sum.join()); }
    assert.equal(totals[0], totals[1], `${surface}: the same weeks give the same numbers`);
  }
});

test('four weeks that cross New Year work like any others', async (t) => {
  const python = await startPython(); t.after(() => python.stop()); let tried = 0;
  for (const base of clients.filter((c) => c.surfaces.reminders)) {
    const source = sealedSolution(base.id, 'reminders'); if (!source) continue; tried++;
    const client = { ...clone(base), start: '2026-07-01', today: '2026-12-14' }, g = investigate(client); let state = null; const benefits = [];
    for (let week = 0; week < 4; week++) { const s = createSession(client, g.world, 'reminders', { mode: 'pilot', week, state }); await python.load(source, s.entry); const r = await runSession(s, python); state = r.state; benefits.push(r.effect.benefit); assert.ok(r.cases.every((c) => !c.error), `week ${week + 1}: ${r.cases.find((c) => c.error)?.error.message}`); }
    assert.ok(benefits.every((b) => b > 0), benefits.map(Math.round).join()); assert.ok(Object.keys(state.apts).length > 0, 'reminders for next week are remembered');
  }
  assert.ok(tried);
});

test('a record in the learner’s own words goes to the owner like that, with its source', () => {
  for (const c of clients) {
    const g = investigate(clone(c)), project = offer(g), record = g.eng.pins.find((p) => p.spec), f = g.eng.findings[0]; if (!f.pins.includes(record.id)) f.pins.push(record.id);
    const text = () => [caseStudy, proposalDocument].map((doc) => toMarkdown(doc(gather({ ...g, project })))); for (const t of text()) assert.ok(t.includes(record.title), `${c.id}: the record is missing`);
    record.words = 'Three finished bikes in ten hang on the wall for a week.'; const [mine, theirs] = text(), table = g.world.tables[record.spec.table].title;
    assert.ok(mine.includes('Three finished bikes in ten hang on the wall for a week. Counted as: ' + record.title)); assert.ok(theirs.includes(`Three finished bikes in ten hang on the wall for a week (${table}`)); assert.ok(!theirs.includes(record.title));
  }
});
