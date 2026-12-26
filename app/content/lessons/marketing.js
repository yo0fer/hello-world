const P = [
  ['C1', 'Ana', 410, 1, false, null, 640], ['C2', 'Ben', 120, 1, false, null, 210], ['C3', 'Chloe', 200, 0, false, null, 980], ['C4', 'Dev', 150, 1, true, null, 760],
  ['C5', 'Esra', 95, 1, false, 12, 540], ['C6', 'Finn', 20, 1, false, null, 1200], ['C7', 'Gus', 240, 1, false, 45, 830], ['C8', 'Hana', 330, 1, false, null, 90], ['C9', 'Iris', 180, 1, false, null, 455],
].map(([id, name, days_since_visit, w, stopped, m, spent]) => ({ id, name, days_since_visit, wants_offers: !!w, stopped, days_since_message: m, spent }));

export default {
  why: 'More customers is what most owners ask for first. It is also where AI is most often used to make more noise. The useful version is smaller: the right few people, a real reason, and a fair test.',
  competencies: ['design', 'ai'],
  outcomes: ['Find out where the good customers came from, before writing anything', 'Choose whom to contact, and whom to leave alone', 'Write a message that somebody would be glad to get', 'Test two versions fairly'],
  body: [
    `## Before you write one word

Ask three questions. The answers are in the records, or in the head of whoever stands at the register.

1. **Who are the twenty best customers of the last year?** By profit, not by noise.
2. **How did each of them find us?** Ask them. Most owners guess, and most guess wrong.
3. **What made them come back, or not?**

Then the marketing plan nearly writes itself: more of what brought those twenty, and less of the rest. It is quite common that the thing that costs the most brings the least.`,
    { type: 'quiz', id: 'where-from', ask: 'Rosa spends $400 a month on adverts and posts on Instagram every day. Nobody has ever asked customers how they found the shop. What do you do first?', options: [
      { t: 'For two weeks, Nell asks everybody “How did you hear about us?” and makes a mark on a list', ok: true, why: 'It costs nothing, and at the end you know where the $400 should go.' },
      { t: 'Let a model write better posts', why: 'Better posts in the wrong place are still in the wrong place.' },
      { t: 'Double the advertising for a month and see', why: 'You would learn something. It would cost $400 and leave you unsure what caused what.' },
    ] },
    `## Two jobs

**Finding new customers** means telling strangers something useful. For a shop that sells to other businesses, it can be as simple as a short list of the right fifty, a personal line for each, and a polite second message. In OpenAI’s own example, a grower of microgreens writes to restaurants. AI helped to find out about each restaurant and draft the messages, answers went from 20 to 75 percent, and ten new restaurants came on board in four months. The secret is not the volume. It is that each message had a reason to exist.

**Keeping the ones you have** is cheaper, easier, and usually forgotten. Somebody who was happy a year ago and has not come back has often just… not come back. A short note at the right moment is a service.`,
    { type: 'flow', label: 'A message worth sending', steps: [{ name: 'Choose', who: 'A rule picks a few people' }, { name: 'Check', who: 'Permission, stop, not too often' }, { name: 'Draft', who: 'A model writes, from facts only' }, { name: 'Read', who: 'A person looks before it goes' }, { name: 'Send', who: 'A few each day' }, { name: 'Count', who: 'Against people who got nothing' }] },
    { type: 'lab', id: 'choose', title: 'Whom do we write to?', data: { CUSTOMERS: P }, task: `Write \`choose(customers, most=3)\`. Return the **ids** of the people to write to this week, best customers first (by \`spent\`), at most \`most\` of them. Leave out anybody who:

- did not agree to offers, or has said stop
- was here in the last **90 days**, or has been gone for more than **a year** (365)
- got a message from us in the last **30 days**. \`days_since_message\` is \`None\` if they never did.`, starter: `def choose(customers, most=3):
    best = sorted(customers, key=lambda c: c["spent"], reverse=True)
    return [c["id"] for c in best[:most]]


print(choose(CUSTOMERS))`, check: `
def c(id, **more):
    return {"id": id, "name": "Test", "days_since_visit": 150, "wants_offers": True, "stopped": False, "days_since_message": None, "spent": 100, **more}
@check("Picks the right three from the list")
def _():
    return same(m.choose(CUSTOMERS), ["C7", "C9", "C2"])
@check("Leaves out people who said no")
def _():
    got = m.choose([c("a", stopped=True), c("b", wants_offers=False), c("ok")]); return got == ["ok"] or f"It would write to {got}."
@check("Leaves out people who were just here, or are long gone")
def _():
    got = m.choose([c("a", days_since_visit=30), c("b", days_since_visit=500), c("ok")]); return got == ["ok"] or f"It would write to {got}."
@check("Does not write to the same person twice in a month")
def _():
    got = m.choose([c("a", days_since_message=5), c("b", days_since_message=60), c("d")]); return sorted(got) == ["b", "d"] or f"It would write to {got}."
@check("Best customers first, and not too many")
def _():
    got = m.choose([c("a", spent=10), c("b", spent=900), c("d", spent=300)], most=2); return got == ["b", "d"] or f"It would write to {got}."`, solution: `def choose(customers, most=3):
    good = []
    for c in customers:
        if c["stopped"] or not c["wants_offers"]:
            continue
        if not 90 < c["days_since_visit"] <= 365:
            continue
        if c["days_since_message"] is not None and c["days_since_message"] <= 30:
            continue
        good.append(c)
    good.sort(key=lambda c: c["spent"], reverse=True)
    return [c["id"] for c in good[:most]]


print(choose(CUSTOMERS))`, hints: ['Go through the customers. `continue` skips to the next one. Use one `if` for each reason to leave somebody out.', '`90 < c["days_since_visit"] <= 365` checks both ends at once.', 'Check `is not None` before you compare `days_since_message` with 30.'], after: 'Nine customers, and three messages. The two best customers on paper are not among them: Finn was here last week, and Chloe never agreed. That restraint is what keeps the other people reading.' },
    `## A message somebody is glad to get

A good message passes four tests:

- **It has a reason** that has to do with this person. “Your brakes were changed fourteen months ago.”
- **It is true.** No invented deadline, no “we have missed you so much”, nothing the model made up.
- **It is short**, and asks for one small thing.
- **It says who it is from, and how to stop it.**

Give the model only facts from the record, and tell it to leave out whatever it does not know. Then read what it wrote. If you would be embarrassed to say it to the customer’s face, do not send it.`,
    { type: 'sort', id: 'send', ask: 'Would you send it?', bins: [{ id: 'yes', name: 'Send it' }, { id: 'no', name: 'Do not send it' }], items: [
      { t: '“Hi Ana, Pedal & Post here. We replaced your brake pads last July, and they usually last about a year. Want us to take a look? Reply STOP for no more messages.”', bin: 'yes', why: 'A reason, a fact, one small question, and a way out.' },
      { t: '“LAST CHANCE!!! Bikes are DYING without a tune-up! 24 HOURS ONLY”', bin: 'no', why: 'Not true, and it sounds like everybody else.', no: 'Is it true?' },
      { t: '“Hi Ben, we noticed you ride past our shop every morning.”', bin: 'no', why: 'Perhaps you did notice. It is still creepy.', no: 'How would you feel?' },
      { t: '“Hi Iris, it is Rosa from Pedal & Post. We keep a slot free on Saturday mornings for people who need the bike for work. Shall I put you down for one? STOP ends these.”', bin: 'yes', why: 'Useful, personal, easy to answer. Make sure that Rosa really does keep the slot free.' },
      { t: '“Dear valued customer, we hope this message finds you well.”', bin: 'no', why: 'Nobody has ever written this to somebody they value.', no: 'What does this person learn from it?' },
    ] },
    { type: 'write', id: 'winback', title: 'Win one back', keep: 'Win-back message and the rule behind it', rows: 9, ask: 'Write a text to Gus. He spent $830 with Pedal & Post, had his e-bike serviced eight months ago, and has not been back. Below it, write in one or two sentences **who gets this message, and who does not**.', outline: `The text: 

Who gets it, and who does not: `, checks: [{ name: 'At most 90 words', max: 90 }, { name: 'Says who it is from', has: 'Pedal|Rosa|Nell' }, { name: 'Offers a way to stop', has: 'stop' }, { name: 'Has the rule', has: 'does not: *\\n? *\\S' }, { name: 'No pressure and no phrases', not: 'last chance|hurry|valued customer|finds you well|act now|don.t miss' }], own: ['Every fact in it is in the record', 'I would not mind getting it myself'] },
    `## Test it like you mean it

Change one thing at a time, and decide who gets which version **by drawing lots**, not by who comes first in the list. Always keep some people who get nothing. And count what the owner cares about: repairs booked, not clicks.

With small numbers, only big differences mean anything. If 9 of 60 answer one version and 7 of 60 the other, you know nothing yet. That is fine. Pick the one that Rosa likes better and go on.`,
    { type: 'quiz', id: 'ab', ask: 'Version A went out on Monday, and 12 of 50 answered. Version B went out on Saturday, and 6 of 50 answered. What do you know?', options: [
      { t: 'Not much. The day may have made the difference', ok: true, why: 'Two things changed: the text and the day. Send both on the same day next time.' },
      { t: 'That version A is twice as good', why: 'Or Monday is. You cannot tell.' },
      { t: 'That texts do not work on Saturdays', why: 'Or version B does not work on any day.' },
    ] },
  ],
  sources: ['The grower and the restaurants: [OpenAI OpenWorks](https://openai.com/openworks/)', 'Permission for advertising is covered in [Privacy, consent and the law](#lesson-rules).'],
};
