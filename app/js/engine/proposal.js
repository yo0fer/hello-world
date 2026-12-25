// From diagnosis to agreement: options, terms, arithmetic, and an owner who has to be convinced.
import { personOf, spend, note } from './engagement.js';
import { money, about, plural } from './format.js';
import { clamp } from './rng.js';

const S = (id, name, solves, more) => ({ id, name, solves, surface: id, build: true, days: 5, run: 60, ...more });
/** Things a consultant might propose. `solves` is a realistic share of the problem each one removes when done well. */
export const SOLUTIONS = [
  S('intake', 'An assistant that answers missed calls, web forms and texts', { 'unanswered-demand': 0.6, 'service-overload': 0.5 }, { days: 6, run: 90, about: 'Replies within a minute when nobody can, books simple jobs, and passes anything urgent or unusual to a person.' }),
  S('collections', 'A billing assistant that invoices finished work and follows up', { 'late-billing': 0.75, 'slow-collections': 0.5 }, { days: 4, run: 40, about: 'Finds finished work without an invoice, sends invoices the same day, and reminds late payers politely.' }),
  S('reminders', 'Reminders that also fill cancelled slots', { 'no-shows': 0.35 }, { days: 4, run: 60, about: 'Confirms visits by text and offers freed time to people who asked for it.' }),
  S('quotes', 'A quoting assistant that drafts prices from the price book', { 'slow-quotes': 0.6, 'inaccurate-quotes': 0.5 }, { days: 8, run: 70, about: 'Reads a request, works out materials and labor, and leaves a draft for the estimator to approve.' }),
  S('orders', 'An assistant that turns messy orders into clean ones', { 'order-errors': 0.7, 'duplicate-entry': 0.6 }, { days: 5, run: 50, about: 'Reads texts and emails, matches them to the catalog, and asks when something is unclear.' }),
  S('forecast', 'A daily forecast of what to make', { overproduction: 0.55 }, { days: 5, run: 25, about: 'Suggests quantities from past sales, the weather, the weekday and local events.' }),
  S('knowledge', 'A searchable assistant for the business’s own know-how', { 'knowledge-bottleneck': 0.55, 'service-overload': 0.4 }, { days: 6, run: 60, about: 'Answers staff questions from approved documents, shows its source, and says when it does not know.' }),
  S('outreach', 'Win-back messages to the right customers', { 'silent-churn': 0.4 }, { days: 5, run: 50, about: 'Picks who to contact, respects consent, and measures against people who were left alone.' }),
  S('routine', 'A better routine, no new software', { 'late-billing': 0.4, 'slow-quotes': 0.25, 'unanswered-demand': 0.2, 'no-shows': 0.2, 'slow-collections': 0.3, 'order-errors': 0.25, 'knowledge-bottleneck': 0.2, overproduction: 0.2, 'silent-churn': 0.1, 'wrong-audience': 0.3 }, { surface: null, build: false, days: 2, run: 0, about: 'Change who does what, when. Cheap and quick, and it depends on people keeping it up.' }),
  S('feature', 'Switch on something they already pay for', { 'duplicate-entry': 0.65, 'document-chasing': 0.5, 'no-shows': 0.18, 'late-billing': 0.2, 'slow-collections': 0.3, 'weak-follow-up': 0.35, 'wrong-audience': 0.55 }, { surface: null, build: false, days: 1.5, run: 0, about: 'Most small firms use a fraction of the software they have. Often the fastest fix is a setting, a form or an integration that is already included.' }),
  S('hire', 'Hire another person', { 'unanswered-demand': 0.55, understaffed: 0.7, 'service-overload': 0.6, 'late-billing': 0.4, 'slow-quotes': 0.4, 'order-errors': 0.2 }, { surface: null, build: false, days: 3, run: 3900, about: 'Sometimes the honest answer. Costs the most every month and takes weeks to find the right person.' }),
  S('ads', 'Spend more on advertising', { 'too-few-leads': 0.4 }, { surface: null, build: false, days: 3, run: 1500, about: 'Brings more people to the door. Only helps if the business can serve them.' }),
];
export const solution = (id) => SOLUTIONS.find((s) => s.id === id);

