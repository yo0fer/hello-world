// Judging an order fairly: whoever has one thing in the wrong place has one thing to move, and not five wrong answers.

/**
 * now: the learner's order, as the numbers of the places where the things belong.
 * Returns what has to move, and where to: Map(number -> -1 for further up, 1 for further down). Everything else is in the right order already.
 */
export function toMove(now) {
  const best = now.map(() => 1), from = now.map(() => -1); // the longest run of things that are in the right order among themselves
  for (let i = 0; i < now.length; i++) for (let j = 0; j < i; j++) if (now[j] < now[i] && best[j] + 1 > best[i]) { best[i] = best[j] + 1; from[i] = j; }
  const stay = new Set(); for (let i = best.indexOf(Math.max(...best)); i >= 0; i = from[i]) stay.add(now[i]);
  const above = (i) => now.slice(0, i).filter((v) => stay.has(v)).length;
  return new Map(now.flatMap((v, i) => (stay.has(v) ? [] : [[v, above(i) > [...stay].filter((x) => x < v).length ? -1 : 1]])));
}
