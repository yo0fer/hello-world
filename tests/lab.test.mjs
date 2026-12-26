// The local lab: the server, the AI connections (against stand-ins), and the web service with everything that can go wrong.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { startLab } from '../lab/server.mjs';
import { chooseAI, parseEnv, readSettings } from '../lab/settings.mjs';
import { connectModel } from '../lab/model.mjs';
import { openMemory } from '../lab/clients.mjs';
import { sign } from '../lab/service.mjs';
import { SURFACES, createSession } from '../app/js/engine/runner.js';
import { buildWorld } from '../app/js/engine/world.js';
import { clients } from './helpers.mjs';

const dir = mkdtempSync(join(tmpdir(), 'lab-')), KEYS = { key: 'lab_full', readKey: 'lab_read', secret: 'whsec_test' };
const settings = (ai = null) => ({ port: 0, host: '127.0.0.1', names: new Set(), ai, ...KEYS });
const memory = (name) => openMemory({ data: join(dir, name, 'data'), programs: join(dir, name, 'programs') });
let lab, call; const servers = [];
const listen = (handler) => new Promise((ok) => { const s = createServer(handler).listen(0, '127.0.0.1', () => ok({ port: s.address().port, url: `http://localhost:${s.address().port}` })); servers.push(s); });
const bodyOf = async (req) => { let t = ''; for await (const c of req) t += c; return t; };
const until = async (f, ms = 4000) => { const end = Date.now() + ms; for (;;) { const v = await f(); if (v) return v; if (Date.now() > end) throw new Error('It never happened.'); await new Promise((ok) => setTimeout(ok, 20)); } };
const caller = (base) => async (method, path, body, { key = KEYS.key, headers = {} } = {}) => {
  const r = await fetch(`${base}/v1${path}`, { method, headers: { ...(key ? { authorization: `Bearer ${key}` } : {}), 'content-type': 'application/json', ...headers }, ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }) });
  return { status: r.status, headers: r.headers, body: await r.json().catch(() => null) };
};

before(async () => { lab = await startLab({ settings: settings(), memory: memory('main'), service: { rate: { burst: 5000, perSecond: 5000 }, pauses: [0, 40, 80], patience: 300 } }); call = caller(lab.url); });
after(async () => { await lab.close(); for (const s of servers) { s.closeAllConnections(); s.close(); } rmSync(dir, { recursive: true, force: true }); });

test('settings: keys are made up once, kept private, and read the same way every time', () => {
  const file = join(dir, 'fresh.env'), a = readSettings({ file, env: {} }), b = readSettings({ file, env: {} });
  assert.match(a.key, /^lab_[0-9a-f]{32}$/); assert.equal(new Set([a.key, a.readKey, a.secret]).size, 3);
  assert.deepEqual([b.key, b.readKey, b.secret], [a.key, a.readKey, a.secret]);
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o077, 0, 'other users of this computer can read the keys');
  writeFileSync(file, readFileSync(file, 'utf8') + '\nOPENAI_API_KEY="sk-file" # mine\nLAB_PORT=5005\n');
  const c = readSettings({ file, env: { OPENAI_API_KEY: 'sk-terminal' } }); assert.equal(c.ai.key, 'sk-file'); assert.equal(c.port, 5005); assert.equal(c.key, a.key);
  assert.deepEqual(parseEnv('A= 1 \nB="a # b"\nC=x # y\n#D=1\nE=\nexport F=\'q\''), { A: '1', B: 'a # b', C: 'x', E: '', F: 'q' });
});
test('settings: the right AI is chosen', () => {
  const ai = (o) => chooseAI((k) => o[k] ?? '');
  assert.equal(ai({}), null); assert.equal(ai({ OPENAI_API_KEY: 'k', AI: 'none' }), null);
  assert.equal(ai({ OPENAI_API_KEY: 'k', ANTHROPIC_API_KEY: 'k' }).kind, 'openai'); assert.equal(ai({ OPENAI_API_KEY: 'k', ANTHROPIC_API_KEY: 'k', AI: 'anthropic' }).kind, 'anthropic');
  assert.equal(ai({ OPENAI_API_KEY: 'k', MODEL_URL: 'http://localhost:11434/v1', MODEL: 'gemma4' }).kind, 'local');
  assert.match(ai({ MODEL_URL: 'http://localhost:11434/v1' }).problem, /MODEL/); assert.match(ai({ AI: 'openai' }).problem, /OPENAI_API_KEY/); assert.match(ai({ AI: 'other' }).problem, /openai, anthropic, local or none/);
});

