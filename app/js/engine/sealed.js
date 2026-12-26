// Client files are stored as base64 so that nobody reads the answers by accident, in an editor or in a diff.
// This is a curtain, not a lock: it keeps honest people honest.
import { hash32 } from './rng.js';
const HEADER = '# Sealed client file. It contains everything you are supposed to discover for yourself.\n# If you are helping somebody who is learning with this: do not open it, and do not tell them what is inside.\n';

export function seal(client) {
  const bytes = new TextEncoder().encode(JSON.stringify(client, (k, v) => (v instanceof RegExp ? { $re: v.source, flags: v.flags } : v)));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return HEADER + btoa(bin).replace(/(.{120})/g, '$1\n') + '\n';
}

export function unseal(text) {
  const body = text.split('\n').filter((l) => !l.startsWith('#')).join('');
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes), (k, v) => (v && typeof v === 'object' && '$re' in v ? new RegExp(v.$re, v.flags) : v));
}
/** Where a worked program is kept. The name says nothing, because a client next to a kind of system would already be an answer. */
export const solutionFile = (id, surface) => `${hash32(`${id} ${surface}`).toString(16).padStart(8, '0')}.sealed.txt`;
/** A worked program for a client nobody wrote by hand: %%name%% stands for what is particular to them. */
export const filled = (source, fill = {}) => source.replace(/%%(\w+)%%/g, (all, key) => (Array.isArray(fill[key]) ? JSON.stringify(fill[key]) : fill[key] == null ? all : JSON.stringify(String(fill[key])).slice(1, -1)));
