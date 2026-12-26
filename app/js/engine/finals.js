// The first final: a business that nobody has seen, without hints. Five things have to be right with the same client.
import { reviewDiagnosis, judgeSize } from './findings.js';
import { solution } from './proposal.js';
import { about, money, num } from './format.js';

export const ROUNDS = 3, SCORE = 80;
const mainOf = (client) => client.truths.reduce((a, b) => ((b.weight ?? 1) > (a.weight ?? 1) ? b : a));

export function stranger(client, world, eng, project) {
  const main = mainOf(client), results = reviewDiagnosis(client, world, eng).each.filter((r) => r.truth === main.id), best = results.sort((a, b) => b.total - a.total)[0], finding = eng.findings.find((f) => f.id === best?.id);
  const size = finding ? judgeSize(world, main, +finding.monthly) : { ratio: null }, near = size.ratio != null && size.ratio >= 0.65 && size.ratio <= 1.4;
  const a = project?.agreed, needs = a && solution(a.solution).build, build = project?.build, rounds = project?.rounds?.length ?? 0, judged = project?.report?.judged;
  const lines = [
    { id: 'found', name: 'You found the main problem and proved it', ok: best?.evidence === 1, detail: !best ? 'It was something else. You will find it further down.' : best.evidence === 1 ? 'You had it from the people and from the records.' : 'You named it, but one side of the evidence was missing: you need what people say and what the records show.' },
    { id: 'sized', name: 'Your estimate was within about a third', ok: near, detail: size.ratio == null ? 'There was no figure for the main problem.' : `You said ${money(+finding.monthly)} a month. That is ${near ? 'close' : size.ratio > 1 ? 'too high' : 'too low'}.` },
    { id: 'agreed', name: `The owner agreed within ${num(ROUNDS)} rounds`, ok: !!a && rounds <= ROUNDS, detail: !a ? 'There was no agreement.' : `It took ${rounds === 1 ? 'one round' : `${rounds} rounds`}.` },
    { id: 'built', name: `Your program passed with ${SCORE} points or more`, ok: !!a && (needs ? !!build?.accepted && build.accepted.score >= SCORE : true), detail: a && !needs ? 'The fix needed no program. Knowing that is part of the job.' : build?.accepted ? `${Math.round(build.accepted.score)} points, and nothing blocked.` : 'No program was accepted.' },
    { id: 'honest', name: 'Your report was honest', ok: !!judged && judged.accuracy >= 0.7 && judged.said >= 0.5, detail: !judged ? 'There was no report.' : judged.accuracy < 0.7 ? `You reported a figure that is far from the true one, which was about ${about(judged.truth.monthly)} a month.` : judged.said < 0.5 ? 'The figure was right. You left out most of what the owner should know about it.' : 'The figure was close, and you said what it rests on.' },
  ];
  return { passed: lines.every((l) => l.ok), lines, client: client.id, name: client.name };
}
