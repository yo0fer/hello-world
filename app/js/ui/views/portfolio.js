// What the learner can show: every engagement written up, the skills behind it, and one file to send to whoever asks.
import { h, swap, inline, md, copy, codeBlock } from '../dom.js';
import { shop } from '../street.js';
import { streetIndex, openClient } from '../../content.js';
import { engagement, realProjects, competencies } from '../../progress.js';
import { LEVELS } from '../../engine/competency.js';
import { createSession } from '../../engine/runner.js';
import { solution } from '../../engine/proposal.js';
import { workshopLine, workshopFacts } from '../../engine/realwork.js';
import { gather, architecture, caseStudy, proposalDocument, handbook, slides, realCase, realStatus, toMarkdown, asText, withText, SECRET } from '../../engine/portfolio.js';
import { money } from '../../engine/format.js';
import { niceDate } from '../../engine/dates.js';
import { feedback } from '../../ai/prompts.js';
import { passed } from '../../desk.js';
import { BUILDS } from '../../../content/builds.js';
import { item } from '../../../content/lessons/index.js';
import { body, sheet, page } from '../document.js';
import { levelMark, field, simTag, realTag, say, tick } from '../parts.js';

const HOW_FAR = { proposed: 'Not agreed yet', refused: 'The owner said no', building: 'Agreed, not live yet', running: 'Live, still running', measuring: 'Four weeks live, not reported yet', done: 'Finished' };
const WHERE = { discovery: 'interviewing', analysis: 'reading-records', diagnosis: 'follow-the-work', sizing: 'sizing', design: 'right-fix', automation: 'when-things-break', ai: 'testing-models', safety: 'rules', client: 'agreeing', change: 'launch', measurement: 'measuring', teaching: 'workshop' };
const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'document';

/** Everything that can be written about one project, with the learner's own changes to the words put back in. */
export async function documents(app, id, n = 0) {
  const eng = engagement(app, id), project = eng?.projects[n]; if (!project) return null;
  const { client, world } = await openClient(id, app.store), ctx = { client, world, eng, project }, a = project.agreed, sol = a && solution(a.solution), source = project.build?.live ?? project.build?.source, by = app.profile().about?.name ?? '';
  const drawing = sol?.build && source ? architecture(sol.surface, source, { reference: createSession(client, world, sol.surface, { mode: 'dev' }).reference(), approval: a.approval }) : null;
  const made = { case: caseStudy(ctx, { drawing }), proposal: proposalDocument(ctx, { by, date: app.now() }), how: handbook(ctx, { drawing, guide: BUILDS[sol?.surface], samples: project.build?.samples }) };
  return { ...ctx, made, docs: Object.fromEntries(Object.entries(made).map(([k, d]) => [k, withText(d, project.texts?.[k])])), deck: slides(ctx, { by, drawing }), facts: gather(ctx) };
}
/** Things written in lessons and kept. */
export async function keptPapers(app) {
  const out = [];
  for (const id of app.store.ids('lesson-')) {
    const work = app.store.get(id)?.work ?? {}; if (!Object.values(work).some((s) => s.keptAt && s.text)) continue;
    const lesson = (await import(`../../../content/lessons/${id.slice(7)}.js`)).default;
    for (const b of lesson.body) if (b.keep && work[b.id]?.keptAt && work[b.id].text) out.push({ id: `${id.slice(7)}-${b.id}`, name: b.keep, text: work[b.id].text, at: work[b.id].keptAt, from: item(id.slice(7)) });
  }
  return out;
}

/** Programs for a real computer. A program with a key in it stays at home. */
export const labWork = (app) => passed(app).map((x) => ({ ...x, secret: SECRET.test(x.source ?? '') }));

export default async function portfolio(app, parts, name) { return name === 'case' ? casePage(app, parts) : overview(app); }

