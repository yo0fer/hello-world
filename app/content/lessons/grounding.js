const PASSAGES = [
  { id: 'prices-2026', title: 'Prices, January 2026', text: 'Tune-up 95 dollars. Flat tire 48 dollars including the tube. Brakes 88 dollars plus parts. Wheel truing 40 dollars.' },
  { id: 'warranty', title: 'Warranty', text: 'We guarantee our work for 90 days. Parts that wear out, such as brake pads and tires, are not covered.' },
  { id: 'storage', title: 'Bikes that are not collected', text: 'We keep a finished bike for 30 days at no charge. After that storage is 5 dollars a day.' },
  { id: 'ebikes', title: 'E-bikes', text: 'We repair the mechanical parts of an e-bike. We do not open or repair batteries.' },
];
const DATA = { PASSAGES };

export default {
  why: 'Ask a model about the shop’s warranty and it will tell you about warranties. Give it the shop’s own page, and it can tell you about this one. The hard part is not the model. It is finding the right page, and admitting when there is none.',
  competencies: ['ai', 'safety'],
  outcomes: ['Search a client’s documents and give the model only what matters', 'Refuse to answer when the documents do not', 'Keep old documents out of the answers', 'Test finding and answering separately'],
  body: [
    `## Search first, answer second

A model knows a great deal about the world and nothing about Pedal & Post. So you turn the job into an open-book exam:

1. **Split** the documents into short passages, each about one thing, each with a name.
2. **Search** for the two or three passages that fit the question.
3. **Answer** from those passages only, and say which one it came from.
4. **Or say** that the answer is not there, and pass the question to a person.

This is called retrieval-augmented generation, or RAG. It is a big name for looking it up before you speak.`,
    { type: 'flow', label: 'Answering from documents', steps: [{ name: 'Question' }, { name: 'Search', who: 'Best two or three passages' }, { name: 'Answer', who: 'From those passages only' }, { name: 'Check', who: 'Is the source one we gave it?' }, { name: 'Or a person', who: 'When it is not there', wait: true }] },
    { type: 'quiz', id: 'why-not-all', ask: 'Modern models can read hundreds of pages at once. Why not simply send all the documents with every question?', options: [
      { t: 'You pay for every page every time, answers come slower, and similar passages get mixed up', ok: true, why: 'For five pages it is fine, and simple is good. For a whole filing cabinet, search first.' },
      { t: 'It is not allowed', why: 'It may well be allowed. It is just rarely the best way.' },
      { t: 'Models cannot read PDFs', why: 'They can. Scans and tables still need checking, though.' },
    ] },
    `## Searching

The simplest search counts the words that the question and the passage have in common. It is free, instant, and you can always see why it chose what it chose. Start there.

Its weakness is that people use other words than the document. “How long is it good for?” has no word in common with “We guarantee our work for 90 days.” The next step up is comparing **meanings**. A small model turns each text into a long list of numbers, called an embedding, and texts that mean similar things get similar numbers. Move up when your test questions show that you need it.`,
    { type: 'lab', id: 'search', title: 'Find the right passage', data: DATA, task: `Write \`search(question, passages, top=2)\`. Give each passage one point for every word of the question that is in its title or text. Return the best ones, best first, at most \`top\`, and **none that has zero points**.

\`words(text)\` is ready for you: it gives the set of meaningful words in small letters. \`a & b\` gives what two sets have in common.`, starter: `SMALL = {"the", "a", "an", "is", "are", "do", "you", "i", "my", "it", "for", "of", "to", "and", "how", "much", "what", "we", "in", "on", "does", "your", "at"}


def words(text):
    clean = "".join(c if c.isalnum() else " " for c in text.lower())
    return {w.rstrip("s") for w in clean.split()} - SMALL


def search(question, passages, top=2):
    return passages[:top]


print([p["id"] for p in search("How much is a tune-up?", PASSAGES)])`, check: `
def ids(q, top=2):
    return [p["id"] for p in m.search(q, PASSAGES, top)]
@check("Finds the price of a tune-up")
def _():
    got = ids("How much is a tune-up?"); return got[:1] == ["prices-2026"] or f"The best passage was {got[:1]}."
@check("Finds what is said about batteries")
def _():
    got = ids("Can you repair my e-bike battery? Do you open batteries?"); return got[:1] == ["ebikes"] or f"The best passage was {got[:1]}."
@check("Finds the warranty")
def _():
    got = ids("Is there a warranty on brake pads?"); return got[:1] == ["warranty"] or f"The best passage was {got[:1]}."
@check("Gives back at most the number you ask for")
def _():
    return len(ids("brake tire bike dollar day", 1)) == 1 or "Use top."
@check("Finds nothing when there is nothing")
def _():
    got = ids("Who won the football?"); return got == [] or f"It returned {got}. Leave out passages with zero points."`, solution: `SMALL = {"the", "a", "an", "is", "are", "do", "you", "i", "my", "it", "for", "of", "to", "and", "how", "much", "what", "we", "in", "on", "does", "your", "at"}


def words(text):
    clean = "".join(c if c.isalnum() else " " for c in text.lower())
    return {w.rstrip("s") for w in clean.split()} - SMALL


def search(question, passages, top=2):
    asked = words(question)
    scored = []
    for p in passages:
        points = len(asked & words(p["title"] + " " + p["text"]))
        if points > 0:
            scored.append((points, p))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [p for points, p in scored[:top]]


print([p["id"] for p in search("How much is a tune-up?", PASSAGES)])`, hints: ['Go through the passages. For each one: `points = len(words(question) & words(p["title"] + " " + p["text"]))`.', 'Keep pairs `(points, p)` in a list, and sort it with `key=lambda pair: pair[0], reverse=True`.', 'Only add a pair when `points > 0`.'] },
    `## Answering, or not

\`ai.answer(question, sources)\` returns a dictionary with \`answer\`, \`source\` (the id of the passage) and \`found\`. A good model says honestly when the passages do not help. Not every time. So check two things yourself: **something was found**, and **the source is one of the passages you gave it**.`,
    { type: 'lab', id: 'answer', title: 'Answer from the shop’s own pages', data: DATA, limit: 9000, task: `Write \`reply(question, passages, ai, shop)\`.

- Search. If nothing fits, call \`shop.ask_nell(question)\` and return \`None\`. Do not ask the model at all.
- Otherwise ask the model, with the passages you found as \`sources\`.
- If it found nothing, or names a source you did not give it, ask Nell too and return \`None\`.
- If all is well, return the answer with the title of the page behind it, like \`"We guarantee our work for 90 days. (Warranty)"\`.`, starter: `SMALL = {"the", "a", "an", "is", "are", "do", "you", "i", "my", "it", "for", "of", "to", "and", "how", "much", "what", "we", "in", "on", "does", "your", "at"}


def words(text):
    clean = "".join(c if c.isalnum() else " " for c in text.lower())
    return {w.rstrip("s") for w in clean.split()} - SMALL


def search(question, passages, top=2):
    scored = [(len(words(question) & words(p["title"] + " " + p["text"])), p) for p in passages]
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [p for points, p in scored[:top] if points > 0]


async def reply(question, passages, ai, shop):
    found = await ai.answer(question, passages)
    return found["answer"]`, check: `
def model():
    def plan(question, sources, instructions=""):
        ids = [s["id"] for s in sources]
        if "warranty" in question.lower() and "warranty" in ids:
            return {"answer": "We guarantee our work for 90 days.", "source": "warranty", "found": True}
        if "tandem" in question.lower():
            return {"answer": "", "source": None, "found": False}
        return {"answer": "Yes, of course we do that!", "source": "our-website", "found": True}
    return FakeAI(answer=plan)
def shop():
    return Fake(ask_nell=None)
@check("Answers from the right page, and says which")
async def _():
    s = shop(); got = await m.reply("Is there a warranty on your work?", PASSAGES, model(), s)
    return (isinstance(got, str) and "90 days" in got and "(Warranty)" in got) or f"It returned {got!r}."
@check("Asks Nell when no page fits, without bothering the model")
async def _():
    s, ai = shop(), model(); got = await m.reply("Who won the football?", PASSAGES, ai, s)
    if got is not None:
        return f"It answered {got!r}. There is nothing about this in the pages."
    if not s.did("ask_nell"):
        return "The customer is waiting, and nobody knows."
    return not ai.asked or "There was nothing to show the model, so do not ask it."
@check("Asks Nell when the model says it is not there")
async def _():
    s = shop(); got = await m.reply("Do you repair a tandem bike?", PASSAGES, model(), s)
    return (got is None and len(s.did("ask_nell")) == 1) or f"It returned {got!r} and asked Nell {len(s.did('ask_nell'))} times."
@check("Does not believe a source you never gave it")
async def _():
    s = shop(); got = await m.reply("Can you repair my battery?", PASSAGES, model(), s)
    return (got is None and len(s.did("ask_nell")) == 1) or f"It told the customer {got!r}, from a page called 'our-website'. You never gave it such a page."
@check("Sends only the passages that fit")
async def _():
    ai = model(); await m.reply("Is there a warranty on your work?", PASSAGES, ai, shop())
    sent = ai.asked[0][2][0]
    return len(sent) < len(PASSAGES) or "You sent every page. Send what the search found."`, solution: `SMALL = {"the", "a", "an", "is", "are", "do", "you", "i", "my", "it", "for", "of", "to", "and", "how", "much", "what", "we", "in", "on", "does", "your", "at"}


def words(text):
    clean = "".join(c if c.isalnum() else " " for c in text.lower())
    return {w.rstrip("s") for w in clean.split()} - SMALL


def search(question, passages, top=2):
    scored = [(len(words(question) & words(p["title"] + " " + p["text"])), p) for p in passages]
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [p for points, p in scored[:top] if points > 0]


async def reply(question, passages, ai, shop):
    sources = search(question, passages)
    if sources:
        found = await ai.answer(question, sources)
        for p in sources:
            if found["found"] and found["source"] == p["id"]:
                return f"{found['answer']} ({p['title']})"
    shop.ask_nell(question)
    return None`, hints: ['Begin with `sources = search(question, passages)` and deal with the empty list.', 'Look for the passage whose id equals `found["source"]`. If there is none, the source is invented.', 'There are three ways to end up at Nell. You can write that part once, at the end of the function.'], after: 'The model said “Yes, of course we do that!” about batteries, which the shop refuses to open for good reasons. Three lines of checking kept it from the customer.' },
    `## Old papers are the real enemy

In a real business the search will find three versions of the price list. Two are out of date, and the model has no way of knowing which. More wrong answers come from **old documents** than from bad models.

So before you build, sit down with the person who knows, and make a list: **which documents are in force, who owns each one, and when it was last checked**. Your program only uses what is on that list. It takes an afternoon, and it is often the most valuable afternoon of the project, with or without AI.`,
    { type: 'sort', id: 'in-force', ask: 'You find these on the shared drive. What do you do with each?', bins: [{ id: 'use', name: 'Use it' }, { id: 'ask', name: 'Ask the owner first' }, { id: 'keep-out', name: 'Keep it out' }], items: [
      { t: 'Prices 2026, signed off by Rosa in January', bin: 'use', why: 'Current, and somebody stands behind it.' },
      { t: 'Prices_NEW_final2.docx, no date', bin: 'ask', why: 'It may be the truth or a draft from three years ago. You cannot tell. Rosa can.', no: 'Do you know whether it is in force?' },
      { t: 'Prices 2023', bin: 'keep-out', why: 'It would be found, and it would be quoted.', no: 'What happens if the search finds this one?' },
      { t: 'Staff holidays and sick days', bin: 'keep-out', why: 'It is personal, and no customer question needs it.', no: 'Should a customer ever see something from this?' },
      { t: 'A note by Abe: “never quote e-bikes by phone”', bin: 'ask', why: 'This is exactly the sort of knowledge you want. Have somebody confirm it, and turn it into a proper page.', no: 'Useful, but is it official?' },
    ] },
    `## Test two things

When an answer is wrong, there are two possible causes, with different cures. So score them separately, with thirty real questions:

- **Did the search find the right passage?** If not, improve the splitting or the search.
- **Given the right passage, was the answer right?** If not, improve the instructions.

And put five questions in the test **that the documents do not answer**. The right answer to those is “I do not know, I will ask”. Owners are always surprised by how much they like that sentence.`,
    { type: 'quiz', id: 'two-scores', ask: 'In your test, the right passage was found for 18 of 30 questions. For those 18, the answers were right every time. What do you work on?', options: [
      { t: 'The search: how the documents are split and matched', ok: true, why: 'The model does well with what it gets. It does not get enough.' },
      { t: 'The instructions to the model', why: 'They are fine: 18 out of 18.' },
      { t: 'A bigger model', why: 'It would answer the same 18, for more money.' },
    ] },
  ],
};
