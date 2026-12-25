// The ready-made pieces on the build page: wherever the cursor is, Python can still read the program afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { BUILDS } from '../app/content/builds.js';
import { place, split } from '../app/js/py/pieces.js';

const entryOf = (b) => /def (\w+)\(/.exec(b.starter)[1], at = (source, line) => source.split('\n').slice(0, line + 1).join('\n').length;
/** Which of these programs Python cannot read. */
function unreadable(programs) {
  const check = 'import ast, json, sys\nbad = []\nfor name, source in json.load(sys.stdin):\n    try:\n        ast.parse(source)\n    except SyntaxError as e:\n        bad.append(f"{name}: {e.msg} in line {e.lineno}")\nprint(json.dumps(bad))';
  const r = spawnSync(process.env.PYTHON ?? 'python3', ['-I', '-c', check], { input: JSON.stringify(programs), encoding: 'utf8', maxBuffer: 1 << 26 }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout);
}

test('every piece fits into every program, wherever the cursor is', () => {
  const all = [];
  for (const [id, b] of Object.entries(BUILDS)) {
    const entry = entryOf(b), full = b.blocks.reduce((s, x) => place(s, x.code, { entry }).source, b.starter); all.push([`${id}, all of them`, full]);
    for (const x of b.blocks) for (const [state, source] of [['first version', b.starter], ['with all pieces', full]]) for (let line = -1; line < source.split('\n').length; line++) all.push([`${id}, “${x.title}” in the ${state}, cursor in line ${line + 1}`, place(source, x.code, { entry, cursor: line < 0 ? null : at(source, line) }).source]);
  }
  assert.ok(all.length > 3000); assert.deepEqual(unreadable(all).slice(0, 5), []);
});

test('helpers go above the function, steps go into it, and nothing is lost', () => {
  const source = 'import re\n\nLIST = [\n    "a",\n]\n\n# What it does\nasync def handle(msg, shop, ai):\n    """Says what it does."""\n    if msg:\n        shop.reply("Hi")\n    return\n', piece = 'import re\nfrom math import ceil\n\ndef half(x):\n    return ceil(x / 2)\n\n    # Inside:\n    if half(3):\n        shop.reply("Two")\n';
  assert.deepEqual(split(piece), { above: 'import re\nfrom math import ceil\n\ndef half(x):\n    return ceil(x / 2)', inside: '# Inside:\nif half(3):\n    shop.reply("Two")' });
  const end = place(source, piece, { entry: 'handle' }), lines = end.source.split('\n'); assert.equal(end.where, 'end'); assert.equal(lines.filter((l) => l === 'import re').length, 1, 'an import that is there already is not added again');
  const row = (text) => lines.findIndex((l) => l === text); assert.ok(row('def half(x):') < row('# What it does'), 'the comment stays with its function'); assert.ok(row('    if half(3):') > row('        shop.reply("Hi")')); assert.ok(row('    if half(3):') < row('    return'), 'nothing goes behind a return');
  assert.deepEqual(lines.slice(end.from, end.to + 1), ['    # Inside:', '    if half(3):', '        shop.reply("Two")'], 'the new lines can be shown');
  const inner = place(source, piece, { entry: 'handle', cursor: source.indexOf('shop.reply("Hi")') }); assert.equal(inner.where, 'cursor'); assert.match(inner.source, /\n {8}shop\.reply\("Hi"\)\n\n {8}# Inside:\n {8}if half\(3\):\n {12}shop\.reply\("Two"\)\n/);
  const first = place(source, piece, { entry: 'handle', cursor: source.indexOf('async def') }); assert.match(first.source, /"""Says what it does\."""\n\n {4}# Inside:/, 'what a function says about itself stays first');
  assert.deepEqual(place(source.replace('LIST', 'half'), piece, { entry: 'handle' }).twice, ['half']); assert.equal(place('x = 1\n', piece, { entry: 'handle' }), null);
});
