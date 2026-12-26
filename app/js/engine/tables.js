// Tables are what the learner sees: rows from the client's own software, with types so they can be explored.

/** columns: "key|Label|type" strings. dated: the date that counts for "per month", when it is not the first one. False for a list that does not run over a time. Types: datetime, date, category, yesno, text, id, number, money, percent. */
export function addTable(ctx, { id, title, noun, system, about, columns, dated }, rows) {
  ctx.tables[id] = {
    id, title, noun: noun ?? title.toLowerCase(), system, about, ...(dated == null ? {} : { dated }),
    columns: columns.map((c) => { const [key, label, type = 'text'] = c.split('|'); return { key, label, type }; }),
    rows,
  };
  return ctx.tables[id];
}

export function csv(table) {
  const cell = (v) => {
    const text = v == null ? '' : String(v);
    // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
    const safe = /^[=+@]/.test(text) || (/^-/.test(text) && Number.isNaN(Number(text))) ? "'" + text : text;
    return /[",\n]/.test(safe) ? '"' + safe.replace(/"/g, '""') + '"' : safe;
  };
  return [table.columns.map((c) => cell(c.label)).join(','), ...table.rows.map((r) => table.columns.map((c) => cell(r[c.key])).join(','))].join('\n');
}
