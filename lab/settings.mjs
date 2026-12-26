// What the lab knows about this computer: its own keys, and which AI to use. Everything comes from lab/.env.
// On the first start the lab makes up its own keys and writes them there. So there is never a key in the code.
import { appendFileSync, chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ENV_FILE = process.env.LAB_ENV_FILE || fileURLToPath(new URL('./.env', import.meta.url));
const EXAMPLE = fileURLToPath(new URL('./.env.example', import.meta.url));

/** Lines like KEY=value. Quotes around a value come off, and " #" starts a remark. lab/python/academy.py reads the file the same way. */
export function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line); if (!m) continue;
    const quoted = /^(["'])(.*?)\1\s*(?:#.*)?$/.exec(m[2]);
    out[m[1]] = quoted ? quoted[2] : m[2].replace(/(^|\s+)#.*$/, '');
  }
  return out;
}

const OWN = { LAB_KEY: 'lab_', LAB_READ_KEY: 'lab_read_', LAB_WEBHOOK_SECRET: 'whsec_' };

export function readSettings({ file = ENV_FILE, env = process.env } = {}) {
  const has = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {}, missing = Object.keys(OWN).filter((k) => !has[k] && !env[k]);
  if (missing.length) {
    if (!existsSync(file)) writeFileSync(file, existsSync(EXAMPLE) ? readFileSync(EXAMPLE, 'utf8') : '# Settings for the lab.\n');
    const lines = missing.map((k) => { has[k] = OWN[k] + randomBytes(16).toString('hex'); return `${k}=${has[k]}`; });
    appendFileSync(file, `\n# The lab made these up on its first start. Your programs use them to talk to it.\n${lines.join('\n')}\n`);
    try { chmodSync(file, 0o600); } catch { /* Windows has no such thing */ }
  }
  // The file wins over the terminal, because the file is where people look when something is wrong.
  const get = (k) => has[k] || env[k] || '', port = Number(get('LAB_PORT')) || 4173, host = get('LAB_HOST') || '127.0.0.1';
  const names = new Set(['localhost', '127.0.0.1', '[::1]'].map((n) => `${n}:${port}`));
  for (const n of get('LAB_NAMES').split(',')) if (n.trim()) names.add(n.trim());
  if (env.CODESPACE_NAME) names.add(`${env.CODESPACE_NAME}-${port}.${env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN || 'app.github.dev'}`);
  return { file, port, host, names, key: get('LAB_KEY'), readKey: get('LAB_READ_KEY'), secret: get('LAB_WEBHOOK_SECRET'), ai: chooseAI(get, (k) => (has[k] ? 'lab/.env' : 'your terminal')) };
}

/** AI= decides when it is set. Otherwise whatever has been filled in. */
export function chooseAI(get, from = () => 'lab/.env') {
  const wish = get('AI').toLowerCase(), model = get('MODEL');
  const kind = wish || (get('MODEL_URL') ? 'local' : get('OPENAI_API_KEY') ? 'openai' : get('ANTHROPIC_API_KEY') ? 'anthropic' : 'none');
  if (kind === 'none') return null;
  if (kind === 'openai') return get('OPENAI_API_KEY') ? { kind, model: model || 'gpt-6.2-sol', key: get('OPENAI_API_KEY'), from: from('OPENAI_API_KEY') } : { kind, problem: 'AI is set to openai, but OPENAI_API_KEY is empty.' };
  // Without a key, Anthropic's library uses the account you signed in to with "ant auth login".
  if (kind === 'anthropic') return { kind, model: model || 'claude-opus-5-6', key: get('ANTHROPIC_API_KEY') || null, from: get('ANTHROPIC_API_KEY') ? from('ANTHROPIC_API_KEY') : 'your sign-in' };
  if (kind === 'local') return get('MODEL_URL') && model ? { kind, model, url: get('MODEL_URL').replace(/\/+$/, ''), key: get('MODEL_KEY') || 'none', from: from('MODEL_URL') } : { kind, problem: 'A local model needs both MODEL_URL and MODEL, for example http://localhost:11434/v1 and gemma4.' };
  return { kind, problem: `AI is set to “${wish}”. It can be openai, anthropic, local or none.` };
}
