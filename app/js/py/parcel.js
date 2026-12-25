// Python for the browser is Pyodide, in the package that its makers publish on npm. One file, checked and unpacked here.
// On a computer it lies next to the academy (tools/fetch-python.mjs puts it there). A published page does not carry it:
// there the learner adds it once, and the browser keeps it.
export const VERSION = '314.0.8', PARCEL = `pyodide-${VERSION}.tgz`, SOURCE = `https://registry.npmjs.org/pyodide/-/${PARCEL}`;

/** The parts that are needed, with their SHA-256. A parcel with anything else under these names is refused. */
const PARTS = {
  'pyodide.mjs': '1bb8cc14f9405aaa7cd4e00c12edd0a8539de9cc026618d6ee5a9663f367dc70',
  'pyodide.asm.mjs': '22514b8be6980e28a02c8b1d6387ce8dfe666fc4edf8d547cff5dce29ff4d972',
  'pyodide.asm.wasm': 'e14d49ceca9b4a0e274ea918f3a898de2d3880b6e5573a6cfe1a2267ecc70329',
  'pyodide-lock.json': '5dc2fc119108bc148c7457dc86e7675b5c87e1cafd420b9c34c1eaef7b36c010',
  'python_stdlib.zip': '2bd3394a145bfbbe5bbc9d9d6ab9136abbb986c6fef6c142b3a2962227aa5c28',
};
const refuse = (message) => Object.assign(new Error(message), { code: 'wrong-file' });

function* untar(b) {
  const text = (from, n) => new TextDecoder().decode(b.subarray(from, from + n)).replace(/\0.*$/s, '');
  for (let at = 0; at + 512 <= b.length && b[at];) { const size = parseInt(text(at + 124, 12), 8) || 0; yield [text(at, 100), b.subarray(at + 512, at + 512 + size)]; at += 512 + Math.ceil(size / 512) * 512; }
}

/** From the parcel to its parts. Some browsers unpack the outer layer while they download, so a plain .tar will do as well. */
export async function unpack(parcel) {
  let bytes = new Uint8Array(await parcel.arrayBuffer());
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().catch(() => { throw refuse('The file is not complete. Download it again.'); }));
  const parts = {}; for (const [path, body] of untar(bytes)) { const name = path.replace(/^package\//, ''); if (Object.hasOwn(PARTS, name)) parts[name] = body; }
  for (const [name, sum] of Object.entries(PARTS)) {
    if (!parts[name]) throw refuse(`This is another file. The right one is called ${PARCEL}, and it is about 6 MB.`);
    const found = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', parts[name])), (x) => x.toString(16).padStart(2, '0')).join('');
    if (found !== sum) throw refuse('This file is not the same as the one that the makers of Pyodide have published, so it is not used. Download it again.');
  }
  return parts;
}

/** Start Python from its parts, without asking the network for anything. */
export async function boot(parts) {
  const links = [], link = (name, type) => { const url = URL.createObjectURL(new Blob([parts[name]], { type })); links.push(url); return url; };
  const home = 'https://python.invalid/', ask = self.fetch; // Pyodide asks for its machine code by address. It gets it from here.
  self.fetch = (url, ...more) => (String(url) === home + 'pyodide.asm.wasm' ? Promise.resolve(new Response(parts['pyodide.asm.wasm'], { headers: { 'content-type': 'application/wasm' } })) : ask(url, ...more));
  try {
    const [{ loadPyodide }, { default: createPyodideModule }] = await Promise.all([import(link('pyodide.mjs', 'text/javascript')), import(link('pyodide.asm.mjs', 'text/javascript'))]);
    return await loadPyodide({ indexURL: home, createPyodideModule, lockFileContents: new TextDecoder().decode(parts['pyodide-lock.json']), stdLibURL: link('python_stdlib.zip', 'application/zip') });
  } finally { self.fetch = ask; links.forEach((x) => URL.revokeObjectURL(x)); }
}

/* What the learner has added stays in this browser. Not every browser keeps it, and nothing here depends on it. */
const shelf = (mode, work) => new Promise((yes, no) => {
  const open = indexedDB.open('academy-python', 1); open.onupgradeneeded = () => open.result.createObjectStore('parcels'); open.onerror = open.onblocked = () => no(open.error);
  open.onsuccess = () => { const db = open.result, t = db.transaction('parcels', mode), r = work(t.objectStore('parcels')); t.oncomplete = () => { db.close(); yes(r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; };
});
export const remember = (parcel) => shelf('readwrite', (s) => { s.clear(); return s.put(parcel, VERSION); }).then(() => true).catch(() => false);
export const remembered = async () => { try { return (await shelf('readonly', (s) => s.get(VERSION))) ?? null; } catch { return null; } };
/** The parcel next to the academy, where there is one. */
const beside = new URL('../../vendor/' + PARCEL, import.meta.url);
export const isNear = () => fetch(beside, { method: 'HEAD' }).then((r) => r.ok && !/html/.test(r.headers.get('content-type') ?? ''), () => false);
export const near = async () => ((await isNear()) ? (await fetch(beside)).blob() : null);
export const forget = () => shelf('readwrite', (s) => s.clear()).then(() => true).catch(() => false);
