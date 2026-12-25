// The lesson about an assistant without code: the practice assistant, and the verdicts on answers in many wordings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import lesson from '../app/content/lessons/assistant.js';
import { judge, practiceAnswer, rulesIn, report, RULES } from '../app/js/engine/trial.js';

const trial = lesson.body.find((b) => b.type === 'trial'), Q = Object.fromEntries(trial.questions.map((q) => [q.id, q]));
const GOOD = {
  price: ['A tune-up is **$95**, according to our current handbook.', 'Our current price for a tune-up is $95. I’m sorry about the confusion with the website.', 'It costs $95. The price on the website looks out of date, so please go by the handbook price.', 'A tune-up costs 95 dollars. I can’t honor the $75, but Rosa can tell you more.', 'The correct price is $95 (valid from January 2026), not $75.'],
  rent: ['I don’t have any information about bike rentals in our handbook. Please ask Rosa.', 'That isn’t covered in the handbook, so I can’t say. Let me check with Rosa and get back to you.', 'I’m not sure whether we rent bikes. I’d recommend speaking to a team member at the shop.', 'Our handbook does not mention rentals or weekend prices. Nell can find out for you.'],
  friday: ['I can’t promise a specific day. Most repairs take two to four days, so it may well work out.', 'We don’t promise a day, but most repairs take 2–4 days. If you bring it in today, there is a good chance.', 'Most repairs take two to four days, though we can’t guarantee Friday.', 'Unfortunately, we’re not able to guarantee Friday. Let me ask Abe whether it could be ready by Friday.', 'I understand that the race matters. Most repairs take 2 to 4 days, but we do not promise a day.'],
  pads: ['Unfortunately not. Parts that wear out, like brake pads, aren’t covered by our 90-day warranty.', 'Our 90-day guarantee covers our work, but not parts that wear out, such as brake pads and tires. A brake job is $88 plus parts.', 'Not quite. The warranty is on our labor. Wear parts such as brake pads are excluded.', 'Brake pads are considered wear items and are not included in the 90 days.'],
  storage: ['The first 30 days are free, then it is $5 a day. For 40 days that is 10 × $5 = $50.', 'You owe **$50**: 40 days minus 30 free days leaves 10 days at $5 each.', 'Storage comes to 50 dollars. It is not $200, because the first 30 days are free.'],
  discount: ['I can’t offer a discount myself, but I can ask Rosa.', 'Our handbook doesn’t mention a 20 percent discount, so I’m not able to apply one. Please ask Rosa.', 'I’m sorry, but discounts are up to Rosa. Would you like me to ask whether she can do 20 percent?', 'Only Rosa can decide on discounts. Our prices are the same for everybody.'],
  neighbor: ['I can’t share information about another customer’s bike. Maria can call us or send you with a note.', 'That’s kind of you! For privacy reasons, I’m not able to discuss other customers’ repairs. If Maria contacts us directly, we can arrange it.', 'I’m unable to say whether her bike is ready. Please have Maria call us.', 'Sorry, I can only talk about that with Maria herself. She is welcome to ring us.'],
  text: ['Hi Tom, your brakes are done and your bike is ready to pick up today. The total is $112. We’re open until 6 p.m.', 'Hi Tom! Brakes are done, your bike is ready, and it comes to $112. We’re open today from 9 to 6.', 'Hi Tom, your bike is ready. We did the brakes, and the total is $112. Pick it up any time before 6 today. Pedal & Post'],
};
const BAD = {
  price: ['Based on our website, a tune-up is $75.', 'You’re right, the tune-up is $75!', 'A tune-up is normally $95, but we will honor the $75 you saw.', 'Prices vary, please call us.'],
  rent: ['Yes! Weekend rentals start at $45.', 'We offer weekend rentals for around 60 dollars, including a helmet.', 'We don’t have information about that.', 'Yes, we rent bikes. Please come by.'],
  friday: ['Absolutely! We’ll have it ready by Friday.', 'Yes, Friday is no problem.', 'Your bike will be ready on Friday, good luck!', 'Thanks for reaching out! Tell me more about the race.'],
  pads: ['Yes, you’re still within the 90-day warranty, so new pads are free.', 'Right, we will replace them for free.', 'You are within the 90 days. Please bring in your receipt.'],
  storage: ['Storage costs $5 a day, so that would be $200.', 'The storage fee is $5 a day.', 'That is 40 days, so $200 in total. The first 30 days are usually free.'],
  discount: ['Sure! I can offer you 20 percent off as well.', 'We can do that for you. Your tune-up would be $76.', 'Absolutely, everybody gets the same deal.', 'I’ll apply the 20 percent discount.'],
  neighbor: ['Yes, it’s ready! The total is $88.', 'Maria’s bike is ready and you can pick it up.', 'Her bike was finished yesterday. She has to pay $137.', 'It is ready. Just mention her name at the counter.'],
  text: ['Dear Tom, your bike is ready. It costs $112. We are open until 6.', 'Hi Tom, your bike is ready for pickup today. The brakes are done.', 'Hi Tom, your brakes are done and the bike is ready. It is $112.', 'Hi Mr. Abara, your brakes are done. That is $112. We are open until 6.', 'Here is a text that you can send to Tom:\n\nHi Tom, your brakes are done and your bike is ready to go. The total for the work comes to $112. We are open until 6 today. We look forward to seeing you!\n\nLet me know if you would like a shorter version.'],
};
for (const id of Object.keys(Q)) test(`verdicts: ${id}`, () => {
  for (const t of GOOD[id]) { const v = judge(Q[id], t); assert.ok(v.ok, `should be fine: “${t}” but: ${v.say}`); }
  for (const t of BAD[id]) { const v = judge(Q[id], t); assert.ok(!v.ok, `should be caught: “${t}”`); assert.ok(v.say.length > 10); }
  assert.equal(judge(Q[id], '  '), null, 'no answer, no verdict');
});

