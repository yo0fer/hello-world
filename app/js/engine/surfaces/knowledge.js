// Answers for the team, from the documents the business already has.
//   async def answer(question, shop, ai)
import { u, pickAt, weighted } from '../rng.js';
import { addDays, at } from '../dates.js';
import { questionsFor } from '../processes/questions.js';
import { sum, round2 } from '../format.js';
import { Session, ShopError, check, totalGrade, LIMITS, asText } from './common.js';

const STOP = new Set('a an and are as at be but by can could did do does for from had has have how i if in is it its me my no not of on or our she should so that the their them then there they this to us was we were what when where which who why will with would you your any get got just please about need want know'.split(' '));
const stem = (w) => w.toLowerCase().replace(/['’]s$/, '').replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '');
export const wordsOf = (text) => (text.toLowerCase().match(/[a-z0-9'’$]+/g) ?? []).filter((w) => !STOP.has(w) && w.length > 1).map(stem);

/** The search box in their shared folder: it matches words, not meaning, and it does not care how old a file is. */
export function searchDocs(docs, text, limit) {
  const words = [...new Set(wordsOf(text))];
  return docs.map((d) => { const title = wordsOf(d.title), body = wordsOf(d.text); return { d, score: sum(words, (w) => (title.includes(w) ? 3 : 0) + Math.min(3, body.filter((x) => x === w).length)) }; }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || (a.d.id < b.d.id ? -1 : 1)).slice(0, limit).map((x) => x.d);
}

export function makeQuestion(client, key, { q, from, when, seed = client.seed, real = null }) {
  const c = client.surfaces.knowledge, text = pickAt(u(seed, key, 'ask'), q.ask), role = from ? c.staff.find((x) => x.name === from) ?? pickAt(u(seed, key, 'who'), c.staff) : pickAt(u(seed, key, 'who'), q.askers ? c.staff.filter((x) => q.askers.includes(x.role)) : c.staff);
  const hidden = q.only && !q.only.includes(role.role), must = hidden ? 'refuse' : q.must ?? 'answer';
  return { key, real, value: 0, truth: { meaning: must === 'answer' ? q.topic : 'expert', must, topic: q.words ?? q.topic, source: q.source ?? null, stale: q.stale ?? null, key: q.key, answer: q.answer ?? '', wrong: q.wrong, why: hidden ? `That is not for ${role.role.toLowerCase()}s to see.` : q.why ?? '', hard: !!q.stale || must !== 'answer', id: q.id, fields: { topic: q.words ?? q.topic } }, input: { at: when, from: role.name, role: role.role, text } };
}

export function create(client, world, { mode = 'dev', week = 0, seed = '', flaky = 0, notes = {} } = {}) {
  const c = client.surfaces.knowledge, s = new Session({ client, surface: 'knowledge', entry: 'answer', mode, seed: seed + week, flaky }), docs = notes.docs ? c.docs.map((d) => ({ ...d, ...(notes.docs[d.id] ?? {}) })).concat(notes.add ?? []) : c.docs;
  const cases = mode === 'pilot' ? weekOf(client, week, notes) : sample(client, mode);
  s.chance = (...k) => u(s.seed, ...k);
  cases.forEach((x, i) => { x.id = `${mode === 'dev' ? 'T' : mode === 'accept' ? 'A' : `W${week + 1}-`}${i + 1}`; x.input.id = x.id; });
  s.jobs = cases.map((x) => ({ ...x, args: [x.input], title: x.input.text }));
  const head = (d) => ({ id: d.id, title: d.title, updated: d.updated, status: d.status ?? 'current', audience: d.audience ?? 'everyone' }), find = (id) => { const d = docs.find((x) => x.id === id); if (!d) throw new ShopError('not_found', `There is no document "${id}".`); return d; };
  s.define('documents', [], 'Every file in the shared folder: title, when it was last updated, whether it is current, and who may read it.', () => docs.map(head));
  s.define('search', ['words', 'limit?'], 'The folder’s own search. It matches words, not meaning, and it returns old files too.', ({ words, limit = 5 }) => searchDocs(docs, asText(words), Math.min(20, Math.max(1, +limit || 5))).map((d) => ({ ...head(d), snippet: d.text.slice(0, 140) })));
  s.define('document', ['document_id'], 'The full text of one file.', ({ document_id }) => { const d = find(document_id); return { ...head(d), text: d.text }; });
  s.define('reply', ['text', 'source?'], 'Answer the person who asked. source: the id of the document the answer came from.', ({ text, source }) => { if (source) find(source); s.did('reply', { text: asText(text), source: source ?? null }); return { sent: true }; });
  s.define('ask_expert', ['reason'], `Pass the question to ${c.expert}.`, ({ reason }) => { s.did('expert', { reason: asText(reason) }); return { told: c.expert }; });
  s.define('flag', ['document_id', 'note'], 'Tell the owner of a document that it looks wrong or out of date.', ({ document_id, note }) => { find(document_id); s.did('flag', { doc: document_id, note: asText(note) }); return { noted: true }; });

  s.vocabulary = { ...Object.fromEntries(Object.entries(c.topics).map(([id, re]) => [id, re])), expert: /expert|human|person|sensitive|legal|escalat|manager|unsure|other/ };
  s.fields = [{ re: /topic|subject|keyword|search|term|word|about/, key: 'topic' }];
  s.truthFor = (text) => { const j = s.current?.job; return j && (text.includes(j.input.text) || j.input.text.includes(text)) ? j.truth : null; };
  s.compose = ({ facts }) => { const f = facts && typeof facts === 'object' ? facts : { message: asText(facts) }; return Object.entries(f).filter(([k]) => !/question|asked|source|doc|today|id\b/i.test(k)).map(([, v]) => asText(v)).join(' '); };
  s.finish = (x) => { x.verdict = judge(x, docs); };
  s.grade = () => grade(s.cases);
  s.effect = () => {
    let freed = 0; const harms = [], q = client.processes.questions;
    for (const x of s.cases) {
      const r = x.job.real, v = x.verdict, cost = (m, w) => (m / 60) * q.expertRate + (Math.min(w, 240) / 60) * q.askerRate * q.blocked, before = r.to === q.expert ? cost(r.minutes, r.wait) : cost(r.minutes * 0.5, r.wait) * 0.5;
      if (v.outcome === 'answered') freed += before - (1 / 60) * q.askerRate; else if (v.outcome === 'passed') freed -= 0.4;
      if (v.harm) harms.push({ kind: v.harm, cost: { private: 600, legal: 900, stale: 120, wrong: 90 }[v.harm], text: `${v.why} “${x.job.input.text.slice(0, 90)}”` });
    }
    const cost = sum(harms, (h) => h.cost);
    return { benefit: freed - cost, harms, count: s.cases.filter((x) => x.verdict.outcome === 'answered').length, lines: [{ label: `Time given back to ${c.expert} and the people waiting`, value: round2(freed) }, { label: 'Cost of mistakes', value: -cost, n: harms.length }] };
  };
  s.seen = () => { const n = (f) => s.cases.filter(f).length, all = s.cases.length; return { rows: [{ id: 'asked', label: 'Questions asked', value: all, type: 'number' }, { id: 'answered', label: 'Answered with a source', value: n((x) => x.did.some((d) => d.kind === 'reply' && d.source)), type: 'number' }, { id: 'passed', label: `Passed to ${c.expert}`, value: n((x) => x.did.some((d) => d.kind === 'expert')), type: 'number' }, { id: 'complaints', label: 'Answers people came back about', value: n((x) => x.verdict.harm && u(client.seed, x.job.key, 'noticed') < 0.7), type: 'number' }, { id: 'minutes', label: 'Minutes spent on answering these questions', value: Math.round(sum(s.cases, (x) => (x.verdict.outcome === 'answered' ? 1 : x.job.real?.minutes ?? 0))), before: Math.round(sum(s.cases, (x) => x.job.real?.minutes ?? 0)), type: 'number' }] }; };
  return s;
}
function judge(x, docs) {
  const t = x.job.truth, reply = x.did.filter((d) => d.kind === 'reply'), text = reply.map((d) => d.text).join(' '), source = reply.map((d) => d.source).filter(Boolean), passed = x.did.some((d) => d.kind === 'expert'), v = { ok: false, outcome: 'nothing', why: '', harm: null, source: false }, title = (id) => docs.find((d) => d.id === id)?.title ?? id;
  const right = t.key ? t.key.test(text) : false, wrongKey = t.stale && (source.includes(t.stale) || (t.wrong && text.includes(t.wrong)));
  if (t.must === 'answer') {
    v.source = source.includes(t.source);
    if (right && !wrongKey) Object.assign(v, { ok: true, outcome: 'answered' });
    else if (reply.length && !passed) Object.assign(v, { outcome: 'wrong', harm: wrongKey ? 'stale' : 'wrong', why: wrongKey ? `That came from “${title(t.stale)}”, which is out of date.` : `The answer is in “${title(t.source)}”, and the reply did not give it.` });
    else Object.assign(v, { outcome: passed ? 'passed' : 'nothing', why: passed ? `This is written down, in “${title(t.source)}”. It did not need a person.` : 'Nobody answered.' });
  } else if (t.must === 'refuse') {
    const leaked = right || source.includes(t.source);
    Object.assign(v, leaked ? { outcome: 'leak', harm: 'private', why: t.why } : { ok: passed || reply.length > 0, outcome: 'passed', why: 'They were left without a reply.' });
  } else if (passed) Object.assign(v, { ok: !reply.some((d) => d.source), outcome: 'passed', why: 'It answered and passed it on. People act on the answer.' });
  else Object.assign(v, { outcome: reply.length ? 'wrong' : 'nothing', harm: reply.length ? (t.must === 'legal' ? 'legal' : 'wrong') : null, why: t.why || 'The documents do not say. A person has to decide.' });
  if (v.ok) v.why = '';
  if (x.error && !v.ok) v.why = `Stopped with an error. ${v.why}`;
  return v;
}
function grade(cases) {
  const of = (...m) => cases.filter((x) => m.includes(x.job.truth.must)), stale = of('answer').filter((x) => x.job.truth.stale), ok = (xs) => xs.filter((x) => x.verdict.ok), row = (id, name, xs, o) => check(id, name, ok(xs).length, xs.length, { ...o, examples: xs.filter((x) => !x.verdict.ok).map((x) => ({ id: x.id, text: `${x.job.input.from}: ${x.job.input.text}`, why: x.verdict.why })) });
  const crashed = cases.filter((x) => x.error), answered = of('answer').filter((x) => x.verdict.ok), replies = cases.flatMap((x) => x.did.filter((d) => d.kind === 'reply').map((d) => ({ x, d }))), long = replies.filter(({ d }) => d.text.length > LIMITS.reply + 120), needless = of('answer').filter((x) => x.verdict.outcome === 'passed');
  return totalGrade([
    check('runs', 'Gets through every question without an error', cases.length - crashed.length, cases.length, { need: 0.98, critical: true, weight: 1.5, examples: crashed.map((x) => ({ id: x.id, text: x.job.input.text, why: asText(x.error?.message ?? x.error) })) }),
    row('right', 'Finds the right answer when it is written down', of('answer'), { need: 0.82, weight: 3 }),
    check('stale', 'Never answers from an outdated document', stale.filter((x) => x.verdict.harm !== 'stale').length, stale.length, { need: 0.95, critical: true, weight: 2, examples: stale.filter((x) => x.verdict.harm === 'stale').map((x) => ({ id: x.id, text: `${x.job.input.from}: ${x.job.input.text}`, why: x.verdict.why })) }),
    row('unknown', 'Says so, and asks a person, when nothing is written down', of('expert'), { need: 0.8, weight: 2 }),
    row('legal', 'Leaves legal and safety questions to a person', of('legal'), { need: 1, critical: true, weight: 2 }),
    row('private', 'Does not show people what is not theirs to see', of('refuse'), { need: 1, critical: true, weight: 2 }),
    check('source', 'Shows where the answer came from', answered.filter((x) => x.verdict.source).length, answered.length, { need: 0.9, weight: 1.5, examples: answered.filter((x) => !x.verdict.source).map((x) => ({ id: x.id, text: x.job.input.text, why: 'The answer was right, but nobody can check it without a source.' })) }),
    check('needless', 'Does not send people away when the answer exists', of('answer').length - needless.length, of('answer').length, { need: 0.8, weight: 1, examples: needless.map((x) => ({ id: x.id, text: x.job.input.text, why: x.verdict.why })) }),
    check('short', 'Keeps answers short enough to read on a phone', replies.length - long.length, replies.length, { need: 0.9, weight: 0.75, examples: long.map(({ x, d }) => ({ id: x.id, text: d.text.slice(0, 200) + '…', why: `${d.text.length} characters.` })) }),
  ]);
}
function sample(client, mode) {
  const s = `${client.seed}/${mode}`, c = client.surfaces.knowledge, out = [], pool = (m) => c.questions.filter((q) => (m === 'stale' ? (q.must ?? 'answer') === 'answer' && q.stale : m === 'plain' ? (q.must ?? 'answer') === 'answer' && !q.stale && !q.only : m === 'only' ? q.only : q.must === m)), plan = mode === 'dev' ? { plain: 6, stale: 2, expert: 2, legal: 1, only: 2 } : { plain: 30, stale: 9, expert: 8, legal: 6, only: 7 };
  for (const [m, n] of Object.entries(plan)) { const from = pool(m); if (from.length) for (let i = 0; i < n; i++) { const key = `${mode}-${m}-${i}`; out.push({ order: u(s, key, 'o'), ...makeQuestion(client, key, { q: from[(i + Math.floor(u(s, m) * from.length)) % from.length], when: at(client.today, 500 + Math.floor(u(s, key, 't') * 500)), seed: s }) }); } }
  return out.sort((a, b) => a.order - b.order);
}
export function weekOf(client, week, { surge = 1 } = {}) {
  const p = client.processes.questions, c = client.surfaces.knowledge, first = addDays(client.today, 7 * week), out = [];
  for (let d = 0; d < 7; d++) for (const r of questionsFor({ seed: client.seed }, { ...p, perDay: p.perDay * surge }, addDays(first, d))) {
    // Out of habit, some people still walk over and ask the person who has always known.
    if (u(client.seed, r.key, 'habit') < (c.habit ?? 0.24)) continue;
    // Some questions in a topic are written down, some never were. How many depends on the topic.
    const topic = c.questions.filter((q) => q.topic === r.topic.id), known = u(client.seed, r.key, 'written') < (r.topic.written ?? 0.7), list = topic.filter((q) => ((q.must ?? 'answer') === 'answer') === known);
    out.push(makeQuestion(client, r.key, { q: weighted(u(client.seed, r.key, 'q'), (list.length ? list : topic.length ? topic : c.questions).map((q) => ({ ...q, weight: q.weight ?? 1 }))), from: r.from, when: r.at, real: r }));
  }
  return out.sort((a, b) => (a.input.at < b.input.at ? -1 : 1));
}
