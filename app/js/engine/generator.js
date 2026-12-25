// Learners: stop here. This file and the folder makers/ describe how clients that nobody has met are put together,
// and reading on would spoil them for you. Everything else in the platform is fine to read.
//
// A made-up client is an ordinary client: the same records, conversations, systems and four weeks live as the written ones.
// The seed decides everything, including which parts of the business are healthy. The trade never gives it away.
import { hash32 } from './rng.js';
import { dow, DAYS } from './dates.js';
import { validate } from './validate.js';
import { buildWorld } from './world.js';
import { kit, say as word, cap, dollars, round } from './makers/kit.js';
import { castOf, linesOf, shopfront, TOWNS } from './makers/cast.js';
import { BELIEFS, beliefDecoy, beliefFacts, championFact, dealOf, fearFact, ownerFacts } from './makers/common.js';
import { service } from './makers/service.js';
import { visits } from './makers/visits.js';
import { kitchen } from './makers/kitchen.js';
import { shop } from './makers/shop.js';
import { completed } from './makers/talk.js';

const FAMILIES = [service, visits, kitchen, shop], TODAY = '2026-10-05';
/** What the page offers: only what anybody could see from the street. */
export const KINDS = FAMILIES.flatMap((f) => Object.entries(f.trades).map(([id, t]) => ({ id, name: t.industry, family: f.id, prop: t.prop })));
export const familyOf = (kind) => FAMILIES.find((f) => f.trades[kind]);

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const ordinal = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

