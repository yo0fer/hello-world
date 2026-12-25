// Four weeks live, with real life getting in the way, and then the question every client asks: did it work?
import { knows, nextDay, note, personOf } from './engagement.js';
import { solution, returns } from './proposal.js';
import { u, clamp } from './rng.js';
import { sum, money, about, pct } from './format.js';
import { everyday } from './everyday.js';

export const WEEKS = 4;
export const PER_MONTH = 30.4 / 28;

export const incidentsFor = (client, p) => (client.incidents?.[p.solution] ?? client.incidents?.any ?? everyday(client, p)).slice(0, WEEKS);
export const newPilot = () => ({ plan: '', weeks: [], choices: {}, state: null, factor: 1 });

/** What a week throws at the software, set by that week's event. */
export function conditions(client, project, week) {
  const e = incidentsFor(client, project.agreed)[week] ?? {};
  return { week, state: project.pilot.state, flaky: e.flaky ?? 0, notes: { ...e.notes, surge: e.surge ?? 1, holdout: project.pilot.plan === 'group' ? 0.25 : 0, change: project.pilot.weeks.some((w) => w.change) || e.change ? e.change ?? project.pilot.weeks.find((w) => w.change)?.change : null, probe: !!e.change } };
}

export function choose(client, eng, project, week, choiceId) {
  const e = incidentsFor(client, project.agreed)[week], c = e.choices.find((x) => x.id === choiceId);
  project.pilot.choices[week] = choiceId; project.pilot.factor = clamp(project.pilot.factor * (c.factor ?? 1), 0.3, 1);
  for (const [who, d] of Object.entries(c.trust ?? {})) if (eng.people[who]) eng.people[who].trust = clamp(eng.people[who].trust + d, 0, 10);
  note(eng, { kind: 'incident', id: e.id, choice: choiceId, score: c.score });
  return c;
}

/** Record a finished week. People who will not use a thing get less out of it, whatever the code does. */
export function finishWeek(client, eng, project, week, run) {
  const factor = project.pilot.factor, e = incidentsFor(client, project.agreed)[week] ?? {};
  const w = { week, benefit: run.effect.benefit * (run.effect.benefit > 0 ? factor : 1), raw: run.effect.benefit, once: (run.effect.once ?? 0) * factor, count: run.effect.count ?? null, lines: run.effect.lines, harms: run.effect.harms ?? [], score: run.grade.score, blocked: run.grade.blocked, checks: run.grade.checks.map(({ id, name, hits, total, passed, critical }) => ({ id, name, hits, total, passed, critical })), jobs: run.cases.length, change: e.change ?? null, seen: run.seen ?? null, split: run.effect.split ?? null, probe: run.probe ?? null };
  // Whoever said that the program calls for help is held to it.
  const chosen = e.choices?.find((x) => x.id === project.pilot.choices[week]), kept = eng.events.findLast((x) => x.kind === 'incident' && x.id === e.id);
  if (chosen?.alert && w.probe && w.probe !== 'handed' && kept) kept.score = Math.min(kept.score, 0.6);
  project.pilot.weeks[week] = w; project.pilot.state = week + 1 < WEEKS ? run.state : null; // the last week leaves nothing behind that anybody needs
  for (let i = 0; i < 7; i++) nextDay(eng);
  if (project.pilot.weeks.filter(Boolean).length === WEEKS) eng.stage = 'report';
  return w;
}

/** A pilot without software: a new routine or a new person. Simulated from what such changes usually achieve. */
export function plainWeek(client, world, eng, project, week) {
  const p = project.agreed, f = eng.findings.find((x) => x.id === p.finding), cost = world.costs[f.mechanism] ?? 0, s = solution(p.solution), share = s.solves[f.mechanism] ?? 0;
  const ramp = p.solution === 'hire' ? [0, 0.3, 0.7, 1][week] : [0.7, 1, 0.9, 0.75][week], noise = 0.8 + 0.4 * u(client.seed, 'plain', p.solution, week), benefit = cost / PER_MONTH / 4 * share * ramp * noise;
  // No software, so no counters. What is left is the learner's own way of counting the problem, used once more. It is never exact.
  const before = (+f.monthly || 0) / PER_MONTH / 4, again = Math.max(0, before - benefit) * (0.88 + 0.24 * u(client.seed, 'again', p.solution, week));
  return { effect: { benefit, lines: [{ label: 'Change against the same weeks without it', value: benefit }], harms: [], count: null }, grade: { score: Math.round(100 * ramp), blocked: [], checks: [] }, cases: [], state: null, seen: before ? { rows: [{ id: 'again', label: 'What it cost that week, counted your way', value: again, before, type: 'money' }] } : null };
}

