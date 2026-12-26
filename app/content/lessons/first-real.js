const FACES = {
  dana: { name: 'Dana', look: { skin: '#c98f6b', hair: 'dark', style: 'long', top: '#2f5d50' }, ground: '#2f5d50' },
};

export default {
  why: 'The application asks for a real problem that you solved for a real person. This is the part that most applicants do not have, and you can get it in a month. It does not need to be big. It needs to be true.',
  competencies: ['discovery', 'client'],
  outcomes: ['Choose a first project that will probably succeed', 'Ask for it without sounding like a salesperson', 'Know what to keep out of', 'Agree on the few things that need agreeing, on one page'],
  body: [
    `## Small, free and finished

Your first real project has one purpose: **one person whose week got better, and a number that shows it**. So make it easy for yourself.

- **Somebody you can visit.** You learn more in an hour next to a person than in ten calls. And OpenWorks is about local, in-person help.
- **Somebody who already complains** about something. You will not have to persuade them.
- **Something that happens every week.** Otherwise there is nothing to count after a month.
- **Something harmless.** If it goes wrong, somebody is annoyed for ten minutes, and that is all.
- **Something you can finish in ten to twenty hours.** An [assistant without code](#lesson-assistant), with their own papers and tested with their own awkward questions, is often ready after one afternoon. So is a [script that drafts the emails](#lesson-where-it-runs) which somebody types every Friday.

It does not have to be a business. A youth soccer club, a food bank, a church office, a choir, a family member with a workshop: they all have lists, reminders and forms. The OpenWorks form accepts client, personal and community projects.`,
    { type: 'sort', id: 'choose', ask: 'Good first project, or not?', bins: [{ id: 'good', name: 'A good first one' }, { id: 'later', name: 'Later, or never' }], items: [
      { t: 'A food bank types the same twenty thank-you emails every Friday', bin: 'good', why: 'Weekly, harmless, easy to count, and somebody already sighs about it.' },
      { t: 'A friend’s law office wants an assistant that answers clients’ legal questions', bin: 'later', why: 'When it is wrong, somebody loses their case, and your friend loses the client.', no: 'What happens when it is wrong?' },
      { t: 'A soccer coach copies sign-ups from a form into a spreadsheet and three group chats', bin: 'good', why: 'Happens all the time, and a mistake is easily put right. There are children’s names in it, so keep those out of the AI service.' },
      { t: 'A cousin wants a complete online shop with stock, payments and shipping', bin: 'later', why: 'That is six projects. Offer to do the one that hurts most.', no: 'Would this be done in twenty hours?' },
      { t: 'A plumber writes his quotes on Sunday evenings from notes on his phone', bin: 'good', why: 'One person, every week, and you can count the hours. He checks every quote before it goes out.' },
      { t: 'A day-care center wants its health forms sorted automatically', bin: 'later', why: 'Children and health in one project. Not your first.', no: 'Whose information is this?' },
    ] },
    `## Asking

Do not offer “AI”. Offer an hour of listening. People say yes to a person who is curious about their work.

> “I am learning how to help small businesses with the boring parts of the week. May I watch you do the thing you hate most, for an hour? If I can make it easier, I will, for free. If not, you have lost an hour and gained a coffee.”

Ask **three people in the same week**. One will not answer, one will be too busy, and one will say: “Actually, there is this one thing.” Begin with those who know you already. The names you wrote down in the first lesson are a good start.`,
    { type: 'scene', id: 'ask', title: 'At the counter of a small café', who: 'dana', people: FACES, ask: 'You come here often. Dana owns the place and is wiping the counter. It is quiet.', steps: [
      { say: '“You said you wanted to ask me something?”', options: [
        { t: '“I am learning to help small businesses with the tedious parts of their week. What was the most annoying hour of your last week?”', ok: 1, back: '“Ha. The staff schedule. Every Sunday. Do not get me started.”', why: 'You asked about her week, not about technology, and got a real answer in one sentence.' },
        { t: '“I do AI consulting. Would you like to have an AI strategy?”', ok: 0, why: 'She does not know what that is, and neither do most people who sell it.' },
        { t: '“Do you need any help with computers?”', ok: 0.4, why: '“No, thanks.” A closed question about something she does not think about.' },
      ] },
      { say: '“Six people text me when they can work. Then I write it on paper, and then somebody swaps.”', options: [
        { t: '“May I sit with you next Sunday while you do it? I will not change anything. I just want to see it.”', ok: 1, why: 'One small, harmless next step. You will see ten things she would never think of telling you.' },
        { t: '“I can build you an app for that!”', ok: 0.2, why: 'You have known about the problem for eight seconds.' },
        { t: '“There is good software for that. Have you tried any?”', ok: 0.6, why: 'It may well be the answer in the end. Look first: why has she not used it so far?' },
      ] },
      { say: '“What does it cost?”', options: [
        { t: '“Nothing. I am building up experience. What I would ask for, if it helps you: may I write about it, with the numbers, and will you tell people honestly how it was?”', ok: 1, why: 'Clear, fair, and she knows what you want from it. That makes free believable.' },
        { t: '“Let us not worry about that now.”', ok: 0.1, why: 'Now she worries about it.' },
        { t: '“It is free for you!”', ok: 0.4, why: 'Why? People do not trust free without a reason. Tell her yours.' },
      ] },
      { say: '“And if it does not work?”', options: [
        { t: '“Then you go back to paper, exactly as it is today. I will not switch anything off until you tell me to.”', ok: 1, back: '“All right. Sunday, seven o’clock. Bring patience.”', why: 'The way back is open. That is what she was asking.' },
        { t: '“It will work, do not worry.”', ok: 0.1, why: 'You do not know that. She does.' },
        { t: '“We would find another solution.”', ok: 0.4, why: 'Rather vague. What happens to her on Monday morning?' },
      ] },
    ], end: 'You have a first project, and you have not once said “AI”.' },
    `## Even free work needs one page

It protects both of you, and it takes ten minutes. Send it as an ordinary email and ask for a “yes, that is right”.

- What we are trying out, and by when
- What it does not do
- What I need: an hour on Sunday, last month’s schedules
- **What I may see, and what I will not touch**
- That it costs nothing, and that either of us can stop at any time
- That I may write about it, with or without your name

If you do this as part of a job, or with something you built at work, ask your employer first and get the answer in writing. A story you are not allowed to tell is not much use in an application.`,
    { type: 'write', id: 'invite', title: 'Your message', keep: 'First message to a real business', rows: 7, ask: 'Write the message you will really send this week. Choose one of the people from your list, and use the way you normally talk to them.', checks: [{ name: 'At most 110 words', max: 110 }, { name: 'At least 35 words', min: 35 }, { name: 'Does not sell AI', not: '\\bAI\\b|artificial intelligence|automation solution|strategy|digital transformation' }, { name: 'Asks for something small, with a time', has: 'hour|minutes|coffee|monday|tuesday|wednesday|thursday|friday|saturday|sunday|week' }], own: ['It sounds like me', 'I know the person’s name, and I will send it today or tomorrow'], after: 'Now send it. Then add the project on the page [Real work](#real), so that everything you measure ends up in one place.' },
    { type: 'quiz', id: 'no-answer', ask: 'A week later nobody has answered. What do you do?', options: [
      { t: 'Go there. Buy something, and ask in person', ok: true, why: 'Small-business owners do not live in their inbox. Standing there is worth ten messages.' },
      { t: 'Send the message to a hundred businesses', why: 'Now it is spam, and it reads like spam.' },
      { t: 'Wait until more of the course is done', why: 'This is the slowest part of the whole plan, so it has to start first. You do not need to be ready to listen for an hour.' },
    ] },
  ],
  sources: ['What the form asks for: [How to apply to OpenWorks](https://help.openai.com/en/articles/20001724-how-to-apply-to-openworks-and-follow-up-on-your-application)'],
};
