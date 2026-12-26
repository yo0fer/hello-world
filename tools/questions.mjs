// Puts the example questions into a client. Authors keep them in files of their own, in authoring/like:
//   <client>.mjs         { 'fact-id': ['a question that this fact answers', …] }
//   <client>.more.mjs    { 'person-id': [small facts that are only there because everybody gets asked such things] }
//   <client>.every.mjs   { 'person-id': { yesterday: 'fact-id' } }, which fact answers which subject of engine/ordinary.js
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function withQuestions(client, folder) {
  const part = async (kind) => { const file = join(folder, client.id + kind + '.mjs'); return existsSync(file) ? (await import(pathToFileURL(file))).default : {}; };
  const [like, more, every] = await Promise.all(['', '.more', '.every'].map(part));
  return { ...client, people: client.people.map((p) => {
    const subjects = {}; for (const [subject, fact] of Object.entries(every[p.id] ?? {})) (subjects[fact] ??= []).push(subject);
    return { ...p, facts: [...p.facts, ...(more[p.id] ?? [])].map((f) => ({ ...f, ...(like[f.id] ? { like: like[f.id] } : {}), ...(subjects[f.id] ? { every: subjects[f.id] } : {}) })) };
  }) };
}
