// Help: how it works, what can be changed, how to take the progress along, and how to run the lab on your own computer.
import { h, swap, codeBlock } from '../dom.js';
import { streetIndex } from '../../content.js';
import { engagement, realProjects } from '../../progress.js';
import { choice, say, options, tick } from '../parts.js';
import { LAB } from '../../../content/lab.js';
import { PYTHON, passed } from '../../desk.js';
import { item } from '../../../content/lessons/index.js';
import { pythonPart } from '../python.js';
import { niceDate } from '../../engine/dates.js';

const out = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text), to = (hash, text) => h('a', { href: '#' + hash }, text);
const STEPS = [
  ['Read the brief', 'The owner tells you what they think is wrong. Treat it as a clue.'], ['Ask, watch and look things up', 'People tell you more when they trust you. Records show what people have stopped noticing.'],
  ['Write down your findings', 'What is wrong, how you know, and what it costs in a month.'], ['Agree on a fix', 'The owner has a budget, worries and a temper. So do the people who will use it.'],
  ['Build it', 'You write a small Python program, here in the page. Tests run it on realistic cases and show what it did to each one.'], ['Run it for four weeks', 'Customers behave like customers, and something unexpected happens every week.'],
  ['Say what it was worth', 'You report to the owner. Only then does the debrief show what was really going on, and what your work truly changed.'],
];

export default async function help(app, parts) {
  const prefs = app.profile().prefs, hosted = !!window.claude?.use, set = (k, v) => { prefs[k] = v; app.saveProfile(); }, on = (id, title, ...kids) => h('section', { class: 'panel stack', id: 'help-' + id }, h('h2', null, title), kids);
  const page = h('div', { class: 'band' }, h('div', { class: 'in stack loose' },
    h('header', { class: 'stack' }, h('h1', null, 'Help'), h('p', { class: 'lead' }, 'How this works, what you can change, and how to take your progress with you.')),
    h('div', { class: 'two wide-left' },
      h('div', { class: 'stack loose' }, how(on), questions(on)),
      h('div', { class: 'stack loose' }, h('section', { class: 'panel stack', id: 'help-ai' }), settings(app, prefs, set, on), h('section', { class: 'panel stack', id: 'help-python', hidden: true }), await progress(app, on))),
    h('div', { class: 'two wide-left' }, h('section', { class: 'panel stack', id: 'help-lab' }), h('div', { class: 'stack loose' }, privacy(on, hosted), limits(on)))));
  const box = page.querySelector('#help-ai'), py = page.querySelector('#help-python'), draw = () => { pythonPart(app).then((part) => { py.hidden = !part; swap(py, h('h2', null, 'Python'), part); }); swap(box, h('h2', null, 'AI'), aiPart(app, prefs, set, hosted, draw)); swap(page.querySelector('#help-lab'), h('h2', null, 'The lab on your own computer'), lab(app)); };
  draw(); app.met = () => (box.isConnected ? draw() : (app.met = null)); const off = app.voice.on(() => { const v = page.querySelector('#set-voice'); if (v) v.hidden = !app.voice.canSpeak; }); app.leave = () => { off(); app.met = null; };
  if (parts[0]) requestAnimationFrame(() => document.getElementById('help-' + parts[0])?.scrollIntoView({ block: 'start' }));
  return page;
}

const how = (on) => on('how', 'How it works', h('p', null, 'Every shop on the street has something wrong with it, and nobody will tell you what. You work through each one the way you would with a real client:'), h('ol', { class: 'stack tight' }, STEPS.map(([a, b]) => h('li', null, h('strong', null, a + '. '), b))),
  h('p', null, 'Lessons of ten minutes to an hour come in between, just before you need them. ', to('learn', 'See the whole route'), '. With eight to ten hours a week it takes about twelve weeks. From the third week you also work with a real person, because ', to('ready', 'that is what the application asks about'), '.'));

