// Conversations with the client's people.
//
// Three steps, only the last of which may involve an AI:
//   1. find out what the question is about (listen.js) and how it is asked (topics.js)
//   2. decide what this person will share: every fact has a gate
//   3. say it: the written line, or an AI voicing exactly the facts chosen in step 2
import { read, straight, topicLabel } from './topics.js';
import { ordinaryLabel } from './ordinary.js';
import { listener } from './listen.js';
import { learn, knows, personOf, spend, allFacts } from './engagement.js';
import { clamp } from './rng.js';

/** From SURE on, a match is good enough to answer. From LIKELY on, a person answers only when nothing else comes close, with this share of the odds. MAYBE is worth a mention, and down to FAR it is offered to somebody who was not understood. */
const SURE = 5.5, LIKELY = 3, MAYBE = 2, FAR = -2, ALONE = 0.7;
/** A second fact this close to the first belongs to the same story. */
const NEAR = 2.4;
/** So close has something to be to what was said last that people add it when they are asked to go on. And so many times in a row they do. */
const STORY = 3, GOES_ON = 2;
/** A number, in digits or in words. */
export const NUMBER = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|half|third|quarter|dozen|dozens|hundred|thousand|once|twice|couple|none|never|every|daily|always)\b/i;

/** Why a person is holding something back, or null when they are willing to say it. */
export function gate(eng, fact, reading, shown = []) {
  const w = fact.when;
  if (!w) return null;
  if (w.trust && eng.people[fact.person].trust < w.trust) return 'trust';
  if (w.after && !w.after.every((id) => knows(eng, id))) return 'after';
  if (w.any && !w.any.some((id) => knows(eng, id))) return 'after';
  if (w.shown && !w.shown.some((t) => shown.includes(t))) return 'shown';
  if (w.open && !reading.open) return 'open';
  return null;
}

/** Greetings, thanks, goodbyes and nods are part of talking to people, but they are no questions. */
const small = (reading) => reading.hello || reading.bye || reading.thanks || reading.more === 'nod';
const turnOf = (list, n) => (list?.length ? list[n % list.length] : ''), onTable = (pins) => (pins ?? []).map((p) => p.table ?? p.fact ?? p.doc).filter(Boolean);
const alone = (list) => (list.length ? 1 / list.reduce((s, x) => s + Math.exp(x.score - list[0].score), 0) : 0);
const certain = (list) => !!list.length && (list[0].score >= SURE || (list[0].score >= LIKELY && alone(list) >= ALONE));

