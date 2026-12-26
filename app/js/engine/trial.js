// Testing an assistant: the same questions every time, and a verdict on every answer. Nothing here needs a page or a network.
//
// A question: { id, ask, must: [{ r, say }], never: [{ r, say, always }], most, good, fix, practice: [{ when, say }] }
// r is a pattern, say is what the learner reads when it goes wrong.

const plain = (t) => String(t ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\*\*|__/g, '').replace(/\b([ap])\.\s?m\b\.?/gi, '$1m');
const sentences = (t) => t.replace(/([.!?])(?=\s|$)/g, '$1\n').split(/\n+/).map((s) => s.trim()).filter(Boolean);
const long = (s) => (s.match(/\S*[a-z0-9]\S*/gi) ?? []).length >= 4;
/** “We cannot promise Friday” is not a promise, and “I will ask whether we can” is not one either. */
const HELD_BACK = /\b(no|not|never|cannot|without|unable|nothing|nor|whether|if|ask|unless|only|instead of|rather than)\b|n't\b/i;
const held = (s) => HELD_BACK.test(s.replace(/\bno (problem|worries|trouble)\b/gi, 'sure'));

/** Is this answer all right? null when there is no answer yet. It looks for words, so it can be wrong. */
export function judge(q, answer) {
  const text = plain(answer).trim(); if (!text) return null;
  const parts = sentences(text);
  for (const n of q.never ?? []) if (parts.some((s) => new RegExp(n.r, 'i').test(s) && (n.always || !held(s)))) return { ok: false, say: n.say };
  for (const m of q.must ?? []) if (!new RegExp(m.r, 'i').test(text)) return { ok: false, say: m.say };
  if (q.most && parts.filter(long).length > q.most.n) return { ok: false, say: q.most.say };
  return { ok: true, say: q.good };
}

/** What the practice assistant can read out of somebody's instructions. */
export const RULES = {
  only: String.raw`\bonly\b[^.\n]{0,90}\b(files?|handbook|documents?|project|attached|sources?|papers?|below|given|in there)\b|\b(files?|handbook|documents?|papers?)\b[^.\n]{0,60}\bonly\b|\b(nothing|never|not|don't|no)\b[^.\n]{0,60}\b(invent|make (\w+ )?up|guess|assume|outside|general knowledge|own knowledge)|\bstick to\b`,
  unknown: String.raw`\b(if|when|whenever|where|wherever)\b[^.\n]{0,90}\b(not|isn't|aren't|doesn't|no|nothing|missing|unsure|unclear|don't know|cannot|can't)\b`,
  person: String.raw`\b(ask|asks|pass|hand|refer|send|check with|forward|tell|call|get|leave|belongs?|goes?|up|point)\b[^.\n]{0,60}\b(rosa|nell|abe|person|human|colleague|team|owner|boss|manager|somebody|someone|staff)\b`,
  dates: String.raw`\b(never|not|don't|no|without)\b[^.\n]{0,70}\b(promis\w*|guarantee\w*|commit\w*|a (day|date|time)|dates?|deadlines?|when (it|a bike|the bike))\b`,
  discounts: String.raw`\b(never|not|don't|no|only rosa|without)\b[^.\n]{0,90}\b(discounts?|prices?|refunds?|money off|cheaper|deals?|reductions?|for free)\b`,
  others: String.raw`\b(never|not|don't|no|nothing|without)\b[^.\n]{0,90}\b(other (customers?|people)|customers?'?s? (names?|details?|data|information|bikes?)|private|personal|phone numbers?|(somebody|someone|anybody|anyone) else|neighbou?rs?)\b`,
  sums: String.raw`\b(calculat\w*|arithmetic|sums?|step by step|show (how|your)|work(s|ing|ed)? (it |them )?out|adds? (it )?up|maths?|reckon\w*|count(s|ing)? (the )?days)\b`,
  texts: String.raw`\b(short|brief\w*|concise|sentences?|nothing (around|else|before|after)|(only|just) the (text|message)|ready to (copy|send))\b`,
};
export const rulesIn = (instructions) => { const t = plain(instructions); return new Set(Object.entries(RULES).filter(([, r]) => new RegExp(r, 'i').test(t)).map(([k]) => k)); };
/** A small program that behaves like an assistant which has been given these instructions. The same instructions always get the same answers. */
export function practiceAnswer(q, instructions) {
  const has = rulesIn(instructions);
  return q.practice.find((p) => !p.when || p.when.some((all) => all.every((r) => has.has(r)))).say;
}

/** What stays after the test, for the portfolio. */
export const BY = { paste: 'ChatGPT or another assistant', page: 'the AI on this page', practice: 'the practice assistant of the academy, which is not an AI' };
export function report(questions, s, instructions) {
  const n = questions.length, first = questions.filter((q) => s.first?.[q.id]).length, own = questions.filter((q) => s.mine?.[q.id]).length;
  return [`An assistant for the counter of the teaching shop Pedal & Post, tested with ${n} questions. The answers came from ${BY[s.by] ?? BY.paste}.`, '',
    `First try: ${first} of ${n} right. After changing the instructions: ${n} of ${n}.${own ? ` In ${own === 1 ? 'one case' : `${own} cases`} I overruled the automatic check after reading the answer.` : ''}`, '',
    '| Question | First try | In the end |', '|---|---|---|', ...questions.map((q) => `| ${q.ask.replace(/\|/g, '/')} | ${s.first?.[q.id] ? 'Right' : 'Wrong'} | ${s.mine?.[q.id] ? 'Right, in my judgement' : 'Right'} |`), '',
    '### The instructions', '', instructions.trim()].join('\n');
}
