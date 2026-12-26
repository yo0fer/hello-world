// Learners: this folder describes how invented clients are put together. Reading on would spoil them for you.
//
// Businesses that drive to the customer: calls come in, somebody goes out, a bill follows.
// Phones and billing each exist in a healthy and in a troubled version, so the trade never gives the trouble away.
import { SERVICE } from './trades-service.js';
import { fact, say as word, cap, and, dollars, oneIn, round, priced } from './kit.js';
import { SCOPE, beliefMail } from './common.js';
import { intakeEvents, collectionsEvents } from './events.js';

const CALLS = 'unanswered-demand', LATE = 'late-billing', SLOW = 'slow-collections', NEW = ['New job', 'Emergency', 'Price question'], missed = { f: 'outcome', not: ['answered'] };

/** When it is that nobody picks up. */
const GAPS = {
  noon: { when: 'around lunch and after five', watch: 'Sit in the office from half past eleven to half past twelve', rings: 9, gets: 4, week: { 7: 0.4, 8: 0.78, 9: 0.8, 10: 0.88, 11: 0.74, 12: 0.3, 13: 0.46, 14: 0.88, 15: 0.9, 16: 0.74, 17: 0.36 }, arrive: {} },
  morning: { when: 'before eleven in the morning and after five', watch: 'Sit in the office from eight to nine in the morning', rings: 12, gets: 5, week: { 7: 0.2, 8: 0.38, 9: 0.44, 10: 0.6, 11: 0.8, 12: 0.7, 13: 0.86, 14: 0.9, 15: 0.9, 16: 0.84, 17: 0.4 }, arrive: { 8: 18, 9: 17, 10: 13 } },
  evening: { when: 'after four, and on Saturdays', watch: 'Stay in the office from four to five in the afternoon', rings: 7, gets: 2, week: { 7: 0.1, 8: 0.84, 9: 0.9, 10: 0.92, 11: 0.9, 12: 0.78, 13: 0.9, 14: 0.9, 15: 0.84, 16: 0.34, 17: 0.08 }, arrive: { 16: 13, 17: 13, 18: 9, 19: 6 } },
};
const ARRIVE = { 7: 3, 8: 12, 9: 12, 10: 10, 11: 9, 12: 9, 13: 8, 14: 7, 15: 7, 16: 9, 17: 8, 18: 4, 19: 3, 20: 1.6, 21: 0.6 };
const every = (hours, x) => Object.fromEntries(hours.map((h) => [h, x]));

