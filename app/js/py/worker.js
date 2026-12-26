// Runs the learner's Python, next to a private copy of the client's systems. Nothing in here can reach the page or the network.
// A script for a Google account is JavaScript, and runs in a practice office.
//
// in:  { type: 'run', id, client, surface, options, source, live, only }   { type: 'ai', id, value | error }   { type: 'warm' }   { type: 'parcel', id, parcel }
//      { type: 'exercise', id, source, check, data }   { type: 'script', id, source, lesson, lab }
// out: { type: 'ready' }  { type: 'case', id, n, of }  { type: 'ai', id, name, named }  { type: 'done', id, result }  { type: 'failed', id, message, code }
import { BOOTSTRAP } from './bootstrap.js';
import { boot, near, remember, remembered, unpack } from './parcel.js';
import { buildWorld } from '../engine/world.js';
import { createSession, runSession } from '../engine/runner.js';
import { tryScript } from '../engine/office.js';

let starting = null, given = null, worlds = new Map(), waiting = new Map(), nextAsk = 1;

const python = () => (starting ??= (async () => {
  const parcel = given ?? (await remembered()) ?? (await near()); if (!parcel) throw Object.assign(new Error('This page has no Python yet.'), { code: 'no-python' });
  const py = await boot(await unpack(parcel)); py.runPython(BOOTSTRAP);
  return { load: py.globals.get('load_solution'), run: py.globals.get('run_solution'), exercise: py.globals.get('run_exercise') };
})().catch((e) => { starting = null; if (e.code) throw e; throw new Error(`Python did not start in this browser. ${e.message}`); }));

const hostOf = (py) => ({
  load(source, entry) { const out = py.load(source, entry), plain = out.toJs({ dict_converter: Object.fromEntries }); out.destroy(); return plain; },
  async call(entry, args, bridge) { return JSON.parse(await py.run(entry, JSON.stringify(args), (r) => JSON.stringify(bridge.shop(JSON.parse(r))), async (r) => JSON.stringify(await bridge.ai(JSON.parse(r))))); },
});

/** A model that lives on the page: every request is posted there and answered later. */
const remote = (id) => new Proxy({}, { get: (_, name) => (...args) => new Promise((yes, no) => { const ask = nextAsk++; waiting.set(ask, { yes, no }); postMessage({ type: 'ai', id, ask, name, args }); }) });

const short = (v, n = 1500) => { const s = typeof v === 'string' ? v : null; return s != null ? (s.length > n ? s.slice(0, n) + '…' : s) : v; };
const slim = (v, depth = 0) => (Array.isArray(v) ? (v.length > 40 ? [...v.slice(0, 40).map((x) => slim(x, depth + 1)), `… and ${v.length - 40} more`] : v.map((x) => slim(x, depth + 1))) : v && typeof v === 'object' ? (depth > 5 ? '…' : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, slim(x, depth + 1)]))) : short(v));

self.onmessage = async ({ data: m }) => {
  if (m.type === 'ai') { const w = waiting.get(m.ask); waiting.delete(m.ask); if (w) m.error ? w.no(new Error(m.error)) : w.yes(m.value); return; }
  const failed = (e) => postMessage({ type: 'failed', id: m.id, message: e.message, code: e.code });
  if (m.type === 'parcel') { given = m.parcel; starting = null; if (m.id) try { await python(); postMessage({ type: 'done', id: m.id, result: { kept: await remember(given) } }); } catch (e) { given = null; failed(e); } return; }
  if (m.type === 'warm') { try { await python(); postMessage({ type: 'ready' }); } catch (e) { failed(e); } return; }
  if (m.type === 'exercise') { try { const py = await python(); postMessage({ type: 'ready' }); postMessage({ type: 'done', id: m.id, result: JSON.parse(await py.exercise(m.source, m.check, JSON.stringify(m.data ?? {}))) }); } catch (e) { failed(e); } return; }
  if (m.type === 'script') { try { const x = (await import(`../../content/lessons/${m.lesson}.js`)).default.body.find((b) => b.id === m.lab); postMessage({ type: 'ready' }); postMessage({ type: 'done', id: m.id, result: tryScript(m.source, x) }); } catch (e) { failed(e); } return; }
  if (m.type !== 'run') return;
  try {
    const py = await python(), host = hostOf(py), key = `${m.client.id}/${m.client.seed}`;
    postMessage({ type: 'ready' });
    if (!worlds.has(key)) worlds.set(key, buildWorld(m.client));
    const session = createSession(m.client, worlds.get(key), m.surface, m.options), loaded = host.load(m.source, session.entry);
    if (loaded.error) { postMessage({ type: 'done', id: m.id, result: { load: loaded.error, printed: loaded.printed } }); return; }
    const jobs = m.only ? session.jobs.filter((j, i) => (Array.isArray(m.only) ? m.only.includes(j.id) : i < m.only)) : session.jobs;
    const r = await runSession(session, host, { jobs, ...(m.live ? { model: remote(m.id) } : {}), onCase: (x, n, of) => postMessage({ type: 'case', id: m.id, n: n + 1, of, ok: x.verdict?.ok ?? null, failed: !!x.error }) });
    postMessage({ type: 'done', id: m.id, result: {
      printed: loaded.printed, grade: r.grade, effect: r.effect, state: r.state, seen: r.seen, probe: r.probe,
      cases: r.cases.map((x) => ({ id: x.id, title: x.job.title ?? '', input: slim(x.job.input), ok: x.verdict?.ok ?? null, why: x.verdict?.why ?? '', error: x.error ?? null, value: slim(x.value ?? null), trace: x.trace.slice(0, 120).map((t) => slim(t)), steps: x.trace.length })),
    } });
  } catch (e) { failed(e); }
};
