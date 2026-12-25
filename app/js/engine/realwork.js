// Real clients, workshops and the application. All of it is typed in by the learner, so this file can only say how well
// something is backed up, and what would make it stronger. Practice never gets in.
import { clamp } from './rng.js';
import { addDays, diffDays, longDate, niceDate } from './dates.js';
import { plural } from './format.js';
import { has, inUnit, clientName, realResult, isConfirmed, realStatus, realChange, realQuestions } from './portfolio.js';

/** The pilot communities, as reported at the launch on November 23, 2026. OpenAI can change them at any time. */
export const COMMUNITIES = ['Atlanta, GA', 'Austin, TX', 'Charleston, SC', 'Charlotte, NC', 'Chicago, IL', 'Cleveland, OH', 'Fargo, ND', 'Houston, TX', 'Incline Village, NV', 'Jackson, MS', 'Kansas City, MO', 'Los Angeles, CA', 'Madison, WI', 'Nashville, TN', 'New York, NY', 'Oklahoma City, OK', 'Olympia, WA', 'Seattle, WA', 'South Bend, IN', 'St. Louis, MO'];
/** What the form lets people tick, and where this academy looks for evidence. */
export const ABILITIES = [
  { id: 'automation', name: 'Workflow automation', c: ['automation'], lesson: 'trigger-decide-act' }, { id: 'coding', name: 'Coding', c: ['automation'], lesson: 'python' }, { id: 'tools', name: 'Building AI tools', c: ['ai'], lesson: 'agents' }, { id: 'marketing', name: 'Marketing', c: [], lesson: 'marketing' },
  { id: 'sales', name: 'Sales', c: ['client'], lesson: 'agreeing' }, { id: 'operations', name: 'Operations', c: ['analysis', 'diagnosis'], lesson: 'follow-the-work' }, { id: 'data', name: 'Data analysis', c: ['analysis', 'measurement'], lesson: 'reading-records' }, { id: 'training', name: 'AI training', c: ['teaching'], lesson: 'workshop' },
];
export const KINDS = [{ id: 'business', name: 'A business' }, { id: 'group', name: 'A club, charity or community group' }, { id: 'person', name: 'A person I know' }];
export const PROOFS = [{ id: 'email', name: 'In an email' }, { id: 'text', name: 'In a text message' }, { id: 'letter', name: 'In a letter' }, { id: 'form', name: 'In a form I sent them' }];

const RANK = ['confirmed', 'claimed', 'running', 'planned'];
export const ranked = (projects) => [...projects].sort((a, b) => RANK.indexOf(realStatus(a).id) - RANK.indexOf(realStatus(b).id) || (a.made < b.made ? 1 : -1));
const called = (r) => r.name || 'your project';

