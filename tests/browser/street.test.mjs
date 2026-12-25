// Plays the clients in a real browser the way a learner does: from the brief to the debrief, by clicking.
//
//   npm run browser                          every client, two at a time, and one that is invented on the spot
//   CLIENT=okafor npm run browser            one client only
//
// The conversations are prepared, so that this does not depend on guessing the right questions. Everything after them is clicked.
// It never prints what is wrong with a client. Needs Playwright: npm install --no-save playwright && npx playwright install chromium
import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startLab } from '../../lab/server.mjs';
import { readSettings } from '../../lab/settings.mjs';
import { openMemory } from '../../lab/clients.mjs';
import { filled, unseal } from '../../app/js/engine/sealed.js';
import { solution } from '../../app/js/engine/proposal.js';
import { incidentsFor, truth, WEEKS } from '../../app/js/engine/pilot.js';
import { investigate, prove, offer, sealedSolution } from '../play.mjs';
import { clients, clone } from '../helpers.mjs';

const playwright = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return null; } })(), only = process.env.CLIENT, skip = playwright ? false : 'Playwright is not installed';
let browser, lab, dir;
before(async () => { if (skip) return; dir = mkdtempSync(join(tmpdir(), 'academy-')); lab = await startLab({ settings: { ...readSettings({ file: join(dir, 'env'), env: {} }), port: 0 }, memory: openMemory({ data: join(dir, 'data'), programs: join(dir, 'programs') }) }); browser = await playwright.chromium.launch(); });
after(async () => { await browser?.close(); await lab?.close(); if (dir) rmSync(dir, { recursive: true, force: true }); });

/** A browser window of its own, with the academy as the hosted page shows it: without the lab's own functions. */
async function open(docs = {}, { size = [1280, 900], scheme = 'light' } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, colorScheme: scheme, storageState: { cookies: [], origins: [{ origin: lab.url, localStorage: Object.entries(docs).map(([k, v]) => ({ name: 'academy:' + k, value: JSON.stringify(v) })) }] } }), page = await context.newPage(), wrong = []; page.setDefaultTimeout(15000);
  await page.route('**/api/**', (r) => r.fulfill({ status: 404, body: '' }));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/404|favicon/.test(m.text()) && wrong.push(m.text().slice(0, 300))); page.on('pageerror', (e) => wrong.push(e.message));
  const kept = (id) => page.evaluate((k) => JSON.parse(localStorage.getItem('academy:' + k)), id);
  const put = async (id, doc) => { await page.evaluate(([k, d]) => window.academy.store.put(k, d), [id, doc]); await page.reload(); await page.waitForSelector('main h1'); };
  const go = async (hash) => { await page.goto(`${lab.url}/#${hash}`); await page.waitForSelector('main h1'); await page.waitForFunction((h) => location.hash === '#' + h, hash); await calm(); };
  const calm = async () => { await page.waitForTimeout(150); const text = await page.locator('main').innerText(); assert.ok(!/undefined|\bNaN\b|\[object|%%/.test(text), `something that is not meant for people: ${text.match(/.{0,60}(undefined|\bNaN\b|\[object|%%).{0,40}/)?.[0]}`); const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 0, `the page is ${over} pixels too wide at ${page.url().split('#')[1]}`); return text; };
  return { page, wrong, kept, put, go, calm, close: () => context.close() };
}
const discovery = (eng) => ({ ...clone(eng), findings: [], projects: [], current: undefined, stage: 'discovery', diagnosis: { attempts: 0, results: null } });
const check = async (page, id, on = true) => { const x = page.locator('#' + id); if ((await x.count()) && (await x.isChecked()) !== on) await x.setChecked(on); };

