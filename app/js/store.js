// Where progress lives. Always in this browser, and also in the page's private per-person database when there is one.
//
// Documents: 'profile', 'eng-<client>', 'real-<id>', 'client-<id>' (generated clients). The newest copy wins.
const PREFIX = 'academy:', KEEP = 230_000; // the hosted database refuses documents over 256 KiB

const local = {
  read() { const out = new Map(); try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PREFIX)) { try { out.set(k.slice(PREFIX.length), JSON.parse(localStorage.getItem(k))); } catch { /* one damaged entry must not hide the rest */ } } } } catch { /* storage is switched off */ } return out; },
  write(id, doc) { try { localStorage.setItem(PREFIX + id, JSON.stringify(doc)); return true; } catch { return false; } },
  remove(id) { try { localStorage.removeItem(PREFIX + id); } catch { /* nothing to do */ } },
};

export class Store {
  constructor() { this.docs = local.read(); this.remote = null; this.state = 'local'; this.busy = new Set(); this.again = new Set(); this.timers = new Map(); this.listeners = new Set(); this.canKeep = null; }
  on(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
  tell(what) { for (const f of this.listeners) f(what); }
  get(id) { return this.docs.get(id) ?? null; }
  ids(prefix) { return [...this.docs.keys()].filter((k) => k.startsWith(prefix)); }

  put(id, doc) {
    doc.savedAt = new Date().toISOString(); this.docs.set(id, doc); this.canKeep = local.write(id, doc);
    if (this.remote) { this.state = 'saving'; this.tell('state'); clearTimeout(this.timers.get(id)); this.timers.set(id, setTimeout(() => this.push(id), 900)); }
    else { this.state = this.canKeep ? 'local' : 'unsaved'; this.tell('state'); }
  }
  remove(id) { this.docs.delete(id); local.remove(id); clearTimeout(this.timers.get(id)); this.remote?.doc(id).delete().catch(() => {}); }

  async push(id) {
    if (this.busy.has(id)) { this.again.add(id); return; } // one write at a time per document
    this.busy.add(id);
    try {
      const doc = this.docs.get(id); if (!doc) return;
      const body = JSON.parse(JSON.stringify(doc));
      if (JSON.stringify(body).length > KEEP) for (const p of Object.values(body.people ?? {})) if (p.log?.length > 60) p.log = p.log.slice(-60);
      await this.remote.doc(id).set(body); this.state = this.busy.size > 1 ? 'saving' : 'saved';
    } catch (e) { this.state = e?.code === 'unavailable' ? 'retry' : 'local'; if (e?.code === 'unavailable') this.timers.set(id, setTimeout(() => this.push(id), 8000 + Math.random() * 4000)); }
    finally { this.busy.delete(id); this.tell('state'); if (this.again.delete(id)) this.push(id); }
  }

  /** Join the hosted database, if this page has one. Never writes anything until a read has truly answered. */
  async join() {
    if (!window.claude?.use) return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const me = db && user ? await user.id() : null; if (!me) return;
      const list = db.collection('data/users/' + me); let answered = false;
      const stop = list.onSnapshot((snap) => {
        if (snap.metadata.fromCache || answered) return; // a cached copy may be older than what another device saved
        answered = true; stop();
        this.remote = { doc: (id) => list.doc(id) };
        let changed = false;
        for (const d of snap.docs) { const theirs = d.data(), mine = this.docs.get(d.id); if (!mine || (theirs.savedAt ?? '') > (mine.savedAt ?? '')) { const copy = JSON.parse(JSON.stringify(theirs)); this.docs.set(d.id, copy); local.write(d.id, copy); changed = true; } }
        const there = new Map(snap.docs.map((d) => [d.id, d.data().savedAt ?? '']));
        for (const [id, doc] of this.docs) if ((doc.savedAt ?? '') > (there.get(id) ?? '')) this.push(id);
        this.state = 'saved'; this.tell(changed ? 'loaded' : 'state');
      }, () => { this.state = 'local'; this.tell('state'); });
    } catch { /* stay local */ }
  }

  export() { return JSON.stringify({ academy: 1, at: new Date().toISOString(), docs: Object.fromEntries(this.docs) }, null, 1); }
  import(text) {
    const data = JSON.parse(text); if (data?.academy !== 1 || typeof data.docs !== 'object') throw new Error('This is not a progress file from this academy.');
    for (const [id, doc] of Object.entries(data.docs)) if (/^(profile|eng-\w+|real-\w+|client-\w+|lesson-[\w-]+)$/.test(id) && doc && typeof doc === 'object') this.put(id, doc);
    this.tell('loaded'); return Object.keys(data.docs).length;
  }
  label() { return { saved: 'Saved', saving: 'Saving…', retry: 'Trying to save…', local: 'Saved in this browser', unsaved: 'Not saved: this browser blocks storage' }[this.state]; }
}