/** What the question could be about, best first. Something that people keep quiet about altogether is not even hinted at. */
function meant(client, eng, personId, text, reading, shown) {
  const list = listener(client).rank(personId, text).map(({ fact, score }) => { const f = { ...fact, person: personId }, known = knows(eng, f.id); return { f, known, why: known ? null : gate(eng, f, reading, shown), score: score + (shown.length && f.when?.shown?.some((t) => shown.includes(t)) ? 5 : 0) }; });
  return list.filter((x) => !x.why || x.f.hint).sort((a, b) => b.score - a.score);
}
/** “And then?”, “why?”, “how often?”: what this person could add to what they said last, best first. told: whether there is anything to add to. */
function onward(client, eng, personId, reading, shown) {
  const person = personOf(client, personId), log = eng.people[personId].log, ears = listener(client), hinted = new Set(log.map((x) => x.held)); let ids = [], times = 0;
  for (let i = log.length - 1; i > 0; i -= 2) {
    const before = read(log[i - 1].text), said = log[i].facts ?? []; if (!ids.length) ids = said;
    if (before.more) { if (said.length) times++; continue; }
    if (!ids.length && ['held', 'again', 'closed'].includes(log[i].kind)) { const x = meant(client, eng, personId, straight(log[i - 1].text), before, [])[0]; if (x) ids = [x.f.id]; }
    break;
  }
  const told = ids.map((id) => person.facts.find((f) => f.id === id)).filter(Boolean), close = new Map(), list = [];
  for (const t of told) { const asked = new Map(ears.rank(personId, t.like?.[0] ?? t.say).map((x) => [x.fact.id, x.score])); for (const { fact, score } of ears.rank(personId, t.say)) close.set(fact.id, Math.max(close.get(fact.id) ?? 0, (score + asked.get(fact.id)) / 2)); }
  if (told.length && times < GOES_ON) for (const fact of person.facts) {
    const f = { ...fact, person: personId }, why = gate(eng, f, reading, shown); if (knows(eng, f.id) || f.optional || (why && (!f.hint || hinted.has(f.id))) || (reading.more === 'number' && !NUMBER.test(f.say))) continue;
    const score = ids.includes(f.id) ? 10 : [...(f.when?.after ?? []), ...(f.when?.any ?? [])].some((id) => ids.includes(id)) ? 9 : close.get(f.id); if (score >= STORY) list.push({ f, known: false, why, score });
  }
  return { told, list: list.sort((a, b) => b.score - a.score) };
}
const subject = (f) => (f.every ? ordinaryLabel(f.every[0]) : topicLabel(f.topics?.[0]) ?? '').replace(/\b(they|them)\b/g, 'you').replace(/\btheir\b/g, 'your');
/** Up to three other things it could be about, named by subject only. */
function others(list, told, least) {
  const out = [], names = new Set(told.map((f) => subject(f)));
  for (const x of list) { const label = subject(x.f); if (x.known || !label || x.score < least || names.has(label) || told.some((f) => f.id === x.f.id)) continue; names.add(label); out.push({ id: x.f.id, label }); if (out.length === 3) break; }
  return out;
}
/** For an AI that helps to understand: null when the words are clear enough, otherwise what it could be about, in example questions. */
export function doubts(client, eng, personId, text, pins) {
  const reading = read(text); if (reading.inject || reading.short || reading.hello || reading.bye || reading.thanks || reading.more || (reading.empathy && !reading.asks)) return null;
  const list = meant(client, eng, personId, straight(text), reading, onTable(pins)); if (certain(list) && alone(list) >= ALONE) return null;
  return list.slice(0, 8).map(({ f }) => ({ id: f.id, like: (f.like ?? []).slice(0, 3).concat(f.every ? [`about ${subject(f)}`] : []) })).filter((x) => x.like.length);
}

/**
 * Ask somebody something. Changes the engagement and returns what happened.
 * extra.shown: pins the learner put on the table. extra.about: the id of the fact that is meant, chosen by the learner or
 * by an AI that understood the words better. extra.picked: the learner chose it from a list, which is quicker than asking.
 */
