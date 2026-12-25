// Downloads Python for the browser (Pyodide, pinned and checked), and keeps only the parts of the standard library that solutions use.
//   node tools/fetch-python.mjs           into app/vendor/pyodide
import { createHash } from 'node:crypto';
import { gunzipSync, inflateRawSync } from 'node:zlib';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const VERSION = '314.0.8', INTEGRITY = 'sha512-74Wq1kXOC+CCEzAfxuRAO701nAcCMLjf8NrwvWpu8S41dVMXwXmLQ05dYB+F4e46AdnGo0oq7YHSVUpHsoarLQ==';
const out = fileURLToPath(new URL('../app/vendor/pyodide/', import.meta.url)), stamp = out + 'version.txt';

/** Left out: things that need sockets, windows, processes, or are for developing Python itself. */
const SKIP = /^(test|unittest|idlelib|tkinter|turtledemo|lib2to3|ensurepip|venv|multiprocessing|_pyrepl|xmlrpc|wsgiref|dbm|curses|sqlite3|pydoc_data|xml|http|distutils|ctypes)\/|^(pdb|bdb|pydoc|doctest|turtle|mailbox|imaplib|poplib|smtplib|ftplib|socketserver|webbrowser|_pyio|antigravity|this|profile|pstats|cProfile|trace|tabnanny|pyclbr|modulefinder|zipapp|pickletools|optparse|telnetlib|nntplib|cgi|cgitb|sndhdr|_osx_support|_aix_support|_ios_support|_android_support|netrc|plistlib|getpass|pty|tty|rlcompleter|crypt)\.py$/;
const CODECS = new Set(['__init__', 'aliases', 'ascii', 'latin_1', 'utf_8', 'utf_8_sig', 'utf_16', 'utf_16_le', 'utf_16_be', 'utf_32', 'cp437', 'cp1252', 'idna', 'punycode', 'raw_unicode_escape', 'unicode_escape', 'charmap', 'base64_codec', 'hex_codec']);
const keep = (path) => path.endsWith('.py') && !SKIP.test(path) && (!path.startsWith('encodings/') || CODECS.has(path.slice(10, -3)));

async function download(url) {
  try { const r = await fetch(url); if (r.ok) return Buffer.from(await r.arrayBuffer()); throw new Error(`HTTP ${r.status}`); }
  catch { return execFileSync('curl', ['-fsSL', url], { maxBuffer: 1 << 28 }); } // honours proxy settings that fetch ignores
}
function* untar(buffer) {
  for (let at = 0; at + 512 <= buffer.length;) {
    const name = buffer.toString('utf8', at, at + 100).replace(/\0.*$/s, ''); if (!name) return;
    const size = parseInt(buffer.toString('utf8', at + 124, at + 136), 8);
    yield { name: name.replace(/^package\//, ''), body: buffer.subarray(at + 512, at + 512 + size) };
    at += 512 + Math.ceil(size / 512) * 512;
  }
}
function* unzip(b) {
  let end = b.length - 22; while (b.readUInt32LE(end) !== 0x06054b50) end--;
  let at = b.readUInt32LE(end + 16);
  for (let n = b.readUInt16LE(end + 10); n--;) {
    const method = b.readUInt16LE(at + 10), size = b.readUInt32LE(at + 20), nameLen = b.readUInt16LE(at + 28), local = b.readUInt32LE(at + 42), name = b.toString('utf8', at + 46, at + 46 + nameLen);
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), raw = b.subarray(start, start + size);
    if (!name.endsWith('/')) yield { name, body: method ? inflateRawSync(raw) : raw };
    at += 46 + nameLen + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
  }
}

if (existsSync(stamp) && readFileSync(stamp, 'utf8').trim() === VERSION && !process.argv.includes('--force')) { console.log(`Python for the browser ${VERSION} is already here.`); process.exit(0); }
console.log(`Downloading Pyodide ${VERSION} from npm…`);
const pack = await download(`https://registry.npmjs.org/pyodide/-/pyodide-${VERSION}.tgz`), sum = 'sha512-' + createHash('sha512').update(pack).digest('base64');
if (sum !== INTEGRITY) { console.error(`The download does not match the expected checksum. Nothing was installed.\n  expected ${INTEGRITY}\n  got      ${sum}`); process.exit(1); }
mkdirSync(out, { recursive: true });
const wanted = new Set(['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'pyodide-lock.json']);
for (const f of untar(gunzipSync(pack))) {
  if (wanted.has(f.name)) writeFileSync(out + f.name, f.body);
  if (f.name === 'python_stdlib.zip') {
    const lib = Object.fromEntries([...unzip(f.body)].filter((x) => keep(x.name)).map((x) => [x.name, x.body.toString('utf8')]));
    writeFileSync(out + 'python-lib.json', JSON.stringify(lib));
    console.log(`Standard library: ${Object.keys(lib).length} files kept.`);
  }
}
writeFileSync(out + 'NOTICE.txt', `Pyodide ${VERSION}, https://pyodide.org, Mozilla Public License 2.0.\nIncludes parts of the Python standard library, Python Software Foundation License 2.0.\nFetched unmodified from npm by tools/fetch-python.mjs. python-lib.json holds a subset of the library as text.\n`);
writeFileSync(stamp, VERSION + '\n');
console.log(`Ready in ${out}`);
