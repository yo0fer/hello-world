export default {
  why: 'The best consultants talk people out of things. If a setting solves it, a setting is the right answer, and the client will remember who told them.',
  competencies: ['design', 'diagnosis'],
  outcomes: ['Try the cheap fixes before the clever ones', 'Match a fix to the cause, not to the request', 'Weigh value, effort and risk in five minutes', 'Notice when the honest answer is “not AI” or “not now”'],
  body: [
    `## Start at the bottom of the ladder

Whatever the problem is, try the fixes in this order. Stop at the first one that works.

1. **Stop doing it.** Does anybody read that report?
2. **Change a habit.** A list, a name, a fixed time of day.
3. **Switch on something they already pay for.** Most small businesses use a tenth of their software.
4. **Buy something standard** for a few dollars a month.
5. **Connect what they have**, so that nobody types it twice.
6. **Build something small.**
7. **Build something small with a model in it.**

Every step up costs more, breaks more often, and needs somebody to look after it. You will still end up at 5, 6 and 7 often enough.

If they already have ChatGPT, a [shared project with their own handbook](#lesson-assistant) is step 3. People who like building tend to overlook it.`,
    { type: 'sort', id: 'ladder', ask: 'How far up the ladder does each of these have to go?', bins: [{ id: 'habit', name: 'A habit or a list' }, { id: 'setting', name: 'A setting they already have' }, { id: 'rule', name: 'A small program' }, { id: 'ai', name: 'A program with a model' }], items: [
      { t: 'Appointments are booked online, but no reminders go out. The booking software has a page called “Reminders”.', bin: 'setting', why: 'Ten minutes, no code. Write the text together and switch it on.', no: 'Look at the last sentence again.' },
      { t: 'Two people each think the other one locks the back door.', bin: 'habit', why: 'A name on a list.' },
      { t: 'Hours are written on paper, typed into one system on Friday and into another on Monday.', bin: 'rule', why: 'Enter them once, copy them automatically. Nothing here needs to be understood.' },
      { t: 'Eighty emails a day from customers, on eight subjects, and each goes to somebody else.', bin: 'ai', why: 'Somebody has to understand what each one is about. That is a model’s job, with a person for the difficult ones.' },
      { t: 'The accounting software could send the invoice as soon as the job is closed. Nobody knew.', bin: 'setting', why: 'It happens all the time. Read the settings of everything they own before you build.' },
      { t: 'Suppliers send price lists as PDFs, each in its own layout, and somebody copies them out by hand.', bin: 'ai', why: 'No rule can read forty layouts. A model can, and your code checks the sums.' },
    ] },
    `## Match the cause

The owner asks for a fix. You found a cause. Put them side by side and ask: **if this fix worked perfectly, would the cause be gone?**

Rosa wants a booking assistant. If it worked perfectly, more bikes would come in, to a shop whose hooks are already full of finished ones. It would make things worse.`,
    { type: 'quiz', id: 'match', ask: 'A dentist says: “We need AI to answer the phone.” You find that most callers want to move an appointment, and that the online booking page does not let them. What do you suggest first?', options: [
      { t: 'Let people move their appointment online, then see how many calls are left', ok: true, why: 'It removes the reason for the call. Whatever is left is the real size of the phone problem.' },
      { t: 'An AI that answers the phone and moves appointments', why: 'It may work. It is also a dearer and riskier way of making up for a missing button.' },
      { t: 'A second receptionist', why: 'She would spend her day moving appointments.' },
    ] },
    `## Five minutes on one page

When there are several things you could do, give each a rough score from 1 to 5:

- **Value**: how much does the problem cost in a month?
- **Fit**: does it remove the cause, and will the people use it?
- **Effort**: how many days until it runs? (5 is little.)
- **Risk**: what is the worst that can happen when it is wrong? (5 is harmless.)

Then start with something that has **a high fit and a harmless worst case**, even when another idea has a higher value. The first project buys you the trust for the second.`,
    { type: 'quiz', id: 'first', ask: 'A clinic has three ideas. Which one do you do first?', options: [
      { t: 'Reminders the day before each appointment. Value 4, fit 5, effort 5, risk 4', ok: true, why: 'Quick, useful, and a mistake is embarrassing at worst.' },
      { t: 'An assistant that answers patients’ medical questions. Value 5, fit 3, effort 2, risk 1', why: 'When it is wrong, somebody may be harmed. Not first, and perhaps not ever.' },
      { t: 'A new website. Value 2, fit 1, effort 2, risk 5', why: 'Harmless, and it does not solve anything they told you about.' },
    ] },
    `## Things to walk away from

Some requests should not be automated at all, however good the technology gets. Decisions about **who gets a home, a job, a loan or medical care** are the clearest. They change somebody’s life, the law has a lot to say about them, and a model learns its judgement from the past, including the unfair parts. You can help people decide faster and more evenly, by collecting the documents, checking that nothing is missing, and applying the same written criteria to everybody. The decision, and the reasons for it, stay with a person.`,
    { type: 'write', id: 'one-line', title: 'Say no to the wrong thing, kindly', keep: 'Turning down the wrong project', rows: 6, ask: 'Rosa asks again: “So, when do we get the booking assistant?” Write your answer in three to five sentences. She should feel heard, understand why it would not help now, and know what you suggest instead.', checks: [{ name: 'Between 40 and 130 words', min: 40, max: 130 }, { name: 'Mentions what you saw: the hooks, or the finished bikes', has: 'hook|finished|ready|waiting' }, { name: 'Suggests a next step', has: 'first|start|suggest|instead|let.?s|we could|I would' }], own: ['I did not make her feel foolish for asking', 'I left the door open for later'], looks: ['Begins with what she wants to achieve', 'Gives one concrete reason from her own shop'] },
  ],
};
