// Deterministic randomness.
//
// Everything random in a simulation comes from u(seed, ...keys): the same keys always give the same number.
// Traits of a customer are keyed to that customer, so handling one customer differently never disturbs the next.
// That is what lets us replay the same month with and without a solution and compare them honestly.

export function hash32(text) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 ^ h2) >>> 0;
}

/** Uniform number in [0, 1) fixed by its keys. */
export const u = (seed, ...keys) => hash32(seed + '|' + keys.join('|')) / 4294967296;

const invNormal = (p) => {
  // Acklam's approximation; plenty accurate for a business simulation.
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const x = Math.min(Math.max(p, 1e-9), 1 - 1e-9);
  if (x < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(x));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (x > 1 - 0.02425) return -invNormal(1 - x);
  const q = x - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
};

// Shapes built on a single uniform, so a caller can key them directly.
export const normal = (p, mean, sd) => mean + sd * invNormal(p);
export const logn = (p, median, sigma) => median * Math.exp(sigma * invNormal(p));
export const tri = (p, low, mode, high) => {
  if (high <= low) return low;
  const cut = (mode - low) / (high - low);
  return p < cut ? low + Math.sqrt(p * (high - low) * (mode - low)) : high - Math.sqrt((1 - p) * (high - low) * (high - mode));
};
export const poisson = (p, mean) => {
  let k = 0, term = Math.exp(-mean), sum = term;
  while (p > sum && k < 400) { k++; term *= mean / k; sum += term; }
  return k;
};
/** Pick from [{weight}, ...] or {key: weight}. */
export function weighted(p, options) {
  const list = Array.isArray(options) ? options.map((o) => [o, o.weight ?? 1]) : Object.entries(options);
  const total = list.reduce((s, [, w]) => s + w, 0);
  let left = p * total;
  for (const [value, w] of list) { left -= w; if (left < 0) return value; }
  return list[list.length - 1][0];
}
export const pickAt = (p, list) => list[Math.min(list.length - 1, Math.floor(p * list.length))];

/** A running generator, for places where order does not matter to the comparison. */
export function rng(seed, ...keys) {
  let n = 0;
  const base = keys.join('|');
  const next = () => u(seed, base, n++);
  return {
    next,
    chance: (p) => next() < p,
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    range: (a, b) => a + next() * (b - a),
    pick: (list) => pickAt(next(), list),
    weighted: (options) => weighted(next(), options),
    normal: (m, s) => normal(next(), m, s),
    logn: (m, s) => logn(next(), m, s),
    tri: (a, m, b) => tri(next(), a, m, b),
    poisson: (m) => poisson(next(), m),
    shuffle(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
      return out;
    },
  };
}

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
