// The page's side of the Python sandbox. One worker, replaced whenever code runs away with it.
export class Lab {
  /** missing: this page has no Python yet. given: the parcel a learner has added, where the browser cannot keep it. */
  constructor() { this.worker = null; this.job = null; this.count = 0; this.warmed = false; this.missing = false; this.given = null; }

  start() {
    if (this.worker) return this.worker;
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => this.receive(data);
    w.onerror = (e) => { e.preventDefault?.(); this.fail(`The practice area could not start here. ${e.message ?? ''}`.trim()); };
    if (this.given) w.postMessage({ type: 'parcel', parcel: this.given });
    return (this.worker = w);
  }
  /** Load Python ahead of time, so the first run feels quick. Resolves with false where it is missing. */
  warm() {
    if (this.missing) return Promise.resolve(false); if (this.warmed) return this.waiting ?? Promise.resolve(true);
    this.warmed = true; this.waiting = new Promise((ok) => { this.known = ok; }); this.start().postMessage({ type: 'warm' }); return this.waiting;
  }
  reset() { this.worker?.terminate(); this.worker = null; this.warmed = false; }
  /** Python from a file that the learner has chosen. Resolves when it runs. kept: the browser will still have it next time. */
  async bring(file) {
    const parcel = new Blob([await file.arrayBuffer()]); this.stop('Stopped, because Python was added.'); this.reset(); // a copy, because downloads get deleted
    const { kept } = await new Promise((resolve, reject) => { const id = ++this.count; this.job = { id, resolve, reject, limit: 60000, asking: 0 }; this.watch(60000); this.start().postMessage({ type: 'parcel', id, parcel }); });
    this.missing = false; this.warmed = true; this.given = kept ? null : parcel; return { kept };
  }

  /**
   * Run a learner's code against a client's systems.
   * model: object with classify, extract, write, answer, ask. Leave out for the practice model, which runs in the worker.
   */
  run({ client, surface, options = {}, source, model = null, only = null, limit = 12000 }, { onCase, onReady } = {}) {
    this.stop('Stopped because something else was started.');
    return new Promise((resolve, reject) => {
      const id = ++this.count; this.job = { id, resolve, reject, onCase, onReady, model, limit, asking: 0 };
      this.watch(45000); // starting Python takes a while the first time
      this.start().postMessage({ type: 'run', id, client, surface, options, source, live: !!model, only });
    });
  }
  /** Run a lesson lab: the learner's file, then its checks. */
  exercise({ source, check, data = {}, limit = 8000 }, { onReady } = {}) {
    this.stop('Stopped because something else was started.');
    return new Promise((resolve, reject) => { const id = ++this.count; this.job = { id, resolve, reject, onReady, limit, asking: 0 }; this.watch(45000); this.start().postMessage({ type: 'exercise', id, source, check, data }); });
  }
  /** Run a script for a Google account in the practice office. The checks are functions, so the worker takes them from the lesson. */
  script({ source, lesson, lab, limit = 4000 }) {
    this.stop('Stopped because something else was started.');
    return new Promise((resolve, reject) => { const id = ++this.count; this.job = { id, resolve, reject, limit, asking: 0 }; this.watch(20000); this.start().postMessage({ type: 'script', id, source, lesson, lab }); });
  }
  stop(message = 'Stopped.') { if (this.job) { this.fail(message); } }
  fail(message, code) { const j = this.job; this.job = null; clearTimeout(this.timer); this.reset(); this.known?.(!this.missing); j?.reject(Object.assign(new Error(message), { code })); }
  watch(ms) { clearTimeout(this.timer); this.timer = setTimeout(() => this.fail('Your code ran for too long and was stopped. Look for a loop that never ends.'), ms); }

  receive(m) {
    const j = this.job;
    if (m.type === 'ready') { this.known?.(true); if (j) { this.watch(j.limit); j.onReady?.(); } return; }
    if (m.type === 'failed') { if (m.code === 'no-python') this.missing = true; this.fail(m.message, m.code); return; }
    if (!j || m.id !== j.id) return;
    if (m.type === 'case') { this.watch(j.limit); j.onCase?.(m); }
    if (m.type === 'done') { clearTimeout(this.timer); this.job = null; j.resolve(m.result); }
    if (m.type === 'ai') {
      j.asking++; clearTimeout(this.timer); // waiting for a model is not the learner's fault
      Promise.resolve().then(() => j.model[m.name](...m.args)).then((value) => ({ value }), (e) => ({ error: e.message || 'The model did not answer.' }))
        .then((r) => { if (this.job !== j) return; if (!--j.asking) this.watch(j.limit); this.worker?.postMessage({ type: 'ai', ask: m.ask, ...r }); });
    }
  }
}
