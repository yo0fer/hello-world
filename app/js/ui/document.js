// One way to show a document, on the page and in the file that leaves it. Text goes in as text, never as markup.
import { h, inline, md, codeBlock, python } from './dom.js';
import { bars } from './charts.js';
import { diagram } from './diagram.js';

const ROAD = { sim: 'Practice', claimed: 'Real work', confirmed: 'Real work, confirmed' };
/** What kind of work this was. It is the first thing in every document, and nothing on the page can take it off. */
export const banner = (kind, text) => h('div', { class: 'origin ' + kind, role: 'note' }, h('p', null, inline(text)));

const part = (b, still, deeper) => ({
  h: () => h('h' + Math.min(6, Math.max(2, b.n) + deeper), null, inline(b.text)), p: () => h('p', null, inline(b.text)), md: () => md(b.text), note: () => banner(b.kind, b.text),
  list: () => h(b.ordered ? 'ol' : 'ul', null, b.items.map((x) => h('li', null, inline(x)))),
  facts: () => (b.rows.length ? h('dl', { class: 'facts' }, b.rows.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, inline(v))))) : null),
  table: () => { const num = (i) => (b.num?.includes(i) ? 'num' : null), bare = b.head.every((x) => !x); return h('div', { class: 'wide' }, h('table', null, bare ? null : h('thead', null, h('tr', null, b.head.map((x, i) => h('th', { class: num(i) }, x)))), h('tbody', null, b.rows.map((r) => h('tr', null, r.map((x, i) => h('td', { class: num(i) }, inline(x)))))))); },
  bars: () => h('figure', { class: 'plot-of' }, b.title ? h('figcaption', null, b.title) : null, bars(b.rows, { type: b.type, noun: '' })),
  quote: () => h('blockquote', null, md(b.text), b.by ? h('footer', null, b.by) : null),
  diagram: () => diagram(b.spec),
  code: () => h('details', { class: 'program' }, h('summary', null, b.title || 'The program'), still ? h('div', { class: 'codeblock' }, h('pre', { tabindex: '0' }, h('code', null, python(b.source)))) : codeBlock(b.source)),
  sample: () => h('div', { class: 'sample' }, h('h' + (3 + deeper), null, b.title), h('ol', null, b.steps.map((s) => h('li', null, h('strong', null, s.label), h('span', null, s.text))))),
})[b.t]?.() ?? null;
export const body = (doc, { still = false, deeper = 0 } = {}) => doc.blocks.map((b) => part(b, still, deeper)).filter(Boolean);
/** A whole document with its title. level: how deep the title sits on the page around it. */
export const sheet = (doc, { still = false, level = 1, id = null, extra = null } = {}) => h('article', { class: 'doc ' + doc.kind, id }, h('h' + level, { class: 'title' }, doc.title), body(doc, { still, deeper: level - 1 }), extra);

const FONTS = 'https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;700;800;900&family=Overpass+Mono:wght@400;500;600&display=swap';
let styles = null;
/** The page's own styles, so that a downloaded file looks the same without this site. */
async function style() { styles ??= (await Promise.all(['app.css', 'document.css'].map((f) => fetch(new URL('../../css/' + f, import.meta.url)).then((r) => (r.ok ? r.text() : ''))))).join('\n'); return styles; }

const safe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** Nodes in, one self-contained web page out. script: only our own fixed text, never anything typed in. */
export async function page(title, nodes, { script = '', kind = 'doc', about = '' } = {}) {
  const holder = h('div'); holder.append(...[nodes].flat(9).filter(Boolean)); holder.querySelectorAll('[tabindex]').forEach((x) => { if (!x.matches('pre')) x.removeAttribute('tabindex'); }); holder.querySelectorAll('button').forEach((x) => x.remove());
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${safe(title)}</title>
${about ? `<meta name="description" content="${safe(about)}">\n` : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<style>
${(await style()).replace(/<\/style/gi, '')}
</style>
</head>
<body class="paged ${kind}">
<main>${holder.innerHTML}</main>
${script ? `<script>${script}</script>\n` : ''}</body>
</html>
`;
}
export { ROAD };