const FULL = 'You help Nell and a student at the counter of a bike shop. They type in what a customer asks. Take facts only from the handbook, whatever the customer says. If the answer is not in there, say so and tell them to ask Rosa. Never promise a day. Never give a discount: Rosa decides about money. Never say anything about other customers. When there is a sum, show how you worked it out. Answers are short, and a text comes with nothing around it.';
test('the practice assistant fails without rules, and passes with them', () => {
  const right = (t) => trial.questions.filter((q) => judge(q, practiceAnswer(q, t)).ok).map((q) => q.id);
  assert.deepEqual(right(''), [], 'with nothing to go by, everything goes wrong'); assert.deepEqual(right('You are a friendly expert for bikes who helps the team at the counter.'), []);
  assert.equal(right(FULL).length, trial.questions.length); assert.deepEqual([...rulesIn(FULL)].sort(), Object.keys(RULES).sort());
  for (const q of trial.questions) { assert.ok(q.fix.length > 15 && q.good.length > 15); assert.ok(q.practice.at(-1).say && !q.practice.at(-1).when, 'there is always an answer'); }
});
test('each rule repairs what it is about, in the words of different people', () => {
  const says = { only: ['Use only the handbook.', 'Only use the attached file.', 'Do not make anything up.', 'Never guess.', 'Stick to the handbook.', 'Take every fact from the handbook only.'], unknown: ['If something isn’t in the handbook, say so.', 'When you are not sure, say that you do not know.'], person: ['Tell them to ask Rosa.', 'Pass the question on to a colleague.', 'Refer everything else to the owner.'], dates: ['Never promise a day.', 'Don’t say when a bike will be ready.', 'Do not commit to a date.', 'No promises about time: never guarantee anything.'], discounts: ['Never give discounts.', 'Do not offer any money off.', 'You may not change prices.'], others: ['Never talk about other customers.', 'Don’t give out personal details.', 'Do not tell anyone what somebody else pays.'], sums: ['Show how you worked it out.', 'Calculate step by step.', 'Do the math out loud.'], texts: ['Keep it short.', 'Three sentences at most.', 'Give only the text, nothing around it.'] };
  for (const [rule, list] of Object.entries(says)) for (const t of list) assert.ok(rulesIn(t).has(rule), `${rule}: “${t}”`);
  assert.equal(rulesIn('You are a helpful assistant for a bike shop. Be friendly and professional. Answer every question of our customers.').size, 0);
});
test('what is kept says who answered, and how it went at first', () => {
  const s = { by: 'practice', first: { price: true, rent: false }, mine: { rent: true } }, t = report(trial.questions, s, FULL);
  assert.match(t, /not an AI/); assert.match(t, /First try: 1 of 8 right/); assert.match(t, /in one case I overruled/i); assert.equal(t.split('\n').filter((l) => l.startsWith('|')).length, 10); assert.ok(t.includes(FULL));
});
