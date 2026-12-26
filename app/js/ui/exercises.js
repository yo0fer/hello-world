// The exercises a lesson is made of. Each one draws itself, checks itself and remembers what the learner did.
//
// draw(x, state, env) -> node.  env: { app, save(state), done(state, score), refresh() }
import { h, swap, md, inline, codeBlock, copy } from './dom.js';
import { editor } from './editor.js';
import { hash32 } from '../engine/rng.js';
import { num, money } from '../engine/format.js';
import { newEngagement } from '../engine/engagement.js';
import { ask as askPerson } from '../engine/interview.js';
import { coach } from './views/people.js';
import { questions, sheet } from './views/records.js';
import { portrait } from './street.js';
import { bars } from './charts.js';
import { tick, cross, say, meant } from './parts.js';
import { addPython } from './python.js';
import { feedback, answerAs } from '../ai/prompts.js';
import { judge, practiceAnswer, report, BY } from '../engine/trial.js';
import { toMove } from '../engine/sequence.js';
import { SECRET } from '../engine/portfolio.js';

/** What a finished exercise is worth: the first try counts most, but coming back always pays. */
export const worth = (tries, shown = false) => (shown ? 0.5 : tries <= 1 ? 1 : tries === 2 ? 0.85 : 0.7);
export const COUNTED = new Set(['quiz', 'number', 'order', 'sort', 'lab', 'talk', 'scene', 'write', 'trial']);
const box = (x, name, ...kids) => h('section', { class: 'panel stack exercise', id: 'x-' + x.id, 'aria-label': name }, kids);
const verdict = (ok, ...kids) => h('div', { class: 'row high verdict', role: 'status', style: { 'flex-wrap': 'nowrap' } }, ok ? tick(true) : cross(), h('div', { class: 'stack tight' }, kids));
const words = (t) => (t.trim().match(/\S+/g) ?? []).length;
const shuffled = (n, seed) => { const a = [...Array(n).keys()].sort((x, y) => hash32(`${seed}/${x}`) - hash32(`${seed}/${y}`)); return a.every((v, i) => v === i) ? a.reverse() : a; };

function quiz(x, s, env) {
  const many = x.many ?? x.options.filter((o) => o.ok).length > 1, order = shuffled(x.options.length, x.id), picked = new Set(s.picked ?? []), judged = s.checked;
  const check = () => { s.picked = [...picked]; s.checked = true; s.tries = (s.tries ?? 0) + 1; const right = x.options.every((o, i) => !!o.ok === picked.has(i)); right ? env.done(s, worth(s.tries)) : env.save(s); env.refresh(); };
  const button = h('button', { type: 'button', id: x.id + '-check', disabled: !picked.size, onclick: check }, 'Check');
  return box(x, 'Question', h('fieldset', { class: 'stack tight' }, h('legend', null, inline(x.ask)), many ? h('small', null, 'More than one is right.') : null, order.map((i) => {
    const o = x.options[i], was = judged && (s.picked ?? []).includes(i);
    return h('div', null, h('label', { class: 'tick' }, h('input', { type: many ? 'checkbox' : 'radio', name: x.id, id: `${x.id}-${i}`, checked: picked.has(i), disabled: s.done, onchange: (e) => { if (!many) picked.clear(); e.target.checked ? picked.add(i) : picked.delete(i); button.disabled = !picked.size; } }), h('span', null, inline(o.t))), was || s.done ? verdict(o.ok, h('small', null, inline(o.why ?? (o.ok ? 'Right.' : 'Not this one.')))) : null);
  })), s.done ? (x.why ? h('p', null, inline(x.why)) : null) : h('div', { class: 'row' }, button, judged ? h('span', { class: 'soft' }, 'Not quite. Change your answer and check again.') : null));
}