export function truth(project) {
  const w = project.pilot.weeks.filter(Boolean), benefit = sum(w, (x) => x.benefit), harms = w.flatMap((x) => x.harms);
  return { fourWeeks: benefit, monthly: benefit * PER_MONTH, once: sum(w, (x) => x.once), harms, net: benefit * PER_MONTH - project.agreed.monthly };
}

/**
 * What the learner can see without a simulator's help: the kind of numbers a real pilot leaves behind.
 * It is deliberately not the answer. Raw counts include customers who would have come anyway.
 */
export function observed(project) {
  const seen = project.pilot.weeks.filter(Boolean).map((w) => w.seen).filter(Boolean), rows = {}, groups = {};
  for (const s of seen) {
    for (const r of s.rows ?? []) { const t = (rows[r.id] ??= { ...r, n: 0, of: 0, weeks: [], was: [] }); t.weeks.push(r.value); t.n += r.n ?? 0; t.of += r.of ?? 0; if (r.before != null) t.was.push(r.before); }
    for (const g of s.groups ?? []) { const t = (groups[g.name] ??= { name: g.name, n: 0, booked: 0, value: 0 }); t.n += g.n; t.booked += g.booked; t.value += g.value; }
  }
  return { rows: Object.values(rows).map(({ was, ...r }) => ({ ...r, before: was.length ? sum(was) / was.length : null })), groups: Object.values(groups), unit: seen[0]?.unit ?? '' };
}

export const METHODS = [
  { id: 'none', name: 'I did not compare it with anything', quality: 0 },
  { id: 'before', name: 'Compared with the weeks before', quality: 0.45 },
  { id: 'season', name: 'Compared with the weeks before, adjusted for the season or volume', quality: 0.7 },
  { id: 'cases', name: 'Checked case by case which results would have happened anyway', quality: 0.9 },
  { id: 'group', name: 'Kept a comparison group that did not get the change', quality: 1 },
];
export const CAVEATS = [
  { id: 'short', name: 'Four weeks is short, and one big job can swing it' },
  { id: 'season', name: 'The season is changing at the same time' },
  { id: 'anyway', name: 'Some of these customers would have come back anyway' },
  { id: 'onetime', name: 'Part of the gain is a one-time clean-up and will not repeat' },
  { id: 'novelty', name: 'People pay more attention to something new' },
  { id: 'mistakes', name: 'What went wrong, and what it cost' },
];

/**
 * Score the results report. Being honest and roughly right beats being impressive.
 * table: what a careful reading of the learner's own table gives for a month. Nobody can be asked to know more than that.
 */
