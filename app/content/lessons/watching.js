const LOG = [];
for (let d = 1; d <= 28; d++) { const n = 20 + (d * 5) % 7; for (let i = 0; i < n; i++) { const later = d > 21; LOG.push({ day: d, kind: 'message', to_person: (i * 7 + d) % 20 < (later ? 6 : 2), tokens: later && i % 9 === 0 ? 5200 : 900 }); } }

export default {
  why: 'Everything you test, you test once. The world goes on changing: a new price list, a new form, a new kind of customer, a new version of the model. Whoever notices first should be you, not the customer.',
  competencies: ['automation', 'safety'],
  outcomes: ['Record what is needed to understand a mistake, and nothing private', 'Notice slow changes before they hurt', 'Work out what one task costs', 'Handle a mistake so that trust grows'],
  body: [
    `## Write down enough to understand it later

One day somebody will ask: “Why did it do that, last Tuesday at three?” You can answer if, for each task, you kept:

- when it happened, and what set it off (an id, not the whole message)
- which version of your program and which model
- what it decided, and **on what grounds**: the rule, or the source
- what it did, and whether that worked
- how long it took and what it cost

And you must be able to answer: “What do you have stored about me?” So do not keep names, card numbers or whole conversations in the log. Refer to the ticket. Delete the log after a fixed time.`,
    { type: 'sort', id: 'log', ask: 'Does it belong in the log?', bins: [{ id: 'yes', name: 'Write it down' }, { id: 'no', name: 'Leave it out' }], items: [
      { t: '“R1046, sorted as ready, version 12, sent text T881, 1.4 seconds”', bin: 'yes', why: 'Everything you need, and nothing about the person.' },
      { t: 'The customer’s complete message, with her address and her illness', bin: 'no', why: 'The ticket has the message. The log only needs the number.', no: 'Who can read the log?' },
      { t: 'The API key that was used', bin: 'no', why: 'Logs get copied, and sent to support.', no: 'What could somebody do with it?' },
      { t: '“Left for Nell: the amount did not match the invoice”', bin: 'yes', why: 'The reasons for handing over are the most useful lines of all.' },
      { t: 'What it cost, for each task', bin: 'yes', why: 'Otherwise you find out at the end of the month.' },
    ] },
    `## Slow changes

Loud failures are easy. The dangerous ones creep. Each week, compare these with the month before:

- **How many tasks** came in? If half as many arrive, perhaps the form is broken.
- **What share went to a person?** If it doubles, something has changed outside: a new product, a new kind of question.
- **How often do people correct it?** This is the best early warning you have.
- **What does one task cost?** Longer messages, more attempts, a new price.

Do not change the version of a model without running your test set again. The new one may be better on average, and worse on exactly your messages.`,
    { type: 'lab', id: 'drift', title: 'Notice what is creeping', data: { LOG }, task: `Write \`compare(log, today, price)\`. Each entry looks like \`{"day": 3, "to_person": True, "tokens": 900}\`.

Compare the **last 7 days** (up to and including \`today\`) with the **21 days before that**. Return a dictionary:

- \`person_now\` and \`person_before\`: the share that went to a person, from 0 to 1
- \`cost_now\` and \`cost_before\`: the average cost of one task. \`price\` is in dollars for a **million** tokens
- \`warnings\`: a list of sentences. One if the share for people has grown to **more than one and a half times** what it was, and one if the cost has.`, starter: `def compare(log, today, price):
    now = log
    before = []
    return {
        "person_now": 0, "person_before": 0,
        "cost_now": 0, "cost_before": 0,
        "warnings": [],
    }


print(compare(LOG, 28, 2.5))`, check: `
def days(first, last, person=0, tokens=1000, n=10):
    return [{"day": d, "to_person": i < person, "tokens": tokens} for d in range(first, last + 1) for i in range(n)]
@check("Separates this week from the three before")
def _():
    got = m.compare(days(1, 21, person=1) + days(22, 28, person=2), 28, 2)
    return same((round(got["person_now"], 3), round(got["person_before"], 3)), (0.2, 0.1))
@check("Leaves out what is older")
def _():
    got = m.compare(days(1, 10, person=10) + days(11, 31, person=1) + days(32, 38, person=1), 38, 2)
    return same(round(got["person_before"], 3), 0.1)
@check("Works out the cost of one task")
def _():
    got = m.compare(days(1, 28, tokens=2000), 28, 5)
    return same(got["cost_now"], 0.01, close=0.0001)
@check("Says nothing when nothing has changed")
def _():
    got = m.compare(days(1, 28, person=1), 28, 2)["warnings"]; return got == [] or f"It warns: {got}."
@check("Notices both in the real log")
def _():
    got = m.compare(LOG, 28, 2.5)["warnings"]; return len(got) == 2 or f"More tasks go to people, and each one costs more. The warnings are {got}."
@check("Survives the first week")
def _():
    got = m.compare(days(1, 5, person=1), 5, 2); return got["person_before"] == 0 and got["warnings"] == [] or f"There is nothing to compare with yet, and it says {got['warnings']}."`, solution: `def share(rows):
    return sum(r["to_person"] for r in rows) / len(rows) if rows else 0


def cost(rows, price):
    return sum(r["tokens"] for r in rows) / len(rows) * price / 1_000_000 if rows else 0


def compare(log, today, price):
    now = [r for r in log if today - 7 < r["day"] <= today]
    before = [r for r in log if today - 28 < r["day"] <= today - 7]
    result = {
        "person_now": share(now), "person_before": share(before),
        "cost_now": cost(now, price), "cost_before": cost(before, price),
        "warnings": [],
    }
    if before and result["person_now"] > 1.5 * result["person_before"]:
        result["warnings"].append(f"{result['person_now']:.0%} now go to a person. It was {result['person_before']:.0%}.")
    if before and result["cost_now"] > 1.5 * result["cost_before"]:
        result["warnings"].append(f"One task now costs \${result['cost_now']:.4f}. It was \${result['cost_before']:.4f}.")
    return result


print(compare(LOG, 28, 2.5))`, hints: ['The last seven days are `today - 7 < r["day"] <= today`. The 21 days before are `today - 28 < r["day"] <= today - 7`.', 'Write two small functions, `share(rows)` and `cost(rows, price)`, and use each of them twice. Both must cope with an empty list.', 'Only warn when there is something to compare with: `if before and …`.'], after: 'Run it every Monday, and let it write to you only when there is a warning. A report that comes every week and always says “all is well” is no longer read by the third week.' },
    `## What does it cost?

Models are paid by the token, which is about three quarters of a word. What you send counts, and so does what comes back, at a higher price. Look up the current prices, then work out **the cost of one finished task**, with all its attempts, and multiply.`,
    { type: 'number', id: 'month', ask: 'One task sends 3,000 tokens and gets back 400. Sending costs $2 per million, answers cost $10 per million. There are 1,500 tasks a month. What does that cost in a month?', unit: '$', answer: (3000 * 2 + 400 * 10) / 1e6 * 1500, within: 0.4, hint: 'One task: 3,000 × $2 plus 400 × $10, divided by a million. Then times 1,500.', near: [{ v: (3400 * 2) / 1e6 * 1500, within: 0.2, say: 'The answers cost more than what you send.' }], why: '$15 a month. The prices here are only examples. Models are usually the cheapest part of the system. Texts, hosting and above all your time cost more.' },
    { type: 'quiz', id: 'save', ask: 'The bill has gone from $15 to $90, with the same number of tasks. Where do you look first?', options: [
      { t: 'In the log, for the tasks with the most tokens and the most attempts', ok: true, why: 'It is usually a handful: a loop, a huge attachment, somebody who pastes in whole catalogs.' },
      { t: 'For a cheaper model', why: 'The same loop, cheaper. Find the cause first.' },
      { t: 'In the list of prices', why: 'Quickly done, and rarely the reason for six times as much.' },
    ] },
    `## When it has gone wrong

It will. How you behave in the first hour counts for more than the mistake itself.

1. **Stop it.** Switch it off before you understand it.
2. **Find out who was affected.** That is what the log is for.
3. **Tell the owner**, before they hear it from a customer.
4. **Put it right for the customers**, one by one, by a person.
5. **Then look for the cause**, and add a test that would have caught it.
6. **Write half a page**: what happened, whom it affected, what is different now. Do not name anybody as guilty. Not the model either.`,
    { type: 'order', id: 'first-hour', ask: 'Forty customers have been texted that their bike is ready. It is not true. Put your next steps in order.', items: [
      { t: 'Switch off the sending', why: 'Every minute could add another customer to the list.' },
      { t: 'Take the list of the forty from the log', why: 'You have to know who is affected before you can tell anybody.' },
      { t: 'Ring Rosa and tell her what has happened', why: 'It is her name on the text. She should not hear of it from a customer.' },
      { t: 'Text the forty that it was a mistake, and ring those who are probably on their way', why: 'Rosa knows now. Some of the forty are already putting on their shoes.' },
      { t: 'Find the cause, and add a test for it', why: 'People first. The cause will still be there in an hour.' },
      { t: 'Switch it on again, with Nell approving each text for a week', why: 'Not before the cause has been found and has a test.' },
    ], why: 'Rosa comes before the customers, because it is her name on the text. And it goes back on slowly.' },
    { type: 'write', id: 'sorry', title: 'Tell the owner', keep: 'Message after a mistake', rows: 7, ask: 'Write the message to Rosa, ten minutes after you found out. She is at a trade fair and has thirty seconds.', checks: [{ name: 'Between 40 and 120 words', min: 40, max: 120 }, { name: 'Says how many people are affected', has: '\\b(40|forty)\\b' }, { name: 'Says that it is switched off', has: 'stopped|switched (it )?off|turned (it )?off|paused' }, { name: 'Says what happens next', has: 'will|next|now|by (noon|tonight|tomorrow|\\d)' }, { name: 'No excuses', not: 'unfortunately the (ai|model)|not my fault|glitch|these things happen|hallucinat' }], own: ['It says what happened before it says why', 'It tells her what she has to do, or that she has to do nothing'] },
  ],
};
