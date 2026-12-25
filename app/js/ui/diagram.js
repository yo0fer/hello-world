// How the parts of a solution fit together, drawn from the same description the documents use.
// Two layouts of one drawing: side by side where there is room, one below the other on a phone.
import { esc, drawing, h } from './dom.js';

const LIGHT = { '--go': '#006747', '--panel': '#ffffff', '--ink': '#000000', '--soft': '#4a5550', '--well': '#eef1ee', '--line': '#c3cbc5', '--info': '#0a4d8c', '--info-wash': '#dfebf7', '--caution': '#ffc82e' };
/** Break a text into lines that fit. Overpass is about half as wide as it is high. */
const wrap = (text, width, size = 15) => { const most = Math.max(6, Math.floor(width / (size * 0.51))), out = ['']; for (const w of String(text).split(/\s+/)) { if (out.at(-1) && (out.at(-1) + ' ' + w).length > most) out.push(w); else out[out.length - 1] += (out.at(-1) ? ' ' : '') + w; } return out; };
const STYLE = { start: ['var(--panel)', 'var(--ink)', 'var(--ink)'], program: ['var(--go)', '#ffffff', '#ffffff'], ai: ['var(--info-wash)', 'var(--info)', 'var(--ink)'], system: ['var(--well)', 'var(--line)', 'var(--ink)'], people: ['var(--caution)', '#000000', '#000000'] };

