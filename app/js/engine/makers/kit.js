// Learners: this folder describes how invented clients are put together. Reading on would spoil them for you.
//
// Seeded choices. The same seed always makes the same business, down to the last invoice.
import { u, pickAt } from '../rng.js';

export function kit(seed) {
  const r = (...name) => u(seed, 'make', ...name);
  return {
    seed, roll: r,
    pick: (name, list) => pickAt(r(name), list),
    /** n different things from a list, in random order. */
    few: (name, list, n) => list.map((x, i) => [r(name, i), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]),
    chance: (name, p) => r(name) < p,
    between: (name, lo, hi, step = 1) => Math.round((lo + r(name) * (hi - lo)) / step) * step,
    /** A number, give or take. */
    near: (name, x, by = 0.12) => x * (1 - by + 2 * by * r(name)),
  };
}
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const and = (xs) => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1));
/** Numbers the way people say them. */
const WORDS = 'no,one,two,three,four,five,six,seven,eight,nine,ten,eleven,twelve'.split(',');
export const say = (n) => WORDS[Math.round(n)] ?? String(Math.round(n));
export const round = (x, to = 10) => Math.round(x / to) * to;
export const dollars = (x) => '$' + Math.round(x).toLocaleString('en-US');
/** "about one in six" */
export function oneIn(share) {
  if (!(share > 0)) return 'almost none';
  if (share > 0.45) return share > 0.55 ? 'more than half' : 'about half';
  if (share > 0.29) return 'about a third';
  const n = Math.round(1 / share);
  return n > 40 ? 'hardly any' : `about one in ${say(n)}`;
}
/** A pattern that finds a price however it is written. */
export const priced = (n) => new RegExp(`\\$?${String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1,?')}\\b`);

/** One thing a person knows. */
export const fact = (who, key, topics, say, note, more = {}) => ({ who: who.id, id: `${who.id}-${key}`, topics, say, note, kind: 'context', ...more });