test('the academy is served, and nothing else on the disk', async () => {
  const page = await fetch(lab.url + '/'); assert.equal(page.status, 200); assert.match(await page.text(), /Main Street AI academy/);
  assert.match((await fetch(lab.url + '/js/ui/app.js')).headers.get('content-type'), /javascript/);
  const raw = (path) => new Promise((ok) => { request({ port: lab.port, path, host: '127.0.0.1' }, (r) => { r.resume(); ok(r.statusCode); }).end(); });
  for (const path of ['/../package.json', '/%2e%2e/package.json', '/..%2f..%2fpackage.json', '/js/../../lab/.env', '/.env', '//etc/passwd', '/js', '/nothing.js', '/%']) assert.ok([400, 404].includes(await raw(path)), `${path} was answered`);
});
test('only the page on this computer may use the AI and the files', async () => {
  const ask = (path, headers, method = 'GET') => new Promise((ok) => { const r = request({ port: lab.port, host: '127.0.0.1', path, method, headers }, (x) => { x.resume(); ok(x.statusCode); }); r.end(method === 'GET' ? undefined : '{}'); }), host = `localhost:${lab.port}`;
  assert.equal(await ask('/api/status', { host }), 200);
  assert.equal(await ask('/api/status', { host: 'evil.example' }), 403, 'another name for this address');
  assert.equal(await ask('/api/status', { host, origin: 'https://evil.example' }), 403, 'another website');
  assert.equal(await ask('/api/model', { host }, 'POST'), 403, 'a plain form from another website');
  assert.equal(await ask('/api/model', { host, 'x-academy': '1' }, 'POST'), 503, 'no AI is connected');
  assert.equal(await ask('/api/programs/../x', { host, 'x-academy': '1' }, 'PUT'), 404);
});

// ---- the three ways to an AI, each against a stand-in that answers the way the real service does
const sse = (res, events) => { res.writeHead(200, { 'content-type': 'text/event-stream' }); for (const e of events) res.write((e.type ? `event: ${e.type}\n` : '') + `data: ${JSON.stringify(e)}\n\n`); res.end(events.at(-1)?.choices ? 'data: [DONE]\n\n' : ''); };
const seen = [];
async function standIn(reply) { return (await listen(async (req, res) => { const body = await bodyOf(req); seen.push({ url: req.url, headers: req.headers, body: body ? JSON.parse(body) : null }); reply(res, seen.at(-1)); })).url; }
const say = async (ai, options) => { let text = ''; for await (const t of connectModel(ai).ask([{ role: 'user', content: 'Hi' }, { role: 'assistant', content: 'Hello' }, { role: 'user', content: 'Again' }], options)) text += t; return text; };
const base = { id: 'resp_1', object: 'response', created_at: 1, model: 'gpt-6.2-sol', output: [], status: 'in_progress' };