function number(x, s, env) {
  const answer = typeof x.answer === 'function' ? x.answer() : x.answer, slack = x.within ?? Math.abs(answer) * (x.share ?? 0.03), show = (v) => (x.unit === '$' ? money(v) : num(v, Number.isInteger(v) ? 0 : Math.abs(v) < 10 ? 1 : 0) + (x.unit === '%' ? '%' : x.unit ? ' ' + x.unit : ''));
  const input = h('input', { type: 'text', inputmode: 'decimal', id: x.id + '-value', 'aria-label': x.ask, value: s.value ?? '', disabled: s.done, style: { 'max-width': '170px' }, onkeydown: (e) => { if (e.key === 'Enter') check(); } }), out = h('div', { role: 'status' });
  const check = () => {
    const v = Number(input.value.replace(/[$,%\s]/g, '')); if (!input.value.trim() || Number.isNaN(v)) { swap(out, h('p', null, 'Type a number.')); return; }
    s.value = input.value; s.tries = (s.tries ?? 0) + 1;
    if (Math.abs(v - answer) <= slack) { env.done(s, worth(s.tries)); env.refresh(); return; }
    env.save(s); const near = (x.near ?? []).find((n) => { const w = typeof n.v === 'function' ? n.v() : n.v; return Math.abs(v - w) <= (n.within ?? Math.abs(w) * 0.03); });
    swap(out, verdict(false, h('p', null, inline(near?.say ?? (s.tries > 1 && x.hint ? x.hint : v > answer ? 'Too high.' : 'Too low.'))), s.tries > 2 ? h('button', { type: 'button', class: 'plain small', onclick: () => { s.value = String(Math.round(answer * 100) / 100); env.done(s, worth(3, true)); env.refresh(); } }, 'Show me the answer') : null));
  };
  return box(x, 'Work it out', h('label', { for: x.id + '-value' }, h('strong', null, inline(x.ask))), h('div', { class: 'row' }, x.unit === '$' ? h('span', null, '$') : null, input, x.unit && x.unit !== '$' ? h('span', null, x.unit) : null, s.done ? null : h('button', { type: 'button', id: x.id + '-check', onclick: check }, 'Check')), out, s.done ? verdict(true, h('p', null, h('strong', null, `${show(answer)}. `), inline(x.why ?? ''))) : null);
}

function order(x, s, env) {
  const now = s.order ?? shuffled(x.items.length, x.id), move = (i, d) => { const a = [...now]; [a[i], a[i + d]] = [a[i + d], a[i]]; s.order = a; s.checked = false; env.save(s); env.refresh(); };
  const check = () => { s.order = now; s.checked = true; s.tries = (s.tries ?? 0) + 1; now.every((v, i) => v === i) ? env.done(s, worth(s.tries)) : env.save(s); env.refresh(); };
  const moves = s.checked && !s.done ? toMove(now) : new Map(), about = (v) => (s.done || moves.has(v) ? h('small', { style: { display: 'block' } }, moves.has(v) ? h('strong', null, moves.get(v) < 0 ? 'Further up. ' : 'Further down. ') : null, inline(x.items[v].why)) : null);
  return box(x, 'Put in order', h('strong', null, inline(x.ask)), h('ol', { class: 'lines orders' }, now.map((v, i) => h('li', null, h('div', null, s.done ? tick(true) : s.checked ? (moves.has(v) ? cross() : tick(true)) : h('span', { class: 'num soft' }, String(i + 1)), h('span', null, inline(x.items[v].t), about(v)), s.done ? null : h('span', { class: 'row', style: { gap: '4px', 'flex-wrap': 'nowrap' } }, h('button', { type: 'button', class: 'second small', id: `${x.id}-up-${v}`, disabled: !i, 'aria-label': `Move “${x.items[v].t}” up`, onclick: () => move(i, -1) }, 'Up'), h('button', { type: 'button', class: 'second small', id: `${x.id}-down-${v}`, disabled: i === now.length - 1, 'aria-label': `Move “${x.items[v].t}” down`, onclick: () => move(i, 1) }, 'Down')))))),
    s.done ? h('p', null, inline(x.why ?? '')) : h('div', { class: 'row' }, h('button', { type: 'button', id: x.id + '-check', onclick: check }, 'Check the order'), s.checked ? h('span', { class: 'soft' }, moves.size === 1 ? 'Only one has to move.' : 'The ticked ones are in the right order. The others have to move.') : null));
}

