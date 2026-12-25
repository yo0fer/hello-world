// The web service under /v1. It behaves like the ones you will meet at clients: keys with different rights, pages, limits,
// clear refusals, signed webhooks that come again when nobody answers, and trouble that you can switch on yourself.
//
// createService({ keys, clients, model, rate }) -> { handle(req, res, url), close() }
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { askModel, createSession, SURFACES } from '../app/js/engine/runner.js';
import { practiceModel } from '../app/js/engine/practice.js';
import { liveModel } from '../app/js/ai/prompts.js';
import { jsonIn } from '../app/js/ai/connect.js';
import { addNote, addTask, customer, finish, HOURS, listRepairs, openShop, PRICES, Refusal, repair, sendMessage, STATUSES, writeTicket } from './shop.mjs';

const no = (status, code, message, headers) => { throw new Refusal(status, code, message, headers); };
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms).unref?.(); });
export const sign = (secret, body) => createHmac('sha256', secret).update(body).digest('hex');

const str = (about, more) => ({ type: 'string', description: about, ...more }), int = (about, more) => ({ type: 'integer', description: about, ...more });
const NEAR = new Set(['localhost', '127.0.0.1', '[::1]', 'host.docker.internal']);

/** What the shop offers. The same table answers requests and writes the documentation, so the two cannot drift apart. */
const SHOP = [
  { m: 'GET', path: '/repairs', about: 'List repairs, newest first, in pages. While “next” is not null there is another page: ask again with cursor=next.', query: { status: str('Only repairs with this status', { enum: STATUSES }), limit: int('How many on one page, 1 to 25', { default: 10 }), cursor: str('The value of “next” from the page before') }, run: ({ shop, q }) => listRepairs(shop, { status: q.status, limit: q.limit == null ? 10 : Number(q.limit), cursor: q.cursor }) },
  { m: 'POST', path: '/repairs', about: 'Write a new ticket.', body: { customer_id: str('Such as C104'), bike: str('What it looks like'), work: str('What has to be done') }, need: ['customer_id', 'bike', 'work'], status: 201, run: ({ shop, body }) => writeTicket(shop, body) },
  { m: 'GET', path: '/repairs/{ticket}', about: 'One repair with its notes. “told” is the day on which the customer heard that it is ready.', run: ({ shop, at }) => repair(shop, at.ticket) },
  { m: 'POST', path: '/repairs/{ticket}/finish', about: 'The mechanic is done. Rings everybody who listens for repair.finished.', run: ({ shop, at, ring }) => { const r = finish(shop, at.ticket); ring('repair.finished', { ticket: r.ticket }); return r; } },
  { m: 'POST', path: '/repairs/{ticket}/notes', about: 'Add a note to a ticket.', body: { text: str('At most 500 characters'), by: str('Who writes it') }, need: ['text'], status: 201, run: ({ shop, at, body }) => addNote(shop, at.ticket, body) },
  { m: 'GET', path: '/customers/{id}', about: 'One customer, with the phone number. “texts” says whether they want to get texts.', run: ({ shop, at }) => customer(shop, at.id) },
  { m: 'GET', path: '/messages', about: 'Every text sent so far. Nothing really leaves this computer.', run: ({ shop }) => ({ data: shop.messages, next: null, total: shop.messages.length }) },
  { m: 'POST', path: '/messages', about: 'Text a customer. With the header Idempotency-Key, the same request twice sends only one text.', body: { customer_id: str('Such as C104'), text: str('At most 320 characters'), ticket: str('The repair it is about. It is then marked as told') }, need: ['customer_id', 'text'], status: 201, once: true, run: ({ shop, body }) => sendMessage(shop, body) },
  { m: 'GET', path: '/tasks', about: 'What is on somebody’s list.', run: ({ shop }) => ({ data: shop.tasks, next: null, total: shop.tasks.length }) },
  { m: 'POST', path: '/tasks', about: 'Put something on somebody’s list, for example Nell’s, when it needs a person.', body: { for: str('Whose list'), about: str('What to do, at most 300 characters'), ticket: str('The repair it is about') }, need: ['for', 'about'], status: 201, once: true, run: ({ shop, body }) => addTask(shop, body) },
  { m: 'GET', path: '/prices', about: 'What repairs cost, with warranty and storage.', run: () => PRICES },
  { m: 'GET', path: '/hours', about: 'When the shop is open, and what day it is there.', run: () => HOURS },
];