test('AI: OpenAI', async () => {
  const url = await standIn((res) => sse(res, [{ type: 'response.created', sequence_number: 0, response: base }, { type: 'response.output_item.added', sequence_number: 1, output_index: 0, item: { type: 'message', id: 'm0', role: 'assistant', status: 'in_progress', content: [], phase: 'commentary' } }, { type: 'response.output_text.delta', sequence_number: 2, item_id: 'm0', output_index: 0, content_index: 0, delta: 'thinking aloud', logprobs: [] },
    { type: 'response.output_item.added', sequence_number: 3, output_index: 1, item: { type: 'message', id: 'm1', role: 'assistant', status: 'in_progress', content: [] } }, { type: 'response.output_text.delta', sequence_number: 4, item_id: 'm1', output_index: 1, content_index: 0, delta: 'Good ', logprobs: [] }, { type: 'response.output_text.delta', sequence_number: 5, item_id: 'm1', output_index: 1, content_index: 0, delta: 'morning.', logprobs: [] }, { type: 'response.completed', sequence_number: 6, response: { ...base, status: 'completed' } }]));
  const ai = { kind: 'openai', model: 'gpt-6.2-sol', key: 'sk-test', url: url + '/v1', from: 'lab/.env' };
  assert.equal(await say(ai, { tier: 'complex' }), 'Good morning.');
  const { url: at, headers, body } = seen.at(-1); assert.equal(at, '/v1/responses'); assert.equal(headers.authorization, 'Bearer sk-test'); assert.equal(body.model, 'gpt-6.2-sol'); assert.deepEqual(body.reasoning, { effort: 'high' }); assert.equal(body.store, false); assert.equal(body.input.length, 3);
});
test('AI: an OpenAI model that knows no effort is asked without it', async () => {
  const url = await standIn((res, { body }) => { if (body.reasoning) { res.writeHead(400, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ error: { message: "Unsupported parameter: 'reasoning.effort' is not supported with this model.", type: 'invalid_request_error' } })); } return sse(res, [{ type: 'response.output_text.delta', sequence_number: 1, item_id: 'm1', output_index: 0, content_index: 0, delta: 'Fine.', logprobs: [] }, { type: 'response.completed', sequence_number: 2, response: { ...base, status: 'completed' } }]); });
  assert.equal(await say({ kind: 'openai', model: 'gpt-older', key: 'sk', url: url + '/v1' }), 'Fine.');
});
const claude = (stop, texts) => [{ type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }, { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, ...texts.map((text) => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } })), { type: 'content_block_stop', index: 0 }, { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 5 } }, { type: 'message_stop' }];
test('AI: Anthropic, with a stand-in model when a filter declines', async () => {
  const url = await standIn((res) => sse(res, claude('end_turn', ['Good ', 'day.'])));
  assert.equal(await say({ kind: 'anthropic', model: 'claude-opus-5-6', key: 'sk-ant', url }, { tier: 'quick' }), 'Good day.');
  const { url: at, headers, body } = seen.at(-1); assert.match(at, /^\/v1\/messages/); assert.match(headers['x-api-key'] ?? headers.authorization, /^(Bearer )?sk-ant$/); assert.ok(headers['anthropic-version']); assert.match(headers['anthropic-beta'], /server-side-fallback-2026-07-01/);
  assert.equal(body.fallbacks, 'default'); assert.deepEqual(body.output_config, { effort: 'low' }); assert.ok(body.max_tokens >= 16000); for (const k of ['temperature', 'top_p', 'top_k']) assert.equal(body[k], undefined);
  const no = await standIn((res) => sse(res, claude('refusal', []))); await assert.rejects(say({ kind: 'anthropic', model: 'claude-opus-5-6', key: 'k', url: no }), /declined/);
  await say({ kind: 'anthropic', model: 'claude-haiku-5-5', key: 'k', url }); assert.equal(seen.at(-1).body.fallbacks, undefined, 'Haiku has no stand-in');
});
test('AI: a model on this computer', async () => {
  const url = await standIn((res) => sse(res, ['Hello', ' there.'].map((content) => ({ id: 'c', object: 'chat.completion.chunk', created: 1, model: 'gemma4', choices: [{ index: 0, delta: { content }, finish_reason: null }] }))));
  assert.equal(await say({ kind: 'local', model: 'gemma4', key: 'none', url: url + '/v1' }), 'Hello there.'); assert.equal(seen.at(-1).url, '/v1/chat/completions'); assert.equal(seen.at(-1).body.stream, true);
});
test('AI: what goes wrong is said in plain words, and the key never appears', async () => {
  const fail = async (status, body, ai) => { const url = await standIn((res) => { res.writeHead(status, { 'content-type': 'application/json', 'x-should-retry': 'false' }); res.end(JSON.stringify(body)); }); return say({ key: 'sk-secret-123', from: 'lab/.env', ...ai, url: ai.kind === 'anthropic' ? url : url + '/v1' }).then(() => assert.fail('no error'), (e) => e); };
  const open = { kind: 'openai', model: 'gpt-x' }, ant = { kind: 'anthropic', model: 'claude-x' };
  for (const [e, words, status] of [
    [await fail(401, { error: { message: 'Incorrect API key provided: sk-secret-123' } }, open), /did not accept the key/, 502], [await fail(404, { error: { message: 'no such model' } }, open), /no model called “gpt-x”/, 502], [await fail(429, { error: { message: 'You exceeded your current quota', code: 'insufficient_quota' } }, open), /no credit left/, 429], [await fail(429, { error: { message: 'Rate limit' } }, open), /too many requests/, 429],
    [await fail(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }, ant), /did not accept the key/, 502], [await fail(402, { type: 'error', error: { type: 'billing_error', message: 'x' } }, ant), /no credit left/, 429], [await fail(529, { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }, ant), /having trouble/, 502], [await fail(404, { error: { message: 'model not found' } }, { kind: 'local', model: 'gemma4' }), /ollama pull gemma4/, 502],
  ]) { assert.match(e.message, words); assert.equal(e.status, status); assert.doesNotMatch(e.message, /sk-secret/); }
  await assert.rejects(say({ kind: 'local', model: 'gemma4', key: 'none', url: 'http://127.0.0.1:9/v1' }), /Is your local model running/);
});
test('AI: the page gets the answer as it is written, and errors before the first word as JSON', async () => {
  let mode = 'good'; const url = await standIn((res) => (mode === 'good' ? sse(res, claude('end_turn', ['One', ' two'])) : (res.writeHead(401, { 'content-type': 'application/json' }), res.end('{"type":"error","error":{"type":"authentication_error","message":"no"}}'))));
  const with_ = await startLab({ settings: settings({ kind: 'anthropic', model: 'claude-opus-5-6', key: 'k', url, from: 'lab/.env' }), memory: memory('ai') });
  const post = (body) => fetch(with_.url + '/api/model', { method: 'POST', headers: { 'content-type': 'application/json', 'x-academy': '1' }, body: JSON.stringify(body) }), messages = [{ role: 'user', content: 'Count' }];
  try {
    assert.equal((await (await fetch(with_.url + '/api/status')).json()).model, 'Anthropic’s claude-opus-5-6');
    const r = await post({ tier: 'quick', messages }); assert.equal(r.status, 200); assert.equal(await r.text(), 'One two');
    assert.equal((await post({ messages: [{ role: 'system', content: 'x' }] })).status, 400);
    mode = 'bad'; const b = await post({ messages }); assert.equal(b.status, 502); assert.match((await b.json()).error, /did not accept the key/);
  } finally { await with_.close(); }
});

