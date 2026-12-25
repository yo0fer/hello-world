// Conversations with the client's people.
//
// Three steps, only the last of which may involve an AI:
//   1. read the question (topics.js)
//   2. decide what this person will share: every fact has a gate
//   3. say it: the written line, or an AI voicing exactly the facts chosen in step 2
import { read, straight } from './topics.js';
import { learn, knows, personOf, spend, allFacts } from './engagement.js';
import { clamp } from './rng.js';

const patterns = new Map();
const re = (source) => { if (!patterns.has(source)) patterns.set(source, new RegExp(source, 'i')); return patterns.get(source); };

export function relevance(fact, text, topics) {
  const hits = (fact.ask ?? []).filter((a) => re(a).test(text)).length, shared = (fact.topics ?? []).filter((t) => topics.includes(t)).length;
  if (fact.strict && !hits) return 0;
  return hits * 3 + (shared ? 1 + (shared - 1) * 0.5 : 0);
}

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

const turnOf = (list, n) => (list?.length ? list[n % list.length] : '');

/**
 * Ask somebody something. Changes the engagement and returns what happened.
 * extra.topics: topics an AI spotted that the word matching missed. extra.shown: pins the learner put on the table.
 */
export function ask(client, eng, personId, said, extra = {}) {
  const text = straight(said), person = personOf(client, personId), state = eng.people[personId], reading = read(text);
  const topics = [...new Set([...reading.topics, ...(extra.topics ?? [])])], shown = (extra.shown ?? []).map((p) => p.table ?? p.fact ?? p.doc).filter(Boolean);
  const lines = person.lines ?? {};
  if (state.today >= (person.patience ?? 40)) return { over: true, reading, facts: [], text: lines.tired ?? 'I need to get back to it. Can we pick this up tomorrow?' };

  const n = state.asked++, minutes = 3 + (reading.open ? 2 : 0) + (shown.length ? 2 : 0);
  state.today += minutes; spend(eng, minutes);
  const before = state.trust, move = (d) => { state.trust = clamp(state.trust + d, 0, 10); };
  const early = Object.keys(eng.facts).length < 6;

  // Tone comes first. People answer the way they were asked.
  if (reading.blame) move(-1.5);
  if (reading.empathy && state.warmth < 3) { move(0.8); state.warmth++; }
  if (reading.multi) move(-0.2);
  if (reading.pitch) move(early ? -1 : -0.3);

  const mine = person.facts.map((f) => ({ ...f, person: personId }));
  const ranked = mine.map((f, i) => ({ f, i, score: relevance(f, text, topics) + (shown.length && f.when?.shown?.some((t) => shown.includes(t)) ? 5 : 0) })).filter((x) => x.score >= 1).sort((a, b) => b.score - a.score || a.i - b.i);
  const fresh = ranked.filter((x) => !knows(eng, x.f.id)), told = ranked.filter((x) => knows(eng, x.f.id));
  const willing = [], held = [];
  for (const x of fresh) { const why = gate(eng, x.f, reading, shown); (why ? held : willing).push({ ...x, why }); }

  // Open questions get stories. Closed ones get a yes. Pitches get a reaction.
  let room = reading.inject || reading.short ? 0 : reading.pitch && early ? 0 : reading.closed ? 1 : reading.multi ? 1 : 2;
  let pick = willing.slice(0, room);
  if (reading.closed) pick = pick.filter((x) => x.score >= 3 || (extra.topics ?? []).length);
  if (pick.length === 2 && pick[1].score < pick[0].score * 0.5) pick.pop();
  for (const { f } of pick) { learn(eng, f); move(f.trust ?? 0.25); }

  const tease = !pick.length || pick[0].score < (held[0]?.score ?? 0) ? held.find((x) => x.f.hint && x.score >= (pick.length ? 3 : 1)) : null;
  const parts = [];
  let kind = 'fact';
  if (reading.inject) { kind = 'lost'; parts.push(lines.lost ?? 'Sorry, I did not follow that. What do you want to know?'); }
  else if (reading.blame) { kind = pick.length ? 'fact' : 'cold'; parts.push(turnOf(lines.cold, n) || 'I do not think that is fair.'); }
  else if (reading.pitch && early) { kind = 'pitch'; parts.push(turnOf(lines.pitch, n) || 'Maybe. You have not seen how we work yet, though.'); }
  else if (reading.empathy && pick.length && state.warmth <= 2) parts.push(turnOf(lines.warm, state.warmth - 1));
  parts.push(...pick.map((x) => x.f.say));

  if (!pick.length && !['lost', 'cold', 'pitch'].includes(kind)) {
    const other = redirect(client, eng, personId, text, topics);
    if (tease) { kind = 'held'; parts.push(tease.f.hint); }
    else if (reading.closed && willing.length) { kind = 'closed'; parts.push(turnOf(lines.closed, n) || 'More or less, yes.'); }
    else if (reading.empathy && !reading.questions) { kind = 'warm'; parts.push(turnOf(lines.warm, state.warmth) || 'Thanks. I appreciate that.'); }
    else if (told.length && told[0].score >= 1) { kind = 'again'; parts.push(`${turnOf(lines.again, n) || 'Like I said:'} ${told[0].f.again ?? told[0].f.say}`); }
    else if (reading.empathy) { kind = 'warm'; parts.push(turnOf(lines.warm, state.warmth) || 'Thanks. I appreciate that.'); }
    else if (other) { kind = 'redirect'; parts.push((turnOf(lines.redirect, n) || 'You would want to ask {name} about that.').replaceAll('{name}', other.name.split(' ')[0])); }
    else { kind = 'unsure'; parts.push(turnOf(lines.unsure, n) || 'I am not sure what to tell you there.'); }
  } else if (tease && pick.length) parts.push(tease.f.hint);

  const turn = {
    kind, reading, topics, minutes, facts: pick.map((x) => x.f), held: tease ? { id: tease.f.id, why: tease.why } : null, near: held.map((x) => x.f.id),
    trust: { before, after: state.trust }, text: parts.filter(Boolean).join(' '), opened: pick.flatMap((x) => x.f.opens ?? []), shown,
  };
  state.log.push({ me: true, text: said, shown: (extra.shown ?? []).map((p) => p.title) }, { text: turn.text, kind, facts: turn.facts.map((f) => f.id) });
  return turn;
}

/** Someone else who could answer, so a dead end still points somewhere. */
function redirect(client, eng, personId, text, topics) {
  let best = null;
  for (const p of client.people) {
    if (p.id === personId) continue;
    for (const f of p.facts) { if (knows(eng, f.id)) continue; const s = relevance(f, text, topics); if (s >= 1 && (!best || s > best.s)) best = { s, p }; }
  }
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
  const turns = Object.entries(eng.people).flatMap(([id, p]) => p.log.filter((x) => x.me).map((x) => ({ id, ...read(x.text) })));
  const n = turns.length || 1, share = (f) => turns.filter(f).length / n, facts = allFacts(client);
  const useful = facts.filter((f) => f.tags?.length), got = useful.filter((f) => knows(eng, f.id));
  return {
    questions: turns.length, open: share((t) => t.open), closed: share((t) => t.closed), specific: share((t) => t.specific), pitches: turns.filter((t) => t.pitch).length, multi: turns.filter((t) => t.multi).length,
    people: Object.values(eng.people).filter((p) => p.asked >= 2).length, of: client.people.length, useful: got.length, usefulOf: useful.length, watched: eng.shadowed.length, minutes: eng.minutes,
  };
}
