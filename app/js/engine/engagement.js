// The record of one engagement: what the learner has learned, shown, claimed, built and measured.
// Plain data, so it can be saved, exported and replayed.

export const START_TRUST = 4;

export function newEngagement(client, { id = client.id, at = '' } = {}) {
  return {
    v: 1, id, clientId: client.id, stage: 'discovery', startedAt: at, day: 0, minutes: 0,
    people: Object.fromEntries(client.people.map((p) => [p.id, { trust: p.trust ?? START_TRUST, today: 0, asked: 0, warmth: 0, log: [] }])),
    facts: {}, open: client.tables_open ?? ['jobs', 'pnl'], shadowed: [], read: [], pins: [], findings: [], diagnosis: { attempts: 0, results: null },
    projects: [], events: [], hints: 0,
  };
}

export const allFacts = (client) => client.people.flatMap((p) => p.facts.map((f) => ({ ...f, person: p.id }))).concat((client.shadow ?? []).flatMap((s) => (s.facts ?? []).map((f) => ({ ...f, person: s.person, seen: s.id }))));
export const personOf = (client, id) => client.people.find((p) => p.id === id);
export const knows = (eng, factId) => !!eng.facts[factId];

let counter = 0;
export function pin(eng, p) {
  const same = eng.pins.find((x) => (p.fact && x.fact === p.fact) || (p.doc && x.doc === p.doc) || (p.spec && x.title === p.title));
  if (same) return same;
  const made = { id: `p${eng.pins.length + 1}-${(++counter).toString(36)}`, day: eng.day, ...p };
  eng.pins.push(made);
  return made;
}

export function learn(eng, fact, how = 'said') {
  if (eng.facts[fact.id]) return false;
  eng.facts[fact.id] = { person: fact.person, day: eng.day };
  for (const t of fact.opens ?? []) if (!eng.open.includes(t)) eng.open.push(t);
  if (fact.note) pin(eng, { kind: how, fact: fact.id, person: fact.person, title: fact.note, claim: !!fact.claim });
  return true;
}

export const nextDay = (eng) => { eng.day++; for (const p of Object.values(eng.people)) p.today = 0; };
export const spend = (eng, minutes) => { eng.minutes += minutes; };
export const note = (eng, event) => { eng.events.push({ day: eng.day, ...event }); };