export const SAFEGUARDS = [
  { id: 'minimum', name: 'Use only the information the job needs', why: 'Less to lose if something goes wrong.', promise: '**It sees only what the job needs.** What it does not have, it cannot lose.' },
  { id: 'no-training', name: 'Choose AI services that do not train on the client’s data', why: 'Check the setting and the contract, and write down where you saw it.', promise: '**Your data does not train anybody’s AI.** I will show you the setting and the line in the contract.' },
  { id: 'disclose', name: 'Tell people when they are dealing with an assistant', why: 'Honest, expected, and required in some places.', promise: '**People are told that they are writing with an assistant.** It says so in its first message.' },
  { id: 'optout', name: 'Honor “stop” and marketing consent', why: 'Texting someone who opted out can break the law.', promise: '**“Stop” means stop.** Whoever asks not to be contacted is not contacted again, and advertising only goes to people who agreed to it.' },
  { id: 'log', name: 'Keep a record of what it did and why', why: 'You cannot fix or defend what you cannot see.', promise: '**Every step is recorded.** You can look up what it did, when, and why.' },
  { id: 'agreement', name: 'Sign the data agreement their industry needs', why: 'Health information, for example, needs a business associate agreement before any vendor touches it.', promise: '**The data agreement your industry needs is signed first.** No information moves before that.' },
];
export const APPROVAL = [
  { id: 'always', name: 'A person approves everything before it goes out' },
  { id: 'risky', name: 'Routine things go out, anything unusual waits for a person' },
  { id: 'never', name: 'It runs by itself' },
];

export const blankProposal = (client, finding) => ({
  solution: '', finding: finding?.id ?? '', capture: 0.5, price: 0, monthly: 0, split: false, pilotWeeks: 4, exit: false, approval: '', safeguards: [], scope: [], champion: '', training: 0, metric: '', message: '',
});

/** What a new offer is most likely about: the largest finding that no agreed project deals with yet. */
export const dealtWith = (eng, id) => eng.projects.some((p) => p.agreed?.finding === id);
export const nextFinding = (eng) => eng.findings.filter((f) => f.mechanism && !dealtWith(eng, f.id)).sort((a, b) => b.monthly - a.monthly)[0] ?? null;

/** The arithmetic behind a proposal. Benefit is profit, not sales. */
export function returns(p, finding) {
  const benefit = Math.round((finding?.monthly || 0) * (p.capture || 0)), net = benefit - (+p.monthly || 0), price = +p.price || 0;
  return { benefit, net, payback: net > 0 ? price / net : Infinity, year: net * 12 - price, roi: price + p.monthly * 12 > 0 ? (benefit * 12 - price - p.monthly * 12) / (price + p.monthly * 12) : 0 };
}
export const workDays = (client, p) => (solution(p.solution)?.days ?? 0) + (client.negotiation.scope ?? []).filter((s) => p.scope.includes(s.id)).reduce((n, s) => n + (s.days ?? 1), 0);
/** A sensible band: enough to pay for the work, small next to what it is worth. */
export function fairPrice(client, p, finding) {
  const days = workDays(client, p), worth = (finding?.monthly || 0) * (p.capture || 0);
  return { days, low: Math.round(days * 250 / 50) * 50, high: Math.max(days * 700, Math.min(worth * 3, days * 1100)) };
}

const LINE = {
  problem: 'I am not sure what this fixes. What problem are we solving, exactly?',
  evidence: 'You keep saying this is happening. How do you know?',
  figure: 'What is this costing me now? I need a number before I spend one.',
  toogood: 'You will catch nearly every one? Nothing I have ever bought works that well.',
  wrongtool: 'I do not see how that would help with the problem you described.',
  price: 'That is more than I can put into this.',
  monthly: 'The monthly part worries me. Those things add up.',
  payback: 'It would take too long to earn that back.',
  human: 'So it just does things, and nobody checks? What if it says something wrong to a customer?',
  privacy: 'Where does our customers’ information go? Who can see it?',
  staff: 'Have you talked to the people who would have to live with this?',
  champion: 'Who here is supposed to look after it once you are gone?',
  measure: 'How will I know in a month whether it worked?',
  exit: 'And if I hate it? Am I stuck?',
  time: 'We cannot wait that long.',
  scope: 'That sounds like a lot at once. Can we start smaller?',
};

