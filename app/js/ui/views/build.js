// The workshop. Real Python, real tests, and a developer to direct when an AI is available.
import { h, swap, codeBlock, md, copy } from '../dom.js';
import { editor } from '../editor.js';
import { createSession } from '../../engine/runner.js';
import { solution } from '../../engine/proposal.js';
import { spend, note } from '../../engine/engagement.js';
import { conditions, incidentsFor, WEEKS } from '../../engine/pilot.js';
import { plural } from '../../engine/format.js';
import { BUILDS } from '../../../content/builds.js';
import { develop, liveModel } from '../../ai/prompts.js';
import { pickSamples } from '../../engine/portfolio.js';
import { PYTHON } from '../../desk.js';
import { hash32 } from '../../engine/rng.js';
import { say, tick, cross } from '../parts.js';
import { addPython } from '../python.js';
import { place } from '../../py/pieces.js';

const AI_DOC = [['ai.classify(text, labels, instructions="")', 'Picks one label. Labels are best given with their meaning: {"booking": "wants a visit"}.'], ['ai.extract(text, fields, context="")', 'Pulls out values. Missing ones come back as None. Say in the context what today is.'], ['ai.write(instructions, facts=None, language="en")', 'Writes a message from the facts you give it.'], ['ai.answer(question, sources, instructions="")', 'Answers from your sources. Gives back answer, source and found.']];
const text = (v) => (typeof v === 'string' ? v : JSON.stringify(v, null, 1));

/** What happened in one test, step by step. */
export function trace(x) {
  const step = (t) => t.t === 'print' ? h('li', null, h('span', { class: 'soft' }, 'Printed: '), h('code', null, t.text)) : t.t === 'ai' ? h('li', null, h('strong', null, `ai.${t.kind}`), ' ', h('span', { class: 'soft' }, 'said '), h('code', null, text(t.output ?? t.error ?? ''))) : h('li', null, h('strong', null, `shop.${t.name}`), t.args && Object.keys(t.args).length ? h('code', null, text(t.args)) : null, t.error ? h('span', null, ' failed: ', h('code', null, t.error)) : t.result != null ? h('details', null, h('summary', null, 'What came back'), h('pre', null, h('code', null, text(t.result).slice(0, 3000)))) : null);
  return h('details', { class: 'case' }, h('summary', null, h('span', null, x.title || (typeof x.input === 'string' ? x.input : x.input?.text) || x.id)), h('div', { class: 'stack tight' }, x.input && typeof x.input === 'object' ? h('pre', { class: 'well' }, h('code', null, text(x.input))) : null, x.error ? say('bad', h('p', null, h('strong', null, x.error.type ? x.error.type + ': ' : ''), x.error.message, x.error.line ? ` (line ${x.error.line})` : '')) : null, x.why ? h('p', null, x.why) : null, x.trace.length ? h('ol', { class: 'steps' }, x.trace.map(step)) : h('p', { class: 'soft' }, 'Your code did nothing here.'), x.steps > x.trace.length ? h('small', null, `${x.steps - x.trace.length} more steps not shown.`) : null));
}

/** How many are enough on a line of the test results, when it does not have to be all of them. */
export const enough = (c) => { const n = Math.ceil(c.need * c.total - 1e-9); return c.need != null && n < c.total ? n : null; };

export function gradeView(grade, tips = {}, { hideTips = false } = {}) {
  const order = [...grade.checks].filter((c) => c.rate != null).sort((a, b) => (a.passed - b.passed) || (b.critical - a.critical) || b.weight - a.weight);
  return h('div', null, order.some((c) => enough(c) != null) ? h('small', null, 'A line counts in full once it has enough. The lines that matter most count more than the others.') : null, order.map((c) => h('div', { class: 'check' }, c.passed ? tick(true) : c.critical ? cross() : tick(false), h('span', null, h('strong', null, c.name), !c.passed && c.critical ? h('small', null, ' Must be fixed before it can go live.') : null), h('span', { class: 'num soft' }, `${c.hits} of ${c.total}`, enough(c) != null ? h('small', null, `${enough(c)} is enough`) : null), !c.passed && !hideTips ? h('div', { class: 'stack tight' }, tips[c.id] ? h('p', null, md(tips[c.id])[0]?.childNodes.length ? [...md(tips[c.id])[0].childNodes] : tips[c.id]) : null, c.examples.length ? h('ul', { class: 'pins' }, c.examples.map((e) => h('li', null, e.text, e.why ? h('small', null, ' ' + e.why) : null))) : null) : null)));
}

