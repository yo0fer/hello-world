// Gives the people of an invented client what everybody has: questions that their facts answer, and something to say to the
// ordinary things that everybody gets asked.
//
// If you are learning with these clients, stop reading here: the files next to this one say how they are put together.
import { ORDINARY } from '../ordinary.js';
import { LIKE, EVERY } from './questions.js';
import { SMALL } from './smalltalk.js';

/** What a maker calls a fact. Two families, or two people of one business, can use the same name for different things: then the family, or the family and the seat, come first. */
const nameOf = (x, f) => f.id.slice(x.id.length + 1), of = (map, c, x, name) => map[`${c.family.id}/${x.slot}/${name}`] ?? map[`${c.family.id}/${name}`] ?? map[name];

/** c: the draft, x: one of its people, facts: what the story gives them. */
export function completed(c, x, facts) {
  const boss = x === c.w.owner, place = Object.values(c.w).filter((p) => p.temper).indexOf(x), asked = (e) => boss || !e.boss;
  const known = facts.map((f) => { const like = of(LIKE, c, x, nameOf(x, f)), every = (of(EVERY, c, x, nameOf(x, f)) ?? []).filter((id) => ORDINARY.some((e) => e.id === id && asked(e))); return { ...f, ...(like ? { like } : {}), ...(every.length ? { every } : {}) }; });
  const has = new Set(known.flatMap((f) => f.every ?? [])), small = [];
  for (const e of ORDINARY) {
    if (has.has(e.id) || !asked(e) || !SMALL[e.id]) continue;
    // Everybody gets a line of their own: the lines are shuffled once per client, and then dealt out by seat.
    const { topics, staff, owner } = SMALL[e.id], list = boss ? owner : staff, lines = c.k.few(`small-${e.id}`, list, list.length).map((line) => line(x, c)).filter(Boolean), say = lines[place % (lines.length || 1)];
    if (say) small.push({ id: `${x.id}-small-${e.id}`, topics, every: [e.id], optional: true, kind: 'context', say });
  }
  return [...known, ...small];
}
