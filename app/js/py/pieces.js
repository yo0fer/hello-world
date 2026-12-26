// Puts a ready-made piece of Python into a learner's program, so that Python can still read the program afterwards.
// Imports, lists and helper functions go above the main function. Indented lines go into it, at the cursor or at its end.
const pad = (line) => /^ */.exec(line)[0].length, blank = (line) => !line.trim();
const indent = (text, by) => text.split('\n').map((l) => (blank(l) ? '' : ' '.repeat(by) + l)).join('\n');
const names = (text) => [...text.matchAll(/^(?:([A-Za-z_]\w*) *=(?!=)|(?:async +)?def +([A-Za-z_]\w*))/gm)].map((m) => m[1] ?? m[2]);

/** What belongs above the function, and what belongs inside of it. The second comes back without its indentation. */
export function split(code) {
  const above = [], inside = [];
  for (const part of code.replace(/\s+$/, '').split(/\n[ \t]*\n/)) (part.startsWith(' ') ? inside : above).push(part);
  const text = inside.join('\n\n'), base = Math.min(...text.split('\n').filter((l) => !blank(l)).map(pad));
  return { above: above.join('\n\n'), inside: text.split('\n').map((l) => l.slice(base)).join('\n') };
}

/** The last line of the statement that begins in this line. Brackets and long texts may run over several lines. */
function endOf(lines, i, last) {
  let depth = 0, long = null;
  for (let n = i; n <= last; n++) {
    for (const m of lines[n].matchAll(/"""|'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#.*|[([{]|[)\]}]/g)) { const t = m[0]; if (long) { if (t === long) long = null; } else if (t === '"""' || t === "'''") long = t; else if (/^[([{]$/.test(t)) depth++; else if (/^[)\]}]$/.test(t)) depth--; }
    if (depth <= 0 && !long) return n;
  }
  return last;
}

/**
 * entry: the name of the function that the simulator calls. cursor: a position in the text, or null when nobody has clicked into it.
 * Returns { source, from, to, where, twice } with the lines that are new, or null when the function cannot be found.
 */
export function place(source, code, { entry, cursor = null }) {
  const { above, inside } = split(code), lines = source.replace(/\s+$/, '').split('\n'), isEntry = new RegExp(`^(async +)?def +${entry}\\b`); let at = lines.findIndex((l) => isEntry.test(l)); if (at < 0) return null;
  let line = cursor == null ? -1 : source.slice(0, cursor).split('\n').length - 1, from = -1, to = -1, where = 'above'; const twice = above ? names(above).filter((n) => names(source).includes(n)) : [];
  if (inside) {
    let begin = endOf(lines, at, lines.length - 1) + 1, end = begin; while (end < lines.length && (blank(lines[end]) || pad(lines[end]) > 0 || lines[end].startsWith('#'))) end++;
    while (end > begin && (blank(lines[end - 1]) || pad(lines[end - 1]) === 0)) end--; // the last line that belongs to the function
    if (/^ *("""|''')/.test(lines[begin] ?? '')) begin = endOf(lines, begin, end - 1) + 1; // what the function says about itself stays first
    const steps = []; for (let i = begin; i < end;) { const last = endOf(lines, i, end - 1); if (!blank(lines[i])) steps.push({ i, last, pad: pad(lines[i]) }); i = last + 1; }
    where = line >= at && line < Math.max(end, at + 1) ? 'cursor' : 'end';
    let here = where === 'cursor' ? steps.findLast((s) => s.i <= line) : steps.at(-1), by = 4, row = begin;
    if (where === 'end') { while (here && here.pad > 4) here = steps.findLast((s) => s.i < here.i); row = end; if (here && /^ *(return|raise)\b/.test(lines[here.i])) row = here.i; } // nothing after a return is ever reached
    else if (here) { by = here.pad; row = here.last + 1; if (/^ *(return|raise|continue|break)\b/.test(lines[here.i])) row = here.i; else if (/^[^#]*:\s*(#.*)?$/.test(lines[here.last])) by += 4; else { const next = steps.find((s) => s.i > here.i); if (next && next.pad > by) by = next.pad; } }
    const text = indent(inside, by).split('\n'), air = [row > 0 && !blank(lines[row - 1]) && pad(lines[row - 1]) >= by ? [''] : [], row < lines.length && !blank(lines[row]) ? [''] : []];
    lines.splice(row, 0, ...air[0], ...text, ...air[1]); from = row + air[0].length; to = from + text.length - 1;
  }
  if (above) {
    const has = new Set(lines.filter((l) => /^(import|from) /.test(l))), text = above.split('\n').filter((l) => !has.has(l)).join('\n').replace(/^\s*\n/, '').split('\n'); if (text.join('').trim()) {
      while (at > 0 && lines[at - 1].startsWith('#')) at--; const gap = at > 0 && !blank(lines[at - 1]) ? [''] : [], more = [...gap, ...text, '', '']; lines.splice(at, 0, ...more);
      if (from >= 0) { from += more.length; to += more.length; } else { from = at + gap.length; to = from + text.length - 1; }
    }
  }
  return { source: lines.join('\n') + '\n', from, to, where, twice };
}