/** Who has to live with a solution. One person, or a different one for each kind of solution. */
export const affectedBy = (n, sol) => (n.affected && typeof n.affected === 'object' ? n.affected[sol] ?? n.affected.any ?? null : n.affected ?? null);

/** What stands between this offer and a yes, most serious first. */
export function concerns(client, eng, p) {
  const n = client.negotiation, f = eng.findings.find((x) => x.id === p.finding), sol = solution(p.solution), out = [];
  const add = (id, weight, fix, by = n.owner) => out.push({ id, weight, fix, by, line: n.lines?.[id] ?? LINE[id] });
  if (!f || !sol) { add('problem', 3, 'Tie the proposal to one finding and one solution.'); return out; }
  const pins = f.pins.map((id) => eng.pins.find((x) => x.id === id)).filter(Boolean), r = returns(p, f), b = n.budget, room = p.split ? 1.25 : 1;
  if (!(f.mechanism in sol.solves) || (sol.build && !client.surfaces?.[sol.surface])) add('wrongtool', 3, 'Pick a solution that acts on the cause you found.');
  if (!pins.some((x) => x.spec || x.doc || x.kind === 'saw')) add('evidence', 2, 'Attach something they can check for themselves: a record, not only what you were told.');
  if (!f.monthly) add('figure', 2, 'Size the problem in dollars of profit a month.');
  else if (p.capture > 0.8) add('toogood', 2, 'Claim less than you think you can deliver. Half is usually believable.');
  if (p.price > b.setup * room) add('price', p.price > b.setup * room * 1.5 ? 3 : 2, 'Cut scope, or offer half on signing and half once the pilot shows results.');
  if (p.monthly > b.monthly) add('monthly', 2, 'Keep running costs low. They are judged every month.');
  if (f.monthly && r.payback > (n.payback ?? 6)) add('payback', 2, 'A small firm wants its money back within a season.');
  if (sol.build && !p.approval) add('human', 2, 'Say what a person checks, and when.');
  else if (sol.build && p.approval === 'never' && n.approval !== 'never') add('human', 2, 'Let routine things through and hold anything unusual for a person.');
  const missing = (n.safeguards ?? []).filter((x) => !p.safeguards.includes(x));
  if (sol.build && missing.length) add('privacy', missing.includes('agreement') ? 3 : 2, `Cover this: ${missing.map((x) => SAFEGUARDS.find((g) => g.id === x).name.toLowerCase()).join('; ')}.`);
  const who = affectedBy(n, p.solution), first = who && personOf(client, who).name.split(' ')[0];
  if (who && (p.training < 1 || !(p.champion === who || new RegExp(first, 'i').test(p.message)))) add('staff', 2, `Bring ${first} into it: time to learn it, and a say in how it works.`);
  if (!p.champion) add('champion', 1, 'Name one person inside the business who will own it.');
  if ((p.metric ?? '').trim().length < 8) add('measure', 2, 'Agree on one number, where it comes from, and what it is today.');
  if (!p.exit) add('exit', 1, 'Let them stop at any time and keep their data.');
  const days = workDays(client, p);
  if (days > (n.maxDays ?? 12)) add('scope', 2, 'Do one thing well, then the next.');
  for (const a of n.asks ?? []) {
    const met = a.needs.without ? !a.needs.without.some((s) => p.scope.includes(s)) : a.needs.scope ? a.needs.scope.every((s) => p.scope.includes(s)) : a.needs.safeguard ? p.safeguards.includes(a.needs.safeguard) : a.needs.fact ? !!eng.facts[a.needs.fact] : true;
    if (!met && (!a.solutions || a.solutions.includes(p.solution))) out.push({ id: a.id, weight: a.weight ?? 2, fix: a.fix, by: a.by ?? n.owner, line: a.line });
  }
  return out.sort((x, y) => y.weight - x.weight);
}

