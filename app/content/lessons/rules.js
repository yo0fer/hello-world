export default {
  why: 'You will be trusted with the phone numbers, bills and sometimes the health of people who never met you. Most of what the law asks for is what a decent person would do anyway. The rest is worth knowing before a lawyer explains it to your client.',
  competencies: ['safety'],
  outcomes: ['Decide whether a text may be sent, before it is sent', 'Give a model only what the job needs', 'Recognise the four situations where you stop and get advice', 'Explain to an owner in plain words what happens to their data'],
  body: [
    `> This lesson is not legal advice. It covers the United States, and the rules were checked in December 2026. Rules change, and states add their own. When money, health or somebody’s home depends on the answer, the client asks a lawyer.

## Five ways to hurt somebody

Forget the names of the laws for a moment. Automations do harm in five ways:

1. **They contact somebody who did not want it.**
2. **They tell the wrong person something private.**
3. **They pretend** to be a person, or to be a happy customer.
4. **They decide about somebody’s life**, such as a home, a job or a loan.
5. **They keep things** that nobody needed, until somebody steals them.

Before you build, ask which of the five your project could do. Then the rules below are easy to remember.`,
    { type: 'sort', id: 'harms', ask: 'Which harm is each of these?', bins: [{ id: 'contact', name: 'Unwanted contact' }, { id: 'private', name: 'Told the wrong person' }, { id: 'pretend', name: 'Pretending' }, { id: 'keep', name: 'Kept too much' }], items: [
      { t: 'A reminder text says: “See you tomorrow for your fertility appointment.” Somebody’s partner reads it on the kitchen table.', bin: 'private', why: 'The clinic’s name and a time would have been enough.', no: 'Who might see that phone?' },
      { t: 'The assistant signs its emails “Jenny, customer service”. There is no Jenny.', bin: 'pretend', why: 'Give it a name if you like, but say what it is.' },
      { t: 'A folder with 4,000 scanned driver’s licenses, “in case we need them again”.', bin: 'keep', why: 'What you do not have cannot be stolen.', no: 'Does anybody need these today?' },
      { t: 'Somebody replied “stop” last week, and gets the spring offer today.', bin: 'contact', why: 'This one can also be expensive.' },
      { t: 'A model writes ten friendly reviews, “based on what customers usually say”.', bin: 'pretend', why: 'Nobody said it. It is a fake review.' },
      { t: 'The invoice reminder goes to the old address, and the new tenants open it.', bin: 'private', why: 'Check where it goes before you check what it says.' },
    ] },
    `## Texts and calls

Texting is where small businesses get into trouble, because one mistake is repeated a thousand times.

- **About their own business is different from advertising.** “Your bike is ready” goes to somebody who gave you their number for exactly that. “20 percent off tune-ups” is advertising, and for automated texts that needs **clear permission in writing**, given before you send it. A ticked box with plain words is fine, if you keep the record.
- **“Stop” means stop.** So do *quit, end, revoke, opt out, cancel* and *unsubscribe*. The federal rule allows up to ten business days. Your program needs one second, so use one second.
- **Mind the clock.** The federal hours for sales calls are 8 in the morning to 9 at night, **where the customer is**. Some states are stricter. Nine to six is a good habit for everything.
- **An AI voice counts as an artificial voice.** The FCC decided that in 2024. Calling people with one needs their permission first.
- **Register the number.** The phone companies block business texts from numbers that are not registered. The texting service walks you through it. It takes days or weeks, so start early.`,
    { type: 'lab', id: 'may-text', title: 'May I send this?', task: `Write \`may_text(customer, kind, hour)\`. It returns \`True\` or \`False\`.

- \`customer\` has \`stopped\` (True or False), \`wants_offers\` (True or False) and \`phone\` (text, or \`None\`).
- \`kind\` is \`"service"\` (about their own repair) or \`"offer"\` (advertising).
- \`hour\` is the hour where the customer is, from 0 to 23. Send from 9 up to, but not including, 18.

And write \`wants_to_stop(text)\`. It is \`True\` when the whole message is one of the words in \`STOP\`, whatever the capitals, spaces or full stops around it. “Please stop by the shop” is not a stop.`, starter: `STOP = {"stop", "quit", "end", "revoke", "opt out", "cancel", "unsubscribe"}


def may_text(customer, kind, hour):
    return customer["phone"] is not None


def wants_to_stop(text):
    return "stop" in text`, check: `
def c(**more):
    return {"phone": "555-0142", "stopped": False, "wants_offers": False, **more}
@check("A repair is finished, and it is ten o’clock")
def _():
    return m.may_text(c(), "service", 10) is True or "They gave you the number for exactly this."
@check("Somebody who said stop gets nothing at all")
def _():
    if m.may_text(c(stopped=True, wants_offers=True), "offer", 10):
        return "They said stop, and they get an offer."
    return not m.may_text(c(stopped=True), "service", 10) or "They said stop. Ring them instead, if it matters."
@check("No advertising without permission")
def _():
    if m.may_text(c(), "offer", 10):
        return "This customer never agreed to offers."
    return m.may_text(c(wants_offers=True), "offer", 10) is True or "This customer did agree to offers."
@check("Nothing before nine, or from six in the evening")
def _():
    wrong = [h for h in (0, 3, 8, 18, 22) if m.may_text(c(), "service", h)]
    if wrong:
        return f"It would text at {wrong[0]} o’clock."
    return (m.may_text(c(), "service", 9) and m.may_text(c(), "service", 17)) or "Nine and five in the afternoon are fine."
@check("No phone number, no text")
def _():
    return not m.may_text(c(phone=None), "service", 10) or "There is no number."
@check("Understands stop, however it is written")
def _():
    missed = [t for t in ("STOP", " stop. ", "Unsubscribe", "opt out", "Cancel!") if not m.wants_to_stop(t)]
    return not missed or f"It did not understand {missed[0]!r}."
@check("Does not hear stop in an ordinary sentence")
def _():
    heard = [t for t in ("I will stop by at five", "Is the weekend ok?", "please cancel my tune-up and book brakes") if m.wants_to_stop(t)]
    return not heard or f"It took {heard[0]!r} for a stop. Send sentences like that to a person."`, solution: `STOP = {"stop", "quit", "end", "revoke", "opt out", "cancel", "unsubscribe"}


def may_text(customer, kind, hour):
    if customer["phone"] is None or customer["stopped"]:
        return False
    if kind == "offer" and not customer["wants_offers"]:
        return False
    return 9 <= hour < 18


def wants_to_stop(text):
    return text.strip(" .!?\\n").lower() in STOP`, hints: ['Go through the reasons to say no, one `if` at a time. What is left at the end depends only on the hour.', '`9 <= hour < 18` is True from nine until just before six.', '`text.strip(" .!").lower()` takes off spaces and full stops at both ends. Then see whether the result is `in STOP`.'], after: 'Put this check **directly before sending**, in one place that every message has to pass. If it sits in three places, one of them will be forgotten.' },
    `## Email

Advertising by email is allowed without asking first, but the CAN-SPAM Act sets terms. Say truthfully who you are, do not mislead in the subject line, give a postal address, and offer a simple way out that works for at least 30 days. Honour it within ten business days. Every single email that breaks the rules can cost up to $53,088, and both the shop and whoever sends for it can be responsible. That can be you.

## Reviews

Since October 2024 there is a federal rule against fake reviews. In short: no invented reviews, including those written by AI. No reward **for a good review**. No reviews by the owner’s family or staff without saying so. You may ask every customer for an honest review. If you give something in return, give it to everybody, whatever they write, and say so. Read the rules of the review site as well: Yelp, for one, does not want businesses to ask at all.`,
    { type: 'quiz', id: 'reviews', ask: 'Rosa wants more reviews. Which plan is all right?', many: true, options: [
      { t: 'Text everybody two days after they collect their bike: “How was it? We would be glad about an honest review.” With a link', ok: true, why: 'Everybody is asked, and nobody is steered. Send it only to people who may be texted.' },
      { t: '“Five stars get you a free inner tube”', why: 'This buys praise. The rule forbids rewards that depend on what somebody writes.' },
      { t: 'Ask first how happy they are, and send the link only to the happy ones', why: 'Popular, and a trap. It hides the unhappy ones, and the big review sites forbid it.' },
      { t: 'Let a model answer each review, and have Nell read it before it is posted', ok: true, why: 'The shop is speaking for itself, and a person has checked it.' },
    ] },
    `## Say that it is a machine

Several states, such as Maine, now require that people are told when they are talking to a chatbot and could mistake it for a person. More are following. Do not keep a list of states. **Say it everywhere, in the first message**: “This is Pedal & Post’s automatic assistant. Write PERSON to reach Nell.” Customers rarely mind the machine. They mind finding out.

## Recording

In many states, one person in a call may record it. In about a dozen, including California, Florida, Illinois, Pennsylvania and Washington, **everybody has to agree**. The same goes for AI tools that listen in and take notes. So announce it at the beginning, in every state, and offer a way to go on without it.`,
    `## What the model sees

The safest data is the data you did not send. A model that sorts messages does not need the phone number. A model that writes a reminder does not need the diagnosis. Take out what is not needed **before** the text leaves the building.

And read the terms of the service. On the paid business plans and APIs of the large providers, customers’ data is normally not used for training. On free consumer accounts it often is, unless somebody has switched it off. Write down where you read it, and the date.`,
    { type: 'lab', id: 'only-needed', title: 'Only what the job needs', task: `Write \`for_model(ticket)\`. The model should write a friendly text that a repair is finished. It needs the **first name**, the **work** and the **ticket** number. It must not see anything else.

Then write \`without_numbers(text)\`: in the customer’s own words, replace every group of **seven or more digits**, with any spaces, dashes, dots or brackets between them, by \`[number]\`. The pattern is ready. \`re.sub(pattern, new, text)\` does the replacing.`, starter: `import re

LONG_NUMBER = re.compile(r"\\+?\\(?\\d(?:[\\s().-]*\\d){6,}")


def for_model(ticket):
    return ticket


def without_numbers(text):
    return text`, check: `
T = {"ticket": "R1046", "name": "Dolores Alvarez", "phone": "555-201-0142", "address": "18 Elm St", "work": "Brakes", "card": "4111 1111 1111 1111", "note": "divorced, ask for deposit"}
@check("The model gets the first name, the work and the ticket")
def _():
    got = json.dumps(m.for_model(T))
    missing = [w for w in ("Dolores", "Brakes", "R1046") if w not in got]
    return not missing or f"It cannot write the text without {missing[0]}."
@check("And nothing else")
def _():
    got = json.dumps(m.for_model(T))
    extra = [w for w in ("Alvarez", "555-201-0142", "Elm", "4111", "divorced") if w in got]
    return not extra or f"The model would also see {extra[0]!r}. List what you want to send, instead of what you do not."
@check("A field that is added next year stays private too")
def _():
    got = json.dumps(m.for_model({**T, "blood_type": "AB negative"}))
    return "AB negative" not in got or "Build a new dictionary with the three things you need."
@check("Phone and card numbers in a message are hidden")
def _():
    got = m.without_numbers("Ring me on (555) 201-0142, my card is 4111 1111 1111 1111 thanks")
    if any(p in got for p in ("0142", "4111", "1111")):
        return f"It still says {got!r}."
    return got.count("[number]") == 2 or f"It says {got!r}."
@check("Short numbers stay")
def _():
    return same(m.without_numbers("Ticket R1046, two bikes, 48 dollars"), "Ticket R1046, two bikes, 48 dollars")`, solution: `import re

LONG_NUMBER = re.compile(r"\\+?\\(?\\d(?:[\\s().-]*\\d){6,}")


def for_model(ticket):
    return {
        "first_name": ticket["name"].split()[0],
        "work": ticket["work"],
        "ticket": ticket["ticket"],
    }


def without_numbers(text):
    return LONG_NUMBER.sub("[number]", text)`, hints: ['Return a new dictionary with three entries. `ticket["name"].split()[0]` is the first name.', '`LONG_NUMBER.sub("[number]", text)` replaces every match.'], after: 'Listing what may go out is much safer than listing what may not. Somebody will add a field next year, and nobody will think of your program.' },
    `## Four places to stop and get advice

**Health.** If your client is a doctor, dentist, therapist or anybody else who has to follow HIPAA, every company that stores or handles patient information for them must first sign a **business associate agreement**. That includes the AI service, the texting service, the hosting, and you. It applies even if the data is encrypted and nobody can read it. No signature, no patient data. Not even for a test.

**Homes, jobs and credit.** Fair housing, employment and credit laws apply to a computer’s decisions just as they do to a person’s. If a landlord turns somebody down, or asks for a larger deposit, even partly because of a screening report, federal law says that the applicant must be told, and told which company the report came from. A score that nobody can explain is a bad place to start.

**Card numbers.** Never let them into your program, a chat, an email or a log. Send people to the payment company’s own page. The three digits on the back may not be stored at all once the payment has gone through, not even with the customer’s permission.

**Children.** Anything that is meant for children under 13, or knowingly collects their data, has its own federal rules. Leave it to people who do nothing else.`,
    { type: 'quiz', id: 'stop-here', ask: 'A dental practice is pleased with your idea and sends you a spreadsheet with 300 real patients, “so that you can try it out”. What do you do?', options: [
      { t: 'Do not open it. Tell them, delete it, and ask for invented patients in the same layout. Agreements first', ok: true, why: 'It may feel rude. It is the moment when they learn that they can trust you.' },
      { t: 'Use it, but delete it afterwards', why: 'You would already be handling patient data without an agreement.' },
      { t: 'Remove the names and use the rest', why: 'Dates, towns and treatments can still point to one person. And you have already opened it.' },
    ] },
    `## Protect the obvious things

You do not need to be a security expert to be better than most. Switch on two-step login everywhere. Give every person their own login, and take it away when they leave. Give the program only the rights it needs. Know where the copies are. And agree beforehand who rings whom if something leaks. Every state has a law about telling the people affected, often with a deadline.`,
    { type: 'write', id: 'data-note', title: 'What happens to your data', keep: 'Data and privacy note', rows: 10, ask: 'Write the page that you will give to every client, using the “your bike is ready” texts as the example. No legal language. An owner should be able to read it out to a worried customer.', outline: `What it uses: 

What it never sees: 

Which companies handle it, and whether they train on it: 

Who can look at it, and how long it is kept: 

How a customer says stop: 

Who to ring if something goes wrong: `, checks: [{ name: 'At least 90 words', min: 90 }, { name: 'Says how somebody can stop it', has: 'stop' }, { name: 'Says how long things are kept', has: 'day|week|month|year|delete' }, { name: 'No legal language', not: 'hereby|pursuant|herein|notwithstanding|aforementioned' }], own: ['Every sentence is true for the services I really use', 'I know where I read what each company does with the data'] },
  ],
  sources: [
    'Texts and calls: [47 CFR 64.1200](https://www.ecfr.gov/current/title-47/chapter-I/subchapter-B/part-64/subpart-L/section-64.1200), and [the FCC’s changes to it of October 2026](https://www.federalregister.gov/documents/2026/10/26/2026-21821/enhancing-the-ability-of-consumers-to-control-the-robocalls), in force since November 25, 2026',
    'Email: [the FTC’s CAN-SPAM guide for business](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business)',
    'Reviews: [the FTC’s questions and answers on the reviews rule](https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers)',
    'Health: [HHS on HIPAA and cloud computing](https://www.hhs.gov/hipaa/for-professionals/special-topics/health-information-technology/cloud-computing/index.html)',
    'Tenants: [the FTC on using consumer reports as a landlord](https://www.ftc.gov/business-guidance/resources/using-consumer-reports-what-landlords-need-know)',
    'Cards: [the PCI Council on what may be stored](https://listings.pcisecuritystandards.org/pdfs/pci_fs_data_storage.pdf)',
    'Chatbots: [an overview of state laws from April 2026](https://www.orrick.com/en/Insights/2026/04/2026-State-Chatbot-Laws-Key-Provisions-and-Regulatory-Trends)',
    'Recording: [a survey of all fifty states](https://justia.com/50-state-surveys/recording-phone-calls-and-conversations)',
  ],
};
