const M = [['is my bike ready', 'ready'], ['do you do wheels', 'repair'], ['third time I call!', 'person'], ['is R1046 done', 'ready'], ['how much for brakes', 'repair'], ['this is not ok, the brakes still squeak', 'person'], ['can i pick it up today', 'ready'], ['need a tune up', 'repair'], ['I want to speak to the owner', 'person'], ['ready yet?', 'ready']];

export default {
  why: '“It worked when I tried it” is how bad automations go live. A test set takes an hour to make, and it is the difference between a demo and something a business can lean on.',
  competencies: ['ai', 'automation'],
  outcomes: ['Collect a test set that looks like real life', 'Measure how often a model is right, and where it is wrong', 'Count expensive mistakes separately from cheap ones', 'Know how much a perfect score on 60 messages really proves'],
  body: [
    `## A test set is a list of questions with the right answers

Take real messages, fifty to a hundred of them. Ask somebody who knows the business to write the right answer next to each. That is all. From then on, every change you make can be scored in a few seconds.

Collect it well:

- **Real messages, not ones you made up.** Yours are too clean. Real ones have typos, two questions at once, and somebody’s dog.
- **Keep the odd ones in.** The rare cases are the expensive ones, so add more of them than there would be by chance.
- **Let the client decide the answers.** You will discover that Rosa and Nell disagree about some. It is good to find that out now.
- **Remove names and numbers** you do not need before the messages leave the client’s building.`,
    { type: 'quiz', id: 'split', ask: 'You improve your instructions by looking at the mistakes in your 80 test messages, again and again, until all 80 are right. What do you know now?', options: [
      { t: 'That it works on these 80. I need fresh messages to know more', ok: true, why: 'You have taught it these answers. Keep some messages aside, never look at them, and use them only at the end.' },
      { t: 'That it is ready to go live', why: 'You have been practising with the exam paper.' },
      { t: 'That it is right in 100 percent of cases', why: 'Only in these 80, which it has now seen many times.' },
    ] },
    `## Right how often, and wrong where?

One number, **accuracy**, is the share it got right. Then look at the mistakes one by one, and count them by kind: what should it have been, and what did it say? You will nearly always find that most mistakes are the same mistake.`,
    { type: 'lab', id: 'score', title: 'Score a model', data: { EXAMPLES: M.map(([text, right]) => ({ text, right })) }, task: `Write \`score(examples, answers)\`. \`examples\` is a list like \`{"text": "ready yet?", "right": "ready"}\`, and \`answers\` is a list with what the model said, in the same order. Return a dictionary with:

- \`accuracy\`: the share that is right, from 0 to 1.
- \`mistakes\`: a list of texts that look like \`"person as ready"\`, meaning it was *person* and the model said *ready*.`, starter: `def score(examples, answers):
    right = 0
    mistakes = []
    for example, answer in zip(examples, answers):     # zip walks through both lists together
        if answer == example["right"]:
            right = right + 1
    return {"accuracy": right, "mistakes": mistakes}`, check: `
E = [{"text": "a", "right": "ready"}, {"text": "b", "right": "person"}, {"text": "c", "right": "repair"}, {"text": "d", "right": "ready"}]
@check("All right gives an accuracy of 1")
def _():
    return same(m.score(E, ["ready", "person", "repair", "ready"])["accuracy"], 1, close=0.001)
@check("Three of four gives 0.75")
def _():
    return same(m.score(E, ["ready", "ready", "repair", "ready"])["accuracy"], 0.75, close=0.001)
@check("Says which mistakes were made")
def _():
    return same(m.score(E, ["ready", "ready", "repair", "person"])["mistakes"], ["person as ready", "ready as person"])
@check("Copes with an empty test set")
def _():
    return same(m.score([], [])["accuracy"], 0)`, solution: `def score(examples, answers):
    right = 0
    mistakes = []
    for example, answer in zip(examples, answers):
        if answer == example["right"]:
            right = right + 1
        else:
            mistakes.append(f"{example['right']} as {answer}")
    accuracy = right / len(examples) if examples else 0
    return {"accuracy": accuracy, "mistakes": mistakes}`, hints: ['Divide the number right by `len(examples)`.', 'Add an `else:` that does `mistakes.append(f"{example[\'right\']} as {answer}")`.', 'For the empty set: `right / len(examples) if examples else 0`.'] },
    `## Mistakes have prices

Two models, both 94 percent right. The first calls some sales pitches “repair”, so Nell deletes them. The second calls some upset customers “ready”, so they get an automatic text for the third time. The numbers are the same. One of them costs you a customer.

So write down what each kind of mistake costs, roughly, in dollars. Then compare the cost, not the accuracy.`,
    { type: 'lab', id: 'cost', title: 'Which one would you put live?', task: `Here are the mistakes of two versions on the same 200 messages, and what each kind costs. Write \`cost_of(mistakes, prices)\` which adds up the prices. A mistake that is not in the price list costs 1. Then set \`better\` to \`"A"\` or \`"B"\`: the cheaper version.`, starter: `PRICES = {"person as ready": 60, "person as repair": 40, "ready as repair": 5, "repair as ready": 5}

A = ["person as ready", "person as ready", "ready as repair"]
B = ["ready as repair", "repair as ready", "ready as repair", "repair as ready", "ready as repair", "ready as person", "repair as person"]


def cost_of(mistakes, prices):
    return len(mistakes)


better = "A"
print("A:", cost_of(A, PRICES), " B:", cost_of(B, PRICES))`, check: `
P = {"person as ready": 60, "person as repair": 40, "ready as repair": 5, "repair as ready": 5}
@check("Adds up the prices")
def _():
    return same(m.cost_of(["person as ready", "ready as repair"], P), 65)
@check("A mistake without a price costs 1")
def _():
    return same(m.cost_of(["ready as person", "ready as person"], P), 2)
@check("Picks the cheaper version")
def _():
    return m.better == "B" or "Look at what each version costs, not at how many mistakes it makes."`, solution: `PRICES = {"person as ready": 60, "person as repair": 40, "ready as repair": 5, "repair as ready": 5}

A = ["person as ready", "person as ready", "ready as repair"]
B = ["ready as repair", "repair as ready", "ready as repair", "repair as ready", "ready as repair", "ready as person", "repair as person"]


def cost_of(mistakes, prices):
    total = 0
    for m in mistakes:
        total = total + prices.get(m, 1)
    return total


better = "A" if cost_of(A, PRICES) < cost_of(B, PRICES) else "B"
print("A:", cost_of(A, PRICES), " B:", cost_of(B, PRICES))`, hints: ['`prices.get(m, 1)` gives the price of m, or 1 when it is not in the list.', 'B makes more than twice as many mistakes. What do they cost?'], after: 'Version B makes seven mistakes and costs 27. Version A makes three and costs 125. **Fewer mistakes is not the same as better.** When a mistake is expensive, move it to the cheap side: if in doubt, call a person.' },
    `## How much does a perfect score prove?

Suppose your program handles 60 test messages without a single bad mistake. It is tempting to say that it never makes one. Statistics is more careful, and it has a rule you can do in your head, the **rule of three**: with no failures in *n* tests, the real failure rate could still be as high as about **3 divided by n**.`,
    { type: 'number', id: 'three', ask: 'No bad mistakes in 60 tests. Up to what percentage could the real rate still be?', unit: '%', answer: 5, within: 0.2, hint: '3 divided by 60, in percent.', why: 'If the shop gets 400 messages a month, that could still be 20 bad ones. So you start with a person checking, and you keep counting after it goes live.' },
    { type: 'number', id: 'enough', ask: 'You want to be fairly sure that the rate is below 1 percent. How many tests without a failure do you need?', unit: 'tests', answer: 300, within: 5, hint: 'Turn the rule round: 3 divided by 0.01.', why: 'That is more than you will collect before launch. So in the first weeks, real use is part of the test, with somebody watching.' },
    { type: 'quiz', id: 'gate', ask: 'What would you write in a proposal as the condition for going live?', options: [
      { t: '“At least 95 of 100 messages handled correctly, and no emergency or upset customer handled by the machine. For the first two weeks Nell sees every message before it goes out.”', ok: true, why: 'A number, a line that must not be crossed, and a person for the start.' },
      { t: '“When everybody feels comfortable with it.”', why: 'Then the most nervous person decides, or the most impatient one.' },
      { t: '“100 percent accuracy.”', why: 'You cannot promise that, and people do not reach it either.' },
    ], why: 'Agree on this before you build. It protects both of you.' },
  ],
  sources: ['The rule of three is a standard approximation for a 95 percent limit when nothing went wrong. Hanley and Lippman-Hand explained it for doctors in 1983 under the title “If nothing goes wrong, is everything all right?”.'],
};
