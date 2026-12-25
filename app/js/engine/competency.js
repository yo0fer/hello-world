// Twelve things a partner has to be able to do, and the evidence that you can.
//
// A level is never given for time spent. It needs repeated demonstrations, on different clients, at rising difficulty.
import { clamp } from './rng.js';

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

/** Everything one engagement showed about the learner. Each score says where it came from. */
export function fromEngagement(client, eng, { interview, diagnosis, proposal, project, report }) {
  const out = [], tier = client.tier, add = (c, score, what) => { if (score != null && !Number.isNaN(score)) out.push({ c, score: clamp(score, 0, 1), source: client.id, tier, real: false, what: `${client.short}: ${what}` }); };
  if (interview) {
    add('discovery', 0.45 * Math.min(1, interview.useful / Math.max(1, interview.usefulOf * 0.45)) + 0.25 * clamp((interview.open - 0.25) / 0.4, 0, 1) + 0.15 * Math.min(1, interview.people / Math.max(2, interview.of - 1)) + 0.15 * (interview.watched ? 1 : 0) - 0.05 * Math.min(4, interview.pitches) - 0.05 * Math.min(6, eng.hints ?? 0), `${interview.questions} questions to ${interview.people} people`);
  }
  if (diagnosis) {
    const best = diagnosis.each.filter((x) => x.truth), n = best.length || 1;
    add('analysis', best.length ? best.reduce((s, x) => s + x.evidence, 0) / n : 0, 'evidence from people and records');
    add('diagnosis', diagnosis.score, diagnosis.gotMain ? 'found the main cause' : 'did not reach the main cause');
    add('sizing', best.length ? best.reduce((s, x) => s + x.size, 0) / n : 0, 'monthly cost worked out');
  }
  const p = project?.agreed;
  if (p) {
    const f = eng.findings.find((x) => x.id === p.finding), judged = diagnosis?.each.find((x) => x.id === f?.id);
    add('design', judged?.truth ? 0.6 + 0.4 * (judged.total ?? 0) : 0.2, 'solution matched to cause and constraints');
    add('client', proposal?.score, `agreed in ${project.rounds.length === 1 ? 'one round' : `${project.rounds.length} rounds`}`);
    add('safety', Math.min(1, (p.safeguards.length / 4)) * (project.pilot?.weeks.some((w) => w?.harms.some((h) => h.cost >= 250)) ? 0.4 : 1), 'safeguards agreed and kept');
  }
  const b = project?.build;
  if (b?.accepted) {
    add('automation', b.accepted.score / 100 * (project.pilot?.weeks.length ? 0.6 + 0.4 * project.pilot.weeks.filter((w) => w && !w.blocked.length).length / project.pilot.weeks.length : 0.8), 'passed acceptance and ran live');
    if (['intake', 'quotes', 'orders', 'knowledge'].includes(p.solution)) add('ai', b.accepted.score / 100, 'model output tested and constrained');
  }
  const choices = eng.events.filter((e) => e.kind === 'incident');
  if (choices.length) add('change', choices.reduce((s, e) => s + e.score, 0) / choices.length, `${choices.length} live incidents handled`);
  if (report) add('measurement', report.score, 'results reported against the true effect');
  return out;
}

export const SURFACE_NAMES = { intake: 'Customer messages', collections: 'Billing', reminders: 'Appointments', quotes: 'Quoting', orders: 'Orders', forecast: 'Forecasting', knowledge: 'Knowledge', outreach: 'Win-back' };