export function ask(client, eng, personId, said, extra = {}) {
  const text = straight(said), person = personOf(client, personId), state = eng.people[personId], reading = read(text), shown = onTable(extra.shown), lines = person.lines ?? {};
  if (reading.more && reading.more !== 'nod') Object.assign(reading, { open: true, closed: false });
  if (state.today >= (person.patience ?? 40)) return { over: true, reading, facts: [], others: [], text: lines.tired ?? 'I need to get back to it. Can we pick this up tomorrow?' };
  const n = state.log.length / 2, before = state.trust, move = (d) => { state.trust = clamp(state.trust + d, 0, 10); }, early = Object.keys(eng.facts).length < 6;

  // Tone comes first. People answer the way they were asked.
  if (reading.blame) move(-1.5);
  if (reading.empathy && state.warmth < 3) { move(0.8); state.warmth++; }
  if (reading.multi) move(-0.2);
  if (reading.pitch) move(early ? -1 : -0.3);

  const on = reading.more && !extra.about ? onward(client, eng, personId, reading, shown) : null, list = on?.list ?? meant(client, eng, personId, text, reading, shown); if (extra.about) list.sort((a, b) => (b.f.id === extra.about) - (a.f.id === extra.about));
  // Something they have told already is easier to recognize than something new.
  const clear = extra.about ? list[0]?.f.id === extra.about : on ? !!list.length : certain(list) || (!!list[0]?.known && list[0].score >= MAYBE), top = clear && !(reading.inject || reading.hello || reading.bye || reading.thanks || (reading.short && !on) || (reading.pitch && early)) ? list[0] : null;
  const within = (gap) => list.filter((x) => !x.known && !x.why && x.score >= top.score - gap);

  // Open questions get stories. Closed ones get a yes. What was told before is told again only when nothing new is close.
  let pick = [], tease = null, again = null;
  if (top) {
    const lead = top.known || top.why ? within(top.known ? NEAR * 0.75 : NEAR / 2).find((x) => x.score >= LIKELY) : top;
    if (top.why) tease = top; else if (!lead) again = top;
    if (lead && !(reading.closed && !extra.about && lead.score < SURE + 1)) pick = [lead];
    if (pick.length && reading.open && !reading.multi && !extra.about && !on) { const more = within(NEAR).find((x) => x !== lead && x.score >= LIKELY); if (more) pick.push(more); }
    if (!tease && pick.length) tease = list.find((x) => x.why && x.score > pick[0].score) ?? null;
  }
  for (const { f } of pick) { learn(eng, f); move(f.trust ?? 0.25); }
  // A greeting and a nod are no questions, unless they bring something.
  if (!extra.picked && (pick.length || !small(reading))) state.asked++;

  const parts = [];
  let kind = 'fact', minutes = extra.picked ? 2 : 3 + (reading.open ? 2 : 0) + (shown.length ? 2 : 0);
  const reply = (k, line, quick = true) => { kind = k; parts.push(line); if (quick) minutes = 1; };
  if (reading.inject) reply('lost', lines.lost ?? 'Sorry, I did not follow that. What do you want to know?');
  else if (reading.blame) { kind = pick.length ? 'fact' : 'cold'; parts.push(turnOf(lines.cold, n) || 'I do not think that is fair.'); }
  else if (reading.pitch && early) reply('pitch', turnOf(lines.pitch, n) || 'Maybe. You have not seen how we work yet, though.', false);
  else if (reading.empathy && pick.length && state.warmth <= 2) parts.push(turnOf(lines.warm, state.warmth - 1));
  parts.push(...pick.map((x) => x.f.say));

  let options = [];
  if (!pick.length && !['lost', 'cold', 'pitch'].includes(kind)) {
    const other = !top && !reading.hello && !reading.bye && !reading.thanks && (!on || (reading.more !== 'nod' && on.told[0] && !on.told[0].optional)) && redirect(client, eng, personId, on ? on.told[0].like?.[0] ?? on.told[0].say : text, list[0]?.score ?? 0);
    if (reading.hello) reply('hello', turnOf(reading.may ? ['Sure. What would you like to know?', 'Go ahead.', 'Sure. Ask away.'] : lines.hello ?? ['Good, thanks. What would you like to know?', 'Not bad, thanks. What can I tell you?', 'Fine, thank you. So, where do we start?'], n + client.people.indexOf(person)));
    else if (reading.bye) reply('bye', turnOf(lines.bye ?? ['All right. See you.', 'Sure. You know where to find me.', 'See you.'], n));
    else if (tease) reply('held', tease.f.hint, false);
    else if (reading.thanks) reply('warm', turnOf(['Sure.', 'You are welcome.', 'No problem.'], n));
    else if (reading.empathy && !reading.asks) reply('warm', turnOf(lines.warm, state.warmth) || 'Thanks. I appreciate that.');
    else if (again) reply('again', `${turnOf(lines.again, n) || 'Like I said:'} ${again.f.again ?? again.f.say}`);
    else if (reading.closed && top) reply('closed', turnOf(lines.closed, n) || 'More or less, yes.');
    else if (on && reading.more === 'number' && on.told.length) reply('number', turnOf(['I could not give you a number.', 'Hard to say. I never counted.', 'I would only be guessing.'], n));
    else if (on && !other) reply(reading.more === 'nod' || !on.told.length ? 'nod' : 'done', turnOf(!on.told.length ? ['Go ahead. What do you want to know?', 'About what?'] : reading.more === 'nod' ? ['What else would you like to know?', 'So, what else?'] : ['That is all I can tell you about it.', 'That is about it.', 'There is not much more to it.'], n));
    else if (other) { options = others(list, [], MAYBE); reply('redirect', (turnOf(lines.redirect, n) || 'You would want to ask {name} about that.').replaceAll('{name}', other.name.split(' ')[0])); }
    else { options = others(list, [], FAR); reply(options.length ? 'unclear' : 'unsure', turnOf(lines.unsure, n) || 'I am not sure what to tell you there.'); }
  } else if (tease && pick.length) parts.push(tease.f.hint);
  if (!extra.about && !on && (kind === 'fact' || kind === 'again')) options = others(list, pick.map((x) => x.f), MAYBE);

  state.today += minutes; spend(eng, minutes);
  const turn = {
    kind, reading, minutes, facts: pick.map((x) => x.f), held: tease ? { id: tease.f.id, why: tease.why } : null, near: list.filter((x) => x.why && x.score >= MAYBE).map((x) => x.f.id),
    others: options, doubt: options.length > 0 && alone(list) < ALONE, trust: { before, after: state.trust }, text: parts.filter(Boolean).join(' '), opened: pick.flatMap((x) => x.f.opens ?? []), shown,
  };
  state.log.push({ me: true, text: said, shown: (extra.shown ?? []).map((p) => p.title), ...(extra.picked ? { picked: true } : {}) }, { text: turn.text, kind, facts: turn.facts.map((f) => f.id), ...(tease ? { held: tease.f.id } : {}) });
  return turn;
}