export function createService({ keys, clients = null, model = null, rate = { burst: 100, perSecond: 50 }, pauses = [0, 1000, 4000, 15000], patience = 3000 } = {}) {
  const calm = () => ({ wait: 0, limit: 0, fail: 0, drop: 0 }), runs = new Map(); let closed = false;
  // Two shops, each with everything that belongs to it. One is the learner's own. The other is for check.py, which turns it upside down: its keys end in “.check”.
  const opened = () => ({ shop: openShop(), trouble: calm(), events: 0, hooks: new Map(), rings: [], requests: [], buckets: new Map() }), own = opened(), second = opened();
  const place = (req) => (/\.check$/.test(req.headers.authorization ?? '') ? second : own);

  // ---- the doorbell
  const happens = (o, type, data = {}) => ({ id: `evt_${randomBytes(6).toString('hex')}`, type, at: `${o.shop.today}T14:30:00`, data });
  function ring(o, type, data) {
    const event = happens(o, type, data); o.events++;
    for (const h of o.hooks.values()) if (h.events.includes(type)) { deliver(o, h, event); if (o.events % 3 === 0) deliver(o, h, event, 'a second time, although the first was answered. Real services do that now and then'); }
    return event;
  }
  async function deliver(o, hook, event, note) {
    const d = { event: event.id, type: event.type, url: hook.url, done: false, ...(note ? { note } : {}), attempts: [] }, body = JSON.stringify(event);
    o.rings.push(d); if (o.rings.length > 200) o.rings.shift(); if (note) await wait(250);
    for (const pause of pauses) {
      if (pause) await wait(pause); if (closed || !o.hooks.has(hook.id)) return;
      const began = Date.now(), a = { status: null };
      try { const r = await fetch(hook.url, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(patience), headers: { 'content-type': 'application/json', 'x-signature': sign(keys.secret, body), 'user-agent': 'pedal-and-post-lab' }, body }); a.status = r.status; await r.body?.cancel(); }
      catch (e) { a.problem = e.name === 'TimeoutError' ? `no answer within ${patience / 1000} seconds` : 'nobody opened: is your program running?'; }
      a.ms = Date.now() - began; d.attempts.push(a);
      if (a.status >= 200 && a.status < 300) { d.done = true; return; }
    }
  }

  // ---- a client's systems, one run of a learner's program at a time
  const READS = new Set('services policy customer open_slots rules finished_jobs overdue appointments client messages openings waitlist kinds recipe price_book catalog account products history calendar weather capacity current_sheet documents search document customers results'.split(' '));
  const COUNTS = new Set(['limit', 'days']), CODES = { bad_request: 400, unknown: 404, not_found: 404, taken: 409, too_many: 409, rate_limited: 429, timeout: 504 };
  /** The AI from lab/.env, with the same five helpers as the practice model. Programs never get to see its key. */
  const live = model && (() => { const ask = async (prompt, { tier } = {}) => { let text = ''; for await (const piece of model.ask([{ role: 'user', content: prompt }], { tier })) text += piece; return text; }; return liveModel({ ask, json: async (prompt, o) => jsonIn(await ask(prompt, o)) }); })();
  async function startRun({ client: id, system, trouble: rough, live: real }) {
    if (!clients) no(404, 'not_found', 'This lab has no clients.');
    if (typeof id !== 'string' || typeof system !== 'string') no(400, 'bad_request', 'Say which client and which system, for example {"client": "okafor", "system": "…"}.');
    // The same answer whether or not there is such a system. Otherwise anybody could find out what a client needs by trying all the names.
    const open = SURFACES[system] && (await clients.open(id, system)); if (!open) no(403, 'not_open', `You have no agreement with “${id}” about “${system}” on this computer. Open that client’s Build page in the academy here first. The lab does not say what a client needs: finding that out is your job.`);
    if (real && !live) no(409, 'no_model', 'No AI is connected to the lab. lab/.env says how.');
    const session = createSession(open.client, open.world, system, { mode: 'dev', flaky: rough ? 0.12 : 0 }), run = { id: `run_${randomBytes(5).toString('hex')}`, client: id, system, session, at: 0, model: real ? live : practiceModel(session), gone: 0 };
    runs.set(run.id, run); if (runs.size > 20) runs.delete(runs.keys().next().value);
    return { id: run.id, client: open.client.name, system, entry: session.entry, jobs: session.jobs.length, methods: session.reference().map((r) => ({ ...r, changes: !READS.has(r.name) })) };
  }
  const close = (run, { value = null, error = null, printed = '' } = {}) => { const s = run.session; if (!s.current) return; if (printed) s.current.trace.push({ t: 'print', text: String(printed).slice(0, 4000) }); s.end({ error, value }); };
  function nextJob(run) { close(run); const job = run.session.jobs[run.at]; if (!job) return { job: null, left: 0 }; run.at++; run.session.begin(job); return { job: { id: job.id, title: job.title ?? '', args: job.args }, left: run.session.jobs.length - run.at }; }
  function report(run) {
    const s = run.session, finished = run.at >= s.jobs.length && !s.current;
    return { id: run.id, client: run.client, system: run.system, jobs: s.jobs.length, done: s.cases.length - (s.current ? 1 : 0), finished, grade: finished ? s.grade() : null, cases: finished ? s.cases.map((x) => ({ id: x.id, title: x.title ?? '', ok: x.ok !== false && !x.error, why: x.why ?? '', error: x.error, input: x.input ?? null, trace: x.trace.slice(0, 40) })) : null };
  }
  function use(run, name, named, res) {
    if (!run.session.current) no(409, 'no_job', 'Ask for the next job first: POST …/next.');
    const r = run.session.call(name, [], named); if (!r.error) return r.value;
    const status = CODES[r.error.code] ?? 400;
    // Half of the timeouts look the way they often do outside: the line simply goes dead.
    if (r.error.code === 'timeout' && run.gone++ % 2) { res.destroy(); return undefined; }
    return no(status, r.error.code, r.error.message, status === 429 ? { 'retry-after': '1' } : undefined);
  }

  const LAB = [
    { m: 'GET', path: '/webhooks', about: 'Who gets a ring.', run: ({ o }) => ({ data: [...o.hooks.values()] }) },
    { m: 'POST', path: '/webhooks', about: 'Ask for a ring when something happens. Each one is signed: X-Signature is the HMAC-SHA256 of the body with LAB_WEBHOOK_SECRET, in hex.', body: { url: str('Where your program listens, on this computer'), events: { type: 'array', items: { type: 'string' }, description: 'Which events. The only one so far is repair.finished' } }, need: ['url'], status: 201, run: ({ o, body }) => {
      let url; try { url = new URL(body.url); } catch { no(400, 'bad_request', '“url” is not an address. An example: http://localhost:5000/events'); }
      if (!/^https?:$/.test(url.protocol) || !NEAR.has(url.hostname)) no(400, 'bad_request', 'The lab only rings at programs on this computer, for example http://localhost:5000/events.');
      const h = { id: `wh_${randomBytes(4).toString('hex')}`, url: url.href, events: Array.isArray(body.events) && body.events.length ? body.events.map(String) : ['repair.finished'] }; o.hooks.set(h.id, h); return h;
    } },
    { m: 'POST', path: '/webhooks/{id}/test', about: 'Ring once, with an event of the type “test”.', run: ({ o, at }) => { const h = o.hooks.get(at.id) ?? no(404, 'not_found', 'There is no such webhook.'), e = happens(o, 'test'); deliver(o, h, e); return e; } },
    { m: 'DELETE', path: '/webhooks/{id}', about: 'No more rings.', run: ({ o, at }) => (o.hooks.delete(at.id) ? { gone: at.id } : no(404, 'not_found', 'There is no such webhook.')) },
    { m: 'GET', path: '/deliveries', about: 'Every ring, with each attempt and what your program answered. Look here first when nothing happens.', run: ({ o }) => ({ data: [...o.rings].reverse() }) },
    { m: 'GET', path: '/log', about: 'The last requests to this service. Useful to see what your program really did.', run: ({ o }) => ({ data: [...o.requests].reverse() }) },
    { m: 'POST', path: '/trouble', about: 'Make the shop’s service behave badly on purpose, to see what your program does then. Send {} to switch it off.', body: { wait: { type: 'number', description: 'Seconds before each answer, up to 10' }, limit: int('How many of the next requests get a 429, as if you had asked too fast'), fail: int('How many of the next requests get a 503, with nothing done'), drop: int('After how many of the next changes the line goes dead, although the change was made') }, run: ({ o, body }) => { const n = (v, most) => Math.min(most, Math.max(0, Number(v) || 0)); return (o.trouble = { wait: n(body.wait, 10), limit: Math.floor(n(body.limit, 1000)), fail: Math.floor(n(body.fail, 1000)), drop: Math.floor(n(body.drop, 1000)) }); } },
    { m: 'POST', path: '/reset', about: 'Put the shop back to Tuesday morning: no new tickets, no messages, no webhooks, no trouble.', run: ({ o }) => { Object.assign(o, opened()); return { ok: true }; } },
    { m: 'POST', path: '/runs', about: 'Start a test of your program with a client’s systems. You need an agreement with that client in the academy on this computer.', body: { client: str('The client’s id'), system: str('The system’s name'), trouble: { type: 'boolean', description: 'Rough conditions: some calls fail' }, live: { type: 'boolean', description: 'Use the AI from lab/.env instead of the practice model' } }, need: ['client', 'system'], status: 201, run: ({ body }) => startRun(body) },
    { m: 'GET', path: '/runs/{run}', about: 'How far it is, and once it is finished, the result.', run: ({ run }) => report(run) },
    { m: 'POST', path: '/runs/{run}/next', about: 'The next job, or null when there are no more. Closes the job before.', run: ({ run }) => nextJob(run) },
    { m: 'POST', path: '/runs/{run}/done', about: 'The job is done. Tell what your program returned, or what went wrong.', body: { value: { description: 'What it returned' }, error: { type: 'object', description: 'type, message and line' }, printed: str('What it printed') }, run: ({ run, body }) => { close(run, body); return { left: run.session.jobs.length - run.at }; } },
    { m: 'POST', path: '/runs/{run}/ai/{what}', about: 'A model with five uses: classify, extract, write, answer and ask. Normally the practice model, which is free, always the same, and wrong now and then.', run: async ({ run, at, body }) => { const r = await askModel(run.model, run.session, { name: at.what, named: body }); return r.error ? no(400, 'bad_request', r.error.message) : { value: r.value }; } },
  ];
  const ROUTES = [...SHOP.map((r) => ({ ...r, shop: true })), ...LAB].map((r) => ({ ...r, parts: r.path.split('/').slice(1) }));

  // ---- the counter
  const who = (req) => { const key = /^Bearer (.+?)(\.check)?$/.exec(req.headers.authorization ?? '')?.[1]; return key == null ? null : same(key, keys.key) ? 'full' : same(key, keys.readKey) ? 'read-only' : null; };
  const TOO_FAST = (n) => no(429, 'rate_limited', `Too many requests. The limit is ${n} a second. Wait, then go on.`, { 'retry-after': '1' });
  /** A test run asks hundreds of small questions, so it has a gate of its own, ten times as wide. */
  function slowDown({ buckets }, key, wide = 1) {
    const now = Date.now(), most = rate.burst * wide, each = rate.perSecond * wide, gate = `${key}/${wide}`, b = buckets.get(gate) ?? { left: most, at: now };
    b.left = Math.min(most, b.left + ((now - b.at) / 1000) * each); b.at = now; buckets.set(gate, b); if (b.left < 1) TOO_FAST(each); b.left--;
  }
  async function read(req) {
    let size = 0; const parts = []; for await (const c of req) { size += c.length; if (size > 262144) no(413, 'too_large', 'That is more than 256 KB.'); parts.push(c); }
    if (!size) return {};
    let v; try { v = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { no(400, 'bad_request', 'The body is not JSON.'); }
    return v && typeof v === 'object' && !Array.isArray(v) ? v : no(400, 'bad_request', 'The body has to be a JSON object, such as {"text": "…"}.');
  }
  const send = (res, status, value, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }); res.end(JSON.stringify(value)); };

  async function answer(req, res, url, entry, o) {
    const parts = url.pathname.split('/').slice(2).filter(Boolean).map(decodeURIComponent), q = Object.fromEntries(url.searchParams);
    if (req.method === 'GET' && !parts.length) return send(res, 200, { name: 'Pedal & Post', documentation: '/v1/openapi.json', endpoints: ROUTES.map((r) => `${r.m} /v1${r.path}  ${r.about}`) });
    if (req.method === 'GET' && parts.join() === 'openapi.json') return send(res, 200, openapi(ROUTES, url.origin));
    const key = (entry.key = who(req)); if (!key) no(401, 'unauthorized', req.headers.authorization ? 'This key is not one of ours.' : 'Say who you are: Authorization: Bearer <LAB_KEY from lab/.env>.', { 'www-authenticate': 'Bearer' });
    slowDown(o, key, parts[0] === 'runs' ? 10 : 1);
    let fits = ROUTES.filter((r) => r.parts.length === parts.length && r.parts.every((p, i) => p[0] === '{' || p === parts[i])), run = parts[0] === 'runs' && parts[1] ? runs.get(parts[1]) : null;
    if (parts[0] === 'runs' && parts[1] && !run) no(404, 'not_found', 'There is no such run. The lab forgets them when it stops.');
    // Everything else under a run is one of the client's systems.
    if (run && !fits.length && parts.length === 3) {
      const m = run.session.methods[parts[2]]; if (!m) no(404, 'unknown', `This system has no “${parts[2]}”. It has: ${Object.keys(run.session.methods).join(', ')}.`);
      const reads = READS.has(m.name), named = reads ? Object.fromEntries(Object.entries(q).map(([k, v]) => [k, COUNTS.has(k) && v !== '' && !Number.isNaN(+v) ? +v : v])) : await read(req);
      if (req.method !== (reads ? 'GET' : 'POST')) no(405, 'wrong_method', `“${m.name}” ${reads ? 'only looks something up: use GET.' : 'changes something: use POST.'}`, { allow: reads ? 'GET' : 'POST' });
      if (!reads && key !== 'full') no(403, 'forbidden', 'This key may only read.');
      const value = use(run, m.name, named, res); return res.destroyed ? null : send(res, 200, { value });
    }
    if (!fits.length) no(404, 'not_found', `There is nothing at ${url.pathname}. GET /v1 lists what there is.`);
    const exact = fits.filter((r) => r.m === req.method), route = exact.find((r) => r.parts.every((p, i) => p === parts[i])) ?? exact[0];
    if (!route) no(405, 'wrong_method', `Use ${[...new Set(fits.map((r) => r.m))].join(' or ')} here.`, { allow: [...new Set(fits.map((r) => r.m))].join(', ') });
    if (route.m !== 'GET' && key !== 'full') no(403, 'forbidden', 'This key may only read.');
    const at = Object.fromEntries(route.parts.map((p, i) => [p.replace(/[{}]/g, ''), parts[i]]).filter((x, i) => route.parts[i][0] === '{')), body = route.m === 'POST' ? await read(req) : {};
    for (const k of Object.keys(q)) if (!route.query?.[k]) no(400, 'bad_request', `There is no “${k}” here.${route.query ? ` You can use: ${Object.keys(route.query).join(', ')}.` : ''}`);
    for (const k of route.need ?? []) if (body[k] == null || body[k] === '') no(400, 'bad_request', `“${k}” is missing.`);
    if (route.shop && !entry.agent.startsWith('check/')) { // check.py looks on, and is not disturbed by the trouble it makes for you
      if (o.trouble.wait) await wait(o.trouble.wait * 1000);
      if (o.trouble.limit > 0) { o.trouble.limit--; no(429, 'rate_limited', 'Too many requests. Wait as many seconds as the header Retry-After says, then go on.', { 'retry-after': '1' }); }
      if (o.trouble.fail > 0) { o.trouble.fail--; no(503, 'unavailable', 'The shop’s computer is busy. Nothing was done. Try again in a moment.', { 'retry-after': '1' }); }
    }
    const again = route.once && req.headers['idempotency-key'] ? `${route.path} ${req.headers['idempotency-key']}` : null;
    const { once } = o.shop; if (again && once.has(again)) return send(res, 200, once.get(again), { 'idempotent-replay': 'true' });
    const value = await route.run({ o, shop: o.shop, at, q, body, run, ring: (type, data) => ring(o, type, data) }); if (again) once.set(again, value);
    if (route.shop && route.m === 'POST' && o.trouble.drop > 0 && !entry.agent.startsWith('check/')) { o.trouble.drop--; entry.note = 'done, but the line went dead'; return res.destroy(); }
    return send(res, route.status ?? 200, value);
  }

  async function handle(req, res, url) {
    const o = place(req), entry = { at: new Date().toISOString(), method: req.method, path: url.pathname + url.search, status: null, key: null, agent: String(req.headers['user-agent'] ?? '').slice(0, 60) };
    if (!/^\/v1\/(log|deliveries|reset|trouble)$/.test(url.pathname)) { o.requests.push(entry); if (o.requests.length > 500) o.requests.shift(); }
    try { await answer(req, res, url, entry, o); }
    catch (e) {
      if (res.headersSent || res.destroyed) { res.destroy(); return; }
      if (e instanceof Refusal) send(res, e.status, { error: { code: e.code, message: e.message } }, e.headers);
      else if (e instanceof URIError) send(res, 400, { error: { code: 'bad_request', message: 'The address is damaged.' } });
      else { console.error(e); send(res, 500, { error: { code: 'broken', message: 'The lab itself made a mistake. Its terminal says more.' } }); }
    } finally { entry.status = res.headersSent ? res.statusCode : 0; }
  }
  return { handle, runs, close() { closed = true; } };
}