/** Some things fit in two places. Then both are right. */
const fits = (it, bin) => [it.bin].flat().includes(bin);
function sort(x, s, env) {
  const put = (s.put ??= {}), rows = shuffled(x.items.length, x.id), full = () => x.items.every((_, i) => put[i]);
  const button = h('button', { type: 'button', id: x.id + '-check', disabled: !full(), onclick: () => { s.checked = { ...put }; s.tries = (s.tries ?? 0) + 1; x.items.every((it, i) => fits(it, put[i])) ? env.done(s, worth(s.tries)) : env.save(s); env.refresh(); } }, 'Check');
  return box(x, 'Sort these', h('strong', null, inline(x.ask)), h('div', { class: 'sorting' }, rows.map((i) => {
    const it = x.items[i], judged = s.checked && s.checked[i] === put[i];
    return h('div', { class: 'sortrow' }, h('label', { for: `${x.id}-${i}` }, inline(it.t)), h('select', { id: `${x.id}-${i}`, disabled: s.done, onchange: (e) => { put[i] = e.target.value; env.save(s); button.disabled = !full(); } }, h('option', { value: '', selected: !put[i] }, 'Choose…'), x.bins.map((b) => h('option', { value: b.id, selected: put[i] === b.id }, b.name))), judged ? verdict(fits(it, put[i]), h('small', null, fits(it, put[i]) ? inline(it.why ?? 'Right.') : inline(it.no ?? 'Think again about this one.'))) : null);
  })), s.done ? h('p', null, inline(x.why ?? '')) : h('div', { class: 'row' }, button));
}