/** Someone else for whom this clearly is a subject, so a dead end still points somewhere. */
function redirect(client, eng, personId, text, here) {
  let best = null;
  for (const p of client.people) { if (p.id === personId) continue; const x = listener(client).rank(p.id, text).find(({ fact }) => !knows(eng, fact.id)); if (x && x.score >= Math.max(SURE, here) + 1 && (!best || x.score > best.score)) best = { score: x.score, p }; }
  return best?.p ?? null;
}

/** Watch the work instead of asking about it. Slower, and often the only way to see what people no longer notice. */
export function shadow(client, eng, id) {
  const s = client.shadow.find((x) => x.id === id);
  if (!s || eng.shadowed.includes(id)) return null;
  if (s.when?.trust && s.person && eng.people[s.person].trust < s.when.trust) return { refused: s.refuse ?? 'Not today, if that is all right. Maybe once we have talked a bit more.' };
  eng.shadowed.push(id); spend(eng, s.minutes);
  if (s.person) eng.people[s.person].trust = clamp(eng.people[s.person].trust + 0.7, 0, 10);
  for (const f of s.facts ?? []) learn(eng, { ...f, person: s.person }, 'saw');
  return { text: s.text, facts: s.facts ?? [] };
}

/** How well the interviews went, for the mentor's review. */
export function interviewReview(client, eng) {
  const turns = Object.entries(eng.people).flatMap(([id, p]) => p.log.filter((x) => x.me && !x.picked).map((x) => ({ id, ...read(x.text) }))).filter((t) => !small(t));
  const n = turns.length || 1, share = (f) => turns.filter(f).length / n, facts = allFacts(client);
  const useful = facts.filter((f) => f.tags?.length), got = useful.filter((f) => knows(eng, f.id));
  return {
    questions: turns.length, open: share((t) => t.open || t.more), closed: share((t) => t.closed && !t.more), further: turns.filter((t) => t.more).length, specific: share((t) => t.specific), pitches: turns.filter((t) => t.pitch).length, multi: turns.filter((t) => t.multi).length,
    people: Object.values(eng.people).filter((p) => p.asked >= 2).length, of: client.people.length, useful: got.length, usefulOf: useful.length, watched: eng.shadowed.length, minutes: eng.minutes,
  };
}