const questions = (on) => on('questions', 'Common questions', [
  ['I have never programmed. Can I do this?', ['Yes. The first lesson on Python starts from nothing, and every program here is shorter than two pages. With an AI connected, the build page has a part called “Direct a developer”, which writes what you describe. You still have to read it, test it and answer for it. That is how many consultants work today.']],
  ['I am stuck with a client.', ['Press “Ask your mentor” on the client’s page. It looks at what you have done so far and says what it would do next. If that is not enough, “I am stuck” on the Findings page gives a hint, and costs a few points.']],
  ['Why does the acceptance test hide its cases?', ['Because next Tuesday hides them too. When it fails, think about what you have not tried: a missing detail, two things at once, another language, an angry customer, a system that does not answer.']],
  ['Who decides my score?', ['The simulator. It knows what is wrong at each shop, and it runs the same customers with and without your program, so it can compare your numbers with the true ones. AI writes feedback, but it never gives points.']],
  ['Can I do a client again?', ['Yes, under “Your progress” on this page. The same customers come back. For a shop you know nothing about, ', to('client-new', 'make a new client'), '.']],
  ['Does it work on a phone?', ['Lessons, interviews and records do. For programming you want a keyboard and a wide screen.']],
  ['Does this belong to OpenAI?', ['No. It is an independent training project. OpenWorks is OpenAI’s program, and only ', h('a', { href: 'https://openai.com/openworks/', target: '_blank', rel: 'noopener' }, 'its own page'), ' says what counts. The shops and people on the street are invented.']],
  ['The first test takes long to start.', ['Python has to start first. That takes a few seconds, and a little longer the very first time. After that it is quick.']],
].map(([q, a]) => h('details', { class: 'case' }, h('summary', null, h('span', null, q)), h('p', null, a))));

function aiPart(app, prefs, set, hosted, draw) {
  const ai = app.ai, usable = ai && !ai.off, reply = h('div', { role: 'status' });
  const state = !app.asked && !ai ? h('p', { class: 'row' }, h('span', { class: 'busy' }), 'Looking for an AI…')
    : usable ? say('good', h('p', null, h('strong', null, `Connected to ${ai.name}. `), ai.kind === 'claude' ? 'It runs on your own Claude account and counts toward your usage. The first time, it asks for your permission.' : 'It answers through the lab on this computer.'))
      : ai?.off ? say('warn', h('p', null, h('strong', null, 'Switched off for this page. '), 'You can allow it again in this page’s Permissions menu, then reload.'))
        : say('', h('p', null, h('strong', null, 'Not connected. '), hosted ? 'AI is not available in this view or on this account. ' : 'The lab was started without a key or a local model. ', 'Everything here works without one.'));
  const test = async (e) => {
    const b = e.target, ctl = new AbortController(); b.disabled = true; swap(reply, h('p', { class: 'row' }, h('span', { class: 'busy' }), 'Waiting for an answer…', h('button', { type: 'button', class: 'second small', onclick: () => ctl.abort() }, 'Stop')));
    try { const text = await ai.ask('Say one short, friendly sentence to somebody who is starting to learn how to help small businesses today. No quotation marks.', { tier: 'quick', signal: ctl.signal }); swap(reply, say('good', h('p', null, text.trim()))); } catch (err) { swap(reply, say(err.code === 'cancelled' ? '' : 'warn', h('p', null, err.message))); if (ai.off) draw(); }
    b.disabled = false;
  };
  return [state,
    h('p', null, 'With an AI, people answer in their own words, a mentor reads what you write, and you can direct a developer. What people know, what they hold back and what you score is decided by the simulator, never by the AI.'),
    usable ? h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'set-ai', checked: prefs.ai !== false, onchange: (e) => set('ai', e.target.checked) }), h('span', null, 'Use it', h('small', null, 'Off means written replies, and no usage'))) : null,
    usable ? h('div', { class: 'row' }, h('button', { type: 'button', class: 'second small', id: 'try-ai', onclick: test }, 'Try it now')) : hosted ? null : h('p', null, to('help-lab', 'How to connect one')), reply];
}

function settings(app, prefs, set, on) {
  return on('choices', 'Settings', choice('Colors', [{ id: 'auto', name: 'Same as this device' }, { id: 'light', name: 'Light' }, { id: 'dark', name: 'Dark' }], prefs.theme || 'auto', (v) => { set('theme', v === 'auto' ? '' : v); app.theme(); }, { id: 'set-theme' }),
    h('fieldset', null, h('legend', null, 'While you talk to people'), h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'set-coach', checked: prefs.coach !== false, onchange: (e) => set('coach', e.target.checked) }), h('span', null, 'Short remarks on my questions', h('small', null, 'For example when a question can only be answered with yes or no'))),
      h('label', { class: 'tick', id: 'set-voice', hidden: !app.voice.canSpeak }, h('input', { type: 'checkbox', id: 'set-aloud', checked: !!prefs.aloud, onchange: (e) => set('aloud', e.target.checked) }), h('span', null, 'Read their answers aloud'))));
}

