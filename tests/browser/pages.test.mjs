// Every page at the size of a phone, a tablet and a desk, by day and by night. And the parts that only a person's work brings to life.
import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ITEMS } from '../../app/content/lessons/index.js';
import { investigate, negotiate, offer } from '../play.mjs';
import { clients, clone } from '../helpers.mjs';
import { open, skip, start, stop } from './window.mjs';

before(start); after(stop);
const LESSONS = ITEMS.filter((i) => i.kind === 'lesson');
const begun = () => { const c = clients[1], g = investigate(clone(c)); negotiate(g, offer(g)); g.eng.stage = 'build'; return { id: c.id, docs: { ['eng-' + c.id]: g.eng } }; };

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
      assert.ok(n >= 24, `${n} programs`); assert.deepEqual(w.wrong, []);
    } finally { await w.close(); }
  });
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
