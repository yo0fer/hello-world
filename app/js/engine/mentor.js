// What an experienced colleague would point out right now. It reads only what the learner has done and learned so far.
// It does not know what is really wrong at a client, so it cannot give it away.
import { interviewReview } from './interview.js';
import { personOf } from './engagement.js';
import { mechanism, quiet, inWords } from './findings.js';
import { solution, offerLine } from './proposal.js';
import { WEEKS } from './pilot.js';
import { list, plural, pct, money } from './format.js';

const first = (p) => p.name.split(' ')[0], few = (people) => list(people.slice(0, 3).map(first)) + (people.length > 3 ? ' and others' : '');

/** Nobody helps with a final. */
export const silent = (client, eng) => !!client.final && eng.stage !== 'done';
/** The next useful things to do, most useful first: { title, text, to } where to is a stop on the way through the engagement. */
export function advice({ client, eng, project = null }) {
  if (silent(client, eng)) return [{ title: 'This one is yours', text: 'It is your final, so I will say nothing until it is over. Then I will tell you everything I saw.', to: null }];
  const out = [], tell = (title, text, to) => out.push({ title, text, to });
  ({ discovery, proposal, build, pilot, report, done }[eng.stage] ?? discovery)({ client, eng, project, tell });
  return out.slice(0, 3);
}

function discovery({ client, eng, tell }) {
  const talk = interviewReview(client, eng), met = client.people.filter((p) => eng.people[p.id].asked), rest = client.people.filter((p) => !eng.people[p.id].asked);
  const hard = eng.pins.filter((p) => p.spec || p.doc), heard = eng.pins.filter((p) => p.person && p.kind !== 'saw'), cold = met.find((p) => eng.people[p.id].trust < 3);
  if (!met.length) { tell(`Begin with ${first(personOf(client, client.brief.from))}`, 'Do not ask what the problem is. Ask them to walk you through a normal week, from the first contact with a customer to the last payment.', 'people'); return; }
  if (cold) tell(`${first(cold)} has closed up`, 'Leave your questions aside for a moment. Say back what you have understood, or put a record on the table that shows how much work they carry.', 'people');
  if (talk.pitches) tell('Keep your ideas for later', `You have offered a fix ${plural(talk.pitches, 'time')} already. People stop explaining once they feel sold to. Ask what they have tried before.`, 'people');
  if (met.length < Math.min(3, client.people.length)) tell('Talk to somebody who does the work', `So far you have the view of ${few(met)}. ${few(rest)} ${rest.length === 1 ? 'sees' : 'see'} the same days from another side. Ask each of them about the same thing and compare.`, 'people');
  if (talk.questions >= 5 && talk.open < 0.5) tell('Ask fewer yes-or-no questions', `${pct(talk.open)} of your questions were open. “Tell me about the last time that happened” brings a story, and stories bring causes.`, 'people');
  if (talk.questions >= 6 && !talk.further) tell('Stay with what they say', 'You go from one question to the next. When an answer has something in it, go on from there: “And then?”, “Why is that?”, “How often does that happen?”', 'people');
  if (met.length >= 2 && !eng.shadowed.length && client.shadow.length) tell('Go and watch the work', 'You only have what people say about it. Standing next to somebody for half an hour shows what they no longer notice.', 'people');
  if (heard.length >= 2 && !hard.length) tell('Look for a number', `You have ${plural(heard.length, 'thing')} that people told you, and no record that shows any of them. Pick the one that matters most, and count it.`, 'records');
  const f = eng.findings;
  if (!f.length && eng.pins.length >= 5) tell('Write your first finding', `${plural(eng.pins.length, 'note')} are enough to begin. Say what goes wrong, how you know, and what it costs. Writing it down shows you what is missing.`, 'findings');
  for (const x of f) {
    const pins = x.pins.map((id) => eng.pins.find((p) => p.id === id)).filter(Boolean), people = pins.some((p) => p.person), records = pins.some((p) => p.spec || p.doc), name = mechanism(x.mechanism)?.name;
    if (!name) { tell('Name the cause', 'One of your findings has no cause yet. What would have to change so that it stops happening?', 'findings'); continue; }
    if (people && !records) tell('Find the record that shows it', `“${name}” rests on what people told you. If it is true, it has left a trace. Which record would show it, and which would prove you wrong?`, 'records');
    else if (records && !people) tell('Ask why it happens', `The records point to “${name}”, but they do not say why. Take the number to the person who does that work.`, 'people');
    else if (!pins.length) tell('Attach your evidence', `“${name}” has nothing behind it yet. Choose the two or three notes that would convince a doubtful owner.`, 'findings');
    if (!x.monthly) tell('Work out what it costs', `Without a monthly figure the owner cannot compare “${name}” with anything else. Take low numbers and say so.`, 'findings');
  }
  if (f.some((x) => x.mechanism && x.monthly) && !eng.diagnosis.attempts) tell('Have your findings reviewed', 'Better I find the hole in it than the owner.', 'findings');
  else if (eng.diagnosis.results && !quiet(client) && eng.diagnosis.results.each.every((r) => !r.truth)) tell('Start from the money', 'What you have written down does not hold yet. Follow one customer from the first contact to the last payment, and look for the place where time, work or money gets lost.', 'records');
  else if (eng.diagnosis.results) tell('Decide which one to fix first', 'The best first project is small, visible within a month, and wanted by the person who will use it.', 'proposal');
}