async function progress(app, on) {
  const { store } = app, begun = (await streetIndex(store)).filter((c) => engagement(app, c.id)), pick = h('select', { id: 'again-client', 'aria-label': 'Which client?' }, options(begun, begun[0]?.id)), file = h('input', { type: 'file', id: 'load-copy', accept: '.json,application/json', onchange: () => load() });
  const wipe = (ids) => { for (const id of ids) store.remove(id); }, dropEntries = (keep) => { const p = app.profile(); p.entries = p.entries.filter(keep); app.saveProfile(); };
  async function load() {
    const chosen = file.files[0]; if (!chosen) return; const text = await chosen.text(); file.value = '';
    if (!(await app.confirm('Load this copy?', 'Clients, lessons and projects in the copy replace what is here. Anything the copy does not contain stays as it is.', 'Load it'))) return;
    try { const n = store.import(text); app.memory = {}; app.theme(); app.toast(`Loaded. ${n} documents are back.`); app.refresh(); } catch (e) { app.dialog('This file could not be loaded', h('p', null, e instanceof SyntaxError ? 'It is not a progress file, or it is damaged. Choose a file that you saved here with “Save a copy”.' : e.message)); }
  }
  const again = async () => {
    const c = begun.find((x) => x.id === pick.value); if (!c || !(await app.confirm(`Start again with ${c.name}?`, 'Your notes, your program and your report for this client will be deleted. The same customers come back.', 'Start again'))) return;
    wipe(['eng-' + c.id]); dropEntries((e) => e.from !== 'eng-' + c.id); delete app.memory[c.id]; app.go('client-' + c.id);
  };
  const practice = async () => {
    if (!(await app.confirm('Delete all practice?', 'Every simulated client, every lesson and the skills you have shown there will be deleted. Your real projects, your workshops and your application stay.', 'Delete practice'))) return;
    wipe(['eng-', 'lesson-', 'client-'].flatMap((p) => store.ids(p))); app.profile().lessons = {}; dropEntries((e) => e.real || /^(real|workshop)-/.test(e.from ?? '')); app.memory = {}; app.toast('The street is as good as new.'); app.go('home');
  };
  const everything = async () => {
    const real = realProjects(app).length; if (!(await app.confirm('Delete everything?', `${real ? `This includes ${real === 1 ? 'your real project' : `your ${real} real projects`} and your application. ` : ''}It cannot be undone. Save a copy first if you are not sure.`, 'Delete everything'))) return;
    wipe([...store.docs.keys()]); app.memory = {}; app.theme(); app.toast('Everything has been deleted.'); app.go('home');
  };
  return on('progress', 'Your progress', h('p', null, 'It is saved as you work. A copy is useful when you change to another computer, or before you delete something.'),
    h('div', { class: 'row' }, h('button', { type: 'button', id: 'save-copy', onclick: () => app.download(`academy-progress-${app.now()}.json`, store.export(), 'application/json') }, 'Save a copy'), h('label', { class: 'button second', for: 'load-copy' }, 'Load a copy'), h('span', { class: 'hush' }, file)),
    begun.length ? h('div', { class: 'stack tight' }, h('h3', null, 'Do a client again'), h('div', { class: 'row' }, pick, h('button', { type: 'button', class: 'second', id: 'again', onclick: again }, 'Start again'))) : null,
    h('details', null, h('summary', null, 'Delete things'), h('div', { class: 'row' }, h('button', { type: 'button', class: 'second small', id: 'delete-practice', onclick: practice }, 'Delete all practice'), h('button', { type: 'button', class: 'second small', id: 'delete-everything', onclick: everything }, 'Delete everything'))));
}