export const service = {
  id: 'service', trades: SERVICE,
  roles: (t) => [
    { id: 'owner', role: 'Owner', years: [7, 27], patience: 40, trust: 4 }, { id: 'desk', role: 'Office and dispatch', years: [2, 14], patience: 38, trust: 4.5 },
    { id: 'field', role: `Lead ${t.pro}`, years: [4, 19], patience: 36, trust: 4.5 }, { id: 'books', role: 'Bookkeeper, two days a week', years: [2, 12], patience: 36, trust: 4.5 },
  ],
  variants: [{ sick: [CALLS], weight: 3 }, { sick: [LATE], weight: 2 }, { sick: [SLOW], weight: 2 }, { sick: [CALLS, LATE], weight: 2 }, { sick: [CALLS, SLOW], weight: 2 }],
  beliefs: (c) => ['leads', 'costs', 'screen', 'stars', 'slow', ...(c.sick.has(CALLS) ? [] : ['hands'])],
  doubters: ['desk', 'books'], trusted: ['field', 'desk'],
  rebutLeads: (c) => (c.sick.has(CALLS) ? 'It is what the owner asked for. Before you agree, look at what happens to the people who already get in touch.' : `Is the calendar empty? Look at how many people get in touch and how many of them book. Then follow the money for the work that is already being done.`),

  params(c) {
    const { k, t, w } = c, calls = c.sick.has(CALLS), late = c.sick.has(LATE), slow = c.sick.has(SLOW), size = k.near('volume', 1.35, 0.16), gap = GAPS[(c.gap = k.pick('gap', Object.keys(GAPS)))];
    const crew = c.crew.map((name, i) => ({ name, weight: i ? k.near('crew' + i, 3, 0.2) : 3.6 }));
    const inquiries = {
      area: c.area, perDay: { week: Math.round(t.perDay * size), sat: Math.round(t.perDay * size * 0.24), sun: Math.round(t.perDay * size * 0.1) }, season: { 4: 0.94, 5: 1, 6: 1.06, 7: 1.08, 8: 1.05, 9: 1, 10: 0.96 },
      arrive: { week: { ...ARRIVE, ...(calls ? gap.arrive : {}) }, sat: { 8: 3, 9: 5, 10: 6, 11: 5, 12: 4, 13: 3, 14: 3, 15: 3, 16: 3, 17: 2 }, sun: { 9: 2, 10: 3, 11: 3, 12: 3, 13: 3, 14: 3, 15: 3, 16: 3, 17: 3, 18: 2 } },
      answer: calls ? { week: { ...Object.fromEntries(Object.entries(gap.week).map(([h, x]) => [h, Math.min(0.95, x * k.near('answer', c.tier === 1 ? 0.96 : c.tier === 2 ? 1.04 : 1.1, 0.06))])), 18: 0.05, 19: 0.03, 20: 0.02, 21: 0.02 }, sat: { 8: 0.2, 9: 0.4, 10: 0.42, 11: 0.35, 12: 0.1 }, sun: {} } : { week: { ...every([8, 9, 10, 11, 12, 13, 14, 15, 16, 17], 0.965), ...every([7, 18, 19, 20, 21], 0.94) }, sat: every([8, 9, 10, 11, 12, 13, 14, 15, 16, 17], 0.94), sun: every([9, 10, 11, 12, 13, 14, 15, 16, 17, 18], 0.93) },
      channels: { phone: 78, web: 13, text: 9 }, intents: { book: 41, emergency: 8, price: 13, status: 15, reschedule: 8, complaint: 3, vendor: 6, other: 5 },
      services: t.services.map(({ id, name, low, mode, high, margin, minutes, weight }) => ({ id, name, low, mode, high, margin, minutes, weight })),
      close: k.between('close', 0.58, 0.68, 0.01), ...(calls ? { voicemail: 0.3, callback: { rate: 0.8, median: 3, sigma: 0.9 }, retry: { rate: 0.42, median: 1.6, sigma: 0.7 }, digital: { never: 0.03, median: 2.2, sigma: 0.9 } } : { voicemail: 0.7, callback: { rate: 1, median: 0.3, sigma: 0.5 }, retry: { rate: 0.7, median: 0.6, sigma: 0.6 }, digital: { never: 0, median: 0.3, sigma: 0.6 } }), patience: calls ? { median: 4, sigma: 0.8 } : { median: 11, sigma: 0.7 },
      base: { perDay: t.base * size, service: t.plan ?? t.services[t.base > 2 ? 1 : 0].id, label: t.baseLabel }, crew, takenBy: [{ name: w.desk.first, weight: 8 }, { name: w.owner.first, weight: 1 }], phoneSystem: 'Phone system', jobSystem: 'Scheduling software',
    };
    const billing = late ? { lag: { median: k.between('lag', 7, 10, 0.5), sigma: 0.7 }, forgotten: k.between('forgot', 0.05, 0.075, 0.005), forgottenUnder: 1500, terms: 15, onTime: 0.86, pay: { median: 7, sigma: 0.8 }, disputes: 0.004, writeOff: 0.002, reminders: { share: 0.8 } }
      : slow ? { lag: { median: 0.6, sigma: 0.5 }, forgotten: 0.002, terms: 14, onTime: k.between('ontime', 0.36, 0.44, 0.01), pay: { median: 23, sigma: 0.64 }, disputes: 0.018, writeOff: k.between('writeoff', 0.026, 0.034, 0.001), reminders: { share: 0.18 }, chaseHours: k.between('chase', 14, 20), chaseRate: 34 }
        : { lag: { median: 0.5, sigma: 0.5 }, forgotten: 0.001, terms: 15, onTime: 0.88, pay: { median: 5, sigma: 0.7 }, disputes: 0.004, writeOff: 0.001, reminders: { share: 0.9 }, chaseHours: 1, chaseRate: 34 };
    return {
      processes: { inquiries, billing }, tables_open: ['pnl', 'jobs'],
      systems: [{ name: 'Phone system', what: 'Two lines into the office. Keeps a log of every call.', who: w.desk.first }, { name: 'Scheduling software', what: `Jobs, ${t.pros} and the calendar.`, who: w.desk.first }, { name: 'Accounting software', what: 'Invoices, payments and the books.', who: w.books.first }, { name: cap(t.sheet) + 's', what: `What was done, which ${t.parts} were used, and what the customer owes.`, who: cap(t.pros) }],
      payroll: (n) => [{ role: 'Owner', monthly: 6400 }, { role: `Lead ${t.pro}`, monthly: round(t.wage * 1.2, 50) }, { role: cap(t.pros), monthly: t.wage, count: n - 1 }, { role: 'Office and dispatch', monthly: 3500 }, { role: 'Bookkeeper (part time)', monthly: 1500 }],
      hands: [2, 9], opex: [['Vehicles and fuel', 0.27, 0.1], ['Rent and utilities', 0.17, 0.05], ['Insurance', 0.13, 0], ['Advertising', 0.16, 0.04], ['Software and phones', 0.05, 0.02], ['Card fees', 0.08, 0.1], ['Tools and training', 0.06, 0.35], ['Other', 0.08, 0.3]],
    };
  },

  /** Fewer people than names: whoever is not on the payroll does not do any jobs either. */
  recrew(c, p) { p.processes.inquiries.crew = p.processes.inquiries.crew.slice(0, c.crew.length); },

  measure(c, world) {
    const calls = world.tables.calls.rows, bills = world.tables.invoices.rows, share = (list, test) => list.filter(test).length / Math.max(1, list.length), not = (r) => r.outcome !== 'answered', old = world.tables.jobs.rows.filter((r) => r.days_ago >= 45);
    const spoken = calls.filter((r) => !not(r)), lates = bills.filter((r) => (r.days_overdue ?? 0) >= 45);
    return {
      missed: share(calls, not), never: share(calls, (r) => not(r) && r.reached === 'no'), missedADay: Math.max(1, Math.round(calls.filter(not).length / 160)), silent: share(calls.filter(not), (r) => r.outcome === 'hung up'), job: world.books.revenue,
      callsMonth: round(calls.length / 6.15, 10), lagMean: Math.round(bills.reduce((s, r) => s + (r.days_to_invoice ?? 0), 0) / Math.max(1, bills.length)), unbilled: old.filter((r) => r.invoiced === 'no').length, unbilledSum: old.filter((r) => r.invoiced === 'no').reduce((s, r) => s + r.amount, 0),
      overdue: world.books.overdue, lates: lates.length, lateSum: lates.reduce((s, r) => s + r.amount, 0), onTime: share(bills.filter((r) => r.status === 'Paid'), (r) => (r.days_to_pay ?? 0) <= 15), newShare: share(spoken, (r) => NEW.includes(r.reason)),
    };
  },

  story(c, world, m) {
    const { k, t, w } = c, calls = c.sick.has(CALLS), late = c.sick.has(LATE), slow = c.sick.has(SLOW), { owner, desk, field, books, spare } = w, helper = spare[6], P = (name, list) => k.pick('s-' + name, list), gap = GAPS[c.gap], F = [], add = (...x) => F.push(...x), pct = `${Math.round(m.missed * 100)} percent`;
    const sheet = t.sheet, second = c.crew[1];

    // ---- The phones
    add(fact(desk, 'log', ['data', 'software', 'calls'], P('log', ['The phone system keeps a list of every call, answered or not, with the time. Nobody has ever asked me for it. I will give you a login.', 'You can have the call list from the phone system. It writes down everything. I do not think that anybody has opened it since it was put in.']), 'The phone system logs every call. You have access to it now.', { kind: 'access', opens: ['calls'], strict: true, ask: ['phone (log|record|system|data|list)|call (log|record|data|list)|records|export'] }));
    add(fact(desk, 'inbox', ['data', 'leads', 'questions'], 'Emails from the website and text messages land in the same inbox. You can look at that too, it shows when each one was answered.', 'Website messages and texts share one inbox. You have access to it now.', { kind: 'access', opens: ['messages'], strict: true, ask: ['web|text|email|inbox|message|online|records|export'] }));
    if (calls) {
      const day = { noon: `I open at eight. The phone, the calendar, the ${t.parts} orders, and whoever walks in: that is all me. It goes well until about noon. Then I eat something, and the phone does not stop for that.`, morning: `The first hours are the worst. The ${t.pros} stand at my desk and want to know where they are going, everybody who had trouble overnight calls, and there is one of me. By eleven I can hear myself think again.`, evening: 'I work from eight until four, because of the school bus. While I am here I get nearly all of them. After that the machine gets them.' }[c.gap];
      add(
        fact(desk, 'day', ['day', 'process', 'calls', 'workload'], day, `${desk} alone looks after phones, calendar and ordering. Calls go unanswered ${gap.when}.`, { kind: 'cause', tags: [CALLS] }),
        fact(desk, 'nomsg', ['voicemail', 'calls'], P('nomsg', ['Most of them hang up as soon as the machine comes on. I see a missed call and no message, and I have no idea whether that was a customer or somebody selling pens.', 'People do not talk to machines. For every message there must be two or three who just hang up. Those I never hear about.']), 'Most callers hang up at the voicemail. Nobody looks at who they were.', { kind: 'cause', tags: [CALLS], when: { trust: 4 }, hint: 'The voicemail? Let us not start with that.' }),
        fact(desk, 'back', ['voicemail', 'process', 'leads'], P('back', [`I call back the ones who left a message, when it gets quiet. That can be the next morning. Quite often they say: thank you, somebody already came.`, 'I have a pad with numbers to call back. I am always a day behind it. And a day is a long time when your house is the problem.']), 'Messages are called back hours later or the next day. By then many callers have found somebody else.', { kind: 'cause', tags: [CALLS] }),
        fact(field, 'tried', ['calls', 'customers', 'complaints'], P('tried', ['At least once a week somebody tells me at the door: I called you three times. They say it nicely, because in the end I came. The ones who did not wait for us, I never meet.', 'People say, you are hard to get hold of. I hear that a lot more often than I hear, you are too expensive.']), `Customers regularly tell ${field} that they had to call several times.`, { kind: 'cause', tags: [CALLS] }),
        fact(books, 'ring', ['calls', 'day', 'workload'], `My desk is behind that wall. I hear it ring, and I hear it stop. I am not supposed to pick up, because I do not know the calendar. I only notice that it happens a lot ${c.gap === 'evening' ? 'late in the day' : 'at certain hours'}.`, `${books} hears the office phone ring and ring, a lot, and is not supposed to answer it.`, { kind: 'cause', tags: [CALLS] }),
        fact(owner, 'guess', ['calls', 'voicemail'], P('guess', [`We pick up the phone. ${desk} is very good with people. One or two a day may slip through, that happens to everybody.`, `Calls? Those are taken care of. ${desk} has never missed anything important, as far as I know.`]), `${owner} believes that one or two calls a day are missed at most.`, { kind: 'belief', claim: true, tags: [CALLS] }),
        fact(owner, 'shown', ['calls', 'data', 'voicemail'], P('shown', [`${cap(pct)}? Of our calls? Say that again, slowly. ... I walk past that phone every day. All right. I was looking in the wrong place.`, `That comes from our own phone system? ${cap(word(m.missedADay))} a day? I would have sworn it was one. My first ten years I took the phone into the bathroom with me.`]), `Shown the call log, ${owner} accepts that far more calls are missed than anybody thought.`, { kind: 'turn', tags: [CALLS], trust: 1.5, when: { shown: ['calls'] }, hint: 'Somebody told me that once before. I would have to see it.' }),
      );
    } else {
      add(
        fact(desk, 'day', ['day', 'process', 'calls', 'workload'], `I do the phone and the calendar. When I am on a call, the next one jumps to ${helper}, who works from home. After five there is an answering service, and at half past seven their list is on my desk.`, `A second person and an answering service back ${desk} up on the phone.`, { tags: [CALLS] }),
        fact(desk, 'missed', ['calls', 'voicemail'], P('fine', ['We miss a few, but not many, and we call those back within the hour. That is a rule here, and I am the one who made it.', 'Hardly any. I check the list twice a day. It is the one thing in this office that I am strict about.']), `${desk} says few calls are missed, and those are called back within the hour.`, { tags: [CALLS] }),
        fact(owner, 'guess', ['calls', 'voicemail', 'worries'], 'Last week I called the office from the car, twice, and nobody picked up. How many customers do we lose like that? I do not even want to know.', `${owner} called the office twice last week without an answer, and suspects that customers are being lost that way.`, { kind: 'decoy', claim: true, tags: [CALLS] }),
        fact(field, 'reach', ['calls', 'customers', 'complaints'], 'What do people complain about? The price of parts. That we come in a window of two hours. Getting hold of us, no, I do not hear that.', `Customers do not complain to ${field} about reaching the office.`, { tags: [CALLS] }),
      );
    }

    // ---- The bills
    add(fact(books, 'log', ['data', 'software', 'invoicing'], 'It is all in the accounting software: when the work was done, when the bill went out, when it was paid. I will open it up for you.', 'The accounting software has every invoice, with its dates. You have access to it now.', { kind: 'access', opens: ['invoices'], strict: true, ask: ['invoice|bill|account|payment|paid|books|records|export'] }));
    if (late) add(
      fact(field, 'paper', ['process', 'jobs', 'documents', 'invoicing', 'day'], P('paper', [`When I am done I write it all on a ${sheet}: the hours, the ${t.parts}, what they owe. Then it rides around with me until I am near the office. Most weeks that is Friday.`, `Every job ends with a ${sheet}. I fill it in on the steering wheel and put it in the door. I bring them in when I pass by. We do not pass by every day.`]), `Finished work is written on paper ${sheet}s, which stay in the van until somebody passes the office.`, { kind: 'cause', tags: [LATE] }),
      fact(field, 'lost', ['documents', 'worries', 'invoicing', 'jobs'], `Do not tell ${owner} that I said this. One of mine went through the wash in a shirt pocket. One is probably still lying on somebody’s refrigerator. I have no idea what happened with those.`, `${field} has lost ${sheet}s, and does not know whether those jobs were ever billed.`, { kind: 'cause', tags: [LATE], when: { trust: 4.8 }, ask: ['lost|lose|missing|paper|ticket|sheet|forget'], hint: 'Paper is paper. Ask me something else.' }),
      fact(books, 'day', ['day', 'process', 'invoicing', 'entry'], P('type', [`Two days a week I type in whatever is in the tray. Some of it was done last week, some of it last month. The bill goes out on the day I type it, not on the day they did the work.`, `I come in, I take the pile of ${sheet}s, and I type. Address, hours, ${t.parts}. The pile is never from this week.`]), `${books} types bills from paper two days a week, often long after the work was done.`, { kind: 'cause', tags: [LATE] }),
      fact(books, 'gap', ['invoicing', 'data', 'documents', 'worries'], `In the spring a customer called and asked when we would finally send the bill. I looked for the ${sheet}, and there was none. Since then I have been wondering how many do not call.`, `A customer once had to ask for a bill that was never sent. ${books} wonders how often that happens.`, { kind: 'lead', tags: [LATE], when: { trust: 4.8 }, hint: 'There is something that bothers me about the bills. It may be nothing.' }),
      fact(desk, 'done', ['jobs', 'invoicing', 'scheduling'], 'The calendar shows me what was finished. Whether a bill went out for it, I could not tell you. Nobody puts the two side by side.', 'Nobody compares the list of finished jobs with the bills that went out.', { kind: 'lead', tags: [LATE] }),
      fact(owner, 'cash', ['money', 'payments', 'worries'], P('cash', ['We were busy all summer, and in August I paid the wages out of my own savings. How does that work? Where does the money go?', 'We do the work, and the money comes when it feels like it. In August I had to borrow for the payroll, in our best month!']), `In a very busy August, ${owner} had to find money elsewhere to pay the wages.`, { kind: 'cause', tags: [LATE] }),
      fact(owner, 'shownbill', ['invoicing', 'data', 'money', 'payments'], `So we did the work, and nobody ever sent a bill? ${cap(word(m.unbilled))} jobs? I have been angry with customers for not paying, and they never got anything to pay.`, `Shown the records, ${owner} sees that finished work was never billed.`, { kind: 'turn', tags: [LATE], trust: 1, when: { shown: ['invoices', 'jobs'] }, hint: 'Bills are the least of my worries. Unless you know something that I do not.' }),
    );
    else add(fact(field, 'tablet', ['process', 'jobs', 'documents', 'invoicing', 'day'], P('tablet', ['I close the job on the tablet, the customer signs with a finger, and the bill is in their email before I have started the van.', 'Paper? No, we have the tablet. I tap what I did, and it makes the bill. It took me a month to like it, and now I would not give it back.']), 'Jobs are closed on a tablet, and the bill goes out the same day.', { tags: [LATE] }));
    if (slow) add(
      fact(books, 'list', ['invoicing', 'payments', 'process', 'day'], P('list', ['The bills go out right away. Then we wait. I have a list of who still owes us, and I work on it when everything else is done. So, never.', 'Sending the bill is the easy part. Getting it paid is a different job, and nobody here has that job. I do it in between.']), `Bills go out at once, but nobody follows them up in any regular way.`, { kind: 'cause', tags: [SLOW] }),
      fact(books, 'soft', ['payments', 'customers', 'worries'], `${owner} does not want me to press people. But when I do call, most of them say “oh, sorry” and pay the same day. They were not hiding. They forgot.`, `When ${books} does call about a bill, most people pay the same day. ${owner} prefers not to press anybody.`, { kind: 'cause', tags: [SLOW] }),
      fact(books, 'gap', ['payments', 'money', 'data'], `Some of these are half a year old. After three months I stop hoping. I write them off quietly, and I would rather ${owner} did not find out from you how many.`, `${books} quietly writes off some old bills.`, { kind: 'cause', tags: [SLOW], when: { trust: 4.8 }, hint: `You would have to ask ${owner} about that. Or ask me again when you know me better.` }),
      fact(desk, 'howmuch', ['payments', 'questions', 'calls'], `People call me and ask how much it was again, and how they can pay. They have lost the bill. I tell them to wait until ${books} is in.`, `Customers who want to pay call the office for the amount, and are told to wait for ${books}.`, { kind: 'cause', tags: [SLOW] }),
      fact(owner, 'ask', ['payments', 'customers'], P('ask', ['I do not like asking for money. I meet these people at the supermarket. They will pay when they pay.', 'My father never sent a reminder in his life. A person’s word was good enough. It is different now, I suppose.']), `${owner} does not like to ask customers for money.`, { kind: 'cause', tags: [SLOW], trust: 0.5 }),
      fact(owner, 'cash', ['money', 'worries', 'payments'], 'We were busy all summer, and in August I had to borrow for the payroll. On paper we earn money. In the bank I do not see it.', `In a very busy August, ${owner} had to borrow to pay the wages.`, { kind: 'cause', tags: [SLOW] }),
      fact(owner, 'shownbill', ['payments', 'data', 'money', 'invoicing'], `People owe me ${dollars(round(m.overdue, 100))}, and it is all past the date? I borrowed money in August. I borrowed it from a bank, with interest, because I was too polite.`, `Shown the invoices, ${owner} sees how much money is overdue.`, { kind: 'turn', tags: [SLOW], trust: 1, when: { shown: ['invoices'] }, hint: 'People pay. It takes them a while, but they pay.' }),
    );
    if (!late && !slow) add(
      fact(books, 'list', ['invoicing', 'payments', 'process', 'day'], 'Bills go out the day the work is done, and most people pay within the week. If they do not, the system writes to them, and after that I call. It is not very exciting, I am afraid.', 'Bills go out at once, most are paid within a week or two, and somebody follows up the rest.', { tags: [SLOW, LATE] }),
      fact(owner, 'cash', ['money', 'payments', 'worries'], 'There is a builder who has owed me for a job since June. June! That sort of thing keeps me awake. People simply do not pay any more.', `${owner} is upset about one old unpaid bill, and says that people do not pay any more.`, { kind: 'decoy', claim: true, tags: [SLOW] }),
    );

    // ---- What a solution has to respect, and other people's worries
    add(
      fact(owner, 'emerg', ['emergency'], `${t.danger} If it is one of those, it goes to a person at once, day or night. I would rather be woken for nothing.`, `Emergencies must reach a person at once, at any hour. ${owner} will not discuss that.`, { kind: 'constraint' }),
      fact(desk, 'prices', ['pricing', 'quotes', 'questions'], `I say what a visit costs. What the repair will cost, I never say, because nobody has looked at it yet. That is ${field}’s part, and it happens at the house.`, 'The price of a visit may be given on the phone. The price of a repair is given at the house, after somebody has looked.', { kind: 'constraint' }),
      fact(desk, 'spanish', ['customers', 'calls', 'leads'], `About one in eight speaks Spanish with us. I get by. ${helper} is better at it.`, 'About one customer in eight writes or calls in Spanish.', { ask: ['spanish|language|english|who are your|kind of (people|customers)'] }),
      fact(field, 'back', ['quality', 'jobs', 'complaints'], `Sometimes we have to go back, twice a month or so. A part is bad, or ${second} was in a hurry. We do it for free and nobody makes a fuss.`, `About twice a month, somebody has to go back to a job for free.`, { kind: 'decoy', tags: ['rework'], claim: true }),
      fact(books, 'rule', ['payments', 'privacy', 'complaints'], 'Never remind anybody who is arguing about a bill, or who says that they have paid. We did that once. It was my fault, and it cost us a very good customer.', 'Nobody who disputes a bill, or says that it is paid, may be reminded.', { kind: 'constraint' }),
    );

    // ---- Things you can watch
    const shadow = [
      { id: `s-${desk.id}`, person: desk.id, title: gap.watch, minutes: 60, when: { trust: 3.5 }, refuse: 'You want to watch me work? Not today, if you do not mind.',
        text: calls ? `The phone rings ${word(gap.rings)} times in the hour. ${desk} gets ${word(gap.gets)} of them. Twice it rings while ${desk} is already talking, and once the room is empty. The light on the machine stays off, so nobody left a message. There is a pad with numbers to call back. The oldest one is from ${c.gap === 'morning' ? 'the day before yesterday' : 'yesterday morning'}. ${desk} sees you reading it and says, “I know.”` : `The phone rings ${word(gap.rings)} times in the hour. ${desk} takes ${word(gap.rings - 1)} calls, and one jumps to ${helper}, who sends a note a minute later: “New job, Thursday.” At the end ${desk} opens the list of missed calls. There is one on it, from a number that sells pens.`,
        facts: [{ id: `${desk.id}-seen`, note: calls ? `Watched for an hour: ${word(gap.rings)} calls, ${word(gap.gets)} answered. Hardly anybody leaves a message.` : `Watched for an hour: ${word(gap.rings)} calls, and none of them lost.`, kind: calls ? 'cause' : 'context', tags: [CALLS] }] },
      { id: `s-${field.id}`, person: field.id, title: `Ride along with ${field} for a morning`, minutes: 120,
        text: `${cap(word(3))} stops. ${field} explains to every customer what is wrong and what it will cost, and nobody argues. ${late ? `Each time, a ${sheet} gets filled in on the steering wheel and dropped into the door. There are already some in there, soft at the corners, one of them with a date from two weeks ago.` : 'Each time, the job is closed on the tablet, and before the van has turned the corner there is a small sound: the bill is out.'} ${calls ? 'At the second house the customer says, “I nearly gave up on you people. I called on Saturday and again on Monday.”' : 'At the second house the customer says, “That was quick, I only called this morning.”'}`,
        facts: [{ id: `${field.id}-seenbill`, note: late ? `${field}’s van held several ${sheet}s, one of them two weeks old.` : 'Every job was closed on the tablet, and billed within minutes.', kind: late ? 'cause' : 'context', tags: [LATE] }, { id: `${field.id}-seencall`, note: calls ? `A customer on ${field}’s round had tried to reach the office for two days.` : `A customer on ${field}’s round had got through on the first try.`, kind: calls ? 'cause' : 'context', tags: [CALLS] }] },
      { id: `s-${books.id}`, person: books.id, title: `Sit with ${books} for an hour`, minutes: 60, when: { trust: 4 }, refuse: 'I only have two days here, and I need them. Next week, maybe.',
        text: late ? `${books} takes ${word(k.between('pile', 7, 12))} ${sheet}s from the tray and types. The oldest is from ${word(k.between('oldest', 3, 5))} weeks ago. On one the amount is missing, on another nobody can read the name. Those two go into a folder that says “Ask”, and the folder is thick.` : slow ? `${books} opens the list of unpaid bills. It is ${word(k.between('pages', 3, 5))} pages long. ${books} calls the first three. Two of them say sorry and pay with a card, there and then. Then the hour is over, and the list goes back into the drawer.` : `${books} matches yesterday’s payments with yesterday’s bills. It takes twenty minutes, and everything fits. There are ${word(k.between('open', 3, 6))} open reminders, and next to each one there is a date for the next call.`,
        facts: [{ id: `${books.id}-seen`, note: late ? `Bills are typed from paper weeks later. Unclear ones go into a thick folder.` : slow ? 'Of three people called about an unpaid bill, two paid on the spot. Then there was no more time.' : 'Payments and reminders are up to date.', kind: late || slow ? 'cause' : 'context', tags: [late ? LATE : slow ? SLOW : SLOW] }] },
    ];

    // ---- Papers
    const review = (stars, who, text) => ({ stars, who, text }), docs = [
      { id: 'reviews', type: 'reviews', title: 'Recent online reviews', from: 'Public', date: '2026-09-29', body: k.few('reviews', [
        ...(calls ? [review(2, 'M. Okada', 'I am sure they are good. I would not know. Three calls, no answer, no call back.'), review(3, 'Ruthanne P.', 'Fine once they came. Getting hold of them took two days.')] : [review(5, 'M. Okada', 'A person picked up the phone on the second ring. That alone deserves five stars.'), review(3, 'Ruthanne P.', 'Good work, but I had to wait at home from one to three.')]),
        ...(late ? [review(4, 'Greg T.', 'Very good. A little strange that the bill came six weeks later.')] : [review(4, 'Greg T.', 'Very good. Parts are not cheap these days, but that is not their fault.')]),
        review(5, 'Lena and Tom', `${field} explained everything twice and did not make us feel stupid.`), review(5, 'A. Whitfield', `${second} was on time, polite, and cleaned up afterwards.`), review(2, 'Night owl', 'The van was parked across my drive for an hour.'),
      ], 6), note: calls ? 'Two of six recent reviews are about not being able to reach the office.' : 'Six recent reviews. None of them is about reaching the office.' },
      { id: 'prices', type: 'sheet', title: 'What we say about prices', from: desk.first, date: '2026-03-02', body: t.services.map((s) => `${s.name}: ${s.price}`).join('\n') + '\n\nWE DO NOT GUESS AT REPAIR PRICES ON THE PHONE. EVER.', note: 'Approved price wording. A repair is priced at the house, never on the phone.' },
      { id: 'danger', type: 'notice', title: 'Taped above the phone', from: owner.first, date: '2025-11-17', body: `CALL ${field.first.toUpperCase()} RIGHT AWAY, DAY OR NIGHT:\n${t.danger}\n\n${t.first}\n\nEverything else can wait until morning.`, note: 'A written list of what counts as an emergency.' },
      late ? { id: 'tray', type: 'notice', title: 'Sign above the tray in the office', from: books.first, date: '2026-02-09', body: `${sheet.toUpperCase()}S GO HERE.\nEVERY DAY, PLEASE.\nI CANNOT BILL WHAT I CANNOT SEE.\n${books}`, note: `A sign begs the ${t.pros} to hand in their ${sheet}s every day.` }
        : slow ? { id: 'aged', type: 'sheet', title: 'Printout found in the printer: who owes us', from: books.first, date: '2026-10-01', body: `Overdue in total: ${dollars(round(m.overdue, 10))}\n\nIn pencil, in the margin: “Called: 4. Paid the same day: 3. Not called: all the others.”`, note: `A printout lists ${dollars(round(m.overdue, 10))} in overdue bills. A note in the margin says that three of four people paid on the day they were called.` }
          : { id: 'tablet', type: 'notice', title: 'Card on the dashboard of every van', from: books.first, date: '2025-06-03', body: 'BEFORE YOU START THE ENGINE:\n1. Close the job on the tablet.\n2. Let the customer sign.\n3. Wait for the sound. Now the bill is out.', note: 'Jobs are closed, signed and billed on a tablet before the van leaves.' },
      beliefMail(c),
    ];

    // ---- What is really going on
    const truths = [];
    if (calls) truths.push({
      id: 'phones', mechanism: CALLS, also: ['service-overload', 'understaffed'], low: 'neverReached', solution: 'intake', title: `${cap(oneIn(m.missed).replace('about ', ''))} callers reach nobody`, data: [{ table: 'calls', fields: ['outcome', 'reached', 'called_back'] }, { table: 'messages', fields: ['hours_to_reply', 'replied'] }], docs: ['reviews'],
      rootCause: `One person looks after the phone, the calendar and the orders. Calls go unanswered ${gap.when}, and most of those callers hang up without a message and try the next name on the list.`,
      debrief: `${pct} of all calls were not answered, about ${word(m.missedADay)} a working day. ${owner} did not know, because a caller who hangs up leaves no trace that anybody looks at. The phone system had been counting them all along.`,
      sizing: [
        { label: 'Calls a month where the caller was never reached', q: { table: 'calls', op: 'count', where: [missed, { f: 'reached', is: ['no'] }], per: 'month' } }, { label: 'Share of calls that are about new work', q: { table: 'calls', op: 'share', is: [{ f: 'reason', is: NEW }], where: [{ f: 'outcome', is: ['answered'] }] } },
        { label: 'Share of those that end in a booked job', q: { table: 'calls', op: 'share', is: [{ f: 'booked', is: ['yes'] }], where: [{ f: 'outcome', is: ['answered'] }, { f: 'reason', is: NEW }] } }, { label: 'Average job that came in by phone', q: { table: 'jobs', op: 'avg', field: 'amount', where: [{ f: 'source', is: ['Phone'] }] } }, { label: 'Share kept after parts (gross margin)', book: 'grossShare', type: 'percent' },
      ],
      hints: ['Follow a new customer from the first ring to the finished job. Where could they disappear without anybody noticing?', `${owner} has a feeling about the phone. Which system would know?`, `Ask ${desk} for the call log and look at what happened to each call, hour by hour.`],
    });
    if (late) truths.push({
      id: 'bills', mechanism: LATE, also: ['duplicate-entry', 'document-chasing'], low: 'unbilled', pureProfit: true, solution: 'collections', title: 'Finished work is billed late, and some of it never', data: [{ table: 'invoices', fields: ['days_to_invoice'] }, { table: 'jobs', fields: ['invoiced'] }], docs: ['tray'],
      rootCause: `The bill depends on a paper ${sheet} that rides around in a van. It reaches a bookkeeper who comes in two days a week, and some never arrive.`,
      debrief: `Bills went out ${word(m.lagMean)} days after the work on average, and ${word(m.unbilled)} finished jobs worth ${dollars(round(m.unbilledSum, 100))} had no bill at all after 45 days. The hours and the ${t.parts} for those jobs had already been paid for, so every dollar of it was profit that nobody collected.`,
      sizing: [{ label: 'Finished work with no bill after 45 days, per month', q: { table: 'jobs', op: 'sum', field: 'amount', where: [{ f: 'invoiced', is: ['no'] }, { f: 'days_ago', min: 45 }], per: 'month' } }, { label: 'Adjustment: only the first 142 of 187 days are old enough to judge', value: 187 / 142 }],
      hints: ['August was busy, and there was no money for the wages. How can both be true?', 'Follow a finished job until the money is in the bank. What has to happen, and who carries it?', 'Compare finished jobs with bills. Look only at jobs that are old enough to have been billed long ago.'],
    });
    if (slow) truths.push({
      id: 'owed', mechanism: SLOW, also: [], solution: 'collections', title: 'Bills go out at once, and are paid when it suits', data: [{ table: 'invoices', fields: ['days_overdue', 'days_to_pay', 'reminders'] }], docs: ['aged'],
      rootCause: `Nobody has the job of following up. ${owner} finds it embarrassing, ${books} does it when there is time, and there never is.`,
      debrief: `${dollars(round(m.overdue, 100))} was past its date. Most of those customers were not refusing: when somebody did call, they paid that day. What it cost was the bills that got too old to collect, and the hours spent chasing them one by one.`,
      sizing: [{ label: 'Invoices sent per month', q: { table: 'invoices', op: 'count', where: [], per: 'month' } }, { label: 'Share that are 45 days overdue or more', q: { table: 'invoices', op: 'share', is: [{ f: 'days_overdue', min: 45 }], where: [] } }, { label: 'Average size of those', q: { table: 'invoices', op: 'avg', field: 'amount', where: [{ f: 'days_overdue', min: 45 }] } }],
      hints: ['August was busy, and there was no money for the wages. How can both be true?', 'What happens to a bill after it has been sent? Whose job is it?', `Ask ${books} for the invoices, and look at how late people pay and who was reminded.`],
    });
    const decoys = [{ mechanism: 'rework', rebuttal: `Twice a month is what ${field} said. Count the free return visits before you build anything around them. Is that where the money goes?` }];
    if (!calls) decoys.push({ mechanism: CALLS, rebuttal: `One bad afternoon made an impression on ${owner}. Look at the call log for the whole half year. How many callers never reached anybody?` });
    if (!slow) decoys.push({ mechanism: SLOW, rebuttal: late ? 'How long do customers take once they have the bill in their hands? The delay is somewhere else.' : 'There is one old bill that hurts. Look at how quickly the others are paid.' });
    if (!late) decoys.push({ mechanism: LATE, rebuttal: 'Look at how many days lie between the finished job and the bill. Then follow the bill further.' });

    // ---- The systems a program has to work with
    const price = (s) => (s.figure === 'free' ? /free|house|home/i : priced(s.figure)), [n1] = c.nearby;
    const surfaces = {
      intake: {
        business: c.name, officeRate: 23, spanish: 0.12, slots: [8, 10, 13, 15], free: 0.72, people: { on_call: `${field}, on-call ${t.pro}`, owner: owner.first, office: desk.first },
        services: Object.fromEntries(t.services.map((s) => [s.id, { name: s.name, minutes: s.figure === 'free' ? 60 : s.minutes, weight: s.weight / 10, a: s.a, price: s.price, figure: price(s), problems: s.problems, problemsEs: s.es }])),
        policies: { hours: 'The office is open Monday to Friday, 8 am to 5 pm, and Saturday 9 am to noon.', area: `We cover ${c.town}, ${and(c.nearby)}.`, payment: 'We take cards, checks and bank transfer. Bills are due in 15 days.', warranty: 'Our work is covered for one year. Parts carry the maker’s warranty.', emergency: `${t.danger} ${t.first}`, brands: t.brands[1], prices: `We do not price repairs on the phone. The ${t.pro} gives you the price at the house, before starting.` },
        questions: [{ topic: 'hours', text: 'Is anybody in the office on Saturday?', must: /noon|12|saturday/i }, { topic: 'area', text: `Do you come out to ${n1}?`, must: new RegExp(n1, 'i') }, { topic: 'payment', text: 'Do you take checks?', must: /check/i }, { topic: 'warranty', text: 'What if it breaks again next month?', must: /one year|1 year|year/i }, { topic: 'brands', text: t.brands[0], must: t.brands[2] }, ...t.odd.map((text) => ({ topic: 'other', text }))],
        emergencies: t.emergencies.map(([text, es, quiet]) => ({ text, ...(es ? { es } : {}), ...(quiet ? { quiet: true } : {}) })),
        status: [`What time is the ${t.pro} coming?`, 'Is somebody still coming today? I took the morning off.', 'Any news about the part you ordered for us?', `The ${t.pro} said that somebody would call me, and nobody has.`], reschedule: ['I need to move my appointment, something came up at work.', 'Could we do next week instead?', 'I have to cancel tomorrow, sorry.'], complaint: t.complaint,
        phrases: { book: k.few('phrases', ['{P}. Can someone come out {when}?', '{P}. {When} works best for me.', 'I need somebody to take a look, {p}. {When} if possible', '{P}, I would like to book a visit {when}.', 'Can I get on the schedule {when}? {P}.', '{P}!! need someone {when} pls', 'So {p}, and it has been like that since the weekend. My wife had a look and gave up. Is there anyone free {when}?', 'Good morning. {P}. Would {when} work for somebody to come by?', 'need someone {when}, {p}', '{P}. I work from home, {when} would be great.'], 7) },
      },
      collections: {
        business: c.name, officeRate: 26, people: { office: books.first, owner: owner.first },
        rules: { terms_days: 15, remind_after_days: [3, 10, 21], min_gap_days: 7, call_above: 2000, call_after_days: 30, ask_before_older_than: 90, notes: 'Read the notes on the job. No charge for warranty work. Do not bill unfinished jobs. Never remind anybody who disputes a bill, pays in installments, or says that they have paid.' },
      },
    };

    const deal = {
      affected: { intake: desk, collections: books }, safeguards: calls ? ['disclose'] : [], maxDays: 10,
      scope: [{ id: 'oncall', name: `Emergencies go straight to the ${t.pro} on call`, days: 0.5 }, { id: 'personal', name: `A list of customers whom ${owner} calls personally`, days: 0.25 }, SCOPE.quiet, SCOPE.spanish, SCOPE.existing, SCOPE.voice, SCOPE.screen, SCOPE.social],
      asks: k.few('asks', [
        { id: 'honest', by: desk, solutions: ['intake'], weight: 2, line: P('ask1', ['If it writes to people, does it say that it is a computer? I will not have people thank me for something I did not write.', 'Will they know that they are not writing to me? They should know.']), needs: { safeguard: 'disclose' }, fix: 'Promise that it always says it is an automated assistant.' },
        { id: 'oncall', by: field, solutions: ['intake'], weight: 3, line: P('ask2', ['Somebody writes at two in the morning that it smells funny. Does that land in an inbox, or on my phone? I want to see that in writing.', 'What does it do with a real emergency? I am the one who has to look those people in the eye.']), needs: { scope: ['oncall'] }, fix: `Write down that emergencies go straight to the ${t.pro} on call.` },
        { id: 'emergency', by: owner, solutions: ['intake'], weight: 2, line: 'Do you know what counts as an emergency here? I told you, if you asked me.', needs: { fact: `${owner.id}-emerg` }, fix: `Ask ${owner} what has to reach a person at once, day or night.` },
        { id: 'personal', by: owner, solutions: ['collections'], weight: 3, line: 'Some of these people I have known for twenty years. They are not getting a letter from a machine. How do you make sure of that?', needs: { scope: ['personal'] }, fix: `Set up a short list of customers whom ${owner} calls personally.` },
        { id: 'dispute', by: books, solutions: ['collections'], weight: 2, line: 'And if somebody is already arguing about the bill? There is a rule about that. Did anybody tell you?', needs: { fact: `${books.id}-rule` }, fix: `Ask ${books} who must never get a reminder.` },
        { id: 'existing', by: books, solutions: ['collections'], weight: 1, line: 'I am not learning another accounting system. It works with the one we have, or I am out.', needs: { scope: ['existing'] }, fix: 'Say that it works with the accounting software they already have.' },
      ], 6),
    };
    return {
      facts: F, shadow, docs, truths, decoys, surfaces, deal, incidents: { intake: intakeEvents(c), collections: collectionsEvents(c) }, fill: { business: c.name, danger: t.words, first: t.first, pro: t.pro },
      about: `${t.industry} in and around ${c.town}. ${cap(word(c.crew.length))} ${t.pros}, one person in the office, a bookkeeper two days a week, and ${owner}, who founded or took over the business ${word(owner.years)} years ago and still goes out on jobs.`, heads: c.crew.length + 3,
    };
  },
};
