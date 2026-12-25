export default {
  why: 'OpenAI pays partners to spend four days a month beside small-business owners. This lesson explains the job, what the application really asks, and the plan that gets you there.',
  competencies: ['client'],
  outcomes: ['Explain what an OpenWorks partner does in two sentences', 'Say which part of the application practice can and cannot help with', 'Name the one thing you should start looking for in week 3'],
  body: [
    `## The job

You walk into a shop that is not yours. A florist, a garage, a clinic. The owner is busy, a little proud, and has been sold software before. You have a day.

A good partner does five things, in this order:

1. **Finds out how the work really happens.** Not what the owner thinks happens.
2. **Names one problem worth fixing**, and says what it costs in dollars.
3. **Builds the smallest thing that fixes it**, with the people who will use it.
4. **Measures whether it worked**, honestly.
5. **Leaves them able to run it** without the partner.

Building is one step out of five. Most people who apply can build something. Far fewer can walk in, listen, and pick the right thing to build.`,
    `## What OpenWorks is

OpenAI launched the program in November 2026 as a pilot in twenty American communities. Partners are contractors. From what has been published:

- They give at least **four full days a month** of free, hands-on help to independent local businesses, and run **one community workshop** a month.
- The stipend is **up to $8,000 a month**. How it is worked out, and for how long, has not been published.
- No degree is needed and there is no deadline. How people are chosen has not been published either.

The program may change. Read [the official page](https://openai.com/openworks/) before you apply, and trust it over this lesson.`,
    { type: 'quiz', id: 'four-days', ask: 'You work Monday to Friday. What is the first thing to settle about this program?', options: [
      { t: 'Whether you can really give four full days a month', ok: true, why: 'The form asks about exactly this. If you cannot do it yet, say so honestly, and make a plan to get there.' },
      { t: 'Which AI certificate to get', why: 'A certificate does no harm. None is required, and it cannot replace the days.' },
      { t: 'Which model is best this month', why: 'That changes all the time. Your calendar decides whether you can do the job at all.' },
    ] },
    `## The question that decides it

The form is short. Name, city, whether you can work there in person, a link, a list of skills. And one question that matters more than all the rest:

> Describe a real problem you solved with AI, what you did, and what changed for the person using it.

A client, a personal project or a community project all count. Read it once more and look at the words: **real**, **you**, **changed**, **person**.`,
    { type: 'sort', id: 'counts', ask: 'Which of these would answer that question? “Almost” means that it is real, and that the most important part is missing.', bins: [{ id: 'yes', name: 'Answers it' }, { id: 'half', name: 'Almost' }, { id: 'no', name: 'Does not' }], items: [
      { t: 'My aunt’s bakery took cake orders on paper. I built a form that writes the order sheet. Wrong orders went from about four a month to none in six weeks, and she stopped staying late on Fridays.', bin: 'yes', why: 'A real person, a real change, a number, and how long you watched.' },
      { t: 'I finished six simulated client projects with an average score of 94.', bin: 'no', why: 'Practice. It is how you get good, and it is not an answer to this question.', no: 'Look for the word “real” in the question.' },
      { t: 'I built a chatbot for my dentist’s website. It has been running since May, and answers about thirty questions a week.', bin: 'half', why: 'Real, and in use. But thirty answers are not a change. Do the phones ring less? Does anybody go home earlier?', no: 'It is real, and people use it. What does the form ask for that is not in here?' },
      { t: 'I completed an online course in prompt engineering.', bin: 'no', why: 'Nobody’s problem was solved.', no: 'Whose problem was it?' },
      { t: 'I helped the food bank sort 300 volunteer emails with AI.', bin: 'half', why: 'Real and useful. Add what it changed: how long did it take before, and after?', no: 'It is real work. What is missing is what changed.' },
    ], why: 'This is why the academy sends you out to a real project from week 3 instead of week 12. Practice makes you good. One honest, measured result makes you a candidate.' },
    `## How this academy works

**On the street** there are six businesses. They are made up, and everything you do there is marked as simulated, in orange. The owners will tell you what they want. That is rarely what they need. You interview people, read their records, make a proposal, write the program, keep it running for four weeks and report what it was worth. Nobody hands you the problem.

**In the lessons** you learn one idea at a time, on a bike repair shop called Pedal & Post.

**Under Real work**, in blue, you plan and record what you do for actual people. Your application draft is built only from that. The plan gets you two things before you apply: one real project, because the form asks for it, and one small workshop, because partners run one every month.

Here is the plan. The weeks overlap on purpose.`,
    { type: 'order', id: 'plan', ask: 'Put the plan in the order that gets you to a strong application soonest.', items: [
      { t: 'Learn to interview and to read records, and practice on a simulated client', why: 'Everything else depends on finding the right problem.' },
      { t: 'Learn to build small, tested programs, and start looking for a small real project', why: 'Finding somebody takes weeks, so start to look while you are still learning.' },
      { t: 'Do the real project for free, and measure before and after', why: 'First you have to be able to build something. And the form asks for a result like this one.' },
      { t: 'Run one small workshop for real people', why: 'It is easier with a real example to show. Partners run one every month, so do your first before you apply.' },
      { t: 'Apply, with a real result and a link', why: 'There is no deadline. Apply when you have something real to describe.' },
      { t: 'Keep working on harder clients while you wait', why: 'Nobody can say how long an answer takes. Use the time.' },
    ], why: 'So you do not have to finish every lesson before you begin. That would cost you about two months, and add nothing to the one answer that matters.' },
    `## Before you go on

Two practical questions decide more than talent does. Are you in, or near, one of the pilot communities? The pilot covers Chicago, Kansas City, Fargo, Madison, Cleveland, South Bend, St. Louis, Jackson, Charlotte, Oklahoma City, Charleston, Nashville, Austin, Houston, Atlanta, Los Angeles, Incline Village, Olympia, Seattle and New York. People elsewhere can still apply. And who do you already know who runs something: a shop, a club, a church office, a small charity? You will need that name in week 3.`,
    { type: 'write', id: 'who', title: 'Three names', ask: 'Write down three real people who run something small and might let you help for free. A shop, a club, a charity, a family business. One line each: who they are and what you already know goes wrong there.', rows: 5, checks: [{ name: 'At least 15 words', min: 15 }], after: 'Keep these three in mind. You will come back to them in [Find your first real project](#lesson-first-real). They stay in your own saved progress and are not shown in your portfolio.' },
  ],
  sources: ['[OpenAI OpenWorks](https://openai.com/openworks/), the official page. Read it before you apply.', '[How to apply to OpenWorks](https://help.openai.com/en/articles/20001724-how-to-apply-to-openworks-and-follow-up-on-your-application), OpenAI Help Center', '[Decrypt on the pilot](https://decrypt.co/383848/openai-will-pay-8k-preach-ai-gospel-small-businesses) and [Dataconomy on the stipend](https://dataconomy.com/2026/11/25/openai-offers-partners-up-to-8000-monthly-to-aid-small/)', '[The twenty pilot communities](https://annayal.com/blog/openai-openworks/) and [the questions on the form](https://www.layer3labs.io/guides/openai-openworks-partner-application), collected by independent writers'],
};
