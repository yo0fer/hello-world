export default {
  why: 'Some owners will ask: “Does this leave the building?” With a local model you can say no and mean it. It has a price, and not only in dollars.',
  competencies: ['ai', 'safety'],
  outcomes: ['Say what a local model is good for, and what you give up', 'Work out whether it fits on a machine', 'Run one with the same code you already have', 'Hide private details when a cloud model is the better choice'],
  body: [
    `## What it is

A local model is a file, a few gigabytes in size, that runs on a computer you can touch. Nothing is sent anywhere, there is no bill per message, and it goes on working when the internet does not. Open models such as Gemma, Llama, Qwen or gpt-oss may be used for this. Check the license of each one.

In return you get a smaller brain, a machine that somebody has to look after, and answers that take longer.`,
    { type: 'sort', id: 'where', ask: 'Where would you run it?', bins: [{ id: 'local', name: 'A local model could do it' }, { id: 'cloud', name: 'Better in the cloud' }], items: [
      { t: 'Sort messages into six kinds', bin: 'local', why: 'Small models are good at this. Test it, as always.' },
      { t: 'Read forty kinds of messy supplier invoices, some of them photographed', bin: 'cloud', why: 'Difficult reading is where large models are clearly better.' },
      { t: 'Remove names and numbers before anything else happens', bin: 'local', why: 'This is the one step that should not leave the building, because its job is to protect what does.' },
      { t: 'Plan several steps ahead, with ten tools', bin: 'cloud', why: 'Small models lose the thread. You would spend weeks getting around that.' },
      { t: 'Write down what was said in a meeting, for a lawyer who may not send recordings anywhere', bin: 'local', why: 'Speech recognition runs well on an ordinary computer.' },
      { t: 'A shop with one old laptop, twenty questions a day, and nothing secret', bin: 'cloud', why: 'A few cents a day, and nobody has to look after a machine.', no: 'Who would look after the computer?' },
    ] },
    `## Does it fit?

The size of a model is given in billions of parameters, such as 8B or 30B. Usually they are stored in a compressed form of 4 bits. The rule of thumb:

> **Memory in gigabytes ≈ billions of parameters × 0.6, plus 2 for the conversation.**

It should fit into the memory of the graphics card, or into the shared memory of a Mac. If it does not, it still runs, but so slowly that nobody will wait for it.`,
    { type: 'number', id: 'fits', ask: 'How much memory does a model with 8 billion parameters need, by this rule?', unit: 'GB', answer: 6.8, within: 0.15, hint: '8 times 0.6, plus 2.', why: 'About 7 gigabytes. That fits on a good laptop or a graphics card with 8 gigabytes.' },
    { type: 'number', id: 'fits-not', ask: 'And one with 70 billion?', unit: 'GB', answer: 44, within: 0.5, hint: '70 times 0.6, plus 2.', why: '44 gigabytes. That is a computer for several thousand dollars. Compare it with what the client would pay in the cloud: often a few dollars a month.' },
    { type: 'quiz', id: 'why-local', ask: 'A client says: “We want it local, because that is safer.” What do you ask?', options: [
      { t: '“What exactly are you worried about?” Then I look at who can get into the building, the computer and its backups', ok: true, why: 'Data on an old PC under the desk, without updates and without encryption, may be less safe than in a well-run data center with a proper contract.' },
      { t: 'Nothing. Local is always safer', why: 'It is safer from the cloud provider. It is not safer from burglars, ransomware or a coffee cup.' },
      { t: '“Can you prove that the cloud is unsafe?”', why: 'You would win an argument and lose a client. Find out what is behind it.' },
    ] },
    `## Try it

[Ollama](https://ollama.com) is the easiest way to begin. Install it, then:

\`\`\`
ollama run gemma4
\`\`\`

It also speaks the same language as OpenAI’s interface. So the code you have already written needs two changes:

\`\`\`
from openai import OpenAI

client = OpenAI(base_url="http://localhost:11434/v1/", api_key="ollama")   # any key will do
answer = client.chat.completions.create(model="gemma4", messages=[{"role": "user", "content": "Sort this message: …"}])
print(answer.choices[0].message.content)
\`\`\`

This is a good reason to keep the model’s name and address in **one** place in your program. Then you can run your test set against both, and let the numbers decide.`,
    { type: 'lab', id: 'redact', title: 'Hide it, ask, put it back', limit: 9000, task: `Often the best answer is both: hide the private parts here, and let a large model do the difficult part.

Write \`hide(text, names)\`. It returns two things: the text with every name replaced by \`[1]\`, \`[2]\` and so on, and a dictionary that says which number was which name, like \`{"[1]": "Dolores Alvarez"}\`. Number them in the order of the list. **Hide longer names first**, so that “Dolores Alvarez” is not spoiled by “Dolores”. Names that do not occur get no number.

Then write \`ask_safely(text, names, ai)\`: hide, ask \`await ai.write(...)\`, and put the names back into the answer.`, starter: `def hide(text, names):
    found = {}
    return text, found


async def ask_safely(text, names, ai):
    return await ai.write("Answer this customer kindly.", text)`, check: `
N = ["Dolores Alvarez", "Dolores", "Abe"]
@check("Hides the names, and remembers them")
def _():
    text, found = m.hide("Dolores Alvarez asked Abe about her bike.", N)
    left = [n for n in ("Dolores", "Alvarez", "Abe") if n in text]
    if left:
        return f"You can still read {left[0]!r} in {text!r}."
    return sorted(found.values()) == ["Abe", "Dolores Alvarez"] or f"It remembers {found}."
@check("The numbers in the text and in the list belong together")
def _():
    text, found = m.hide("Abe called Dolores.", N)
    back = text
    for mark, name in found.items():
        back = back.replace(mark, name)
    return same(back, "Abe called Dolores.")
@check("The order of the list does not matter")
def _():
    text, found = m.hide("Dolores Alvarez was here.", ["Dolores", "Dolores Alvarez"])
    return "Alvarez" not in text or f"It says {text!r}. Hide the longer name first."
@check("The model never sees a name")
async def _():
    ai = FakeAI(write=lambda instructions, facts="", language="en": "Dear customer, all is well.")
    await m.ask_safely("Dolores Alvarez is waiting for Abe.", N, ai)
    seen = json.dumps(ai.asked, default=str)
    return not any(n in seen for n in ("Dolores", "Alvarez", "Abe")) or f"The model was asked: {seen}"
@check("The customer does")
async def _():
    ai = FakeAI(write=lambda instructions, facts="", language="en": "Hello " + str(facts).split(" ")[0] + ", it is ready.")
    got = await m.ask_safely("Dolores is waiting.", N, ai)
    return same(got, "Hello Dolores, it is ready.")`, solution: `def hide(text, names):
    found = {}
    for name in sorted(names, key=len, reverse=True):
        if name in text:
            mark = f"[{len(found) + 1}]"
            text = text.replace(name, mark)
            found[mark] = name
    return text, found


async def ask_safely(text, names, ai):
    hidden, found = hide(text, names)
    answer = await ai.write("Answer this customer kindly.", hidden)
    for mark, name in found.items():
        answer = answer.replace(mark, name)
    return answer`, hints: ['`sorted(names, key=len, reverse=True)` puts the longest name first.', 'For each name that is in the text, make a mark such as `f"[{len(found) + 1}]"`, replace the name with it, and note it in `found`.', 'In `ask_safely`, go through `found.items()` at the end and replace each mark with its name.'], after: 'This only hides what is on the list. A neighbor’s name in the middle of a sentence gets through. A small local model that looks for names is better, and you can test how many it misses. Never call this “anonymous”. Call it “less”.' },
    { type: 'quiz', id: 'honest', ask: 'On your test set, the local model gets 88 of 100 right, and the large one 96. The client has nothing secret in the messages. What do you recommend?', options: [
      { t: 'The large one, with the numbers and the monthly cost next to each other', ok: true, why: 'Eight more mistakes in every hundred cost Nell more than the few dollars. Show both, and let them choose.' },
      { t: 'The local one, because it is free', why: 'The computer, the electricity and your visits are not free. Neither are twelve mistakes in every hundred.' },
      { t: 'Both, and compare each time', why: 'Twice the work for a very small gain. Fine for a week, as a test.' },
    ] },
    `## Try one

The lab on your own computer can use a local model for everything that an AI does in this course: the people you interview, your mentor, and your programs. Compare it with a large one on the same tests, with \`--live\`, before you recommend it to anybody. [How to connect one](#help-lab).`,
  ],
  sources: ['[Ollama](https://github.com/ollama/ollama), and [how it works with OpenAI’s library](https://docs.ollama.com/api/openai-compatibility)', 'The memory rule is an estimate for models stored at 4 bits. The page of each model gives its exact size.'],
};