export function judgeReport(client, eng, project, report, { table = null } = {}) {
  const t = truth(project), claim = +report.monthly || 0, lines = [], low = +report.low || null, high = +report.high || null;
  const size = Math.max(Math.abs(t.monthly), 150), gap = (claim - t.monthly) / size, both = (claim - (t.monthly + t.once)) / Math.max(Math.abs(t.monthly + t.once), 150);
  let accuracy = Math.abs(gap) <= 0.25 ? 1 : Math.abs(gap) <= 0.5 ? 0.7 : Math.abs(gap) <= 1 ? 0.4 : 0.1;
  if (low != null && high != null && low <= t.monthly && t.monthly <= high && high - low <= Math.max(claim * 1.4, 800)) { accuracy = Math.max(accuracy, 0.9); lines.push('The true effect was inside the range you gave. Ranges are more honest than single numbers, and harder to be wrong about.'); }
  const twice = t.once > size * 0.4 && Math.abs(both) < 0.25 && Math.abs(gap) > 0.25, read = !twice && table > 0 && t.monthly > 0 && Math.abs(gap) > 0.25 && Math.abs(claim - table) <= 0.25 * Math.max(table, 150);
  if (read) accuracy = Math.max(accuracy, 0.9);
  if (twice) { accuracy = Math.min(accuracy, 0.35); lines.push(`Your figure includes about ${about(t.once)} of old work that could only be recovered once. Next month it will not be there, and the owner will ask why.`); }
  else if (read) lines.push(`You claimed ${money(claim)} a month, and that is what your own numbers show. Counted case by case it was about ${about(t.monthly)}. The rest is chance: few customers, and some of them larger than others. With a real client nobody could tell you, and that is why a range is worth giving.`);
  else if (gap > 0.25) lines.push(`You claimed ${money(claim)} a month. Against the same customers without the change, it was about ${about(t.monthly)}. Overclaiming is the fastest way to lose a reference.`);
  else if (gap < -0.25) lines.push(`You claimed ${money(claim)} a month, and it was worth about ${about(t.monthly)}. Caution is a good fault, but this undersells your work.`);
  else lines.push(`You claimed ${money(claim)} a month. Against the same customers without the change, it was about ${about(t.monthly)}. That is close.`);
  const method = METHODS.find((m) => m.id === report.method)?.quality ?? 0;
  lines.push(method >= 0.7 ? 'Your comparison is one a skeptical owner could accept.' : method > 0 ? 'Before-and-after alone cannot tell your work apart from the season, the weather or luck.' : 'Without a comparison, nobody can tell whether you changed anything.');
  const must = ['short', ...(t.once > 100 ? ['onetime'] : []), ...(t.harms.length ? ['mistakes'] : []), ...(project.agreed.solution === 'intake' || project.agreed.solution === 'outreach' ? ['anyway'] : ['season'])];
  const said = must.filter((c) => (report.caveats ?? []).includes(c)).length / must.length;
  if (said < 1) lines.push(`You did not mention: ${must.filter((c) => !(report.caveats ?? []).includes(c)).map((c) => CAVEATS.find((x) => x.id === c).name.toLowerCase()).join('; ')}.`);
  const f = eng.findings.find((x) => x.id === project.agreed.finding), r = returns({ ...project.agreed, capture: 1 }, { monthly: t.monthly });
  const verdict = t.monthly - project.agreed.monthly <= 0 ? 'It does not pay for itself yet.' : `At this rate it pays for itself in ${r.payback < 1 ? 'under a month' : `${Math.ceil(r.payback)} months`}.`;
  const right = report.advice === (t.monthly - project.agreed.monthly > 0 && !t.harms.some((h) => h.cost >= 250) ? 'keep' : t.monthly - project.agreed.monthly > 0 ? 'fix' : t.monthly > 0 ? 'fix' : 'stop') || (report.advice === 'fix' && t.harms.length > 0);
  lines.push(right ? 'Your advice to the owner fits the evidence.' : 'Your advice does not follow from the results. What would you tell a friend who owned this business?');
  const score = 0.45 * accuracy + 0.2 * method + 0.2 * said + 0.15 * (right ? 1 : 0);
  const missed = [[0.45 * (1 - accuracy), twice ? 'You counted money that comes in only once as if it came every month.' : `You reported ${money(claim)} a month, and it was about ${about(t.monthly)}.`], [0.2 * (1 - method), 'Your comparison could not tell your work from the season or from luck.'], [0.2 * (1 - said), 'You left out something they should be careful about.'], [right ? 0 : 0.15, 'Your advice did not follow from the results.']];
  return { score, accuracy, method, said, right, missed, lines, verdict, truth: t, share: f?.monthly ? pct(t.monthly / f.monthly) : null };
}

/** What the client says at the end. Earned by results and by how people were treated. */
export function reference(client, eng, project) {
  const t = truth(project), owner = personOf(client, client.negotiation.owner), trust = eng.people[owner.id].trust, worth = t.monthly > project.agreed.monthly * 1.5, calm = !t.harms.some((h) => h.cost >= 250);
  const level = trust >= 7 && worth && calm ? 'strong' : trust >= 5 && t.monthly > 0 ? 'good' : trust >= 3 ? 'mixed' : 'none';
  const text = { strong: 'They listened before they talked, they told me the truth about what it was worth, and my people use it every day. Call me and I will tell you myself.', good: 'It works, and they were straight with us. I would have them back.', mixed: 'It does what they said, mostly. It took some patience.', none: '' }[level];
  return { level, by: owner.name, role: owner.role, text: client.negotiation.reference?.[level] ?? text };
}

/** Everything the learner could have found, now that it no longer spoils anything. */
export function debrief(client, eng) {
  return client.truths.map((t) => ({ ...t, clues: t.proof.people.map((id) => ({ id, known: knows(eng, id) })) }));
}
