export default {
  why: 'Several agents working together look impressive in a demonstration. In a small business they mostly mean higher bills and more places to look when something is wrong. Learn when they are worth it, and how to keep them on a short lead.',
  competencies: ['ai', 'automation'],
  outcomes: ['Say what you gain by splitting the work, and what it costs', 'Build a writer and a checker that cannot argue for ever', 'Choose between code in charge and a model in charge', 'Give each agent only what its own job needs'],
  body: [
    `## Start with one

One model call. If that is not enough, one agent with a few tools. Only then think about several. There are three good reasons to split:

- **A second pair of eyes.** The one that checks did not write it, and has other instructions.
- **Different rights.** The one that reads mail from strangers must not be able to send any.
- **Different subjects, each with a lot to know.** Billing questions and technical questions need different documents and different tools.

And one bad reason: it looks like a company. “A chief agent, a marketing agent and a finance agent” is an organization chart, not a design.`,
    { type: 'sort', id: 'split', ask: 'One, or several?', bins: [{ id: 'one', name: 'One is enough' }, { id: 'more', name: 'Worth splitting' }], items: [
      { t: 'Sort incoming messages into five kinds', bin: 'one', why: 'One question with one answer. Not even an agent.' },
      { t: 'Write a quote from notes, then check every line against the price list and the rules for discounts', bin: 'more', why: 'Writing and checking are different jobs. And most of the checking should be plain code.' },
      { t: 'Answer questions about opening hours, prices and guarantee from ten pages', bin: 'one', why: 'One search, one answer.' },
      { t: 'Read emails from strangers, then make changes in the customer database', bin: 'more', why: 'Let the reader have no rights at all. It passes on a tidy form, and code or a second step decides what happens with it.' },
      { t: 'Write a post, translate it, make it shorter, and add three hashtags', bin: 'one', why: 'One good instruction does all of this at once, and cheaper.' },
    ] },
    `## Who is in charge?

**Your code is in charge.** First this, then that, then check. You know the order in advance, each step can be tested by itself, and the cost is always about the same. This is right for nearly everything a small business needs.

**A model is in charge.** It decides which helper to ask, and how often. You need this when the way really is different each time. You pay for it with money, time, and a harder search for mistakes.

In OpenAI’s Agents SDK there are two forms of the second kind. With **handoffs**, one agent passes the whole conversation to another, as when a receptionist puts you through. With **agents as tools**, the first one stays in charge and only asks the others for help.`,
    { type: 'flow', label: 'Code in charge', steps: [{ name: 'Collect the facts', who: 'Code' }, { name: 'Write', who: 'Model with the facts' }, { name: 'Check the numbers', who: 'Code' }, { name: 'Check the tone and the promises', who: 'Second model' }, { name: 'Approve', who: 'A person', wait: true }] },
    { type: 'number', id: 'cost', ask: 'One reply takes 1 call for the writer and 1 for the checker. In 3 of 10 cases it goes back once, which costs 2 more calls. How many calls does an average reply take?', unit: 'calls', answer: 2.6, within: 0.05, hint: 'Two for everybody, and two more for 30 percent of them.', why: '2.6 instead of 1. At two cents a call it hardly matters. At 40 cents, with 3,000 replies a month, it is the difference between $1,200 and $3,120.' },
    { type: 'lab', id: 'writer-checker', title: 'A writer, a checker, and an end', limit: 9000, task: `Write \`draft(facts, writer, checker, rounds=3)\`.

- \`await writer(facts, remarks)\` returns a text. \`remarks\` is a list with what was wrong last time, empty at first.
- **First check the numbers yourself**: every dollar amount in the text must be one of \`facts["amounts"]\`. \`amounts_in(text)\` is ready. If one is not, add a remark that names the amount, and do not ask the checker at all.
- Then \`await checker(text)\` returns a list of remarks. An empty list means that it is fine.
- If it is fine, return \`{"text": text, "ok": True}\`. If not, write again, with the new remarks.
- After \`rounds\` attempts, return the last text with \`"ok": False\`, so that a person can take over.`, starter: `import re


def amounts_in(text):
    """All dollar amounts in a text, as numbers: '$1,250.50' becomes 1250.5"""
    return [float(a.replace(",", "")) for a in re.findall(r"\\$ ?(\\d[\\d,]*(?:\\.\\d+)?)", text)]


async def draft(facts, writer, checker, rounds=3):
    text = await writer(facts, [])
    remarks = await checker(text)
    while remarks:
        text = await writer(facts, remarks)
        remarks = await checker(text)
    return {"text": text, "ok": True}`, check: `
F = {"name": "Mrs. Alvarez", "amounts": [1250.0, 95.0]}
def script(*texts):
    async def writer(facts, remarks):
        writer.remarks.append(list(remarks)); writer.n += 1
        if writer.n > 20:
            raise RuntimeError("They argued for twenty rounds. Somebody pays for each.")
        return texts[min(writer.n, len(texts)) - 1]
    writer.n, writer.remarks = 0, []
    return writer
def judge(*answers):
    async def checker(text):
        checker.seen.append(text)
        return answers[min(len(checker.seen), len(answers)) - 1]
    checker.seen = []
    return checker
@check("Good the first time")
async def _():
    w, c = script("The fence is $1,250."), judge([])
    got = await m.draft(F, w, c); return (got == {"text": "The fence is $1,250.", "ok": True} and w.n == 1) or f"It returned {got}, after {w.n} attempts."
@check("Writes again, and passes on the remarks")
async def _():
    w, c = script("Pay up! $95", "The tune-up is $95."), judge(["Too rude"], [])
    got = await m.draft(F, w, c)
    if not got["ok"] or got["text"] != "The tune-up is $95.":
        return f"It returned {got}."
    return "Too rude" in " ".join(map(str, w.remarks[1])) or "The writer was not told what was wrong."
@check("Catches an invented price without asking anybody")
async def _():
    w, c = script("The fence is $990.", "The fence is $1,250."), judge([])
    got = await m.draft(F, w, c)
    if got["text"] != "The fence is $1,250.":
        return f"It returned {got}. There is no $990 in the facts."
    if "The fence is $990." in c.seen:
        return "You paid a model to look at a text that your own code already knew was wrong."
    return "990" in " ".join(map(str, w.remarks[1])) or "Tell the writer which amount was wrong."
@check("Comes to an end")
async def _():
    w, c = script("Hello."), judge(["Still not good"])
    got = await m.draft(F, w, c, rounds=3)
    if w.n != 3:
        return f"It wrote {w.n} times. The limit was 3."
    return (got["ok"] is False and got["text"] == "Hello.") or f"It returned {got}. Say that it is not ok, so that a person can take over."`, solution: `import re


def amounts_in(text):
    """All dollar amounts in a text, as numbers: '$1,250.50' becomes 1250.5"""
    return [float(a.replace(",", "")) for a in re.findall(r"\\$ ?(\\d[\\d,]*(?:\\.\\d+)?)", text)]


async def draft(facts, writer, checker, rounds=3):
    remarks, text = [], ""
    for attempt in range(rounds):
        text = await writer(facts, remarks)
        remarks = [f"\${a:,.0f} is not in the facts." for a in amounts_in(text) if a not in facts["amounts"]]
        if not remarks:
            remarks = await checker(text)
        if not remarks:
            return {"text": text, "ok": True}
    return {"text": text, "ok": False}`, hints: ['Use `for attempt in range(rounds):` instead of `while`. What comes after the loop is the way out to a person.', 'Make the remarks about amounts first: a list of sentences, one for each amount that is not in `facts["amounts"]`. Ask the checker only if that list is empty.', 'Return as soon as there are no remarks left.'], after: 'The cheapest checker is a line of code. It never gets tired, costs nothing, and is right every time about the things it can check. Save the second model for what only a reader can judge.' },
    `## With the Agents SDK

\`\`\`
from agents import Agent, Runner

writer = Agent(name="Writer", instructions="Write a short, friendly reply. Use only the facts given.")
checker = Agent(name="Checker", instructions="List every promise that is not in the facts. If there is none, answer OK.")

# Code in charge: you decide the order
text = (await Runner.run(writer, facts)).final_output
verdict = (await Runner.run(checker, f"Facts: {facts}\\n\\nReply: {text}")).final_output

# A model in charge: the front desk decides whom to ask
desk = Agent(name="Front desk", instructions="…", tools=[billing.as_tool(...)], handoffs=[repairs])
\`\`\`

Whichever you choose, switch on **tracing**. When five steps have each done something reasonable and the result is still wrong, you need to see what each of them saw.`,
    { type: 'quiz', id: 'agree', ask: 'The writer and the checker use the same model with nearly the same instructions. The checker approves 99 percent. What does that tell you?', options: [
      { t: 'Very little. They share the same blind spots. Test the checker with texts that are wrong on purpose', ok: true, why: 'Put in ten bad ones and count how many it catches. That number tells you what the checker is worth.' },
      { t: 'That the writer is very good', why: 'Or that the checker is asleep. You cannot tell from this number.' },
      { t: 'That I can leave out the person', why: 'Two models that agree are not proof. They learned from the same books.' },
    ] },
    { type: 'quiz', id: 'rights', ask: 'Your team of agents has a reader, a planner and a sender. Which of them gets the password for the email account?', options: [
      { t: 'None. A small function sends mail, after the checks and only to addresses in the customer list', ok: true, why: 'The most dangerous step should be the most boring piece of code.' },
      { t: 'The sender only', why: 'Better than all three. But then a model decides to whom mail goes, and it can be talked into things.' },
      { t: 'All three, it is simpler', why: 'Then a sentence in a stranger’s email is enough to send mail in the client’s name.' },
    ] },
    `## Do it for real

The last exercise in the lab is a team of two. One model writes to a customer, code compares every price with the price list, and a second model reads what is left. [How to start the lab](#help-lab).`,
  ],
  sources: ['[Agents SDK: orchestrating several agents](https://openai.github.io/openai-agents-python/multi_agent/)', '[Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), by Anthropic, on starting simple'],
};