// ---- the practice service
test('service: no key, wrong key, and a key that may only read', async () => {
  assert.equal((await call('GET', '/repairs', undefined, { key: null })).status, 401); assert.equal((await call('GET', '/repairs', undefined, { key: 'lab_wrong' })).status, 401);
  assert.equal((await call('GET', '/repairs', undefined, { key: KEYS.readKey })).status, 200);
  for (const [m, p, b] of [['POST', '/repairs/R1046/notes', { text: 'x' }], ['POST', '/messages', { customer_id: 'C104', text: 'x' }], ['POST', '/reset'], ['POST', '/trouble', {}], ['DELETE', '/webhooks/x']]) assert.equal((await call(m, p, b, { key: KEYS.readKey })).status, 403, `${m} ${p}`);
  assert.equal((await call('GET', '/messages')).body.total, 0);
});
test('service: pages cover everything once', async () => {
  for (const [status, limit] of [['ready', 10], ['collected', 25], [null, 7]]) {
    const all = []; let cursor = null, total;
    do { const r = await call('GET', `/repairs?limit=${limit}${status ? `&status=${status}` : ''}${cursor ? `&cursor=${cursor}` : ''}`); assert.equal(r.status, 200); all.push(...r.body.data.map((x) => x.ticket)); ({ next: cursor, total } = r.body); } while (cursor);
    assert.equal(all.length, total); assert.equal(new Set(all).size, total); assert.ok(!status || total > limit, 'one page would be enough');
  }
  for (const q of ['status=done', 'limit=0', 'limit=100', 'limit=x', 'cursor=R1', 'statu=ready']) { const r = await call('GET', `/repairs?${q}`); assert.equal(r.status, 400, q); assert.equal(r.body.error.code, 'bad_request'); assert.ok(r.body.error.message.length > 20); }
});
test('service: a list never shows a phone number', async () => {
  let cursor = null; do { const r = await call('GET', `/repairs?limit=25${cursor ? `&cursor=${cursor}` : ''}`); assert.doesNotMatch(JSON.stringify(r.body), /555-\d{4}/); cursor = r.body.next; } while (cursor);
  assert.match((await call('GET', '/customers/C104')).body.phone, /^555-0142$/);
});
test('service: refusals say what is wrong', async () => {
  for (const [m, p, b, status, words] of [['GET', '/repairs/R9999', undefined, 404, /R1046/], ['GET', '/nothing', undefined, 404, /GET \/v1/], ['PUT', '/repairs/R1046', {}, 405, /GET/], ['POST', '/messages', '{oops', 400, /not JSON/], ['POST', '/messages', '[]', 400, /JSON object/], ['POST', '/messages', { customer_id: 'C104' }, 400, /“text”/], ['POST', '/messages', { customer_id: 'C104', text: 'x'.repeat(321) }, 400, /320/], ['POST', '/messages', { customer_id: 'C104', text: 'hi', ticket: 'R1046' }, 400, /somebody else/], ['POST', '/repairs/R1046/finish', undefined, 409, /already/], ['GET', '/repairs/%', undefined, 400, /./]]) {
    const r = await call(m, p, b); assert.equal(r.status, status, `${m} ${p}`); assert.match(r.body.error.message, words);
  }
});
test('service: too fast means 429 with a time to wait', async () => {
  const slow = await startLab({ settings: settings(), memory: memory('slow'), service: { rate: { burst: 5, perSecond: 5 } } }), ask = caller(slow.url);
  try { const codes = []; let last; for (let i = 0; i < 8; i++) { last = await ask('GET', '/hours'); codes.push(last.status); } assert.equal(codes[0], 200); assert.equal(last.status, 429); assert.equal(last.headers.get('retry-after'), '1'); await new Promise((ok) => setTimeout(ok, 1000)); assert.equal((await ask('GET', '/hours')).status, 200); } finally { await slow.close(); }
});
test('service: the same request twice sends one text, even when the line goes dead', async () => {
  await call('POST', '/reset'); const text = { customer_id: 'C104', text: 'Your bike is ready.' }, once = { headers: { 'idempotency-key': 'k1' } };
  await call('POST', '/trouble', { drop: 1 }); await assert.rejects(call('POST', '/messages', text, once)); assert.equal((await call('GET', '/messages')).body.total, 1, 'it was sent before the line went dead');
  const again = await call('POST', '/messages', text, once); assert.equal(again.status, 200); assert.equal(again.headers.get('idempotent-replay'), 'true'); assert.equal((await call('GET', '/messages')).body.total, 1);
  await call('POST', '/messages', text); assert.equal((await call('GET', '/messages')).body.total, 2, 'without a key it is a new text');
  await call('POST', '/trouble', { fail: 2 }); assert.equal((await call('POST', '/messages', text)).status, 503); assert.equal((await call('GET', '/hours')).status, 503); assert.equal((await call('GET', '/messages')).body.total, 2);
});
test('service: a text marks the repair as told, and some customers want none', async () => {
  await call('POST', '/reset'); const t = (await call('POST', '/repairs', { customer_id: 'C104', bike: 'red city bike', work: 'Brakes' })).body.ticket; await call('POST', `/repairs/${t}/finish`);
  assert.equal((await call('GET', `/repairs/${t}`)).body.told, null); await call('POST', '/messages', { customer_id: 'C104', ticket: t, text: 'Ready.' }); assert.ok((await call('GET', `/repairs/${t}`)).body.told);
  const deaf = await (async () => { for (let i = 101; i < 201; i++) { const c = (await call('GET', `/customers/C${i}`)).body; if (!c.texts) return c.id; } })();
  const r = await call('POST', '/messages', { customer_id: deaf, text: 'Hello' }); assert.equal(r.status, 403); assert.equal(r.body.error.code, 'opted_out'); assert.equal((await call('POST', '/tasks', { for: 'Nell', about: `Ring ${deaf}` })).status, 201);
});
test('service: the doorbell is signed, comes again when nobody answers, and keeps its id', async () => {
  await call('POST', '/reset'); const got = []; let answer = 500;
  const door = await listen(async (req, res) => { const body = await bodyOf(req); got.push({ body, sig: req.headers['x-signature'] }); res.writeHead(got.length >= 2 ? 200 : answer).end(); });
  assert.equal((await call('POST', '/webhooks', { url: 'https://example.com/x' })).status, 400, 'nothing leaves this computer'); assert.equal((await call('POST', '/webhooks', { url: 'nonsense' })).status, 400);
  const hook = (await call('POST', '/webhooks', { url: door.url + '/events' })).body, t = (await call('POST', '/repairs', { customer_id: 'C104', bike: 'x', work: 'y' })).body.ticket; await call('POST', `/repairs/${t}/finish`);
  await until(() => got.length >= 2); const [a, b] = got; assert.equal(a.sig, sign(KEYS.secret, a.body)); assert.equal(a.body, b.body); const e = JSON.parse(a.body); assert.equal(e.type, 'repair.finished'); assert.equal(e.data.ticket, t); assert.ok(e.id);
  const d = await until(async () => (await call('GET', '/deliveries')).body.data.find((x) => x.event === e.id && x.done)); assert.deepEqual(d.attempts.map((x) => x.status), [500, 200]);
  assert.equal((await call('DELETE', `/webhooks/${hook.id}`)).status, 200); const n = got.length; const t2 = (await call('POST', '/repairs', { customer_id: 'C104', bike: 'x', work: 'y' })).body.ticket; await call('POST', `/repairs/${t2}/finish`); await new Promise((ok) => setTimeout(ok, 120)); assert.equal(got.length, n);
});
test('service: the checks have a shop of their own, and leave the learner’s as it is', async () => {
  await call('POST', '/reset'); const checks = (m, p, b, key = KEYS.key) => call(m, p, b, { key: key + '.check' }), door = await listen((req, res) => { req.resume(); res.writeHead(200).end(); });
  await call('POST', '/repairs/R1046/notes', { text: 'Mine' }); await call('POST', '/webhooks', { url: door.url }); await call('POST', '/messages', { customer_id: 'C104', text: 'Mine' }); await call('POST', '/trouble', { fail: 1 });
  assert.equal((await checks('POST', '/reset')).status, 200); await checks('POST', '/repairs/R1046/notes', { text: 'Not mine' }); await checks('POST', '/trouble', { limit: 1 });
  const refused = await checks('GET', '/hours'); assert.equal(refused.status, 429); assert.match(refused.body.error.message, /Retry-After/); assert.doesNotMatch(refused.body.error.message, /\d/);
  assert.equal((await checks('GET', '/webhooks')).body.data.length, 0); assert.equal((await checks('GET', '/messages')).body.total, 0);
  assert.equal((await call('GET', '/hours')).status, 503, 'the trouble that the learner has ordered is gone'); assert.deepEqual((await call('GET', '/repairs/R1046')).body.notes.map((n) => n.text).filter((x) => /ine$/.test(x)), ['Mine']);
  assert.equal((await call('GET', '/webhooks')).body.data.length, 1); assert.equal((await call('GET', '/messages')).body.total, 1); assert.ok((await call('GET', '/log')).body.data.length >= 5);
  assert.equal((await checks('GET', '/hours', undefined, 'lab_wrong')).status, 401); assert.equal((await checks('POST', '/reset', undefined, KEYS.readKey)).status, 403);
});
test('service: the documentation covers every address', async () => {
  const doc = (await (await fetch(lab.url + '/v1/openapi.json')).json()), index = await (await fetch(lab.url + '/v1')).json(); let n = 0;
  for (const [path, methods] of Object.entries(doc.paths)) for (const [m, x] of Object.entries(methods)) { n++; assert.ok(x.summary.length > 10, path); for (const p of path.matchAll(/\{(\w+)\}/g)) assert.ok(x.parameters.some((y) => y.name === p[1] && y.in === 'path')); assert.ok(index.endpoints.some((e) => e.startsWith(`${m.toUpperCase()} ${path} `)), `${m} ${path}`); }
  assert.equal(n, index.endpoints.length); assert.equal(new Set(Object.values(doc.paths).flatMap((x) => Object.values(x).map((y) => y.operationId))).size, n, 'two operations have the same name');
  assert.doesNotMatch(JSON.stringify(doc) + JSON.stringify(index), new RegExp(clients.map((c) => c.name).join('|')));
});

