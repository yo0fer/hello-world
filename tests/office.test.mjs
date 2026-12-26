// The practice office for Google Apps Script: it behaves like the real services where it matters, explains mistakes, and lets every good script pass.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { explain, newOffice, open, tryScript } from '../app/js/engine/office.js';
import lesson from '../app/content/lessons/where-it-runs.js';

const lab = (id) => lesson.body.find((b) => b.id === id), evening = lab('evening'), job = lab('job');
const run = (source, office = newOffice({ sheets: { A: [['Name', 'Age'], ['Ana', 30]] } })) => { const got = open(`function go() {\n${source}\n}`, office, ['go']); if (got.error) return got; try { return { value: got.does.go(), state: office.state }; } catch (e) { return { error: explain(e, `function go() {\n${source}\n}`) }; } };
const failing = (source, x = evening) => { const r = tryScript(source, x); return r.error ? ['error'] : r.results.filter((c) => !c.ok).map((c) => c.name); };

describe('the stand-ins', () => {
  test('a sheet counts from 1, and gives away copies', () => {
    assert.equal(run("return SpreadsheetApp.getActiveSpreadsheet().getSheetByName('A').getRange(2, 1).getValue()").value, 'Ana');
    assert.match(run("SpreadsheetApp.getActiveSpreadsheet().getSheetByName('A').getRange(0, 1)").error.message, /count from 1/);
    const { state, value } = run("const s = SpreadsheetApp.getActive().getSheetByName('A'), v = s.getDataRange().getValues(); v[1][0] = 'Bob'; s.getRange(4, 3).setValue('x'); s.appendRow(['Cy', 9]); return [v[1][0], s.getLastRow(), s.getLastColumn(), s.getDataRange().getValues()[2]]");
    assert.deepEqual(value, ['Bob', 5, 3, ['', '', '']]); assert.equal(state.sheets.A[1][0], 'Ana', 'changing the copy changes nothing in the sheet');
    assert.match(run("SpreadsheetApp.getActive().getSheetByName('A').getRange(1, 1, 2, 2).setValues([[1, 2]])").error.message, /2 rows with 2 values/);
  });
  test('mail: a wrong address is refused, a draft is not an email', () => {
    const { state } = run("GmailApp.createDraft('a@b.example', 'Hi', 'Text'); MailApp.sendEmail({ to: 'c@d.example', subject: 'S', body: 'B' }); GmailApp.createDraft('', 'No address', 'is allowed')");
    assert.equal(state.drafts.length, 2); assert.equal(state.sent.length, 1); assert.match(run("GmailApp.createDraft('dana@@mail', 'Hi', 'Text')").error.message, /does not accept/); assert.match(run("GmailApp.sendEmail('', 'Hi', 'Text')").error.message, /no recipient/);
  });
  test('the internet: a refusal stops the script, unless it asked to look at the answer itself', () => {
    const office = () => newOffice({ web: () => ({ code: 503, body: 'busy' }) });
    assert.match(run("UrlFetchApp.fetch('https://a.example/x')", office()).error.message, /https:\/\/a\.example returned code 503/); assert.equal(run("return UrlFetchApp.fetch('https://a.example/x', { muteHttpExceptions: true }).getResponseCode()", office()).value, 503);
  });
  test('what is not there says so', () => {
    assert.match(run('SpreadsheetApp.openById("x")').error.message, /SpreadsheetApp\.openById is not part of this practice office.*getActiveSpreadsheet/); assert.equal(run("return SpreadsheetApp.getActive().getSheetByName('Nope')").value, null);
    assert.doesNotThrow(() => run('console.log(SpreadsheetApp.getActive(), [1, null], new Date(0), undefined)'));
  });
});

