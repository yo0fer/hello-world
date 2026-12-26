// The lab, when this page comes from it: your programs as files, and exercises that need a real computer.
// On the web there is none, and everything else works without it.
import { LAB } from '../content/lab.js';
import { record } from './progress.js';

/** Python has another name on a Mac or on Linux. */
export const PYTHON = /Windows/.test(globalThis.navigator?.userAgent ?? '') ? 'python' : 'python3';

async function ask(path, options = {}) {
  const r = await fetch(path, { ...options, headers: { 'content-type': 'application/json', 'x-academy': '1' } }), value = await r.json().catch(() => null);
  if (!r.ok || !value) throw new Error(value?.error ?? 'The lab did not answer.');
  return value;
}
/** null, or { model, problem, exercises, look(), read(client, system), keep(client, system, { source, sealed }) } */
export async function findDesk() {
  if (window.claude?.use) return null;
  const now = await ask('/api/status').catch(() => null); if (!now?.lab) return null;
  return {
    ...now,
    async look() { Object.assign(this, await ask('/api/status').catch(() => null)); },
    read: (client, system) => ask(`/api/programs/${client}/${system}`),
    keep: (client, system, program) => ask(`/api/programs/${client}/${system}`, { method: 'PUT', body: JSON.stringify(program) }),
    exercise: (id) => ask(`/api/exercises/${id}`),
  };
}

/** The exercises that have been passed, with the learner's own programs. They stay when the progress moves to another place. */
export const passed = (app) => { const had = app.store.get('lab')?.done ?? {}; return LAB.filter((x) => had[x.id]).map((x) => ({ ...x, ...had[x.id], about: x.about })); };

/** Take over what the checks in the lab have found out. Says whether there was anything new. */
export async function takeOver(app, desk) {
  const doc = app.store.get('lab') ?? { v: 1, done: {} }, news = LAB.filter((x) => desk.exercises?.[x.id] && desk.exercises[x.id].at !== doc.done[x.id]?.at);
  for (const x of news) { const { source } = await desk.exercise(x.id).catch(() => ({})); doc.done[x.id] = { ...desk.exercises[x.id], ...(source ? { source } : {}) }; }
  if (!news.length) return false;
  app.store.put('lab', doc);
  record(app, 'lab', LAB.filter((x) => doc.done[x.id]).flatMap((x) => x.shows.map((c) => ({ c, score: 1, tier: 1, real: false, what: `Lab: ${x.name}` }))));
  return true;
}