function lab(x, s, env) {
  const { app } = env, out = h('div', { class: 'stack', role: 'status' }), edit = editor({ id: x.id + '-code', value: s.code ?? x.starter, label: x.title, lang: x.script ? 'js' : 'python', onchange: (v) => { s.code = v; env.save(s); }, onrun: () => run() });
  const button = h('button', { type: 'button', id: x.id + '-run', onclick: () => run() }, 'Run and check');
  const results = (r) => [
    r.error ? verdict(false, h('p', null, h('strong', null, `${r.error.type}${r.error.line ? ` on line ${r.error.line}` : ''}: `), r.error.message), r.error.code ? h('pre', { class: 'well' }, h('code', null, r.error.code)) : null, r.error.hint ? h('p', null, r.error.hint) : null) : null,
    r.results.map((c) => h('div', { class: 'check' }, tick(c.ok), h('span', null, c.name), h('span'), c.message ? h('div', null, h('small', { class: 'message' }, c.message)) : null)),
    r.printed?.trim() ? h('div', null, h('small', null, 'Your code printed:'), h('pre', { class: 'well' }, h('code', null, r.printed.trimEnd()))) : null,
  ];
  let going = false;
  async function run() {
    if (going) return; going = true; button.disabled = true; edit.flag(null);
    swap(out, h('p', { class: 'row' }, h('span', { class: 'busy' }), x.script || app.lab.warmed ? 'Running…' : 'Starting Python. The first time takes a few seconds.')); if (!x.script) app.lab.warmed = true;
    try {
      const source = s.code ?? x.starter, r = x.script ? await app.lab.script({ source, lesson: env.lesson, lab: x.id }) : await app.lab.exercise({ source, check: x.check, data: x.data ?? {}, limit: x.limit ?? 8000 }), ok = !r.error && r.results.length > 0 && r.results.every((c) => c.ok);
      s.tries = (s.tries ?? 0) + (s.done ? 0 : 1); s.last = { ok: r.results.filter((c) => c.ok).length, of: r.results.length };
      if (r.error?.line ?? r.line) edit.flag(r.error?.line ?? r.line);
      if (ok && x.keep && !SECRET.test(source)) { s.text = `${x.kept}\n\n${r.results.map((c) => `- ${c.name}`).join('\n')}\n\n\`\`\`js\n${source.trim()}\n\`\`\``; s.keptAt = app.now(); }
      if (ok && !s.done) { env.done(s, s.shown ? 0.5 : s.tries <= 4 ? 1 : 0.85); await env.refresh(); const again = document.getElementById('x-' + x.id)?.querySelector('.labout'); if (again) swap(again, results(r)); } else { env.save(s); swap(out, results(r), ok ? null : helpers()); }
    } catch (e) { swap(out, e.code === 'no-python' ? addPython(app, { id: x.id + '-python', then: run }) : say('bad', h('p', null, e.message))); }
    going = false; button.disabled = false;
  }
  const helpers = () => { const given = s.hints ?? 0; return h('div', { class: 'stack tight' }, (x.hints ?? []).slice(0, given).map((t) => say('warn', h('p', null, inline(t)))), h('div', { class: 'row' }, given < (x.hints ?? []).length ? h('button', { type: 'button', class: 'plain small', onclick: (e) => { s.hints = given + 1; env.save(s); e.target.closest('.stack').replaceWith(helpers()); } }, given ? 'Another hint' : 'Give me a hint') : null, (s.tries ?? 0) >= 2 && x.solution ? h('button', { type: 'button', class: 'plain small', onclick: (e) => { s.shown = true; env.save(s); e.target.closest('.stack').replaceWith(h('div', { class: 'stack tight' }, h('p', null, 'One way to do it. Read it line by line, then type it yourself.'), codeBlock(x.solution, { lang: x.script ? 'js' : 'python' }))); } }, 'Show one way to do it') : null)); };
  out.classList.add('labout');
  if (!s.done && s.tries) add_(out, helpers());
  return box(x, x.title, h('h3', null, x.title), md(x.task), edit.el, h('div', { class: 'row' }, button, s.code != null && s.code !== x.starter ? h('button', { type: 'button', class: 'plain small', onclick: async () => { if (await app.confirm('Start this one again?', 'Your code in this exercise is replaced by the starting version.', 'Start again')) { delete s.code; env.save(s); env.refresh(); } } }, 'Start again') : null, s.done ? h('span', { class: 'tag good' }, 'Done') : null), out, s.done && x.after ? h('div', { class: 'stack tight' }, md(x.after)) : null);
}
const add_ = (el, ...kids) => { for (const k of kids.flat(9)) if (k) el.append(k); return el; };

