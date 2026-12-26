export default {
  why: 'A price without arithmetic is an opinion, and the owner will have one too. Show them what it is worth, what it costs and when it has paid for itself, and there is much less to argue about.',
  competencies: ['sizing', 'client'],
  outcomes: ['Describe a project so clearly that nobody can misunderstand it', 'Set a price from the work and check it against the value', 'Work out payback in your head', 'Count the running costs that beginners forget'],
  body: [
    `## A note first

OpenWorks partners work **for free** for the businesses they help. The stipend pays them. So why learn pricing? For three reasons. You will work outside the program too. Even free work needs a clear scope. And an owner who sees that something is worth $700 a month will make time for it, whoever pays.`,
    `## Scope: what is in, and what is not

Most projects that go wrong were described in one enthusiastic sentence. Write down:

- **What it does**, in one sentence with “when” and “then”.
- **What it does not do.** This list prevents more trouble than the first one.
- **What you need from them**: a login, a list of customers, an hour with Nell.
- **How we will both know that it works.**
- **When it is finished**, and what happens after that.`,
    { type: 'quiz', id: 'scope', ask: 'Which description would you sign?', options: [
      { t: '“When Abe marks a bike as finished, the customer gets a text within five minutes. It does not take bookings or answer replies: those go to Nell’s phone. It works when 95 of 100 finished bikes are texted the same day.”', ok: true, why: 'When, then, not, and how we know. You could test this.' },
      { t: '“An AI-driven customer communication platform for Pedal & Post.”', why: 'Every person who reads this will imagine something else, and Rosa will imagine the most.' },
      { t: '“Automatic texts to customers, plus whatever comes up.”', why: '“Whatever comes up” is the most expensive phrase in this business.' },
    ] },
    `## The price comes from the work

Count your days. Setting it up, testing, showing people how, fixing things in the first month. For small projects two to ten days is normal. Multiply by what a day of yours costs. Beginners often charge $250 to $700 a day, and much more later.

**Then check it against the value.** A rule of thumb: the client should have their money back within three to six months. If the work costs more than that, the project is too big for the problem, and you should make it smaller.`,
    { type: 'number', id: 'benefit', ask: 'The full hooks cost Rosa about $900 a month. You expect to win back 70 percent of it. What is that worth a month?', unit: '$', answer: 630, within: 5, hint: '$900 times 0.7.', why: 'Never promise all of it. Some customers will ignore the text, and some weeks are simply busy.' },
    { type: 'number', id: 'net', ask: 'Sending the texts and hosting the small program cost $45 a month. What is left?', unit: '$', answer: 585, within: 5, hint: 'What it is worth, less what it costs to run.', why: 'Running costs: texts, the AI service, hosting, and a little of somebody’s time. Beginners forget them, and owners do not.' },
    { type: 'number', id: 'payback', ask: 'You charge $1,600 for four days of work. After how many months has it paid for itself?', unit: 'months', answer: 1600 / 585, within: 0.15, hint: 'The price divided by what is left every month.', near: [{ v: 1600 / 630, within: 0.05, say: 'Close. You forgot the running costs.' }, { v: 1600 / 900, within: 0.05, say: 'You used the whole loss. Use what you expect to win back, less the running costs.' }], why: 'Less than three months. That is one sentence in your proposal, and usually the one that decides.' },
    { type: 'number', id: 'year', ask: 'And what is it worth to her in the first year, after your price and the running costs?', unit: '$', answer: 585 * 12 - 1600, within: 30, hint: 'Twelve times what is left each month, less your price.', why: 'About $5,400 for a $1,600 project. If she asks for a discount, this is the number to talk about.' },
    `## Three ways to charge

| How | Good when | Watch out for |
|---|---|---|
| **A fixed price** for a clear result | You know what has to be done | Anything vague in the scope is now your problem |
| **By the day** | You are still finding out what is wrong | The client watches the clock. Agree on a maximum |
| **Monthly care** | It runs, and somebody has to look after it | Say exactly what is included, or it becomes everything |

A good first contract is often a small fixed price for a **pilot of four weeks**, with half of it due only if you both agree that it worked. It takes the fear out of saying yes.

Avoid taking a percentage of the results. It sounds fair, and you will spend your days arguing about what caused what.`,
    { type: 'quiz', id: 'cheap', ask: 'You are new, and you want the job. You think about offering $300 for four days of work. What do you do?', options: [
      { t: 'Charge a price I can live with, or do it openly for free and ask for a testimonial and the numbers', ok: true, why: 'Both are honest. Free work with a clear purpose is a good way to begin. Cheap work teaches people that you are cheap.' },
      { t: 'Offer $300, and raise it next time', why: 'Next time she will ask why it has become five times as expensive.' },
      { t: 'Offer $300, and do two days of work', why: 'She will remember the half-finished system, not the good price.' },
    ] },
    { type: 'write', id: 'offer', title: 'The offer on one page', keep: 'One-page offer', rows: 12, ask: 'Write the offer for Pedal & Post. Use the headings. Short sentences, her words, real numbers.', outline: `What happens now: 

What will happen instead: 

Not included: 

What I need from you: 

What it costs, once and per month: 

What it should bring in per month, and when it has paid for itself: 

How we will know that it works: `, checks: [{ name: 'At least 110 words', min: 110 }, { name: 'Has at least three dollar figures', has: '\\$[\\s\\S]*\\$[\\s\\S]*\\$' }, { name: 'Says what is not included', has: 'not included: *\\n? *\\S' }, { name: 'No jargon', not: 'synerg|leverage|optimi[sz]|end-to-end|robust|seamless|cutting' }], own: ['Rosa could read this at the register, between two customers', 'Every number has a source I could show her'] },
  ],
};
