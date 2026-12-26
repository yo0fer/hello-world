const G = (group, n, back) => Array.from({ length: n }, (_, i) => ({ group, came_back: i < back }));
const ROWS = [...G('text', 150, 27), ...G('no text', 50, 5)];

export default {
  why: 'Anybody can say that it worked. The people who get invited back are the ones whose numbers survive a skeptical question, such as: “Would that not have happened anyway?”',
  competencies: ['measurement'],
  outcomes: ['Take the season out of a before-and-after comparison', 'Keep a small group aside, and work out the real difference', 'Refuse credit that is not yours', 'Write results that an owner believes'],
  body: [
    `## “After” is not the same as “because of”

The texts have been running at Pedal & Post for four weeks. Before, 21 people a month were sent away because the hooks were full. In September it was nine. Twelve fewer! Is that your doing?

Some of it. September is always quieter than July. When fewer bikes come in, the hooks are emptier, text or no text. So the question is never “what changed?”. It is **“what changed, compared with what would have happened without me?”**`,
    { type: 'number', id: 'season', ask: 'Last year, 25 percent fewer people came in September than in the summer months, and nothing else had changed. How many would have been sent away this September without the texts?', unit: 'people', answer: 21 * 0.75, within: 0.6, hint: 'Take a quarter off 21.', near: [{ v: 21 * 0.25, within: 0.3, say: 'That is the quarter itself. Take it away from 21.' }], why: 'About sixteen. This is what you compare with, not 21.' },
    { type: 'number', id: 'fair', ask: 'Nine were sent away in September. How many fewer is that, fairly compared?', unit: 'people', answer: 21 * 0.75 - 9, within: 0.6, hint: 'What would have happened, less what did happen.', near: [{ v: 12, within: 0.2, say: 'This is the difference to the summer. Compare with a September without texts.' }], why: 'Seven, not twelve. It is still a good result, and nobody can take it away from you.' },
    `## Four ways to compare

| Comparison | How good | What it still misses |
|---|---|---|
| Before and after | Weak | Season, weather, a competitor closing, luck |
| Before and after, adjusted for how busy it was | Better | Everything else that changed at the same time |
| Look at each case: would this one have happened anyway? | Good | Your own wish for a yes |
| **A group that did not get it, chosen at random** | Best | Very little, if the groups are large enough |

The last one sounds like a laboratory. In practice it is one line in your program: one customer in four gets no message for the first month.`,
    `## The group that got nothing

In October, Rosa wants to win back people who have not been in for a year. She has 200 of them. You suggest texting 150 and leaving 50 in peace, chosen by drawing lots. All of them had agreed to receive offers.

After a month, 27 of the 150 have come back. And so have 5 of the 50 who heard nothing at all.`,
    { type: 'quiz', id: 'anyway', ask: 'How many came back because of the text?', options: [
      { t: 'About 12 of the 27', ok: true, why: '10 percent came back without a text, so about 15 of the 150 would have come anyway. 27 less 15 is 12.' },
      { t: '27', why: 'This is how such results are usually reported. More than half of them were coming anyway.' },
      { t: '22, which is 27 less 5', why: 'The groups are not the same size. Compare the shares: 18 percent and 10 percent.' },
    ] },
    { type: 'lab', id: 'effect', title: 'The real difference', data: { ROWS }, task: `Write \`effect(rows)\`. Each row looks like \`{"group": "text", "came_back": True}\`, and the group is \`"text"\` or \`"no text"\`. Return a dictionary with:

- \`with_text\` and \`without\`: the share that came back in each group, from 0 to 1
- \`extra\`: how many people came back **because of** the text. That is the difference between the shares, times the number of people texted.

If one of the groups is empty, there is nothing to compare. Return \`None\`.`, starter: `def effect(rows):
    texted = [r for r in rows if r["group"] == "text"]
    came = [r for r in texted if r["came_back"]]
    return {"with_text": len(came) / len(texted), "without": 0, "extra": len(came)}


print(effect(ROWS))`, check: `
def rows(a, back_a, b, back_b):
    return [{"group": "text", "came_back": i < back_a} for i in range(a)] + [{"group": "no text", "came_back": i < back_b} for i in range(b)]
@check("The share in each group")
def _():
    got = m.effect(ROWS); return same((round(got["with_text"], 3), round(got["without"], 3)), (0.18, 0.1))
@check("Twelve people, not twenty-seven")
def _():
    return same(m.effect(ROWS)["extra"], 12, close=0.01)
@check("Admits it when nothing happened")
def _():
    return same(m.effect(rows(100, 10, 50, 5))["extra"], 0, close=0.01)
@check("Admits it when it did harm")
def _():
    got = m.effect(rows(100, 5, 100, 10))["extra"]; return got < 0 or f"Fewer came back with the text, and it says {got}."
@check("Says nothing when there is nothing to compare")
def _():
    if m.effect(rows(100, 20, 0, 0)) is not None:
        return "Everybody was texted. Without a second group you cannot know."
    return m.effect([]) is None or "Nobody at all: return None."`, solution: `def effect(rows):
    texted = [r for r in rows if r["group"] == "text"]
    others = [r for r in rows if r["group"] == "no text"]
    if not texted or not others:
        return None
    with_text = sum(r["came_back"] for r in texted) / len(texted)
    without = sum(r["came_back"] for r in others) / len(others)
    return {"with_text": with_text, "without": without, "extra": (with_text - without) * len(texted)}


print(effect(ROWS))`, hints: ['Make a second list for the people who got no text, just like the first.', '`if not texted or not others:` is true when one of the lists is empty. Check it before you divide.', '`extra` is `(with_text - without) * len(texted)`.'], after: 'Twelve people with 200 texts is a very good result. Report it with the ten percent who came anyway next to it, and nobody will ever call you a salesman.' },
    `## Small numbers wobble

Four weeks at a small shop is not much. If nine people had been sent away in any case, luck alone would make it six one month and twelve the next. So:

- **Give a range, not one number.** “Between four and ten fewer a month. My best guess is seven.”
- **Say what one unusual event did.** One big order can make a month look wonderful.
- **Agree on the date for the next look.** “Let us check again after Christmas.”

An owner will not think less of you. They live with uncertain numbers all day. They are only surprised when somebody else admits it.`,
    { type: 'sort', id: 'credit', ask: 'You are writing the report for Rosa. May you count this?', bins: [{ id: 'yes', name: 'Count it' }, { id: 'apart', name: 'Mention it apart' }, { id: 'no', name: 'Do not count it' }], items: [
      { t: 'Seven more repairs a month, compared with last September’s pattern', bin: 'yes', why: 'Fairly compared, with a method you can explain.' },
      { t: 'In the first week, forty old bikes were collected at once and paid for', bin: 'apart', why: 'Real money, but it happens once. Never multiply it by twelve.', no: 'Will this happen again next month?' },
      { t: 'Nell saves four hours a week. She uses them to talk to customers', bin: 'apart', why: 'It is worth something, and it is not money in the bank. Say it as hours.', no: 'Is anybody paid less because of it?' },
      { t: 'The new e-bike lane in front of the shop has brought in more customers', bin: 'no', why: 'Nice for Rosa, and not yours.', no: 'Did you build the lane?' },
      { t: 'A customer wrote a lovely review about the text', bin: 'apart', why: 'Quote it, with permission. One voice is a story, not a number.' },
      { t: 'The full $900 a month that the problem used to cost', bin: 'no', why: 'That was the size of the hole. You filled part of it.', no: 'Has the whole problem gone?' },
    ] },
    { type: 'number', id: 'worth', ask: 'Seven fewer people sent away. Six in ten of those would have been lost for good. A repair leaves about $72 in profit. What is that worth a month?', unit: '$', answer: 7 * 0.6 * 72, within: 12, hint: 'Seven times 0.6 times $72.', near: [{ v: 7 * 72, within: 5, say: 'Four in ten would have come back another day anyway.' }], why: 'About $300 a month, in the quiet season. You had hoped for $630. Say both numbers, and say why. In summer it will be tested properly.' },
    { type: 'write', id: 'report', title: 'The report that gets you invited back', keep: 'Results report', rows: 12, ask: 'Write the results for Rosa on half a page. Start with the answer.', outline: `In one sentence: 

Before: 

After: 

Compared with what, and why that is fair: 

What it is worth a month, from and to: 

What went wrong: 

What I am not sure about: 

What I suggest: `, checks: [{ name: 'At least 110 words', min: 110 }, { name: 'Has a before and an after', has: 'before: *\\n? *\\S[\\s\\S]*after: *\\n? *\\S' }, { name: 'Says what went wrong', has: 'went wrong: *\\n? *\\S' }, { name: 'Gives a range', has: '\\d[^\\n]{0,24}(\\bto\\b|\\band\\b|\\bor\\b|–|-) ?\\$?\\d' }, { name: 'No big words', not: 'amazing|incredible|massive|huge success|transform|revolution' }], own: ['It would hold up if Rosa’s accountant read it', 'I say what I do not know'], looks: ['Starts with the answer, not with the method', 'Keeps one-time gains apart from monthly ones'] },
  ],
};
