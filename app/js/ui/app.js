// Starts the academy: loads progress, connects what is available, and shows the page the address asks for.
import { h, swap } from './dom.js';
import { Store } from '../store.js';
import { connect } from '../ai/connect.js';
import { voice } from '../ai/voice.js';
import { Lab } from '../py/lab.js';
import { findDesk, takeOver } from '../desk.js';

const VIEWS = { home: './views/home.js', learn: './views/learn.js', lesson: './views/lesson.js', client: './views/client.js', portfolio: './views/portfolio.js', case: './views/portfolio.js', real: './views/real.js', ready: './views/real.js', help: './views/help.js' };
const NAV = [['home', 'Street'], ['learn', 'Lessons'], ['ready', 'Real work'], ['portfolio', 'Portfolio'], ['help', 'Help']], UNDER = { lesson: 'learn', client: 'home', real: 'ready', case: 'portfolio' };
const $ = (id) => document.getElementById(id);

export const app = {
  // lab: runs Python inside this page. desk: the lab on this computer, if the page comes from there. asked: whether we know if there is an AI and a desk.
  // memory: things worth keeping while the page is open, such as half-typed text. met: what the current page does when there is news about any of this.
  store: new Store(), ai: null, desk: null, voice: voice(), lab: new Lab(), memory: {}, asked: false, met: null,
  profile() { let p = this.store.get('profile'); if (!p) { p = { v: 1, lessons: {}, entries: [], prefs: { coach: true, ai: true }, application: {}, started: new Date().toISOString().slice(0, 10) }; this.store.docs.set('profile', p); } return p; },
  saveProfile() { this.store.put('profile', this.profile()); },
  go(hash) { if (location.hash === '#' + hash) this.show(); else location.hash = hash; },
  /** Draw the current page again, keeping the scroll position and the focus. */
  async refresh() { const at = scrollY, id = document.activeElement?.id, sel = document.activeElement?.selectionStart; await this.show({ keep: true }); scrollTo(0, at); const f = id && $(id); if (f) { f.focus({ preventScroll: true }); try { if (sel != null) f.setSelectionRange(sel, sel); } catch { /* not a text field */ } } },
  toast(text) { const t = h('div', { class: 'toast', role: 'status' }, text); document.querySelectorAll('.toast').forEach((x) => x.remove()); document.body.append(t); setTimeout(() => t.remove(), 4200); },
  say(text) { $('live').textContent = text; },
  /** A dialog. body: nodes, or (close) => nodes. Resolves when it closes. */
  dialog(title, body) {
    return new Promise((done) => {
      const d = h('dialog', { 'aria-label': title }), close = (v) => { d.close(); d.remove(); done(v); };
      d.append(h('div', { class: 'stack' }, h('div', { class: 'row apart high' }, h('h2', null, title), h('button', { class: 'second small', type: 'button', onclick: () => close() }, 'Close')), ...[typeof body === 'function' ? body(close) : body].flat(9).filter(Boolean)));
      d.addEventListener('cancel', (e) => { e.preventDefault(); close(); }); d.addEventListener('click', (e) => { if (e.target === d) close(); });
      document.body.append(d); d.showModal();
    });
  },
  confirm(title, text, yes = 'Yes, do it') { return this.dialog(title, (close) => [h('p', null, text), h('div', { class: 'row' }, h('button', { type: 'button', onclick: () => close(true) }, yes), h('button', { class: 'second', type: 'button', onclick: () => close(false) }, 'Cancel'))]); },
  /** The model, when there is one, the learner wants it, and it has not been refused. */
  get model() { return this.ai && !this.ai.off && this.profile().prefs.ai !== false ? this.ai : null; },
  /** Save a file. The hosted page only hands out common kinds of file, so a program is saved there as text. */
  async download(filename, data, type = 'text/plain') {
    if (window.claude?.use) {
      const d = await window.claude.use('downloads'), name = /\.(txt|md|json|csv|html|svg|pdf|docx|pptx|zip|ics)$/i.test(filename) ? filename : filename + '.txt'; if (!d) { this.toast('This view cannot save files. Open the page itself and try again.'); return; }
      try { await d.save({ filename: name, data }); this.toast('Saved ' + name); } catch (e) { if (e?.code !== 'declined') this.toast({ rate_limited: 'A question about saving is already open, or there were too many. Wait a moment.', host_unavailable: 'This app cannot save files. Open the page in a browser.' }[e?.code] ?? 'The file could not be saved here.'); }
      return;
    }
    const a = h('a', { href: URL.createObjectURL(new Blob([data], { type })), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  },
  now() { return new Date().toISOString().slice(0, 10); },
  /** Light, dark, or whatever the device or the surrounding page says. */
  theme() { const root = document.documentElement, want = this.profile().prefs.theme; this.given ??= root.dataset.theme ?? ''; if (want) root.dataset.theme = want; else if (this.given) root.dataset.theme = this.given; else delete root.dataset.theme; },

  async show({ keep = false } = {}) {
    const parts = (location.hash.slice(1) || 'home').split('-'), name = VIEWS[parts[0]] ? parts[0] : 'home', turn = (this.turn = (this.turn ?? 0) + 1), main = $('main');
    swap($('nav'), NAV.map(([id, label]) => h('a', { href: '#' + id, 'aria-current': (UNDER[name] ?? name) === id ? 'page' : null }, label)));
    if (!keep) { this.leave?.(); this.leave = null; this.voice.hush(); }
    let node;
    try { const view = await import(VIEWS[name]); node = await view.default(this, parts.slice(1), name); } catch (e) {
      console.error(e);
      node = h('div', { class: 'band' }, h('div', { class: 'in stack' }, h('h1', null, 'This page did not open'), h('p', null, `${e.message} Your progress is safe.`), h('div', { class: 'row' }, h('button', { type: 'button', onclick: () => this.show() }, 'Try again'), h('a', { class: 'button second', href: '#home' }, 'Back to the street'))));
    }
    if (turn !== this.turn) return; // the learner has already gone somewhere else
    swap(main, node);
    if (!keep) { scrollTo(0, 0); const first = main.querySelector('h1'); if (first && this.shown) { first.tabIndex = -1; first.focus({ preventScroll: true }); } }
    this.shown = turn; // which drawing is on the screen. The tests wait for it
  },
};

const label = () => { const el = $('saved'), text = app.store.label(); if (el.textContent !== text) el.textContent = text; };
app.store.on((what) => { label(); if (what === 'loaded') app.refresh(); });

async function news() { if (await takeOver(app, app.desk).catch(() => false)) app.toast('The lab says that you have passed an exercise. It counts towards your skills.'); }
function start(kept = {}) {
  app.theme();
  app.memory = kept?.memory ?? {};
  addEventListener('hashchange', () => app.show());
  label(); app.show().then(() => { if (kept?.scroll) scrollTo(0, kept.scroll); });
  app.store.join();
  findDesk().then(async (desk) => { app.desk = desk; if (desk) await news(); app.ai = await connect(desk); }).catch(() => { /* works without any of it */ }).finally(() => { app.asked = true; app.met?.(); });
  addEventListener('focus', async () => { if (app.desk && app.asked) { await app.desk.look(); await news(); app.met?.(); } }); // back from the terminal, or from another editor
  if (window.claude?.use) $('share').append(document.createElement('claude-share'));
}
window.claude?.hot?.snapshot?.(() => ({ memory: app.memory, scroll: scrollY }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
window.academy = app;