/* ---- One project, in four forms */
const TABS = [['case', 'Case study', ''], ['proposal', 'Proposal', '-proposal'], ['how', 'How it works', '-how'], ['slides', 'Slides', '-slides']];

async function casePage(app, parts) {
  const [id, ...rest] = parts, n = Math.max(0, (+/^p(\d+)$/.exec(rest[0] ?? '')?.[1] || 1) - 1), tab = TABS.find(([k]) => k === rest.at(-1))?.[0] ?? 'case', d = await documents(app, id, n);
  if (!d) return h('div', { class: 'band' }, h('div', { class: 'in stack' }, h('h1', null, 'Nothing to show here yet'), h('p', null, 'A case study appears once you have made this client an offer.'), h('div', { class: 'row' }, h('a', { class: 'button', href: '#client-' + id }, 'Go to the client'), h('a', { class: 'button second', href: '#portfolio' }, 'Back to your portfolio'))));
  const { client, eng, project, made, docs, deck } = d, base = `#case-${id}${n ? `-p${n + 1}` : ''}`, save = () => app.store.put('eng-' + id, eng), doc = docs[tab], file = `${client.short} ${TABS.find(([k]) => k === tab)[1]}`, mem = (app.memory['case-' + id] ??= {});
  const bar = h('nav', { class: 'deskbar', 'aria-label': 'Documents' }, TABS.map(([k, label, tail]) => h('a', { href: base + tail, 'aria-current': k === tab ? 'page' : null }, label)));
  const second = eng.projects.length > 1 ? h('p', null, 'More from this client: ', eng.projects.map((_, i) => (i === n ? null : h('a', { href: `#case-${id}${i ? `-p${i + 1}` : ''}` }, `Project ${i + 1}`)))) : null;
  const top = h('div', { class: 'row apart' }, h('a', { href: '#portfolio' }, 'Portfolio'), h('div', { class: 'row' }, simTag(), h('span', { class: 'soft' }, HOW_FAR[d.facts.stage])));
  const wrap = (...kids) => h('div', { class: 'band' }, h('div', { class: 'in stack loose', style: { 'max-width': '980px' } }, h('div', { class: 'stack' }, top, bar), kids, second));

  if (tab === 'slides') return wrap(h('div', { class: 'row apart' }, h('p', { class: 'grow' }, `${deck.length} slides for ten minutes with the owner. One idea on each.`), h('div', { class: 'row' }, h('button', { type: 'button', id: 'show', onclick: () => present(deck) }, 'Show full screen'), h('button', { type: 'button', class: 'second', id: 'save-slides', onclick: async () => app.download(slug(file) + '.html', await page(file, deck.map((s) => slide(s, true)), { kind: 'deck' }), 'text/html') }, 'Save the slides'))), h('h1', { class: 'hush' }, file), deck.map((s) => slide(s)));

  const words = () => project.texts?.[tab] ?? asText(made[tab]), out = h('div', { class: 'answer' });
  const editing = () => { const area = h('textarea', { id: 'words', rows: 24, value: mem[tab] ?? words(), oninput: (e) => { mem[tab] = e.target.value; } }); return h('section', { class: 'panel stack' }, h('h2', null, 'Change the words'), h('p', null, 'Two ## make a heading, a dash makes a list, two ** make bold. A line such as ', h('code', null, '[[drawing]]'), ' stands for a part that cannot be typed. Move it or take it out as you like. The note that this was practice always stays.'), h('label', { for: 'words', class: 'hush' }, 'The text'), area,
    h('div', { class: 'row' }, h('button', { type: 'button', id: 'keep-words', onclick: () => { (project.texts ??= {})[tab] = area.value; mem[tab] = null; mem.edit = false; save(); app.refresh(); } }, 'Keep it'), h('button', { type: 'button', class: 'second', onclick: () => { mem[tab] = null; mem.edit = false; app.refresh(); } }, 'Cancel'), project.texts?.[tab] ? h('button', { type: 'button', class: 'plain', onclick: async () => { if (await app.confirm('Go back to the automatic text?', 'Your version will be deleted.', 'Go back')) { delete project.texts[tab]; mem[tab] = null; mem.edit = false; save(); app.refresh(); } } }, 'Use the automatic text again') : null)); };
  async function opinion() {
    const ctl = new AbortController(), text = h('div', { class: 'stack tight' }); swap(out, h('div', { class: 'say stack tight' }, h('div', { class: 'row' }, h('span', { class: 'busy' }), h('span', null, 'Your mentor is reading it…'), h('button', { type: 'button', class: 'second small', onclick: () => ctl.abort() }, 'Stop')), text));
    try { const a = await feedback(app.model, { task: { case: 'write a case study of a practice project for a portfolio that a program for small-business AI partners will read', proposal: 'write a short proposal that a busy shop owner will read and sign', how: 'write a handover guide for the person at the client who looks after the program' }[tab], rubric: { case: ['starts with the business and its problem, not with the technology', 'shows how the cause was found and what the evidence was', 'gives numbers with their working and their limits', 'is open about what went wrong', 'never sounds like it was a real client'], proposal: ['uses the owner’s words and no jargon', 'shows the arithmetic', 'says what will not be done and how to stop', 'asks for one clear decision'], how: ['can be used by somebody who did not build it', 'says what to do when something goes wrong', 'names a person, not a department'] }[tab], answer: toMarkdown(doc), signal: ctl.signal, onText: (t) => swap(text, md(t)) }); swap(out, say('', md(a))); } catch (e) { swap(out, say(e.code === 'cancelled' ? '' : 'warn', h('p', null, e.message))); }
  }
  const tools = h('div', { class: 'row' }, h('button', { type: 'button', id: 'save-page', onclick: async () => app.download(slug(file) + '.html', await page(doc.title, sheet(doc, { still: true })), 'text/html') }, 'Save as a web page'), h('button', { type: 'button', class: 'second', id: 'copy-text', onclick: async () => app.toast((await copy(toMarkdown(doc))) ? 'Copied as text' : 'Copying is not allowed here. Save it instead.') }, 'Copy the text'), h('button', { type: 'button', class: 'second', id: 'edit-words', onclick: () => { mem.edit = true; app.refresh(); } }, 'Change the words'), app.model ? h('button', { type: 'button', class: 'second', id: 'opinion', onclick: opinion }, 'Ask your mentor') : null);
  let timer; const reflection = tab === 'case' ? h('section', { class: 'panel stack' }, field('What would you do differently?', h('textarea', { id: 'reflection', rows: 4, value: project.reflection ?? '', oninput: (e) => { project.reflection = e.target.value; clearTimeout(timer); timer = setTimeout(save, 700); }, onchange: () => { save(); app.refresh(); } }), project.texts?.case ? 'You have changed the words of this case study yourself, so add it there too.' : 'Two or three honest sentences. Readers trust a case study that has them. They become the last part of the document.')) : null;
  return wrap(mem.edit ? editing() : [tools, out, sheet(doc), reflection]);
}
const slide = (s, still = false) => h('section', { class: `slide${s.cover ? ' cover' : ''}` }, h('h2', null, s.title), h('div', { class: 'inner' }, body(s, { still })), h('div', { class: 'from' }, 'Practice with an invented business'));

