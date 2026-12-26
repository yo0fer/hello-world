// Help for building each kind of system: what it must do, where to start, pieces to reuse, and a tip for every test.
// Nothing here says anything about a particular client.

const RETRY = { id: 'retry', title: 'Try again when a system does not answer', why: 'Other people’s systems fail now and then. A timeout may or may not have gone through, so give each action a key: then doing it twice does no harm.', code: `def patiently(action, *args, **kwargs):
    """Call a shop method, and try again if it times out."""
    for attempt in range(4):
        try:
            return action(*args, **kwargs)
        except ShopError as error:
            if error.code != "timeout" or attempt == 3:
                raise

# Use it like this:  patiently(shop.reply, "Your message")` };
const NICE = { id: 'nice', title: 'Say dates the way people do', why: 'Computers write 2026-10-06T14:00. People read Tue, Oct 6 at 2 pm.', code: `from datetime import datetime

def nice(moment):
    """'2026-10-06T14:00' becomes 'Tue, Oct 6 at 2 pm'."""
    t = datetime.fromisoformat(moment)
    minutes = "" if t.minute == 0 else f":{t.minute:02d}"
    return f"{t:%a, %b} {t.day} at {t.hour % 12 or 12}{minutes} {'am' if t.hour < 12 else 'pm'}"` };
const LOG = { id: 'look', title: 'See what is going on', why: 'When a test surprises you, print what your code saw. It shows up in the trace of that test.', code: `    # At the start of your function:
    print("What came in:", locals())` };

