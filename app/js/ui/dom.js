// Small helpers for building pages. Text is always set as text, so nothing typed by a learner, a client file or a model
// can ever become markup.

const SVG = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'defs', 'clipPath', 'pattern', 'title', 'linearGradient', 'stop', 'use', 'marker']);

/** h('p', { class: 'note', onclick }, 'text', node, [more]) */
export function h(tag, attrs, ...kids) {
  const el = SVG.has(tag) && tag !== 'title' ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' && 'value' in el && tag !== 'option' && tag !== 'li') el._value = v;
    else if (k === 'checked' || k === 'selected') el[k] = !!v;
    else if (k === 'style' && typeof v === 'object') { for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x); }
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  if (el._value !== undefined) { el.value = el._value; delete el._value; } // after the options exist
  return el;
}
export function add(el, ...kids) {
  for (const k of kids.flat(9)) if (k != null && k !== false && k !== true) el.append(k.nodeType ? k : String(k));
  return el;
}
export const swap = (el, ...kids) => { el.replaceChildren(); return add(el, ...kids); };

/** Drawings made by our own code. Any text inside them must go through esc(). */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function drawing(markup) { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; }

const LINK = /\[([^\]]+)\]\((https:\/\/[^\s)]+|#[a-z0-9-]+)\)/;
/** Bold, code, italics and links inside a line. */
export function inline(text) {
  const out = []; let rest = String(text ?? '');
  while (rest) {
    const m = /\*\*(.+?)\*\*|`([^`]+)`|(?<![\w*])\*([^*\s][^*]*)\*(?!\w)|\[([^\]]+)\]\((https:\/\/[^\s)]+|#[a-z0-9-]+)\)/.exec(rest);
    if (!m) { out.push(rest); break; }
    if (m.index) out.push(rest.slice(0, m.index));
    out.push(m[1] != null ? h('strong', null, inline(m[1])) : m[2] != null ? h('code', null, m[2]) : m[3] != null ? h('em', null, m[3]) : LINK.test(m[0]) ? h('a', m[5].startsWith('#') ? { href: m[5] } : { href: m[5], target: '_blank', rel: 'noopener' }, m[4]) : m[0]);
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}
/** A small, safe part of Markdown: headings, paragraphs, lists, tables, quotes and code. */
export function md(text, { breaks = false } = {}) {
  const lines = String(text ?? '').replace(/\r/g, '').split('\n'), out = [];
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('```')) { const code = []; i++; while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]); i++; out.push(codeBlock(code.join('\n'))); continue; }
    const head = /^(#{2,4}) (.+)$/.exec(l);
    if (head) { out.push(h('h' + head[1].length, null, inline(head[2]))); i++; continue; }
    if (/^\s*([-*•]|\d+\.) /.test(l)) {
      const ordered = /^\s*\d/.test(l), items = [];
      while (i < lines.length && /^\s*([-*•]|\d+\.) /.test(lines[i])) { let item = lines[i++].replace(/^\s*([-*•]|\d+\.) /, ''); while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*•]|\d+\.) /.test(lines[i])) item += ' ' + lines[i++].trim(); items.push(h('li', null, inline(item))); }
      out.push(h(ordered ? 'ol' : 'ul', null, items)); continue;
    }
    if (l.startsWith('|')) {
      const rows = []; while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++].replace(/^\||\|\s*$/g, '').split('|').map((c) => c.trim()));
      const body = rows.filter((r) => !r.every((c) => /^:?-+:?$/.test(c)));
      out.push(h('div', { class: 'wide' }, h('table', null, h('thead', null, h('tr', null, body[0].map((c) => h('th', null, inline(c))))), h('tbody', null, body.slice(1).map((r) => h('tr', null, r.map((c) => h('td', null, inline(c)))))))));
      continue;
    }
    if (l.startsWith('> ')) { const q = []; while (i < lines.length && lines[i].startsWith('>')) q.push(lines[i++].replace(/^> ?/, '')); out.push(h('blockquote', null, md(q.join('\n')))); continue; }
    const p = [l]; i++;
    while (i < lines.length && lines[i].trim() && !/^(```|#{2,4} |\||> |\s*([-*•]|\d+\.) )/.test(lines[i])) p.push(lines[i++]);
    out.push(h('p', null, breaks ? p.flatMap((x, n) => [n ? h('br') : null, ...[inline(x)].flat()]) : inline(p.join(' '))));
  }
  return out;
}

const PY = /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?'''|[rf]?"(?:[^"\\\n]|\\.)*"?|[rf]?'(?:[^'\\\n]|\\.)*'?)|\b(def|async|await|return|if|elif|else|for|while|in|not|and|or|is|import|from|as|try|except|finally|raise|with|lambda|pass|break|continue|None|True|False|class|yield|global|del|assert)\b|\b(\d[\d_.]*)\b|\b([A-Za-z_]\w*)(?=\()/gm;
/** Python with colors, as nodes. */
export function python(source) {
  const out = []; let at = 0;
  for (const m of source.matchAll(PY)) {
    if (m.index > at) out.push(source.slice(at, m.index));
    out.push(h('span', { class: m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'n' : 'f' }, m[0]));
    at = m.index + m[0].length;
  }
  out.push(source.slice(at));
  return out;
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = h('textarea', { style: { position: 'fixed', opacity: '0' } }); t.value = text; document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* not allowed here */ }
    t.remove(); return ok;
  }
}
export function codeBlock(source, { label = 'Copy code' } = {}) {
  const b = h('button', { class: 'plain small', type: 'button', onclick: async () => { b.textContent = (await copy(source)) ? 'Copied' : 'Select the text to copy it'; setTimeout(() => { b.textContent = label; }, 1600); } }, label);
  const text = h('pre', { tabindex: '0' }, h('code', null, python(source))), bar = h('div', { class: 'codebar' }, b);
  return source.includes('\n') ? h('div', { class: 'codeblock' }, bar, text) : h('div', { class: 'codeblock one-line' }, text, bar); // a command: the button next to it
}
export const debounce = (f, ms) => { let t; const run = (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; run.now = (...a) => { clearTimeout(t); f(...a); }; return run; };
