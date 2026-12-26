// Is a client fair? Every hidden problem must be discoverable, provable from two independent sources, and fixable.
// Used on authored clients and on generated ones. Messages stay vague unless spoilers are asked for.
import { buildWorld } from './world.js';
import { workOut, column } from './explore.js';
import { newEngagement, pin, learn, allFacts, knows } from './engagement.js';
import { ask, shadow } from './interview.js';
import { trueCost, assess, mechanism } from './findings.js';
import { blankProposal, present, solution, fairPrice, concerns, affectedBy, SAFEGUARDS } from './proposal.js';

/** Ordinary questions a sensible beginner might ask. Nothing here is tailored to any client. */
export const QUESTIONS = [
  'Can you walk me through a normal day?', 'What is the hardest part of your job?', 'What happens from the moment a new customer gets in touch until the work is done?', 'What would you change if you could change one thing?', 'What are your goals for the next year?',
  'How do people get hold of you?', 'How do you handle phone calls when it is busy?', 'What happens when nobody can pick up the phone?', 'What happens to voicemail messages?', 'What happens after hours or at lunch?', 'How many calls do you think you miss?', 'What do people usually call about?',
  'How do you find new customers?', 'How is your marketing going?', 'What do the ads bring in?', 'What do customers complain about?', 'What do you hear from customers when you are out there?', 'How do your reviews look?', 'How do you compare with your competitors?',
  'Walk me through what happens after a job is finished.', 'How does an invoice get made?', 'How long does it take to send the bill?', 'Do tickets or paperwork ever get lost?', 'How do customers pay, and do they pay on time?', 'How is cash flow?', 'Has cash ever been tight, like in August?', 'What do you do about overdue bills?', 'Do you ever compare the finished jobs with the invoices?',
  'What software do you use?', 'What records do you keep, and could I see them?', 'Could I see the phone log for the last six months?', 'Could you give me access to the invoices?', 'Can you export the list of appointments for me?', 'Could I see your sales numbers and the reports you get?', 'Could I look at the quotes you have sent out?', 'Can I see the order records?', 'Where do you type the same thing in twice?', 'Do you write anything by hand or on paper?',
  'How do web forms and text messages get answered?', 'How do you decide who goes where?', 'How do you schedule appointments?', 'How often do people not show up?', 'Do you send reminders?', 'What happens when somebody cancels at the last minute?', 'Is there a waiting list?', 'Why do you think people miss their visits?',
  'How long does it take to get a quote out?', 'Who prepares the estimates?', 'What happens to quotes after they go out?', 'Why do you lose jobs?', 'How do you work out the price?', 'Do quotes ever turn out wrong?', 'What do you need to know to price a job?', 'What do you need to know to book somebody in?',
  'How do orders come in?', 'Do orders ever go wrong?', 'What happens when an order is wrong?', 'How do you decide how much to make each day?', 'What is left over at the end of the day?', 'What sells out first?', 'What do you throw away?', 'How do the weather and events change things?',
  'Who do people go to when they do not know something?', 'What questions do you get asked all day?', 'How much of your day goes on answering questions?', 'Is there a manual or a shared folder with the answers?', 'What happens when you are on vacation?', 'How do new people learn the job?',
  'Do your regulars come back?', 'How do you know when a regular stops coming?', 'What do you do to stay in touch with past customers?', 'How do you decide who gets an offer?', 'Which marketing actually works?', 'How do you know the ads caused those sales?',
  'Who decides on something like this?', 'What is your budget for this?', 'How soon do you need something?', 'Have you tried anything like this before?', 'How do you feel about AI?', 'What worries you about this?', 'What are you worried about in your own job?', 'Who would look after it day to day?', 'Who should be involved?',
  'What rules do I need to know about?', 'What about privacy and permission to contact people?', 'What counts as an emergency?', 'Is there anything I should never do?', 'What must a person always check?', 'How are your margins? How much do you keep after costs?', 'How do you see the team?', 'Is anybody struggling?', 'What about hiring another person?', 'Could you take on more work right now?', 'How did the business get started?',
  'What services do you offer, and what do you charge?', 'What languages do you need?', 'What do you write in the notes?', 'What are the busiest times?', 'What costs have gone up?', 'How do you track stock and suppliers?', 'What would make your day easier?', 'Tell me about the last time something went wrong.', 'Is there a policy for that, written down anywhere?', 'What happens at night and on weekends?',
];