/** The one thing to do next for one project. */
export function nextFor(r, today) {
  if (isConfirmed(r)) return null;
  if (!has(r.name)) return { title: 'Say who you are helping', text: 'A name is enough to begin with.' };
  if (!has(r.before)) return { title: `Write down today’s number for ${called(r)}`, text: 'Before you change anything. Ten minutes now decide whether you will have a result or only an opinion.' };
  if (!has(r.did)) return { title: `Make the smallest thing that helps ${called(r)}`, text: 'One task, one person, finished in ten to twenty hours. Then write here what you made.' };
  if (!has(r.live)) return { title: `When did ${called(r)} start using it?`, text: 'Fill in the date. Four weeks later you measure again.' };
  if (!has(r.after)) { const due = addDays(r.live, 28); return due > today ? { title: `Measure again at ${called(r)} on ${niceDate(due)}`, text: 'Four weeks of ordinary use, counted in the same way as before. Drop in until then, and fix what annoys them.' } : { title: `Measure again at ${called(r)}`, text: 'It has been in use for four weeks. Count it in the same way as before.' }; }
  if (!has(r.changed)) return { title: `Ask what is different at ${called(r)}`, text: 'What do they do now that they could not do before? Write down their words.' };
  return { title: `Ask ${called(r)} to confirm it in writing`, text: 'Two sentences by email or text are enough. After that nobody has to take your word for it.' };
}
/** The one thing to do next, over everything real. */
export function nextReal(projects, application, today) {
  const a = application ?? {}, w = a.workshops ?? [];
  if (!projects.length) return { title: 'Find somebody to help', text: 'Ask three people you know what they hated doing at work last week. One yes is enough, and you do not need to be ready to listen for an hour.', href: '#lesson-first-real', button: 'How to ask', add: true };
  const open = ranked(projects).filter((r) => !isConfirmed(r)), sure = projects.some(isConfirmed), late = w.find((x) => has(x.date) && !has(x.used) && diffDays(x.date, today) >= 10);
  if (!sure && open.length) return { ...nextFor(open[0], today), href: '#real-' + open[0].id, button: 'Open the project' };
  if (late) return { title: 'Ask your workshop guests whether they used it', text: `It has been ${diffDays(late.date, today)} days. One line to each of them is enough: “Did you use it? What for?”`, workshop: late.id, button: 'Write down the answers' };
  if (!w.length) return { title: 'Run one workshop for real people', text: 'Partners run one every month. Five people in a library are enough for the first time.', href: '#lesson-workshop', button: 'Plan it' };
  if (!a.sent) return { title: 'Finish your application', text: 'You have a real result that somebody confirmed. Go through the questions below and send it.', to: 'apply', button: 'Go to the questions' };
  if (open.length) return { ...nextFor(open[0], today), href: '#real-' + open[0].id, button: 'Open the project' };
  return { title: 'Carry on with the next one', text: 'Every real project makes you better at the job, whatever comes of the application.', add: true };
}