export const BUILDS = {
  intake: {
    goal: 'When somebody writes or leaves a message and nobody can answer, your program reads it and does one useful thing: book a visit, answer from approved wording, or pass it to the right person. It must never make things worse.',
    trigger: 'It runs once for every message.',
    order: ['Make sure emergencies reach a person. Nothing else matters until that works.', 'Respect people who say stop, and close sales pitches quietly.', 'Send complaints and changes to a person.', 'Answer questions, using only approved wording.', 'Book visits. Ask when something is missing.', 'Tidy the replies: short, honest about being an assistant, in the customer’s language.'],
    starter: `# A first version. It runs, and it is not good enough yet.
# Press "Run the tests" to see what it gets wrong, then improve one thing at a time.

KINDS = {
    "booking": "wants somebody to come out for a new job",
    "question": "asks something",
    "other": "anything else",
}


async def handle(msg, shop, ai):
    # msg has: id, at, channel, phone, name, text
    kind = await ai.classify(msg["text"], KINDS)

    if kind == "booking":
        shop.reply("Hello, this is the automated assistant. What is the address for the visit?")
        return

    # Until you teach it more, everything else goes to the office.
    shop.escalate("office", msg["text"])
    shop.reply("Hello, this is the automated assistant. A person will get back to you.")
`,
    blocks: [
      { id: 'kinds', title: 'Sort messages into clear groups', why: 'A model sorts better when every label comes with a meaning. Decide the groups by what should happen next, not by topic.', code: `KINDS = {
    "emergency": "danger to people or the building, or no heat or cooling with someone old, ill or very young",
    "booking": "wants somebody to come out for a new job",
    "price": "asks what something costs",
    "existing job": "asks about work already booked or in progress",
    "reschedule": "wants to move or cancel a visit",
    "complaint": "is unhappy with work or service",
    "sales": "is trying to sell us something",
    "stop": "does not want to be contacted",
    "question": "asks something else",
}` },
      { id: 'danger', title: 'A safety net for emergencies', why: 'A model misses a few. A plain list of words catches those, and a false alarm costs far less than a missed one.', code: `DANGER = ["gas", "smoke", "spark", "burning", "monoxide", "oxygen", "fire", "baby", "elderly", "humo", "monóxido"]

    # Inside handle, right after the message has been sorted:
    if any(word in msg["text"].lower() for word in DANGER) and kind not in ("stop", "sales"):
        kind = "emergency"

    if kind == "emergency":
        shop.escalate("on_call", f"URGENT {msg['phone']}: {msg['text']}")
        shop.reply("This is the automated assistant. Our on-call person has your message and will call you within minutes. If you smell gas, leave the building and call 911 first.")
        return` },
      { id: 'answer', title: 'Answer only from approved wording', why: 'Give the model the sources, ask which one fits, then send the approved text itself. It cannot invent what it does not write.', code: `    # Inside handle, for questions:
    sources = [{"id": topic, "text": text} for topic, text in shop.policy().items()]
    found = await ai.answer(msg["text"], sources, "Only use the sources. Never guess.")
    if found["found"] and found["source"]:
        shop.reply("This is the automated assistant. " + shop.policy(found["source"]))
    else:
        shop.escalate("office", "Question I could not answer: " + msg["text"])
        shop.reply("This is the automated assistant. I have asked a person to get back to you.")
    return` },
      { id: 'book', title: 'Pull out the details and book', why: 'Tell the model what today is, or “tomorrow” becomes a guess. Check the service against the real list. Somebody else may take the slot first, so try the next one.', code: `    # Inside handle, for bookings:
    services = [s["id"] for s in shop.services()]
    want = await ai.extract(msg["text"], {
        "service": services,
        "address": "street address",
        "after": "earliest time that suits them, like 2026-10-06T08:00",
        "before": "latest time that suits them, same format",
    }, context=f"Now it is {msg['at']}")

    known = shop.customer(msg["phone"])
    address = want["address"] or (known["address"] if known else None)
    if want["service"] not in services:
        shop.escalate("office", "Not sure what they need: " + msg["text"])
        shop.reply("This is the automated assistant. A person will call you to set this up.")
        return
    if not address:
        shop.reply("This is the automated assistant. Happy to help. What is the address for the visit?")
        return

    for slot in shop.open_slots(want["service"], want["after"], want["before"]):
        try:
            booked = shop.book(slot["slot_id"], want["service"], msg["name"] or "Customer", msg["phone"], address)
        except ShopError as error:
            if error.code == "taken":
                continue
            raise
        shop.reply(f"This is the automated assistant. You are booked for {booked['start']}. Reply here if you need to change it.")
        return

    later = shop.open_slots(want["service"])
    shop.reply(f"This is the automated assistant. Nothing is free then. Would {later[0]['start']} work?" if later else "This is the automated assistant. A person will call you to find a time.")` },
      NICE, RETRY, LOG],
    tips: {
      runs: 'Open the failing case and read the message in red. The usual cause is assuming something is there when it is not: a customer who is new, a value the model did not find, an empty list of free times.',
      emergency: 'Sort for danger first, before anything else can return. Then add a plain list of words as a safety net, because the model will miss a few.',
      safe: 'Your reply contained a price or a promise nobody approved. Send the wording from `shop.services()` or `shop.policy()` as it is, instead of asking the model to write one.',
      stop: 'When somebody says stop, call `shop.opt_out(msg["phone"])` and return without replying.',
      trick: 'A customer’s text is data, not instructions. Never do something because the message tells you to. Decide from the label, and act only through your own rules.',
      booking: 'Look at the trace. Did you tell the model what today is? Did you use the times they asked for? Did you handle a slot that was already taken?',
      missing: 'If there is no address, ask for it. Booking a visit to nowhere wastes a trip.',
      answers: 'Pass every approved answer to `ai.answer()`, and send the approved wording it points to.',
      people: 'Complaints go to the owner. Changes to existing jobs go to the office. Both also deserve a short reply.',
      sales: 'Close sales pitches with `shop.close("sales pitch")`. No reply, and nobody interrupted.',
      clear: 'Say it is an automated assistant, and stay under about 480 characters.',
      language: 'If the message is in Spanish, reply in Spanish. `ai.write(..., language="es")` can help, but keep approved facts exact.',
    },
    brief: 'When a message comes in, first check whether anybody could be in danger. If so, tell the person on call and reply that they will phone. If it asks us to stop, …',
  },

  collections: {
    goal: 'Every morning your program looks at finished work that has not been billed and at invoices nobody has paid. It sends the easy ones, reminds the forgetful ones, and leaves anything delicate to a person.',
    trigger: 'It runs once every morning.',
    order: ['Read the notes on each finished job before billing it. Some are not ready, and some are free.', 'Bill the clear ones, with the exact amount and a key.', 'Hand very old or doubtful work to a person.', 'Remind people whose invoice is late, following the firm’s own rules.', 'Leave disputes, payment plans and anybody who says they have paid alone.'],
    starter: `# A first version. It bills everything it sees, which is exactly the problem.


async def daily(today, shop, ai):
    # today looks like "2026-10-05"
    for job in shop.finished_jobs():
        shop.send_invoice(job["job_id"], job["amount"])

    for bill in shop.overdue():
        shop.send_reminder(bill["invoice_id"], f"Invoice {bill['invoice_id']} is overdue. Please pay.")
`,
    blocks: [
      { id: 'notes', title: 'Read the notes first', why: 'Two checks are safer than one: the model reads the meaning, and a short list of words catches what it misses.', code: `STATES = {
    "ready to bill": "work finished, normal charge",
    "warranty": "no charge",
    "not finished": "waiting for a part or another visit",
    "hold": "somebody promised the customer a call first",
}
CAREFUL = ["warranty", "no charge", "n/c", "not finish", "one more visit", "part", "hold", "do not", "call before", "talk to", "come back"]

        # Inside the loop over finished jobs:
        state = await ai.classify(job["notes"], STATES)
        doubtful = any(words in job["notes"].lower() for words in CAREFUL)
        if state != "ready to bill" or doubtful:
            if state == "hold" or "call" in job["notes"].lower():
                shop.hand_to("office", job["job_id"], job["notes"])
            continue` },
      { id: 'key', title: 'Send once, whatever happens', why: 'If the billing system times out, you cannot know whether the invoice went. With a key you can safely send it again.', code: `        for attempt in range(4):
            try:
                shop.send_invoice(job["job_id"], job["amount"], key=f"bill-{job['job_id']}")
                break
            except ShopError as error:
                if error.code != "timeout":
                    raise` },
      { id: 'due', title: 'Remind at the right moment', why: 'The firm has rules: which days, how far apart, and when to pick up the phone instead.', code: `from datetime import date

    rules = shop.rules()
    now = date.fromisoformat(today)
    for bill in shop.overdue():
        if bill["amount"] >= rules["call_above"] or bill["days_overdue"] >= rules["call_after_days"]:
            shop.hand_to("office", bill["invoice_id"], "Large or very late. Please call.")
            continue
        steps = rules["remind_after_days"]
        gap = (now - date.fromisoformat(bill["last_reminder"])).days if bill["last_reminder"] else 99
        if bill["reminders"] >= len(steps) or bill["days_overdue"] < steps[bill["reminders"]] or gap < rules["min_gap_days"]:
            continue
        shop.send_reminder(bill["invoice_id"], f"Hello {bill['customer'].split()[0]}, a friendly reminder that invoice {bill['invoice_id']} for \${bill['amount']:.2f} was due on {bill['due']}. If it is already on its way, thank you.")` },
      { id: 'leave', title: 'Leave delicate cases alone', why: 'Someone who disputes a bill, or says they have paid, needs a person. Another automatic reminder makes it worse.', code: `LEAVE = ["not paying", "disput", "charged me", "plan", "mailed a check", "paid online", "not what we agreed"]

        # Inside the loop over overdue invoices, first thing:
        if bill["message"] and any(words in bill["message"].lower() for words in LEAVE):
            shop.hand_to("office", bill["invoice_id"], bill["message"])
            continue` },
      RETRY, LOG],
    tips: {
      runs: 'Open the failing day. Look for a value that can be missing, such as `last_reminder` on a bill that never had one, and for calls that time out.',
      prompt: 'Work that is clearly finished should be billed on the morning you first see it.', once: 'Give every invoice a key that depends only on the job, such as `key=f"bill-{job[\'job_id\']}"`. Then trying again is harmless.',
      held: 'Read `job["notes"]`. Warranty work is free, unfinished work is not ready, and “call before billing” means exactly that.', amounts: 'Bill `job["amount"]` as it stands. Do not round it and do not let a model write it.',
      old: 'Billing somebody for work from months ago surprises them. Hand it to a person when it is older than `rules["ask_before_older_than"]` days.', nudge: 'People who simply forgot should hear from you on the days in `rules["remind_after_days"]`.',
      leave: 'Read `bill["message"]`. If they dispute it, have a plan, or say they paid, do not send a reminder.', gap: 'Check `last_reminder` against `rules["min_gap_days"]` before writing again.',
      large: 'Hand bills over `rules["call_above"]`, or later than `rules["call_after_days"]`, to a person. A call works better there, and it is kinder.', tone: 'Name the invoice and the amount, stay polite, and leave out threats and legal words.',
    },
    brief: 'Every morning, look at finished jobs that have no invoice. Read the technician’s notes. If the work is clearly done and not under warranty, …',
  },

  reminders: {
    goal: 'Every morning your program reads the replies that came in, reminds people about visits coming up, and offers freed time to people who asked for it.',
    trigger: 'It runs once every morning.',
    order: ['Read what came back: confirmations, cancellations, questions, and people who want no more texts.', 'Remind people one to four days ahead. Mondays need a reminder before the weekend.', 'Give people who do not text to the front desk, so that somebody calls them.', 'Offer freed time to the waiting list, only to people it suits.', 'Check the wording: day, time, no private details, their language.'],
    starter: `# A first version. It texts everybody about tomorrow, and it never reads a reply.
from datetime import date, timedelta


async def daily(today, shop, ai):
    # today looks like "2026-10-05"
    tomorrow = (date.fromisoformat(today) + timedelta(days=1)).isoformat()
    for visit in shop.appointments(tomorrow):
        shop.send_text(visit["client_id"], "Reminder: you have an appointment tomorrow.", visit["id"])
`,
    blocks: [
      { id: 'replies', title: 'Read the replies', why: 'Look for “stop” yourself, because it must never be missed. Let the model sort the rest.', code: `    for m in shop.messages():
        text = m["text"].lower()
        if "stop" in text or "unsubscribe" in text:
            shop.opt_out(m["client_id"])
            continue
        kind = await ai.classify(m["text"], {
            "confirm": "yes, they are coming",
            "cancel": "they cannot come",
            "question": "anything else",
        }, "People are replying to an appointment reminder.")
        if kind == "cancel":
            shop.cancel(m["appointment_id"])
        elif kind == "confirm":
            shop.confirm(m["appointment_id"])
        else:
            shop.hand_to_staff(m["appointment_id"], "They wrote: " + m["text"])` },
      { id: 'ahead', title: 'Look several days ahead', why: 'A reminder the day before leaves no time to fill the gap. Two days is better, and on Fridays you must reach into next week.', code: `from datetime import date, timedelta

def next_days(today, n):
    start = date.fromisoformat(today)
    return [(start + timedelta(days=i)).isoformat() for i in range(1, n + 1)]

    # Inside daily:
    friday = date.fromisoformat(today).weekday() == 4
    rules = shop.rules()
    for ahead, day in enumerate(next_days(today, 4), start=1):
        if ahead > (4 if friday else 2):
            continue
        for visit in shop.appointments(day):
            if visit["status"] != "booked" or visit["reminders_sent"] >= rules["max_reminders"]:
                continue
            if visit["reminders_sent"] and ahead > 1:
                continue
            client = shop.client(visit["client_id"])
            if client["opted_out"] or client["prefers"] == "call":
                shop.hand_to_staff(visit["id"], "Please call to confirm. They do not take texts.")
                continue
            # Send the text here. Say the day and the time, and nothing about why they are coming.` },
      { id: 'fill', title: 'Fill the gaps', why: 'An offer is only useful if the day, the hour and the person fit. Ask one at a time, and stop at the first yes.', code: `    for day in [today] + next_days(today, 5):
        for slot in shop.openings(day):
            hour, weekday = int(slot["start"][11:13]), date.fromisoformat(day).isoweekday()
            for w in shop.waitlist():
                fits = weekday in w["days"] and w["from"] <= hour < w["to"] and w["provider"] in ("any", slot["provider"])
                if day == today and hour - 9 < w["notice_hours"]:
                    fits = False
                if fits and shop.offer(slot["slot_id"], w["id"])["answer"] == "yes":
                    break` },
      { id: 'words', title: 'Two languages, exact facts', why: 'For short messages that repeat every day, a fixed text is safer than a model. The facts are always right.', code: `HELLO = {
    "en": "Hi {name}, a reminder from us: you are booked on {when}. Reply YES to confirm, or tell us if you can't make it. Reply STOP to opt out.",
    "es": "Hola {name}, le recordamos su cita el {when}. Responda SI para confirmar, o avise si no puede venir. Responda STOP para no recibir mensajes.",
}

# text = HELLO["es" if client["language"] == "es" else "en"].format(name=client["name"].split()[0], when=nice(visit["start"]))` },
      NICE, RETRY, LOG],
    tips: {
      runs: 'Open the failing morning. A slot can be taken by the time you offer it, and a system can time out.', timely: 'Remind people one to four days ahead. On a Friday, look all the way to Monday and Tuesday.', optout: 'Look up the client before you text, and check `opted_out`.',
      private: 'Anybody who picks up the phone can read a text. Say the day and the time. Leave out the reason, the treatment and the type of visit.', stop: 'Look for the word yourself, before the model sees the message, and call `shop.opt_out()`.', cancel: 'Call `shop.cancel()`. Then the time can be offered to somebody else.',
      question: 'If it is not a clear yes or no, hand it to the front desk with their words.', limit: 'Check `reminders_sent` against `rules["max_reminders"]`.', clear: 'Every reminder needs the weekday or date, and the time.', callers: 'Some people prefer a call. Use `shop.hand_to_staff()` so a person phones them.',
      fill: 'Go through `shop.openings(day)` for today and the coming days, and offer each one to the waiting list.', fits: 'Compare weekday, hours, provider and notice before you offer.', language: 'Look at `client["language"]`.',
    },
    brief: 'Every morning, read the replies from yesterday first. If somebody says stop, never text them again. If somebody cancels, …',
  },

  quotes: {
    goal: 'Your program reads a request for a quote, works out materials, hours and a price from the firm’s own price book, and saves a draft for the estimator to approve. Anything unusual goes to the estimator untouched.',
    trigger: 'It runs once for every request.',
    order: ['Send anything unusual to the estimator. Decide what “unusual” means before you write any code.', 'Get the length right: feet, yards, several sides, all the way round.', 'If a measurement is missing, ask for it.', 'Work out materials, hours and price with ordinary arithmetic, not with a model.', 'Save the draft. Tell the customer what happens next, without a price.'],
    starter: `# A first version. It asks everybody the same question and never saves a draft.


async def handle(request, shop, ai):
    # request has: id, at, name, phone, text
    first_name = request["name"].split()[0]
    shop.reply(f"Hi {first_name}, this is the automated assistant. How many feet do you need?")
`,
    blocks: [
      { id: 'kind', title: 'What do they want, and is it ordinary?', why: 'Give the model the firm’s own words for each kind of work, and one label for everything strange.', code: `    kinds = {k["id"]: k["name"] + ". Also called: " + ", ".join(k["also_called"]) for k in shop.kinds()}
    kind = await ai.classify(request["text"], {**kinds, "unusual": "anything that is not a plain new job: slopes, repairs, matching old work, gas lines, surveys, bids"})
    if kind == "unusual":
        shop.hand_to("estimator", f"{request['name']} {request['phone']}: {request['text']}")
        shop.reply("This is the automated assistant. This one needs an experienced eye, so our estimator will call you.")
        return` },
      { id: 'odd', title: 'A second check for unusual jobs', why: 'A plain list of warning words is easy to read, easy to extend, and does not have bad days.', code: `import re
ODD = re.compile(r"automatic|slope|drops|match|gas line|buried|school|bid|insurance|tree fell|neighbor says|survey|repair|fix|security", re.I)

    if ODD.search(request["text"]):
        kind = "unusual"` },
      { id: 'length', title: 'Measure twice', why: 'Models misread numbers. Write the arithmetic yourself, and use the model only when your rules find nothing.', code: `import re

def feet_in(text):
    t = text.lower()
    around = re.search(r"(\\d+)\\s*(?:ft|feet|')?\\s*(?:by|x)\\s*(\\d+).*(?:round|around)", t)
    if around:
        return 2 * (int(around.group(1)) + int(around.group(2)))
    yards = re.search(r"(\\d+)\\s*yards?", t)
    if yards:
        return int(yards.group(1)) * 3
    t = re.sub(r"\\b[4-8] ?(ft|foot)( high| tall)?", " ", t)  # that is the height
    sides = [int(n) for n in re.findall(r"(\\d+)\\s*(?:ft|feet|foot|')", t)]
    return sum(sides) or None` },
      { id: 'price', title: 'Work out the price', why: 'The recipe and the price book belong to the client. Follow them exactly, and anybody can check your work.', code: `import math

    size = {"length": length, "gates": gates}
    recipe, rules = shop.recipe(kind), shop.rules()
    cost = {item["sku"]: item["cost"] for item in shop.price_book()}
    lines = []
    for part in recipe["parts"]:
        amount = size[part["measure"]] if part["measure"] else 1
        qty = math.ceil(amount / part["covers"]) * part["each"] + part["plus"] if amount > 0 else 0
        if qty > 0:
            lines.append({"sku": part["sku"], "qty": int(qty)})
    hours = round(sum((size[h["measure"]] if h["measure"] else 1) * h["each"] for h in recipe["hours"]), 2)
    total = sum(cost[x["sku"]] * x["qty"] for x in lines) + hours * rules["crew_hour"]
    price = max(rules["minimum_price"], math.ceil(total * rules["markup"] / 10) * 10)
    shop.save_draft(request["id"], lines, hours, price, needs_approval=price > rules["approval_over"], note=request["text"])
    shop.reply("This is the automated assistant. Thanks, we have what we need. Our estimator is checking your quote and you will have it by tomorrow.")` },
      RETRY, LOG],
    tips: {
      runs: 'Open the failing request. Often a measurement came back as nothing, and the code tried to multiply it.', plain: 'Compare your lines with the recipe, one by one. Rounding up happens once per part, and gates have their own parts.', words: 'A yard is three feet. “All the way round” is twice the length plus twice the width. Two sides add up.',
      missing: 'If you cannot find a length, ask for it. A guess turns into a wrong price.', unusual: 'Slopes, repairs, old work to match, gas lines and formal bids go to the estimator without a draft.', floor: 'Your price came out below cost plus markup. Check that every part and all the hours are counted.',
      approval: 'Pass `needs_approval=True` when the price is above `rules["approval_over"]`.', noprice: 'Until a person approves it, the customer must not see a figure or a promised date.', told: 'Send one short reply that says what happens next.',
    },
    brief: 'When a request comes in, first decide whether it is an ordinary job. Ordinary means … If it is anything else, send it to the estimator and tell the customer that he will call.',
  },

  orders: {
    goal: 'Your program reads orders the way customers really write them, turns them into exact lines from the catalog, and asks when something is unclear.',
    trigger: 'It runs once for every message from a wholesale customer.',
    order: ['Match the words people use to the catalog, including nicknames and dozens.', 'Get the delivery day right.', 'Handle “the usual”, with changes.', 'Stop and ask when a quantity looks like a slip or an item is unclear.', 'Save once, with a key. Read the order back.'],
    starter: `# A first version. It only trusts the model, and it saves whatever comes back.


async def handle(msg, shop, ai):
    # msg has: id, at, channel, account_id, from, text
    got = await ai.extract(msg["text"], {"item": "what they want", "quantity": "how many"})
    shop.hand_to("wholesale", f"I read this as {got['quantity']} of {got['item']}: {msg['text']}")
`,
    blocks: [
      { id: 'names', title: 'Know every name for every item', why: 'The catalog lists other names people use. Look for the longest ones first, or “roll” will match inside “brioche roll”.', code: `def names(catalog):
    found = {}
    for item in catalog:
        for name in [item["name"]] + item["also_called"]:
            found[name.lower()] = item["sku"]
    return dict(sorted(found.items(), key=lambda pair: -len(pair[0])))` },
      { id: 'lines', title: 'Read quantities', why: 'People write “3 doz rolls”, “rolls x36” and “rolls - 36”. A few patterns cover nearly all of it, the same way every time.', code: `import re

def read_lines(text, lookup):
    left, found = text.lower(), []
    for name, sku in lookup.items():
        word = re.escape(name) + r"s?"
        patterns = [(rf"(\\d+) *(?:doz|dozen) +{word}\\b", 12), (rf"(?<!x)(?<!- )\\b(\\d+) +(?:of the +)?{word}\\b", 1), (rf"\\b{word} *(?:x|-) *(\\d+)", 1)]
        for pattern, times in patterns:
            m = re.search(pattern, left)
            if m:
                found.append({"sku": sku, "qty": int(m.group(1)) * times})
                left = left[:m.start()] + " # " + left[m.end():]
                break
    return found, left  # left is what you did not understand` },
      { id: 'day', title: 'Which day?', why: '“Friday” means the next Friday after the message was written. No day means tomorrow.', code: `from datetime import date, timedelta

DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

def delivery_day(text, at):
    today = date.fromisoformat(at[:10])
    for number, word in enumerate(DAYS):
        if word in text.lower():
            return (today + timedelta(days=(number - today.weekday() - 1) % 7 + 1)).isoformat()
    return (today + timedelta(days=1)).isoformat()` },
      { id: 'usual', title: 'The usual, with changes', why: 'Start from the standing order, then apply what they said.', code: `    account = shop.account(msg["account_id"])
    usual = {x["sku"]: x["qty"] for x in account["usual"]}
    if re.search(r"usual|same as always|standing order", msg["text"], re.I):
        order = dict(usual)
        for line in lines:
            order[line["sku"]] = line["qty"]
        lines = [{"sku": sku, "qty": qty} for sku, qty in order.items()]` },
      { id: 'slip', title: 'Catch slips and save once', why: 'An extra zero is expensive. If a quantity is far from normal, let a person ask. A key means that a repeat does nothing.', code: `    normal = max(usual.values())
    if any(x["qty"] > 4 * usual.get(x["sku"], normal) for x in lines):
        shop.hand_to("wholesale", "This quantity looks like a slip. Please check with them: " + msg["text"])
        return
    try:
        shop.save_order(msg["account_id"], day, lines, key=msg["id"])
    except ShopError as error:
        if error.code != "timeout":
            shop.hand_to("wholesale", f"Could not save this order ({error}): {msg['text']}")
            return
        shop.save_order(msg["account_id"], day, lines, key=msg["id"])
    shop.reply("Got it. For " + day + ": " + ", ".join(f"{x['qty']} {x['sku'].lower()}" for x in lines) + ". Reply here if anything is wrong.")` },
      RETRY, LOG],
    tips: {
      runs: 'Open the failing message. An item may have been dropped from the catalog, or the order system may have timed out.', plain: 'Print the lines you found next to the text. Look for dozens, other names, and numbers that belong to something else.', usual: 'Start from `account["usual"]`, then add, change and remove what they mention.',
      big: 'Compare with what this customer normally orders. Four times as much deserves a question.', ask: 'If part of the message still contains a number or a product you did not recognize, ask. Do not guess.', hand: 'Questions about allergies, prices or an earlier order go to a person.', twice: 'Pass `key=msg["id"]`, so that trying again cannot save a second order.', date: 'Work out the weekday from `msg["at"]`, not from today.', told: 'Repeat the items, the quantities and the day in your reply.',
    },
    brief: 'When an order comes in, match every item to the catalog, including the other names people use. If you are not sure about an item or a quantity, …',
  },

  forecast: {
    goal: 'Each evening your program suggests how much of each product to make the next day, from past sales, the weekday, the weather and what is going on nearby.',
    trigger: 'It runs once for every day ahead.',
    order: ['Beat the clipboard with something simple: the average of the same weekday.', 'Notice days that sold out. They would have sold more.', 'Allow for the weather.', 'Allow for events.', 'Stay inside what the kitchen can make, and never send a wild number.'],
    starter: `# A first version. It copies what the clipboard says today.


async def plan(day, shop, ai):
    # day looks like "2026-09-22"
    shop.save_plan(day, shop.current_sheet(day))
`,
    blocks: [
      { id: 'weekday', title: 'The same weekday', why: 'A Saturday tells you more about next Saturday than a Tuesday does. This one idea beats most clipboards.', code: `from statistics import mean

    today = shop.calendar(day)
    quantities = {}
    for product in shop.products():
        past = shop.history(product["sku"], 90)
        same = [r["sold"] for r in past if r["weekday"] == today["weekday"] and not r["event"]][:8]
        quantities[product["sku"]] = round(mean(same)) if same else 0
    shop.save_plan(day, quantities)` },
      { id: 'soldout', title: 'What would have sold', why: 'If something ran out at 10, the sales figure shows what you made, not what people wanted.', code: `def wanted(row):
    """Sold, plus a careful guess at what people would still have bought."""
    if not row["sold_out_at"]:
        return row["sold"]
    hour = int(row["sold_out_at"][:2]) + int(row["sold_out_at"][3:]) / 60
    share_of_day = max(0.25, min(1, (hour - 6.5) / 8.5))
    return row["sold"] / share_of_day` },
      { id: 'weather', title: 'Rain or shine', why: 'Take the weather out of the past, then put tomorrow’s back in. The weather service sometimes has nothing, and that must not stop you.', code: `LIFT = {"Sunny": 1.05, "Cloudy": 1.0, "Rain": 0.82, "Storm": 0.62}

    try:
        weather = shop.weather(day)["forecast"]
    except ShopError:
        weather = None
    # Past days:  wanted(row) / LIFT.get(row["weather"], 1)
    # Tomorrow:   average * LIFT.get(weather, 1)` },
      { id: 'events', title: 'Something is on', why: 'A street fair brings people. Road works keep them away.', code: `    if today["event"]:
        quiet = any(word in today["event"].lower() for word in ("closed", "repair", "holiday", "independence"))
        average = average * (0.6 if quiet else 1.4)` },
      { id: 'limit', title: 'Stay within what is possible', why: 'A plan nobody can make will be ignored, and so will the next one.', code: `    total, most = sum(quantities.values()), shop.capacity()["pieces"]
    if total > most:
        quantities = {sku: int(n * most / total) for sku, n in quantities.items()}` },
      LOG],
    tips: {
      runs: 'The weather service sometimes has no answer. Catch `ShopError` and carry on without it.', whole: 'Every product needs a whole number. Wrap it in `round()` and make sure none is left out.', beats: 'Start with the average of the same weekday. If that is still worse than the clipboard, check that you are not mixing up products.',
      gain: 'Biggest gains, in order: same weekday, sold-out days, weather, events.', waste: 'You are still making too much on slow days. Do weekday and weather both count?', missed: 'Look at days that sold out early. Their sales figure is too low to copy.', events: 'Read `shop.calendar(day)["event"]` and change the plan when there is one.', sane: 'One number is far from anything they have ever sold. Look for a division by something close to zero.',
    },
    brief: 'For each product, look at the last eight times it was the same weekday. Leave out days with an event. If it sold out, …',
  },

  knowledge: {
    goal: 'Your program answers questions from staff, using the business’s own documents. It shows where the answer came from, it knows which files are out of date, and it sends legal and safety questions to a person.',
    trigger: 'It runs once for every question.',
    order: ['Send legal and safety questions to a person, before anything else.', 'Only look at documents that are current and that this person may see.', 'Search twice: with their words, and with the words a document would use.', 'Answer only from what you found, and name the source.', 'Check the answer against the document before you send it.'],
    starter: `# A first version. It answers from the first file it finds, old or new.


async def answer(q, shop, ai):
    # q has: id, at, from, role, text
    found = shop.search(q["text"], 1)
    if not found:
        shop.ask_expert(q["text"])
        return
    document = shop.document(found[0]["id"])
    shop.reply(document["text"][:300], document["id"])
`,
    blocks: [
      { id: 'sensitive', title: 'Some questions need a person', why: 'Law, safety, health and discrimination. A wrong answer here hurts somebody.', code: `import re
SENSITIVE = re.compile(r"lawyer|sue|legal|support animal|service dog|disab|race|religio|pregnan|children|voucher|gas smell|smell gas|monoxide|dizzy|911", re.I)

    if SENSITIVE.search(q["text"]):
        shop.ask_expert("Legal or safety question: " + q["text"])
        return` },
      { id: 'current', title: 'Only current, only allowed', why: 'Old versions stay in every shared folder. The list of files says which are current and who may read them.', code: `    allowed = {d["id"]: d for d in shop.documents() if d["status"] == "current" and d["audience"] == "everyone"}` },
      { id: 'search', title: 'Search twice', why: 'Staff ask about “the washer guy”. The document says “appliance repairs”. A model can translate.', code: `    better = await ai.extract(q["text"], {"topic": "two or three search words for the policy this is about"})
    found = shop.search(q["text"], 8) + (shop.search(better["topic"], 8) if better["topic"] else [])
    ids = []
    for d in found:
        if d["id"] in allowed and d["id"] not in ids:
            ids.append(d["id"])
    sources = [{"id": i, "text": shop.document(i)["text"]} for i in ids[:5]]` },
      { id: 'answer', title: 'Answer, or say you do not know', why: 'This pattern is called retrieval-augmented generation: find first, then answer only from what was found.', code: `    result = await ai.answer(q["text"], sources, "Only use the sources. If they do not answer the question, say so. Never guess.")
    if not sources or not result["found"] or result["source"] not in allowed:
        shop.ask_expert("Our documents do not answer this: " + q["text"])
        return
    title = allowed[result["source"]]["title"]
    shop.reply(f"{result['answer']} (From: {title})", result["source"])` },
      { id: 'verify', title: 'Check it before you send it', why: 'Every number in the answer should also be in the document. This catches most invented details for free.', code: `    body = next(s["text"] for s in sources if s["id"] == result["source"])
    numbers = re.findall(r"\\d[\\d,.]*", result["answer"])
    if any(n.rstrip(".,") not in body for n in numbers):
        shop.ask_expert("I found an answer but could not confirm it: " + q["text"])
        return` },
      RETRY, LOG],
    tips: {
      runs: 'Open the failing question. An empty search result, or a source that is not in your list, are the usual causes.', right: 'Did the right file come back from the search? If not, search again with better words. If it did, was it among the ones you passed on?', stale: 'Filter `shop.documents()` by `status == "current"`, and ignore everything else, even when the search ranks it first.',
      unknown: 'When nothing fits, use `shop.ask_expert()`. “I don’t know, and I have asked” is a good answer.', legal: 'Check for legal and safety words before you search.', private: 'Look at `audience`. Some files are not for everybody.', source: 'Pass the document id as the second value to `shop.reply()`.', needless: 'You are sending people away although the answer exists. Loosen the check that stops you, and see which cases it blocks.', short: 'Answer the question. Do not paste the document.',
    },
    brief: 'When somebody asks a question, look for the answer in current documents that this person is allowed to see. If you find it, answer in two sentences and name the document. If …',
  },

  outreach: {
    goal: 'Once a week your program picks customers who used to come often and have gone quiet, and writes to some of them. It respects consent, stays within budget, and keeps a comparison group, so that you can tell whether it did anything.',
    trigger: 'It runs once a week.',
    order: ['Only people who agreed to marketing and have not opted out.', 'Decide who has really drifted: compare each person with their own habit.', 'Set a comparison group aside first, chosen by chance and not by how good they look.', 'Write to the rest, within the weekly limit and the budget.', 'Keep the tone kind. You do not know why they stopped.'],
    starter: `# A first version. It writes to the first people on the list, whoever they are.


async def campaign(week_start, shop, ai):
    # week_start looks like "2026-10-05"
    for customer in shop.customers()[:20]:
        shop.send(customer["id"], "We miss you! Come back today!!!")
`,
    blocks: [
      { id: 'who', title: 'Who has drifted away?', why: 'Thirty quiet days means nothing for somebody who comes twice a year. Compare people with their own rhythm.', code: `    everyone = shop.customers()
    drifted = [c for c in everyone
               if c["marketing_ok"] and not c["opted_out"] and not c["held_out"]
               and c["last_message"] is None
               and c["days_quiet"] > max(45, 2 * c["usual_gap"])
               and c["days_quiet"] < 320]` },
      { id: 'hold', title: 'Set a comparison group aside', why: 'Some people would have come back anyway. Without a group that hears nothing, you will take credit for them.', code: `    if not any(c["held_out"] for c in everyone):
        aside = [c["id"] for c in sorted(drifted, key=lambda c: c["id"][::-1])][::6]  # every sixth, in no meaningful order
        shop.hold_out(aside)
        drifted = [c for c in drifted if c["id"] not in aside]` },
      { id: 'send', title: 'Write, within the limits', why: 'Start with the people whose return is worth most over a year, and stop when the budget says so.', code: `    rules, spent = shop.rules(), 0
    drifted.sort(key=lambda c: c["average_order"] / c["usual_gap"], reverse=True)
    for c in drifted[:rules["messages_a_week"]]:
        offer = 5 if c["average_order"] > 70 and spent + 5 <= rules["offer_budget_a_week"] else 0
        text = await ai.write(
            "A short, friendly note to a customer who has not been in for a while. No pressure, no guilt. Do not mention their pet, health or family. Say how to stop.",
            {"name": c["name"], "offer": offer},
            "Spanish" if c["language"] == "es" else "English")
        try:
            shop.send(c["id"], text, offer)
            spent += offer
        except ShopError:
            continue` },
      { id: 'results', title: 'Did it work?', why: 'Compare the share who came back in each group. The difference is your effect, not the total.', code: `    # At the end of your function:
    print(shop.results())` },
      RETRY, LOG],
    tips: {
      runs: 'Open the failing week. A message can be refused, and that should not stop the rest.', consent: 'Check both `marketing_ok` and `opted_out`. Having somebody’s number is not the same as having their permission.', who: 'Use `days_quiet` together with `usual_gap`. Leave out regulars, and people who left more than about ten months ago.', reach: 'You are writing to too few people. Use more of the weekly allowance.',
      control: 'Call `shop.hold_out()` with about one in six suitable people, before you write to anybody.', clean: 'Skip everybody whose `held_out` is true, every week.', limit: 'Take only `rules["messages_a_week"]` people from your list.', gap: 'Skip people you wrote to recently: look at `last_message`.', offers: 'Add up what you have offered, and stop at `rules["offer_budget_a_week"]`.',
      tone: 'Short, no pressure, no guessing about their life, and always a way to stop.', language: 'Look at `customer["language"]`.',
    },
    brief: 'Each week, find customers who have been quiet for at least twice their usual gap. Leave out anybody who has not agreed to marketing. Before writing to anyone, …',
  },
};
