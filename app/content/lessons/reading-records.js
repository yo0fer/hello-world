import { tables } from './pedal.js';
import { query } from '../../js/engine/explore.js';
const r = () => tables().repairs, q = (spec) => query(r(), spec), day = (n) => q({ op: 'avg', field: 'untold_days', by: 'finished:weekday' }).rows.find((x) => x.filter.is[0] === n).value;

export default {
  why: 'People tell you where to look. Records tell you how often and how much. You need four or five simple questions, not a degree in statistics.',
  competencies: ['analysis', 'diagnosis'],
  outcomes: ['Ask a table a question without writing code', 'Choose between an average and a middle value', 'Split a number until it explains itself', 'Read a one-page profit and loss statement', 'Say what a record cannot tell you'],
  body: [
    `## Before you look at a single number

Ask three things about any table:

1. **What is one row?** One repair, one customer, one line on an invoice?
2. **Who fills it in, and when?** A time typed in at the end of the day is a guess.
3. **What never gets written down here?** The customer who was sent away is not in the repair tickets. That one matters most.

Then ask the table something. Below are the repair tickets of Pedal & Post. The first question is already set. Change it and see what happens.`,
    { type: 'table', id: 'explore', table: () => tables().repairs },
    `## The average and the middle

Two numbers describe a typical value. The **average** adds everything up and shares it out. The **middle value** (statisticians say median) lines everything up and takes the one in the middle.

A few extreme values pull the average away and leave the middle where it was. When the two are far apart, somebody is having a much worse time than the average suggests.`,
    { type: 'number', id: 'avg', ask: 'Use the table above. On average, how many days does a finished bike wait until its customer knows?', unit: 'days', answer: () => q({ op: 'avg', field: 'untold_days' }).all.value, within: 0.1, hint: 'Choose “Average”, then the number “Days until they knew”. Do not split it and do not filter it.', near: [{ v: () => q({ op: 'median', field: 'untold_days' }).all.value, within: 0.05, say: 'That is the middle value. Choose “Average”.' }, { v: () => q({ op: 'avg', field: 'repair_days' }).all.value, within: 0.05, say: 'That is the repair itself. You want the days until they knew.' }], why: 'More than three and a half days, for a bike that is already finished.' },
    `## Split it until it explains itself

An overall number says that something is wrong. A **split** says where. Split by day of the week, by hour, by person, by type of work. When one bar sticks out, you have a question to take back to the people.`,
    { type: 'number', id: 'saturday', ask: 'Split the days until they knew by the day of the week on which the bike was finished. What is the average for bikes finished on a Saturday?', unit: 'days', answer: () => day(6), within: 0.1, hint: 'Keep “Average” and “Days until they knew”, then set “Split by” to “Finished, day of week”.', near: [{ v: () => q({ op: 'avg', field: 'untold_days', by: 'came_in:weekday' }).rows.find((x) => x.filter.is[0] === 6).value, within: 0.05, say: 'You split by the day it came in. Split by the day it was finished.' }], why: 'Bikes finished from Thursday to Saturday wait more than twice as long. It fits what Nell told you: at the end of the week it never goes quiet.' },
    { type: 'number', id: 'rang', ask: 'What share of customers had to call the shop themselves to find out that their bike was ready?', unit: '%', answer: () => q({ op: 'share', is: [{ f: 'heard', is: ['Customer called us'] }] }).all.value * 100, within: 1.5, hint: 'Choose “What share of repairs…”, then “How they found out” is “Customer called us”.', near: [{ v: () => 100 - q({ op: 'share', is: [{ f: 'heard', is: ['Customer called us'] }] }).all.value * 100, within: 1, say: 'That is everybody else. You want the ones who called.' }], why: 'One customer in four. Now you have a story from a person and a number from a record, and they agree. **That is evidence.**' },
    { type: 'quiz', id: 'because', ask: 'E-bikes take almost seven days to repair, against two for everything else. Which of these can you say from this table alone?', options: [
      { t: 'E-bike repairs take longer than other repairs', ok: true, why: 'That is what the rows show, and only that.' },
      { t: 'Abe is slow with e-bikes', why: 'The table does not know why. Ask him. You will hear that the parts take a week to arrive.' },
      { t: 'The shop should stop repairing e-bikes', why: 'They also bring in the highest charge. One table is not a decision.' },
    ], why: 'A record says *what*. A person says *why*. Go back and forth between them until both make sense.' },
    `## One page of the books

You also need to read a profit and loss statement. It has five lines that matter:

| Line | Pedal & Post, one month | What it means |
|---|---:|---|
| Sales | $31,400 | Everything customers were charged |
| Direct costs | $16,900 | Parts and bikes they had to buy to make those sales |
| Gross profit | $14,500 | What is left to run the shop |
| Running costs | $12,100 | Rent, wages, insurance, software |
| Net profit | $2,400 | What Rosa has at the end |

**Gross margin** is gross profit divided by sales. It tells you how much of every extra dollar stays in the shop. When you help a business to sell more, multiply by the gross margin before you say what it was worth. An extra $1,000 of sales here is not worth $1,000.`,
    { type: 'number', id: 'margin', ask: 'What is Pedal & Post’s gross margin, in percent?', unit: '%', answer: (14500 / 31400) * 100, within: 1, hint: 'Gross profit divided by sales, times one hundred.', near: [{ v: (2400 / 31400) * 100, within: 0.6, say: 'That is the net margin: what is left after everything. Use gross profit.' }, { v: (16900 / 31400) * 100, within: 0.6, say: 'That is the share that goes out in direct costs. You want the share that stays.' }], why: 'About 46 cents of each dollar. Repairs alone keep more than that, because parts are a small part of the bill. That is why you look at the margin of the thing you are changing.' },
    { type: 'number', id: 'worth', ask: 'Net profit is $2,400 a month. If your work adds $900 a month in gross profit and costs nothing extra to run, by how many percent does Rosa’s profit rise?', unit: '%', answer: 37.5, within: 1, hint: '$900 divided by $2,400.', why: 'A change that sounds small against the sales can be very large against the profit. This is why small businesses are good places to help.' },
    `## What to write down

Keep the exact question next to the number: “Average days until the customer knew, repairs finished on a Saturday, June to August, 42 repairs.” In three weeks somebody will ask you where that number came from. Also write down what is **not** in the table. For Pedal & Post, that is everybody who was sent away.`,
  ],
};