/** A short, real conversation with somebody from the teaching shop. */
function talk(x, s, env) {
  const client = x.client, person = client.people.find((p) => p.id === x.person), eng = (s.eng ??= newEngagement(client, { id: 'practice' })), st = eng.people[person.id], first = person.name.split(' ')[0], left = x.limit - st.asked, got = x.goals.filter((g) => eng.facts[g.fact]);
  const face = () => portrait(person.look, { mood: st.trust, ground: client.look.accent }), theirs = (t) => h('div', { class: 'turn' }, face(), h('div', null, h('div', { class: 'bubble' }, t.text), t.coach ? h('small', null, t.coach) : null, t === st.log.at(-1) ? meant(t, (o) => send(o)) : null));
  const log = h('div', { class: 'chat', role: 'log', tabindex: '0', 'aria-label': `Conversation with ${person.name}` }, theirs({ text: person.greeting }), st.log.map((t) => (t.me ? h('div', { class: 'turn me' }, h('div', null, h('div', { class: 'bubble' }, t.text))) : theirs(t))));
  requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  const input = h('textarea', { id: x.id + '-say', rows: 2, 'aria-label': `Ask ${first} something`, placeholder: `Ask ${first} something`, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } } });
  async function send(picked) {
    const text = picked ? `I mean ${picked.label}.` : input.value.trim(); if (!text) return;
    const turn = askPerson(client, eng, person.id, text, picked ? { about: picked.id, picked: true } : {}); if (!turn.over) Object.assign(st.log.at(-1), { coach: coach(turn), others: turn.others, doubt: turn.doubt });
    const all = x.goals.every((g) => eng.facts[g.fact]); if (all && !s.done) env.done(s, worth(st.asked <= x.goals.length + 2 ? 1 : st.asked <= x.limit ? 2 : 3)); else env.save(s);
    env.app.say(`${first}: ${turn.text}`); await env.refresh(); document.getElementById(x.id + '-say')?.focus({ preventScroll: true });
  }
  return box(x, x.title, h('h3', null, x.title), md(x.ask), h('div', { class: 'two wide-left' }, h('div', { class: 'stack' }, log, left > 0 || s.done ? h('div', { class: 'stack tight' }, input, h('div', { class: 'row apart' }, h('button', { type: 'button', id: x.id + '-ask', onclick: () => send() }, 'Ask'), h('small', null, s.done ? 'Keep talking if you like.' : `${left} questions left`))) : say('warn', h('p', null, `${first} has a line of customers. Read the coaching lines above, then start again and do better.`))),
    h('div', { class: 'stack tight' }, h('strong', null, 'Find out'), x.goals.map((g) => h('div', { class: 'row high', style: { 'flex-wrap': 'nowrap' } }, tick(!!eng.facts[g.fact]), h('span', null, g.ask, eng.facts[g.fact] ? [h('br'), h('small', null, g.found)] : null))), got.length || st.asked ? h('div', null, h('button', { type: 'button', class: 'plain small', onclick: () => { delete s.eng; env.save(s); env.refresh(); } }, 'Start the conversation again')) : null)),
    s.done && x.after ? h('div', { class: 'stack tight' }, md(x.after)) : null);
}

/** A conversation with choices. Every answer gets a reaction, and some get you further than others. */
function scene(x, s, env) {
  const picks = (s.picks ??= []), at = picks.length, over = at >= x.steps.length, who = (st) => x.people?.[st.who ?? x.who] ?? null;
  const line = (st, text) => { const p = who(st); return h('div', { class: 'turn' }, p?.look ? portrait(p.look, { mood: 5, ground: p.ground ?? '#4a5550' }) : h('span'), h('div', null, h('small', null, p?.name ?? st.who ?? x.who), h('div', { class: 'bubble' }, text))); };
  const score = over ? picks.reduce((a, p, i) => a + x.steps[i].options[p].ok, 0) / x.steps.length : 0;
  return box(x, x.title, h('h3', null, x.title), x.ask ? md(x.ask) : null, h('div', { class: 'stack' }, x.steps.slice(0, at + 1).map((st, i) => {
    const p = picks[i], o = st.options[p];
    return h('div', { class: 'stack tight' }, line(st, st.say), o ? [h('div', { class: 'turn me' }, h('div', null, h('div', { class: 'bubble' }, o.t))), o.back ? line(st, o.back) : null, say(o.ok >= 0.8 ? 'good' : o.ok >= 0.4 ? 'warn' : 'bad', h('p', null, inline(o.why)))] : h('div', { class: 'stack tight', role: 'group', 'aria-label': 'What do you say?' }, h('strong', null, st.ask ?? 'What do you say?'), shuffled(st.options.length, x.id + i).map((k) => h('button', { type: 'button', class: 'card', id: `${x.id}-${i}-${k}`, onclick: () => { picks.push(k); const end = picks.length >= x.steps.length; if (end && !s.done) { s.tries = (s.tries ?? 0) + 1; env.done(s, Math.max(0.4, picks.reduce((a, q, j) => a + x.steps[j].options[q].ok, 0) / x.steps.length)); } else env.save(s); env.refresh(); } }, h('span', null, st.options[k].t)))));
  })), over ? h('div', { class: 'stack tight' }, h('p', null, h('strong', null, score >= 0.85 ? 'That went well. ' : score >= 0.55 ? 'You got through it. ' : 'That was a hard one. '), inline(x.end ?? '')), h('div', null, h('button', { type: 'button', class: 'plain small', onclick: () => { s.picks = []; env.save(s); env.refresh(); } }, 'Play it again'))) : null);
}

