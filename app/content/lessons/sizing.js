import { tables } from './pedal.js';
import { query } from '../../js/engine/explore.js';
const per = () => query(tables().turned, { op: 'count', per: 'month' }).all.value, r = () => tables().repairs, charge = () => query(r(), { op: 'avg', field: 'charge' }).all.value, parts = () => query(r(), { op: 'avg', field: 'parts' }).all.value;
const loss = (keep = 0.6) => per() * keep * (charge() - parts());

export default {
  why: 'An owner will not pay to fix “customers wait too long”. They will pay to stop losing $900 a month. This lesson turns one into the other, in a way that survives a hard question.',
  competencies: ['sizing'],
  outcomes: ['Build an estimate from four small numbers you can defend', 'Count profit, not sales', 'Keep money that is lost apart from money that is late', 'Say how sure you are'],
  body: [
    `## Four numbers

Nearly every cost of a problem is the same little multiplication:

> **How often** it happens, times the **share that is truly lost**, times **what one is worth**, times **how much of that stays** in the business.

Each part has to come from somewhere you can point to. If you do not know a part, say so and use a careful guess. One honest guess in four is fine. Four guesses are a story.`,
    `## How often

Nell keeps a count of everybody she sends away because the hooks are full. Here it is.`,
    { type: 'table', id: 'turned', table: () => tables().turned },
    { type: 'number', id: 'often', ask: 'How many people are turned away in a month?', unit: 'people', answer: per, within: 1.5, hint: 'Leave “How many people” and set the time to “Per month”.', near: [{ v: 40, within: 0.5, say: 'That is the whole list, and it covers about two months. Set the time to “Per month”.' }, { v: () => per() / 4.35, within: 0.4, say: 'That is per week.' }], why: 'About one for every day the shop is open, and most of them from Thursday to Saturday.' },
    `## What one is worth

The average repair is charged at about $105, and about $33 of that is parts. Rosa pays Abe and Nell the same whether twenty bikes come in or twenty-four, so their wages do not change. Only the parts do.`,
    { type: 'number', id: 'each', ask: 'How much does one extra repair leave in the shop?', unit: '$', answer: () => charge() - parts(), within: 2.5, hint: 'What the customer pays, less the parts.', near: [{ v: charge, within: 2, say: 'That is sales. Take off the parts, which the shop has to buy.' }], why: 'This is called the contribution of one repair. If the shop had to hire somebody to do the extra work, you would have to take that off too.' },
    { type: 'quiz', id: 'lost-share', ask: 'Do all the people who are turned away take their money somewhere else?', options: [
      { t: 'No. Some come back on Monday. I will count a share, and say which share', ok: true, why: 'Nell thinks about four in ten come back. So six in ten are lost, and it is her estimate, not a fact.' },
      { t: 'Yes. A lost customer is a lost customer', why: 'Rosa will think of three who came back the week after. Then she will stop believing the rest of your numbers.' },
      { t: 'I cannot know, so I will leave the number out', why: 'Then you have nothing to say. Use a careful estimate, name its source, and show what happens if it is wrong.' },
    ] },
    { type: 'number', id: 'loss', ask: 'Put it together. If six in ten are truly lost, how much profit does the shop lose in a month?', unit: '$', answer: () => loss(), share: 0.06, hint: 'People a month, times 0.6, times what one repair leaves in the shop.', near: [{ v: () => per() * (charge() - parts()), within: 50, say: 'You counted everybody. Four in ten come back.' }, { v: () => per() * 0.6 * charge(), within: 45, say: 'That is lost sales. Take off the parts first.' }], why: 'About $900 a month. Rosa’s net profit is $2,400. This is worth her time.' },
    `## Lost money and late money

Not every problem loses money. Some only delay it, and mixing the two up is the fastest way to lose an owner’s trust.

- A customer who goes elsewhere is **lost**: it happens again every month.
- A bike that is collected four days later is paid for four days later. The money is **late**. Speeding it up gives the shop some cash **once**. After that it stays the same.`,
    { type: 'sort', id: 'lost-late', ask: 'Lost, late, or neither?', bins: [{ id: 'lost', name: 'Lost every month' }, { id: 'late', name: 'Late: a one-time gain' }, { id: 'none', name: 'Do not count it' }], items: [
      { t: 'People sent away because there is no room', bin: 'lost', why: 'Sales that never happen, month after month.' },
      { t: 'Invoices that are sent two weeks after the job', bin: 'late', why: 'Everybody pays in the end. The shop gets the cash two weeks earlier, once. If some are never sent at all, that part is lost.', no: 'Do the customers pay in the end?' },
      { t: 'Nell would save twenty minutes a day on calls', bin: 'none', why: 'Rosa will not pay Nell less. It is a real benefit, so mention it, but do not put it in dollars unless somebody is paid by the hour and the hours will really go down.', no: 'Would anybody’s pay change?' },
      { t: 'Bread that is baked and thrown away every evening', bin: 'lost', why: 'The ingredients are gone, every day.' },
      { t: 'Customers might recommend the shop more', bin: 'none', why: 'Probably true, and you cannot show it. Say it as a hope, not as a number.', no: 'How would you prove it?' },
    ], why: 'When in doubt, leave it out of the total and mention it below. A small number that holds is worth more than a big one that falls over.' },
    `## Say how sure you are

Give one number, and the two assumptions that matter most:

> “You lose about $900 a month in repairs you have no room for. That assumes six in ten of them do not come back, which is Nell’s estimate. If it were only three in ten, it would be about $450.”

That sentence does something clever. It lets the owner argue with the assumption instead of with you.`,
    { type: 'number', id: 'half', ask: 'And if Nell is wrong the other way, and eight in ten never come back?', unit: '$', answer: () => loss(0.8), share: 0.06, hint: 'The same multiplication with 0.8.', why: 'So the honest range is roughly $450 to $1,200, and your best guess is $900.' },
    { type: 'write', id: 'say-it', title: 'Say it to Rosa', keep: 'A problem and what it costs', rows: 6, ask: 'Write what you would say to Rosa, in four sentences at most: what happens, what it costs in a month, what you assumed, and how she could check it herself.', checks: [{ name: 'Between 40 and 130 words', min: 40, max: 130 }, { name: 'Gives a dollar figure', has: '\\$ ?\\d' }, { name: 'Says what it assumes', has: 'assum|estimat|if |about|roughly|Nell' }, { name: 'No jargon', not: 'optimi[sz]|leverage|synerg|solution|digital transformation|KPI|ROI' }], own: ['Rosa could check at least one number herself', 'I said “profit” or “what stays in the shop”, not only “sales”'] },
  ],
};
