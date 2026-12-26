import { tables } from './pedal.js';
import { query } from '../../js/engine/explore.js';
const avg = (f) => query(tables().repairs, { op: 'avg', field: f }).all.value;

export default {
  why: 'Problems hide between people, not inside their jobs. Follow one customer from the first hello to the last dollar and you will walk straight into them.',
  competencies: ['analysis', 'discovery'],
  outcomes: ['Draw how one piece of work moves through a business', 'Tell working time from waiting time', 'Find the step that sets the pace for everything else', 'Spot the handover nobody owns'],
  body: [
    `## Be the bike

Everybody in a business can tell you about their own part. Hardly anybody can tell you the whole of it. So do not map departments. Pick **one thing that moves**, such as a repair, an order, a patient or an invoice, and follow it from start to end.

At every step write down four things: **who** has it, **what** they do, **where** it is written down, and **how long** it sits there before the next person touches it.`,
    { type: 'order', id: 'steps', ask: 'Here is one repair at Pedal & Post. Put it in order.', items: [
      { t: 'A customer brings in a bike', why: 'Nothing can happen before this.' },
      { t: 'Nell writes a ticket and hangs the bike on a hook', why: 'Abe works from the ticket, so it has to be there first.' },
      { t: 'Abe repairs it', why: 'He takes the next bike from its hook.' },
      { t: 'Abe turns the ticket around and hangs the bike at the back', why: 'A ticket that is turned round means: finished.' },
      { t: 'The finished bike waits for a quiet moment at the desk', why: 'Nell calls when it gets quiet, not when the bike is finished.' },
      { t: 'Nell calls the customer', why: 'Until she does, the customer does not know.' },
      { t: 'The customer collects it and pays', why: 'Nobody comes before they have been told.' },
    ], why: 'Did you see it? One of these steps has nobody’s name in it. **The finished bike waits.** That is the step to look at.' },
    `## Working time and waiting time

Every process is made of two kinds of time. In **working time** somebody is doing something. In **waiting time** the work lies on a desk, in a tray or on a hook. Waiting is nearly always the bigger part, and nobody mentions it, because nobody is doing it.

These are the averages from three months of tickets.`,
    { type: 'chart', title: 'Where the days go, for one repair', unit: 'number', noun: 'repairs', rows: () => [{ label: 'Until it is repaired', value: avg('repair_days'), n: tables().repairs.rows.length }, { label: 'Until the customer knows', value: avg('untold_days'), n: tables().repairs.rows.length }, { label: 'Until it is collected', value: avg('collect_days'), n: tables().repairs.rows.length }], note: 'Average days in each part, 259 repairs, June to August.' },
    { type: 'number', id: 'wait-share', ask: 'Of all the days a bike spends in the shop, what share is spent finished, with a customer who does not know?', unit: '%', answer: () => (avg('untold_days') / (avg('repair_days') + avg('untold_days') + avg('collect_days'))) * 100, within: 2.5, hint: 'Add the three averages to get the whole. Then divide the middle one by it.', near: [{ v: () => (avg('untold_days') / (avg('repair_days') + avg('untold_days'))) * 100, within: 1.5, say: 'You left out the last part. The bike is still on a hook until it is collected.' }], why: 'Nearly half. Rosa’s “two days” was right about the repair and wrong about the bike.' },
    { type: 'quiz', id: 'faster', ask: 'Abe offers to work Saturdays to get repairs done faster. What would that do?', options: [
      { t: 'Very little. Bikes would wait longer at the back instead of at the front', ok: true, why: 'The wait after the repair stays exactly as long. The hooks stay just as full.' },
      { t: 'Cut the time in the shop by about half', why: 'Repairing is only about a third of the time a bike spends there.' },
      { t: 'Solve the problem of the full hooks', why: 'The hooks are full of finished bikes. Finishing them sooner puts them on the same hooks.' },
    ], why: 'This is the most common mistake in improvement work: speeding up a step that is not the slow one. **Find the step that sets the pace, and leave the others alone.**' },
    `## Handovers

Look at your map for the places where work changes hands. Then ask three questions at each one:

1. **How does the next person find out?** If the answer is “they see it” or “they just know”, you have found something.
2. **What if they are busy, ill or on holiday?**
3. **Who would notice if it got lost?** If the answer is “the customer”, you have found something expensive.

At Pedal & Post, Abe believes that turning the ticket around tells Nell. Nell believes she will see it when she goes to the back. Neither of them is wrong, and nobody owns telling the customer.`,
    { type: 'sort', id: 'handover', ask: 'Which of these handovers will lose things?', bins: [{ id: 'safe', name: 'Probably safe' }, { id: 'leaks', name: 'Will leak' }], items: [
      { t: 'The driver drops the signed paperwork in a tray when he passes the office.', bin: 'leaks', why: 'It depends on somebody passing by, and nobody would notice a missing one.' },
      { t: 'When an order is marked as packed, the system prints the label and the next desk cannot start without it.', bin: 'safe', why: 'The next step cannot happen without the handover. It checks itself.' },
      { t: 'The night shift writes problems on a whiteboard. The morning shift wipes it at seven.', bin: 'leaks', why: 'It lives for a few hours and has no owner.' },
      { t: 'Every inquiry gets a number, and at five somebody looks at the list of numbers without an answer.', bin: 'safe', why: 'A list of what is still open, and a person who looks at it. Dull, and it works.' },
      { t: '“If it is important they will call back.”', bin: 'leaks', why: 'Or they will call somebody else.' },
    ], why: 'You will often fix a leak with a list and a name, and no AI at all.' },
    { type: 'write', id: 'map', title: 'Map something you know', keep: 'Process map', rows: 12, ask: 'Choose a piece of work you know well from your own life: how your team orders materials, how your family pays bills, how your gym handles a cancellation. Follow one thing through it. For each step write who has it, what happens, where it is recorded, and how long it waits.', outline: `What moves: 

1. Who:        What:        Written down in:        Waits:
2. 
3. 
4. 

Where it can get lost: 
The step that sets the pace: `, checks: [{ name: 'At least 60 words', min: 60 }, { name: 'Names at least one wait in hours or days', has: '\\d+ ?(min|hour|hr|day|week)|(an?|one|two|three|few) (hour|day|week)' }], own: ['I followed one thing, not a department', 'I marked a handover that depends on somebody remembering'], after: 'On a real visit you will do this on paper, standing up, in about twenty minutes. Ask if you may walk the same way the work goes.' },
  ],
};