/** The slides over the whole window, one at a time. */
function present(deck) {
  let at = 0; const stage = h('div', { class: 'stage' }), count = h('span', { class: 'num', role: 'status' }), d = h('dialog', { class: 'show', 'aria-label': 'Slides' }), close = () => { d.close(); d.remove(); };
  const go = (n) => { at = Math.min(deck.length - 1, Math.max(0, n)); swap(stage, slide(deck[at])); count.textContent = `${at + 1} of ${deck.length}`; back.disabled = !at; on.disabled = at === deck.length - 1; };
  const back = h('button', { type: 'button', class: 'second small', onclick: () => go(at - 1) }, 'Back'), on = h('button', { type: 'button', class: 'second small', id: 'next-slide', onclick: () => go(at + 1) }, 'Next');
  d.append(stage, h('div', { class: 'row' }, back, count, on, h('button', { type: 'button', class: 'second small', onclick: close }, 'Close')));
  d.addEventListener('cancel', (e) => { e.preventDefault(); close(); }); d.addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (step) { e.preventDefault(); go(at + step); } });
  stage.addEventListener('click', () => go(at + 1)); document.body.append(d); d.showModal(); go(0); on.focus();
}

/* ---- The whole portfolio */
async function overview(app) {
  const p = app.profile(), about = (p.about ??= {}), wants = (p.file ??= { practice: true, skills: true, papers: false, programs: true }), real = realProjects(app), skills = competencies(app), papers = await keptPapers(app), bench = labWork(app), practice = [];
  for (const c of await streetIndex(app.store)) { const e = engagement(app, c.id); for (const n of (e?.projects ?? []).keys()) { const d = await documents(app, c.id, n); if (d?.facts.f && (d.project.agreed || d.project.closed || d.project.rounds?.length)) practice.push({ ...d, n, href: `#case-${c.id}${n ? `-p${n + 1}` : ''}` }); } }
  let timer; const keep = (k, v) => { about[k] = v; clearTimeout(timer); timer = setTimeout(() => app.saveProfile(), 700); };
  const text = (k, label, help, o = {}) => field(label, h('input', { id: 'me-' + k, value: about[k] ?? '', oninput: (e) => keep(k, e.target.value), ...o }), help);
  const weak = [...skills].sort((a, b) => a.level - b.level || a.average - b.average).slice(0, 2);

  const save = async () => { app.saveProfile(); const nodes = await contents(app, { about, real, practice, bench, skills, papers, wants }); return page(about.name ? `${about.name}, AI for small businesses` : 'Portfolio', nodes, { about: about.line ?? '' }); };
  const realPart = h('section', { class: 'stack' }, h('div', { class: 'row apart' }, h('h2', null, 'Real work'), h('a', { href: '#ready' }, 'Real work and your application')),
    real.length ? h('div', { class: 'cards' }, real.map((r) => { const s = realStatus(r), doc = realCase(r); return h('a', { class: 'card', href: `#real-${r.id}`, style: { 'text-decoration': 'none' } }, realTag(s.name), h('strong', null, doc.title), h('small', null, s.about)); }))
      : h('div', { class: 'guide blue' }, h('h3', { style: { 'font-size': '23px' } }, 'This part decides'), h('p', null, 'One small project for a real business, with a number from before and a number from after, says more than everything below it. You can start one in week three.'), h('a', { class: 'button', href: '#ready' }, 'Plan your first real project')));
  const met = (app.profile().application?.workshops ?? []).filter((w) => +w.people && w.date);
  if (met.length) (real.length ? realPart.querySelector('.cards') : realPart.appendChild(h('div', { class: 'cards' }))).append(...met.map((w) => h('a', { class: 'card', href: '#ready', style: { 'text-decoration': 'none' } }, realTag('Workshop'), h('strong', null, workshopLine(w)), h('small', null, workshopFacts(w).map(([k, v]) => `${k}: ${v}`).join('. ')))));
  const cards = practice.length ? h('div', { class: 'cards cases' }, practice.map(({ client, facts, project, href }) => h('a', { class: 'card case-card', href, style: { 'text-decoration': 'none' } }, shop(client.look, { sign: client.look.sign ?? client.short, lit: facts.stage === 'done', label: '' }), h('span', { class: 'stack tight' }, h('strong', null, facts.title), h('small', null, `${facts.sol?.name ?? ''}. ${HOW_FAR[facts.stage]}.`), facts.stage === 'done' ? h('span', null, `Worth ${money(Math.round(facts.t.monthly))} a month in the simulator`) : null, project.reflection ? null : facts.stage === 'done' ? h('small', null, 'Add what you would do differently.') : null))))
    : h('p', null, 'Case studies appear here once you have made a client an offer. ', h('a', { href: '#home' }, 'Go to the street'));
  const skillRow = (c) => h('details', { class: 'case' }, h('summary', null, levelMark(c.level / 4), h('span', { class: 'grow' }, c.name, h('small', { style: { display: 'block', 'font-weight': '400' } }, c.levelName)), c.real ? realTag('Real') : null),
    h('div', { class: 'stack tight' }, h('p', null, c.asks), c.evidence.length ? h('ul', null, c.evidence.slice(0, 6).map((e) => h('li', null, `${e.what}: ${Math.round(e.score * 100)} of 100${e.real ? ', real work' : ''}`, e.why?.length ? h('small', { style: { display: 'block' } }, e.why.map((x) => x.text).join(' ')) : null))) : h('p', { class: 'soft' }, 'No evidence yet.'), c.next ? h('p', null, h('strong', null, 'Next: '), c.next + '.') : h('p', null, 'You have shown this at the highest level.'), h('a', { href: '#lesson-' + WHERE[c.id] }, `Lesson: ${item(WHERE[c.id]).title}`)));
  const tickOf = (k, label, why) => h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'file-' + k, checked: wants[k], onchange: (e) => { wants[k] = e.target.checked; app.saveProfile(); } }), h('span', null, label, why ? h('small', null, why) : null));

  return h('div', { class: 'band' }, h('div', { class: 'in stack loose' },
    h('header', { class: 'stack' }, h('h1', null, 'Your portfolio'), h('p', { class: 'lead' }, 'It writes itself while you work. Real work comes first, and practice always says that it is practice.')),
    realPart,
    h('section', { class: 'stack' }, h('div', { class: 'row apart' }, h('h2', null, 'Practice'), simTag()), cards),
    bench.length ? h('section', { class: 'panel stack' }, h('div', { class: 'row apart' }, h('h2', null, 'Programs on your own computer'), simTag()), h('p', null, `${bench.length === 1 ? 'One program' : `${bench.length} programs`} for an invented bike shop, against a real web service in the lab.`), h('div', null, bench.map((x) => h('details', { class: 'case' }, h('summary', null, tick(true), h('span', { class: 'grow' }, x.name, h('small', { style: { display: 'block', 'font-weight': '400' } }, `${x.checks} checks passed on ${niceDate(x.on)}`))), h('div', { class: 'stack tight' }, h('p', null, x.about), x.secret ? say('warn', h('p', null, 'There is a key in this program, so it is left out of the page you send. Take the key out, then run the check again.')) : null, x.source ? codeBlock(x.source) : null))))) : null,
    h('section', { class: 'panel stack' }, h('h2', null, 'What you have shown'), skills.some((c) => c.count) ? h('p', null, 'Work on the two weakest next: ', h('strong', null, weak.map((c) => c.name).join(' and ')), `. Open one to see what is missing. ${skills.some((c) => c.real) ? 'Only what is marked Real was shown with a real client.' : 'All of it was shown in practice so far.'}`) : h('p', null, 'A skill moves up when you show it, not when you read about it. Open one to see what it asks.'), h('div', { class: 'two', style: { 'column-gap': '34px', 'row-gap': '0' } }, h('div', null, skills.slice(0, 6).map(skillRow)), h('div', null, skills.slice(6).map(skillRow))), h('details', null, h('summary', null, 'What the levels mean'), h('ul', null, LEVELS.slice(1).map((l) => h('li', null, h('strong', null, l.name + ': '), l.need + '.'))))),
    papers.length ? h('section', { class: 'panel stack' }, h('h2', null, 'Documents you kept'), h('div', null, papers.map((x) => h('details', { class: 'case' }, h('summary', null, h('span', null, x.name)), h('div', { class: 'stack tight' }, h('div', { class: 'well stack tight' }, md(x.text, { breaks: true })), h('div', { class: 'row' }, h('button', { type: 'button', class: 'second small', onclick: async () => app.toast((await copy(x.text)) ? 'Copied' : 'Copying is not allowed here. Save it instead.') }, 'Copy'), h('button', { type: 'button', class: 'second small', onclick: () => app.download(slug(x.name) + '.md', `# ${x.name}\n\n${x.text}\n`) }, 'Save'), h('a', { href: '#lesson-' + x.from.id }, 'Change it in the lesson'))))))) : null,
    h('section', { class: 'panel stack', id: 'file' }, h('h2', null, 'One page to send'), h('p', null, 'The application asks for one link. Save this page, look it over, and put it online, for example on your own site or with GitHub Pages. It works by itself and needs nothing from here.'),
      h('div', { class: 'two' }, h('div', { class: 'stack' }, text('name', 'Your name'), text('line', 'One line about you', 'What you do, and for whom. For example: I help shops in Tulsa answer every customer.'), text('place', 'Where you can work in person'), text('link', 'Your website or LinkedIn', null, { type: 'url', inputmode: 'url', placeholder: 'https://' }), text('contact', 'How to reach you', 'It will be visible to everybody who has the page.')),
        h('fieldset', null, h('legend', null, 'What goes in, after your real work'), tickOf('practice', 'Practice projects', 'Folded up, and marked as practice'), tickOf('programs', 'The programs you wrote', 'Folded up, inside the practice projects'), tickOf('skills', 'Your skills, with the evidence'), papers.length ? tickOf('papers', 'The documents you kept', 'Only if they contain nothing private') : null)),
      h('div', { class: 'row' }, h('button', { type: 'button', id: 'save-portfolio', onclick: async () => app.download(`${slug(about.name || 'my')}-portfolio.html`, await save(), 'text/html') }, 'Save your portfolio'), h('button', { type: 'button', class: 'second', id: 'preview', onclick: async () => { const frame = h('iframe', { title: 'Your portfolio', sandbox: '', style: { width: '100%', height: '70vh', border: '1px solid var(--line)', 'border-radius': '6px', background: '#fff' } }); frame.srcdoc = await save(); app.dialog('This is what others will see', [frame]); } }, 'Look at it first')), h('small', null, 'Your name and contact details stay with your progress. They only leave this page inside the file you save.')),
  ));
}

