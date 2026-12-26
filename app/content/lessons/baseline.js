export default {
  why: 'After you have fixed something, nobody remembers how bad it was. If you did not write it down before, you cannot prove anything afterwards. Ten minutes now decide whether you will have a result or only an opinion.',
  competencies: ['measurement'],
  outcomes: ['Choose one number that matters to the person', 'Measure it before you change anything', 'Write it down so that somebody else could check it'],
  body: [
    `## One number, before you touch anything

Choose the number **together with the person**, by asking: “If this went really well, what would be different in a month?” Then turn the answer into something you can count.

| They say | You count |
|---|---|
| “I would have my Sunday evenings back.” | Minutes spent on the schedule, each week |
| “People would stop asking me where their order is.” | Calls about orders, per day |
| “We would not forget anybody.” | Sign-ups without an answer after two days |
| “I would get paid sooner.” | Days from finished job to payment |

A good number has four qualities. It happens often enough to count. It can be read off or counted without arguing. It matters to **them**. And it could get worse, so that you would notice if you do harm.`,
    { type: 'quiz', id: 'number', ask: 'Dana from the café wants help with the staff schedule. Which number do you write down before you begin?', options: [
      { t: 'Minutes from the first text on Sunday until everybody has the schedule, for the last four Sundays', ok: true, why: 'It is what she complained about, it happens every week, and a clock can measure it.' },
      { t: 'How satisfied she is, from 1 to 10', why: 'Ask her that too. But moods change with the weather, and nobody else can check it.' },
      { t: 'How many hours AI could save the café in a year', why: 'That is a forecast. You need what is true today.' },
      { t: 'The café’s sales', why: 'A hundred things move sales more than a schedule does. You would never see your part in it.' },
    ] },
    `## How to get it in ten minutes

1. **Look back first.** Phones, inboxes and calendars remember. When was the first text on Sunday, and when did the photo of the schedule go out? You may have months of history without waiting a day.
2. **Otherwise count for one or two weeks.** A mark on paper is enough. Make it so easy that a tired person does it.
3. **Note the spread, not only the average.** “Between 50 and 130 minutes, usually around 80.”
4. **Write down what is unusual.** Holidays, somebody ill, a big event.
5. **Take a picture** of the paper, the inbox or the list as it is today. You will want it for the case study. Leave out other people’s names.`,
    { type: 'number', id: 'usual', ask: 'The last five Sundays took 75, 80, 240, 70 and 85 minutes. On the third, two people were ill. What do you write down as the usual time? Use the middle value.', unit: 'minutes', answer: 80, within: 0.5, hint: 'Put them in order: 70, 75, 80, 85, 240. Take the one in the middle.', near: [{ v: 110, within: 1, say: 'That is the average. One bad Sunday pulls it up, and later your result would look better than it is.' }], why: 'The middle value, 80. Mention the 240 as well. If you use the average of 110, you are giving yourself half an hour of improvement for free.' },
    { type: 'number', id: 'hours', ask: 'Afterwards it takes 25 minutes. How many hours does that save in a year of 50 Sundays?', unit: 'hours', answer: (80 - 25) * 50 / 60, within: 1, hint: '55 minutes, 50 times, divided by 60.', why: 'About 46 hours: more than a working week. It is not money, unless she does something with it. Ask her what she did with her Sunday evenings. That sentence is worth more than the number.' },
    `## Write it so that a stranger could check it

“It took ages” is not a baseline. This is:

> “Baseline for the café’s staff schedule, taken on October 5. Minutes from the first message to the final photo in the group chat, read off the chat for the last eight Sundays. Middle value 80, lowest 70, highest 240 (two people ill). Dana confirmed that these are typical.”

What was measured, how, over what time, by whom, and who agreed that it is fair. If somebody checks your application, this is the paragraph that will hold.`,
    { type: 'write', id: 'note', title: 'Your baseline', keep: 'Baseline note', rows: 9, ask: 'Write the baseline for your own real project. If you do not have one yet, use a chore of your own: something you do every week and would like to spend less time on.', outline: `The number: 

How I measured it: 

Over what time: 

Usual value, lowest and highest: 

Anything unusual: 

Who agrees that this is fair: `, checks: [{ name: 'At least 45 words', min: 45 }, { name: 'Has at least three numbers', has: '\\d[\\s\\S]*\\D\\d[\\s\\S]*\\D\\d' }, { name: 'Says how it was measured', has: 'measured it: *\\n? *\\S' }], own: ['Somebody else could repeat this and get the same answer', 'It was true before I changed anything'], after: 'Copy it into your project on the page [Real work](#real). The portfolio puts it next to what you measure afterwards.' },
    { type: 'quiz', id: 'too-late', ask: 'You were so keen that you have already built it, and it has been running for a week. No baseline. What now?', options: [
      { t: 'Look for traces of the time before: messages, calendars, dated files. Say openly that the baseline was put together afterwards', ok: true, why: 'Often it is all still there. And saying how you got it makes it believable.' },
      { t: 'Estimate it from memory, and leave that out', why: 'Memory exaggerates, and leaving it out is the beginning of a lie.' },
      { t: 'Ask them to go back to the old way for a month', why: 'Hard to ask of somebody who has just got rid of it. A day or two may be possible, if they offer.' },
    ] },
  ],
};