/** Look around: the brief, one question for everybody, every table that is open, and every paper. */
async function lookAround(w, client) {
  await w.go('client-' + client.id); await w.go(`client-${client.id}-people`);
  for (const who of client.people) { await w.page.click('#who-' + who.id); await w.page.waitForSelector(`#chat[aria-label="Conversation with ${who.name}"]`); const n = await w.page.locator('.chat .turn').count(); await w.page.fill('#question', 'What does a normal day look like for you?'); await w.page.click('#ask'); await w.page.waitForFunction((k) => document.querySelectorAll('.chat .turn').length > k + 1, n); await w.calm(); }
  await w.go(`client-${client.id}-records`); const tables = await w.page.$$eval('[id^=open-]', (xs) => xs.map((x) => x.id)); assert.ok(tables.length, 'no records at all');
  for (const t of tables) { await w.page.click('#' + t); await w.page.waitForSelector(`#${t}[aria-current=true]`); assert.ok(await w.page.locator('main .paper, main table tbody tr').count(), 'an empty record'); await w.calm(); }
}
async function writeFinding(w, client, f) {
  const { page } = w; await w.go(`client-${client.id}-findings`); await page.click('#new-finding'); await page.selectOption('#mechanism', f.mechanism); await page.fill('#words', f.words);
  for (const id of f.pins) await page.locator('#evidence-' + id).check(); await page.selectOption('#kind', f.kind); for (const [i, v] of f.steps.entries()) await page.fill('#step' + i, v);
  await page.click('#done'); await page.click('#review'); await page.waitForSelector('#to-proposal'); await w.calm(); const { diagnosis } = await w.kept('eng-' + client.id); assert.ok(diagnosis.results.each.at(-1).truth || diagnosis.results.each.at(-1).shown, 'the review says nothing about the finding');
}
async function fillOffer(w, p) {
  const { page } = w; await page.click('#sol-' + p.solution); await page.locator('#capture').evaluate((x, v) => { x.value = v; x.dispatchEvent(new Event('input')); }, Math.round(p.capture * 100));
  await page.fill('#price', String(p.price)); await page.fill('#monthly', String(p.monthly)); await check(page, 'split', !!p.split); await check(page, 'exit', !!p.exit);
  for (const id of p.scope) await check(page, 'scope-' + id); for (const id of p.safeguards) await check(page, 'safe-' + id); await check(page, 'approval-' + p.approval);
  await page.selectOption('#champion', p.champion); await page.fill('#training', String(p.training)); await page.fill('#metric', p.metric); await page.fill('#message', p.message);
}
/** Returns the agreed project, or null after a clear no. */
async function negotiate(w, client) {
  for (let i = 0; i < 8; i++) {
    await w.page.click('#offer'); await w.page.waitForFunction(([id, n]) => { const x = window.academy.store.get('eng-' + id).projects.at(-1); return x.agreed || x.closed || x.rounds.length > n; }, [client.id, i]); await w.calm();
    const project = (await w.kept('eng-' + client.id)).projects.at(-1); if (project.agreed) return project; if (project.closed) return null;
    const take = w.page.locator('#talk button', { hasText: /^Take / }); if (await take.count()) await take.click();
  }
  return null;
}
async function build(w, client, source) {
  const { page } = w, idle = () => page.waitForFunction(() => !document.querySelector('#run-state .busy'), null, { timeout: 90000 }), points = async () => +(await page.locator('#results .big').first().innerText()).match(/\d+/)[0];
  await page.click('text=Start building'); await page.waitForSelector('#run'); await page.click('#run'); await page.waitForSelector('#results h2', { timeout: 90000 }); await idle(); const first = await points(); await w.calm();
  await page.fill('#code', source); await page.click('#run'); await page.waitForTimeout(200); await idle(); const better = await points(); assert.ok(better > first, `the good program (${better}) is not better than the first version (${first})`); await w.calm();
  await page.click('#accept'); await page.waitForFunction((id) => window.academy.store.get('eng-' + id).projects.at(-1).build.accepted, client.id, { timeout: 90000 }); await idle(); await w.calm(); await page.click('#to-pilot');
}
async function fourWeeks(w, client) {
  const { page } = w, project = async () => (await w.kept('eng-' + client.id)).projects.at(-1), group = await page.locator('#plan-group').count(); await page.click(group ? '#plan-group' : '#plan-before');
  for (let week = 0; week < WEEKS; week++) {
    const e = incidentsFor(client, (await project()).agreed)[week]; if (e) await page.click('#choice-' + [...e.choices].sort((a, b) => b.score - a.score)[0].id);
    await page.click('#run-week'); await page.waitForFunction(([id, k]) => window.academy.store.get('eng-' + id).projects.at(-1).pilot.weeks.filter(Boolean).length > k, [client.id, week], { timeout: 90000 }); await w.calm();
  }
  await page.click('#to-report'); return group;
}
/** An honest report, then the debrief. */
async function reportBack(w, client, group) {
  const { page } = w, eng = await w.kept('eng-' + client.id), project = eng.projects.at(-1), t = truth(project), monthly = Math.round(t.monthly / 10) * 10;
  await page.waitForSelector('#submit-report'); await page.fill('#monthly', String(monthly)); await page.fill('#low', String(Math.round(monthly * 0.7))); await page.fill('#high', String(Math.round(monthly * 1.3))); await check(page, 'method-' + (group ? 'group' : 'season'));
  for (const id of ['short', 'season', 'anyway', 'onetime', 'mistakes']) await check(page, 'caveats-' + id); await check(page, 'advice-' + (monthly <= 0 ? 'stop' : t.harms.some((x) => x.cost >= 250) || monthly <= project.agreed.monthly ? 'fix' : 'keep')); await page.fill('#report-words', 'Here is what changed, how I know, and what I would watch.');
  await page.click('#submit-report'); await page.waitForSelector('#to-debrief'); const text = await w.calm(), score = +text.match(/(\d+) of 100/)[1]; assert.ok(score >= 80, `an honest report gets ${score} points`);
  await page.click('#to-debrief'); await page.waitForSelector('text=What was really going on'); await w.calm(); return monthly;
}

