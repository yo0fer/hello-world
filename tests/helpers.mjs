import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { unseal } from '../app/js/engine/sealed.js';

const dir = fileURLToPath(new URL('../app/content/clients/', import.meta.url));
export const clients = readdirSync(dir).filter((f) => f.endsWith('.sealed.txt')).map((f) => unseal(readFileSync(dir + f, 'utf8')));
export const clone = (x) => structuredClone(x);
