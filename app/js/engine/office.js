// A practice office: stand-ins for the few services of Google Apps Script that a small team's automation needs.
// The same script runs in here and in a real Google account. Names and arguments follow Google's own type definitions.
const deep = (x) => (x instanceof Date ? new Date(x) : Array.isArray(x) ? x.map(deep) : x);

/** Only what is listed exists. Anything else says so, instead of quietly being undefined. */
const service = (name, methods) => new Proxy(methods, { get(o, k) {
  if (typeof k === 'symbol' || k in o) return o[k];
  if (['then', 'toJSON', 'nodeType', '$$typeof'].includes(k)) return undefined;
  throw new Error(`${name}.${k} is not part of this practice office. In here, ${name} has: ${Object.keys(o).join(', ')}.`);
} });

const ADDRESS = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;

function sheet(name, grid) {
  const width = () => Math.max(1, ...grid.map((r) => r.length)), cell = (r, c) => grid[r]?.[c] ?? '';
  const put = (r, c, v) => { while (grid.length <= r) grid.push([]); while (grid[r].length < c) grid[r].push(''); grid[r][c] = v ?? ''; };
  const range = (row, col, rows = 1, cols = 1) => {
    if (typeof row === 'string') throw new Error('In this practice office, getRange takes numbers: the row, then the column. Both count from 1.');
    for (const [n, what] of [[row, 'row'], [col, 'column'], [rows, 'number of rows'], [cols, 'number of columns']]) if (!(Number.isInteger(n) && n >= 1)) throw new Error(`getRange was given ${n} as the ${what}. In a spreadsheet, rows and columns count from 1.`);
    const all = () => Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => deep(cell(row - 1 + i, col - 1 + j)))), self = service('Range', {
      getValues: all, getValue: () => all()[0][0], getRow: () => row, getColumn: () => col, getNumRows: () => rows, getNumColumns: () => cols,
      setValue(v) { for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) put(row - 1 + i, col - 1 + j, v); return self; },
      setValues(v) { if (!Array.isArray(v) || v.length !== rows || v.some((r) => !Array.isArray(r) || r.length !== cols)) throw new Error(`setValues needs ${rows} rows with ${cols} values each.`); v.forEach((r, i) => r.forEach((x, j) => put(row - 1 + i, col - 1 + j, x))); return self; },
    });
    return self;
  };
  return service('Sheet', { getName: () => name, getRange: range, getDataRange: () => range(1, 1, Math.max(1, grid.length), width()), getLastRow: () => grid.length, getLastColumn: width, appendRow(r) { grid.push(deep(r)); } });
}

/**
 * sheets: { name: rows }, with the headings as the first row. props: script properties. busy: another run holds the lock.
 * web: (url, options) => { code, body } answers what the script asks of the internet. refuse: addresses that Gmail will not take.
 */
export function newOffice({ sheets = {}, props = {}, busy = false, web = null, refuse = [] } = {}) {
  const books = Object.fromEntries(Object.entries(sheets).map(([k, v]) => [k, deep(v)])), state = { sheets: books, props: { ...props }, drafts: [], sent: [], asked: [], printed: [], locked: 0 };
  const made = Object.fromEntries(Object.entries(books).map(([k, v]) => [k, sheet(k, v)]));
  const book = service('Spreadsheet', { getSheetByName: (n) => made[n] ?? null, getSheets: () => Object.values(made), getName: () => 'Pedal & Post' });
  const check = (to) => { for (const one of String(to ?? '').split(',').map((x) => x.trim()).filter(Boolean)) if (!ADDRESS.test(one) || refuse.includes(one)) throw new Error(`Gmail does not accept this address: ${one}`); };
  const text = (v, what) => { if (v == null) throw new Error(`The ${what} is missing.`); return String(v); };
  const draft = (to, subject, body, options = {}) => { check(to); state.drafts.push({ to: String(to ?? ''), subject: text(subject, 'subject'), body: text(body, 'body'), ...options }); return service('GmailDraft', { getId: () => 'draft-' + state.drafts.length }); };
  const send = (to, subject, body, options = {}) => { const m = to && typeof to === 'object' ? to : { to, subject, body, ...options }; check(m.to); if (!m.to) throw new Error('Failed to send email: no recipient'); state.sent.push({ ...m }); };
  const print = (...a) => { state.printed.push(a.map((v) => (typeof v === 'string' ? v : v instanceof Date ? v.toISOString() : JSON.stringify(v) ?? String(v))).join(' ')); };
  const lock = service('Lock', { tryLock: () => { if (busy) return false; state.locked++; return true; }, waitLock: () => { if (busy) throw new Error('Lock timeout: another process was holding the lock for too long.'); state.locked++; }, releaseLock: () => {}, hasLock: () => state.locked > 0 });
  const held = service('Properties', { getProperty: (k) => state.props[k] ?? null, setProperty: (k, v) => { state.props[k] = String(v); }, deleteProperty: (k) => { delete state.props[k]; }, getProperties: () => ({ ...state.props }) });
  const fetch = (url, options = {}) => {
    state.asked.push({ url, options }); const { code = 200, body = '' } = web ? web(url, options) : { code: 404, body: 'There is no internet in this practice office.' }, content = typeof body === 'string' ? body : JSON.stringify(body);
    if (code >= 400 && !options.muteHttpExceptions) throw new Error(`Request failed for ${String(url).split('/').slice(0, 3).join('/')} returned code ${code}. Use muteHttpExceptions to look at the answer.`);
    return service('HTTPResponse', { getResponseCode: () => code, getContentText: () => content });
  };
  const globals = {
    SpreadsheetApp: service('SpreadsheetApp', { getActiveSpreadsheet: () => book, getActive: () => book, flush() {} }), GmailApp: service('GmailApp', { createDraft: draft, sendEmail: send }), MailApp: service('MailApp', { sendEmail: send, getRemainingDailyQuota: () => 100 - state.sent.length }),
    LockService: service('LockService', { getScriptLock: () => lock, getDocumentLock: () => lock }), PropertiesService: service('PropertiesService', { getScriptProperties: () => held }), UrlFetchApp: service('UrlFetchApp', { fetch }), Utilities: service('Utilities', { sleep() {} }),
    Logger: service('Logger', { log: print }), console: service('console', { log: print, info: print, warn: print, error: print }),
  };
  return { globals, state };
}

