const log = [];
for (let d = 1; d <= 30; d++) { const n = [0, 6].includes(d % 7) ? 2 : 6 + (d * 7) % 5; for (let i = 0; i < n; i++) log.push({ day: d, result: d === 12 && i < 2 ? 'failed' : (d * 3 + i) % 14 === 0 ? 'person' : 'done', cost: 0.02 }); }

export default {
  why: 'The day after you leave is the real test. If only you know how it works, you have not given them a tool. You have given them a dependence on you.',
  competencies: ['change', 'client'],
  outcomes: ['Write a runbook that a stranger could follow', 'Hand over accounts, keys and a named owner', 'Send a monthly check that somebody reads', 'Agree on what happens after you'],
  body: [
    `## What stays when you go

Four things have to be in the client’s hands before you leave:

1. **An owner.** One named person who looks at it, and who is allowed to switch it off.
2. **The accounts.** Everything runs on logins and a payment card that belong to the client. You are a guest, and can be removed. ([Where it runs](#lesson-where-it-runs) is worth a second look now.)
3. **A runbook.** Two pages that tell a stranger how it works and what to do when it does not.
4. **A habit.** Ten minutes once a month to look at five numbers.`,
    { type: 'sort', id: 'who-holds', ask: 'You are about to leave. Is this ready?', bins: [{ id: 'ok', name: 'Ready' }, { id: 'fix', name: 'Fix it first' }], items: [
      { t: 'The texting account is registered with your email address', bin: 'fix', why: 'If you lose interest, or your laptop, they lose their texts.', no: 'Who gets the warning when the card expires?' },
      { t: 'Nell knows where the off switch is, and has used it once', bin: 'ok', why: 'Having done it is better than having been told.' },
      { t: 'The password is on a yellow note behind the register', bin: 'fix', why: 'Use a password manager, with a login for each person.', no: 'Who else stands behind the register?' },
      { t: '“If something is wrong, just call me.”', bin: 'fix', why: 'What if you do not pick up? Write down what they can do themselves first.', no: 'And when you are on vacation?' },
      { t: 'The runbook has a list of the services, what each costs a month, and where to cancel', bin: 'ok', why: 'Whoever pays the bills will be grateful for years.' },
    ] },
    `## A runbook that gets used

Nobody reads documentation. People read it **when something is wrong**, in a hurry, with a customer waiting. So begin with that:

- **It has stopped.** How do I notice, what do I check, how do I work without it today?
- **It did something wrong.** How do I switch it off, whom do I call, what do I say to the customer?
- **What it does**, in five lines, and what it leaves for people.
- **What it depends on**: services, accounts, costs, renewal dates.
- **How to change it**: the wording, the opening hours, the prices.
- **What must never be changed** without testing, and how to test it.

Then have somebody who was not involved follow it while you watch **and say nothing**. Every place where they get stuck is a missing line.`,
    { type: 'write', id: 'runbook', title: 'The runbook', keep: 'Runbook', rows: 14, ask: 'Write the runbook for the texts at Pedal & Post, or for something you built for a client. Write it for a person who has never seen it, and who is in a hurry.', outline: `IT HAS STOPPED
How you notice: 
What to check: 
How to work without it today: 

IT DID SOMETHING WRONG
How to switch it off: 
Whom to call: 

WHAT IT DOES
It does: 
It leaves for people: 

WHAT IT NEEDS
Services and monthly cost: 
Whose account: 

CHANGING IT
You may change: 
Test first: `, checks: [{ name: 'At least 120 words', min: 120 }, { name: 'Says how to switch it off', has: 'switch it off: *\\n? *\\S' }, { name: 'Says how to work without it', has: 'without it today: *\\n? *\\S' }, { name: 'Has a cost', has: '\\$ ?\\d' }], own: ['Somebody who was not involved could follow it', 'There is no password in it'], after: 'Read it out to somebody this week. You will find the gaps by the look on their face.' },
    `## The monthly check

One short message, always the same shape, so that anything unusual stands out. It answers four questions: Did it run? What did it do? What did it leave for people? What did it cost?

Watch out for the quiet failure. A program that breaks loudly gets fixed. One that has silently done **nothing for a week** looks exactly like a quiet week.`,
    { type: 'lab', id: 'monthly', title: 'Write the monthly check', data: { LOG: log }, task: `Write \`monthly(log, days=30)\`. Each entry looks like \`{"day": 3, "result": "done", "cost": 0.02}\`, and the result is \`"done"\`, \`"person"\` (left for a person) or \`"failed"\`. Return a dictionary:

- \`total\`, \`left_for_people\` and \`failed\`: numbers
- \`cost\`: the sum, rounded to 2 places
- \`warnings\`: a list of sentences. Add one if **more than 5 percent failed**, and one if there were **7 or more days in a row with nothing at all**, including at the end of the month.`, starter: `def monthly(log, days=30):
    return {
        "total": len(log),
        "left_for_people": 0,
        "failed": 0,
        "cost": sum(e["cost"] for e in log),
        "warnings": [],
    }


print(monthly(LOG))`, check: `
def day(d, result="done", cost=0.02):
    return {"day": d, "result": result, "cost": cost}
@check("Counts what happened")
def _():
    got = m.monthly([day(1), day(2, "person"), day(3, "failed"), day(4)] + [day(d) for d in range(5, 31)])
    if abs(got["cost"] - 0.6) > 0.001:
        return f"The cost should be 0.6, and it says {got['cost']}."
    return same((got["total"], got["left_for_people"], got["failed"]), (30, 1, 1))
@check("A normal month has no warnings")
def _():
    got = m.monthly([day(d) for d in range(1, 31)])["warnings"]; return got == [] or f"It warns: {got}."
@check("Warns when too much fails")
def _():
    got = m.monthly([day(d, "failed" if d % 10 == 0 else "done") for d in range(1, 31)])["warnings"]; return len(got) == 1 or f"3 of 30 failed, and the warnings are {got}."
@check("Notices a silent week")
def _():
    got = m.monthly([day(d) for d in range(1, 31) if not 10 <= d <= 17])["warnings"]; return len(got) == 1 or f"Nothing happened from day 10 to day 17, and the warnings are {got}."
@check("Notices when it has gone quiet at the end")
def _():
    got = m.monthly([day(d) for d in range(1, 22)])["warnings"]; return len(got) == 1 or f"Nothing has happened since day 21, and the warnings are {got}. This is the one that matters most: it is still broken."
@check("Survives an empty month")
def _():
    got = m.monthly([]); return (got["total"] == 0 and len(got["warnings"]) >= 1) or f"It says {got}. Nothing at all in a month is worth a warning."`, solution: `def monthly(log, days=30):
    failed = [e for e in log if e["result"] == "failed"]
    warnings = []
    if log and len(failed) / len(log) > 0.05:
        warnings.append(f"{len(failed)} of {len(log)} failed. Somebody should look at why.")
    busy = {e["day"] for e in log}
    quiet = longest = 0
    for d in range(1, days + 1):
        quiet = 0 if d in busy else quiet + 1
        longest = max(longest, quiet)
    if longest >= 7:
        warnings.append(f"Nothing happened for {longest} days in a row. Is it still running?")
    return {
        "total": len(log),
        "left_for_people": len([e for e in log if e["result"] == "person"]),
        "failed": len(failed),
        "cost": round(sum(e["cost"] for e in log), 2),
        "warnings": warnings,
    }


print(monthly(LOG))`, hints: ['Count with a list: `len([e for e in log if e["result"] == "failed"])`.', 'Collect the days with something in a set: `busy = {e["day"] for e in log}`. Then walk from day 1 to the last day, and count how many in a row are missing.', 'Be careful not to divide by zero when the log is empty: `if log and len(failed) / len(log) > 0.05`.'], after: 'Send this to the owner and to yourself. Most trouble you will ever have shows up first as a number that is a little strange.' },
    `## After you

Say clearly what comes next, and let them choose:

- **Nothing.** They run it. You have shown them how, and they have the runbook.
- **A look once a month**, for a fixed small fee: you read the check, fix small things, and answer questions. Write down what is not included.
- **A date.** “In March we look at the numbers again, with a full season behind us.”

And ask for two things while they are happy: **may I tell others about this, with the numbers?** and **who else do you know with this problem?** Get the permission in writing. One line in an email is enough.`,
    { type: 'quiz', id: 'goodbye', ask: 'Three months later the owner writes: “It stopped last week, nobody noticed.” What went wrong in the handover?', options: [
      { t: 'Nobody had the job of looking at it, and nothing raised its hand when it went quiet', ok: true, why: 'A named owner and a warning for silence. Both cost an hour, and both are your job.' },
      { t: 'The program was badly written', why: 'Perhaps. But all programs stop some day. What failed is that nobody noticed.' },
      { t: 'The client was careless', why: 'They have a business to run. You knew that when you left.' },
    ] },
  ],
};
