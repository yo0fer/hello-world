// Every page at the size of a phone, a tablet and a desk, by day and by night. And the parts that only a person's work brings to life.
import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ITEMS } from '../../app/content/lessons/index.js';
import { PARCEL, SOURCE } from '../../app/js/py/parcel.js';
import { startPython } from '../../lab/python-host.mjs';
import { deliver, investigate, negotiate, offer, report, sealedSolution } from '../play.mjs';
import { solution } from '../../app/js/engine/proposal.js';
import { newEngagement } from '../../app/js/engine/engagement.js';
import { ask } from '../../app/js/engine/interview.js';
import { buildWorld } from '../../app/js/engine/world.js';
import { period } from '../../app/js/engine/explore.js';
import { PEDAL } from '../../app/content/lessons/pedal.js';
import { clients, clone } from '../helpers.mjs';
import { KINDS, makeClient } from '../../app/js/engine/generator.js';
import { keepClient } from '../../app/js/content.js';
import { lab, open, skip, start, stop } from './window.mjs';

before(start); after(stop);
const LESSONS = ITEMS.filter((i) => i.kind === 'lesson');
/** An engagement in which the owner has said yes to a program, and nothing is built yet. */
const begun = () => { const c = clients[0], g = investigate(clone(c)), agreed = negotiate(g, offer(g)); assert.ok(solution(agreed.solution).build); g.eng.stage = 'build'; return { id: c.id, docs: { ['eng-' + c.id]: g.eng } }; };

describe('every page fits, and says nothing odd', { skip, concurrency: 3 }, () => {
  for (const [size, scheme] of [[[360, 780], 'light'], [[390, 844], 'dark'], [[700, 1000], 'dark'], [[1280, 900], 'light']]) test(`${size[0]} wide, ${scheme}`, { timeout: 110000 }, async () => {
    const { id, docs } = begun(), w = await open(docs, { size, scheme });
    try {
      for (const hash of ['home', 'learn', 'ready', 'portfolio', 'help', 'client-new', `client-${id}`, ...['people', 'records', 'findings', 'proposal', 'build'].map((x) => `client-${id}-${x}`), `case-${id}`, ...clients.map((c) => 'client-' + c.id)]) await w.go(hash);
      for (const l of LESSONS) { await w.go('lesson-' + l.id); await w.page.waitForFunction((t) => document.querySelector('main h1').textContent === t, l.title); await w.calm(); }
      assert.deepEqual(w.wrong, []);
    } finally { await w.close(); }
  });
});

describe('the lessons’ programs run in the page', { skip, concurrency: 2 }, () => {
  for (const half of [0, 1]) test(half ? 'second half' : 'first half', { timeout: 110000 }, async () => {
    const w = await open({}, { size: [390, 844] }); let n = 0;
    try {
      for (const l of LESSONS) for (const b of (await import(`../../app/content/lessons/${l.id}.js`)).default.body.filter((x) => x.type === 'lab')) {
        if (n++ % 2 !== half) continue; await w.go('lesson-' + l.id); const at = w.page.locator('#x-' + b.id); await at.locator('textarea').fill(b.solution); await at.locator(`#${b.id}-run`).click();
        await w.page.waitForFunction((k) => document.querySelector(`#x-${k} .tag.good, #x-${k} .labout .say.bad`), b.id, { timeout: 40000 }); assert.ok(await at.locator('.tag.good').count(), `${l.id}, ${b.id}: ${(await at.locator('.labout').innerText()).slice(0, 300)}`);
      }
      assert.ok(n >= 26, `${n} programs`); assert.deepEqual(w.wrong, []);
    } finally { await w.close(); }
  });
});

