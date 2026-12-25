export default {
  why: 'The text service is down for four seconds. The booking system answers twice. A demo never meets this. A shop meets it on its first Saturday, and it is what separates a program from a product.',
  competencies: ['automation'],
  outcomes: ['Say which errors to retry and which never to', 'Do something twice without harm', 'Make sure a failure ends on somebody’s list'],
  body: [
    `## Three kinds of no

When you ask another system to do something, it can fail in three ways. They need three different answers.

| What comes back | Example | What to do |
|---|---|---|
| **No, and it will stay no** | There is no such customer. The number has too few digits. | Do not try again. Tell a person. |
| **Not now** | Too many requests. Down for maintenance. | Wait a moment and try again, a few times. |
| **Silence** | You waited ten seconds and heard nothing. | The hard one. Read on. |

Silence is called a **timeout**, and it is dangerous because **you do not know whether it happened**. Perhaps the request never arrived. Perhaps the text was sent and only the “OK” got lost on its way back.`,
    { type: 'quiz', id: 'silence', ask: 'You send a customer a text. The service does not answer. You send it again, and it works. What could have happened?', options: [
      { t: 'The customer may have received two texts', ok: true, why: 'The first may have gone out, with only the answer getting lost.' },
      { t: 'The customer received exactly one, because the first one failed', why: 'You do not know that it failed. You only know that you heard nothing.' },
      { t: 'The service refunds you one text', why: 'It does not know that you are unhappy.' },
    ], why: 'For a text that is annoying. For a payment it is a phone call from an angry customer and a letter from their bank.' },
    `## The key that makes it safe

The way out is an **idempotency key**. It is a long word for a simple idea: give every action a name of its own, and send the name along. If the other system has already done something with that name, it does nothing and says “done”.

The name must come from the **event**, not from the moment. \`"ready-R1046"\` is good: the same bike always gives the same name. A random number is useless, because the second try would get a different one.

Many payment and messaging services accept such a key. If yours does not, keep your own list of what you have done, and look at it first.`,
    { type: 'sort', id: 'keys', ask: 'Which of these are good keys?', bins: [{ id: 'good', name: 'Good key' }, { id: 'bad', name: 'Bad key' }], items: [
      { t: 'ready-R1046, for the text that says bike R1046 is ready', bin: 'good', why: 'Same bike, same event, same key.' },
      { t: 'The current time, down to the second', bin: 'bad', why: 'The second try happens later, so it looks like a new action.', no: 'What would it be on the second try?' },
      { t: 'reminder-A311-2026-10-06, for a reminder about appointment A311 on that day', bin: 'good', why: 'One reminder for one appointment on one day. If it moves to another day, it gets a new reminder, which is right.' },
      { t: 'The customer’s phone number', bin: 'bad', why: 'Then they would get only one text from you in their whole life.', no: 'What about their next bike?' },
      { t: 'The id of the web form entry that started it', bin: 'good', why: 'One entry, one action, however often the message arrives.' },
    ] },
    { type: 'lab', id: 'patient', title: 'Try again, safely', task: `Write \`patiently(action, *args, **kwargs)\`. It calls \`action(*args, **kwargs)\` and returns the result. When a \`ShopError\` with the code \`"timeout"\` comes up, it tries again, up to 4 times altogether. After that, or for any other code, it lets the error out with \`raise\`.

(\`*args, **kwargs\` means: whatever is given to me, I pass on.)`, starter: `def patiently(action, *args, **kwargs):
    try:
        return action(*args, **kwargs)
    except ShopError:
        return None`, check: `
@check("Gives back the result when all is well")
def _():
    s = Fake(book=lambda t: "booked " + t)
    return same(m.patiently(s.book, "Tuesday"), "booked Tuesday")
@check("Tries again after silence")
def _():
    s = Fake(fails={"book": 2}, book=lambda t: "booked " + t)
    return same(m.patiently(s.book, "Tuesday"), "booked Tuesday")
@check("Gives up after four tries, and says so")
def _():
    s = Fake(fails={"book": 9}, book=lambda t: "booked")
    try:
        got = m.patiently(s.book, "Tuesday")
    except ShopError:
        return same(9 - s.fails["book"], 4)
    return f"It returned {got!r}, as if nothing had happened. Let the error out with raise."
@check("Does not repeat a clear no")
def _():
    tries = []
    def book(t):
        tries.append(t)
        raise ShopError("not_found", "No such customer.")
    try:
        m.patiently(book, "Tuesday")
    except ShopError:
        return len(tries) == 1 or f"It asked {len(tries)} times. A clear no will not change."
    return "The caller must hear about this error."`, solution: `def patiently(action, *args, **kwargs):
    for attempt in range(4):
        try:
            return action(*args, **kwargs)
        except ShopError as error:
            if error.code != "timeout" or attempt == 3:
                raise`, hints: ['`for attempt in range(4):` counts 0, 1, 2, 3. Put the try inside it.', 'In the except part: `if error.code != "timeout" or attempt == 3: raise`. Otherwise the loop simply goes round again.'], after: 'Outside, wait a little longer before each new try: one second, two, four. If a service is struggling, hundreds of programs knocking at once will not help it.' },
    `## Every failure ends on somebody’s list

Retrying solves most failures. For the rest there is one rule: **nothing disappears quietly**. If your program cannot do its job, it tells a person, with everything they need to do it by hand.

An empty \`except: pass\` is the most expensive line in small-business software. It means: if something goes wrong, tell nobody.`,
    { type: 'lab', id: 'whole', title: 'The whole thing', task: `\`patiently\` is ready to use. Write \`tell_customer(ticket, shop)\`:

- Send \`shop.text(phone, message, key=...)\` with a key that belongs to this ticket.
- If it cannot be sent, call \`shop.add_to_list(ticket_id, reason)\`, so Nell can ring.
- It must be safe to run it twice for the same ticket: the customer gets one text.`, starter: `def patiently(action, *args, **kwargs):
    for attempt in range(4):
        try:
            return action(*args, **kwargs)
        except ShopError as error:
            if error.code != "timeout" or attempt == 3:
                raise


def tell_customer(ticket, shop):
    shop.text(ticket["phone"], f"Hi {ticket['name']}, your bike {ticket['id']} is ready.")`, check: `
T = {"id": "R1046", "name": "Mira", "phone": "555-0142"}
class Texts:
    """A text service that sends each key once. lost: how many times it sends the text and then goes silent."""
    def __init__(self, lost=0, down=0, wrong=False):
        self.sent, self.keys, self.lost, self.down, self.wrong, self.listed = [], set(), lost, down, wrong, []
    def text(self, phone, message, key=None):
        if self.wrong:
            raise ShopError("bad_request", "That is not a phone number.")
        if self.down > 0:
            self.down -= 1
            raise ShopError("timeout", "No answer.")
        if key is None or key not in self.keys:
            self.sent.append(message)
            self.keys.add(key)
        if self.lost > 0:
            self.lost -= 1
            raise ShopError("timeout", "No answer.")
        return "ok"
    def add_to_list(self, ticket_id, reason):
        self.listed.append((ticket_id, reason))
@check("Sends the text")
def _():
    s = Texts(); m.tell_customer({**T}, s); return same(len(s.sent), 1)
@check("Gets through when the service is slow")
def _():
    s = Texts(down=2); m.tell_customer({**T}, s); return same(len(s.sent), 1)
@check("One text, even when only the answer got lost")
def _():
    s = Texts(lost=1); m.tell_customer({**T}, s); return len(s.sent) == 1 or f"The customer got {len(s.sent)} texts. Send a key along."
@check("Safe to run twice, and the next bike still gets its text")
def _():
    s = Texts(); m.tell_customer({**T}, s); m.tell_customer({**T}, s)
    if len(s.sent) != 1:
        return f"Running it twice sent {len(s.sent)} texts."
    m.tell_customer({**T, "id": "R1047"}, s)
    return len(s.sent) == 2 or "The same customer brought another bike, and heard nothing. The key must belong to the ticket."
@check("When it cannot be sent, Nell hears about it")
def _():
    s = Texts(wrong=True); m.tell_customer({**T}, s)
    if not s.listed:
        return "Nobody will ever know that this customer was not told."
    down = Texts(down=9); m.tell_customer({**T}, down)
    return len(down.listed) == 1 or "The service stayed silent, and Nell was not told."`, solution: `def patiently(action, *args, **kwargs):
    for attempt in range(4):
        try:
            return action(*args, **kwargs)
        except ShopError as error:
            if error.code != "timeout" or attempt == 3:
                raise


def tell_customer(ticket, shop):
    message = f"Hi {ticket['name']}, your bike {ticket['id']} is ready."
    try:
        patiently(shop.text, ticket["phone"], message, key=f"ready-{ticket['id']}")
    except ShopError as error:
        shop.add_to_list(ticket["id"], f"Please ring {ticket['name']}: the text did not go out ({error.message})")`, hints: ['`patiently(shop.text, phone, message, key=f"ready-{ticket[\'id\']}")`', 'Put that inside `try:` and catch `ShopError`. In the except part, call `shop.add_to_list(...)`.'], after: 'You have just written the most valuable twelve lines in this course. Every client on the street has a system that goes silent sooner or later.' },
    { type: 'quiz', id: 'model-down', ask: 'The AI service itself is down for an hour on a Saturday. What should your program do with the messages that come in?', options: [
      { t: 'Put them in front of a person, and say plainly that they have not been read', ok: true, why: 'That is how the shop worked before you came. Falling back to the old way is a good plan, as long as people know that it has happened.' },
      { t: 'Wait until it is back, then answer them all', why: 'Perhaps for a newsletter. Not for somebody who smells gas.' },
      { t: 'Switch to a second provider without telling anybody', why: 'A second provider can be a good idea. Then test it as carefully as the first, and write it down for the client.' },
    ] },
  ],
};
