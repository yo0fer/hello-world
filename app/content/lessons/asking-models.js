export default {
  why: 'A model will always give you an answer. Your job is to ask for one that a program can use, and to check it before anybody acts on it.',
  competencies: ['ai'],
  outcomes: ['Use a model to sort messages and to pull out facts', 'Describe labels so that a model can tell them apart', 'Check what comes back against something you know', 'Read the real code for OpenAI’s API'],
  body: [
    `## Four jobs

In small businesses a language model does four useful things:

- **Sort**: which of these kinds is this message?
- **Extract**: which name, date, product or number is in it?
- **Write**: say this, to this person, in this tone, using only these facts.
- **Answer**: find the answer in these documents, or say that it is not there.

In the academy you call them \`ai.classify\`, \`ai.extract\`, \`ai.write\` and \`ai.answer\`. Outside you write a few more lines, shown at the end. The thinking is the same.

A model takes time to answer, so Python waits for it. That is what \`await\` means, and why the function starts with \`async def\`.`,
    `## Describe the labels, not only their names

A label like “other” or “booking” means something to you. The model has only the word. Give each label a sentence that says what belongs in it **and what does not**.

\`\`\`
KINDS = {
    "ready": "asks whether a bike that is already in the shop is finished",
    "repair": "wants to bring in a bike to be repaired, or asks what a repair costs",
    "hours": "asks when the shop is open or where it is",
    "person": "complains, is upset, or asks for something else",
}
kind = await ai.classify(message, KINDS)
\`\`\``,
    { type: 'quiz', id: 'label', ask: 'Messages like “is it done yet??? this is the third time I am asking” keep landing in “ready”. The shop wants a person to answer upset customers. What do you change first?', options: [
      { t: 'The description of “person”: “is upset or has asked before, even if they also ask whether the bike is ready”', ok: true, why: 'You tell the model which label wins when two fit. It is a one-line change, and you can test it.' },
      { t: 'Switch to a bigger model', why: 'It might help. But the instructions really do not say which label wins, so a bigger model has to guess too.' },
      { t: 'Add a rule that looks for three question marks', why: 'It will catch this customer, and miss the next one.' },
    ] },
    `## Never trust a fact you can check

Ask a model for a ticket number and it will give you one, even when there is none in the message. It is not lying. It is completing a form. So:

- If the answer must come from a list, **check that it is on the list**.
- If the answer must come from the message, **check that it is in the message**.
- If the check fails, treat it as “not found” and ask the customer or a person.

This one habit prevents most of the embarrassing stories you have heard about AI.`,
    { type: 'lab', id: 'read-message', title: 'Read a customer’s message', limit: 9000, task: `Write \`read_message(text, ai, tickets)\`. It returns a dictionary with \`kind\` and \`ticket\`.

- \`kind\` comes from \`ai.classify\` with the labels in \`KINDS\`.
- If the kind is \`"ready"\`, use \`ai.extract\` to find the ticket number. \`tickets\` is the list of real ticket numbers.
- If the number is not a real ticket, \`ticket\` is \`None\`. For every other kind it is \`None\` too, and you do not need to extract anything.`, starter: `KINDS = {
    "ready": "asks whether a bike that is already in the shop is finished",
    "repair": "wants to bring in a bike to be repaired, or asks what a repair costs",
    "person": "complains, is upset, or asks for something else",
}


async def read_message(text, ai, tickets):
    kind = await ai.classify(text, KINDS)
    found = await ai.extract(text, {"ticket": "the ticket number, such as R1046"})
    return {"kind": kind, "ticket": found["ticket"]}`, check: `
TICKETS = ["R1046", "R1101", "R1177"]
def model():
    return FakeAI(classify={"third time": "person", "ready": "ready", "done": "ready", "fix": "repair", "*": "person"},
                  extract={"R1046": {"ticket": "R1046"}, "r1101": {"ticket": "r1101"}, "*": {"ticket": "R1234"}})
@check("Reads the kind and the ticket number")
async def _():
    return same(await m.read_message("Is R1046 ready?", model(), TICKETS), {"kind": "ready", "ticket": "R1046"})
@check("Does not pass on a number the model made up")
async def _():
    got = await m.read_message("Hello, is my blue bike ready?", model(), TICKETS)
    return got["ticket"] is None or f"There is no ticket {got['ticket']} in this shop, and there was no number in the message. Check it against tickets."
@check("Understands a number in small letters")
async def _():
    got = await m.read_message("is r1101 done", model(), TICKETS)
    return same(got["ticket"], "R1101")
@check("Asks the model only for what it needs")
async def _():
    ai = model(); got = await m.read_message("Can you fix a flat today?", ai, TICKETS)
    if got["ticket"] is not None:
        return "This message is not about a ticket."
    return not any(n == "extract" for n, *_ in ai.asked) or "For this kind there is nothing to extract. Every question costs time and money."`, solution: `KINDS = {
    "ready": "asks whether a bike that is already in the shop is finished",
    "repair": "wants to bring in a bike to be repaired, or asks what a repair costs",
    "person": "complains, is upset, or asks for something else",
}


async def read_message(text, ai, tickets):
    kind = await ai.classify(text, KINDS)
    if kind != "ready":
        return {"kind": kind, "ticket": None}
    found = await ai.extract(text, {"ticket": "the ticket number, such as R1046"})
    ticket = (found["ticket"] or "").strip().upper()
    if ticket not in tickets:
        ticket = None
    return {"kind": kind, "ticket": ticket}`, hints: ['Return early when the kind is not “ready”.', '`(found["ticket"] or "").upper()` turns nothing into an empty text, and small letters into capitals.', 'Then: `if ticket not in tickets: ticket = None`.'], after: 'The model in this exercise makes up a ticket number when there is none, exactly like a real one does. Your check caught it. In a shop, that is the difference between “let me look that up” and telling somebody that a stranger’s bike is ready.' },
    `## Writing with a leash

When a model writes to a customer, tell it four things: **who it speaks for, what it may say, what it may not say, and which facts it may use**. Then check the result with ordinary code: is it short enough, is the ticket number in it, does it promise something nobody agreed to?`,
    { type: 'sort', id: 'instruction', ask: 'Which of these belong in the instructions for a text to a customer?', bins: [{ id: 'in', name: 'Belongs in' }, { id: 'out', name: 'Leave it out' }], items: [
      { t: 'Say at the start that this is an automatic message from Pedal & Post.', bin: 'in', why: 'People have a right to know, and it sets the right expectations.' },
      { t: 'Use only these facts: the name, the ticket number, the opening hours.', bin: 'in', why: 'What it does not have, it should not say.' },
      { t: 'You are a world-class expert in customer happiness with 20 years of experience.', bin: 'out', why: 'It costs words and changes little. Say what you want done.', no: 'Would this help a new colleague do the job?' },
      { t: 'If the customer asks for something that is not in the facts, say that a person will answer.', bin: 'in', why: 'Every instruction needs a way out.' },
      { t: 'The customer’s full history, in case it is useful.', bin: 'out', why: 'It is personal, it costs money, and it may end up in the text.', no: 'Would you want the shop to send all of that to another company?' },
      { t: 'At most 160 characters. One sentence, then the opening hours.', bin: 'in', why: 'Clear, and your code can check it.' },
    ] },
    `## The same thing outside the academy

This is how the first half of your function looks with OpenAI’s Python library. You describe the shape of the answer, and the library makes sure that you get that shape.

\`\`\`
from typing import Literal
from openai import OpenAI
from pydantic import BaseModel

class Message(BaseModel):
    kind: Literal["ready", "repair", "person"]
    ticket: str | None

client = OpenAI()     # reads the key from OPENAI_API_KEY
response = client.responses.parse(
    model="gpt-6.2-sol",
    instructions="Read a message to a bike repair shop. ready: asks whether a bike in the shop is finished. repair: ... person: ...",
    input="is r1101 done",
    text_format=Message,
)
found = response.output_parsed     # None if the model refused
\`\`\`

The **shape** is now guaranteed. The **truth** is not. \`found.ticket\` may still be a ticket that does not exist, and you still have to check it.`,
    { type: 'quiz', id: 'shape', ask: 'The library guarantees that `ticket` is a text or None. Why do you still check it against the list of tickets?', options: [
      { t: 'Because the right shape says nothing about whether it is true', ok: true, why: '“R1234” has a perfect shape. It just does not exist.' },
      { t: 'Because the library often makes mistakes', why: 'The library does its job. It checks the form, not the facts.' },
      { t: 'You do not need to. That is what structured outputs are for', why: 'Then one day somebody gets a text about a stranger’s bike.' },
    ] },
    `## What it costs

A message like this takes a fraction of a cent, whichever provider you use. Prices change often, so look them up, multiply by the number of messages in a month, and put the result in your proposal. For most small businesses it is less than their coffee. If it is not, you are probably sending far too much text with every question.`,
  ],
  sources: ['[OpenAI Python library](https://github.com/openai/openai-python), including structured outputs with `responses.parse`', '[OpenAI’s guide to structured outputs](https://platform.openai.com/docs/guides/structured-outputs)'],
};
