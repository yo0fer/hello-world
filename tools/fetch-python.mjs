// Downloads Python for the browser: Pyodide, in the package that its makers publish on npm.   npm run setup
// Which version, and what has to be in it, says app/js/py/parcel.js. The page checks the same things again.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PARCEL, SOURCE, VERSION, unpack } from '../app/js/py/parcel.js';

const folder = fileURLToPath(new URL('../app/vendor/', import.meta.url)), file = folder + PARCEL;
async function download(url) {
  try { const r = await fetch(url); if (r.ok) return Buffer.from(await r.arrayBuffer()); throw new Error(`HTTP ${r.status}`); } catch { return execFileSync('curl', ['-fsSL', url], { maxBuffer: 1 << 28 }); } // honors proxy settings that fetch ignores
}

if (existsSync(file) && !process.argv.includes('--force')) { console.log(`Python for the browser ${VERSION} is already here.`); process.exit(0); }
console.log(`Downloading Pyodide ${VERSION} from npm…`);
try { const parcel = await download(SOURCE); await unpack(new Blob([parcel])); mkdirSync(folder, { recursive: true }); writeFileSync(file, parcel); console.log(`Ready: ${file}`); } catch (e) { console.error(`Nothing was installed. ${e.message}`); process.exit(1); }
