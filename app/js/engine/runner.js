// Drives a session with a learner's code. The host decides where Python actually runs.
//
// host: { load(source, entry) -> { error?, printed }, call(entry, args, { shop(req), ai(req) }) -> { value?, error?, printed } }
import * as intake from './surfaces/intake.js';
import * as collections from './surfaces/collections.js';
import * as reminders from './surfaces/reminders.js';
import * as quotes from './surfaces/quotes.js';
import * as orders from './surfaces/orders.js';
import * as forecast from './surfaces/forecast.js';
import * as knowledge from './surfaces/knowledge.js';
import * as outreach from './surfaces/outreach.js';
import { practiceModel } from './practice.js';

export const SURFACES = { intake, collections, reminders, quotes, orders, forecast, knowledge, outreach };
export const createSession = (client, world, surface, options) => SURFACES[surface].create(client, world, options);

const ARGS = { classify: ['text', 'labels', 'instructions'], extract: ['text', 'fields', 'context'], write: ['instructions', 'facts', 'language'], answer: ['question', 'sources', 'instructions'], ask: ['prompt'] };
export async function askModel(model, session, { name, named }) {
  if (!ARGS[name]) return { error: { message: `ai has no "${name}". It can: ${Object.keys(ARGS).join(', ')}.` } };
  if (!model[name]) return { error: { message: 'ai.ask() needs a live model. The practice model can classify, extract, write and answer.' } };
  try { return { value: await model[name](...ARGS[name].map((k) => named[k])) }; } catch (e) { session.current?.trace.push({ t: 'ai', kind: name, input: named, error: e.message }); return { error: { message: e.message } }; }
}

export async function runSession(session, host, { model = practiceModel(session), jobs = session.jobs, onCase = () => {}, stop = () => false } = {}) {
  const bridge = { shop: (r) => session.call(r.name, r.args, r.named), ai: (r) => askModel(model, session, r) };
  for (const [i, job] of jobs.entries()) {
    if (stop()) break;
    const x = session.begin(job);
    const r = await host.call(session.entry, job.args, bridge);
    if (r.printed) x.trace.push({ t: 'print', text: r.printed });
    session.end({ error: r.error ?? null, value: r.value ?? null });
    onCase(x, i, jobs.length);
  }
  return { grade: session.grade(), cases: session.cases.filter((x) => !x.job.probe), probe: session.probe?.() ?? null, effect: session.mode === 'pilot' ? session.effect() : null, state: session.state?.() ?? null, seen: session.mode === 'pilot' ? session.seen?.() ?? null : null };
}
