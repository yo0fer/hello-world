// The Python side of the lab, run the way a learner runs it: programs from the page, the five exercises, and their checks.
// Exercises 3 to 5 need the libraries from lab/python/requirements.txt. Without them those tests are skipped.
// LAB_PYTHON names a Python that has them.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startLab } from '../lab/server.mjs';
import { chooseAI, readSettings } from '../lab/settings.mjs';
import { openMemory } from '../lab/clients.mjs';
import { startPython } from '../lab/python-host.mjs';
import { createSession, runSession } from '../app/js/engine/runner.js';
import { buildWorld } from '../app/js/engine/world.js';
import { solutionFile, unseal } from '../app/js/engine/sealed.js';
import { clients } from './helpers.mjs';

const kit = fileURLToPath(new URL('../lab/python/', import.meta.url)), known = fileURLToPath(new URL('../app/content/solutions/', import.meta.url)), dir = mkdtempSync(join(tmpdir(), 'kit-'));
const plain = process.env.PYTHON ?? 'python3', own = join(kit, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const full = [process.env.LAB_PYTHON, existsSync(own) ? own : null, plain].filter(Boolean).find((p) => spawnSync(p, ['-c', 'import agents, mcp, pydantic']).status === 0), skip = full ? false : 'the libraries from lab/python/requirements.txt are not installed';
const run = (python, args, { cwd = kit, env = {} } = {}) => new Promise((ok) => { let out = ''; const p = spawn(python, args, { cwd, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1', NO_COLOR: '1', ...env } }); for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; }); p.on('close', (code) => ok({ code, out })); });

/** A lab of its own, with its own keys and memory, so that the tests can run side by side. */
async function openLab(name, ai = null) {
  const place = join(dir, name), file = `${place}.env`, settings = { ...readSettings({ file, env: {} }), port: 0, ai }, memory = openMemory({ data: join(place, 'data'), programs: join(place, 'programs') });
  const lab = await startLab({ settings, memory }); appendFileSync(file, `LAB_PORT=${lab.port}\nLAB_PROGRAMS=${join(place, 'programs')}\n`);
  return { ...lab, memory, env: { LAB_ENV_FILE: file } };
}
const solution = (id, surface) => { const f = join(known, solutionFile(id, surface)); return existsSync(f) ? unseal(readFileSync(f, 'utf8')).source : null; };
const cases = clients.flatMap((c) => Object.keys(c.surfaces).map((s) => ({ c, s, source: solution(c.id, s) }))).filter((x) => x.source);
let lab; before(async () => { lab = await openLab('main'); }); after(async () => { await lab.close(); rmSync(dir, { recursive: true, force: true }); });

test('a program from the page does the same outside of it', async () => {
  assert.ok(cases.length >= 6); const queue = [...cases], problems = [];
  await Promise.all([1, 2, 3].map(async () => {
    const host = await startPython();
    for (let x; (x = queue.pop());) {
      const session = createSession(x.c, buildWorld(x.c), x.s, { mode: 'dev' }); await host.load(x.source, session.entry); const { grade } = await runSession(session, host);
      lab.memory.keep(x.c.id, x.s, { source: x.source }); const { code, out } = await run(plain, ['run.py', x.c.id, x.s], { env: lab.env });
      if (code !== 0 || !out.includes(`${grade.score} points.`)) problems.push(`expected ${grade.score} points: ${out.slice(-160)}`);
    }
    host.stop();
  }));
  assert.deepEqual(problems, []);
});
test('a bad connection, and one case in detail', async () => {
  const x = cases.find((y) => y.s === 'intake'); lab.memory.keep(x.c.id, x.s, { source: x.source });
  const [rough, shown] = await Promise.all([run(plain, ['run.py', x.c.id, x.s, '--rough'], { env: lab.env }), run(plain, ['run.py', x.c.id, x.s, '--show', 't2'], { env: lab.env })]);
  assert.equal(rough.code, 0, rough.out); assert.match(rough.out, /with a bad connection/); assert.match(rough.out, /\d+ points\./);
  assert.equal(shown.code, 0, shown.out); assert.match(shown.out, /\nT2 /); assert.match(shown.out, /shop\.\w+/); assert.match(shown.out, /ai\.\w+/);
});
test('mistakes in a program are shown with their line', async () => {
  const c = cases.find((y) => y.s === 'intake').c, attempt = async (source) => { lab.memory.keep(c.id, 'intake', { source }); return (await run(plain, ['run.py', c.id, 'intake'], { env: lab.env })).out; };
  assert.match(await attempt('def handle(msg, shop, ai):\n    return msg["text"\n'), /SyntaxError in line \d/);
  assert.match(await attempt('def somebody(msg, shop, ai):\n    pass\n'), /There is no function called handle/);
  assert.match(await attempt('def handle(msg, shop, ai):\n    x = 1\n    return msg["price"]\n'), /KeyError in line 3/);
  assert.match(await attempt('async def handle(msg, shop, ai):\n    return ai.classify(msg["text"], ["a"])\n'), /Did you forget 'await'/);
  assert.match(await attempt('def handle(msg, shop, ai):\n    try:\n        shop.fly(1)\n    except ShopError as e:\n        print(e.code)\n        shop.services(1, 2, 3)\n'), /bad_request/);
});
test('with --live the connected AI is asked, and without one it says so', async () => {
  let asked = 0; const upstream = createServer((req, res) => { req.resume(); req.on('end', () => { asked++; res.writeHead(200, { 'content-type': 'text/event-stream' }); res.end(`data: ${JSON.stringify({ id: 'c', object: 'chat.completion.chunk', created: 1, model: 'm', choices: [{ index: 0, delta: { content: 'Here it is: {"label": "other", "found": false, "answer": "", "source": null}' }, finish_reason: null }] })}\n\ndata: [DONE]\n\n`); }); });
  await new Promise((ok) => { upstream.listen(0, '127.0.0.1', ok); }); const x = cases.find((y) => y.s === 'intake');
  const live = await openLab('live', { kind: 'local', model: 'm', key: 'none', url: `http://127.0.0.1:${upstream.address().port}/v1` });
  try {
    live.memory.keep(x.c.id, x.s, { source: x.source }); lab.memory.keep(x.c.id, x.s, { source: x.source });
    const [good, none] = await Promise.all([run(plain, ['run.py', x.c.id, x.s, '--live'], { env: live.env }), run(plain, ['run.py', x.c.id, x.s, '--live'], { env: lab.env })]);
    assert.equal(good.code, 0, good.out); assert.match(good.out, /with a live model/); assert.ok(asked > 3, 'the model was not asked'); assert.match(none.out, /No AI is connected/); assert.notEqual(none.code, 0);
  } finally { await live.close(); upstream.closeAllConnections(); upstream.close(); }
});

const FILES = { api: 'untold.py', webhook: 'webhook.py', mcp: 'mcp_server.py', agent: 'agent.py', team: 'team.py' };
describe('the five exercises', { concurrency: 5 }, () => {
  for (const [name, file] of Object.entries(FILES)) {
    const later = ['mcp', 'agent', 'team'].includes(name), python = later ? full : plain;
    test(`exercise ${name}: a finished one passes, and the lab makes a note of it`, { skip: later && skip }, async () => {
      // The learner's folder, with everything solved.
      const folder = join(dir, `solved-${name}`); cpSync(kit, folder, { recursive: true, filter: (f) => !/\.venv|__pycache__/.test(f) }); for (const f of Object.values(FILES)) copyFileSync(join(kit, 'answers', f), join(folder, f));
      const l = await openLab(`solved-${name}`);
      try { const { code, out } = await run(python, ['check.py', name], { cwd: folder, env: l.env }); assert.equal(code, 0, out); assert.match(out, /made a note/); assert.doesNotMatch(out, /Traceback/); assert.ok((await (await fetch(`${l.url}/api/status`)).json()).exercises[name].on); } finally { await l.close(); }
    });
    test(`exercise ${name}: the starting point does not pass yet`, { skip: later && skip }, async () => {
      const l = await openLab(`start-${name}`);
      try { const { code, out } = await run(python, ['check.py', name, '--first'], { env: l.env }); assert.equal(code, 1, out); assert.match(out, /\n {2}no /); assert.doesNotMatch(out, /Traceback/); assert.equal((await (await fetch(`${l.url}/api/status`)).json()).exercises[name], null); } finally { await l.close(); }
      assert.doesNotMatch(readFileSync(join(kit, file), 'utf8'), /lab_[0-9a-f]{8}/);
    });
  }
});
test('a check leaves the learner’s own shop alone, and explains the most common mistake', async () => {
  const l = await openLab('own-shop'), folder = join(dir, 'own-shop-files'); cpSync(kit, folder, { recursive: true, filter: (f) => !/\.venv|__pycache__/.test(f) });
  const ask = (...words) => run(plain, ['academy.py', ...words], { cwd: folder, env: l.env });
  try {
    // The lines from the guide, as some terminals hand them over: with everything after the #.
    assert.match((await ask('POST', '/repairs/R1046/notes', 'text=Called, no answer.', '#', 'a', 'note')).out, /^201/); assert.match((await ask('POST', '/trouble', 'fail=1', '#', 'the', 'next', 'request')).out, /"fail": 1/);
    const { code, out } = await run(plain, ['check.py', 'api'], { cwd: folder, env: l.env }); assert.equal(code, 1, out);
    assert.match(out, /KeyError: 'data'\n +The shop had just answered 429, .*answer\.status/); assert.match(out, /The shop had just answered 503/); assert.match(out, /The shop had just answered 401/); assert.doesNotMatch(out, /\.check|lab_/);
    assert.match((await ask('GET', '/hours')).out, /^503 +Retry-After: 1\n/, 'the trouble that the learner has ordered is gone'); assert.match((await ask('GET', '/repairs/R1046')).out, /Called, no answer\./);
  } finally { await l.close(); }
});
test('the same AI is chosen on both sides', { skip }, async () => {
  const code = 'import json, sys, os\nfrom live import connected_model\ntry:\n    m = connected_model()\n    print(json.dumps([type(m).__name__, str(m.model)]))\nexcept SystemExit as e:\n    print(json.dumps([str(e)[:20]]))';
  await Promise.all([{ OPENAI_API_KEY: 'k' }, { OPENAI_API_KEY: 'k', MODEL: 'gpt-6-luna' }, { MODEL_URL: 'http://localhost:11434/v1', MODEL: 'gemma4', OPENAI_API_KEY: 'k' }, { AI: 'openai', OPENAI_API_KEY: 'k', ANTHROPIC_API_KEY: 'k' }, { ANTHROPIC_API_KEY: 'k' }, {}].map(async (env, i) => {
    const file = join(dir, `choice-${i}.env`); appendFileSync(file, Object.entries(env).map(([k, v]) => `${k}=${v}\n`).join('') + '# nothing else\n'); const here = chooseAI((k) => env[k] ?? '');
    const there = JSON.parse((await run(full, ['-c', code], { env: { LAB_ENV_FILE: file, OPENAI_API_KEY: '', ANTHROPIC_API_KEY: '' } })).out.trim().split('\n').at(-1));
    assert.deepEqual(there, here?.kind === 'openai' ? ['OpenAIResponsesModel', here.model] : here?.kind === 'local' ? ['OpenAIChatCompletionsModel', here.model] : [here ? 'This exercise uses O' : 'No model is connecte']);
  }));
});
test('every file of the kit can be read by an older Python as well', () => {
  const files = [...readdirSync(kit).filter((f) => f.endsWith('.py')).map((f) => join(kit, f)), ...readdirSync(join(kit, 'answers')).filter((f) => f.endsWith('.py')).map((f) => join(kit, 'answers', f))];
  const r = spawnSync(plain, ['-c', 'import ast, sys\nfor f in sys.argv[1:]:\n    ast.parse(open(f, encoding="utf-8").read(), f, feature_version=(3, 10))', ...files], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
});
