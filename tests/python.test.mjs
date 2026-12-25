// The Python that learners run in the browser: which file is accepted, and what is said about any other.
// tools/fetch-python.mjs brings the file (npm run setup). Without it these tests are skipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { PARCEL, SOURCE, unpack, VERSION } from '../app/js/py/parcel.js';

const file = new URL('../app/vendor/' + PARCEL, import.meta.url), skip = existsSync(file) ? false : 'Python for the browser is not here yet: npm run setup', right = skip ? null : readFileSync(file);
const open = (bytes) => unpack(new Blob([bytes])), refused = (bytes, words) => assert.rejects(open(bytes), (e) => { assert.equal(e.code, 'wrong-file'); assert.match(e.message, words); return true; });

test('the address names the version that is checked', () => { assert.equal(SOURCE, `https://registry.npmjs.org/pyodide/-/pyodide-${VERSION}.tgz`); });
test('the official file is accepted, also when the browser has unpacked its outer layer', { skip }, async () => {
  for (const bytes of [right, gunzipSync(right)]) { const parts = await open(bytes); assert.deepEqual(Object.keys(parts).sort(), ['pyodide-lock.json', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'pyodide.mjs', 'python_stdlib.zip']); assert.deepEqual([...parts['pyodide.asm.wasm'].subarray(0, 4)], [0, 0x61, 0x73, 0x6d]); }
});
test('any other file is refused, in words that help', { skip }, async () => {
  const tar = gunzipSync(right), at = tar.indexOf('package/pyodide.mjs\0'), changed = Buffer.from(tar); assert.ok(at > 0); changed[at + 512 + 40] ^= 1;
  await Promise.all([
    refused(right.subarray(0, 3e6), /not complete/), refused(tar.subarray(0, at), /another file/), refused(changed, /not the same/), refused(gzipSync(changed, { level: 1 }), /not the same/),
    refused(Buffer.from('Hello, I am a letter.'), /another file/), refused(Buffer.alloc(0), /another file/), refused(gzipSync('Hello'), /another file/),
  ]);
});
