const FACES = {
  walt: { name: 'Walt', look: { skin: '#e8bd98', hair: 'white', style: 'short', top: '#4b5563' }, ground: '#4b5563' },
  imani: { name: 'Imani', look: { skin: '#7a4b32', hair: 'dark', style: 'curly', top: '#8a3b12' }, ground: '#8a3b12' },
  pete: { name: 'Pete', look: { skin: '#f0cdb0', hair: 'brown', style: 'short', top: '#1d4e89' }, ground: '#1d4e89' },
};

export default {
  why: 'OpenWorks partners run a workshop every month, preferably in person. It is a separate skill from building things, and few applicants have practiced it. One good hour with five people puts you ahead.',
  competencies: ['teaching'],
  outcomes: ['Plan sixty minutes in which people do most of the work', 'Choose one task that fits everybody in the room', 'Handle the skeptic, the expert and the person who is lost', 'Find out afterwards whether it was any use'],
  body: [
    `## One promise

A workshop is not a talk with laptops. People forgive you nearly everything if they go home with **one thing that works for them**. OpenAI ran such days in five cities in 2025, for about 530 small-business owners. In its survey afterwards, 85 percent called the day very or extremely valuable, and 78 percent said that they left with a workflow that worked. The second number explains the first.

So begin with the promise, in one sentence: *“In an hour you will have answered your three most annoying emails, and you will be able to do it again on your own tomorrow.”* If you cannot say it in one sentence, the workshop is about too much.`,
    { type: 'quiz', id: 'promise', ask: 'Which workshop would fill a room of shop owners on a Tuesday evening?', options: [
      { t: '“Bring your three most annoying customer emails. Leave with good answers, and a way to do it in two minutes from now on.”', ok: true, why: 'They know what to bring, what they will do, and what they get.' },
      { t: '“Introduction to generative AI: history, models and trends”', why: 'You will find it interesting. They closed the shop at six and have not had dinner.' },
      { t: '“10 AI tools that every business needs”', why: 'They will remember none of the ten.' },
    ] },
    `## Sixty minutes

| Minutes | What happens | Who is working |
|---|---|---|
| 0 to 5 | The promise. Everybody says their name and one annoying task | They are |
| 5 to 12 | You do it once, live, with a real example. Let it go wrong once | You are |
| 12 to 17 | The three rules: give it the facts, check what it says, keep private things out | You are |
| 17 to 42 | Everybody does it with **their own** task, in pairs. You walk around | They are |
| 42 to 52 | Three people show what they made, including one that did not work | They are |
| 52 to 58 | Everybody writes down: when will I use this next, and on what? | They are |
| 58 to 60 | One question on a card. Where to find you | They are |

A task that fits into those 25 minutes: everybody makes [one project](#lesson-assistant) with their own hours and prices, and then their neighbor asks it three awkward questions.

People learn from what **they** do. If you are talking for more than twenty of the sixty minutes, cut something.`,
    { type: 'number', id: 'talking', ask: 'How many of the sixty minutes in this plan belong to you alone?', unit: 'minutes', answer: 12, within: 0.5, hint: 'Look at the last column for “You are”.', why: 'Twelve. It will feel far too short while you prepare, and just right on the evening.' },
    { type: 'order', id: 'live', ask: 'Put your seven-minute demonstration in order.', items: [
      { t: 'Show a real email that somebody in the room might have got', why: 'They have to recognize the problem before they care about an answer.' },
      { t: 'Ask for an answer without giving any details, and read out how bland it is', why: 'It shows why details matter, before you ask anybody to type them.' },
      { t: 'Add the facts: opening hours, price, the tone you like', why: 'This repairs what they have just seen go wrong.' },
      { t: 'Read the new answer aloud, and find the mistake in it together', why: 'It sounds good now. That is when people stop checking.' },
      { t: 'Correct it, and say who would send it: a person', why: 'You have to find the mistake before you can correct it.' },
      { t: 'Now it is their turn, with their own email', why: 'They have seen the whole thing once, mistake included.' },
    ], why: 'The bland first answer and the mistake are the two most important moments. They teach people to give facts and to check. A perfect demonstration teaches neither.' },
    `## Prepare for the room, not for the topic

- **Ask beforehand** in one line: what do you do, and what annoys you most? Then use their own examples.
- **Bring a hotspot, extension leads and paper.** The network will fail.
- **Have a version without a laptop.** Some will only have a phone, some nothing. Pairs solve this.
- **Have examples ready** for those who cannot think of anything: a bakery, a plumber, a hairdresser.
- **Protect them from themselves.** Say at the start: no customer names, no health, no bank details in here tonight. Show where the setting for training on their data is.
- **Keep it small.** Six to ten people the first time. More than one helper for every ten does no harm.`,
    { type: 'scene', id: 'room', title: 'Twenty minutes in', who: 'walt', people: FACES, ask: 'Eight people at four tables in the public library. Everybody has started on their own task. You walk around.', steps: [
      { who: 'walt', say: '“I have run a hardware store for forty years without this. It makes things up. I read about it.”', options: [
        { t: '“It does, and you have forty years of knowing when something is wrong. Would you ask it something about hardware, and tell us what it got wrong?”', ok: 1, back: '“…It says to use drywall screws outside. Ha! Look at this.”', why: 'He is right, and you gave him an important job. He is now the best teacher in the room.' },
        { t: '“That was the old versions. It is much better now.”', ok: 0.1, why: 'It still makes things up. He would find an example in a minute, and then nobody would believe you.' },
        { t: '“Let us keep questions for the end.”', ok: 0.2, why: 'He did not ask a question. He told you why he will not take part.' },
      ] },
      { who: 'imani', say: 'Imani has not typed anything. “I do not know what to write,” she says quietly.', options: [
        { t: 'Sit down next to her. “What did you do this week that you would happily never do again?” Then: “Write exactly that sentence.”', ok: 1, why: 'She had a problem after all. She only did not know that she was allowed to write it like that.' },
        { t: '“Just try something, you cannot break it!”', ok: 0.3, why: 'Kind, and no help. She needs a first sentence, not courage.' },
        { t: 'Type something for her', ok: 0.2, why: 'Now you have done the workshop. Keep your hands off other people’s keyboards.' },
      ] },
      { who: 'pete', say: '“I already use agents for everything,” says Pete, loudly. “Can you show how to connect it to my store’s API?”', options: [
        { t: '“That is a good one for the two of us afterwards. Would you help the table by the window? They are trying what you did a year ago.”', ok: 1, back: '“Sure, why not.”', why: 'You took him seriously, protected the others, and got a helper.' },
        { t: 'Show it to him. It only takes ten minutes', ok: 0.1, why: 'You lose the other seven for ten minutes. Two of them will not come back.' },
        { t: '“This is a beginners’ workshop.”', ok: 0.3, why: 'Correct, and he is now bored and annoyed for half an hour.' },
      ] },
      { who: 'imani', say: '“It wrote a lovely answer to my customer! Can I just send it?”', options: [
        { t: '“Read it to me as if you were the customer. Is everything in it true?”', ok: 1, back: '“It says we are open on Sundays. We are not.”', why: 'She found it herself. She will remember it far longer than your three rules.' },
        { t: '“Yes, well done!”', ok: 0.1, why: 'It says that they are open on Sundays.' },
        { t: '“Let me check it for you.”', ok: 0.4, why: 'Safe for tonight. And tomorrow, when you are not there?' },
      ] },
    ], end: 'You hardly explained anything. You asked people to read, to check and to help each other. That is what running a workshop is.' },
    `## Was it any use?

Applause means very little. Ask two questions at the end, on paper: *What will you use this for, and when?* and *What was unclear?*

Then, **ten days later**, send one line: “Did you use it? What for?” The share that answers yes, with an example, is the only number that counts. Write it down with the date, the place and the number of people. It belongs in your portfolio and in your application.`,
    { type: 'write', id: 'plan', title: 'Your workshop', keep: 'Workshop plan', rows: 14, ask: 'Plan the workshop that you will really run. It can be for five people in a library, or for the parents of a sports club.', outline: `The promise, in one sentence: 

Who it is for, where and when: 

What they bring: 

The one task everybody does: 

My demonstration, and what goes wrong in it: 

The private things that stay out: 

What each person leaves with: 

What I ask them ten days later: `, checks: [{ name: 'At least 100 words', min: 100 }, { name: 'Has a promise', has: 'one sentence: *\\n? *\\S' }, { name: 'Has a follow-up question', has: 'days later: *\\n? *\\S' }, { name: 'No jargon in it', not: 'LLM|RAG|agentic|prompt engineering|generative' }], own: ['Everybody can do the task with a phone', 'I talk for less than twenty minutes', 'I have a date, or I will ask for a room this week'], after: 'Libraries, chambers of commerce and Small Business Development Centers often look for exactly this, and have a room. When it has happened, add it on the page [Real work](#real).' },
  ],
  sources: ['[OpenAI’s report on the Small Business Jam of 2025](https://cdn.openai.com/pdf/small-business-jam-report-dec-2025.pdf)', 'Find a [Small Business Development Center](https://americassbdc.org/find-your-sbdc/) near you'],
};