/** One attempt. It is complete, and it may still be unfair, so nobody gets to see it before makeClient has checked it. */
export function draft({ seed, kind = null, tier = 2, trade = null }) {
  const k = kit(seed), family = trade ? FAMILIES.find((f) => f.id === trade.family) : kind ? familyOf(kind) : k.pick('family', FAMILIES), t = trade ?? family.trades[kind ?? k.pick('trade', Object.keys(family.trades))];
  const fits = family.variants.filter((v) => (tier === 1 ? v.sick.length === 1 : tier === 3 ? v.sick.length > 1 : true) && (!t.only || v.sick.every((m) => t.only.includes(m)))), total = fits.reduce((s, v) => s + v.weight, 0);
  let left = k.roll('variant') * total, variant = fits.at(-1);
  for (const v of fits) if ((left -= v.weight) < 0) { variant = v; break; }
  const [place, area, ...nearby] = k.pick('town', TOWNS), w = castOf(k, family.roles(t));
  const c = { k, t, w, family, tier, area, nearby, town: place.split(',')[0], place, today: TODAY, sick: new Set(variant.sick), day: (d) => `${DAYS[dow(d)]} the ${ordinal(+d.slice(8))}` };
  c.crew = [w[family.crewLead ?? 'field'].first, ...w.spare.slice(0, 5)]; c.scapegoat = c.crew[2];
  c.name = k.pick('name', t.names).replaceAll('{last}', w.owner.last).replaceAll('{town}', c.town).replaceAll('{first}', w.owner.first); c.short = c.name;
  c.belief = k.pick('belief', family.beliefs(c)); c.doubter = k.pick('doubter', family.doubters); c.trusted = k.pick('trusted', family.trusted);

  // First the records, then a crew and costs that fit them, then the story, which may quote the records.
  const p = (c.p = family.params(c)), base = { id: 'made' + hash32(seed + '|id').toString(36), name: c.name, short: c.short, industry: t.industry, place, tier, look: shopfront(k, c.name, t.prop), seed: `made/${seed}`, start: '2026-04-01', today: TODAY, processes: p.processes, otherRevenue: p.otherRevenue ?? [] };
  const world = buildWorld({ ...base, payroll: [], opex: [] }), { revenue, gross } = world.books, target = k.between('margin', 0.02, 0.08, 0.005) * revenue;
  const wages = (n) => p.payroll(n).reduce((s, x) => s + x.monthly * (x.count ?? 1), 0) * 1.11, fixed = p.fixed ?? [], sure = fixed.reduce((s, x) => s + x.monthly, 0), rest = (n) => (gross - wages(n) - target) / revenue;
  let n = p.hands[0]; for (let i = p.hands[0]; i <= p.hands[1]; i++) if (Math.abs(rest(i) - sure / revenue - 0.19) < Math.abs(rest(n) - sure / revenue - 0.19)) n = i;
  const payroll = p.payroll(n).filter((x) => (x.count ?? 1) > 0), spend = rest(n) * revenue - sure, opex = [...p.opex.map(([line, share, vary]) => ({ line, monthly: round(share * spend, 10), vary })), ...fixed];
  c.hands = n; if (family.crewLead !== null && c.crew.length > n) c.crew = c.crew.slice(0, Math.max(2, n));
  if (!c.crew.includes(c.scapegoat)) c.scapegoat = c.crew.at(-1);
  if (family.recrew) family.recrew(c, p);
  const ready = family.recrew ? buildWorld({ ...base, payroll, opex }) : world, cost = (m) => ready.costs[m] ?? 0, worst = Math.max(...variant.sick.map(cost));
  c.budget = { setup: clamp(round(worst * k.between('setup', 1, 1.5, 0.1), 100), 1500, 4400), monthly: clamp(round(worst * 0.06, 10), 110, 320) };
  const m = family.measure(c, ready), story = family.story(c, ready, m), people = family.roles(t).map((r) => w[r.id]);

  const facts = [...ownerFacts(c), ...beliefFacts(c), ...story.facts, ...people.slice(1).map((x) => fearFact(c, x)), championFact(c, Object.values(story.deal.affected)[0])], mine = (x) => facts.filter((f) => f.who === x.id).map(({ who, ...f }) => f);
  const seen = story.shadow.flatMap((s) => s.facts), counts = (m) => [...facts, ...seen].filter((f) => f.tags?.includes(m) && !f.claim && !['belief', 'decoy', 'context'].includes(f.kind)).map((f) => f.id);
  const rank = [...variant.sick].sort((a, b) => cost(b) - cost(a));
  return {
    ...base, made: true, booksSystem: 'Accounting software', payroll, opex,
    brief: {
      ask: k.pick('ask', BELIEFS[c.belief].ask(c)), from: w.owner.id, people: `${story.heads} people`, since: String(+TODAY.slice(0, 4) - w.owner.years), sales: revenue * 12 > 950000 ? `About $${(revenue * 12 / 1e6).toFixed(1)} million a year` : `About ${dollars(round(revenue * 12, 10000))} a year`, about: story.about,
      budget: k.pick('vague', ['“A few thousand, if it does something.”', '“Not much. But not nothing.”', '“Tell me what it does first.”', '“It has to pay for itself.”']), weeks: 6, hours: 12,
    },
    tables_open: p.tables_open, systems: p.systems,
    people: people.map((x) => ({ id: x.id, name: x.name, role: x.role, years: x.years, patience: x.patience, trust: x.trust, look: x.look, voice: x.temper.voice, stance: x === w.owner ? BELIEFS[c.belief].note(c) : 'Would like to be asked before anything changes.', greeting: x.greeting, facts: completed(c, x, mine(x)), lines: linesOf(x) })),
    shadow: story.shadow, docs: story.docs,
    truths: story.truths.map(({ data, docs, ...x }) => ({ ...x, weight: x.mechanism === rank[0] ? 3 : 1.5, proof: { people: counts(x.mechanism), data, docs } })),
    decoys: [beliefDecoy(c, c.belief), ...story.decoys].filter((d, i, all) => all.findIndex((x) => x.mechanism === d.mechanism) === i && !variant.sick.includes(d.mechanism)),
    negotiation: dealOf(c, story.deal), surfaces: story.surfaces, incidents: story.incidents, fill: story.fill ?? {},
  };
}

/** Is there one clear thing to find? What is supposed to be healthy must not cost nearly as much as what is not. */
function clear(client, r) {
  const sick = client.truths.map((t) => t.mechanism), least = Math.min(...sick.map((m) => r.world.costs[m]));
  return Object.entries(r.world.costs).every(([m, x]) => sick.includes(m) || x < 0.4 * least);
}

/** A client that has passed every fairness check. A handful of attempts is normal. */
export function makeClient({ seed, kind = null, tier = 2, trade = null, tries = 12 }) {
  const why = [];
  for (let i = 0; i < tries; i++) {
    const client = draft({ seed: `${seed}/${i}`, kind, tier, trade }), r = validate(client, { spoilers: true });
    if (r.ok && clear(client, r)) return { client, tries: i + 1, why };
    why.push(...(r.ok ? ['a healthy part costs too much'] : r.problems));
  }
  return { client: null, tries, why };
}
export { cap, word };
