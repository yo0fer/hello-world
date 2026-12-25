// A small editor for Python and JavaScript: a plain text box with colors drawn behind it. Tab indents, Escape then Tab leaves.
import { h, swap, python, script } from './dom.js';

export function editor({ id, value = '', label = 'Python code', lang = 'python', onchange = () => {}, onrun = () => {} }) {
  const js = lang === 'js', colors = js ? script : python, unit = js ? '  ' : '    ', opens = js ? /[{([]\s*(\/\/.*)?$/ : /:\s*(#.*)?$/;
  const pre = h('pre', { 'aria-hidden': 'true' }), gutter = h('div', { class: 'gutter', 'aria-hidden': 'true' });
  const box = h('textarea', { id, 'aria-label': label, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', value });
  let bad = null, leaving = false;
  const paint = () => {
    swap(pre, colors(box.value), '\n');
    const n = box.value.split('\n').length; swap(gutter, Array.from({ length: n }, (_, i) => [i ? '\n' : '', i + 1 === bad ? h('b', null, String(i + 1)) : String(i + 1)]));
  };
  const insert = (text, from = box.selectionStart, to = box.selectionEnd) => { box.focus(); box.setSelectionRange(from, to); if (!document.execCommand('insertText', false, text)) { box.setRangeText(text, from, to, 'end'); changed(); } };
  const changed = () => { bad = null; paint(); onchange(box.value); };
  box.addEventListener('input', changed);
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { leaving = true; return; }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onrun(); return; }
    const { selectionStart: a, selectionEnd: b, value: v } = box, start = v.lastIndexOf('\n', a - 1) + 1;
    if (e.key === 'Tab' && !leaving) {
      e.preventDefault();
      if (a === b && !e.shiftKey) { insert(unit); return; }
      const end = v.indexOf('\n', Math.max(b - 1, a)) < 0 ? v.length : v.indexOf('\n', Math.max(b - 1, a)), block = v.slice(start, end), next = block.split('\n').map((l) => (e.shiftKey ? l.replace(js ? /^ {1,2}/ : /^ {1,4}/, '') : l ? unit + l : l)).join('\n');
      insert(next, start, end); box.setSelectionRange(start, start + next.length); return;
    }
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const line = v.slice(start, a), pad = /^ */.exec(line)[0]; insert('\n' + pad + (opens.test(line) ? unit : '')); return; }
    if (e.key === 'Backspace' && a === b && a > start && /^ +$/.test(v.slice(start, a)) && (a - start) % unit.length === 0) { e.preventDefault(); insert('', a - unit.length, a); return; }
    leaving = false;
  });
  const el = h('div', { class: 'editor' }, gutter, h('div', { class: 'area' }, pre, box));
  paint();
  return {
    el, box,
    get value() { return box.value; },
    set value(v) { box.value = v; changed(); },
    /** Point at a line. */
    flag(line) { bad = line; paint(); if (line) el.scrollTop = Math.max(0, (line - 6) * 23); },
    /** A new text, with some of its lines selected and in view. Undo brings the old one back. */
    put(text, from, to) {
      const lines = text.split('\n'), start = lines.slice(0, from).join('\n').length + (from ? 1 : 0), end = start + lines.slice(from, to + 1).join('\n').length;
      insert(text, 0, box.value.length); box.setSelectionRange(start, end); el.scrollTop = Math.max(0, (from - 3) * 23);
    },
    insert,
  };
}