describe('mistakes are explained', () => {
  const at = (source) => { const e = tryScript(source, { wanted: ['go'], checks: [{ name: 'runs', run: (start) => { start().does.go(); return ''; } }] }); return e.error ?? e.results[0]; };
  test('a bracket that never closes', () => { const e = at('function go() {\n  if (true) {\n    console.log("a");\n}'); assert.equal(e.type, 'SyntaxError'); assert.match(e.hint, /never closed/); });
  test('a slip in the middle is found on its line', () => { const e = at('function go() {\n  const a = 1;\n  const b = = 2;\n  return a;\n}'); assert.equal(e.line, 3); assert.equal(e.code, 'const b = = 2;'); assert.match(e.hint, /this line/); });
  test('the same name twice', () => { const e = at('function go() {\n  const a = 1;\n  const a = 2;\n}'); assert.equal(e.line, 3); assert.match(e.hint, /twice/); });
  test('a sheet with another name', () => assert.match(at("function go() {\n  const s = SpreadsheetApp.getActive().getSheetByName('Requests');\n  s.getDataRange();\n}").message, /on line 3: .*another name/));
  test('a word that was never introduced', () => assert.match(at('function go() {\n  return prise;\n}').message, /on line 2: prise is not defined\. .*spelled the same/));
  test('another name for the function', () => assert.match(at('function start() {}').message, /no function called go/));
  test('the same stop is told once', () => { const r = tryScript(evening.starter, evening); assert.match(r.results[0].message, /line 15: .*String\(value\)/); assert.equal(r.results[1].message, 'It stopped at the same place.'); assert.equal(r.line, 15); });
});

describe('the evening mail', () => {
  const change = (a, b, source = evening.solution) => { assert.ok(source.includes(a), a); return source.replace(a, b); };
  test('other good ways pass as well', () => {
    assert.deepEqual(failing(`var COLUMN = 5;
function draftAnswers() {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(500); } catch (e) { Logger.log('busy'); return; }
  var ss = SpreadsheetApp.getActive(), sheet = ss.getSheetByName('Requests'), list = ss.getSheetByName('Prices').getDataRange().getValues();
  sheet.getDataRange().getValues().forEach(function (row, index) {
    if (index === 0 || row[4] !== '') { return; }
    var cell = sheet.getRange(index + 1, COLUMN);
    if (!String(row[2]).includes('@')) { cell.setValue('No email'); return; }
    try {
      var words = String(row[3]).toLowerCase(), line = 'Abe will have a look.';
      for (var p = 1; p < list.length; p++) { if (words.indexOf(list[p][0]) >= 0) { line = list[p][1] + ' costs $' + list[p][2]; } }
      GmailApp.createDraft(row[2], 'Your bike', 'Hello ' + row[1] + ', ' + line);
      cell.setValue('drafted');
    } catch (problem) { cell.setValue('Look at this: ' + problem.message); }
  });
  SpreadsheetApp.flush(); lock.releaseLock();
}`), []);
  });
  test('each fault is caught by the check that is about it', () => {
    assert.deepEqual(failing(change('getRange(i + 1, STATUS)', 'getRange(i, STATUS)')).includes('Writes into the right row what it has done'), true);
    assert.deepEqual(failing(change("  if (!lock.tryLock(1000)) return;   // another run is already at it\n", '')), ['Two runs at the same moment: the second one stays out']);
    assert.deepEqual(failing(change('GmailApp.createDraft', 'GmailApp.sendEmail')).includes('Every new request gets a draft with the right price, and nothing is sent'), true);
    assert.deepEqual(failing(change("note('look at this');", '')), ['One bad row does not stop the others']);
    assert.deepEqual(failing(change("if (!email) { note('no email'); continue; }", '')), ['No email address: no draft, and the sheet says so']);
    assert.deepEqual(failing(change('$${hit[2]}', '$48')), ['Nell can change a price without you']);
    assert.ok(failing(change("note('drafted');", '')).includes('Run it twice, and there is still one draft for each'));
    assert.deepEqual(failing(change('if (status) continue;', 'if (status === "done") continue;')).slice(0, 1), ['Leaves a finished request alone']);
  });
});

describe('asking a model', () => {
  const change = (a, b) => { assert.ok(job.solution.includes(a), a); return failing(job.solution.replace(a, b), job); };
  test('each fault is caught by the check that is about it', () => {
    assert.deepEqual(change('  if (!key) return null;\n', ''), ['Without a key, it asks nobody']);
    assert.deepEqual(change('return jobs.includes(text) ? text : null;', 'return text;'), ['An answer that is not on the list counts as none']);
    assert.deepEqual(change('data.output.find((part) => part.type === \'message\')', 'data.output[1]'), ['Finds the message wherever it is in the answer']);
    assert.deepEqual(change('    muteHttpExceptions: true,   // let me look at the answer, do not stop\n', ''), ['OpenAI is busy: Abe has a look']);
    assert.deepEqual(change('input: String(problem),', 'input: "see above",').slice(0, 1), ['Keeps what the customer wrote apart from your instructions']);
    assert.ok(change('`Bearer ${key}`', "'Bearer abc'").includes('Finds the job, with the key from the script’s properties'));
  });
});