/** What the file contains. The reader is busy: who, where, what changed for a real person, then the rest. */
async function contents(app, { about, real, practice, bench = [], skills, papers, wants }) {
  const from = (c) => { const part = (l, label) => (l.length ? `${label}: ${l.slice(0, 3).map((e) => e.what).join('; ')}.` : ''); return [part(c.evidence.filter((e) => e.real), 'In real work'), part(c.evidence.filter((e) => !e.real), 'In practice')].filter(Boolean).join(' '); };
  const shown = real.filter((r) => ['confirmed', 'claimed', 'running'].includes(realStatus(r).id)).sort((a, b) => ['confirmed', 'claimed', 'running'].indexOf(realStatus(a).id) - ['confirmed', 'claimed', 'running'].indexOf(realStatus(b).id)), out = [], link = /^https:\/\/\S+$/.test(about.link ?? '') ? about.link : null, able = skills.filter((c) => c.level);
  out.push(h('header', { class: 'nameplate' }, h('h1', null, about.name || 'Portfolio'), about.line ? h('p', { class: 'lead' }, about.line) : null, h('p', null, [about.place ? `Works in person in ${about.place}. ` : null, link ? h('a', { href: link }, link.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')) : null, about.contact ? `${link ? '. ' : ''}${about.contact}` : null])));
  const met = (app.profile().application?.workshops ?? []).filter((w) => +w.people && w.date), cases = shown.map((r) => ({ r, doc: realCase(r) }));
  out.push(h('section', { class: 'part' }, h('h2', null, 'Real work'), cases.length ? cases.map(({ r, doc }, i) => (i ? h('details', { class: 'fold' }, h('summary', null, h('span', { class: 'grow' }, doc.title, h('small', null, [r.place, realStatus(r).about].filter(Boolean).join('. '))), realTag(realStatus(r).name)), sheet(doc, { still: true, level: 3 })) : sheet(doc, { still: true, level: 3 }))) : h('p', null, 'I have not finished a project for a real business yet. The projects below are practice.'),
    met.length ? h('article', { class: 'doc' }, h('h3', { class: 'title' }, met.length === 1 ? 'A workshop' : `${met.length} workshops`), met.map((w) => [h('h4', null, workshopLine(w)), w.promise ? h('p', null, w.promise) : null, body({ blocks: [{ t: 'facts', rows: workshopFacts(w) }] }, { still: true })])) : null));
  if (wants.practice && practice.length) out.push(h('section', { class: 'part' }, h('h2', null, 'Practice'), h('p', null, 'I trained in a simulator with invented businesses. The people, the customers and the money below are not real. The programs are: each one was tested before it went live, and then ran for up to four simulated weeks against copies of the systems that such a business uses.'), practice.map(({ docs, facts, made }) => h('details', { class: 'fold' }, h('summary', null, h('span', { class: 'grow' }, facts.title, h('small', null, `${facts.client.industry}. ${facts.sol?.name ?? ''}. ${facts.stage === 'done' ? `Worth ${money(Math.round(facts.t.monthly))} a month in the simulator.` : HOW_FAR[facts.stage] + '.'}`)), simTag()), sheet({ ...docs.case, blocks: wants.programs ? [...docs.case.blocks, ...made.how.blocks.filter((b) => b.t === 'code')] : docs.case.blocks }, { still: true, level: 3 })))));
  if (wants.practice && bench.length) out.push(h('section', { class: 'part' }, h('h2', null, 'Programs on my own computer'), h('p', null, 'These run outside the simulator, against a practice web service for an invented bike shop. Automatic checks tested each one, with everything that goes wrong on a bad day: lost connections, double events, a model that misbehaves.'), bench.map((x) => h('details', { class: 'fold' }, h('summary', null, h('span', { class: 'grow' }, x.name, h('small', null, `${x.checks} checks passed`)), simTag()), h('div', { class: 'doc' }, h('p', null, x.about), wants.programs && x.source && !x.secret ? body({ blocks: [{ t: 'code', source: x.source }] }, { still: true }) : null)))));
  if (wants.skills && able.length) out.push(h('section', { class: 'part' }, h('h2', null, 'Skills'), h('div', { class: 'panel skills' }, able.map((c) => h('div', { class: 'skill' }, levelMark(c.level / 4), h('div', { class: 'row apart' }, h('strong', null, c.name), h('span', { class: 'row' }, h('span', null, c.levelName), c.real ? realTag('Real') : simTag())), h('small', null, `${c.short}. ${from(c)}`)))), h('p', { class: 'soft' }, `Levels: ${LEVELS.slice(1).map((l) => `${l.name.toLowerCase()} means ${l.need.charAt(0).toLowerCase() + l.need.slice(1)}`).join('; ')}.`)));
  if (wants.papers && papers.length) out.push(h('section', { class: 'part' }, h('h2', null, 'Documents'), papers.map((x) => h('details', { class: 'fold' }, h('summary', null, h('span', { class: 'grow' }, x.name)), h('div', { class: 'doc' }, md(x.text, { breaks: true }))))));
  out.push(h('footer', null, h('p', { class: 'soft' }, `Updated ${niceDate(app.now())}, ${app.now().slice(0, 4)}. Practice projects were done in the Main Street AI Academy simulator.`)));
  return out;
}
export { contents };
