export default {
  why: 'At the beginning, the aim was to walk into a business that you do not know, understand it, find what is worth doing, build it, and show what it brought. These three finals test exactly that, with nobody to help you.',
  competencies: ['discovery', 'measurement', 'teaching'],
  outcomes: ['Take on an unknown business without hints', 'Stand in front of a room', 'Finish one real project, from the first question to a confirmed result', 'See honestly what is still missing'],
  body: [
    `## The first final: a stranger

On the page [A client nobody has seen](#client-new) you can have a new business made. The trade, the people, the books and what is wrong with it are put together afresh, and nobody has played it before you. There are no hints.

**You pass when, in one go:**

- you find the main problem and prove it from the records and from what people say
- your estimate is within about a third of the true figure
- the owner agrees to your proposal within three rounds
- your program passes the checks with 80 points or more, with nothing blocked
- your report at the end is honest, including what went wrong

If you fail, make another one. There are enough.`,
    `## The second final: a room

Hold a workshop for **at least five real people**. You have the plan from [Run a workshop people use](#lesson-workshop).

**You pass when:**

- everybody made something of their own
- you talked for less than a third of the time
- ten days later you asked, and you know how many of them have used it since`,
    `## The third final: a real client

One real business or organization, from the first visit to the handover. It can be the one you have been working with all along.

**You pass when:**

- there is a baseline that was measured before you changed anything
- it has been in use for at least four weeks, by somebody who is not you
- you know the new number, and what you compared it with
- there is a runbook, and everything runs on their accounts
- **they have confirmed it in writing**, and agreed that you may tell others about it

Only this one counts as proof. The other two are practice, very good practice.`,
    { type: 'sort', id: 'proof', ask: 'Somebody asks what you can do. What does each of these prove?', bins: [{ id: 'practice', name: 'It is practice, or only my word' }, { id: 'real', name: 'It works in the real world' }], items: [
      { t: '100 points for a program for a simulated client', bin: 'practice', why: 'You can build it under controlled conditions. That is worth something, and it is not a client.' },
      { t: 'A coach’s message: “We have not lost a single sign-up since October”', bin: 'real', why: 'Somebody else says it, about something that happened.' },
      { t: 'All competencies on level 4 in this course', bin: 'practice', why: 'Only you and this program say so.', no: 'Who has checked it?' },
      { t: 'Four of six workshop guests still use what they made, ten days later', bin: 'real', why: 'Real people, asked afterwards, with a number.' },
      { t: 'Your own estimate of what your project saves', bin: 'practice', why: 'It becomes real when it has been measured, and when the client agrees with it.', no: 'Has anybody measured it?' },
    ] },
    { type: 'quiz', id: 'first-hour', ask: 'You are standing in front of a business that you know nothing about. The owner has an hour. What is your plan?', options: [
      { t: 'Listen for ten minutes, watch the work for thirty, look at one list together for fifteen, and agree on the next step', ok: true, why: 'Most of the hour goes to the work itself. Nothing is sold.' },
      { t: 'Show what AI can do, then ask where it could be used', why: 'You would hear ten ideas and learn nothing about the business.' },
      { t: 'Go through a questionnaire with fifty questions', why: 'You would get fifty short answers. Watching ten minutes of real work tells you more.' },
    ] },
    { type: 'order', id: 'whole', ask: 'Put the whole job in order.', items: [
      { t: 'Talk to the people who do the work', why: 'They tell you where to look. Without them, records are only numbers.' },
      { t: 'Check what they said against the records', why: 'People say that it happens. The records say how often.' },
      { t: 'Say what is wrong and what it costs a month', why: 'You need both sides before you can name a cause and a cost.' },
      { t: 'Agree on one small fix and a price', why: 'What the problem costs decides what a fix may cost.' },
      { t: 'Build it, and test it with cases that go wrong', why: 'Nobody pays for something they have not agreed to.' },
      { t: 'Run it next to the old way, then on its own', why: 'It has to pass its tests before it meets a customer.' },
      { t: 'Compare with what would have happened anyway', why: 'There is nothing to compare before it has run for a few weeks.' },
      { t: 'Hand it over, with an owner and a runbook', why: 'They should know what it is worth before they take it over.' },
    ], why: 'Building is step five of eight. If somebody asks what you do for a living, this is the answer.' },
    `## What is still missing?

Open [your progress](#portfolio) and look at the two weakest competencies. Do not practice what you are already good at. Then plan the next thirty days: with dates, and with names of real people.`,
    { type: 'write', id: 'thirty', title: 'The next thirty days', keep: 'Thirty-day plan', rows: 10, ask: 'Write your plan. Every line has a date and a verb in it.', outline: `This week I will talk to: 

The real project, and when it is finished: 

My workshop: date, place, who comes: 

The weakest competency, and what I do about it: 

The day I send the application: 

Who will ask me whether I did it: `, checks: [{ name: 'At least 60 words', min: 60 }, { name: 'Has at least three dates or days', has: '(\\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday)[\\s\\S]*\\n[\\s\\S]*(\\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday)[\\s\\S]*\\n[\\s\\S]*(\\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday)' }, { name: 'Names somebody who will ask you', has: 'did it: *\\n? *\\S' }], own: ['Every step is something I can do myself, without waiting for permission'] },
  ],
};
