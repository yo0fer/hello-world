// The academy on your own computer.   npm start
//
//   /          the academy itself, the same pages as on the web
//   /api/...   for the page: the AI you have chosen, and your programs as files
//   /v1/...    the practice web service, for your own programs. See lab/README.md
import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSettings } from './settings.mjs';
import { connectModel, ModelError } from './model.mjs';
import { createService } from './service.mjs';
import { EXERCISES, openMemory, SAFE } from './clients.mjs';
import { PARCEL } from '../app/js/py/parcel.js';

const root = fileURLToPath(new URL('..', import.meta.url)), app = join(root, 'app');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.tgz': 'application/gzip', '.woff2': 'font/woff2' };
const SAFETY = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "frame-ancestors 'none'" };

const json = (res, status, value) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SAFETY }); res.end(JSON.stringify(value)); };
async function body(req, most) { let size = 0; const parts = []; for await (const c of req) { size += c.length; if (size > most) throw new ModelError(413, 'That is too much text for one request.'); parts.push(c); } try { return JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { throw new ModelError(400, 'The request is not JSON.'); } }

export async function startLab({ settings = readSettings(), memory = openMemory(), service: options = {} } = {}) {
  const model = connectModel(settings.ai), service = createService({ keys: settings, clients: memory, model, ...options }); let running = 0;

  /** Only the academy's own page may ask. Another website in the same browser may not, and neither may another computer. */
  function trusted(req) {
    if (!settings.names.has(req.headers.host)) return false;
    const { origin } = req.headers; if (origin && !settings.names.has(origin.replace(/^https?:\/\//, ''))) return false;
    return req.method === 'GET' || req.headers['x-academy'] === '1';
  }
  async function api(req, res, url) {
    if (!trusted(req)) return json(res, 403, { error: 'Only the academy on this computer may ask that.' });
    const [, , what, client, system] = url.pathname.split('/').map(decodeURIComponent);
    if (what === 'status' && req.method === 'GET') return json(res, 200, { lab: true, model: model?.name ?? null, problem: settings.ai?.problem ?? null, exercises: Object.fromEntries(EXERCISES.map((x) => { const e = memory.state.exercises[x]; return [x, e ? { checks: e.checks, on: e.on, at: e.at } : null]; })) });
    if (what === 'exercises' && req.method === 'GET' && EXERCISES.includes(client)) return json(res, 200, { source: memory.state.exercises[client]?.source ?? null });
    if (what === 'model' && req.method === 'POST') return think(req, res);
    if (what === 'programs' && SAFE.test(client ?? '') && SAFE.test(system ?? '')) {
      if (req.method === 'GET') { const p = memory.program(client, system); return json(res, 200, p ? { file: relative(root, p.path), source: p.source } : { file: null, source: null }); }
      if (req.method === 'PUT') { const b = await body(req, 2e6); if (typeof b.source !== 'string') return json(res, 400, { error: 'The program is missing.' }); const path = memory.keep(client, system, b); return path ? json(res, 200, { file: relative(root, path) }) : json(res, 404, { error: 'The lab does not know this client.' }); }
    }
    return json(res, 404, { error: 'There is nothing here.' });
  }
  async function think(req, res) {
    if (!model) return json(res, 503, { error: settings.ai?.problem ?? 'The lab was started without an AI. lab/.env says how to connect one.' });
    const { messages, tier } = await body(req, 1e6), good = Array.isArray(messages) && messages.length && messages.every((m) => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string');
    if (!good) return json(res, 400, { error: 'The request has no messages.' });
    if (running >= 4) return json(res, 429, { error: 'Four answers are being written already. Wait for one of them.' });
    const stop = new AbortController(); res.on('close', () => stop.abort()); running++;
    try {
      for await (const piece of model.ask(messages.map(({ role, content }) => ({ role, content })), { tier, signal: stop.signal })) { if (!res.headersSent) res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...SAFETY }); res.write(piece); }
      if (!res.headersSent) return json(res, 502, { error: 'The AI had nothing to say. Try asking in a different way.' });
      res.end();
    } catch (e) { if (stop.signal.aborted) return; if (res.headersSent) res.destroy(); else json(res, e instanceof ModelError ? e.status : 502, { error: e.message }); } finally { running--; }
  }
  function file(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Only GET works here.' });
    const path = normalize(join(app, decodeURIComponent(url.pathname))), inside = relative(app, path);
    if (inside.startsWith('..') || inside.split(sep).some((p) => p.startsWith('.') && p !== '.')) return json(res, 404, { error: 'There is nothing here.' });
    const real = existsSync(path) && statSync(path).isDirectory() ? join(path, 'index.html') : path, type = TYPES[extname(real)];
    if (!type || !existsSync(real)) return json(res, 404, { error: 'There is nothing here.' });
    res.writeHead(200, { 'content-type': /^(text|application\/json)/.test(type) ? `${type}; charset=utf-8` : type, 'content-length': statSync(real).size, 'cache-control': real.includes(`${sep}vendor${sep}`) ? 'max-age=86400' : 'no-cache', ...SAFETY });
    return req.method === 'HEAD' ? res.end() : createReadStream(real).pipe(res);
  }
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`), at = url.pathname;
      if (at === '/v1/exercises' && req.method === 'POST' && req.headers.authorization === `Bearer ${settings.key}`) { const { exercise, passed, checks, source } = await body(req, 5e5); if (!EXERCISES.includes(exercise)) return json(res, 400, { error: { code: 'bad_request', message: 'There is no such exercise.' } }); if (passed) memory.passed(exercise, { checks: Number(checks) || 0, source: String(source ?? '') }); return json(res, 200, { ok: true }); }
      if (at === '/v1' || at.startsWith('/v1/')) return await service.handle(req, res, url);
      if (at.startsWith('/api/')) return await api(req, res, url);
      return file(req, res, url);
    } catch (e) { if (res.headersSent) return res.destroy(); return json(res, e instanceof ModelError ? e.status : e instanceof URIError || e.code === 'ERR_INVALID_URL' ? 400 : 500, { error: e instanceof ModelError ? e.message : 'The lab could not read this request.' }); }
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(settings.port, settings.host, ok); });
  const port = server.address().port; for (const n of ['localhost', '127.0.0.1', '[::1]']) settings.names.add(`${n}:${port}`);
  return { url: `http://localhost:${port}`, port, model, service, memory, close: () => { service.close(); server.closeAllConnections(); return new Promise((ok) => { server.close(ok); }); } };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const settings = readSettings(), { ai } = settings;
  if (!existsSync(join(app, 'vendor', PARCEL))) {
    console.log('First start: fetching Python for the browser, about 6 MB…');
    if (spawnSync(process.execPath, [join(root, 'tools/fetch-python.mjs')], { stdio: 'inherit' }).status) console.log('That did not work. Everything except running programs in the page will still work. Try again later with: npm run setup');
  }
  try {
    const lab = await startLab({ settings });
    console.log(`\n  The academy is open at  ${lab.url}\n  The practice service    ${lab.url}/v1   (keys are in lab/.env, first steps in lab/README.md)\n  AI                      ${lab.model ? `${lab.model.name}, key from ${ai.from}. You pay the provider for what you use.` : ai?.problem ?? 'none. Everything works without one. To connect one, open lab/.env.'}\n\n  Stop it with Control and C.\n`);
  } catch (e) {
    console.error(e.code === 'EADDRINUSE' ? `Port ${settings.port} is taken. Is the lab running already? Otherwise choose another one: LAB_PORT=4180 in lab/.env.` : e.message); process.exit(1);
  }
}