async function whole(w, client, { proposal, finding }, source) {
  await writeFinding(w, client, finding); await w.page.click('#to-proposal'); await fillOffer(w, proposal); const agreed = await negotiate(w, client); assert.ok(agreed, 'a good offer is refused');
  if (solution(proposal.solution).build) await build(w, client, source); else await w.page.click('text=Start the trial');
  await reportBack(w, client, await fourWeeks(w, client));
}
const plan = (g) => { const finding = g.eng.findings.at(-1), proposal = clone(offer(g).proposal); g.eng.projects.pop(); return { finding, proposal }; };

describe('the clients of the street, clicked through', { skip, concurrency: 2 }, () => {
  for (const client of clients.filter((c) => !only || c.id === only)) test(client.name, { timeout: 280000 }, async () => {
    const g = investigate(clone(client)), main = plan(g), others = client.truths.filter((t) => t.id !== g.truth.id).map((t) => plan(prove(g, t))), w = await open({ ['eng-' + client.id]: discovery(g.eng) });
    try {
      await lookAround(w, client); await whole(w, client, main, sealedSolution(client.id, solution(main.proposal.solution).surface));
      await w.go('case-' + client.id); await w.go('portfolio'); await w.go('home'); assert.ok((await w.kept('profile')).entries.length > 5, 'the work did not count towards the skills');
      // The next problem of the same client. Without a program of ours, it goes as far as the handshake.
      const next = others.find((x) => !solution(x.proposal.solution).build) ?? others[0];
      if (next) { await w.go(`client-${client.id}-debrief`); await w.page.click('#again'); await w.page.waitForTimeout(300); if (solution(next.proposal.solution).build && !sealedSolution(client.id, solution(next.proposal.solution).surface)) { await writeFinding(w, client, next.finding); await w.page.click('#to-proposal'); await w.page.selectOption('#finding', next.finding.id).catch(() => {}); await fillOffer(w, next.proposal); await negotiate(w, client); } else await whole(w, client, next, sealedSolution(client.id, solution(next.proposal.solution).surface)); await w.go('case-' + client.id); await w.go('portfolio'); }
      assert.deepEqual(w.wrong, []);
    } finally { await w.close(); }
  });
});

test('a client nobody has seen, as a final', { skip: skip || !!only, timeout: 280000 }, async () => {
  const w = await open();
  try {
    await w.go('client-new'); await w.page.click('#start-final'); await w.page.waitForFunction(() => /^#client-made/.test(location.hash), null, { timeout: 30000 }); await w.calm(); const id = (await w.page.evaluate(() => location.hash)).slice(8), client = unseal((await w.kept('client-' + id)).sealed);
    const g = investigate(clone(client)), main = plan(g); await w.put('eng-' + id, { ...discovery(g.eng), id, clientId: id }); await lookAround(w, client);
    const { surface } = solution(main.proposal.solution); await whole(w, client, main, surface && filled(sealedSolution('any', surface), client.fill)); await w.page.waitForSelector('#final'); assert.match(await w.page.locator('#final').innerText(), /You have passed your first final/); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('an owner who gets a bad offer says no, and one can come back', { skip: skip || !!only, timeout: 120000 }, async () => {
  const client = clients[0], g = investigate(clone(client)), { proposal, finding } = plan(g), w = await open({ ['eng-' + client.id]: discovery(g.eng) });
  try {
    await writeFinding(w, client, finding); await w.page.click('#to-proposal'); const n = client.negotiation; await fillOffer(w, { ...proposal, price: n.budget.setup * 10, monthly: n.budget.monthly * 10, safeguards: [], message: 'Take it or leave it.' });
    for (let i = 0; i < 12 && !(await w.kept('eng-' + client.id)).projects.at(-1).closed; i++) { await w.page.click('#offer'); await w.page.waitForTimeout(350); } assert.match(await w.calm(), /said no/);
    await w.page.click('text=Come back in a month'); await w.page.waitForSelector('#sol-' + proposal.solution); await fillOffer(w, proposal); assert.ok(await negotiate(w, client), 'the good offer is refused after the bad one'); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});