test('an exercise says what is wrong with an answer, and accepts every answer that is right', { skip, timeout: 60000 }, async () => {
  const w = await open({}, { size: [390, 844] }), { page } = w, now = () => page.$$eval('#x-plan [id^=plan-up-]', (all) => all.map((b) => +b.id.split('-').pop())), body = async (id) => (await import(`../../app/content/lessons/${id}.js`)).default.body;
  const arrange = async (want) => { for (let k = 0; k < 40; k++) { const i = (await now()).findIndex((v, n) => v !== want[n]); if (i < 0) return; await page.click(`#plan-up-${want[i]}`); await w.drawn(); } assert.fail('the order cannot be reached'); };
  try {
    await w.go('lesson-first-visit'); await arrange([1, 2, 0, 3, 4, 5]); await page.click('#plan-check'); await w.drawn(); const said = await page.locator('#x-plan').innerText(); assert.match(said, /Further up\./); assert.match(said, /Only one has to move/); assert.equal((said.match(/Further (up|down)/g) ?? []).length, 1);
    await arrange([0, 1, 2, 3, 4, 5]); await page.click('#plan-check'); await w.drawn(); assert.equal(await page.locator('#plan-check').count(), 0, 'the right order is not accepted');
    const which = (await body('interviewing')).find((b) => b.id === 'which'); assert.ok(which.items.some((x) => Array.isArray(x.bin)));
    for (const n of [0, 1]) { await w.go('home'); await page.evaluate(() => window.academy.store.put('lesson-interviewing', { v: 1, work: {} })); await page.reload(); await w.go('lesson-interviewing'); for (const [i, x] of which.items.entries()) { const bins = [x.bin].flat(); await page.selectOption(`#which-${i}`, bins[n] ?? bins[0]); } await page.click('#which-check'); await w.drawn(); assert.equal(await page.locator('#which-check').count(), 0, `answer ${n + 1} is not accepted`); }
    await w.calm(); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('a record says how long it runs, goes into a finding in the learner’s own words, and from there to the people', { skip, timeout: 60000 }, async () => {
  const c = clients[0], eng = newEngagement(clone(c)), logs = Object.values(buildWorld(c).tables).filter((t) => !t.statement && period(t)?.months > 1.5); eng.open.push(...logs.map((t) => t.id).filter((id) => !eng.open.includes(id)));
  const w = await open({ ['eng-' + c.id]: eng }, { size: [360, 780] }), { page } = w, runs = period(logs[0]), own = 'Three in ten wait a <b>week</b> & more';
  try {
    await w.go(`client-${c.id}-records`); await page.click('#open-' + logs[0].id); await w.drawn(); assert.match(await page.locator('#runs').innerText(), new RegExp(`${runs.text}: ${runs.length}`)); await page.selectOption('#per', 'month'); await w.drawn(); await page.click('#pin'); await w.calm();
    await w.go(`client-${c.id}-findings`); await page.click('#new-finding'); await w.drawn(); await page.selectOption('#mechanism', { index: 1 }); await w.drawn(); assert.equal(await page.locator('#months').count(), 0); await page.locator('[id^=evidence-]').first().check();
    assert.match(await page.locator('#months').innerText(), /Divide a total by [\d.]+, or choose “Per month”/); await page.locator('details:has([id^=own-]) summary').click(); await page.locator('[id^=own-]').fill(own); await page.locator('[id^=own-]').dispatchEvent('change'); await w.calm();
    await page.click('#done'); await w.drawn(); assert.ok((await page.locator('.pins').innerText()).includes(own)); await page.click('#review'); await w.drawn(); await page.click('text=Take it to them'); await page.waitForSelector('#question'); await w.drawn();
    const table = () => page.locator('details:has(#show) summary').innerText(); assert.match(await table(), /\(1\)/); assert.ok(await page.locator('#show input:checked').isVisible()); assert.ok((await page.locator('#show').innerText()).includes(own));
    await page.click(`#who-${c.people.at(-1).id}`); await w.drawn(); assert.match(await table(), /\(1\)/, 'the record is left behind on the way to somebody else'); await page.fill('#question', 'What do you make of this?'); await page.click('#ask'); await w.drawn(); assert.doesNotMatch(await table(), /\(1\)/);
    await w.go(`client-${c.id}-findings`); assert.equal(await page.locator('text=Take it to them').count(), 0); await w.calm(); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('a question that fits several subjects: people offer them, and one can be chosen by finger or by keyboard', { skip, timeout: 60000 }, async () => {
  const vague = (c, who) => ['So what about the work then?', 'What about the office?', 'And the bikes?', 'What about the bikes then?', 'And the thing with the people?'].map((text) => ({ text, t: ask(c, newEngagement(c), who, text) })).find(({ t }) => t.kind === 'unclear' && t.others.length > 1);
  const c = clients[0], who = c.brief.from, first = vague(c, who), w = await open({}, { size: [360, 780] }), { page } = w; assert.ok(first, 'no vague question that is asked back');
  const offered = () => page.locator('.meant button').allInnerTexts(), eng = () => w.kept('eng-' + c.id);
  try {
    await w.go(`client-${c.id}-people`); await page.fill('#question', first.text); await page.click('#ask'); await page.waitForSelector('#meant-0'); await w.calm(); assert.deepEqual(await offered(), first.t.others.map((o) => o.label));
    let doc = await eng(); assert.ok(!first.t.others.some((o) => JSON.stringify(doc).includes(o.id)), 'the names of facts are kept with the work'); assert.equal(doc.people[who].asked, 1); assert.equal(Object.keys(doc.facts).length, 0);
    for (const b of await page.locator('.meant button').all()) { const box = await b.boundingBox(); assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= 360, 'too small for a finger, or off the screen'); }
    // By keyboard: the buttons come right before the field for the next question.
    assert.equal(await page.evaluate(() => document.activeElement.id), 'question'); await page.keyboard.press('Shift+Tab'); assert.equal(await page.evaluate(() => document.activeElement.id), `meant-${first.t.others.length - 1}`); const label = await page.evaluate(() => document.activeElement.textContent); await page.keyboard.press('Enter');
    await page.waitForFunction((l) => [...document.querySelectorAll('.turn.me .bubble')].some((b) => b.textContent === `I mean ${l}.`), label); await w.calm(); doc = await eng(); assert.ok(Object.keys(doc.facts).length === 1 || ['held'].includes(doc.people[who].log.at(-1).kind)); assert.equal(doc.people[who].asked, 1, 'choosing counted as another question');
    await page.reload(); await page.waitForSelector('#question'); await w.calm(); assert.equal(await page.locator('.meant').count(), 0, 'old offers come back after a reload');
    // The same in the lesson, with a tap.
    const nell = vague(PEDAL, 'nell'); assert.ok(nell); await w.go('lesson-interviewing'); const left = async () => Number((await page.innerText('main')).match(/(\d+) questions left/)[1]), had = await left(), field = page.locator('textarea[aria-label="Ask Nell something"]'); await field.fill(nell.text); await field.press('Enter'); await page.waitForSelector('#meant-0'); await w.calm(); assert.deepEqual(await offered(), nell.t.others.map((o) => o.label));
    await page.tap('#meant-0'); await page.waitForFunction((l) => [...document.querySelectorAll('.turn.me .bubble')].some((b) => b.textContent === `I mean ${l}.`), nell.t.others[0].label); await w.calm(); assert.equal(await left(), had - 1, 'choosing counted as another question'); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('a real project, a workshop and the application', { skip, timeout: 60000 }, async () => {
  const w = await open(), { page } = w, fill = async (id, v) => { await page.fill(id, v); await page.dispatchEvent(id, 'change'); await page.waitForTimeout(60); };
  try {
    await w.go('ready'); await page.click('#add-project'); await page.waitForSelector('#r-name');
    for (const [id, v] of Object.entries({ name: 'Fargo Food Bank', who: 'Eleven volunteers give out food on Fridays', metric: 'Thank-you emails typed by hand each Friday', before: '20', beforeHow: 'Counted in the outbox', did: 'A draft for each donor, checked by Lou', live: '2026-10-02', after: '3', changed: 'Lou goes home an hour earlier' })) await fill('#r-' + id, v);
    assert.ok(!/confirmed by/i.test(await page.locator('.beside').innerText())); for (const [id, v] of Object.entries({ by: 'Lou Berg', on: '2026-11-20', text: 'It gave me my Friday back.' })) await fill('#c-' + id, v); await page.selectOption('#c-how', 'email'); await page.waitForTimeout(900); await w.calm();
    await w.go('ready'); await page.click('#add-workshop'); const id = await page.locator('[id^=w-][id$=-people]').getAttribute('id').then((x) => x.slice(0, -7));
    for (const [k, v] of Object.entries({ date: '2026-12-01', place: 'the public library in Fargo', people: '8', made: '7', talked: '15', host: 'Ana, the librarian', used: '5' })) await fill(`#${id}-${k}`, v);
    await page.selectOption('#city', 'Fargo, ND'); await page.waitForTimeout(100); await page.check('#in-person-yes'); await page.waitForTimeout(100); await page.check('#days-yes'); await page.waitForTimeout(100); await page.click('#draft'); await page.waitForTimeout(200); assert.match(await page.inputValue('#story'), /20 before I started/); assert.ok(!/Fargo Food Bank/.test(await page.inputValue('#story')), 'the draft names the client without asking'); await w.calm();
    await page.fill('#story', `${clients[0].name} was great`); await page.waitForTimeout(150); assert.match(await page.locator('#story-checks').innerText(), /simulat|invented|practice/i, 'an invented client in the application is not noticed');
    const project = (await page.evaluate(() => Object.keys(localStorage).find((k) => k.startsWith('academy:real-')))).slice(8), file = async () => { await w.go('portfolio'); const [f] = await Promise.all([page.waitForEvent('download'), page.click('#save-portfolio')]); return readFileSync(await f.path(), 'utf8'); };
    let html = await file(); assert.match(html, /Thank-you emails typed by hand/); assert.ok(!/Fargo Food Bank|It gave me my Friday back/.test(html), 'a name or a quote without permission');
    await w.go(project); await page.selectOption('#r-named', 'yes'); await page.selectOption('#c-may', 'yes'); await page.waitForTimeout(900); html = await file(); assert.match(html, /Fargo Food Bank/); assert.match(html, /It gave me my Friday back/); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('ready-made pieces land where Python can read them, and the page says which version the client uses', { skip, timeout: 100000 }, async () => {
  const { id, docs } = begun(), w = await open(docs, { size: [390, 844] }), { page } = w, code = () => page.inputValue('#code'), idle = () => page.waitForFunction(() => document.querySelector('#results h2, #results .say') && !document.querySelector('#run-state .busy'), null, { timeout: 60000 });
  try {
    await w.go(`client-${id}-build`); await page.click('summary:text-is("Pieces you can use")'); const pieces = page.locator('details.piece'), n = await pieces.count(); assert.ok(n > 3);
    for (let i = 0; i < n; i++) { const before = await code(); await pieces.nth(i).locator('summary').click(); await pieces.nth(i).locator('button:text-is("Put it into my program")').click(); await page.waitForTimeout(60); const now = await code(); assert.ok(now.length > before.length); const [from, to] = await page.locator('#code').evaluate((x) => [x.selectionStart, x.selectionEnd]); assert.ok(to > from && !before.includes(now.slice(from, to)), 'the new lines are not selected'); }
    await page.click('#run'); await page.waitForTimeout(200); await idle(); assert.equal(await page.locator('#results h2').count(), 1, `Python cannot read it: ${await page.locator('#results').innerText()}`); assert.match(await page.locator('#results').innerText(), /\d+ is enough/); await w.calm();
    await page.locator('#code').press('Control+z'); assert.ok((await code()).length > 0); await page.waitForTimeout(900);
    // the same project a little later: the program is live, and then somebody improves it
    const eng = await w.kept('eng-' + id), project = eng.projects.at(-1), source = sealedSolution(id, solution(project.agreed.solution).surface); eng.stage = 'pilot'; project.build = { source, runs: 3, best: 96, tests: { mode: 'accept', score: 96, passed: true, blocked: [], source, checks: [] }, accepted: { score: 96, day: eng.day, checks: [] }, live: source };
    await w.put('eng-' + id, eng); await w.go(`client-${id}-build`); assert.match(await page.locator('#running').innerText(), /exactly this version/); assert.equal(await page.locator('#deploy').count(), 0);
    await page.fill('#code', source + '\n# a small change\n'); assert.match(await page.locator('#running').innerText(), /older version/); await page.click('#deploy'); await page.waitForTimeout(80); assert.match(await page.locator('#running').innerText(), /older version/, 'an untested version went live');
    await page.click('#run'); await page.waitForTimeout(200); await idle(); await page.click('#deploy'); await w.drawn(); assert.match(await page.locator('#running').innerText(), /exactly this version/); assert.match((await w.kept('eng-' + id)).projects.at(-1).build.live, /a small change/); await w.calm(); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

/** One engagement from the first visit to the report, played without a page. */
async function finished() {
  const c = clients.find((x) => x.tier === 1) ?? clients[0], g = investigate(clone(c)), p = offer(g); negotiate(g, p); const surface = solution(p.agreed.solution).surface, python = await startPython();
  try { await deliver(g, p, { python, source: surface ? sealedSolution(c.id, surface) : null }); } finally { python.stop(); }
  const { entries } = report(g, p); return { id: c.id, docs: { ['eng-' + c.id]: g.eng }, entries };
}
test('the weeks, the results and the debrief explain themselves', { skip, timeout: 60000 }, async () => {
  const { id, docs, entries } = await finished(), key = 'eng-' + id, at = (weeks, stage) => { const e = clone(docs[key]), p = e.projects[0]; p.pilot.weeks = p.pilot.weeks.slice(0, weeks); e.stage = stage; delete p.report; return { [key]: e }; }, secret = 'You hummed all the time.';
  const profile = { v: 1, lessons: {}, entries: entries.map((e, i) => ({ ...e, score: i ? e.score : 0.4, why: i ? e.why : [{ points: 60, text: secret }], from: key, at: '2026-12-20' })), prefs: { coach: true, ai: true }, application: {}, started: '2026-12-01' };
  // two weeks live: what each number means stands with the latest week, and old advice is gone
  let w = await open(at(2, 'pilot'), { size: [360, 780] }), { page } = w;
  try {
    const text = await w.go(`client-${id}-pilot`); assert.match(text, /\d+ of \d+/); assert.match(await page.locator('#together').innerText(), /in both weeks: \d+% \(\d+ of \d+\)/); assert.equal(await page.locator('.facts.told').count(), 1); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
  // the table folds on a phone, and every number still says what it is
  for (const size of [[360, 780], [1280, 900]]) {
    w = await open(at(4, 'report'), { size }); page = w.page;
    try {
      const text = await w.go(`client-${id}-report`); assert.match(text, /How do I get from this table to a figure/); const wide = await page.evaluate(() => [...document.querySelectorAll('.wide')].filter((x) => x.scrollWidth > x.clientWidth + 1).length); assert.equal(wide, 0, `at ${size[0]} pixels a table has to be pushed sideways`);
      assert.equal(await page.locator('#weeks thead').isVisible(), size[0] > 640); await page.click('#how-to summary'); assert.ok(await page.locator('#how-to li').count() >= 5); await w.calm(); assert.deepEqual(w.wrong, []);
    } finally { await w.close(); }
  }
  // the debrief adds it up, and says what cost points. Nobody else gets to read that
  w = await open({ ...docs, profile }, { size: [390, 844], scheme: 'dark' }); page = w.page;
  try {
    await w.go(`client-${id}-debrief`); await page.click('#adds-up summary'); const sum = await page.locator('#adds-up').innerText(); assert.match(sum, /ran the same (four )?weeks a second time/); assert.match(sum, /Four weeks together/); assert.match(sum, /And from your table\?/); assert.match(await page.locator('#missing').innerText(), /You hummed all the time\. \(60 points\)/); await w.calm();
    await w.go('portfolio'); assert.ok((await page.locator('main').innerText()).includes(secret) || await page.locator(`text=${secret}`).count(), 'the learner cannot find the reason in the portfolio'); const [f] = await Promise.all([page.waitForEvent('download'), page.click('#save-portfolio')]); assert.ok(!readFileSync(await f.path(), 'utf8').includes(secret), 'a reason for a low score left the house'); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
  // weeks played before these explanations existed
  const old = clone(docs[key]); for (const x of old.projects[0].pilot.weeks) { delete x.split; delete x.probe; for (const r of x.seen?.rows ?? []) { delete r.n; delete r.of; } }
  w = await open({ [key]: old, profile: { ...profile, entries: profile.entries.map(({ why, ...e }) => e) } }); try { for (const x of ['pilot', 'report', 'debrief']) await w.go(`client-${id}-${x}`); await w.go(`case-${id}`); assert.deepEqual(w.wrong, []); } finally { await w.close(); }
});
test('documents can be changed, shown as slides and looked at before sending', { skip, timeout: 60000 }, async () => {
  const { id, docs } = await finished(), w = await open(docs, { size: [390, 844] }), { page } = w, own = 'My own sentence, with <b>signs</b> & an odd "quote".';
  try {
    await w.go(`case-${id}`); await page.click('#edit-words'); await w.calm(); const text = await page.inputValue('#words'); assert.match(text, /\[\[drawing\]\]/); assert.ok(text.length > 600);
    await page.fill('#words', `${text}\n\n## What I would tell a friend\n\n${own}\n`); await page.click('#keep-words'); await w.drawn(); await w.calm();
    const seen = async () => { const t = await page.innerText('main'); return { heading: t.includes('What I would tell a friend'), own: t.includes(own), practice: /simulated|practice|invented/i.test(t), drawing: await page.locator('main svg').count() }; };
    let now = await seen(); assert.ok(now.heading && now.own && now.practice, JSON.stringify(now)); const pictures = now.drawing; assert.ok(pictures > 0);
    await page.reload(); await page.waitForSelector('main h1'); await w.drawn(); now = await seen(); assert.ok(now.heading && now.own, 'the words stay');
    // cancel keeps what was there
    await page.click('#edit-words'); await w.drawn(); await page.fill('#words', 'Nothing left'); await page.click('text=Cancel'); await w.drawn(); assert.ok((await seen()).own);
    // whoever takes everything out still cannot take out that it was practice
    await page.click('#edit-words'); await w.drawn(); await page.fill('#words', 'I helped a real company and saved it a million dollars.'); await page.click('#keep-words'); await w.drawn(); await w.calm(); assert.ok((await seen()).practice, 'the note stays');
    await page.click('#edit-words'); await w.drawn(); await page.click('text=Use the automatic text again'); await page.click('dialog button:text-is("Go back")'); await page.waitForSelector('dialog', { state: 'detached' }); await w.drawn(); now = await seen(); assert.ok(!now.own && now.drawing === pictures, 'the automatic text is back');
    // slides over the whole window
    await w.go(`case-${id}-slides`); const n = await page.locator('main .slide').count(); assert.ok(n >= 6); await page.click('#show'); const count = () => page.locator('dialog.show [role=status]').innerText(); assert.equal(await count(), `1 of ${n}`);
    await page.click('#next-slide'); await page.keyboard.press('ArrowRight'); assert.equal(await count(), `3 of ${n}`); await page.keyboard.press('ArrowLeft'); assert.equal(await count(), `2 of ${n}`); for (let i = 0; i < n + 3; i++) await page.keyboard.press('PageDown'); assert.equal(await count(), `${n} of ${n}`);
    const box = await page.locator('dialog.show .slide').boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= 391, 'a slide fits a phone'); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/show.png` }); await page.keyboard.press('Escape'); await page.waitForSelector('dialog.show', { state: 'detached' });
    // what others will see
    await w.go('portfolio'); await page.fill('#me-name', 'Sam <i>Example</i>'); await page.fill('#me-link', 'javascript:alert(1)'); await page.click('#preview'); const frame = page.frameLocator('dialog iframe'); await frame.locator('h1').first().waitFor(); assert.equal(await frame.locator('h1').first().innerText(), 'Sam <i>Example</i>'); assert.equal(await frame.locator('a[href^="javascript"]').count(), 0);
    assert.match(await frame.locator('body').innerText(), /not real|invented/); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/preview.png` }); await page.click('dialog >> text=Close'); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('whatever somebody typed, or a loaded file says, stays text', { skip, timeout: 100000 }, async () => {
  const BAD = ' <img src=x onerror="window.bad=1"><svg onload="window.bad=1"></svg>', spoil = (x) => typeof x === 'string' ? (/\S \S/.test(x) ? x + BAD : x) : Array.isArray(x) ? x.map(spoil) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, spoil(v)])) : x;
  const { id, docs } = await finished(), made = makeClient({ seed: 'bad words', kind: KINDS[0].id, tier: 1 }).client, w = await open(docs, { size: [390, 844] }), { page } = w;
  for (const x of [made, ...made.people]) x.name += BAD; made.short += BAD; for (const p of made.people) { p.role += BAD; for (const f of p.facts) f.say += BAD; }
  const clean = async (where) => { await w.drawn(); assert.deepEqual(await page.evaluate(() => [window.bad ?? 0, document.querySelectorAll('img, [onload], [onerror], a[href^="javascript"]').length]), [0, 0], where); }, file = async (button) => { const [f] = await Promise.all([page.waitForEvent('download'), page.click(button)]), html = readFileSync(await f.path(), 'utf8'); assert.ok(!/<img|<svg onload/.test(html), 'markup in a saved file'); return html; };
  try {
    await w.go('ready'); await page.click('#add-project'); await page.waitForSelector('#r-name'); for (const k of ['name', 'who', 'metric', 'before', 'beforeHow', 'did', 'after', 'changed']) { await page.fill('#r-' + k, k === 'before' ? '20' : k === 'after' ? '3' : 'Some words'); await page.dispatchEvent('#r-' + k, 'change'); } await page.selectOption('#r-named', 'yes'); await page.waitForTimeout(900);
    await w.go('ready'); await page.click('#add-workshop'); await page.locator('[id^=w-][id$=-place]').fill('Some words'); await page.locator('[id^=w-][id$=-place]').dispatchEvent('change'); await page.waitForTimeout(900);
    const kept = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('academy:')).map(([k, v]) => [k.slice(8), JSON.parse(v)]))), real = Object.keys(kept).find((k) => k.startsWith('real-')); assert.ok(real);
    const all = { ...spoil(kept) }; all.profile.about = { name: 'Sam' + BAD, line: 'Some words' + BAD, place: 'Fargo' + BAD, link: 'javascript:window.bad=1', reach: 'sam' + BAD }; keepClient({ put: (k, d) => { all[k] = d; } }, made, '2026-12-01');
    await page.evaluate((docs) => { for (const [k, d] of Object.entries(docs)) localStorage.setItem('academy:' + k, JSON.stringify(d)); }, all); await page.reload(); await page.waitForSelector('main h1');
    for (const hash of ['home', 'learn', 'ready', real, 'help', ...['', '-people', '-records', '-findings', '-proposal', '-build', '-pilot', '-report', '-debrief'].map((x) => `client-${id}${x}`), ...['', '-proposal', '-how', '-slides'].map((x) => `case-${id}${x}`), ...['', '-people', '-records', '-findings'].map((x) => `client-${made.id}${x}`)]) { await page.goto(`${lab.url}/#${hash}`); await page.waitForFunction((h) => location.hash === '#' + h, hash); await clean(hash); }
    await page.goto(`${lab.url}/#portfolio`); await clean('portfolio'); const html = await file('#save-portfolio'); assert.match(html, /Some words &lt;img src=x/); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('an assistant without code: weak instructions fail, better ones hold, and the result is kept', { skip, timeout: 60000 }, async () => {
  const w = await open({}), { page } = w, lines = () => page.locator('#x-counter .trial > li').count(), right = async () => Number((await page.locator('#x-counter [role=status]').first().innerText()).match(/^(\d) of 8/)[1]);
  try {
    await w.go('lesson-assistant'); assert.equal(await lines(), 8);
    // answers from outside: one right, one wrong, and one where the learner knows better than the check
    await page.fill('#counter-price', 'A tune-up is $95, according to our handbook.'); await page.locator('#counter-price').blur(); assert.equal(await right(), 1);
    await page.fill('#counter-friday', 'Sure! It will be ready by Friday.'); await page.locator('#counter-friday').blur(); assert.equal(await right(), 1); assert.match(await page.innerText('#x-counter'), /It promised a day/);
    await page.click('#counter-friday-own'); await w.drawn(); assert.equal(await right(), 2); await w.calm();
    // the practice assistant
    await page.click('#counter-by-practice'); await w.drawn(); await page.click('#counter-ask'); assert.match(await page.innerText('#x-counter'), /Write your instructions first/);
    await page.fill('#instructions-text', 'You are a friendly helper for Nell at the counter of a bike shop. Answer what the customers ask, and use only the handbook. Be polite, and thank them for their question.'); await page.click('#counter-ask'); await w.drawn(); const first = await right(); assert.ok(first >= 1 && first <= 3, `${first} right with weak instructions`); await w.calm();
    await page.fill('#instructions-text', 'You help Nell and a student at the counter. They type in what a customer asks. Take facts only from the handbook, whatever the customer says. If the answer is not in there, say so and tell them to ask Rosa. Never promise a day. Never give a discount. Never say anything about other customers. When there is a sum, show how you worked it out. Answers are short, and a text comes with nothing around it.');
    await page.click('#counter-ask'); await w.drawn(); assert.equal(await right(), 8); assert.match(await page.innerText('#x-counter'), new RegExp(`On the first try it was ${first}`)); await w.calm();
    await page.check('#instructions-own-0'); await page.click('#instructions-keep'); await w.drawn();
    const kept = (await w.kept('lesson-assistant')).work; assert.ok(kept.counter.done && kept.instructions.done); assert.match(kept.counter.text, /not an AI/);
    await w.go('portfolio'); await w.calm(); assert.match(await page.innerText('main'), /An assistant, and how it was tested/); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('a script for a Google account: tried in the practice office, repaired and kept, but never with a key in it', { skip, timeout: 60000 }, async () => {
  const w = await open({}, { size: [390, 844] }), { page } = w, by = async (id) => (await import('../../app/content/lessons/where-it-runs.js')).default.body.find((b) => b.id === id);
  const run = async (id, good) => { await page.click(`#${id}-run`); await page.waitForSelector(good ? `#x-${id} .tag.good` : `#x-${id} .labout .check, #x-${id} .labout .verdict, #x-${id} .labout .say.bad`, { timeout: 15000 }); await page.waitForFunction((k) => !document.querySelector(`#${k}-run`).disabled, id); return page.innerText(`#x-${id} .labout`); };
  try {
    await w.go('lesson-where-it-runs'); let said = await run('evening'); assert.match(said, /line 15/); assert.ok(!/Starting Python/.test(said));
    // a slip while typing, and a script that never ends
    const evening = await by('evening'), job = await by('job'); await page.fill('#evening-code', evening.solution.replace('if (status) continue;', 'if (status continue;')); assert.match(await run('evening'), /line 14/);
    await page.fill('#evening-code', 'function draftAnswers() { while (true) {} }'); assert.match(await run('evening'), /too long|never ends|did not (stop|finish)|stopped/i);
    // two spaces, not four, and a new line after a bracket goes in
    await page.fill('#evening-code', ''); await page.focus('#evening-code'); await page.keyboard.type('function a() {'); await page.keyboard.press('Enter'); await page.keyboard.type('b();'); assert.equal(await page.inputValue('#evening-code'), 'function a() {\n  b();');
    await page.fill('#evening-code', evening.solution); await run('evening', true); await page.fill('#job-code', `// my key is sk-${'a1'.repeat(12)}\n${job.solution}`); await run('job', true); await page.waitForTimeout(700);
    await w.go('portfolio'); const text = await page.innerText('main'); assert.match(text, /A script that drafts answers/); assert.ok(!/A script that asks a model/.test(text), 'a script with a key in it was kept'); assert.ok(!text.includes('sk-a1')); await w.calm(); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('a page that comes without Python: added once, kept, and taken away again', { skip, timeout: 60000 }, async (t) => {
  const file = new URL('../../app/vendor/' + PARCEL, import.meta.url).pathname; if (!existsSync(file)) return t.skip('npm run setup has not been run');
  let first; for (const l of LESSONS) { const lab = (await import(`../../app/content/lessons/${l.id}.js`)).default.body.find((b) => b.type === 'lab' && !b.script); if (lab) { first = { lesson: l.id, ...lab }; break; } }
  const { id, docs } = begun(), w = await open(docs, { size: [390, 844], python: false }), { page } = w, box = page.locator('.addpython');
  try {
    await w.go('lesson-' + first.lesson); await box.waitFor(); assert.equal(await box.locator('a').getAttribute('href'), SOURCE); await w.calm();
    await box.locator('input').setInputFiles({ name: 'other.txt', mimeType: 'text/plain', buffer: Buffer.from('Hello') }); await box.locator('.say.bad').waitFor(); assert.match(await box.innerText(), /another file/);
    await w.go(`client-${id}-build`); await box.waitFor(); await page.click('#run'); await w.calm(); await box.waitFor(); assert.equal(await box.count(), 1); await box.locator('input').setInputFiles(file); await page.waitForFunction(() => document.querySelector('#results .big, #results .say.bad'), null, { timeout: 40000 }); assert.equal(await box.count(), 0);
    await w.go('lesson-' + first.lesson); await page.reload(); await page.waitForSelector('main h1'); await page.locator(`#x-${first.id} textarea`).fill(first.solution); await page.click(`#${first.id}-run`); await page.locator(`#x-${first.id} .tag.good`).waitFor({ timeout: 30000 });
    await w.go('help'); await page.click('#drop-python'); await page.click('dialog[open] .row button:not(.second)'); await page.locator('#help-python .addpython').waitFor(); await w.go('lesson-' + first.lesson); await box.waitFor(); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});
test('an old address leads somewhere, and says what is missing', { skip, timeout: 60000 }, async () => {
  const w = await open({}, { size: [360, 740] }); try {
    for (const [hash, says] of [['client-gone', 'This client is not here'], ['client-gone-people', 'This client is not here'], ['real-gone', 'This project is not here'], ['case-gone', 'Nothing to show here yet'], ['lesson-gone', 'Your route'], ['nowhere', 'Learn to fix']]) {
      await w.go(hash); await w.calm(); const main = w.page.locator('main'); assert.match(await main.locator('h1').first().innerText(), new RegExp(says), hash);
      const way = main.locator('a[href^="#"]').first(); assert.ok(await way.isVisible(), `${hash}: no way on`); assert.deepEqual(w.wrong.splice(0), [], hash);
    }
  } finally { await w.close(); }
});

test('a copy of the progress can be saved, loaded and deleted', { skip, timeout: 60000 }, async () => {
  const { id, docs } = begun(), w = await open(docs), { page } = w, yes = () => page.click('dialog[open] .row button:not(.second)'), ids = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('academy:')).sort());
  try {
    await w.go('help'); await page.check('#set-theme-dark'); await page.reload(); await page.waitForSelector('#set-theme-dark'); assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    const had = await ids(), [file] = await Promise.all([page.waitForEvent('download'), page.click('#save-copy')]), text = readFileSync(await file.path(), 'utf8'), bytes = (name, x) => ({ name, mimeType: 'application/json', buffer: Buffer.from(x) });
    await page.click('summary:has-text("Delete things")'); await page.click('#delete-everything'); await page.waitForSelector('dialog[open]'); await yes(); await page.waitForTimeout(500); assert.ok(!(await ids()).includes('academy:eng-' + id));
    await w.go('help'); await page.setInputFiles('#load-copy', bytes('copy.json', text)); await page.waitForSelector('dialog[open]'); await yes(); await page.waitForTimeout(600); assert.deepEqual(await ids(), had);
    await w.go('help'); await page.setInputFiles('#load-copy', bytes('wrong.json', 'not a copy')); await page.waitForSelector('dialog[open]'); await yes(); await page.waitForTimeout(300); assert.equal(await page.locator('dialog[open]').count(), 1, 'a damaged file has to be named'); await page.click('dialog[open] button:has-text("Close")'); assert.deepEqual(await ids(), had); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});
