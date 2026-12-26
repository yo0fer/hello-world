// Invented clients from the first conversation to the last report, with programs that were never written for them.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { makeClient } from '../app/js/engine/generator.js';
import { toTrade } from '../app/js/engine/makers/custom.js';
import { filled } from '../app/js/engine/sealed.js';
import { solution } from '../app/js/engine/proposal.js';
import { truth } from '../app/js/engine/pilot.js';
import { stranger } from '../app/js/engine/finals.js';
import { startPython } from '../lab/python-host.mjs';
import { investigate, negotiate, offer, deliver, report, sealedSolution } from './play.mjs';
import { WISHES } from './wishes.mjs';

let python; before(async () => { python = await startPython(); }); after(() => python?.stop());
const main = (client) => client.truths.reduce((a, b) => (b.weight > a.weight ? b : a));
async function play(client) {
  const g = investigate(client, main(client).id), project = offer(g), agreed = negotiate(g, project); assert.ok(agreed, `${client.name} said no: ${JSON.stringify(project.rounds.at(-1)?.lines)}`);
  const s = solution(agreed.solution), source = s.build ? filled(sealedSolution('any', s.surface), client.fill) : null; if (source) assert.ok(!/%%\w+%%/.test(source), `${client.name}: a gap in the worked program`);
  await deliver(g, project, { python, source }); report(g, project); return { ...g, project };
}
function sound({ client, project }) {
  const where = `${client.industry} (${client.seed})`, t = truth(project), b = project.build;
  if (b) { assert.ok(b.accepted, `${where}: ${b.tests.checks.filter((c) => !c.passed).map((c) => c.name).join('; ')}`); assert.ok(b.accepted.score >= 80, `${where}: ${b.accepted.score} points`); }
  assert.ok(t.monthly > project.agreed.monthly, `${where}: worth ${Math.round(t.monthly)} a month, costs ${project.agreed.monthly}`);
}

for (const [kind, seed] of [['pest', 'a'], ['vet', 'b'], ['tortillas', 'c'], ['garden', 'd']]) test(`an invented client can be helped: ${kind}`, async () => { const { client } = makeClient({ seed: `play-${seed}`, kind, tier: 2 }); sound(await play(client)); });
for (const family of Object.keys(WISHES)) test(`a described business can be helped: ${WISHES[family].industry.toLowerCase()}`, async () => { const { client } = makeClient({ seed: `described-${family}`, trade: toTrade(family, WISHES[family]).trade, tier: 2 }); sound(await play(client)); });

test('the first final is passed only when all five are right', async () => {
  const { client } = makeClient({ seed: 'final', kind: 'electrical', tier: 3 }), g = await play({ ...client, final: true }), result = () => stranger(g.client, g.world, g.eng, g.project), failed = () => result().lines.filter((l) => !l.ok).map((l) => l.id);
  assert.deepEqual(failed(), []); assert.ok(result().passed);
  const f = g.eng.findings[0], keep = { ...f }, once = (change, undo, id) => { change(); assert.deepEqual(failed(), [].concat(id)); assert.ok(!result().passed); undo(); };
  once(() => { f.monthly = keep.monthly * 4; }, () => { f.monthly = keep.monthly; }, 'sized');
  once(() => { f.pins = keep.pins.filter((id) => g.eng.pins.find((p) => p.id === id).person); }, () => { f.pins = keep.pins; }, 'found');
  once(() => { f.mechanism = 'cost-creep'; }, () => { f.mechanism = keep.mechanism; }, ['found', 'sized']);
  const rounds = g.project.rounds; once(() => { g.project.rounds = [...rounds, ...rounds, ...rounds, ...rounds].slice(0, 4); }, () => { g.project.rounds = rounds; }, 'agreed');
  const score = g.project.build.accepted; once(() => { g.project.build.accepted = { ...score, score: 79 }; }, () => { g.project.build.accepted = score; }, 'built');
  const judged = g.project.report.judged; once(() => { g.project.report.judged = { ...judged, accuracy: 0.4 }; }, () => { g.project.report.judged = judged; }, 'honest');
  assert.ok(result().passed); assert.ok(stranger(g.client, g.world, g.eng, null).lines.filter((l) => l.ok).length === 2);
});
