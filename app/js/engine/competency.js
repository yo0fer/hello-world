// Twelve things a partner has to be able to do, and the evidence that you can.
//
// A level is never given for time spent. It needs repeated demonstrations, on different clients, at rising difficulty.
import { clamp } from './rng.js';
import { pct, plural, sum } from './format.js';
import { incidentsFor } from './pilot.js';

const C = (id, name, short, asks) => ({ id, name, short, asks });
export const COMPETENCIES = [
  C('discovery', 'Discovery', 'Get people to show you how work really happens', 'Can you learn how a business runs from people who are busy, proud or worried?'),
  C('analysis', 'Process and financial analysis', 'Read the records and the books', 'Can you find where time and money leak, using the client’s own numbers?'),
  C('diagnosis', 'Diagnosis', 'Tell causes from symptoms', 'Can you name the real problem when the client has named a different one?'),
  C('sizing', 'Sizing and return', 'Put a defensible number on it', 'Can you say what it costs, in profit, and show your working?'),
  C('design', 'Solution design', 'Choose the right fix, including no AI', 'Can you match the solution to the cause, the people and the budget?'),
  C('automation', 'Automation and integration', 'Connect systems and handle failure', 'Does your work keep running when somebody else’s system does not?'),
  C('ai', 'AI engineering', 'Make models reliable enough to use', 'Can you test, constrain and check what a model says before a customer sees it?'),
  C('safety', 'Privacy, security and responsible use', 'Protect customers and the client', 'Would you be comfortable if a customer saw exactly what you built?'),
  C('client', 'Client communication and negotiation', 'Explain, listen, agree', 'Can you reach a fair deal without jargon, pressure or giving your work away?'),
  C('change', 'Deployment and change', 'Get people to use it', 'Is it still running, and still liked, a month later?'),
  C('measurement', 'Measurement and honest reporting', 'Know whether it worked', 'Would your numbers survive a skeptical accountant?'),
  C('teaching', 'Teaching and workshops', 'Leave people more able than before', 'Can you run a room of owners and send each one home with something that works?'),
];
export const LEVELS = [
  { n: 0, name: 'Not shown yet', need: '' },
  { n: 1, name: 'Beginning', need: 'Shown once, in a lesson or with a client' },
  { n: 2, name: 'Developing', need: 'Shown well twice, at least once with a client' },
  { n: 3, name: 'Competent', need: 'Shown well on two different clients, one of them difficulty 2 or higher' },
  { n: 4, name: 'Professional', need: 'Shown well on three clients, one of them difficulty 3 or higher, and once with a real business' },
];

/** entries: [{ c, score 0-1, source, tier, real, at, what }] */
export function level(entries) {
  const good = entries.filter((e) => e.score >= 0.7), solid = good.filter((e) => e.source), clients = new Set(solid.map((e) => e.source)), top = Math.max(0, ...good.map((e) => e.tier ?? 0)), real = good.some((e) => e.real);
  if (clients.size >= 3 && top >= 3 && real) return 4;
  if (clients.size >= 2 && (top >= 2 || real)) return 3;
  if (solid.length && good.length >= 2) return 2; // lessons alone only ever show a beginning
  return entries.some((e) => e.score >= 0.4) ? 1 : 0;
}
export function profile(entries) {
  return COMPETENCIES.map((c) => {
    const mine = entries.filter((e) => e.c === c.id), n = level(mine), evidence = [...mine].sort((a, b) => !!b.real - !!a.real || b.score - a.score);
    return { ...c, level: n, levelName: LEVELS[n].name, next: LEVELS[n + 1]?.need ?? '', count: mine.length, average: mine.length ? mine.reduce((s, e) => s + e.score, 0) / mine.length : 0, evidence, real: mine.some((e) => e.real) };
  });
}

/**
 * A score is a hundred points less what was missing, so it can always say where the rest went.
 * lost: [[points lost, 0 to 1, what was missing]]. Only what cost five points or more is worth a sentence.
 */