/** Something to write and keep. The checks are simple; the judgement stays with the learner, and with an AI when there is one. */
function write(x, s, env) {
  const { app } = env, own = (s.own ??= {}), results = h('div', { class: 'stack tight', role: 'status' });
  const tests = (t) => (x.checks ?? []).map((c) => { const n = words(t); const ok = c.min != null && n < c.min ? false : c.max != null && n > c.max ? false : c.has ? new RegExp(c.has, 'i').test(t) : c.not ? !new RegExp(c.not, 'i').test(t) : true; return { name: c.name, ok }; });
  const paint = () => { const t = s.text ?? '', list = tests(t); swap(results, list.map((c) => h('div', { class: 'row high', style: { 'flex-wrap': 'nowrap' } }, tick(c.ok && !!t.trim()), h('span', null, c.name)))); keep.disabled = !t.trim() || !list.every((c) => c.ok) || !(x.own ?? []).every((_, i) => own[i]); };
  const area = h('textarea', { id: x.id + '-text', rows: x.rows ?? 9, 'aria-label': x.title, placeholder: x.placeholder ?? '', value: s.text ?? x.outline ?? '', oninput: (e) => { s.text = e.target.value.slice(0, 9000); env.save(s); paint(); } });
  const keep = h('button', { type: 'button', id: x.id + '-keep', onclick: () => { s.keptAt = app.now(); env.done(s, 1); env.refresh(); } }, x.keep ? 'Keep it in your portfolio' : 'Done'), reply = h('div', { class: 'stack tight' });
  const second = app.model ? h('button', { type: 'button', class: 'second', onclick: async (e) => { e.target.disabled = true; swap(reply, h('p', { class: 'row' }, h('span', { class: 'busy' }), 'Reading it…')); try { const t = await feedback(app.model, { task: `${x.title}. ${x.ask}`, rubric: [...(x.own ?? []), ...(x.looks ?? ['It is specific, honest and easy to act on.'])], answer: s.text ?? '', onText: (v) => swap(reply, say('info', md(v))) }); swap(reply, say('info', h('strong', null, 'An AI’s second opinion'), md(t))); } catch (err) { swap(reply, say('warn', h('p', null, err.message))); } e.target.disabled = false; } }, 'Ask for a second opinion') : null;
  const node = box(x, x.title, h('h3', null, x.title), md(x.ask), area, results, (x.own ?? []).length ? h('fieldset', null, h('legend', null, 'Check it yourself'), x.own.map((t, i) => h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: `${x.id}-own-${i}`, checked: !!own[i], onchange: (e) => { own[i] = e.target.checked; env.save(s); paint(); } }), h('span', null, inline(t))))) : null, h('div', { class: 'row' }, keep, second, s.done ? h('span', { class: 'tag good' }, x.keep ? 'Kept in your portfolio' : 'Done') : null), reply, s.done && x.after ? h('div', { class: 'stack tight' }, md(x.after)) : null);
  if (s.text == null && x.outline) s.text = x.outline;
  paint(); return node;
}