/** Play a patient, polite beginner and see what they can reach. own: they also ask what the author of each fact had in mind. */
export function canvass(client, world, { own = false } = {}) {
  const eng = newEngagement(client), say = (person, q, extra) => { eng.people[person.id].today = 0; return ask(client, eng, person.id, q, extra); };
  for (let round = 0; round < 5; round++) {
    const shown = round >= 2 ? Object.keys(world.tables).filter((t) => eng.open.includes(t)).map((table) => ({ table })) : [];
    for (const person of client.people) {
      say(person, 'Thank you for making time. That sounds like a lot to carry.');
      // Somebody who is asked back picks the subject that comes closest.
      for (const q of QUESTIONS) { const turn = say(person, q, { shown }); if (turn.kind === 'unclear') say(person, `I mean ${turn.others[0].label}.`, { about: turn.others[0].id, picked: true, shown }); }
      if (own) for (const f of person.facts) if (!f.optional) for (const q of f.like ?? []) { if (knows(eng, f.id)) break; say(person, q, { shown }); }
    }
    for (const s of client.shadow ?? []) shadow(client, eng, s.id);
  }
  return eng;
}

export function validate(client, { spoilers = false } = {}) {
  const problems = [], say = (vague, exact) => problems.push(spoilers ? `${vague} (${exact})` : vague);
  const world = buildWorld(client), facts = allFacts(client), ids = new Set(facts.map((f) => f.id)), people = new Set(client.people.map((p) => p.id));
  if (ids.size !== facts.length) say('Two facts share a name', 'duplicate fact id');
  // Books
  const b = world.books, margin = b.net / b.revenue;
  if (!(b.revenue > 5000)) say('Revenue is implausibly small', b.revenue);
  if (margin < -0.12 || margin > 0.3) say('Profit is outside what a small business sees', margin.toFixed(2));
  for (const t of Object.values(world.tables)) for (const r of t.rows.slice(0, 50)) for (const c of t.columns) if (r[c.key] === undefined || (typeof r[c.key] === 'number' && Number.isNaN(r[c.key]))) { say('A table has an empty cell that should not be empty', `${t.id}.${c.key}`); break; }
  // Discovery
  const eng = canvass(client, world, { own: true }), plainly = canvass(client, world), sizes = {}, wanted = facts.filter((f) => !f.optional);
  if (wanted.filter((f) => knows(plainly, f.id)).length < wanted.length * 0.9) say('Too much can only be found by somebody who already knows what to ask', `${wanted.filter((f) => !knows(plainly, f.id)).map((f) => f.id).join(', ')}`);
  for (const table of Object.keys(world.tables)) if (!eng.open.includes(table) && !facts.some((f) => f.opens?.includes(table))) say('A table can never be opened', table);
  for (const f of facts) {
    for (const x of [...(f.when?.after ?? []), ...(f.when?.any ?? [])]) if (!ids.has(x)) say('A fact waits for something that does not exist', `${f.id} → ${x}`);
    for (const t of f.opens ?? []) if (!world.tables[t]) say('A fact opens a table that does not exist', `${f.id} → ${t}`);
    for (const t of f.tags ?? []) if (!mechanism(t)) say('A fact has an unknown tag', `${f.id} → ${t}`);
    if (!knows(eng, f.id) && !f.optional) say('A fact cannot be reached with sensible questions', f.id);
  }
  for (const t of client.truths) {
    const reach = t.proof.people.filter((id) => knows(eng, id));
    for (const id of t.proof.people) if (!ids.has(id)) say('Evidence points to a fact that does not exist', id);
    for (const d of t.proof.data) { const table = world.tables[d.table]; if (!table) say('Evidence points to a table that does not exist', d.table); else for (const f of d.fields ?? []) if (!column(table, f)) say('Evidence points to a column that does not exist', `${d.table}.${f}`); }
    for (const id of t.proof.docs ?? []) if (!client.docs.some((x) => x.id === id)) say('Evidence points to a document that does not exist', id);
    if (reach.length < 3) say('A problem has too few people who can point to it', `${t.id}: ${reach.length}`);
    if (!t.proof.data.some((d) => eng.open.includes(d.table))) say('A problem cannot be proved from records', t.id);
    if (!(world.costs[t.mechanism] > 300)) say('A problem costs too little to matter', `${t.id}: ${world.costs[t.mechanism]}`);
    const est = workOut(world, t.sizing).total, { low, high } = trueCost(world, t), near = Math.min(Math.max(est, low), high);
    sizes[t.id] = { est, low, high };
    if (Math.max(est / near, near / est) > 1.35) say('The worked estimate is too far from the truth', `${t.id}: ${Math.round(est)} against ${Math.round(low)}–${Math.round(high)}`);
    if ((t.hints ?? []).length < 3) say('A problem has fewer than three hints', t.id);
    if (!solution(t.solution)?.solves[t.mechanism]) say('A problem points to a solution that does not solve it', t.id);
    if (solution(t.solution)?.surface && !client.surfaces[t.solution]) say('A solution has no systems to build against', t.solution);
  }
  // Agreement: a careful proposal must be winnable, a careless one must not be.
  const deals = {};
  for (const t of client.truths) {
    const e = newEngagement(client); for (const f of facts) learn(e, f, f.seen ? 'saw' : 'said');
    const data = t.proof.data[0], shown = pin(e, { kind: 'data', table: data.table, spec: { table: data.table, op: 'count', where: data.fields?.length ? [{ f: data.fields[0], empty: false }] : [] }, title: 'records' });
    const finding = { id: 'f1', mechanism: t.mechanism, pins: [e.pins.find((p) => t.proof.people.includes(p.fact)).id, shown.id], monthly: Math.round(sizes[t.id].est) };
    e.findings.push(finding); e.people[client.negotiation.owner].trust = 7;
    const review = assess(client, world, e, finding);
    if (review.total < 0.9) say('A complete finding does not score well', `${t.id}: ${review.total}`);
    const n = client.negotiation, p = { ...blankProposal(client, finding), solution: t.solution, capture: 0.5, approval: 'risky', safeguards: SAFEGUARDS.map((x) => x.id), scope: [...new Set((n.asks ?? []).filter((a) => !a.solutions || a.solutions.includes(t.solution)).flatMap((a) => a.needs.scope ?? []))], champion: affectedBy(n, t.solution) ?? client.people[1].id, training: 3, metric: 'Something measured every week', exit: true };
    p.price = Math.min(n.budget.setup, Math.round(fairPrice(client, p, finding).high)); p.monthly = Math.round(n.budget.monthly * 0.6);
    const project = { proposal: p, rounds: [] }, left = concerns(client, e, p), turn = present(client, e, project);
    deals[t.id] = turn.decision;
    if (turn.decision !== 'yes') say('A careful proposal is turned down', `${t.id}: ${left.map((c) => c.id).join(', ')}`);
    const poor = { proposal: { ...blankProposal(client, finding), solution: t.solution, price: 9000, monthly: 900, capture: 0.95 }, rounds: [] };
    if (present(client, e, poor).decision === 'yes') say('A careless proposal is accepted', t.id);
  }
  const incidents = Object.entries(client.incidents ?? {});
  for (const t of client.truths) if (solution(t.solution)?.build && !(client.incidents?.[t.solution]?.length >= 4)) say('A pilot has fewer than four events', t.solution);
  for (const [, list] of incidents) for (const e of list) { if (!e.choices.some((c) => c.score === 1)) say('An event has no good answer', e.id); if (!people.has(e.by)) say('An event comes from somebody who does not work there', e.by); for (const c of e.choices) for (const who of Object.keys(c.trust ?? {})) if (!people.has(who)) say('A choice affects somebody who does not work there', `${e.id}: ${who}`); }
  return { ok: !problems.length, problems, world, sizes, deals, reached: Object.keys(eng.facts).length, of: facts.length };
}
