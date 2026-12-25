// A Python process that runs learner code for the simulator. Same interface as the browser's Pyodide host.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { BOOTSTRAP } from '../app/js/py/bootstrap.js';

export async function startPython({ python = process.env.PYTHON ?? 'python3', limit = 20000 } = {}) {
  const child = spawn(python, ['-I', '-u', fileURLToPath(new URL('./python/host.py', import.meta.url))], { stdio: ['pipe', 'pipe', 'inherit'] });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  const send = (m) => child.stdin.write(JSON.stringify(m) + '\n');
  const next = async () => {
    let timer;
    const late = new Promise((_, no) => { timer = setTimeout(() => { child.kill('SIGKILL'); no(new Error('The code ran for too long and was stopped. Look for a loop that never ends.')); }, limit); });
    try { const { value, done } = await Promise.race([lines.next(), late]); if (done) throw new Error('Python stopped unexpectedly.'); return JSON.parse(value); } finally { clearTimeout(timer); }
  };
  send({ bootstrap: BOOTSTRAP }); await next();
  return {
    async load(source, entry) { send({ load: { source, entry } }); return (await next()).done; },
    async call(entry, args, { shop, ai }) {
      send({ call: { entry, args } });
      for (;;) {
        const m = await next();
        if (m.done) return m.done;
        send(m.shop ? shop(m.shop) : await ai(m.ai));
      }
    },
    async exercise({ source, check, data = {} }) { send({ exercise: { source, check, data } }); return (await next()).done; },
    stop() { child.kill(); },
  };
}