export default function build(ctx) {
  const { app, client, world, eng, project, save, go } = ctx, a = project.agreed, sol = solution(a.solution), guide = BUILDS[sol.surface], mem = (app.memory[client.id] ??= {}), b = (project.build ??= { source: guide.starter, runs: 0, best: 0, tests: null, accepted: null, live: null });
  const session = createSession(client, world, sol.surface, { mode: 'dev' }), live = eng.stage === 'pilot' || eng.stage === 'report' || eng.stage === 'done', at = (project.pilot?.weeks ?? []).filter(Boolean).length;
  // Once the program is live, the tests include whatever has changed at the client this week.
  const cond = eng.stage === 'pilot' && at < WEEKS && project.pilot?.plan ? conditions(client, project, at) : null, { surge, holdout, ...changed } = cond?.notes ?? {}, event = cond && (cond.flaky || Object.values(changed).some(Boolean)) ? incidentsFor(client, a)[at] : null;
  const out = h('div', { class: 'stack', id: 'results', role: 'region', 'aria-label': 'Test results' }), bar = h('div', { class: 'row', id: 'run-state', role: 'status' });
  const ed = editor({ id: 'code', value: b.source, onchange: (v) => { b.source = v; later(); atClient(); }, onrun: () => run() });
  let timer; const later = () => { clearTimeout(timer); timer = setTimeout(save, 700); };
  app.lab.warm().then((here) => { if (!here && !bar.childElementCount) bar.append(addPython(app)); });

  /* Which version the client uses, and the way to give them this one. It follows every key press. */
  const running = h('div', { class: 'row', id: 'running', role: 'status' }), deploys = live && eng.stage === 'pilot';
  function atClient() {
    if (!deploys) return; const same = b.live === ed.value;
    if (running.dataset.same === String(same)) return; running.dataset.same = String(same);
    swap(running, h('span', null, same ? 'The client uses exactly this version.' : 'The client still uses an older version.'), same ? null : h('button', { type: 'button', id: 'deploy', class: 'small', 'data-run': '', onclick: deploy }, 'Put this version live'));
  }

  const show = (r) => {
    mem.run = r; if (!r) return;
    if (r.load) { swap(out, say('bad', h('p', null, h('strong', null, 'Python could not read your code. '), r.load.message, r.load.line ? ` Look at line ${r.load.line}.` : ''))); ed.flag(r.load.line ?? null); return; }
    const g = r.grade, bad = r.cases.filter((x) => x.ok === false || x.error), first = bad.find((x) => x.error?.line); ed.flag(first?.error.line ?? null);
    swap(out, h('div', { class: 'row apart' }, h('h2', null, r.mode === 'accept' ? 'Acceptance test' : r.mode === 'live' ? 'With a live model' : 'Test results'), h('span', { class: 'big' }, `${g.score} of 100`)),
      g.passed ? say('good', h('p', null, r.mode === 'accept' ? (deploys ? 'It passed on cases it had never seen, and the client uses this version now.' : 'It passed on cases it had never seen. The owner can switch it on.') : deploys ? 'All the important tests pass. You can put this version live.' : 'All the important tests pass. Now try the acceptance test, with new cases it has not seen.')) : say(g.blocked.length ? 'bad' : 'warn', h('p', null, g.blocked.length ? 'At least one test that protects customers fails. Fix those first.' : 'Nothing dangerous, but not good enough yet.')),
      gradeView(g, guide.tips, { hideTips: r.mode === 'accept' }), r.mode === 'accept' && !g.passed ? h('p', { class: 'soft' }, 'The acceptance cases stay hidden, so that you fix the cause and not the case. Go back to the ordinary tests, and think about what could go wrong there.') : null,
      r.mode !== 'accept' && bad.length ? h('section', { class: 'stack tight' }, h('h3', null, `${plural(bad.length, 'case')} to look at`), bad.slice(0, 12).map(trace)) : null, r.mode !== 'accept' ? h('details', null, h('summary', null, 'Every case, with what your code did'), r.cases.map(trace)) : null, r.printed ? h('details', null, h('summary', null, 'Printed while loading'), h('pre', null, h('code', null, r.printed))) : null);
  };
  async function run(mode = 'dev') {
    const opts = mode === 'accept' ? { mode: 'accept' } : { mode: 'dev', flaky: Math.max(cond?.flaky ?? 0, document.getElementById('rough')?.checked ? 0.12 : 0), notes: changed }, source = ed.value;
    swap(bar, h('span', { class: 'busy' }), h('span', { id: 'count' }, 'Starting Python…'), h('button', { type: 'button', class: 'second small', onclick: () => app.lab.stop() }, 'Stop')); buttons(true);
    try {
      const r = await app.lab.run({ client, surface: sol.surface, options: opts, source, model: mode === 'live' ? liveModel(app.model) : null, only: mode === 'live' ? 6 : null, limit: mode === 'live' ? 120000 : 12000 }, { onReady: () => { const c = document.getElementById('count'); if (c) c.textContent = 'Running your code…'; }, onCase: (m) => { const c = document.getElementById('count'); if (c) c.textContent = `Case ${m.n} of ${m.of}`; } });
      r.mode = mode; b.runs++; spend(eng, 5);
      if (r.grade) { b.tests = { mode, score: r.grade.score, passed: r.grade.passed, blocked: r.grade.blocked, source, checks: r.grade.checks.map(({ id, name, hits, total, passed, critical }) => ({ id, name, hits, total, passed, critical })) }; if (mode === 'dev') b.best = Math.max(b.best, r.grade.score); if (r.grade.passed && (mode === 'dev' || (mode === 'accept' && !b.samples))) b.samples = pickSamples(r.cases); (b.history ??= []).push({ mode, score: r.grade.score, day: eng.day }); if (b.history.length > 60) b.history.shift(); }
      if (mode === 'accept' && r.grade?.passed) { b.accepted = { score: r.grade.score, day: eng.day, checks: b.tests.checks }; b.live = source; if (eng.stage === 'build') eng.stage = 'pilot'; note(eng, { kind: 'accepted', score: r.grade.score }); }
      save(); swap(bar); show(r); app.say(r.grade ? `Score ${r.grade.score} of 100` : 'Your code did not load.');
      if (mode === 'accept' && r.grade?.passed) { await app.refresh(); document.getElementById('results')?.scrollIntoView({ block: 'start' }); }
    } catch (e) { swap(bar, e.code === 'no-python' ? addPython(app, { then: () => run(mode) }) : say('bad', h('p', null, e.message))); }
    buttons(false);
  }

  /* In the lab, the same program can also be an ordinary file. b.filed: what page and file had in common the last time. */
  const own = h('section', { class: 'panel stack tight', id: 'own-editor', hidden: true }), same = (v) => v.replace(/\r\n/g, '\n').trimEnd(), print = (v) => hash32(same(v));
  async function look(said = '') {
    const desk = app.desk; if (!desk) return; own.hidden = false;
    const { file, source } = await desk.read(client.id, sol.surface).catch(() => ({})), here = print(ed.value), there = file ? print(source) : null, sure = (what) => app.confirm(what, 'What is there now was changed since the two were last the same. It cannot be brought back.', 'Replace it');
    const put = async () => { if (file && there !== b.filed && there !== here && !await sure('Replace the program in the file?')) return; try { await desk.keep(client.id, sol.surface, { source: ed.value, sealed: app.store.get('client-' + client.id)?.sealed }); b.filed = print(ed.value); save(); look(file ? 'The file has this version now.' : ''); } catch (e) { app.toast(e.message); } };
    const take = async () => { if (here !== b.filed && !await sure('Replace the program on this page?')) return; ed.value = source; b.filed = there; save(); look('The version from the file is in the editor above. Run the tests on it.'); };
    const button = (first, id, what, label) => h('button', { type: 'button', id, class: first ? '' : 'second', onclick: what }, label), changed = here !== there && there !== b.filed;
    swap(own, h('h2', null, 'Your own editor'), !file ? [h('p', null, 'With a real client your program is a file on a computer, and their systems are on the other end of a line. You can work like that here as well: in any editor, with the same tests in a terminal.'), h('div', { class: 'row' }, button(false, 'to-file', put, 'Make it a file'))]
      : [h('p', null, 'The file is ', h('code', null, file), '. To test it, open a terminal in the folder ', h('code', null, 'lab/python'), ':'), codeBlock(`${PYTHON} run.py ${client.id} ${sol.surface}`), h('p', { class: 'soft' }, 'Add ', h('code', null, '--rough'), ' for a bad connection', desk.model ? [', or ', h('code', null, '--live'), ` for ${desk.model}. That costs money, usually a few cents`] : null, '.'),
        h('p', { role: 'status' }, said || (here === there ? 'File and page have the same program.' : changed && here !== b.filed ? 'File and page have both changed since they were last the same.' : changed ? 'You have changed the file. Bring it here for the acceptance test.' : 'You have changed the program on this page. The file still has the older one.')),
        here === there ? null : h('div', { class: 'row' }, button(changed, 'from-file', take, 'Bring the file here'), button(!changed, 'to-file', put, 'Put this version into the file'))]);
  }
  app.met = () => (own.isConnected ? look() : (app.met = null)); app.leave = () => { app.met = null; }; look();
  const buttons = (off) => document.querySelectorAll('[data-run]').forEach((x) => { x.disabled = off; });
  let clicked = false; for (const type of ['pointerup', 'keyup']) ed.box.addEventListener(type, () => { clicked = true; });
  const use = (x) => {
    const r = place(ed.value, x.code, { entry: session.entry, cursor: clicked ? ed.box.selectionStart : null }); if (!r) { app.toast(`Your program has no function called ${session.entry}. Copy the piece, and put it where it belongs.`); return; }
    ed.put(r.source, r.from, r.to); clicked = false;
    app.toast(r.twice.length ? `${r.twice.join(' and ')} is in your program twice now. The lower one counts, so take the other one out.` : { above: `Added above ${session.entry}.`, cursor: 'Added where your cursor was.', end: `Added at the end of ${session.entry}. Move it, if it has to happen earlier.` }[r.where]);
  };
  function deploy() { if (b.tests?.source !== ed.value || b.tests.blocked.length) { app.toast('Run the tests on this version first. Nothing that protects customers may fail.'); return; } b.live = ed.value; note(eng, { kind: 'patch' }); save(); app.toast('The new version is live.'); app.refresh(); }
  show(mem.run); atClient();

  const reference = h('details', { open: !b.runs }, h('summary', null, 'What the client’s systems can do'), h('dl', { class: 'api' }, session.reference().map((m) => h('div', null, h('dt', null, h('code', null, m.signature)), h('dd', null, m.doc)))), h('p', { class: 'soft' }, 'Calls can fail with a ', h('code', null, 'ShopError'), '. Its ', h('code', null, 'code'), ' is one of timeout, not_found, taken, bad_request or rate_limited.'));
  const model = h('details', null, h('summary', null, 'What the ai helper can do'), h('dl', { class: 'api' }, AI_DOC.map(([k, v]) => h('div', null, h('dt', null, h('code', null, 'await ' + k)), h('dd', null, v)))), h('p', { class: 'soft' }, 'In the tests you use a practice model. It is free, it always behaves the same way, and it makes the mistakes real models make. Check what it says.'));
  const pieces = h('details', { open: b.runs > 0 && b.best < 85 }, h('summary', null, 'Pieces you can use'), h('p', { class: 'soft' }, 'Read a piece before you use it. The button puts lists and helpers above your function, and the other lines where your cursor is, or at the end. They are written to be adapted.'), guide.blocks.map((x) => h('details', { class: 'piece' }, h('summary', null, x.title), h('p', null, x.why), codeBlock(x.code), h('button', { type: 'button', class: 'second small', onclick: () => use(x) }, 'Put it into my program'))));
  const director = app.model ? h('section', { class: 'panel stack' }, h('h2', null, 'Direct a developer'), h('p', { class: 'soft' }, `${app.model.name} writes what you ask for, and only that. What you leave out, you will find in the tests. This is how most consultants build today, so practice giving clear instructions.`), h('textarea', { id: 'request', rows: 5, 'aria-label': 'What should it do?', placeholder: guide.brief, value: mem.request ?? '', oninput: (e) => { mem.request = e.target.value; } }), h('div', { class: 'row' }, h('button', { type: 'button', id: 'develop', 'data-run': '', onclick: () => direct() }, 'Write it'), h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'with-failures', checked: true }), h('span', null, 'Include what the tests found'))), h('div', { id: 'developed' })) : null;
  async function direct() {
    const box = document.getElementById('developed'), ask = document.getElementById('request').value.trim(); if (ask.length < 12) { app.toast('Say what it should do first. A few sentences are enough.'); return; }
    const ctl = new AbortController(), state = h('p', { class: 'row' }, h('span', { class: 'busy' }), h('span', null, 'Writing…'), h('button', { type: 'button', class: 'second small', onclick: () => ctl.abort() }, 'Stop')); swap(box, state); buttons(true);
    try {
      const fails = document.getElementById('with-failures').checked && mem.run?.grade ? mem.run.grade.checks.filter((c) => !c.passed).map((c) => `- ${c.name}: ${c.hits} of ${c.total}. ${c.examples.map((e) => `"${e.text}" (${e.why})`).join('; ')}`).join('\n') : '';
      const r = await develop(app.model, { goal: guide.goal, entry: `async def ${session.entry}(…)`, reference: session.reference(), source: ed.value, brief: ask, failures: fails, signal: ctl.signal, onText: (t) => { state.children[1].textContent = `Writing… ${t.split('\n').length} lines`; } });
      if (!r.code) { swap(box, say('warn', md(r.note || 'No code came back. Try asking in a different way.'))); } else { const before = ed.value; swap(box, say('good', md(r.note)), h('div', { class: 'row' }, h('button', { type: 'button', onclick: () => { ed.value = r.code; swap(box, h('div', { class: 'row' }, h('span', null, 'The new version is in the editor. Read it, then run the tests.'), h('button', { type: 'button', class: 'plain small', onclick: () => { ed.value = before; swap(box); } }, 'Go back to mine'))); } }, 'Use this version'), h('button', { type: 'button', class: 'second', onclick: () => swap(box) }, 'Discard it')), h('details', { open: true }, h('summary', null, 'Read it first'), codeBlock(r.code))); }
      b.directed = (b.directed ?? 0) + 1; save();
    } catch (e) { swap(box, say(e.code === 'cancelled' ? '' : 'warn', h('p', null, e.message))); }
    buttons(false);
  }
  return [
    h('h1', null, sol.name), h('p', { class: 'lead' }, guide.goal),
    live && b.accepted ? say('good', h('p', null, eng.stage === 'pilot' ? 'This is live at the client. You can still improve it: change it, run the tests, then put the new version live.' + (event ? ` The tests now include what is going on this week: “${event.title}”.` : '') : 'The pilot is over. You can still look at your code and try things out.')) : null,
    h('details', { open: !b.runs }, h('summary', null, 'A good order to work in'), h('ol', null, guide.order.map((x) => h('li', null, x)))),
    director,
    h('section', { class: 'stack' }, h('div', { class: 'row apart' }, h('h2', null, 'Your program'), h('span', { class: 'soft' }, guide.trigger)), ed.el,
      h('div', { class: 'row' }, h('button', { type: 'button', id: 'run', 'data-run': '', onclick: () => run() }, 'Run the tests'), h('button', { type: 'button', class: 'second', id: 'accept', 'data-run': '', onclick: () => run('accept') }, 'Acceptance test'), app.model ? h('button', { type: 'button', class: 'second', 'data-run': '', onclick: () => run('live') }, 'Try six cases with a live model') : null, h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'rough' }), h('span', null, 'Make their systems fail now and then'))),
      deploys ? running : null, bar, h('div', { class: 'row' }, h('small', null, 'Control and Enter also runs the tests. Tab indents.'), h('button', { type: 'button', class: 'plain small', onclick: async () => { if (await app.confirm('Go back to the first version?', 'Your current code will be replaced. Download it first if you want to keep it.', 'Start again')) { ed.value = guide.starter; mem.run = null; save(); app.refresh(); } } }, 'Start again'), h('button', { type: 'button', class: 'plain small', onclick: () => app.download(`${client.id}-${sol.surface}.py`, ed.value, 'text/x-python') }, 'Download it'))),
    own, h('section', { class: 'panel stack tight' }, h('h2', null, 'On the bench'), reference, model, pieces),
    out, b.accepted && eng.stage === 'pilot' ? h('div', { class: 'row' }, h('button', { type: 'button', id: 'to-pilot', onclick: () => go('pilot') }, 'Go to the pilot')) : null,
  ];
}
