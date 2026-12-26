// The pages as the lab serves them: a program as a file and back, exercises that arrive, and what the portfolio makes of them.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { solution } from '../../app/js/engine/proposal.js';
import { investigate, negotiate, offer } from '../play.mjs';
import { clients, clone } from '../helpers.mjs';
import { dir, lab, open, settings, skip, start, stop } from './window.mjs';

before(start); after(stop);
const ANSWER = readFileSync(new URL('../../lab/python/answers/mcp_server.py', import.meta.url), 'utf8');

test('a program goes into a file and comes back, and nothing newer is lost', { skip, timeout: 60000 }, async () => {
  const client = clients.find((c) => c.truths.some((t) => solution([t.solution].flat()[0])?.build)), g = investigate(clone(client), client.truths.find((t) => solution([t.solution].flat()[0])?.build).id); negotiate(g, offer(g)); g.eng.stage = 'build';
  const w = await open({ ['eng-' + client.id]: g.eng }, { desk: true }), { page } = w, own = page.locator('#own-editor'), back = async () => { await page.evaluate(() => dispatchEvent(new Event('focus'))); await page.waitForTimeout(500); }, code = () => page.inputValue('#code');
  try {
    await w.go(`client-${client.id}-build`); await page.click('#to-file'); await page.waitForTimeout(400); const folder = join(dir, 'programs'), files = readdirSync(folder); assert.equal(files.length, 1); const file = join(folder, files[0]);
    assert.equal(readFileSync(file, 'utf8'), await code()); assert.match(await own.innerText(), /same program/); assert.match(await own.innerText(), /run\.py/);
    writeFileSync(file, readFileSync(file, 'utf8') + '\n# changed in my own editor\n'); await back(); assert.match(await own.innerText(), /changed the file/); await page.click('#from-file'); await page.waitForTimeout(400); assert.ok((await code()).endsWith('# changed in my own editor\n')); assert.equal(await page.locator('dialog').count(), 0);
    await page.fill('#code', 'async def handle(msg, shop, ai):\n    pass\n'); await back(); assert.match(await own.innerText(), /changed the program on this page/);
    writeFileSync(file, '# another one\n'); await back(); assert.match(await own.innerText(), /both changed/); await page.click('#to-file'); await page.waitForSelector('dialog[open]'); await page.click('dialog button.second:has-text("Cancel")'); assert.equal(readFileSync(file, 'utf8'), '# another one\n'); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});

test('an exercise that was passed arrives on the page, in the skills and in the portfolio', { skip, timeout: 60000 }, async () => {
  const w = await open({}, { desk: true }), { page } = w, report = (exercise, source) => fetch(`${lab.url}/v1/exercises`, { method: 'POST', headers: { authorization: `Bearer ${settings.key}`, 'content-type': 'application/json' }, body: JSON.stringify({ exercise, passed: true, checks: 9, source }) });
  try {
    await w.go('home'); await report('mcp', ANSWER); await report('api', 'KEY = "sk-abcdefghijklmnopqrstuvwxyz"\n'); await page.evaluate(() => dispatchEvent(new Event('focus'))); await page.waitForTimeout(600); assert.match(await page.locator('.toast').innerText(), /passed an exercise/);
    const { entries } = await w.kept('profile'); assert.ok(entries.length && entries.every((e) => !e.real), 'practice counts, but as practice');
    await w.go('help'); assert.equal(await page.locator('#help-lab summary').filter({ hasText: 'Passed on' }).count(), 2);
    await w.go('portfolio'); const bench = page.locator('section', { has: page.locator('h2', { hasText: 'Programs on your own computer' }) }); for (const i of [0, 1]) await bench.locator('summary').nth(i).click(); assert.match(await bench.innerText(), /key in this program/); await w.calm();
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#save-portfolio')]), html = readFileSync(await file.path(), 'utf8'); assert.ok(html.includes('MCPServer')); assert.ok(!html.includes('sk-abcdef'), 'a key was sent along'); assert.match(html, /Simulated/); assert.deepEqual(w.wrong, []);
  } finally { await w.close(); }
});