// ---- the clients' systems
test('runs: the lab does not say what a client needs', async () => {
  const answers = []; for (const system of [...Object.keys(SURFACES), 'nonsense']) for (const c of clients) { const r = await call('POST', '/runs', { client: c.id, system }); assert.equal(r.status, 403); answers.push(r.body.error.message.replace(c.id, '*').replace(system, '*')); }
  assert.equal(new Set(answers).size, 1);
});
test('runs: every method either looks something up or changes something', async () => {
  const mem = memory('methods'), l = await startLab({ settings: settings(), memory: mem }), ask = caller(l.url), changes = new Set('book reply escalate opt_out close send_invoice send_reminder hand_to send_text confirm cancel offer hand_to_staff save_draft save_order save_plan ask_expert flag send hold_out'.split(' ')), known = new Set();
  try { for (const c of clients) for (const system of Object.keys(c.surfaces)) { mem.keep(c.id, system, { source: '#' }); const r = await ask('POST', '/runs', { client: c.id, system }); assert.equal(r.status, 201); for (const m of r.body.methods) { known.add(m.name); assert.equal(m.changes, changes.has(m.name), m.name); } assert.ok(r.body.jobs > 0); } } finally { await l.close(); }
  for (const m of changes) assert.ok(known.has(m), `${m} is not used anywhere`);
});
test('runs: one job at a time, the right verbs, and a result at the end', async () => {
  const mem = memory('jobs'), l = await startLab({ settings: settings(), memory: mem }), ask = caller(l.url), c = clients.find((x) => x.surfaces.intake), direct = createSession(c, buildWorld(c), 'intake', { mode: 'dev' });
  try {
    mem.keep(c.id, 'intake', { source: '#' }); const run = (await ask('POST', '/runs', { client: c.id, system: 'intake' })).body, at = `/runs/${run.id}`; assert.equal(run.entry, 'handle'); assert.equal(run.jobs, direct.jobs.length);
    assert.equal((await ask('GET', `${at}/services`)).status, 409, 'before the first job'); const first = (await ask('POST', `${at}/next`)).body; assert.deepEqual(first.job.args, JSON.parse(JSON.stringify(direct.jobs[0].args)));
    assert.ok((await ask('GET', `${at}/services`)).body.value); assert.equal((await ask('POST', `${at}/services`, {})).status, 405); assert.equal((await ask('GET', `${at}/reply?text=x`)).status, 405); assert.equal((await ask('POST', `${at}/reply`, { text: 'x' }, { key: KEYS.readKey })).status, 403); assert.equal((await ask('GET', `${at}/delete_everything`)).status, 404); assert.equal((await ask('POST', `${at}/reply`, {})).status, 400);
    assert.equal((await ask('GET', at)).body.grade, null); for (let i = 1; i < run.jobs; i++) await ask('POST', `${at}/next`); assert.equal((await ask('POST', `${at}/next`)).body.job, null);
    const end = (await ask('GET', at)).body; assert.equal(end.finished, true); assert.equal(end.done, run.jobs); assert.equal(end.grade.passed, false, 'doing nothing is not enough'); assert.ok(end.cases.every((x) => x.id));
  } finally { await l.close(); }
});
test('programs: the page can put one into a file, and only for clients it knows', async () => {
  const mem = memory('files'), l = await startLab({ settings: settings(), memory: mem }), c = clients[0], system = Object.keys(c.surfaces)[0], put = (path, body) => fetch(`${l.url}/api/programs/${path}`, { method: 'PUT', headers: { 'x-academy': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) });
  try {
    const r = await put(`${c.id}/${system}`, { source: 'print("hi")\n' }); assert.equal(r.status, 200); const back = await (await fetch(`${l.url}/api/programs/${c.id}/${system}`)).json(); assert.equal(back.source, 'print("hi")\n');
    for (const path of ['nobody/intake', `${c.id}/nonsense`, '..%2f..%2fx/intake', 'A/intake']) assert.equal((await put(path, { source: 'x' })).status, 404, path);
    assert.equal((await put(`${c.id}/${system}`, {})).status, 400);
    assert.deepEqual(await (await fetch(`${l.url}/api/programs/${clients[1].id}/${system}`)).json(), { file: null, source: null });
  } finally { await l.close(); }
});
test('exercises: what has been passed is kept with its program, and only programs with the key can say so', async () => {
  const mem = memory('exercises'), l = await startLab({ settings: settings(), memory: mem }), report = (body, key = KEYS.key) => fetch(`${l.url}/v1/exercises`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }), status = async (from = l) => (await (await fetch(`${from.url}/api/status`)).json()).exercises;
  try {
    assert.notEqual((await report({ exercise: 'mcp', passed: true, checks: 9 }, KEYS.readKey)).status, 200); assert.equal((await report({ exercise: 'nonsense', passed: true })).status, 400);
    assert.equal((await report({ exercise: 'api', passed: false, checks: 8 })).status, 200); assert.equal((await status()).api, null);
    assert.equal((await report({ exercise: 'mcp', passed: true, checks: 9, source: 'print("mine")' })).status, 200); const s = await status(); assert.equal(s.mcp.checks, 9); assert.match(s.mcp.on, /^\d{4}-\d\d-\d\d$/); assert.equal(s.mcp.source, undefined);
    assert.equal((await (await fetch(`${l.url}/api/exercises/mcp`)).json()).source, 'print("mine")'); assert.equal((await fetch(`${l.url}/api/exercises/nonsense`)).status, 404);
  } finally { await l.close(); }
  const again = await startLab({ settings: settings(), memory: memory('exercises') }); try { assert.equal((await status(again)).mcp.checks, 9); } finally { await again.close(); }
});
test('the template for the settings switches nothing on, and the first start copies it', () => {
  const example = readFileSync(new URL('../lab/.env.example', import.meta.url), 'utf8'), empty = parseEnv(example); assert.ok(Object.values(empty).every((v) => v === ''), 'the template contains a value'); assert.equal(chooseAI((k) => empty[k] ?? ''), null);
  const file = join(dir, 'copied.env'); assert.equal(readSettings({ file, env: {} }).ai, null); assert.ok(readFileSync(file, 'utf8').startsWith(example));
  // Taking away the # in front of the example for a local model is enough.
  const local = parseEnv(example.replace('# MODEL_URL=', 'MODEL_URL=').replace('# MODEL=gemma4', 'MODEL=gemma4')); assert.deepEqual(chooseAI((k) => local[k] ?? '')?.kind, 'local');
});
