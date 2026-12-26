// A published page may come without Python. Then the learner adds it, once: download, choose, done.
import { h, swap } from './dom.js';
import { say } from './parts.js';
import { PARCEL, SOURCE, VERSION, forget, isNear, remembered } from '../py/parcel.js';

/** The two steps. They disappear when Python is there. then: what happens after that. */
export function addPython(app, { id = 'python', then } = {}) {
  const state = h('div', { role: 'status' }), pick = h('input', { type: 'file', id: id + '-file', onchange: () => take() });
  async function take() {
    const file = pick.files[0]; if (!file) return; pick.disabled = true;
    swap(state, h('p', { class: 'row' }, h('span', { class: 'busy' }), 'Checking the file and starting Python…'));
    try { const { kept } = await app.lab.bring(file); app.toast(kept ? 'Python is here. This browser keeps it.' : 'Python is here. This browser cannot keep it, so choose the file again next time.'); box.remove(); then?.(); } catch (e) { swap(state, say('bad', h('p', null, e.message))); }
    pick.value = ''; pick.disabled = false;
  }
  const box = h('section', { class: 'say warn stack addpython', id, 'aria-label': 'Add Python' }, h('h3', null, 'Add Python, once'),
    h('p', null, 'Your programs run here in the page, in real Python. This page comes without it, so you get it from where its makers publish it. That takes about a minute.'),
    h('ol', { class: 'stack tight' },
      h('li', null, h('a', { href: SOURCE, target: '_blank', rel: 'noopener' }, 'Download Python for the browser'), '. It is 6 MB. You do not have to open the file.'),
      h('li', null, 'Choose the file you have downloaded. It is called ', h('code', null, PARCEL), '.')),
    h('div', { class: 'row' }, h('label', { class: 'button', for: pick.id }, 'Choose the file'), h('span', { class: 'hush' }, pick)), state,
    h('p', { class: 'soft' }, 'The page checks that the file is the original. Keep it: if this browser ever forgets Python, you choose it again.'));
  return box;
}

/** For the help page: what this browser has. Nothing, where Python comes with the page. */
export async function pythonPart(app) {
  if (app.desk || !(await remembered())) return app.desk || (await isNear()) ? null : addPython(app, { then: () => app.refresh() });
  const drop = async () => { if (await app.confirm('Remove Python from this browser?', 'Your programs stay. To run them again you choose the file once more.', 'Remove it')) { await forget(); app.lab.reset(); app.lab.missing = true; app.lab.given = null; app.refresh(); } };
  return [h('p', null, `Python is here (Pyodide ${VERSION}, 6 MB). This browser keeps it, so your programs start without a download.`), h('div', { class: 'row' }, h('button', { type: 'button', class: 'second small', id: 'drop-python', onclick: drop }, 'Remove it'))];
}
