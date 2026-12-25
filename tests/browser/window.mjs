// A real browser with the academy in it, for the tests in this folder.
// SHOTS=<folder> npm run browser also keeps a picture of every page on the way.
// Needs Playwright: npm install --no-save playwright && npx playwright install chromium. Without it, these tests are skipped.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startLab } from '../../lab/server.mjs';
import { readSettings } from '../../lab/settings.mjs';
import { openMemory } from '../../lab/clients.mjs';

const playwright = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return null; } })();
export const skip = playwright ? false : 'Playwright is not installed';
export let browser, lab, dir, settings;
/** Starts a lab of its own, with settings, data and programs in a folder that is gone afterwards. */
export async function start() {
  if (skip) return; dir = mkdtempSync(join(tmpdir(), 'academy-')); settings = { ...readSettings({ file: join(dir, 'env'), env: {} }), port: 0 };
  lab = await startLab({ settings, memory: openMemory({ data: join(dir, 'data'), programs: join(dir, 'programs') }) }); browser = await playwright.chromium.launch();
}
export async function stop() { await browser?.close(); await lab?.close(); if (dir) rmSync(dir, { recursive: true, force: true }); }

let pictures = 0;
const ODD = /undefined|\bNaN\b|\[object|%%/;
/** A window of its own. desk false: as the hosted page shows the academy, without the lab's own functions. python false: as a page that comes without Python. docs: progress to begin with. */
export async function open(docs = {}, { size = [1280, 900], scheme = 'light', desk = false, python = true } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: size[0] < 800, colorScheme: scheme, acceptDownloads: true, storageState: { cookies: [], origins: [{ origin: lab.url, localStorage: Object.entries(docs).map(([k, v]) => ({ name: 'academy:' + k, value: JSON.stringify(v) })) }] } }), page = await context.newPage(), wrong = []; page.setDefaultTimeout(15000);
  if (!desk) await page.route('**/api/**', (r) => r.fulfill({ status: 404, body: '' }));
  if (!python) await context.route('**/vendor/**', (r) => r.fulfill({ status: 404, body: '' }));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/404|favicon/.test(m.text()) && wrong.push(m.text().slice(0, 300))); page.on('pageerror', (e) => wrong.push(e.message));
  const kept = (id) => page.evaluate((k) => JSON.parse(localStorage.getItem('academy:' + k)), id);
  const put = async (id, doc) => { await page.evaluate(([k, d]) => window.academy.store.put(k, d), [id, doc]); await page.reload(); await page.waitForSelector('main h1'); };
  /** Waits until the page has drawn everything it was asked to. Otherwise a fast test types into a field that is about to be replaced. */
  const drawn = async () => { await page.evaluate(() => new Promise((f) => setTimeout(f))); await page.waitForFunction(() => window.academy?.shown && academy.shown === academy.turn, null); };
  /** Everything on the page is meant for people, and it fits the screen. Returns the text. */
  const calm = async () => { await drawn(); await page.waitForTimeout(60); const text = await page.locator('main').innerText(); assert.ok(!ODD.test(text), `${page.url().split('#')[1]}: something that is not meant for people: ${text.match(new RegExp(`.{0,60}(${ODD.source}).{0,40}`))?.[0]}`); const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 0, `${page.url().split('#')[1]} is ${over} pixels wider than ${size[0]}`); if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `${String(++pictures).padStart(4, '0')}-${page.url().split('#')[1]}-${size[0]}.png`), fullPage: true }); return text; };
  const go = async (hash) => { await page.goto(`${lab.url}/#${hash}`); await page.waitForSelector('main h1'); await page.waitForFunction((h) => location.hash === '#' + h, hash); return calm(); };
  return { page, wrong, kept, put, go, calm, drawn, close: () => context.close() };
}