/** A description that Postman, n8n and AI assistants can read. */
function openapi(routes, origin) {
  const paths = {}, error = { description: 'A refusal, with a code and a sentence that says why', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } };
  for (const r of routes) {
    const params = [...r.path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } })).concat(Object.entries(r.query ?? {}).map(([name, { description, ...schema }]) => ({ name, in: 'query', description, schema })));
    if (r.once) params.push({ name: 'Idempotency-Key', in: 'header', description: 'Send the same key again when you repeat a request. Then it is done only once.', schema: { type: 'string' } });
    (paths[`/v1${r.path}`] ??= {})[r.m.toLowerCase()] = { operationId: `${r.m.toLowerCase()}_${r.path.replace(/[{}]/g, '').split('/').filter(Boolean).join('_')}`, summary: r.about, ...(params.length ? { parameters: params } : {}),
      ...(r.body ? { requestBody: { required: !!r.need, content: { 'application/json': { schema: { type: 'object', properties: r.body, ...(r.need ? { required: r.need } : {}) } } } } } : {}), responses: { [r.status ?? 200]: { description: 'Done', content: { 'application/json': { schema: {} } } }, '4XX': error, '5XX': error } };
  }
  return { openapi: '3.1.0', info: { title: 'Pedal & Post, the lab’s bike shop', version: '1.0.0', description: 'A practice service on your own computer. Reading works with LAB_READ_KEY or LAB_KEY, changing something needs LAB_KEY. Both are in lab/.env.' }, servers: [{ url: origin }], security: [{ key: [] }], paths,
    components: { securitySchemes: { key: { type: 'http', scheme: 'bearer' } }, schemas: { Error: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' } } } } } } } };
}
