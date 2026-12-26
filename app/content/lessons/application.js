export default {
  why: 'You do not get in with adjectives. You get in with one real person whose work got easier, told plainly, with a number, and with somebody who will confirm it.',
  competencies: ['client', 'measurement'],
  outcomes: ['Tell a real result in six sentences', 'Turn weak claims into ones that can be checked', 'Ask for a testimonial that says something', 'Keep practice and real work apart, everywhere'],
  body: [
    `> OpenAI can change the form at any time. Read [the official page](https://openai.com/openworks/) and [the help article](https://help.openai.com/en/articles/20001724-how-to-apply-to-openworks-and-follow-up-on-your-application) on the day you apply. What follows is what was publicly known in December 2026.

## What they ask

The program started on November 23, 2026, in twenty communities in the United States. People elsewhere can apply or say that they are interested. As far as is known, the form asks for:

- your name and city, and whether you can work there **in person**. If you have no company, enter “N/A” for its name
- whether you can give **four full days a month** of free, hands-on help, plus a monthly workshop
- **a real problem you solved with AI: what you did, and what changed for the person who uses it**
- one link: LinkedIn, X or a portfolio
- which skills you bring

You may also say who you would work with on your first community day, and add one or two testimonials. Keep a picture of the confirmation page: it is the only receipt.

The third question decides. How they choose has not been published, so anybody who promises you a place, or an acceptance rate, is guessing. What the questions tell you is what they care about: **real help, for local people, that lasts.**`,
    { type: 'sort', id: 'counts', ask: 'What may you use to answer the question about a real problem?', bins: [{ id: 'yes', name: 'Yes, it is real' }, { id: 'skill', name: 'Only as practice, and say so' }, { id: 'no', name: 'Not at all' }], items: [
      { t: 'The café’s staff schedule, which now takes 25 minutes instead of 80', bin: 'yes', why: 'A real person, a real change, a measured number.' },
      { t: 'Your work for Okafor Heating & Air in this course', bin: 'skill', why: 'Okafor does not exist. It shows how you work, so it may be in your portfolio, marked as a simulation.', no: 'Is there a real Mr. Okafor who got help?' },
      { t: 'Something you built at work, and your employer agreed in writing that you may describe it', bin: 'yes', why: 'Real, and yours to tell.' },
      { t: 'Something you built at work, and nobody asked your employer', bin: 'no', why: 'Not yet. Ask first. Breaking a confidence is a poor way to apply for a job that is all about trust.', no: 'Whose information is it?' },
      { t: 'A tool for your own family’s budget that your sister now uses every week', bin: 'yes', why: 'Personal projects count. Tell what changed for your sister.' },
      { t: 'What you are planning to do for the bakery next month', bin: 'no', why: 'It has not happened. It fits the question about your first community day.', no: 'Has it changed anything for anybody yet?' },
    ] },
    `## Six sentences

1. **Who**: one person, what they do, where.
2. **What was hard**, with the number from before.
3. **What you found out** that they had not told you at first.
4. **What you made**, in words that they would use.
5. **What changed**, with the number from after, and how you know.
6. **What it is like now**, and who looks after it.

Leave out the names of the models, unless they matter. Nobody has ever been helped by a model name.`,
    { type: 'quiz', id: 'better', ask: 'Which of these would you believe?', options: [
      { t: '“Dana runs a café in Fargo with six staff. The Sunday schedule took her about 80 minutes. Most of that, it turned out, was asking the same two people again. Now they fill in one form, a draft is made from it, and Dana corrects it. The last six Sundays took 20 to 35 minutes. She has changed the form twice without me.”', ok: true, why: 'You can see it. Before, after, what was really wrong, and it goes on without you.' },
      { t: '“I leveraged LLM agents to transform scheduling for a hospitality business, saving 70 percent of time.”', why: 'Who, what, how do you know? It could be anybody, and it could be nobody.' },
      { t: '“I have built more than 30 AI projects in Python, LangChain and n8n.”', why: 'A list of tools. The question was what changed for a person.' },
    ] },
    { type: 'write', id: 'story', title: 'Your real story', keep: 'Application draft: a real problem you solved', rows: 10, ask: 'Write your six sentences, about something **real**. If your project is not finished, write down what you already have, and leave gaps like [minutes after]. Come back when you have the number.', checks: [{ name: 'Between 70 and 220 words', min: 70, max: 220 }, { name: 'Has at least two numbers, before and after', has: '(\\d|\\[)[\\s\\S]*\\D(\\d|\\[)' }, { name: 'No empty words', not: 'leverag|synerg|transform|revolution|cutting|seamless|state-of-the-art|passionate|innovative' }, { name: 'Does not use a practice client', not: 'Okafor|Lakeline|Juniper|Bright Crumb|Ironwood|Harbor Pet|Pedal|Rosa|Nell' }], own: ['Every sentence is true, and I could prove it', 'The person in it has agreed that I may tell it', 'My mother would understand it'], looks: ['One person in the middle, not a technology', 'Says what I found out by looking'] },
    `## The other questions

**The four days.** Look at your calendar before you say yes. Four full days are about two in ten of your working days, during the hours when shops are open. If you have a job, talk to your employer first. “Not yet” is an honest answer, and it is one of the choices.

**In person.** Say where you live, and name two or three places there: the market, a street, the chamber of commerce. It shows that you are really there.

**The first community day.** Name a real business or organization that you have already spoken to, and one small thing you would do together. This is where all your visits pay off.

**The link.** One page, with your real project at the top, then the workshop, then a few practice projects that are **clearly marked as practice**. The [portfolio](#portfolio) here can be downloaded as a single page.`,
    `## A testimonial that says something

“Great to work with!” says nothing. Do not ask for a testimonial. Ask three questions, write down the answers, and send them back for approval:

1. What was it like before?
2. What is different now?
3. What would you tell another owner who is thinking about it?

Never write it for them, and never polish it until it sounds like you. If they say “it is a bit ugly, but it works”, use it. People believe that one.`,
    { type: 'quiz', id: 'testimonial', ask: 'Dana says: “You write something nice and put my name under it. I have no time.” What do you do?', options: [
      { t: 'Call her, ask the three questions, write down her own words, and have her confirm them by text', ok: true, why: 'Four minutes of her time. Her words, her approval, and you have it in writing.' },
      { t: 'Write it. She said that I may', why: 'She agreed, but it is still your opinion with her name on it. If somebody calls her, she will not know what she said.' },
      { t: 'Leave it out', why: 'A pity. She would like to help. Make it easier for her.' },
    ] },
    `## What else helps

None of this is asked for. It helps because it brings you closer to owners, or gives somebody else a reason to vouch for you.

- **Volunteer with SCORE**, the national network of mentors for small businesses. It also looks for people who run workshops. You get a room, an audience and a local contact, and it answers the question about teaching better than anything you say about yourself.
- **Visit your Small Business Development Center.** In 2026 OpenAI agreed to train about 150 of its advisors, who are to hold workshops themselves. Offer to help at one.
- **Take OpenAI’s own free courses** at OpenAI Academy. Finish a pathway with at least 80 percent on each assessment, and you get a certificate of completion. OpenAI says that it is not a certification. It shows that you know their tools, not that you have helped anybody.

If you have time for only one of these, take the first.`,
    `## Send it, and keep going

There is no known deadline. So do not wait until you feel ready. Wait until **one real story is true and measured**. Then send it, and go on working: another small project, another workshop. If they come back to you in two months, you will have more to tell. If they never do, you will have three clients, a workshop and a portfolio, and that was the point in the first place.`,
  ],
  sources: [
    '[OpenAI OpenWorks](https://openai.com/openworks/), and [how to apply](https://help.openai.com/en/articles/20001724-how-to-apply-to-openworks-and-follow-up-on-your-application)',
    'Reports on the launch: [Decrypt](https://decrypt.co/383848/openai-will-pay-8k-preach-ai-gospel-small-businesses) and [Forbes](https://www.forbes.com/sites/jonmarkman/2026/11/24/openai-will-pay-ai-experts-up-to-8000-a-month-to-help-small-businesses/)',
    '[Volunteering with SCORE](https://www.score.org/volunteer), and what it asks of [people who run workshops](https://supportcenter.score.org/kb/article/595-workshop-presenter-guidelines/)',
    'OpenAI and the [Small Business Development Centers](https://openai.com/index/helping-small-businesses-put-ai-to-work/). OpenAI Academy: [courses and certificates](https://help.openai.com/en/articles/20001270-openai-academy-courses)',
    'Going through the form question by question: [Layer3 Labs](https://www.layer3labs.io/guides/openai-openworks-partner-application), not affiliated with OpenAI',
  ],
};