/** One box: a bold heading and small lines below it. Returns its height and a function that draws it. */
function box(kind, title, lines, w) {
  const [fill, stroke, ink] = STYLE[kind], head = wrap(title, w - 30, 16.5), body = lines.flatMap((l) => wrap(l, w - 30).map((x, i) => [x, i])), height = 17 + head.length * 20 + (body.length ? 4 + body.length * 19 : 0) + 11;
  return { height, draw: (x, y) => `<g><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${height - 2}" rx="8" fill="${fill}" stroke="${kind === 'program' ? 'var(--go)' : stroke}" stroke-width="2"/>${kind === 'program' ? `<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${height - 10}" rx="5" fill="none" stroke="#ffffff" stroke-width="1.5"/>` : ''}${head.map((t, i) => `<text x="${x + 15}" y="${y + 29 + i * 20}" font-size="16.5" font-weight="700" fill="${ink}">${esc(t)}</text>`).join('')}${body.map(([t, i], n) => `<text x="${x + 15}" y="${y + 29 + head.length * 20 + 3 + n * 19}" font-size="15" fill="${ink}">${esc(i ? t : t)}</text>`).join('')}</g>` };
}
const tip = (x, y, way) => `<path d="${{ right: `M${x} ${y}l-9-5.500v11z`, left: `M${x} ${y}l9-5.500v11z`, down: `M${x} ${y}l-5.500-9h11z`, up: `M${x} ${y}l-5.500 9h11z` }[way]}" fill="var(--ink)"/>`, line = (d) => `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
const does = (s) => [s.reads.length ? `Reads ${s.reads.join(', ')}` : null, s.writes.length ? s.writes.join(', ').replace(/^./, (c) => c.toUpperCase()) : null].filter(Boolean);
export const inWords = (spec) => `${spec.start}. ${spec.ai.length ? `An AI ${spec.ai.join(', ')}. ` : ''}The program uses: ${spec.systems.map((s) => s.name).join(', ')}.${spec.people.length ? ` It passes work to: ${spec.people.join(', ')}.` : ''}`;

/** The drawing as SVG text. still: with fixed colors, for a file that stands on its own. */
export function markup(spec, { narrow = false, still = false } = {}) {
  let W, H, art = '';
  const mind = (w) => (spec.ai.length ? box('ai', 'AI model', spec.ai.map((x) => x.replace(/^./, (c) => c.toUpperCase())), w) : null), team = (w) => (spec.people.length ? box('people', 'People', spec.people.map((x) => x.replace(/^./, (c) => c.toUpperCase())), w) : null);
  if (narrow) {
    W = 340; const trunk = 16, x = 44, w = W - x, start = box('start', spec.start, [], W), prog = box('program', 'The program', spec.steps, W), rest = [[mind(w), 'both'], ...spec.systems.map((s) => [box('system', s.name, does(s), w), s.reads.length && s.writes.length ? 'both' : s.writes.length ? 'out' : 'in']), [team(w), 'out']].filter(([b]) => b);
    let y = 0; art += start.draw(0, y); y += start.height; art += line(`M${W / 2} ${y}V${y + 22}`) + tip(W / 2, y + 26, 'down'); y += 26; art += prog.draw(0, y); y += prog.height; const from = y; let last = y;
    for (const [b, way] of rest) { y += 12; const mid = y + b.height / 2; art += b.draw(x, y) + line(`M${trunk} ${mid}H${x - (way === 'in' ? 2 : 8)}`) + (way !== 'in' ? tip(x - 1, mid, 'right') : '') + (way !== 'out' ? tip(trunk + 2, mid, 'left') : ''); last = mid; y += b.height; }
    art = line(`M${trunk} ${from}V${last}`) + art; H = y + 2;
  } else {
    W = 900; const a = 196, b = 268, c = 268, bx = 270, cx = W - c, start = box('start', spec.start, [], a), prog = box('program', 'The program', spec.steps, b), ai = mind(b), people = team(b), sys = spec.systems.map((s) => ({ s, b: box('system', s.name, does(s), c) })), gap = 38;
    const middle = (ai ? ai.height + gap : 0) + prog.height + (people ? people.height + gap : 0), right = sys.reduce((n, x) => n + x.b.height + 10, -10); H = Math.max(middle, right, start.height) + 4;
    let y = (H - middle) / 2; if (ai) { art += ai.draw(bx, y); y += ai.height; art += line(`M${bx + b / 2} ${y + 8}V${y + gap - 8}`) + tip(bx + b / 2, y + 1, 'up') + tip(bx + b / 2, y + gap - 1, 'down'); y += gap; }
    const mid = y + prog.height / 2; art += prog.draw(bx, y) + start.draw(0, mid - start.height / 2) + line(`M${a} ${mid}H${bx - 8}`) + tip(bx - 1, mid, 'right'); y += prog.height;
    if (people) { art += line(`M${bx + b / 2} ${y}V${y + gap - 8}`) + tip(bx + b / 2, y + gap - 1, 'down') + people.draw(bx, y + gap); }
    if (sys.length) { const tx = cx - 48; let at = (H - right) / 2; const mids = []; for (const { s, b: k } of sys) { const m = at + k.height / 2; mids.push(m); art += k.draw(cx, at) + line(`M${tx} ${m}H${cx - (s.writes.length ? 8 : 2)}`) + (s.writes.length ? tip(cx - 1, m, 'right') : '') + (s.reads.length ? tip(tx + 4, m, 'left') : ''); at += k.height + 10; } art = line(`M${bx + b} ${mid}H${tx}`) + line(`M${tx} ${Math.min(mid, ...mids)}V${Math.max(mid, ...mids)}`) + art; }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Math.ceil(H)}" width="${W}" height="${Math.ceil(H)}" class="${narrow ? 'thin' : 'broad'}" role="img" aria-label="${esc(inWords(spec))}" font-family="Overpass, 'Highway Gothic', Arial, sans-serif">${still ? `<rect width="100%" height="100%" fill="#ffffff"/>` : ''}${art}</svg>`;
  return still ? svg.replace(/var\((--[\w-]+)\)/g, (_, k) => LIGHT[k] ?? '#000000') : svg;
}
export const diagram = (spec) => h('figure', { class: 'diagram' }, drawing(markup(spec)), drawing(markup(spec, { narrow: true })));
