// Learners: this folder describes how invented clients are put together. Reading on would spoil them for you.
//
// Businesses that make something every morning: some for the counter, some for other businesses.
// How much they make, and how orders are written down, each exist in a healthy and in a troubled version.
import { KITCHEN, PATTERN, BUYERS } from './trades-kitchen.js';
import { result, sensible, sheetToday } from '../processes/production.js';
import { eachDay, dow, DAYS } from '../dates.js';
import { fact, say as word, cap, and, dollars, oneIn, round } from './kit.js';
import { SCOPE, beliefMail } from './common.js';
import { forecastEvents, ordersEvents } from './events.js';

const OVER = 'overproduction', WRONG = 'order-errors', PROBLEM = [{ f: 'problem', empty: false }];
const plural = (x) => (/s$/.test(x) ? x : x + 's');

export const kitchen = {
  id: 'kitchen', trades: KITCHEN, crewLead: 'maker',
  roles: (t) => [
    { id: 'owner', role: 'Owner', years: [4, 22], patience: 40, trust: 4 }, { id: 'maker', role: t.makerRole, years: [2, 16], patience: 34, trust: 4.2 },
    { id: 'counter', role: 'Runs the counter', years: [1, 9], patience: 38, trust: 4.6 }, { id: 'sales', role: `Orders and deliveries for ${t.buyers}`, years: [2, 11], patience: 38, trust: 4.4 },
  ],
  variants: [{ sick: [OVER], weight: 3 }, { sick: [WRONG], weight: 3 }, { sick: [OVER, WRONG], weight: 3 }],
  beliefs: () => ['leads', 'costs', 'screen', 'stars', 'hands'], doubters: ['counter', 'sales'], trusted: ['maker', 'sales'],
  rebutLeads: (c) => (c.sick.has(OVER) ? 'Look at what is left in the evening, and at what is gone before noon. Is it the customers who are missing?' : 'More customers would mean more of what is going wrong now. Look at the people who already buy, and at what happens to their orders.'),

  params(c) {
    const { k, t, w } = c, over = c.sick.has(OVER), wrong = c.sick.has(WRONG), closed = t.closed ?? [1], size = k.near('volume', 1.05, 0.14);
    const ratio = k.few('ratio', [1.05, 1.02, 1.32, 1.14, 1.72, 1.44, 0.86, 1.9], 8);
    const items = t.items.map((x, i) => {
      const week = PATTERN[x.pattern].map((f, d) => (closed.includes(d) ? 0 : f)), mean = Math.max(4, Math.round(x.mean * size)), step = mean > 40 ? 6 : mean > 14 ? 2 : 1, flat = Math.max(1, Math.round(mean * ratio[i % 8] / step) * step);
      return { id: x.id.toLowerCase(), name: x.name, price: x.price, cost: x.cost, mean, week, sheet: week.map((f, d) => (closed.includes(d) ? 0 : over ? (d === 6 && i % 3 === 0 ? Math.round(flat * 1.2 / step) * step : flat) : Math.round(mean * f * 1.05))) };
    });
    const names = k.few('events', ['Art walk', 'Street fair', 'Farmers market', 'Parade', 'Book festival', 'Half marathon', 'Open studios'], 7), saturdays = ['2026-05-09', '2026-06-06', '2026-07-11', '2026-08-01', '2026-09-05', '2026-09-19', '2026-10-10'];
    const production = {
      closed, season: { 4: 0.97, 5: 1, 6: 1.02, 7: 0.98, 8: 0.97, 9: 1.02, 10: 1.04 }, noise: 0.15, open: 6.5, close: 15, items, planned: !over, revenueLine: 'Counter sales', costLine: t.costLine, tableTitle: 'Daily sheet: made, sold, left over', system: over ? 'Clipboard, typed up once a week' : 'Kitchen app',
      events: [...saturdays.map((date, i) => ({ date, name: names[i], factor: k.near('ev' + i, 1.42, 0.05) })), { date: '2026-05-10', name: 'Mother’s Day', factor: 1.5 }, { date: '2026-07-04', name: 'Independence Day', factor: 0.55 }, { date: '2026-08-13', name: 'Road closed for repairs', factor: 0.6 }, { date: '2026-10-22', name: 'Water main repair, street closed', factor: 0.6 }, { date: '2026-10-31', name: 'Halloween on the block', factor: 1.42 }].sort((a, b) => (a.date < b.date ? -1 : 1)),
    };
    // Deliveries to other businesses, sized so that they bring in about two thirds of what the counter does.
    const buyers = k.few('buyers', BUYERS, 12), days = [0, 1, 2, 3, 4, 5, 6].filter((d) => !closed.includes(d)), counterWeek = items.reduce((s, x) => s + x.mean * x.price * x.week.reduce((a, b) => a + b, 0), 0);
    const plan = buyers.map(([name, contact, channel, messy], i) => ({ id: 'A' + (i + 1), name, contact, channel, messy, days: k.few('days' + i, days, k.between('nd' + i, 2, 5)).sort(), picks: k.few('basket' + i, t.whole, k.between('nb' + i, 2, 3)).map((x, j) => ({ x, n: x.lots * k.between(`q${i}-${j}`, 1, 4) })) }));
    const scale = (0.66 * counterWeek) / plan.reduce((s, a) => s + a.days.length * a.picks.reduce((q, y) => q + y.n * y.x.price, 0), 0);
    c.accounts = plan.map(({ picks, ...a }) => ({ ...a, basket: Object.fromEntries(picks.map(({ x, n }) => { const step = x.lots >= 12 ? 6 : 1; return [x.id, Math.max(step, Math.round(n * scale / step) * step)]; })) }));
    const orders = {
      items: t.whole.map(({ lots, ...x }) => x), revenueLine: 'Deliveries to businesses', costLine: t.costLine, system: wrong ? 'Order book (spreadsheet)' : 'Order form and order book', accounts: c.accounts,
      errorRate: wrong ? { text: k.between('e1', 0.15, 0.2, 0.01), email: 0.1, phone: k.between('e2', 0.18, 0.24, 0.01), form: 0.02 } : { text: 0.008, email: 0.006, phone: 0.01, form: 0.004 }, problems: { 'Wrong quantity': 5, 'Wrong item': 3, 'Missing item': 3, 'Wrong day': 1.5 }, credit: 0.5, redelivery: 38,
      enteredBy: [{ name: w.sales.first, weight: 7 }, { name: w.owner.first, weight: 2 }, { name: w.counter.first, weight: 1 }], minutesPerOrder: wrong ? 6 : 1, rate: 20,
    };
    return {
      processes: { production, orders }, tables_open: ['pnl'],
      systems: [{ name: 'Daily sheet', what: `Says how much to ${t.make} in the morning.`, who: w.maker.first }, { name: 'Register', what: 'Counter sales.', who: w.counter.first }, { name: 'Order book', what: 'Orders from other businesses: who, what, for when.', who: w.sales.first }, { name: 'Accounting software', what: 'The books, once a month.', who: w.owner.first }],
      payroll: (n) => [{ role: 'Owner', monthly: 4400 }, { role: t.makerRole, monthly: 4500 }, { role: cap(t.makers), monthly: 3300, count: n - 1 }, { role: 'Orders and deliveries', monthly: 3500 }, { role: 'Counter', monthly: 2500, count: 2 }],
      hands: [2, 7], opex: [['Rent and utilities', 0.46, 0.05], ['Van and fuel', 0.12, 0.1], ['Insurance', 0.07, 0], ['Card fees', 0.1, 0.08], ['Marketing', 0.05, 0.1], ['Repairs and equipment', 0.09, 0.4], ['Software and phones', 0.04, 0.02], ['Other', 0.07, 0.3]],
    };
  },

  measure(c, world) {
    const rows = world.tables.bake_sheet.rows, orders = world.tables.orders.rows, p = c.p.processes.production, cost = Object.fromEntries(p.items.map((x) => [x.name, x.cost])), sum = (list, f) => list.reduce((s, x) => s + f(x), 0), months = world.monthsLong, days = new Set(rows.map((r) => r.date)).size;
    let waste = 0, best = 0, missed = 0, missedBest = 0; const by = {};
    for (const date of eachDay(world.start, world.today)) if (!p.closed.includes(dow(date))) for (const x of p.items) {
      const a = result(world, p, x, date, p.planned ? sensible(world, p, x, date) : sheetToday(x, date)), b = result(world, p, x, date, sensible(world, p, x, date));
      waste += a.left * x.cost; best += b.left * x.cost; missed += (a.want - a.sold) * (x.price - x.cost); missedBest += (b.want - b.sold) * (x.price - x.cost);
      const y = (by[x.name] ??= { name: x.name, left: 0, made: 0, early: 0 }); y.left += a.left; y.made += a.made; if (a.soldOut && a.soldOut < '12:00') y.early++;
    }
    const all = Object.values(by), most = [...all].sort((a, b) => b.left / b.made - a.left / a.made)[0], first = [...all].sort((a, b) => b.early - a.early)[0], left = sum(rows, (r) => r.left_over), bad = orders.filter((r) => r.problem), share = (list, f) => list.filter(f).length / Math.max(1, list.length);
    return {
      leftDay: round(left / days, 5), leftShare: left / sum(rows, (r) => r.made), most: most.name, mostShare: most.left / most.made, first: first.name, firstDays: first.early, unit: left ? Math.max(0.1, Math.round(sum(rows, (r) => r.left_over * cost[r.item]) / left * 20) / 20) : 1, avoid: waste > best ? (waste - best) / waste : 0, extra: waste > best ? 1 + (missed - missedBest) / (waste - best) : 1, wasteMonth: waste / months,
      bad: share(orders, (r) => r.problem), badWeek: Math.max(1, Math.round(bad.length / 187 * 7)), badPhone: share(orders.filter((r) => r.channel === 'Phone' || r.channel === 'Text'), (r) => r.problem), badForm: share(orders.filter((r) => r.channel === 'Order form'), (r) => r.problem), credit: bad.length ? sum(bad, (r) => r.credit) / bad.length : 0, creditMonth: sum(bad, (r) => r.credit) / months, trips: Math.round(bad.filter((r) => r.redelivered === 'yes').length / months), again: share(bad, (r) => r.redelivered === 'yes'),
    };
  },

  story(c, world, m) {
    const { k, t, w } = c, over = c.sick.has(OVER), wrong = c.sick.has(WRONG), { owner, maker, counter, sales, spare } = w, F = [], add = (...x) => F.push(...x), P = (name, list) => k.pick('c-' + name, list), [a1, a2, a3] = c.accounts, p = c.p.processes.production, best = p.items[0], slowDay = DAYS[(t.closed ?? [1])[0] === 0 ? 1 : 2], most = m.most.toLowerCase(), first = m.first.toLowerCase();

    // ---- How much to make
    add(fact(counter, 'log', ['data', 'production', 'waste', 'software'], over ? 'I count what is left every night and write it down. Made, sold, left over, and when we ran out. It gets typed up on Mondays. I do not think that anybody reads it.' : 'What we made, what we sold, what was left: it is all in the kitchen app. I will give you a login.', 'What was made, sold and left over is recorded every day. You have access to it now.', { kind: 'access', opens: ['bake_sheet'], ask: ['left|sheet|record|numbers|count|sales|throw|waste|data|export|reports'] }));
    if (over) add(
      fact(maker, 'sheet', ['production', 'process', 'day', 'documents'], P('sheet', [`I ${t.make} what the sheet says. The sheet is from last year. On a wet ${slowDay} it says the same as on a sunny Saturday.`, `There is a clipboard with the amounts, and it hangs there, on that nail. ${owner} wrote it. When? Before the summer. Before last summer, I mean.`]), `The amounts come from a fixed sheet that is about a year old and hardly knows one day from another.`, { kind: 'cause', tags: [OVER] }),
      fact(maker, 'knows', ['production', 'waste', 'worries'], P('knows', [`On a ${slowDay} I would ${t.make} half of the ${plural(most)}. I can see it in my sleep. But nobody asked me, and it is not my sheet.`, `I could tell you in the evening what we will need, near enough. Rain, no rain, is there something going on in the street. Nobody has ever asked.`]), `${maker} knows from experience which days need less, and has never been asked.`, { kind: 'cause', tags: [OVER], when: { trust: 4.6 }, hint: 'I have my own ideas about the sheet. But it is not my sheet.' }),
      fact(counter, 'left', ['waste', 'day', 'production'], P('left', [`At closing I pack up what is left. Two bags on a good day. On a bad one, I need a second pair of hands. Some of it goes to the shelter, and the rest goes where you think it goes.`, `Every night there is a ${t.thing} of something that nobody wanted. I stand there with it, and I do the sum in my head, and then I stop doing the sum.`]), 'A lot is left over at closing, every day. Some goes to a shelter, the rest is thrown away.', { kind: 'cause', tags: [OVER] }),
      fact(counter, 'gone', ['production', 'customers', 'complaints', 'waste'], `And then on a Saturday the ${first} is gone before noon, and I spend the rest of the day saying sorry. Too much of one thing, too little of another. It is never both right.`, `Favorites run out before noon on busy days, while other things are left over.`, { kind: 'cause', tags: [OVER] }),
      fact(owner, 'full', ['production', 'waste', 'customers'], P('full', ['An empty shelf looks sad. People buy from a full one. If something is left in the evening, that is part of the trade.', `A little is always left over. If nothing is left, you did not make enough. That is how I learned it.`]), `${owner} believes that full shelves sell, and that leftovers are part of the trade.`, { kind: 'belief', claim: true, tags: [OVER] }),
      fact(owner, 'shown', ['production', 'waste', 'data', 'money'], P('shown', [`${m.leftDay} pieces? Every day? ... I saw the bags. I never counted the bags. That is ${dollars(round(m.wasteMonth, 100))} a month, in bags.`, `So we throw away ${oneIn(m.leftShare)} of what we ${t.make}, and on Saturdays we send people home without. I wrote that sheet myself. Do not say anything.`]), `Shown the daily counts, ${owner} accepts that the sheet is wrong in both directions.`, { kind: 'turn', tags: [OVER], trust: 1.5, when: { shown: ['bake_sheet'] }, hint: 'A few leftovers. That is normal.' }),
    );
    else add(
      fact(maker, 'sheet', ['production', 'process', 'day', 'documents'], `Every evening ${counter} and I look at tomorrow: which day it is, the weather, what is going on in the street. Then we write down the amounts. I argue. Sometimes I win.`, `${maker} and ${counter} plan the next day together every evening.`, { tags: [OVER] }),
      fact(counter, 'left', ['waste', 'day', 'production'], 'What is left over? One bag, maybe. I take the best of it home, and my neighbors love me.', 'Little is left over at closing.', { tags: [OVER] }),
      fact(owner, 'full', ['production', 'waste', 'worries', 'money'], `Last week I saw a whole ${t.thing} go into the trash. A whole ${t.thing}! That is my rent, I said. Nobody laughed.`, `${owner} saw a whole ${t.thing} thrown away last week, and thinks that a lot of money is lost like that.`, { kind: 'decoy', claim: true, tags: [OVER] }),
    );

    // ---- How orders arrive
    add(fact(sales, 'log', ['data', 'software', 'entry', 'complaints'], wrong ? 'It is all in the order book. Who ordered, how it came in, what was wrong with it, what we gave back. I write that down because I want to be able to look people in the eye.' : 'The order book has everything. Who, what, when, and whether there was a problem. Look at whatever you like.', 'The order book lists every order, how it came in, and what went wrong. You have access to it now.', { kind: 'access', opens: ['orders'], strict: true, ask: ['order|record|book|data|export|deliver'] }));
    if (wrong) add(
      fact(sales, 'day', ['day', 'process', 'entry', 'ordering', 'workload'], P('day', [`They text, they call, they leave a voicemail from a noisy kitchen. I type it all into the order book by hand. Between four and six it is one after the other, and I am also packing the van.`, `${a1.contact} texts. ${a2.contact} sends an email with last week’s email underneath. ${a3.contact} calls while driving. All of it ends up here, in my head first, and then in the book.`]), `Orders arrive by text, phone, email and form, and ${sales} types them in by hand between other things.`, { kind: 'cause', tags: [WRONG] }),
      fact(sales, 'wrong', ['quality', 'complaints', 'worries', 'ordering'], P('wrong', ['Something is wrong nearly every day. A number I misheard, a day I mixed up. I fix it, I give them money back, I drive over. I do not always mention it in here.', 'I make mistakes. I lie awake over some of them. I give a credit, I bring the right thing, and then it happens again somewhere else.']), `Orders go wrong nearly every day. ${sales} quietly fixes them with credits and second trips.`, { kind: 'cause', tags: [WRONG], when: { trust: 4.6 }, hint: 'It happens, now and then. I take care of it.' }),
      fact(maker, 'slip', ['ordering', 'process', 'quality', 'production'], `The slip says twelve. Did they want twelve, or twelve dozen? I look at who it is for, and I guess. I am good at guessing. Not perfect.`, `${maker} often has to guess what an order slip means.`, { kind: 'cause', tags: [WRONG] }),
      fact(counter, 'drive', ['ordering', 'workload', 'complaints', 'day'], `When something was wrong, somebody has to take the right one over. That is often me. So ${sales} covers the counter, and then nobody takes the orders.`, `${counter} often leaves the counter for a second delivery because an order was wrong.`, { kind: 'cause', tags: [WRONG] }),
      fact(owner, 'guess', ['ordering', 'customers', 'complaints'], `Restaurants, hotels, they change their minds and then it was our fault. It is part of the business. It cannot be more than one or two a week.`, `${owner} thinks that one or two orders a week go wrong, mostly because customers change their minds.`, { kind: 'belief', claim: true, tags: [WRONG] }),
      fact(owner, 'shownorders', ['ordering', 'data', 'money', 'complaints'], P('shownorders', [`${cap(word(m.badWeek))} a week? And ${dollars(round(m.creditMonth, 100))} a month in credits? ${sales} never told me. Why did ${sales} never tell me?`, `${cap(oneIn(m.bad))}. I have been telling everybody that we are the reliable ones.`]), `Shown the order book, ${owner} sees how often orders go wrong and what it costs.`, { kind: 'turn', tags: [WRONG], trust: 1, when: { shown: ['orders'] }, hint: 'Now and then something is wrong. Name me one place where that does not happen.' }),
    );
    else add(
      fact(sales, 'day', ['day', 'process', 'entry', 'ordering', 'workload'], `However an order comes in, the customer gets it read back in a message, and answers yes. Then it goes into the book. We started that two years ago, after a very bad week, and it has been quiet since.`, 'Every order is read back to the customer and confirmed before it is entered.', { tags: [WRONG] }),
      fact(maker, 'slip', ['ordering', 'process', 'quality'], 'The slips? They are fine. It says what they want and when. I wish my own handwriting were like that.', `${maker} has no trouble with the order slips.`, { tags: [WRONG] }),
      fact(owner, 'guess', ['ordering', 'customers', 'complaints', 'worries'], `${a1.contact} from ${a1.name} called me at home. On a Sunday! Half of the order was wrong. If that is what they are all going through, I want to know about it.`, `One customer, ${a1.name}, called ${owner} at home about a wrong order.`, { kind: 'decoy', claim: true, tags: [WRONG] }),
    );

    // ---- Rules and worries
    add(
      fact(sales, 'texting', ['customers', 'ordering', 'software'], `They order the way they like to order. If ${a3.contact} has to download something, ${a3.contact} is gone. We had a portal once. Two people used it, and one of them was me.`, 'Customers must be able to go on ordering the way they do now. An ordering portal failed before.', { kind: 'constraint' }),
      fact(maker, 'last', ['production', 'decision', 'quality'], 'A machine can suggest. I am the one who stands there at the end of it. If something looks wrong to me, I change it. That has to stay like that.', `${maker} must have the last word on what is made.`, { kind: 'constraint' }),
      fact(sales, 'allergy', ['privacy', 'quality', 'questions', 'customers'], `If somebody asks ${t.risk.ask.replace('whether', 'whether')}, you do not guess. You go and ask ${maker}. That is the one rule nobody breaks.`, `Questions about safety and ingredients are never answered by guessing. ${maker} answers them.`, { kind: 'constraint' }),
      fact(counter, 'spanish', ['customers', 'staff', 'training'], `Half of the people in ${t.room} read Spanish more easily than English. Whatever hangs on that wall should be in both.`, `Half of the people in ${t.room} read Spanish more easily than English.`, { kind: 'constraint', ask: ['spanish|language|english|who works|new people|train'] }),
      fact(counter, 'line', ['customers', 'workload', 'staff'], 'On Saturdays the line goes out of the door. People leave. Not many, but I see them.', 'On Saturdays some people leave because of the line.', { kind: 'decoy', claim: true, tags: ['understaffed'] }),
    );

    const shadow = [
      { id: `s-${maker.id}`, person: maker.id, title: `Be there when ${maker} starts, at ${t.start}`, minutes: 120, when: { trust: 3.4 }, refuse: 'At that hour I do not talk to anybody. Come another time.',
        text: over ? `It is dark, and it smells good. ${maker} takes the clipboard off its nail, reads it, snorts, and begins. It is a ${slowDay}, and rain runs down the window. “${m.most}, same as Saturday,” says ${maker}, to nobody. The paper has gone soft, and there is a ring on it from a cup.` : `It is dark, and it smells good. ${maker} opens the app, where last night’s amounts are waiting. Rain: a third less of nearly everything. “We were right,” says ${maker}, looking out of the window, and begins.`,
        facts: [{ id: `${maker.id}-seen`, note: over ? `On a rainy ${slowDay}, ${maker} made the same amounts as on a Saturday, because the clipboard says so.` : `On a rainy day the plan was a third lower, as agreed the evening before.`, kind: over ? 'cause' : 'context', tags: [OVER] }] },
      { id: `s-${counter.id}`, person: counter.id, title: `Help ${counter} close up`, minutes: 45,
        text: `${over ? `You carry the ${t.things} to the back. There are ${word(k.between('bags', 4, 7))} of them, and three are nearly full. ${counter} counts under their breath and writes it down. “${m.most} again.” Then two people from the shelter knock, and take what they can carry.` : `There is one bag. ${counter} writes three numbers into the app and locks the door. It takes six minutes.`} ${wrong ? `The phone rings. It is ${a2.contact} from ${a2.name}, asking where the other half is. ${counter} puts the coat back on and takes the van.` : 'The phone does not ring.'}`,
        facts: [{ id: `${counter.id}-seen`, note: over ? `Helped to close up: several ${t.things} left over, three of them nearly full.` : 'Helped to close up: one bag was left over.', kind: over ? 'cause' : 'context', tags: [OVER] }, ...(wrong ? [{ id: `${counter.id}-seentrip`, note: `After closing, ${counter} drove out again because half of an order for ${a2.name} was missing.`, kind: 'cause', tags: [WRONG] }] : [])] },
      { id: `s-${sales.id}`, person: sales.id, title: `Sit with ${sales} from four to six`, minutes: 120, when: { trust: 3.8 }, refuse: 'Between four and six I cannot even look after myself. Tomorrow, maybe.',
        text: wrong ? `${sales} has the phone on one shoulder, the spreadsheet on the screen and a pen in the other hand. In two hours there are nineteen orders. For four of them ${sales} looks up what they took last week, and for one ${sales} says, “That cannot be right,” and types it in anyway, because nobody picks up over there. Later it turns out that it was not right.` : `Nineteen orders in two hours. After each one a short message goes out, and nearly always a short one comes back: “yes”, “yep”, a thumb. Once it is “no, WHITE ones”. ${sales} changes one line, sends it again, and gets a thumb.`,
        facts: [{ id: `${sales.id}-seen`, note: wrong ? `Watched for two hours: nineteen orders typed in by hand, four of them from memory, one entered although it looked wrong.` : `Watched for two hours: every order was read back to the customer and confirmed.`, kind: wrong ? 'cause' : 'context', tags: [WRONG] }] },
    ];

    const review = (stars, who, text) => ({ stars, who, text }), sheetOf = (d) => p.items.map((x) => `${x.name}: ${x.sheet[d]}`).join('\n'), open = p.closed[0] === 0 ? 1 : 2, docs = [
      { id: 'reviews', type: 'reviews', title: 'Recent online reviews', from: 'Public', date: '2026-09-28', body: k.few('reviews', [
        over ? review(3, 'Bettina', `Came at half past eleven on a Saturday for the ${first}. Gone. It is always gone.`) : review(5, 'Bettina', `They even had the ${first} on a Saturday afternoon.`), over ? review(3, 'J. R.', `Lots of ${plural(most)}, none of what I came for.`) : review(4, 'J. R.', 'The line is long on Saturdays. Worth it.'),
        wrong ? review(2, `Manager at a restaurant`, 'Lovely product. The order was wrong three times in one month. They are always very sorry.') : review(5, 'Manager at a restaurant', 'We order by text, and they read it back. In two years I can remember one mistake.'),
        review(5, 'Hollis', `The best ${best.name.toLowerCase()} in town, and I have done the research.`), review(5, 'Ximena V.', `${counter} remembers everybody’s name.`), review(3, 'Quiet One', 'Good, but the music is too loud.'),
      ], 6), note: [over ? 'Two reviewers could not get what they came for, on a Saturday.' : 'Reviewers find what they came for.', wrong ? 'A restaurant had three wrong orders in one month.' : 'A restaurant praises how orders are confirmed.'].join(' ') },
      { id: 'costs', type: 'sheet', title: 'What things cost us', from: owner.first, date: '2026-08-30', body: `For one, what goes into it and what we sell it for.\n\n${p.items.map((x) => `${x.name}: $${x.cost.toFixed(2)}, sells for $${x.price.toFixed(2)}`).join('\n')}`, note: `A cost list for every product. On average, ${over ? 'what is left over costs' : 'they cost'} about $${m.unit.toFixed(2)} each to make.` },
      over ? { id: 'sheet', type: 'sheet', title: 'The page on the clipboard', from: owner.first, date: k.pick('sheetdate', ['2025-10-28', '2025-09-15', '2025-11-04']), body: `EVERY DAY, PLEASE\n\n${sheetOf(3)}\n\n(Saturdays a little more of some.)\n\nIn pencil: “too many ${plural(most)}!! ${maker}” and under it, in another hand: “we will see. ${owner}”`, note: `The sheet with the amounts is about a year old and nearly the same for every day. ${maker} wrote on it that there are too many ${plural(most)}.` } : { id: 'sheet', type: 'sheet', title: 'Plan for tomorrow', from: `${maker} and ${counter}`, date: '2026-10-04', body: `${DAYS[open].toUpperCase()}, CLOUDY, NOTHING GOING ON\n\n${sheetOf(open)}\n\nWarmer than last week, one more ${t.thing} of ${plural(best.name.toLowerCase())}.`, note: 'The amounts are planned the evening before, by weekday and weather.' },
      wrong ? { id: 'texts', type: 'sheet', title: `Orders that came in yesterday`, from: `${sales}’s phone`, date: '2026-10-03', body: `TEXT, ${a1.contact}, ${a1.name}\n“same as tue but no ${t.whole[1].aka[0]}, + 2 more of the ${t.whole[0].aka[0]}”\n\nVOICEMAIL, ${a3.contact}, ${a3.name}\n“Hey, it is me, for (noise) day I need (noise) teen of the usual. Okay. Bye.”\n\nEMAIL, ${a2.contact}, ${a2.name}\n“Like last week please. PS last week was wrong.”`, note: 'Orders arrive as half sentences, by text, voicemail and email.' } : { id: 'texts', type: 'sheet', title: 'Orders that came in yesterday', from: 'Order book', date: '2026-10-03', body: `${a1.contact}, ${a1.name}: “same as tue”\nRead back: “2 dozen ${t.whole[0].name.toLowerCase()}, Tuesday, by 7. Yes?”\nAnswer: “yes”\n\n${a2.contact}, ${a2.name}: “usual + 6”\nRead back: “6 more of which one?”\nAnswer: “${t.whole[1].aka[0]}”`, note: 'Every order is read back, and unclear ones are asked about at once.' },
      { id: 'card', type: 'notice', title: 'Card for new customers who order for a business', from: sales.first, date: '2024-03-11', body: `HOW TO ORDER\nText, call, email or use the form. Whatever suits you.\nIn by 6 pm, at your door in the morning.\n\nALLERGIES: ask us. ${maker} will call you back. We never guess.`, note: `Customers may order in any way they like. ${maker} answers questions about allergies.` },
      beliefMail(c),
    ];

    const truths = [];
    if (over) truths.push({
      id: 'sheet', mechanism: OVER, also: [], solution: 'forecast', title: 'The same amounts in the rain as on a sunny Saturday', data: [{ table: 'bake_sheet', fields: ['left_over', 'sold_out_at'] }], docs: ['sheet', 'reviews', 'costs'],
      rootCause: `A sheet that is a year old says how much to ${t.make}. It hardly knows weekdays, and nothing of the weather or of what is going on in the street. ${maker} would know better, and nobody asks.`,
      debrief: `About ${m.leftDay} pieces a day were left over, ${oneIn(m.leftShare)} of everything that was made. The worst was “${m.most}”, with ${oneIn(m.mostShare)} left. At the same time “${m.first}” was sold out before noon on ${m.firstDays} days. Leftovers can be seen in the evening. The sales that never happened cannot be seen at all, and they count just as much.`,
      sizing: [{ label: 'Pieces left over in a month', q: { table: 'bake_sheet', op: 'sum', field: 'left_over', per: 'month' } }, { label: 'What goes into an average one, from the cost list', value: m.unit, type: 'money' }, { label: 'Share of that waste a good plan would avoid (nobody guesses perfectly)', value: Math.round(m.avoid * 20) / 20, type: 'percent' }, { label: `Add the profit on sales that are missed when things run out. Here that is worth ${Math.round((m.extra - 1) * 100)} percent on top`, value: Math.round(m.extra * 20) / 20 }],
      hints: ['What happens to something that nobody buys? And what happens to a customer who finds an empty shelf?', `Who decides in the evening how much will be made in the morning, and what do they look at?`, `Ask ${counter} for the daily counts. Compare the days of the week, and look at what sells out early.`],
    });
    if (wrong) truths.push({
      id: 'orders', mechanism: WRONG, also: ['duplicate-entry'], solution: 'orders', title: `${cap(oneIn(m.bad).replace('about ', ''))} orders goes out wrong`, data: [{ table: 'orders', fields: ['problem', 'credit', 'redelivered'] }], docs: ['texts', 'reviews'],
      rootCause: `Orders arrive as texts, voicemails and half sentences, and one person types them in by hand in the two busiest hours of the day. Nobody reads them back to the customer.`,
      debrief: `${cap(oneIn(m.bad))} orders had a problem, about ${word(m.badWeek)} a week, and it cost ${dollars(round(m.creditMonth, 50))} a month in credits alone, with ${word(m.trips)} second trips on top. Orders that came through the form were almost never wrong. ${sales} had been fixing the rest quietly, and was ashamed of it.`,
      sizing: [{ label: 'Orders with a problem in a month', q: { table: 'orders', op: 'count', where: PROBLEM, per: 'month' } }, { label: 'Average credit given for one', q: { table: 'orders', op: 'avg', field: 'credit', where: PROBLEM } }, { label: `Add the second trips. ${cap(oneIn(m.again))} of them needed one, at $38 a time`, value: Math.round((1 + (m.again * 38) / Math.max(1, m.credit)) * 20) / 20 }],
      hints: ['Follow an order from the customer’s phone to the customer’s door. Where does somebody have to guess?', `Who hears about it when an order was wrong, and who does not?`, `Ask ${sales} for the order book. Look at the problems, the credits, and how those orders came in.`],
    });
    const decoys = [{ mechanism: 'understaffed', rebuttal: 'The line on Saturday is real. Before you hire anybody, find out what people are standing in line for, and what the others are busy with.' }];
    if (!over) decoys.push({ mechanism: OVER, rebuttal: `${owner} saw one ${t.thing}, once. Look at what is left over on an ordinary day, as a share of what was made.` });
    if (!wrong) decoys.push({ mechanism: WRONG, rebuttal: `One angry call on a Sunday. Count the problems in the order book, and divide by the number of orders.` });
    return {
      facts: F, shadow, docs, truths, decoys, fill: { business: c.name, goods: t.whole.slice(0, 3).map((x) => x.name.toLowerCase()).join(', ') }, incidents: { forecast: forecastEvents(c), orders: ordersEvents(c) },
      surfaces: { forecast: { business: c.name, capacity: round(p.items.reduce((s, x) => s + Math.max(...x.sheet, x.mean * 1.5), 0) * 1.3, 10), officeRate: 22 }, orders: { business: c.name, people: { wholesale: sales.first, owner: owner.first }, retired: t.retired, questions: t.questions } },
      deal: {
        affected: { forecast: maker, orders: sales }, safeguards: [], maxDays: 9,
        scope: [{ ...SCOPE.override, name: `${maker} has the last word on every number` }, { id: 'sametext', name: 'Customers go on ordering the way they do now', days: 1 }, { id: 'askback', name: `Unclear orders and questions about allergies go to a person`, days: 0.25 }, SCOPE.paper, { ...SCOPE.spanish, name: 'Works in Spanish as well as English' }, SCOPE.social, SCOPE.app, { id: 'stock', name: 'Orders ingredients by itself', days: 6 }, SCOPE.screen],
        asks: k.few('asks', [
          { id: 'last', by: maker, solutions: ['forecast'], weight: 3, line: P('ask1', ['It says ninety, and I say sixty. Who wins? I want that in writing.', 'I have done this for a long time. If it is wrong and I can see that it is wrong, what am I allowed to do?']), needs: { scope: ['override'] }, fix: `Write down that ${maker} has the last word.` },
          { id: 'nail', by: maker, solutions: ['forecast'], weight: 1, line: `And where do I see it? I am not touching a screen with ${t.dust} on my hands.`, needs: { scope: ['paper'] }, fix: 'Let it come out as one printed page for the nail on the wall.' },
          { id: 'texting', by: sales, solutions: ['orders'], weight: 3, line: P('ask2', [`${a3.contact} is not going to fill in a form. Tell me that they can keep texting.`, 'We had a portal once. Please tell me that this is not a portal.']), needs: { scope: ['sametext'] }, fix: 'Promise that customers can go on ordering the way they do now.' },
          { id: 'askback', by: maker, solutions: ['orders'], weight: 2, line: 'And when somebody asks about an allergy, what does it say? The right answer is: nothing. It gets me.', needs: { scope: ['askback'] }, fix: 'Write down that unclear orders and allergy questions always go to a person.' },
          { id: 'spanish', by: counter, solutions: ['forecast', 'orders'], weight: 1, line: 'Half of them back there read Spanish. You did think of that?', needs: { scope: ['spanish'] }, fix: 'Add Spanish to the scope.' },
        ], 5),
      },
      about: `${t.industry} in ${c.town} with a counter and deliveries to ${t.buyers}. Closed on ${plural(DAYS[p.closed[0]])}. ${cap(word(c.crew.length))} ${t.makers}, two at the counter, one person for orders and deliveries, and ${owner}, who does whatever is left.`, heads: c.crew.length + 4,
    };
  },
};
