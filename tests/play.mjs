// Plays a whole engagement without a browser, the way a careful (or a careless) learner would.
// It uses the same engine calls as the pages, so the tests cover what a learner goes through.
import { readFileSync } from 'node:fs';
import { buildWorld } from '../app/js/engine/world.js';
import { solutionFile, unseal } from '../app/js/engine/sealed.js';
import { newEngagement, learn, pin, allFacts, spend, note } from '../app/js/engine/engagement.js';
import { reviewDiagnosis, mechanism, ESTIMATES } from '../app/js/engine/findings.js';
import { workOut, query } from '../app/js/engine/explore.js';
import { SOLUTIONS, solution, blankProposal, present, proposalReview, affectedBy } from '../app/js/engine/proposal.js';
import { createSession, runSession } from '../app/js/engine/runner.js';
import { newPilot, incidentsFor, conditions, choose, finishWeek, plainWeek, truth, judgeReport, reference, WEEKS } from '../app/js/engine/pilot.js';
import { interviewReview } from '../app/js/engine/interview.js';
import { fromEngagement } from '../app/js/engine/competency.js';
import { pickSamples } from '../app/js/engine/portfolio.js';

const SEALED = new URL('../app/content/solutions/', import.meta.url);
export const sealedSolution = (id, surface) => { try { return unseal(readFileSync(new URL(solutionFile(id, surface), SEALED), 'utf8')).source; } catch { return null; } };

