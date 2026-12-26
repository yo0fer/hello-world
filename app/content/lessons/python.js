export default {
  why: 'An AI can write most of the code for you. You still have to read it, change one line, and know when it is wrong. That takes far less Python than you think.',
  competencies: ['automation'],
  outcomes: ['Read a short program out loud in plain English', 'Change a rule and see what happens', 'Use an error message instead of fearing it', 'Give an AI developer instructions that produce the right program'],
  body: [
    `## How this works

Every box below is a real Python program that runs in your browser. Change it, press **Run and check**, and look at what happens. Nothing you type can break anything. If you are stuck, take a hint. After two tries you can look at one way to do it.

You need five ideas: names, dictionaries, lists, questions and functions. That covers most of the programs in this academy.`,
    `## A name holds a value

\`charge = 105\` puts the number 105 behind the name \`charge\`. Text goes in quotes. \`print()\` shows you a value, and an \`f"…"\` text lets you put values inside a sentence. Whatever stands after a \`#\` is a note for people. Python ignores it.`,
    { type: 'lab', id: 'names', title: 'Your first program', task: 'Rosa wants to know what one repair leaves in the shop. Set `left` to the charge less the parts, then run it.', starter: `charge = 105
parts = 33
left = 0        # change this line

print(f"One repair leaves {left} dollars in the shop.")`, check: `
@check("left is the charge less the parts")
def _():
    return same(m.left, m.charge - m.parts)
@check("It is worked out, not typed in")
def _():
    return "left = 72" not in SOURCE or "Let Python do the sum: use the names charge and parts."
@check("The sentence is printed")
def _():
    return "leaves" in printed or "Keep the print line at the bottom."`, solution: `charge = 105
parts = 33
left = charge - parts

print(f"One repair leaves {left} dollars in the shop.")`, hints: ['Use the two names: `left = charge - parts`.'] },
    `## A dictionary holds one thing with its details

A repair ticket has many details. In Python it is a **dictionary**: names on the left, values on the right. You read one detail with square brackets.

\`\`\`
ticket = {"id": "R1046", "name": "Mira", "phone": "555-0142", "status": "finished", "told": False}
ticket["name"]     # "Mira"
\`\`\`

\`True\` and \`False\` are for yes and no. \`None\` means there is nothing there.`,
    { type: 'lab', id: 'ticket', title: 'Write to one customer', task: 'Set `message` to a text for this customer. It must use the name and the ticket number **from the ticket**, so that it works for the next ticket too.', starter: `ticket = {"id": "R1046", "name": "Mira", "phone": "555-0142", "work": "Brakes"}

message = f"Hi, your bike is ready."

print(message)`, check: `
@check("The message uses the name")
def _():
    return "Mira" in m.message or "Put the customer's name in, from the ticket."
@check("The message uses the ticket number")
def _():
    return "R1046" in m.message or "Put the ticket number in, so Nell can find the bike."
@check("Both come from the ticket")
def _():
    return ("ticket[" in SOURCE and SOURCE.count("Mira") == 1 and SOURCE.count("R1046") == 1) or "Use ticket[...] inside the curly brackets, so it works for every customer."`, solution: `ticket = {"id": "R1046", "name": "Mira", "phone": "555-0142", "work": "Brakes"}

message = f"Hi {ticket['name']}, your bike is ready. Your ticket is {ticket['id']}."

print(message)`, hints: ['Inside an f"…" text you can write `{ticket[\'name\']}`. Use single quotes inside the double ones.'] },
    `## A list holds many, and a loop goes through them

A **list** has square brackets. A **for** loop takes the things in the list one at a time. An **if** asks a question. The lines that belong to it are moved to the right by four spaces. That is not decoration: the spaces are how Python knows what belongs together.

\`\`\`
for t in tickets:
    if t["status"] == "finished":
        print(t["name"])
\`\`\`

Read it out loud: “For each ticket in tickets: if its status is finished, print its name.” Two equals signs ask a question. One equals sign gives a value to a name.`,
    { type: 'lab', id: 'loop', title: 'Who still has to be told?', data: { tickets: [{ id: 'R1101', name: 'Mira', status: 'finished', told: true }, { id: 'R1102', name: 'Tom', status: 'waiting', told: false }, { id: 'R1103', name: 'Aisha', status: 'finished', told: false }, { id: 'R1104', name: 'Leo', status: 'finished', told: false }, { id: 'R1105', name: 'Ines', status: 'repairing', told: false }] }, task: 'The list `tickets` is already there. Every ticket has `id`, `name`, `status` and `told`. Fill `to_tell` with the names of customers whose bike is finished and who have not been told.', starter: `to_tell = []

for t in tickets:
    if t["status"] == "finished":
        to_tell.append(t["name"])

print(to_tell)`, check: `
@check("Finds everybody who has to be told")
def _():
    return all(n in m.to_tell for n in ["Aisha", "Leo"]) or f"Somebody is missing. You have {m.to_tell}."
@check("Leaves out people who already know")
def _():
    return "Mira" not in m.to_tell or "Mira already knows. Her ticket says told is True."
@check("Leaves out bikes that are not finished")
def _():
    return not any(n in m.to_tell for n in ["Tom", "Ines"]) or "One of these bikes is not finished yet."`, solution: `to_tell = []

for t in tickets:
    if t["status"] == "finished" and not t["told"]:
        to_tell.append(t["name"])

print(to_tell)`, hints: ['You need two conditions at once. Join them with `and`.', '`not t["told"]` is true when the customer has not been told.'] },
    `## A function is a job with a name

A **function** takes something in, does one job and gives something back with \`return\`. You write it once and use it as often as you like. In every client project you will write one function that the business’s systems call when something happens.

\`\`\`
def left_over(charge, parts):
    return charge - parts

left_over(105, 33)     # 72
\`\`\``,
    { type: 'lab', id: 'function', title: 'A rule the shop can trust', task: `Nell has told you the rule. Write it as a function that returns \`True\` or \`False\`.

Text a customer when the bike is finished, they have not been told yet, and there is a phone number. Some tickets have no phone number: then \`phone\` is \`None\` or an empty text.`, starter: `def should_text(ticket):
    return ticket["status"] == "finished"


print(should_text({"status": "finished", "told": False, "phone": "555-0142"}))`, check: `
T = {"status": "finished", "told": False, "phone": "555-0142"}
@check("Yes, when the bike is finished and nobody has told them")
def _():
    return same(m.should_text({**T}), True)
@check("No, when they already know")
def _():
    return same(m.should_text({**T, "told": True}), False)
@check("No, when the bike is not finished")
def _():
    return same(m.should_text({**T, "status": "repairing"}), False)
@check("No, when there is no phone number")
def _():
    got = [m.should_text({**T, "phone": None}), m.should_text({**T, "phone": ""})]
    return got == [False, False] or f"For a missing phone number it should give False. It gave {got}."`, solution: `def should_text(ticket):
    if ticket["status"] != "finished":
        return False
    if ticket["told"]:
        return False
    if not ticket["phone"]:
        return False
    return True


print(should_text({"status": "finished", "told": False, "phone": "555-0142"}))`, hints: ['Deal with the reasons to say no first, one `if` at a time, and return False for each.', '`if not ticket["phone"]:` is true for None and for an empty text.'], after: 'Notice how it reads like the rule itself. **Reasons to say no first, one per line**, is the clearest way to write business rules. Somebody at the client could check this with you.' },
    `## Errors are directions

When Python stops, it tells you three things: **what** happened, **which line**, and usually **what it was looking at**. Read the message slowly before you change anything.`,
    { type: 'lab', id: 'fix', title: 'Two things are wrong', data: { repairs: [{ id: 'R1101', charge: 95, parts: 14 }, { id: 'R1102', charge: 48, parts: 21 }, { id: 'R1103', charge: 215, parts: null }] }, task: 'This program should return the total that the repairs leave in the shop. It has two mistakes. One stops it at once. The other only shows when the parts are missing (`None`): then count the parts as 0. Run it, read the message, fix it, run it again.', starter: `def total_left(repairs):
    total = 0
    for r in repairs:
        total = total + r["charge"] - r["part"]
    return total


print(total_left(repairs))`, check: `
@check("Adds up what each repair leaves")
def _():
    return same(m.total_left([{"charge": 95, "parts": 14}, {"charge": 48, "parts": 21}]), 108)
@check("Copes when the parts are missing")
def _():
    return same(m.total_left([{"charge": 215, "parts": None}]), 215)
@check("Gives 0 for an empty list")
def _():
    return same(m.total_left([]), 0)`, solution: `def total_left(repairs):
    total = 0
    for r in repairs:
        parts = r["parts"] or 0
        total = total + r["charge"] - parts
    return total


print(total_left(repairs))`, hints: ['The first message says which key does not exist. Compare it with the names in the data: `charge` and `parts`.', '`r["parts"] or 0` means: the parts, or 0 when there is nothing there.'], after: 'Real data is always missing something. A program that has never met an empty field has never met a small business.' },
    `## Now direct an AI

In your real work an AI will write most of this. What you bring is the instruction. A good one has five parts:

1. **What comes in**, with an example.
2. **What must come out**, with an example.
3. **The rules**, including who must never be contacted.
4. **What to do when something is missing** or fails.
5. **How to know that it works**: a list of cases with the right answers.

If you can write the fifth part, you understand the problem. If you cannot, no developer can help you yet, human or otherwise.`,
    { type: 'quiz', id: 'brief', ask: 'Which of these would you send to an AI developer?', options: [
      { t: '“Write a function that gets a ticket like this example and returns True or False. True only if the status is finished, told is False and there is a phone number. Phone can be None. Here are four tickets and the right answer for each.”', ok: true, why: 'It has what comes in, what comes out, the rules, the missing value and a test.' },
      { t: '“Build a smart notification system for a bike shop using best practices.”', why: 'You will get two hundred lines that solve somebody else’s problem.' },
      { t: '“Write a function that texts customers when their bike is ready.”', why: 'Close. But who has been told already? What if there is no number? You will find out after it has gone live.' },
    ] },
    { type: 'quiz', id: 'read', ask: 'An AI gives you this: `if t["told"] = False:`. Python complains. What is wrong?', options: [
      { t: 'One equals sign gives a value. A question needs two: `==`', ok: true, why: 'Right. Or better, `if not t["told"]:`.' },
      { t: '`False` must be in quotes', why: 'With quotes it would be a text, and the comparison would never be true.' },
      { t: 'The square brackets should be round', why: 'Square brackets read a detail from a dictionary. They are right.' },
    ] },
    `## Keep this page open

You will come back to it. When a client’s program is in front of you, read it out loud in plain English, line by line. If a line will not turn into a sentence, ask your AI developer to explain it, and do not go live until it does.`,
  ],
  sources: ['[The official Python tutorial](https://docs.python.org/3/tutorial/) is good, free and long. Sections 3 to 5 cover this lesson in more depth.'],
};