export function scored(lost) {
  const all = lost.filter(([n]) => n > 0).sort((a, b) => b[0] - a[0]);
  return { score: clamp(1 - all.reduce((s, [n]) => s + n, 0), 0, 1), why: all.filter(([n, text]) => text && n >= 0.045).slice(0, 4).map(([n, text]) => ({ points: Math.round(100 * n), text })) };
}

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
/** Everything one engagement showed about the learner. Each score says where it came from, and what was missing. */
export function fromEngagement(client, eng, { interview, diagnosis, proposal, project, report }) {
  const out = [], tier = client.tier, add = (c, what, lost) => { const { score, why } = scored(lost); out.push({ c, score, source: client.id, tier, real: false, what: `${client.short}: ${what}`, ...(why.length ? { why } : {}) }); };
  if (interview) {
    const i = interview, hints = Math.min(6, eng.hints ?? 0), pitches = Math.min(4, i.pitches);
    add('discovery', `${i.questions} questions to ${i.people} people`, [
      [0.45 * (1 - Math.min(1, i.useful / Math.max(1, i.usefulOf * 0.45))), `You heard ${i.useful} of the ${i.usefulOf} things that mattered here.`],
      [0.25 * (1 - clamp((i.open - 0.25) / 0.4, 0, 1)), `${pct(i.open)} of your questions were open ones. Aim for two in three.`],
      [0.15 * (1 - Math.min(1, i.people / Math.max(2, i.of - 1))), `You talked properly to ${i.people} of ${i.of} people.`],
      [i.watched ? 0 : 0.15, 'You did not go and watch the work.'],
      [0.05 * pitches, `You offered a solution ${i.pitches === 1 ? 'once' : `${i.pitches} times`} before you understood the work.`],
      [0.05 * hints, `You used ${plural(hints, 'hint')}.`],
    ]);
  }
  if (diagnosis) {
    const best = diagnosis.each.filter((x) => x.truth), n = best.length || 1, weight = (t) => t.weight ?? 1, all = sum(client.truths, weight), none = [[1, 'None of your findings was one of the real causes.']];
    const thin = best.filter((x) => x.evidence < 1), off = best.filter((x) => x.size < 1);
    add('analysis', 'evidence from people and records', !best.length ? none : [[1 - mean(best.map((x) => x.evidence)), thin.every((x) => x.people) ? 'What people told you was not checked against the records.' : thin.every((x) => x.records) ? 'The records showed it, but nobody had told you why it happens.' : 'Some of your evidence did not bear on the cause.']]);
    const seen = client.truths.map((t) => ({ t, r: best.filter((x) => x.truth === t.id).sort((a, b) => b.total - a.total)[0] })), missed = seen.filter((x) => !x.r);
    add('diagnosis', diagnosis.gotMain ? 'found the main cause' : 'did not reach the main cause', [
      [sum(missed, (x) => weight(x.t)) / all, `You missed ${missed.length} of ${client.truths.length} things that were going on.`],
      [sum(seen.filter((x) => x.r), (x) => weight(x.t) * (1 - x.r.total)) / all, 'What you found was right, but its evidence or its size was thin.'],
      [0.08 * diagnosis.wrong, `${diagnosis.wrong === 1 ? 'One finding' : `${diagnosis.wrong} findings`} had nothing behind them.`],
    ]);
    add('sizing', 'monthly cost worked out', !best.length ? none : off.map((x) => [(1 - x.size) / n, x.verdict === 'none' ? 'One finding had no figure.' : x.verdict === 'revenue' ? 'You counted lost sales instead of lost profit.' : x.ratio > 1 ? `One figure was ${x.ratio.toFixed(1)} times what the problem really cost.` : `One figure was ${pct(x.ratio)} of what the problem really cost.`]));
  }
  const p = project?.agreed, weeks = project?.pilot?.weeks.filter(Boolean) ?? [];
  if (p) {
    const f = eng.findings.find((x) => x.id === p.finding), judged = diagnosis?.each.find((x) => x.id === f?.id), hurt = weeks.flatMap((w) => w.harms.map((x) => ({ ...x, week: w.week + 1 }))).filter((x) => x.cost >= 250), kinds = p.safeguards.length, some = Math.min(1, kinds / 4);
    add('design', 'solution matched to cause and constraints', judged?.truth ? [[0.4 * (1 - (judged.total ?? 0)), 'The finding behind it had gaps, so the choice stood on thin ground.']] : [[0.8, 'You solved something that was not one of the real causes.']]);
    if (proposal) add('client', `agreed in ${project.rounds.length === 1 ? 'one round' : `${project.rounds.length} rounds`}`, proposal.missed);
    add('safety', 'what you promised to protect, and whether anybody was harmed', [
      [1 - some, `You promised ${kinds === 1 ? 'one safeguard' : `${kinds} safeguards`}. Four is a good minimum.`],
      [hurt.length ? 0.6 * some : 0, hurt.length ? `Week ${hurt[0].week}: ${hurt[0].text}${hurt.length > 1 ? ` And ${hurt.length - 1} more like it.` : ''} A mistake that can hurt somebody weighs more than any promise.` : ''],
    ]);
  }
  const b = project?.build;
  if (b?.accepted) {
    const test = b.accepted.score / 100, bad = weeks.filter((w) => w.blocked.length), live = weeks.length ? 0.4 * bad.length / weeks.length : 0.2, short = [1 - test, `The acceptance test gave ${Math.round(b.accepted.score)} of 100.`];
    add('automation', 'passed acceptance and ran live', [short, [test * live, weeks.length ? `Something important failed in ${bad.length === 1 ? 'one' : bad.length} of ${weeks.length} weeks.` : 'It has not run live yet.']]);
    if (['intake', 'quotes', 'orders', 'knowledge'].includes(p.solution)) add('ai', 'model output tested and constrained', [short]);
  }
  const choices = eng.events.filter((e) => e.kind === 'incident');
  if (choices.length) add('change', `${choices.length} live incidents handled`, choices.map((e) => {
    const was = [...(p ? incidentsFor(client, p) : []), ...Object.values(client.incidents ?? {}).flat()].find((x) => x.id === e.id), best = was?.choices.reduce((a, b) => (b.score > a.score ? b : a)), mine = was?.choices.find((x) => x.id === e.choice);
    return [(1 - e.score) / choices.length, !was ? 'One decision during the pilot could have been better.' : mine?.score === best.score ? `“${was.title}”: you decided well, but your program did not do what you had promised.` : `“${was.title}”: a better answer was “${best.text}”`];
  }));
  if (report) add('measurement', 'results reported against the true effect', report.missed ?? [[1 - report.score, 'Your report was some way from what the simulator counted.']]);
  return out;
}

export const SURFACE_NAMES = { intake: 'Customer messages', collections: 'Billing', reminders: 'Appointments', quotes: 'Quoting', orders: 'Orders', forecast: 'Forecasting', knowledge: 'Knowledge', outreach: 'Win-back' };
