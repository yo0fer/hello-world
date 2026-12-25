// What the lab remembers between two starts: which programs you have opened in your own editor, and which exercises you have passed.
// A client's systems can only be used after their Build page was opened in the academy on this computer. The lab never says what a client needs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unseal } from '../app/js/engine/sealed.js';
import { buildWorld } from '../app/js/engine/world.js';

const here = fileURLToPath(new URL('.', import.meta.url)), sealed = fileURLToPath(new URL('../app/content/clients/', import.meta.url));
export const SAFE = /^[a-z][a-z0-9-]{1,40}$/;
export const EXERCISES = ['api', 'webhook', 'mcp', 'agent', 'team'];

export function openMemory({ data = join(here, 'data'), programs = join(here, 'programs') } = {}) {
  const file = join(data, 'progress.json'), read = () => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return {}; } };
  const state = { opened: {}, exercises: {}, ...read() }, save = () => { mkdirSync(data, { recursive: true }); writeFileSync(file, JSON.stringify(state, null, 1) + '\n'); };
  const place = (client, system) => join(programs, `${client}-${system}.py`), worlds = new Map();
  const load = (id) => {
    if (!worlds.has(id)) {
      const own = join(data, 'clients', `${id}.sealed.txt`), path = existsSync(own) ? own : join(sealed, `${id}.sealed.txt`); if (!existsSync(path)) return null;
      const client = unseal(readFileSync(path, 'utf8')); worlds.set(id, { client, world: buildWorld(client) });
    }
    return worlds.get(id);
  };
  return {
    state,
    /** The page hands over a program. From then on it can be tested outside the page. */
    keep(client, system, { source, sealed: text }) {
      if (text) { mkdirSync(join(data, 'clients'), { recursive: true }); writeFileSync(join(data, 'clients', `${client}.sealed.txt`), text); worlds.delete(client); }
      const known = load(client); if (!known?.client.surfaces?.[system]) return null;
      mkdirSync(programs, { recursive: true }); writeFileSync(place(client, system), source); (state.opened[client] ??= []).includes(system) || state.opened[client].push(system); save();
      return place(client, system);
    },
    program(client, system) { const path = place(client, system); return existsSync(path) ? { path, source: readFileSync(path, 'utf8') } : null; },
    async open(client, system) { return SAFE.test(client) && state.opened[client]?.includes(system) ? load(client) : null; },
    /** An exercise that passed all of its checks, together with the program that did it. */
    passed(exercise, { checks, source }) { const at = new Date().toISOString(); state.exercises[exercise] = { checks, on: at.slice(0, 10), at, source }; save(); },
  };
}
