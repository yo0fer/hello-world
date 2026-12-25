// Loads clients and lessons. Client files stay sealed on disk and are only opened when somebody walks through the door.
import { seal, unseal, filled, solutionFile } from './engine/sealed.js';
import { buildWorld } from './engine/world.js';

const at = (path) => new URL('../content/' + path, import.meta.url);
const text = async (path) => { const r = await fetch(at(path)); if (!r.ok) throw new Error(`Could not load ${path} (${r.status}).`); return r.text(); };
let index = null; const clients = new Map(), worlds = new Map();

/** The street: what anybody can see from the sidewalk. */
export async function streetIndex(store) {
  index ??= JSON.parse(await text('clients/index.json'));
  const made = store.ids('client-').map((id) => store.get(id)).filter(Boolean).map((d) => ({ ...d.outside, made: true }));
  return [...index, ...made];
}
export const outside = (c) => ({ id: c.id, name: c.name, short: c.short, industry: c.industry, place: c.place, tier: c.tier, look: c.look, people: c.people.length });

export async function openClient(id, store) {
  if (!clients.has(id)) {
    const made = store.get('client-' + id);
    clients.set(id, unseal(made ? made.sealed : await text(`clients/${id}.sealed.txt`)));
  }
  const client = clients.get(id);
  if (!worlds.has(id)) worlds.set(id, buildWorld(client));
  return { client, world: worlds.get(id) };
}
/** How an experienced builder did it. Only ever asked for after the debrief. */
export async function solutionFor(id, surface, store) {
  const made = store.get('client-' + id);
  try { const { source } = unseal(await text(`solutions/${solutionFile(made ? 'any' : id, surface)}`)); return made ? filled(source, unseal(made.sealed).fill) : source; } catch { return null; }
}
/** Clients nobody has seen are kept with the learner's own work, sealed like the others. */
export function keepClient(store, client, at) { store.put('client-' + client.id, { v: 1, id: client.id, at, outside: outside(client), sealed: seal(client) }); return client.id; }
export function dropClient(store, id) { store.remove('client-' + id); store.remove('eng-' + id); clients.delete(id); worlds.delete(id); }