/** The question builder on one of the teaching shop's tables. A tool, not a test. */
function table(x, s, env) {
  const t = x.table(), mem = (env.app.memory['table-' + x.id] ??= {}), app = Object.assign(Object.create(env.app), { refresh: env.refresh }), ctx = { app, client: { id: x.id }, eng: { pins: [] }, save() {} };
  return h('div', { class: 'stack', id: 'x-' + x.id }, questions(ctx, t, mem, { notes: false, id: x.id }), h('details', null, h('summary', null, `Look at the rows themselves`), sheet(ctx, t, mem)));
}

/** A document to take along: to read, to copy or to keep as a file. */
function paper(x, s, env) {
  const b = h('button', { type: 'button', class: 'second small', onclick: async () => { b.textContent = (await copy(x.text)) ? 'Copied' : 'Select the text to copy it'; setTimeout(() => { b.textContent = 'Copy the text'; }, 1600); } }, 'Copy the text');
  return h('section', { class: 'stack tight', id: 'x-' + x.id, 'aria-label': x.title }, h('div', { class: 'row apart' }, h('strong', null, x.title), h('div', { class: 'row' }, b, h('button', { type: 'button', class: 'second small', onclick: () => env.app.download(x.file, x.text) }, 'Save as a file'))), h('div', { class: 'paper' }, x.text.split('\n\n').map((t) => h('p', { style: { 'white-space': 'pre-line' } }, t))));
}