/* ---- Running a script ---- */
const lineIn = (e) => { const m = /practice\.gs:(\d+)/.exec(e?.stack ?? ''); return m ? +m[1] : null; };
const compile = (source, names, tail = '') => new Function(...names, `${source}\n${tail}\n//# sourceURL=practice.gs`);
/** How many lines the browser puts in front of a script. Browsers differ, so it is measured. */
let ahead = null;
const offset = () => { if (ahead == null) { try { compile('throw new Error("here")', ['a'])(); } catch (e) { const n = lineIn(e); ahead = n == null ? 0 : n - 1; } } return ahead; };

/** A syntax error comes without a line. It is where a shortened script begins to fail in the same way. */
function where(source, message) {
  const lines = source.split('\n');
  for (let n = 1; n < lines.length; n++) { try { compile(lines.slice(0, n).join('\n'), []); } catch (e) { if (e.message === message) return n; } }
  return lines.length;
}
const HINTS = [
  [/end of input|missing \)|missing \}|expected.*[)}\]]|unexpected eof/i, 'Something was opened and never closed. Every ( [ { and every quote needs its partner.'],
  [/unexpected token|unexpected identifier|unexpected string|invalid or unexpected/i, 'Look at this line and at the end of the line above it. Is there a comma, a quote or a bracket too many or too few?'],
  [/has already been declared|redeclaration/i, 'The same name is introduced twice with const or let. The second time, leave the word out, or choose another name.'],
  [/assignment to constant|invalid assignment to const|readonly/i, 'A const can never be changed. Use let for something that changes.'],
  [/is not defined|can't find variable/i, 'Is the name spelled the same everywhere? A new name needs const or let the first time.'],
  [/of undefined|of null|undefined is not an object|null is not an object|is undefined|is null/i, 'Something is empty here. Perhaps a row ended earlier than expected, or the sheet has another name.'],
  [/is not a function/i, 'What came from the sheet may not be a text. A cell with only digits is a number. String(value) makes a text of anything.'],
];
export function explain(e, source, { syntax = false } = {}) {
  const message = String(e?.message ?? e), raw = syntax ? where(source, message) : (lineIn(e) ?? 0) - offset(), lines = source.split('\n'), line = raw >= 1 && raw <= lines.length ? raw : null;
  return { type: e?.name && e.name !== 'Error' ? e.name : 'Error', line, message, code: line ? lines[line - 1].trim() : null, hint: HINTS.find(([r]) => r.test(message))?.[1] ?? null };
}

/** Puts a script into an office. Returns its functions, or the reason why it cannot be read. */
export function open(source, office, wanted) {
  const names = Object.keys(office.globals); let make;
  try { make = compile(source, names, `return { ${wanted.map((n) => `${n}: typeof ${n} === 'function' ? ${n} : null`).join(', ')} };`); } catch (e) { return { error: explain(e, source, { syntax: true }) }; }
  try { return { does: make(...names.map((n) => office.globals[n])) }; } catch (e) { return { error: explain(e, source) }; }
}

/**
 * Runs the checks of one exercise. Every check starts in an office of its own.
 * x: { wanted: names of functions, office: how it looks, checks: [{ name, run(t) => complaint or nothing }] }
 * t: { office(changes), state, does, twice() } made by calling t.start(changes).
 */
export function tryScript(source, x) {
  const first = newOffice(x.office?.() ?? {}), begun = open(source, first, x.wanted), printed = [];
  if (begun.error) return { error: begun.error, results: [], printed: '' };
  const missing = x.wanted.find((n) => !begun.does[n]);
  if (missing) return { error: { type: 'Missing', line: null, message: `There is no function called ${missing}.`, code: null, hint: 'The check looks for this name. Keep it as it was at the start.' }, results: [], printed: '' };
  let line = null; const seen = new Set(), stopped = (e) => {
    const w = explain(e, source), text = `Your script stopped${w.line ? ` on line ${w.line}` : ''}: ${w.message}${/[.!?”]$/.test(w.message) ? '' : '.'}${w.hint ? ` ${w.hint}` : ''}`;
    line ??= w.line; if (seen.has(text)) return 'It stopped at the same place.'; seen.add(text); return text;
  };
  const results = x.checks.map((c, i) => {
    const said = []; try {
      const start = (changes = {}) => { const office = newOffice({ ...(x.office?.() ?? {}), ...changes }), { does, error } = open(source, office, x.wanted); if (error) throw new Error(error.message); said.push(office.state.printed); return { state: office.state, does }; };
      const wrong = c.run(start); if (!i) printed.push(...said.flat()); return { name: c.name, ok: !wrong, message: wrong || '' };
    } catch (e) { if (!i) printed.push(...said.flat()); return { name: c.name, ok: false, message: stopped(e) }; }
  });
  return { error: null, line, results, printed: printed.slice(0, 60).join('\n') };
}