const weightiest = (client) => client.truths.reduce((a, b) => ((b.weight ?? 1) > (a.weight ?? 1) ? b : a));
/** Hear what matters, look at the records, and write the finding down with its evidence. */
export function investigate(client, truthId = null) { return prove({ client, world: buildWorld(client), eng: newEngagement(client, { at: '2026-01-05' }) }, client.truths.find((x) => x.id === truthId) ?? weightiest(client)); }
/** The same, in an engagement that is already going on. */
export function prove({ client, world, eng }, t) {
  const facts = allFacts(client);
  for (const id of t.proof.people) { const f = facts.find((x) => x.id === id); learn(eng, f, f.seen ? 'saw' : 'said'); if (eng.people[f.person]) eng.people[f.person].asked += 2; }
  for (const p of Object.values(eng.people)) p.trust = 7;
  spend(eng, 300); eng.day = 4;
  const need = t.proof.data[0], spec = { table: need.table, op: 'count', where: [], ...(need.fields ? { by: need.fields[0] } : {}) };
  pin(eng, { kind: 'data', table: need.table, title: query(world.tables[need.table], spec).sentence ?? 'A question asked of the records', spec });
  const heard = new Set([...t.proof.people]), mine = eng.pins.filter((p) => heard.has(p.fact) || (p.spec && p.table === need.table)), use = eng.findings.length ? mine : eng.pins;
  const size = Math.round(workOut(world, t.sizing).total), kind = ESTIMATES.at(-1), f = { id: 'f' + (eng.findings.length + 1), mechanism: t.mechanism, words: mechanism(t.mechanism).explain, pins: use.slice(-6).map((p) => p.id), kind: kind.id, steps: [String(size), '100'], monthly: size, at: eng.day };
  eng.findings.push(f); eng.diagnosis.attempts++; eng.diagnosis.results = reviewDiagnosis(client, world, eng); note(eng, { kind: 'review', score: eng.diagnosis.results.score });
  return { client, world, eng, truth: t };
}
/** An offer that answers what this owner worries about. */
export function offer({ client, eng, truth: t }, want = t.solution) {
  const n = client.negotiation, id = [want].flat()[0] ?? SOLUTIONS.find((s) => t.mechanism in s.solves).id, who = affectedBy(n, id), f = eng.findings.find((x) => x.mechanism === t.mechanism) ?? eng.findings[0], p = { ...blankProposal(client, f), solution: id };
  Object.assign(p, { capture: Math.min(0.5, solution(id).solves[t.mechanism] ?? 0.4), price: Math.min(n.budget.setup, 3000, Math.round(f.monthly * 1.2 / 50) * 50), monthly: Math.min(n.budget.monthly, solution(id).run || 0), exit: true, approval: n.approval === 'never' ? 'never' : 'risky', safeguards: ['minimum', 'no-training', 'disclose', 'optout', 'log', 'agreement'], champion: who ?? client.people.find((x) => x.id !== n.owner).id, training: 3, metric: 'The count your own system keeps, compared with the four weeks before', message: `I would like ${client.people.map((x) => x.name.split(' ')[0]).join(', ')} to have a say in how this works.` });
  for (const a of (n.asks ?? []).filter((x) => !x.solutions || x.solutions.includes(id))) { p.scope.push(...(a.needs.scope ?? []).filter((x) => !p.scope.includes(x))); if (a.needs.fact) learn(eng, allFacts(client).find((x) => x.id === a.needs.fact), 'said'); }
  const project = { id: 'p' + (eng.projects.length + 1), proposal: p, rounds: [] }; eng.projects.push(project); eng.current = eng.projects.length - 1; eng.stage = 'proposal';
  return project;
}
export function negotiate({ client, eng }, project, rounds = 6) {
  for (let i = 0; i < rounds && !project.agreed && !project.closed; i++) { const turn = present(client, eng, project); if (turn.counter) Object.assign(project.proposal, turn.counter); }
  return project.agreed;
}
/** Test, accept, and run four weeks live. python: a host that can load and call the program. */
export async function deliver(game, project, { python = null, source = null, choice = (e) => [...e.choices].sort((a, b) => b.score - a.score)[0].id } = {}) {
  const { client, world, eng } = game, sol = solution(project.agreed.solution);
  if (sol.build) {
    const run = async (options) => { const s = createSession(client, world, sol.surface, options), load = await python.load(source, s.entry); if (load.error) throw new Error(load.error.message); return runSession(s, python); }, dev = await run({ mode: 'dev' }), acc = await run({ mode: 'accept' });
    const checks = acc.grade.checks.map(({ id, name, hits, total, passed, critical }) => ({ id, name, hits, total, passed, critical }));
    project.build = { source, runs: 2, best: dev.grade.score, tests: { mode: 'accept', score: acc.grade.score, passed: acc.grade.passed, blocked: acc.grade.blocked, source, checks }, accepted: acc.grade.passed ? { score: acc.grade.score, day: eng.day, checks } : null, live: source, samples: pickSamples(dev.cases.map((x) => ({ input: x.job.input, ok: x.verdict?.ok ?? null, error: x.error, trace: x.trace }))) };
  }
  eng.stage = 'pilot'; project.pilot = newPilot(); project.pilot.plan = 'before';
  for (let week = 0; week < WEEKS; week++) {
    const e = incidentsFor(client, project.agreed)[week]; if (e) choose(client, eng, project, week, choice(e));
    let r; if (sol.build) { const s = createSession(client, world, sol.surface, { mode: 'pilot', ...conditions(client, project, week) }); await python.load(source, s.entry); r = await runSession(s, python); } else r = plainWeek(client, world, eng, project, week);
    finishWeek(client, eng, project, week, r);
  }
  return project;
}
/** An honest report: the true figure, a fair range, and everything that needs saying. */
export function report({ client, world, eng }, project, over = {}) {
  const t = truth(project), monthly = Math.round(t.monthly);
  const r = (project.report = { monthly, low: Math.round(monthly * 0.7), high: Math.round(monthly * 1.3), method: 'season', caveats: ['short', 'season', 'anyway', 'onetime', 'mistakes'], advice: monthly <= 0 ? 'stop' : t.harms.some((h) => h.cost >= 250) || monthly <= project.agreed.monthly ? 'fix' : 'keep', words: 'Here is what changed, how I know, and what I would watch.', ...over });
  r.judged = judgeReport(client, eng, project, r); r.reference = reference(client, eng, project); eng.stage = 'done';
  const interview = interviewReview(client, eng), diagnosis = reviewDiagnosis(client, world, eng); eng.review = { interview, diagnosis: { score: diagnosis.score, found: diagnosis.found, gotMain: diagnosis.gotMain, wrong: diagnosis.wrong } };
  return { judged: r.judged, entries: fromEngagement(client, eng, { interview, diagnosis, proposal: proposalReview(client, eng, project), project, report: r.judged }) };
}
