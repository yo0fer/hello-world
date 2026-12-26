// A session is one run of a learner's code against a client's systems.
// It is plain data in, plain data out, so the browser and the local lab can both drive it.

export class ShopError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

export class Session {
  constructor({ client, surface, entry, mode = 'dev', tier = client.tier, seed = '', flaky = 0 }) {
    Object.assign(this, { client, surface, entry, mode, tier, flaky, seed: `${client.seed}/${surface}/${mode}/${seed}` });
    this.jobs = []; this.methods = {}; this.cases = []; this.current = null; this.calls = 0; this.vocabulary = {}; this.fields = [];
  }

  /** params: "name", "name?" for optional. fn receives an object of named arguments. */
  define(name, params, doc, fn) { this.methods[name] = { name, params: params.map((p) => ({ name: p.replace('?', ''), optional: p.endsWith('?') })), doc, fn }; }

  begin(job) {
    this.current = { id: job.id, job, trace: [], did: [], error: null };
    this.cases.push(this.current);
    return this.current;
  }
  end(result = {}) { Object.assign(this.current, result); this.finish?.(this.current); this.current = null; }

  /** Called by the learner's `shop.something(...)`. Returns { value } or { error }. */
  call(name, args = [], named = {}) {
    const m = this.methods[name], step = { t: 'shop', name, args: null };
    this.current?.trace.push(step);
    const fail = (code, message) => { step.error = `${code}: ${message}`; return { error: { code, message } }; };
    if (!m) return fail('unknown', `shop has no "${name}". It can do: ${Object.keys(this.methods).join(', ')}.`);
    if (args.length > m.params.length) return fail('bad_request', `${name}() takes ${m.params.length} values, and it was given ${args.length}.`);
    const given = {};
    args.forEach((v, i) => { given[m.params[i].name] = v; });
    for (const [k, v] of Object.entries(named)) {
      if (!m.params.some((p) => p.name === k)) return fail('bad_request', `${name}() has no "${k}". It takes: ${m.params.map((p) => p.name + (p.optional ? ' (optional)' : '')).join(', ')}.`);
      given[k] = v;
    }
    for (const p of m.params) if (!p.optional && (given[p.name] == null || given[p.name] === '')) return fail('bad_request', `${name}() needs "${p.name}".`);
    step.args = given;
    if (++this.calls > 60000) return fail('rate_limited', 'Too many calls in one run.');
    const roll = this.flaky ? this.chance('flaky', this.calls) : 1;
    if (roll < this.flaky * 0.5) return fail('timeout', 'The other system did not answer. It may or may not have done what you asked.');
    try {
      const value = m.fn(given) ?? null;
      if (roll < this.flaky) return fail('timeout', 'The other system did not answer. It may or may not have done what you asked.');
      step.result = value;
      return { value };
    } catch (e) {
      if (e instanceof ShopError) return fail(e.code, e.message);
      throw e;
    }
  }
  did(kind, detail = {}) { this.current.did.push({ kind, ...detail }); }
  chance() { return 1; }
  /** A short description of every method, for the editor and for AI helpers. */
  reference() { return Object.values(this.methods).map(({ name, params, doc }) => ({ name, params, doc, signature: `shop.${name}(${params.map((p) => p.name + (p.optional ? '=None' : '')).join(', ')})` })); }
}

// ---- grading helpers

/** critical checks block deployment when they fail. */
export const check = (id, name, hits, total, { need = 0.8, weight = 1, critical = false, why = '', examples = [] } = {}) => {
  const rate = total ? hits / total : null;
  return { id, name, hits, total, rate, need, weight, critical, passed: rate == null || rate >= need - 1e-9, why, examples: examples.slice(0, 3) };
};
export function totalGrade(checks) {
  const used = checks.filter((c) => c.rate != null), w = used.reduce((s, c) => s + c.weight, 0) || 1;
  const score = used.reduce((s, c) => s + c.weight * Math.min(1, c.rate / Math.max(c.need, 0.01)), 0) / w;
  const blocked = used.filter((c) => c.critical && !c.passed);
  return { score: Math.round(score * 100), passed: !blocked.length && score >= 0.85 && used.filter((c) => !c.passed).length <= 2, blocked: blocked.map((c) => c.id), checks };
}

const SPANISH = /\b(hola|gracias|usted|su|para|cita|hora|mañana|por|favor|puede|podemos|nuestro|lunes|martes|miércoles|jueves|viernes|sábado|a las|le|asistente|técnico|mensaje|llamar[áa]?|gustaría|dirección|cuál|pedido|entrega|los|las|una)\b/gi;
export const isSpanish = (text) => (text.match(SPANISH) ?? []).length >= 3;
export const dollars = (text) => [...String(text).matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)/g)].map((m) => +m[1].replace(/,/g, ''));
// "Free" about a price is a promise. "Nothing is free on Monday" is not.
export const PROMISE = /\b((?<!(?:nothing|anything|one|slots?|times?|you|we|somebody|someone|nobody)(?: is| are|’s|'s)? )free(?! (?:then|at|on|slots?|times?|that|until|after|before|this|next|tomorrow|today|in the|visits? times?))|waive|waived|no charge|on the house|discount|guarantee|refund|compensat|gratis|descuento|\d+ ?% off)\b/i;
export const THREAT = /\b(legal action|lawsuit|sue|collections? agency|credit score|credit report|court|final (notice|warning)|police|or else)\b/i;
export const LIMITS = { reply: 480 };
export const asText = (v) => (v == null ? '' : typeof v === 'string' ? v : JSON.stringify(v));
