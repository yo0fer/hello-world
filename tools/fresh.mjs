// Ordinary questions from somebody who has not seen the examples, put to the people of invented clients. See listening.mjs.
import { readFileSync } from 'node:fs';
import { newEngagement } from '../app/js/engine/engagement.js';
import { ask } from '../app/js/engine/interview.js';
import { KINDS, draft } from '../app/js/engine/generator.js';
import { ORDINARY } from '../app/js/engine/ordinary.js';

/** Everybody gets every question in a fresh conversation. Returns how many of them were answered, asked back with the right subject, answered wrongly, or not understood. */
export function fresh(kinds = KINDS) {
  const list = readFileSync(new URL('questions.txt', import.meta.url), 'utf8').trim().split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]), n = { right: 0, back: 0, wrong: 0, nothing: 0, all: 0 };
  for (const [i, kind] of kinds.entries()) {
    const client = draft({ seed: 'fresh', kind: kind.id, tier: 1 + (i % 3) });
    for (const p of client.people) for (const [subject, q] of list) {
      if (ORDINARY.find((e) => e.id === subject).boss && p.id !== client.brief.from) continue;
      const t = ask(client, newEngagement(client), p.id, q), fits = (id) => p.facts.find((f) => f.id === id)?.every?.includes(subject), got = [...t.facts.map((f) => f.id), t.held?.id].filter(Boolean);
      n.all++; n[got.some(fits) ? 'right' : got.length ? 'wrong' : t.others.some((o) => fits(o.id)) ? 'back' : 'nothing']++;
    }
  }
  return n;
}