/** Put the offer to the owner. They raise two worries at a time, the way people do. */
export function present(client, eng, project) {
  const p = project.proposal, n = client.negotiation, owner = eng.people[n.owner], all = concerns(client, eng, p), round = (project.rounds ??= []).length + 1;
  const load = all.reduce((s, c) => s + c.weight, 0), slack = owner.trust >= 7 ? 2 : owner.trust >= 5 ? 1 : 0;
  spend(eng, 30);
  const prior = project.rounds.at(-1), stuck = prior?.raised.filter((id) => all.some((c) => c.id === id)) ?? [];
  let decision = !all.some((c) => c.weight >= 3) && load <= slack ? 'yes' : 'questions', counter = null;
  const money2 = all.filter((c) => ['price', 'monthly', 'payback'].includes(c.id));
  if (decision === 'questions' && money2.length && all.length === money2.length) {
    decision = 'counter';
    counter = { price: Math.min(p.price, Math.round(n.budget.setup * (p.split ? 1.15 : 0.95) / 50) * 50), monthly: Math.min(p.monthly, n.budget.monthly) };
  }
  if (decision !== 'yes' && round >= (n.rounds ?? 5)) decision = 'no';
  if (stuck.length && decision !== 'yes') owner.trust = clamp(owner.trust - 0.4, 0, 10);
  const raised = decision === 'yes' ? [] : [...stuck.map((id) => all.find((c) => c.id === id)), ...all.filter((c) => !stuck.includes(c.id))].slice(0, 2);
  const lines = [];
  if (decision === 'yes') lines.push({ by: n.owner, text: n.lines?.yes ?? 'All right. Let us try it.' });
  else if (decision === 'no') lines.push({ by: n.owner, text: n.lines?.no ?? 'I have thought about it, and I am going to pass for now.' });
  else {
    if (stuck.length) lines.push({ by: n.owner, text: 'We talked about this already, and I still do not have an answer.' });
    lines.push(...raised.map((c) => ({ by: c.by, text: c.line })));
    if (counter) lines.push({ by: n.owner, text: `I could do ${money(counter.price)} up front and ${money(counter.monthly)} a month. That is where I am.` });
  }
  const turn = { round, decision, raised: raised.map((c) => c.id), left: all.length, counter, lines, offer: { ...p }, stuck };
  project.rounds.push(turn);
  if (decision === 'yes') { project.agreed = { ...p, days: workDays(client, p), round }; eng.stage = solution(p.solution).build ? 'build' : 'pilot'; note(eng, { kind: 'agreed', solution: p.solution, price: p.price, monthly: p.monthly }); }
  if (decision === 'no') project.closed = true;
  return turn;
}

/** The mentor's reading of how the deal was made. */
export function proposalReview(client, eng, project) {
  const p = project.agreed ?? project.proposal, f = eng.findings.find((x) => x.id === p.finding), fair = fairPrice(client, p, f), r = returns(p, f), lines = [];
  const rounds = project.rounds.length, first = project.rounds[0]?.offer;
  let score = project.agreed ? 1 : 0.2; const missed = project.agreed ? [] : [[0.8, 'You did not reach an agreement.']], less = (n, why) => { score -= n; missed.push([n, why]); };
  if (rounds > 2) { less(0.08 * (rounds - 2), `It took ${plural(rounds, 'round')} to agree.`); lines.push(`It took ${plural(rounds, 'round')}. Most of those questions could have been answered in the first version.`); }
  else if (project.agreed) lines.push('You answered the owner’s questions before they had to ask them.');
  if (p.price < fair.low) { less(0.15, 'You charged less than the work was worth.'); lines.push(`You charged ${money(p.price)} for about ${plural(fair.days, 'day')} of work. That is hard to live on, and it can make a client wonder what is wrong with it.`); }
  if (first && project.agreed && p.price < first.price * 0.8 && p.scope.length >= first.scope.length && !p.split) { less(0.12, 'You lowered your price and asked for nothing in return.'); lines.push('You dropped your price without asking for anything back. Trade instead: less scope, a longer term, a testimonial.'); }
  if (r.payback < Infinity && project.agreed) lines.push(`On your own figures it pays for itself in ${r.payback < 1 ? 'under a month' : plural(Math.ceil(r.payback), 'month')}.`);
  return { score: clamp(score, 0, 1), lines, fair, missed };
}
export const offerLine = (p) => `${money(p.price)} to set up${p.split ? ' (half after the pilot)' : ''}, ${money(p.monthly)} a month`;
export const benefitLine = (r) => `${about(r.benefit)} a month in extra profit`;