const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? t.replace(/^./, (c) => c.toUpperCase()).replace(/[^.!?…”"]$/, '$&.') : ''; }, gap = (v, what) => (has(v) ? sentence(v) : `[${what}]`);
/** A first draft for the question that decides. It says only what the learner wrote down, and leaves gaps where nothing is known. */
export function storyDraft(r) {
  const c = realChange(r), same = has(r.afterHow) && !/^the same/i.test(r.afterHow) ? '' : ', counted in the same way';
  return [gap(r.who, 'who they are and what they do'), has(r.before) && has(r.metric) ? `${sentence(`${r.metric}: ${inUnit(r.unit, r.before)} before I started`)}` : '[the number from before]', gap(r.problem, 'what you found out by looking'), gap(r.did, 'what you made, in their words'),
    c ? `Afterwards it was ${inUnit(r.unit, r.after)}${same}${has(r.afterFrom) && has(r.afterTo) ? `, from ${longDate(r.afterFrom)} to ${longDate(r.afterTo)}` : ''}.` : '[the number from after, and how you know]', gap(r.changed, 'what is different for them now'), has(r.used) ? `It was still in use on ${longDate(r.used)}.` : null].filter(Boolean).join(' ');
}
const EMPTY = /leverag|synerg|transform|revolution|cutting.edge|seamless|state-of-the-art|passionate|innovative|empower/i, count = (t) => (String(t).trim().match(/\S+/g) ?? []).length;
export function storyChecks(text, practice = []) {
  const t = String(text ?? ''), n = count(t), low = t.toLowerCase(), named = practice.find((x) => x && low.includes(x.toLowerCase()));
  return [{ name: `Between 70 and 220 words. It has ${n}`, ok: n >= 70 && n <= 220 }, { name: 'A number from before, and one from after', ok: /\d[\s\S]*\D\d/.test(t) }, { name: 'No gaps left in [brackets]', ok: !/\[[^\]]*\]/.test(t) && n > 0 }, { name: 'No empty words', ok: !EMPTY.test(t) }, { name: named ? `${named} is a practice client. This has to be about somebody real` : 'About somebody real, not a practice client', ok: !named && n > 0 }];
}
const COMMON = new Set(['bright', 'harbor', 'corner', 'little', 'garden', 'golden', 'silver', 'market', 'family', 'summit', 'valley', 'river', 'north', 'south', 'main', 'green', 'copper', 'sunny', 'village', 'pedal']);
/** What gives a practice client away: the name, or its first word when no real client shares it. */
export function practiceWords(clients, projects = []) {
  const real = projects.map((r) => `${r.name ?? ''} ${r.alias ?? ''}`.toLowerCase()).join(' '), first = (name) => { const w = name.split(/\s+/); return COMMON.has(w[0].toLowerCase()) || w[0].length < 5 ? w.slice(0, 2).join(' ') : w[0]; };
  return [...new Set(['Pedal & Post', 'Pedal and Post', ...clients.flatMap((c) => [first(c.short ?? c.name), first(c.name)])])].filter((x) => !real.includes(x.toLowerCase()));
}
export const isLink = (s) => /^https:\/\/[^\s/]+\.[^\s]+$/.test(String(s ?? '').trim());
/** What the application asks for, and how far each answer is. */
export function applicationPoints({ application, projects, link, practice }) {
  const a = application ?? {}, told = has(a.story) && storyChecks(a.story, practice).every((c) => c.ok), result = projects.some(realResult), sure = projects.some(isConfirmed);
  return [
    { id: 'place', name: 'Your city, and whether you can be there in person', ok: has(a.city) && a.inPerson === 'yes' },
    { id: 'days', name: 'Four full days a month, and a workshop', ok: a.days === 'yes' },
    { id: 'story', name: 'A real problem you solved with AI', ok: told && result, note: !result ? 'This needs a real project with a number from before and a number from after.' : !told ? 'Your project is ready to be told. Six sentences are enough.' : sure ? 'Confirmed by the client. This is as strong as it gets.' : 'Ready. It gets stronger when the client confirms it in writing.' },
    { id: 'link', name: 'One link that shows your work', ok: isLink(link) },
    { id: 'skills', name: 'The skills you bring', ok: (a.skills ?? []).length > 0 },
  ];
}
/** The answers as text, to paste into the form one by one. */
export function answers({ application, about, projects }) {
  const a = application ?? {}, name = (id) => ABILITIES.find((x) => x.id === id)?.name, words = projects.filter((r) => isConfirmed(r) && r.confirmed.may === 'yes');
  return [
    ['Name', about?.name], ['City', has(a.city) ? `${a.city}${a.inPerson === 'yes' ? '. I can work there in person.' : a.inPerson === 'no' ? '. I cannot work there in person at the moment.' : ''}` : ''], ['Four full days a month of free, hands-on help, plus a monthly workshop', { yes: 'Yes', notyet: 'Not yet', more: 'I would need to learn more' }[a.days]],
    ['A real problem I solved with AI, what I did, and what changed', a.story], ['Link', a.link || about?.link], ['Skills', (a.skills ?? []).map(name).filter(Boolean).join(', ')], ['Who I would work with on my first community day, and on what', a.firstDay], ['What people say', words.map((r) => `“${r.confirmed.text.trim()}” ${r.named === 'yes' ? `${r.confirmed.by}, ` : ''}${clientName(r)}`).join('\n\n')],
  ].filter(([, v]) => has(v));
}
export const asForm = (x) => `# My answers for OpenWorks\n\n${answers(x).map(([k, v]) => `## ${k}\n\n${v}`).join('\n\n')}\n`;

/** Dates to aim for, counted from the day the learner started. */
export function plan(started, { projects, application }) {
  const from = has(started) ? started.slice(0, 10) : null, a = application ?? {}, by = (week) => (from ? addDays(from, week * 7 - 1) : null);
  return [
    { by: by(3), text: 'Ask three people whether you may watch them work', ok: projects.length > 0 }, { by: by(4), text: 'Write down one number, before you change anything', ok: projects.some((r) => has(r.before)) }, { by: by(5), text: 'Have something small in use', ok: projects.some((r) => has(r.did) && has(r.live)) },
    { by: by(7), text: 'Run one workshop', ok: (a.workshops ?? []).length > 0 }, { by: by(9), text: 'Measure again, and have it confirmed in writing', ok: projects.some(isConfirmed) }, { by: by(9), text: 'Send the application', ok: has(a.sent) },
  ];
}

/* What real work says about the learner. Nothing counts before somebody else has confirmed it. */
export function fromReal(r) {
  if (!isConfirmed(r)) return [];
  const out = [], add = (c, score, what) => out.push({ c, score: clamp(score, 0, 1), source: 'real-' + r.id, tier: 2, real: true, what: `${clientName(r)}: ${what}` });
  add('client', 0.9, 'agreed, delivered and confirmed'); add('measurement', 1 - 0.1 * Math.min(5, realQuestions(r).length), 'measured before and after');
  if (has(r.asked)) add('discovery', has(r.problem) ? 0.85 : 0.6, 'found out what was needed'); if (has(r.asked) && has(r.problem)) add('diagnosis', 0.8, 'saw what was behind the request');
  if (has(r.did)) add('design', 0.8, 'chose something they could live with'); if (has(r.starts) && (has(r.looks) || has(r.writes))) add('automation', 0.85, 'a working solution');
  if (has(r.thinks)) add('ai', has(r.checks) ? 0.85 : 0.6, has(r.checks) ? 'an AI step that a person checks' : 'an AI step that nobody checks'); if (has(r.care)) add('safety', 0.8, 'customers’ information protected');
  if (has(r.worth) && has(r.worthHow)) add('sizing', 0.8, 'worked out what it is worth'); if (has(r.used) && has(r.live) && diffDays(r.live, r.used) >= 28) add('change', 0.9, 'still in use after a month');
  return out;
}
/** A workshop counts as real once somebody who was there can be asked about it. */
export function fromWorkshop(w) {
  const n = +w.people || 0; if (!n || !has(w.date)) return [];
  const made = clamp((+w.made || 0) / n, 0, 1), used = has(w.used) ? clamp((+w.used || 0) / n, 0, 1) : null, brief = has(w.talked) ? +w.talked <= 20 : false;
  return [{ c: 'teaching', score: 0.25 + 0.3 * made + (brief ? 0.15 : 0) + (used == null ? 0 : 0.1 + 0.2 * Math.min(1, used / 0.5)), source: 'workshop-' + w.id, tier: n >= 8 && used != null ? 3 : 2, real: has(w.host), what: `Workshop, ${longDate(w.date)}: ${plural(n, 'person', 'people')}, ${+w.made || 0} left with something that worked${used == null ? '' : `, ${+w.used} used it afterwards`}` }];
}
export function workshopQuestions(w, today) {
  const q = [], n = +w.people || 0;
  if (!has(w.host)) q.push('Who could confirm that it took place? The librarian, the club, the chamber of commerce?');
  if (has(w.date) && !has(w.used)) q.push(diffDays(w.date, today) >= 10 ? 'Ask them now whether they have used it, and what for.' : `Ask them on ${niceDate(addDays(w.date, 10))} whether they have used it.`);
  if (has(w.talked) && +w.talked > 20) q.push('You talked for more than twenty minutes. Which part could they do themselves next time?');
  if (n && has(w.made) && +w.made < n * 0.7) q.push('Several people left without a result. What stopped them: the task, the device, or the time?');
  return q;
}
export const workshopLine = (w) => [has(w.date) ? longDate(w.date) : null, has(w.place) ? w.place : null].filter(Boolean).join(', ');
export function workshopFacts(w) { return [['People', w.people], ['Left with something that worked', w.made], ['Minutes I talked', w.talked], ['Used it ten days later', w.used], ['Can confirm it', w.host]].filter(([, v]) => has(v)).map(([k, v]) => [k, String(v)]); }