function proposal({ client, project, tell }) {
  const last = project?.rounds?.at(-1), owner = personOf(client, client.negotiation.owner);
  if (!last) {
    tell('Answer the worries before they come', `Read your offer as ${first(owner)} would. What will it cost me? What happens when it gets something wrong? Who looks after it when you are gone? How will I know that it worked?`, 'proposal');
    tell('Make the first step small', 'A pilot with an end date is easy to say yes to. Leave the second half of your ideas for later, and say that you are doing so.', 'proposal');
    return;
  }
  if (last.decision === 'yes') { tell('They said yes', 'Write down what exactly was agreed, then build that and nothing more.', 'build'); return; }
  const said = last.lines.slice(0, 2).map((l) => `${first(personOf(client, l.by) ?? owner)}: “${l.text}”`).join(' ');
  if (last.decision === 'no') { tell('A no is information', 'Find out whether it was the problem, the price, the risk or the moment. Then choose a smaller first step, or another finding.', 'findings'); return; }
  tell('Answer what they said, not the price', `${said} A discount does not answer a worry. Change the part of the offer that does.`, 'proposal');
  if (last.stuck?.length) tell('You have heard this one before', 'They raised the same point twice. Something in your offer has to change, not just the words.', 'proposal');
}

function build({ project, tell }) {
  const b = project?.build, t = b?.tests, open = (t?.checks ?? []).filter((c) => !c.passed), danger = open.filter((c) => c.critical);
  if (!b?.runs) { tell('Run it before you change it', 'The first version does almost nothing, and the tests will say so. That list is your plan. Work through it from the top.', 'build'); return; }
  if (!t) { tell('Get it to load first', 'Python stopped before it could run a single case. Go to the line it names. Most often it is a missing colon, bracket or indent.', 'build'); return; }
  if (t.mode === 'accept' && !t.passed) { tell('Think about unusual days', 'It passes the cases you can see and fails some you cannot. What have you not tried? Two things at once, a missing detail, another language, a system that does not answer, somebody who is upset.', 'build'); return; }
  if (danger.length) tell(`First: ${danger[0].name}`, `${danger[0].hits} of ${danger[0].total}. This one protects customers, so it comes before everything else. Open one failing case and read what your program did, step by step.`, 'build');
  else if (open.length) tell(`Next: ${open[0].name}`, `${open[0].hits} of ${open[0].total}. Take one failing case, say in a sentence what should have happened, and find the line where it goes another way.`, 'build');
  if (b.runs >= 12 && open.length && (b.history ?? []).slice(-6).every((x) => x.score <= b.best)) tell('Step back for a minute', `You have run it ${b.runs} times and the last few changes did not help. Look at “Pieces you can use”, or explain the failing case aloud to somebody who does not program.`, 'build');
  if (t.passed && !b.accepted) tell('Take the acceptance test', 'It works on the cases you know. Now see whether it works on cases you have never seen, which is what every working day is.', 'build');
  if (b.accepted) tell('Go live', 'It is accepted. Tell the people who will use it what it does, what it does not do, and whom to call.', 'pilot');
}

