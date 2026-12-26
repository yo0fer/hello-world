export default {
  why: 'Behind every automation you will ever build there are three questions. What starts it? How does it decide? What does it do? Get those right and the technology hardly matters.',
  competencies: ['automation', 'design'],
  outcomes: ['Describe any automation in three short lines', 'Say where a rule is better than AI', 'Write a program that acts, and leaves the difficult cases to a person'],
  body: [
    `## Three lines

At Pedal & Post the fix fits on a napkin:

> **When** Abe marks a bike as finished
> **if** the customer does not know yet and we have a number
> **then** send them a text, and write down that we did.

The first line is the **trigger**, the second the **decision**, the third the **action**. If you cannot write an idea down like this, it is not ready to be built.`,
    { type: 'flow', label: 'The shape of an automation', steps: [{ name: 'Trigger', who: 'A bike is marked as finished' }, { name: 'Decide', who: 'Not told yet, and we have a number?' }, { name: 'Act', who: 'Send a text, write it down' }, { name: 'Otherwise', who: 'Put it on Nell’s list', wait: true }] },
    `## Choose the trigger with care

The best trigger is something that already happens. Abe already turns the ticket around, so pressing a button next to the hook costs him nothing. A trigger that depends on somebody remembering is the old problem again, with a computer in it.

There are three kinds. **An event**: a form arrives, a call is missed, a status changes. **A clock**: every weekday at eight. **A person**: somebody presses a button. Prefer them in that order.`,
    `## Rule, model or person?

Most decisions in a small business are rules. A rule is free, instant, and right every time in the same way. Use a **model** when the input is written or spoken by people, and no rule could read it. Use a **person** when being wrong would hurt somebody, or when the answer is a judgement that the business wants to make itself.`,
    { type: 'sort', id: 'who-decides', ask: 'Who should decide?', bins: [{ id: 'rule', name: 'A rule' }, { id: 'model', name: 'A model' }, { id: 'person', name: 'A person' }], items: [
      { t: 'Is this invoice more than 14 days overdue?', bin: 'rule', why: 'It is a subtraction. A model would be slower, dearer and sometimes wrong.', no: 'Can you write it as a sum?' },
      { t: 'Is this voicemail about a booking, a complaint or a sales pitch?', bin: 'model', why: 'People say these things in a thousand ways. No list of keywords keeps up.', no: 'Could you write a rule that catches every way of saying it?' },
      { t: 'Should we give this angry customer their money back?', bin: 'person', why: 'It costs money and a relationship. A model can prepare the facts, and a person decides.', no: 'Who has to live with the answer?' },
      { t: 'Which of tomorrow’s appointments get a reminder?', bin: 'rule', why: 'All of them, except the people who have asked you not to.', no: 'Does anything here need to be understood?' },
      { t: 'Which product does “the squeaky chicken thing, the big one” mean?', bin: 'model', why: 'Matching loose words to a list is just what models are good at. Check that the answer is really on the list.' },
      { t: 'Somebody may have written about a gas leak. Is it serious?', bin: 'person', why: 'Send anything that might be an emergency to a person at once. A word list and a model decide only one thing: *might* it be one?', no: 'What happens if it is wrong?' },
    ], why: 'A good system is usually 80 percent rules, a little bit of model, and a clear way to reach a person.' },
    `## Now write it

\`shop\` stands for the client’s systems. You ask it to do things by calling its functions. This is how every build in the academy works, and it is close to what you will meet outside.`,
    { type: 'lab', id: 'act', title: 'When a bike is finished', task: `Write \`on_finished(ticket, shop)\`. It runs every time Abe marks a bike as finished. You can use:

- \`shop.text(phone, message)\` sends a text.
- \`shop.mark_told(ticket_id)\` writes down that the customer knows.
- \`shop.add_to_list(ticket_id, reason)\` puts it on Nell’s list.

If the customer has already been told, do nothing. If there is no phone number, put it on Nell’s list. Otherwise send a text **first**, and then mark it.`, starter: `def on_finished(ticket, shop):
    # ticket has: id, name, phone, told
    shop.text(ticket["phone"], f"Hi {ticket['name']}, your bike is ready.")`, check: `
def shop():
    return Fake(text=None, mark_told=None, add_to_list=None)
T = {"id": "R1046", "name": "Mira", "phone": "555-0142", "told": False}
@check("Texts the customer once, at the right number")
def _():
    s = shop(); m.on_finished({**T}, s); sent = s.did("text")
    return (len(sent) == 1 and "555-0142" in map(str, sent[0][0])) or f"It sent {len(sent)} texts."
@check("Writes down that the customer knows")
def _():
    s = shop(); m.on_finished({**T}, s)
    return [a for a, k in s.did("mark_told")] == [("R1046",)] or "Call shop.mark_told with the ticket id."
@check("Texts first and marks second")
def _():
    s = shop(); m.on_finished({**T}, s); names = [n for n, a, k in s.calls]
    return names[:2] == ["text", "mark_told"] or "If the text fails, the ticket must not say that the customer knows. Send it first."
@check("Does nothing when they already know")
def _():
    s = shop(); m.on_finished({**T, "told": True}, s)
    return not s.calls or "This customer already knows. Do not write again."
@check("Without a phone number it goes on Nell's list")
def _():
    s = shop(); m.on_finished({**T, "phone": None}, s)
    if s.did("text"):
        return "There is no number to text."
    return len(s.did("add_to_list")) == 1 or "Nobody will ever tell this customer. Put it on Nell's list."`, solution: `def on_finished(ticket, shop):
    if ticket["told"]:
        return
    if not ticket["phone"]:
        shop.add_to_list(ticket["id"], "No phone number")
        return
    shop.text(ticket["phone"], f"Hi {ticket['name']}, your bike is ready to collect. Ticket {ticket['id']}. Pedal & Post, open until 6.")
    shop.mark_told(ticket["id"])`, hints: ['Start with the two reasons not to text. Give each its own `if`, and end it with `return`.', 'Then text, then mark. In that order.'], after: `Two things here are worth more than the code:

- **Nothing disappears.** Every case ends in an action or on somebody’s list.
- **Do it, then write it down.** If you write it down first and the text fails, the system says “told” and nobody ever finds out.` },
    { type: 'quiz', id: 'no-ai', ask: 'You have solved Rosa’s problem without any AI. She asked for AI. What do you say?', options: [
      { t: '“This fixes the full hooks. It is a rule, so it does the same thing every time and costs a few cents a month. If you ever want the shop to answer messages at night, that part would need AI.”', ok: true, why: 'Honest, useful, and it tells her what AI would be good for. This is what makes owners call you again.' },
      { t: 'Add a model that writes a different friendly text for every customer', why: 'More cost, more risk, and the customer only wants to know whether the bike is ready.' },
      { t: 'Do not mention it, and hope she does not ask', why: 'She will find out. Then she wonders what else you did not mention.' },
    ], why: 'You are paid for the hooks being empty. The best tool is the dullest one that works.' },
  ],
};