/** The same questions for an assistant, again and again, until every answer can be trusted. */
function trial(x, s, env) {
  const { app } = env, live = !!app.model && !app.model.off, answers = (s.answers ??= {}), first = (s.first ??= {}), mine = (s.mine ??= {}), n = x.questions.length;
  const instructions = () => env.work(x.uses).text ?? '', files = env.block(x.paper).text, by = () => (s.by === 'page' && !live ? 'paste' : s.by ?? 'paste'), status = h('div', { role: 'status', class: 'stack tight' });
  const ruling = (q) => { const v = judge(q, answers[q.id]); return v && { ...v, ok: v.ok !== !!mine[q.id], own: !!mine[q.id] }; }, right = () => x.questions.filter((q) => ruling(q)?.ok).length, answered = () => x.questions.filter((q) => answers[q.id]).length;
  const put = (q, text) => { answers[q.id] = text.slice(0, 2500); delete mine[q.id]; const v = judge(q, text); if (v && first[q.id] == null) first[q.id] = v.ok; };
  const settle = () => { if (s.done || right() < n) { env.save(s); return; } s.by = by(); s.text = report(x.questions, s, instructions()); s.keptAt = app.now(); env.done(s, 1); };
  const paint = () => swap(status, answered() ? h('p', null, h('strong', null, `${right()} of ${n} are right.`), Object.keys(first).length === n && (s.done || s.rounds > 1 || by() === 'paste') ? ` On the first try it was ${x.questions.filter((q) => first[q.id]).length}.` : '') : null, answered() === n && right() < n ? h('p', null, 'Change your instructions above, and ask all of them again.') : null, s.done ? md(x.after) : null);
  let busy = false;
  async function askAll(e) {
    if (busy) return; if (!instructions().trim()) { swap(status, say('warn', h('p', null, 'Write your instructions first.'))); return; }
    busy = true; e.currentTarget.disabled = true; s.rounds = (s.rounds ?? 0) + 1;
    try {
      for (const [i, q] of x.questions.entries()) {
        if (by() === 'practice') { put(q, practiceAnswer(q, instructions())); continue; }
        swap(status, h('p', { class: 'row' }, h('span', { class: 'busy' }), `Question ${i + 1} of ${n}…`)); put(q, await answerAs(app.model, { instructions: instructions(), files, question: q.ask }));
      }
      settle();
    } catch (err) { env.save(s); app.toast(err.message); }
    busy = false; env.refresh();
  }
  const choose = (id, label, about) => h('label', { class: 'tick' }, h('input', { type: 'radio', name: x.id + '-by', id: `${x.id}-by-${id}`, checked: by() === id, onchange: () => { s.by = id; s.answers = {}; s.first = {}; s.mine = {}; s.rounds = 0; env.save(s); env.refresh(); } }), h('span', null, label, h('br'), h('small', null, about)));
  const row = (q, i) => {
    const v = ruling(q), out = h('div', { class: 'stack tight', role: 'status' }), show = () => { const r = ruling(q); swap(out, r ? verdict(r.ok, h('p', null, r.own ? (r.ok ? 'You have read it, and it is right.' : 'You have read it, and it is wrong.') : r.say), !r.ok && !r.own && (s.rounds ?? 0) + (by() === 'paste' ? 2 : 0) >= 2 ? h('small', null, q.fix) : null, s.done ? null : h('div', null, h('button', { type: 'button', class: 'plain small', id: `${x.id}-${q.id}-own`, onclick: () => { mine[q.id] ? delete mine[q.id] : (mine[q.id] = true); settle(); env.refresh(); } }, r.own ? 'Go back to the automatic check' : 'I read it, and I disagree'))) : null); };
    show();
    const copyIt = h('button', { type: 'button', class: 'plain small', onclick: async () => { copyIt.textContent = (await copy(q.ask)) ? 'Copied' : 'Select the text to copy it'; setTimeout(() => { copyIt.textContent = 'Copy the question'; }, 1600); } }, 'Copy the question');
    return h('li', { class: 'stack tight trialrow' }, h('div', { class: 'row apart high' }, h('strong', { class: 'grow' }, q.ask), by() === 'paste' && !s.done ? copyIt : null),
      by() === 'paste' && !s.done ? h('textarea', { id: `${x.id}-${q.id}`, rows: 3, 'aria-label': `The answer to: ${q.ask}`, placeholder: 'Paste the answer here', value: answers[q.id] ?? '', onchange: (e) => { put(q, e.target.value); settle(); show(); paint(); if (s.done) env.refresh(); } }) : v ? h('div', { class: 'well answer' }, answers[q.id]) : null, out);
  };
  paint();
  return box(x, x.title, h('h3', null, x.title), md(x.ask), s.done ? h('p', null, `The answers came from ${BY[s.by] ?? BY.paste}.`) : h('fieldset', { class: 'stack tight' }, h('legend', null, 'Who answers?'), choose('paste', 'ChatGPT or another assistant', 'You ask there, and paste the answers here.'), live ? choose('page', 'The AI on this page', `${app.model.name} gets your instructions, the handbook and each question.`) : null, choose('practice', 'The practice assistant', 'No account and no AI needed.')),
    by() === 'paste' || s.done ? null : h('div', { class: 'row' }, h('button', { type: 'button', id: x.id + '-ask', onclick: askAll }, answered() ? 'Ask all eight again' : 'Ask all eight')), status, h('ol', { class: 'trial' }, x.questions.map(row)),
    s.done ? h('div', { class: 'row' }, h('button', { type: 'button', class: 'plain small', id: x.id + '-more', onclick: () => { s.done = false; s.answers = {}; s.first = {}; s.mine = {}; s.rounds = 0; env.save(s); env.refresh(); } }, 'Test another version')) : h('small', null, 'The check looks for words, so it can be wrong. Read every answer yourself.'));
}

const flow = (x) => h('ol', { class: 'flow', 'aria-label': x.label ?? 'Steps' }, x.steps.map((st) => h('li', { class: st.wait ? 'wait' : null }, h('strong', null, st.name), st.who ? h('small', null, st.who) : null, st.time ? h('b', { class: 'num' }, st.time) : null)));
const chart = (x) => h('figure', { class: 'panel stack' }, h('figcaption', null, h('strong', null, inline(x.title))), bars(typeof x.rows === 'function' ? x.rows() : x.rows, { type: x.unit ?? 'number', noun: x.noun ?? 'rows' }), x.note ? h('small', null, inline(x.note)) : null);

export const EXERCISES = { quiz, number, order, sort, lab, talk, scene, write, trial, table, paper, flow, chart };