function pilot({ project, tell }) {
  const weeks = (project?.pilot?.weeks ?? []).filter(Boolean), last = weeks.at(-1);
  if (!project?.pilot?.plan) tell('Plan for the bad day', 'Before you switch it on, write down how you would notice that it goes wrong, who can stop it, and what happens to customers in the meantime.', 'pilot');
  if (last?.harms?.length) tell('Repair, then improve', `${plural(last.harms.length, 'mistake')} reached somebody last week. Tell the owner before they hear it from a customer. Then fix the cause before the next week starts.`, 'pilot');
  if (weeks.length < WEEKS) tell(`Week ${weeks.length + 1} of ${WEEKS}`, 'Look at what it did every day, not only at the total. The strange cases are where you learn something.', 'pilot');
}
function report({ tell }) {
  tell('Say how you know', 'A better month proves little by itself. Compare with the same weeks for people who did not get it, or say plainly that you could not.', 'report');
  tell('Give a range', 'Two numbers you can defend are worth more than one that impresses. Name what else could explain the change.', 'report');
}
function done({ eng, project, tell }) {
  if (!eng.debriefed) tell('Read the debrief', 'It shows what was really going on, and what you could have seen earlier.', 'debrief');
  if (!project?.reflection) tell('Write down one thing', 'What would you do differently? Two sentences, while you still remember. They go into your case study.', null);
  tell('Take it into real life', 'Which part of this did you do well enough to try with a real business this month?', null);
}

/** Everything the learner can see, in words, for an AI that plays the mentor. Causes stay out of it until the debrief has been read. */
export function situation({ client, eng, project = null }) {
  const who = (id) => personOf(client, id)?.name ?? 'the records', met = client.people.filter((p) => eng.people[p.id].asked), rest = client.people.filter((p) => !eng.people[p.id].asked), lines = [], add = (...x) => lines.push(...x);
  add(`Client (fictional, for practice): ${client.name}, ${client.industry}, ${client.place}. Difficulty ${client.tier} of 4. Day ${eng.day + 1}, ${(eng.minutes / 60).toFixed(1)} hours used.`, `What the owner asked for: ${client.brief.ask.replace(/\s+/g, ' ').slice(0, 900)}`, `Stage: ${eng.stage}.`);
  add(`Talked to: ${met.map((p) => `${p.name}, ${p.role} (${plural(eng.people[p.id].asked, 'question')}, trust ${eng.people[p.id].trust.toFixed(0)} of 10)`).join('; ') || 'nobody yet'}. Not yet: ${rest.map((p) => `${p.name}, ${p.role}`).join('; ') || 'nobody'}.`);
  if (eng.pins.length) add('Notes so far:', ...eng.pins.slice(-30).map((p) => `- ${inWords(p)} (${p.person ? who(p.person) + (p.kind === 'saw' ? ', seen by the learner' : '') : 'records'})`));
  if (eng.findings.length) add('Findings the learner has written:', ...eng.findings.map((f) => `- ${mechanism(f.mechanism)?.name ?? 'no cause yet'}: ${f.words || 'no words yet'} ${f.monthly ? `Estimated at ${money(f.monthly)} a month.` : 'Not sized.'} Evidence attached: ${f.pins.length}.`));
  const p = project?.agreed ?? project?.rounds?.at(-1)?.offer ?? project?.proposal; if (p?.solution) add(`Proposal: ${solution(p.solution)?.name}. ${offerLine(p)}.`);
  for (const r of project?.rounds ?? []) add(`Round ${r.round} (${r.decision}): ${r.lines.map((l) => `${who(l.by)}: “${l.text}”`).join(' ')}`);
  const b = project?.build; if (b?.tests) add(`The program: ${b.tests.score} of 100 after ${plural(b.runs, 'run')}. Failing: ${b.tests.checks.filter((c) => !c.passed).map((c) => `${c.name} (${c.hits} of ${c.total})`).join('; ') || 'nothing'}.`, 'Their code now:', b.source.slice(0, 5000));
  const weeks = (project?.pilot?.weeks ?? []).filter(Boolean); if (weeks.length) add(`Live for ${plural(weeks.length, 'week')}. Mistakes that reached somebody: ${weeks.reduce((n, w) => n + w.harms.length, 0)}.`);
  if (eng.stage === 'done' && eng.debriefed) add('The learner has read the debrief, so you may talk about the causes:', ...client.truths.map((t) => `- ${t.title}: ${t.rootCause}`));
  return lines.join('\n').slice(0, 24000);
}