const lab = (app) => [app.desk ? h('p', null, 'You are using it now. It adds what a browser cannot do, and what you will use with real clients:') : h('p', null, 'This page is enough for the whole course. The lab adds what a browser cannot do, and what you will use with real clients:'),
  h('ul', null, h('li', null, 'your programs as ordinary files, in your own editor, with the client’s systems on the other end of a line'), h('li', null, 'a bike shop’s system as a real web service, with keys, limits, webhooks and bad days'), h('li', null, 'an AI of your choice: OpenAI, Anthropic, or a model on your own computer')),
  h('h3', null, 'Five exercises'), h('p', null, 'You finish a small program, and a check tells you what still goes wrong. No AI is needed for the checks. What you pass counts towards your skills.'),
  h('div', null, LAB.map((x) => { const had = passed(app).find((y) => y.id === x.id); return h('details', { class: 'case' }, h('summary', null, tick(!!had), h('span', { class: 'grow' }, x.name, h('small', { style: { display: 'block', 'font-weight': '400' } }, had ? `Passed on ${niceDate(had.on)}` : 'Not passed yet'))), h('div', { class: 'stack tight' }, h('p', null, x.about), h('p', null, 'The program is ', h('code', null, 'lab/python/' + x.file), '. ', x.needs ? 'It needs two libraries, see ' : null, x.needs ? h('code', null, 'lab/README.md') : null, x.needs ? '. ' : null, 'In the folder ', h('code', null, 'lab/python'), ', this checks it:'), codeBlock(`${PYTHON} check.py ${x.id}`), h('p', null, to('lesson-' + x.lesson, `Lesson: ${item(x.lesson).title}`)))); })),
  app.desk ? null : [h('h3', null, 'Start it'), h('p', null, 'You need ', out('https://nodejs.org', 'Node 22'), ' or newer, and ', out('https://www.python.org/downloads/', 'Python 3.10'), ' or newer. Open a terminal in the project’s folder:'), codeBlock('npm install\nnpm start'), h('p', null, 'Then open ', h('code', null, 'http://localhost:4173'), '. Your progress there is separate: take it along with “Save a copy”.')],
  h('h3', null, 'Connect an AI'), h('p', null, app.desk ? 'Open the file ' : 'The first start makes the file ', h('code', null, 'lab/.env'), app.desk ? ', fill in one of these, and start the lab again:' : '. Fill in one of these, and start the lab again:'), codeBlock('# OpenAI\nOPENAI_API_KEY=…\n\n# Anthropic, after signing in with: ant auth login\nAI=anthropic\n# or with a key\nANTHROPIC_API_KEY=…\n\n# a model on this computer, for example with Ollama\nMODEL_URL=http://localhost:11434/v1\nMODEL=gemma4'),
  h('p', null, 'Keys stay in that file on your computer. They are never sent to the page, and Git ignores the file. Providers charge by use, so set a spending limit in your account first. A local model costs nothing: install ', out('https://ollama.com', 'Ollama'), ', then run ', h('code', null, 'ollama run gemma4'), '. ', to('lesson-local-models', 'The lesson on local models'), ' tells you when that is a good idea.'),
  h('p', null, 'The file ', h('code', null, 'lab/README.md'), ' goes on from here, one step at a time.')];

const privacy = (on, hosted) => on('privacy', 'What is kept, and where', h('ul', null,
  h('li', null, hosted ? 'Your progress is kept in this browser and in a private place that belongs to you on this page. If you share the page, other people see their own progress, not yours.' : 'Your progress is kept in this browser, on this computer, and nowhere else.'),
  h('li', null, hosted ? 'When Claude answers, it gets what you wrote and what the person or the exercise already shows you. Nothing goes to anybody else.' : 'When an AI answers, the lab sends what you wrote, and what the person or the exercise already shows you, to the provider you chose. With a local model nothing leaves this computer.'),
  h('li', null, 'Your name and contact details only leave this page inside files that you save.')),
  h('p', null, h('strong', null, 'Never paste a real client’s customer data in here. '), 'For real projects, write only what you would be allowed to print in a case study.'));

const limits = (on) => on('limits', 'What practice cannot teach you', h('ul', null,
  h('li', null, 'Real people cancel, lose interest, and do not always say why.'), h('li', null, 'Real records are messier, and getting access to them can take longer than the work.'), h('li', null, 'Real systems come with logins, prices and rules of their own.'),
  h('li', null, 'Here the simulator knows what your work was worth. Outside, nobody does. You will have to measure it, and say how sure you are.')),
  h('p', null, 'The shops, people and numbers are invented. They were set up to be plausible, with published figures where there were any, but they are not measurements of a real industry. So ', to('ready', 'begin with a real person early'), '.'));
