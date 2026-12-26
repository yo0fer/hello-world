// Learners: this folder describes how invented clients are put together. Reading on would spoil them for you.
//
// Shops that live from people who come back. Regulars who drift away, and advertising that reaches the wrong people,
// each exist in a healthy and in a troubled version.
import { SHOPS } from './trades-shop.js';
import { fact, say as word, cap, dollars, oneIn, round } from './kit.js';
import { SCOPE, beliefMail } from './common.js';
import { outreachEvents } from './events.js';

const GONE = 'silent-churn', ADS = 'wrong-audience', SEARCH = 'Search ads', FOLLOW = 'Follow-up ads', BANNER = 'Banner ads', LOCAL = 'Neighborhood ads', num = (x) => Math.round(x).toLocaleString('en-US');

export const shop = {
  id: 'shop', trades: SHOPS, crewLead: 'senior',
  roles: (t) => [
    { id: 'owner', role: 'Owner', years: [5, 23], patience: 40, trust: 4 }, { id: 'store', role: 'Store manager', years: [2, 12], patience: 38, trust: 4.4 },
    { id: 'senior', role: t.seniorRole, years: [6, 21], patience: 38, trust: 4.5 }, { id: 'promo', role: 'Marketing, three days a week', years: [1, 6], patience: 36, trust: 4.4 },
  ],
  variants: [{ sick: [GONE], weight: 3 }, { sick: [ADS], weight: 2.4 }, { sick: [GONE, ADS], weight: 3 }],
  beliefs: () => ['leads', 'costs', 'screen', 'stars', 'hands'], doubters: ['store', 'senior'], trusted: ['senior', 'store'],
  rebutLeads: (c) => (c.sick.has(GONE) ? 'New ones do come, every month. Count them. Then count the people who came all the time and have not been here since spring.' : 'New ones do come, every month. Before anybody pays to reach more of them, find out whom the money reaches today.'),

  params(c) {
    const { k, t, w } = c, gone = c.sick.has(GONE), ads = c.sick.has(ADS), size = k.near('volume', 1.05, 0.12);
    const channels = ads ? [
      { name: SEARCH, monthly: k.between('m1', 1700, 2300, 50), perClick: 1.7, newShare: 0.2, claims: 0.21, wasted: 0.62 }, { name: FOLLOW, monthly: k.between('m2', 1600, 2200, 50), perClick: 0.95, newShare: 0.07, claims: 0.2, wasted: 0.86 },
      { name: LOCAL, monthly: k.between('m3', 500, 700, 50), perClick: 0.8, newShare: 0.24, claims: 0.03, wasted: 0.12 }, { name: BANNER, monthly: k.between('m4', 550, 800, 50), perClick: 0.45, newShare: 0.03, claims: 0.08, wasted: 0.94 }, { name: 'Direct', newShare: 0.3, claims: 0 }, { name: cap(t.group.replace(/^the /, '')), newShare: 0.16, claims: 0.01 },
    ] : [
      { name: SEARCH, monthly: k.between('m1', 700, 1000, 50), perClick: 1.6, newShare: 0.3, claims: 0.012, wasted: 0.07 }, { name: LOCAL, monthly: k.between('m3', 500, 800, 50), perClick: 0.8, newShare: 0.28, claims: 0.008, wasted: 0.05 }, { name: 'Direct', newShare: 0.26, claims: 0 }, { name: cap(t.group.replace(/^the /, '')), newShare: 0.16, claims: 0.01 },
    ];
    c.spend = channels.reduce((s, x) => s + (x.monthly ?? 0), 0); c.agency = ads ? k.pick('agency', [900, 1100, 1300]) : 400;
    return {
      processes: { customers: {
        area: c.area, count: Math.round((gone ? t.count : t.count * 0.72) * size), newPerMonth: Math.round(t.fresh * size), order: t.order, margin: t.margin, every: t.every, drift: gone ? 0.042 : 0.016, consent: 0.71, optedOut: 0.05, spanish: 0.07, response: gone ? { sure: 0.12, persuadable: 0.3 } : { sure: 0.12, persuadable: 0.035 },
        revenueLine: 'Store and online sales', costLine: t.costLine, salesSystem: 'Register and online shop', adSystem: 'Monthly report from the ad agency', listSystem: 'Loyalty card', channels,
      } },
      tables_open: ['pnl'], fixed: [{ line: 'Advertising', monthly: c.spend, vary: 0.04 }, { line: 'Ad agency', monthly: c.agency, vary: 0 }],
      systems: [{ name: 'Register', what: 'Sales in the shop and online.', who: w.store.first }, { name: 'Loyalty card', what: 'Who comes, how often, and who may be written to.', who: w.store.first }, { name: 'Ad platforms', what: 'Run by an agency. A report arrives once a month.', who: w.promo.first }, { name: 'Accounting software', what: 'The books, once a month.', who: w.owner.first }],
      payroll: (n) => [{ role: 'Owner', monthly: 4300 }, { role: 'Store manager', monthly: 3900 }, { role: 'Sales floor', monthly: 2500, count: n }, { role: 'Marketing (part time)', monthly: 1900 }],
      hands: [2, 8], opex: [['Rent and utilities', 0.5, 0.04], ['Card fees', 0.15, 0.07], ['Shipping', 0.12, 0.12], ['Insurance', 0.06, 0], ['Software and phones', 0.07, 0.02], ['Other', 0.1, 0.3]],
    };
  },

  measure(c, world) {
    const people = world.tables.customers.rows, sales = world.tables.sales.rows, ads = world.tables.campaigns.rows, p = c.p.processes.customers, limit = round(c.t.every.median * 3.2, 10), regular = (r) => r.orders_12m >= 4, sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
    const paid = p.channels.filter((x) => x.monthly && x.claims > 0.05).map((x) => x.name), credited = sales.filter((r) => paid.includes(r.credited_to)), months = new Set(ads.map((r) => r.month)).size || 1, spend = sum(ads.filter((r) => paid.includes(r.channel)), (r) => r.spend) / months, again = credited.length ? credited.filter((r) => r.first_order === 'no').length / credited.length : 0;
    const quiet = people.filter((r) => r.days_quiet >= limit && r.marketing_ok === 'yes' && r.opted_out === 'no').length, basket = sum(sales, (r) => r.amount) / sales.length, active = people.filter((r) => r.days_quiet <= 30), often = sum(active, (r) => r.orders_12m) / Math.max(1, active.length) / 12, back = 0.3;
    const churn = world.costs[GONE], naive = quiet * back * basket * world.books.gross / world.books.revenue * often, followed = ads.filter((r) => r.channel === FOLLOW), nearest = (x) => Math.min(0.95, Math.max(0.2, Math.round(x * 20) / 20));
    return {
      limit, lost: people.filter((r) => r.days_quiet >= limit && regular(r)).length, quietShare: people.filter((r) => r.days_quiet >= limit).length / people.length, lasting: nearest(churn / Math.max(1, naive)), back, paid, spend, again, sure: nearest(world.costs[ADS] / Math.max(1, spend * again)),
      claimed: round(sum(ads, (r) => r.credited) / Math.max(1, sum(ads, (r) => r.spend)), 0.1).toFixed(1), followNew: Math.round(sum(followed, (r) => r.new_customers) / months), followSpend: Math.round(sum(followed, (r) => r.spend) / months), fresh: Math.round(sales.filter((r) => r.first_order === 'yes').length / 6.15), localNew: Math.round(sum(ads.filter((r) => r.channel === LOCAL), (r) => r.new_customers) / months),
    };
  },

  story(c, world, m) {
    const { k, t, w } = c, gone = c.sick.has(GONE), ads = c.sick.has(ADS), { owner, store, senior, promo, spare } = w, F = [], add = (...x) => F.push(...x), P = (name, list) => k.pick('s-' + name, list), missing = k.pick('missing', ['Mrs. Albright', 'Mr. Tansey', 'the Dorsey sisters', 'Mr. Vandenberg']), lost = word(m.lost);

    // ---- People who came all the time
    add(fact(store, 'log', ['data', 'software', 'customers', 'repeat'], P('log', ['The loyalty card knows them all: when they came first, when they came last, what they spend. I will give you a login.', 'We have a list of everybody with a card. Names, visits, all of it. Please treat it kindly. These are people I know.']), 'The loyalty card keeps every customer’s first and last visit. You have access to the list now.', { kind: 'access', opens: ['customers'], strict: true, ask: ['customer|loyal|card|list|record|data|export|regular|repeat|come back|coming back'] }));
    if (gone) add(
      fact(senior, 'faces', ['repeat', 'customers', 'worries', 'day'], P('faces', [`There are faces I miss. There was a teacher, ${t.often}, ${t.item}. I could not tell you when I last saw him. You only notice when you think about it, and who has time for that?`, 'People do not say goodbye. They just do not come, and one day it strikes you. I could name you ten without sitting down.']), `${senior} misses regulars who have stopped coming. Nobody keeps track of it.`, { kind: 'cause', tags: [GONE] }),
      fact(store, 'card', ['repeat', 'marketing', 'customers', 'process'], P('card', ['They sign up for the card, they get ten percent off, and that is the end of the story. We know exactly who has not been here for months, and we do nothing with it.', 'The card? It prints a little thank-you. There is a page with everybody’s last visit. I opened it once, felt bad, and closed it.']), 'The loyalty list shows who has stopped coming. Nobody does anything with it.', { kind: 'cause', tags: [GONE] }),
      fact(promo, 'letter', ['marketing', 'repeat', 'customers', 'process'], P('letter', ['I write a newsletter, four times a year, and everybody gets the same one. For people who have stopped coming there is nothing. I get asked about new customers, so I look at new customers.', `Everything I do is for people who have never been here. That is what ${owner} asks me about on Mondays: how many new ones?`]), 'All marketing is aimed at new customers. People who stop coming hear nothing.', { kind: 'cause', tags: [GONE] }),
      fact(senior, 'called', ['repeat', 'tried', 'calls', 'customers'], 'I called ten of them once, on a slow afternoon. Just to ask how they were. Three came in that same week. I never told anybody, because I was supposed to be counting the shelves.', `${senior} once called ten regulars who had stopped coming. Three of them were back within a week.`, { kind: 'lead', tags: [GONE], when: { trust: 4.7 }, hint: 'I did try something once. It was a small thing, and I was supposed to be doing something else.' }),
      fact(owner, 'loyal', ['repeat', 'customers', 'marketing'], P('loyal', ['Our regulars are the best in the world. They come back. They always have. It is the new ones we have to fight for.', 'The regulars I do not worry about. Once somebody likes it here, they stay for life.']), `${owner} is certain that regulars always come back.`, { kind: 'belief', claim: true, tags: [GONE] }),
      fact(owner, 'shown', ['repeat', 'data', 'customers'], P('shown', [`${cap(lost)} people? Who used to come all the time? ... I know some of these names. I know their dogs.`, `Scroll back up. Her. And him. ${cap(lost)} of them, and nobody said a word? No. Of course not. Who would have told me?`]), `Shown the list, ${owner} accepts that many regulars have quietly stopped coming.`, { kind: 'turn', tags: [GONE], trust: 1.5, when: { shown: ['customers'] }, hint: 'They come back. You will see.' }),
    );
    else add(
      fact(senior, 'faces', ['repeat', 'customers', 'day', 'tried'], `On the first Monday of the month, ${store} prints a list of people we have not seen for a while, and I write to them. A card, by hand, or a message, if they like that better. A good many of them are back the week after.`, 'Once a month they write to everybody who has not been in for a while, and many come back.', { tags: [GONE] }),
      fact(store, 'card', ['repeat', 'marketing', 'process', 'customers'], 'The card tells us who has gone quiet. It is never a long list, because we do something about it.', 'The list of customers who have gone quiet is looked at every month, and it is short.', { tags: [GONE] }),
      fact(owner, 'loyal', ['repeat', 'customers', 'worries'], `I have not seen ${missing} since the summer. Years and years, ${t.often}, and now nothing! If they are all leaving, I would like to hear it before the bank does.`, `${owner} worries that regulars are leaving, because one of them has not been in since the summer.`, { kind: 'decoy', claim: true, tags: [GONE] }),
    );

    // ---- Whom the advertising reaches
    add(fact(promo, 'report', ['marketing', 'data', 'leads', 'software'], P('report', ['The agency sends a report every month, with arrows that point up. And the register says which ad every sale is credited to. You can have both.', 'I have the reports, and I have the sales with a little tag for the ad they belong to. Nobody ever asks for the second one. Here.']), 'There is a monthly ad report, and a list of sales that says which ad each one is credited to. You have access to both now.', { kind: 'access', opens: ['campaigns', 'sales'], strict: true, ask: ['report|agency|\\bads?\\b|advert|campaign|marketing|numbers|data|sales'] }));
    if (ads) add(
      fact(promo, 'follow', ['marketing', 'leads', 'process'], P('follow', ['There are ads that follow people around after they have been on our website. They have by far the best numbers in the report. The agency loves them. Although, now that I say it out loud: everybody who sees them already knows us.', 'The best ones are the ones that go after people who have already been here. Four sales for every click, or so. I do sometimes wonder who those people are.']), 'The ads with the best numbers follow people who have already visited the shop or its website.', { kind: 'cause', tags: [ADS] }),
      fact(store, 'after', ['marketing', 'customers', 'complaints'], P('after', ['People tell me that they see our ad the day after they have been in here. One of them asked whether he should have waited for a better price.', 'A customer showed me her phone. She had just paid, and there we were again, telling her to come and visit us.']), 'Customers see the shop’s ads right after they have bought something.', { kind: 'cause', tags: [ADS] }),
      fact(senior, 'hours', ['marketing', 'customers', 'day'], 'There is a man who types our name into his phone to see when we close, and then he taps the ad, because it is at the top. Nine years he has been coming here. I hear that we pay for every tap.', 'A customer of nine years clicks on the paid ad to look up the opening hours.', { kind: 'cause', tags: [ADS] }),
      fact(owner, 'four', ['marketing', 'money', 'leads'], `For every dollar I give them, ${m.claimed} come back. It is in the report, in green. That is the one thing in here that works by itself.`, `${owner} believes the agency’s report: ${m.claimed} dollars back for every dollar of advertising.`, { kind: 'belief', claim: true, tags: [ADS] }),
      fact(owner, 'shownads', ['marketing', 'data', 'money', 'leads'], P('shownads', ['So I pay to reach people who are already on their way through the door? And then the green arrow counts them? ... I would like to sit down.', `${cap(word(m.followNew))} new people a month, for ${dollars(round(m.followSpend, 50))}? I could have picked them up at home, one by one, in a taxi.`]), `Shown the sales behind the report, ${owner} accepts that much of the advertising reaches people who were coming anyway.`, { kind: 'turn', tags: [ADS], trust: 1, when: { shown: ['sales', 'campaigns'] }, hint: 'The advertising works. It is in the report.' }),
      fact(promo, 'have', ['marketing', 'software', 'tried', 'budget'], 'You can give those platforms a list of people whom they should leave out. It is a file, and a box to tick, and it costs nothing. I asked the agency about it once. They said that the numbers would look worse, so I let it go.', 'The ad platforms can leave out existing customers, at no cost. The agency advised against it, because the report would look worse.', { kind: 'lead', tags: [ADS], ask: ['platform|setting|leave out|exclude|change|agency|existing|software|cost|pay'] }),
    );
    else add(
      fact(promo, 'follow', ['marketing', 'leads', 'process'], 'Everybody who has ever bought something here is left out of the ads. That was a fight with the agency. And at the register we ask new people how they heard of us, so I know what works.', 'Existing customers are left out of the ads, and new ones are asked how they heard of the shop.', { tags: [ADS] }),
      fact(store, 'after', ['marketing', 'customers', 'leads'], `New people? I ask them. Half say an ad, and the other half were sent by somebody, or met us at ${t.group}.`, 'About half of the new customers come because of an ad.', { tags: [ADS] }),
      fact(owner, 'four', ['marketing', 'money', 'worries', 'leads'], `${dollars(round(c.spend + c.agency, 50))} a month for advertising! And when I ask what I get for it, everybody looks at their shoes. I think it goes straight out of the window.`, `${owner} suspects that the money for advertising is wasted.`, { kind: 'decoy', claim: true, tags: [ADS] }),
    );

    // ---- Rules and worries
    add(
      fact(store, 'consent', ['privacy', 'marketing', 'customers'], 'When they sign up there is a box: may we write to you? Some tick it, some do not. If somebody did not, we leave them alone. I mean that.', 'Only customers who ticked the box may get messages.', { kind: 'constraint' }),
      fact(senior, 'names', ['customers', 'privacy', 'repeat'], 'Some have moved away, and one has died. If you write to him, his wife reads it. Somebody who knows them should look at the names first.', `Somebody who knows the customers has to look at a list of names before anything is sent.`, { kind: 'constraint' }),
      fact(promo, 'table', ['marketing', 'tried', 'leads'], `The best thing we ever did was a folding table at ${t.group}. It cost us a Saturday and a thermos of coffee. Those people are still coming.`, `A folding table at ${t.group} brought in customers who stayed.`, { kind: 'context' }),
      fact(store, 'spanish', ['customers', 'marketing'], `A few of our regulars would rather read Spanish. ${spare[6]} translates the signs for us.`, 'Some regulars prefer Spanish.', { kind: 'constraint', ask: ['spanish|language|english|who are your|kind of (people|customers)'] }),
      fact(senior, 'crowd', ['workload', 'staff', 'customers'], `On the day of a ${t.event} you cannot move in here. I love it. The day after, you could hear a pin drop.`, `The shop is packed on the day of a ${t.event}, and quiet the day after.`, { kind: 'context' }),
    );

    const shadow = [
      { id: `s-${senior.id}`, person: senior.id, title: `Stand behind the counter with ${senior} on a Friday`, minutes: 120,
        text: gone ? `${senior} knows nearly everybody by name, and what they had last time. Around four it gets quiet. “This used to be when the regulars came,” says ${senior}, and begins to count them on both hands. For six fingers there is a name, and no idea when they were last in.` : `${senior} knows nearly everybody by name, and what they had last time. A woman puts a handwritten card on the counter. “You wrote to me,” she says, “so here I am.” It is the second one today.`,
        facts: [{ id: `${senior.id}-seen`, note: gone ? `${senior} can name six regulars from memory who have stopped coming, and does not know since when.` : 'A customer came back because of a handwritten card. It was the second one that day.', kind: gone ? 'cause' : 'context', tags: [GONE] }] },
      { id: `s-${promo.id}`, person: promo.id, title: `Read the agency’s report together with ${promo}`, minutes: 45,
        text: ads ? `Eleven pages, and an arrow on each of them. ${promo} explains the words. You ask who those buyers are. ${promo} opens the list of sales, takes the first five names under “${FOLLOW}”, and looks them up in the register. All five have been customers for more than a year. ${promo} is quiet for a moment, and tries five more.` : `Two pages. ${promo} asked for it to be short. On the second page there is a line that ${promo} wants to see every month: new customers, and what each of them cost.`,
        facts: [{ id: `${promo.id}-seen`, note: ads ? `Looked up ten buyers credited to “${FOLLOW}”. All of them had been customers for more than a year.` : 'The ad report has one line that matters to them: new customers, and what each one cost.', kind: ads ? 'cause' : 'context', tags: [ADS] }] },
      { id: `s-${store.id}`, person: store.id, title: `Close the register with ${store}`, minutes: 45, when: { trust: 3.6 }, refuse: 'When I count, I count alone. Superstition. Ask me again when we know each other better.',
        text: `The drawer is right to the penny. ${gone ? `Then ${store} shows you the page of the loyalty card that nobody opens: a long list of names, with a date behind each one. “That one was here every week,” says ${store}. The date is in February.` : `Then ${store} shows you the list from last Monday: names, and behind each one a tick, and who wrote to them. Seven of the ticks have a little star. “Those came back.”`}`,
        facts: [{ id: `${store.id}-seen`, note: gone ? 'The loyalty list has a date of the last visit for everybody. One of them, who used to come every week, was last there in February.' : 'The monthly list of quiet customers is worked through, and marks who came back.', kind: gone ? 'cause' : 'context', tags: [GONE] }] },
    ];

    const review = (stars, who, text) => ({ stars, who, text }), docs = [
      { id: 'reviews', type: 'reviews', title: 'Recent online reviews', from: 'Public', date: '2026-09-28', body: k.few('reviews', [
        gone ? review(4, 'Used to live here', 'I went all the time. Then my job changed, and somehow I got out of the habit. Lovely place. I should go again.') : review(5, 'Used to live here', 'I had not been there for months, and they sent me a postcard. A postcard! I went the same day.'),
        ads ? review(4, 'Ellen T.', 'Great shop. But I was there on Tuesday, and since then their ads have been following me through the entire internet.') : review(5, 'Ellen T.', 'Saw an ad, went in, came out an hour later with two bags.'),
        review(5, 'Rob', `${senior} knows more about ${t.shelf} than anybody I have ever met.`), review(5, 'M. Castellanos', `The ${t.event} was the best evening of my month.`), review(3, 'Hurried', 'Wonderful, if you have time. I did not.'), review(5, 'Priyanka', `${store} remembered what I had bought last time.`),
      ], 6), note: [gone ? 'A former regular “got out of the habit” and nobody noticed.' : 'A customer came back because of a postcard.', ads ? 'Another is followed by ads after having bought something.' : 'Another found the shop through an ad.'].join(' ') },
      { id: 'card', type: 'sheet', title: 'Form for the loyalty card', from: 'Counter', date: '2024-02-01', body: `WELCOME!\n\nName, phone, email\nBirthday (only if you like)\n\n[  ] Yes, you may write to me when there is something I might like. I can stop that at any time.\n\nTen percent off today.`, note: 'People agree to messages by ticking a box. Not everybody does.' },
      ads ? { id: 'agency', type: 'email', title: 'Your September report is here!', from: 'Northstar Performance Ads', to: promo.first, date: '2026-10-01', body: `Hi ${promo}!\n\nAnother GREAT month. For every dollar you spent, ${m.claimed} dollars in sales are credited to your ads.\n\nThe star is “${FOLLOW}” once again. We suggest moving more of the budget there.\n\nAbout your question: yes, we could leave existing customers out. We do not recommend it. The return you see in the report would go down.\n\nHigh five,\nTyler`, note: `The agency praises the follow-up ads and wants to spend more on them. It could leave out existing customers, and advises against it because the figure in the report would go down.` }
        : { id: 'agency', type: 'email', title: 'September, short version', from: 'Northstar Performance Ads', to: promo.first, date: '2026-10-01', body: `Hi ${promo},\n\nAs you asked: two pages, new customers only, everybody on your list left out.\n\nNew customers through ads in September: ${num(m.localNew + 12)}. That is about the same as in August.\n\nBest,\nTyler`, note: 'The ad report counts only new customers. Existing ones are left out of the ads.' },
      gone ? { id: 'letter', type: 'email', title: 'Autumn newsletter', from: c.name, to: 'Everybody on the list', date: '2026-09-15', body: `Dear friends,\n\nAutumn is here! Come and see what is new. The next ${t.event} is on the 24th.\n\nWarmly,\n${c.name}\n\n(Sent to everybody who may be written to. Opened by 17 percent.)`, note: 'The newsletter goes to everybody, four times a year, and is the same for all of them.' }
        : { id: 'letter', type: 'sheet', title: 'First Monday of the month', from: store.first, date: '2026-10-05', body: `Not seen for a while, and may be written to:\n\n${k.few('quiet', ['Lowell, 9 weeks', 'Annika B., 8 weeks', 'Mr. Osei, 11 weeks', 'Patty and Joan, 8 weeks', 'Dimitri, 10 weeks', 'R. Kowalczyk, 9 weeks'], 5).join('\n')}\n\nCards: ${senior}. Messages: ${promo}.\nLast month: 41 written to, 16 came back.`, note: 'Every month they write to customers who have gone quiet. Of 41, 16 came back last month.' },
      { id: 'plan', type: 'notice', title: 'What we agreed on for this year', from: owner.first, date: '2026-01-04', body: `1. More new customers.\n2. A ${t.event} every month.\n3. Fix the door.\n4. More new customers.`, note: `The plan for the year is about new customers, twice.${gone ? ' It does not say anything about the ones they have.' : ''}` },
      beliefMail(c),
    ];

    const truths = [];
    if (gone) truths.push({
      id: 'faces', mechanism: GONE, also: ['weak-follow-up'], solution: 'outreach', title: `${cap(lost)} regulars who quietly stopped coming`, data: [{ table: 'customers', fields: ['days_quiet', 'last_order', 'orders_12m', 'spent_12m'] }], docs: ['letter', 'reviews'],
      rootCause: `Everything is aimed at new customers. The loyalty card records who has stopped coming, nobody looks at it, and nobody asks those people back.`,
      debrief: `${cap(lost)} people who had bought at least four times in a year had not been in for ${word(m.limit)} days or more. They were not angry. They had got out of the habit, and nobody had noticed. ${senior} had once called ten of them, and three came back within a week.`,
      sizing: [{ label: `Customers who agreed to messages and have been quiet for ${m.limit} days or more`, q: { table: 'customers', op: 'count', where: [{ f: 'days_quiet', min: m.limit }, { f: 'marketing_ok', is: ['yes'] }, { f: 'opted_out', is: ['no'] }] } }, { label: `Share who would come back, going by ${senior}’s ten calls`, value: m.back, type: 'percent' }, { label: 'Average sale', q: { table: 'sales', op: 'avg', field: 'amount' } }, { label: 'Share kept after the cost of goods', book: 'grossShare', type: 'percent' }, { label: 'Visits a month of an active customer', q: { table: 'customers', op: 'avg', field: 'orders_12m', where: [{ f: 'days_quiet', max: 30 }] }, times: 1 / 12 }, { label: 'Take some off: not everybody who comes back stays', value: m.lasting, type: 'percent' }],
      hints: ['New people come in every month, and sales do not grow. How can both be true?', `Who would notice if somebody who came all the time stopped coming? Ask the person who knows the faces.`, `Ask ${store} for the loyalty list. Sort it by the last visit, and look at people who used to come often.`],
    });
    if (ads) truths.push({
      id: 'ads', mechanism: ADS, also: ['reporting-gap'], solution: 'feature', title: 'Paying to reach people who were coming anyway', data: [{ table: 'sales', fields: ['first_order', 'credited_to'] }, { table: 'campaigns', fields: ['new_customers', 'spend'] }], docs: ['agency', 'reviews'],
      rootCause: `The agency is judged by sales that are credited to its ads, so the ads go to people who are most likely to buy: those who already do. Nobody had asked how many of the buyers were new.`,
      debrief: `Of the sales credited to ${m.paid.map((x) => x.toLowerCase()).join(', ')}, ${Math.round(m.again * 100)} percent came from people who had bought before. “${FOLLOW}” cost ${dollars(round(m.followSpend, 10))} a month and brought in about ${word(m.followNew)} new customers. The report was correct. It answered the wrong question.`,
      sizing: [{ label: `Spent per month on ${m.paid.map((x) => x.toLowerCase()).join(', ')}`, q: { table: 'campaigns', op: 'sum', field: 'spend', where: [{ f: 'channel', is: m.paid }] }, times: 1 / 6 }, { label: 'Share of the sales credited to them that came from people who had bought before', q: { table: 'sales', op: 'share', is: [{ f: 'first_order', is: ['no'] }], where: [{ f: 'credited_to', is: m.paid }] }, type: 'percent' }, { label: 'Take some off: a few of them did need the reminder', value: m.sure, type: 'percent' }],
      hints: ['What exactly does the agency’s report count, and who benefits if that number is high?', 'When a sale is credited to an ad, had that person ever bought anything before?', `Ask ${promo} for the report and for the sales behind it. For each kind of ad, compare the money with the number of new customers.`],
    });
    const decoys = [{ mechanism: 'understaffed', rebuttal: `It is full on the day of a ${t.event}, and quiet on the others. Look at more than one afternoon before you hire somebody.` }];
    if (!gone) decoys.push({ mechanism: GONE, rebuttal: `${cap(missing.replace(/^the /, 'the '))} may simply have moved. Count how many people with four visits or more have been quiet for months. There are few.` });
    if (!ads) decoys.push({ mechanism: ADS, rebuttal: 'The bill is real. Look at what it brings: how many of the sales credited to ads were somebody’s first?' });
    return {
      facts: F, shadow, docs, truths, decoys, incidents: { outreach: outreachEvents(c) },
      surfaces: { outreach: { business: c.name, hello: { en: `It has been a while, and we would love to see you. The new ${t.arrival} is in.`, es: `Hace tiempo que no le vemos y nos dará gusto saludarle. Ya llegó ${t.arrivalEs}.` }, rules: { messages_a_week: 90, offer_budget_a_week: k.pick('offers', [350, 400, 450]), days_between: 21 } } },
      deal: {
        affected: { outreach: store, feature: promo }, safeguards: ['optout'], maxDays: 9,
        scope: [
          { id: 'names', name: `${senior} looks at every list of names before anything is sent`, days: 0.25 }, { id: 'yes', name: 'Only people who said yes, and everybody can stop it with one word', days: 0.25 }, { ...SCOPE.compare, days: 0.25 }, { id: 'words', name: `${store} writes the pattern for the messages`, days: 0.25 },
          { id: 'exclude', name: 'Existing customers are left out of the ads', days: 0.25 }, { id: 'agency', name: 'One page for the agency: what the report has to show from now on', days: 0.25 }, { ...SCOPE.spanish, name: 'Writes in Spanish as well', days: 0.5 }, SCOPE.social, SCOPE.screen, SCOPE.app,
        ],
        asks: k.few('asks', [
          { id: 'names', by: senior, solutions: ['outreach'], weight: 3, line: P('ask1', ['And who looks at the names before anything goes out? I know these people. The list does not.', 'One of them has died. Does the program know that? Who tells it?']), needs: { scope: ['names'] }, fix: `Let ${senior} look at every list before it is used.` },
          { id: 'yes', by: store, solutions: ['outreach'], weight: 2, line: P('ask2', ['Not everybody ticked the box. What happens to those?', 'If somebody says stop, does it stop? Everywhere, the same day?']), needs: { scope: ['yes'] }, fix: 'Write down that only people who said yes get a message, and that one word ends it.' },
          { id: 'compare', by: promo, solutions: ['outreach'], weight: 2, line: 'And how do we know that they would not have come anyway? I have been fooled by a report before.', needs: { scope: ['compare'] }, fix: 'Leave a small group alone and compare.' },
          { id: 'have', by: owner, solutions: ['feature'], weight: 2, line: `Is that something we have to buy? Or is it already in there somewhere? Ask ${promo}.`, needs: { fact: `${promo.id}-have` }, fix: `Ask ${promo} what the ad platforms can already do.` },
          { id: 'agency', by: promo, solutions: ['feature'], weight: 2, line: 'The agency will say that the numbers have got worse. They will say it to the boss, not to me. What do I show them?', needs: { scope: ['agency'] }, fix: 'Put one page in the plan that tells the agency what the report has to show from now on.' },
        ], 5),
      },
      about: `${t.industry} in ${c.town} with a small online shop. ${cap(word(c.hands))} people on the sales floor, a store manager, and somebody for marketing three days a week. There is a ${t.event} once a month.`, heads: c.hands + 3,
    };
  },
};
