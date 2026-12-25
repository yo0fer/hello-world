// Learners: this folder describes how invented clients are put together. Reading on would spoil them for you.
//
// Businesses that sell time in a calendar. Missed visits and paperwork each exist in a healthy and in a troubled version.
import { VISITS } from './trades-visits.js';
import { fact, say as word, cap, dollars, oneIn, round } from './kit.js';
import { SCOPE, beliefMail } from './common.js';
import { remindersEvents } from './events.js';

const SHOW = 'no-shows', TWICE = 'duplicate-entry', CHASE = 'document-chasing', PAPER = 'Paper form', DAYS = 187;

export const visits = {
  id: 'visits', trades: VISITS, crewLead: 'pro',
  roles: (t) => [
    { id: 'owner', role: t.ownerRole, years: [6, 24], patience: 36, trust: 4 }, { id: 'desk', role: 'Front desk', years: [2, 13], patience: 40, trust: 4.5 },
    { id: 'pro', role: t.proRole, years: [2, 14], patience: 34, trust: 4.5 }, { id: 'manager', role: 'Office manager', years: [2, 12], patience: 36, trust: 4.5 },
  ],
  variants: [{ sick: [SHOW], weight: 3 }, { sick: [TWICE], weight: 1.6 }, { sick: [CHASE], weight: 1.4 }, { sick: [SHOW, TWICE], weight: 2 }, { sick: [SHOW, CHASE], weight: 2 }],
  beliefs: () => ['leads', 'costs', 'screen', 'stars', 'slow'], doubters: ['desk', 'manager'], trusted: ['manager', 'pro'],
  rebutLeads: (c) => (c.sick.has(SHOW) ? `There is a waiting list. What would more ${c.t.clients} do for a calendar that has holes in it every day?` : `There is a waiting list. Are there really too few ${c.t.clients}, or is something eating the hours of the people who look after them?`),

  params(c) {
    const { k, t, w } = c, show = c.sick.has(SHOW), twice = c.sick.has(TWICE), chase = c.sick.has(CHASE), n = k.pick('n', [4, 5]), start = t.start ?? 8, end = t.end ?? 17;
    const names = [w.owner.first, ...c.crew.slice(0, n - 1)], weight = t.services.reduce((s, x) => s + x.weight, 0), price = t.services.reduce((s, x) => s + x.price * x.weight, 0) / weight;
    c.intakes = show ? k.between('intakes', 28, 38) : k.between('intakes', 44, 54); // paperwork alone has to be worth finding
    const appointments = {
      area: c.area, clients: 420, waitlist: show ? k.between('waitlist', 20, 30) : 16, spanish: 0.1,
      providers: names.map((name, i) => ({ id: name.toLowerCase(), name, days: i === 0 ? [1, 2, 4] : i === 3 ? [2, 3, 4, 5] : [1, 2, 3, 4, 5], start: start + (i % 2), end: end + (i % 2), slot: t.slot, lunch: start + 4 + (i % 2) })),
      services: t.services, fill: 0.93, lead: { median: 6, sigma: 0.8, intakeMedian: 13 },
      ...(show ? { noShow: { base: k.between('base', 0.045, 0.065, 0.005), perDay: k.between('perday', 0.0056, 0.007, 0.0002), intake: 0.05, max: 0.42 }, cancel: { late: 0.035, early: 0.055 }, reminded: { share: 0.2, effect: 0.42 }, refill: 0.22 } : { noShow: { base: 0.004, perDay: 0.0004, intake: 0.004, max: 0.03 }, cancel: { late: 0.006, early: 0.045 }, reminded: { share: 0.95, effect: 0.6 }, refill: 0.93 }),
      margin: t.margin, revenueLine: cap(t.visits), costLine: t.costLine, system: `${t.system} (calendar)`,
    };
    const both = [{ name: w.desk.first, weight: 7 }, { name: w.manager.first, weight: 3 }], rate = k.pick('rate', [20, 21, 22, 23]);
    c.rate = rate; c.formMinutes = k.between('formmin', 12, 15);
    const tasks = {
      weeks: 4, system: 'Kept by hand at the front desk', title: 'Front desk time log', about: `Four weeks at the front desk, written down by ${w.desk} after an argument about where the time goes.`,
      items: [
        ...(twice ? [{ task: `Type the ${t.form} into ${t.system}`, who: both, perWeek: c.intakes, minutes: { median: c.formMinutes, sigma: 0.35 }, rate, mechanism: TWICE, from: PAPER, to: t.system }, { task: `Type the same details into the ${t.second}`, who: both, perWeek: c.intakes, minutes: { median: 7, sigma: 0.3 }, rate, mechanism: TWICE, from: PAPER, to: cap(t.second) }] : [{ task: `Look over a finished ${t.form}`, who: both, perWeek: c.intakes, minutes: { median: 2, sigma: 0.3 }, rate }]),
        ...(chase ? [{ task: `Ask for a missing ${t.missing}`, who: both, perWeek: k.between('ask', 40, 54) + (show ? 0 : 30), minutes: { median: 6, sigma: 0.45 }, rate, mechanism: CHASE }, { task: `Ask again for the same ${t.missing}`, who: both, perWeek: k.between('again', 26, 36) + (show ? 0 : 24), minutes: { median: 5, sigma: 0.45 }, rate, mechanism: CHASE }] : [{ task: `Ask for a missing ${t.missing}`, who: both, perWeek: 4, minutes: { median: 4, sigma: 0.4 }, rate }]),
        ...(show ? [{ task: 'Reminder call', who: both, perWeek: 38, minutes: { median: 3, sigma: 0.5 }, rate }] : []),
        { task: `Check in a ${t.client}`, who: both, perWeek: 170, minutes: { median: 2, sigma: 0.4 }, rate }, { task: 'Answer the phone', who: both, perWeek: 120, minutes: { median: 3, sigma: 0.6 }, rate }, { task: 'Payments and receipts', who: both, perWeek: 90, minutes: { median: 2, sigma: 0.4 }, rate }, { task: 'Order supplies', who: both, perWeek: 5, minutes: { median: 18, sigma: 0.4 }, rate },
      ],
    };
    const wage = round(price * Math.floor((end - start - 1) * 60 / t.slot) * 21.7 * 0.84 * t.split, 100);
    return {
      processes: { appointments, tasks }, tables_open: ['pnl'],
      systems: [{ name: t.system, what: `The calendar and the ${t.client} records.`, who: `${w.desk} and ${w.manager}` }, { name: cap(t.second), what: 'A separate login, with details of its own.', who: w.manager.first }, { name: cap(t.form), what: `What new ${t.clients} are asked before the first ${t.visit}.`, who: `New ${t.clients}` }, { name: 'Accounting software', what: 'The books, once a month.', who: w.manager.first }],
      payroll: (m) => [{ role: t.ownerRole, monthly: round(wage * 1.15, 100) }, { role: cap(t.pros), monthly: wage, count: m }, { role: 'Front desk', monthly: 3200 }, { role: 'Office manager', monthly: 3900 }],
      hands: [n - 1, n - 1], opex: [['Rent and utilities', 0.42, 0.04], ['Billing and card fees', 0.14, 0.06], ['Insurance', 0.09, 0], ['Software and phones', 0.07, 0.02], ['Equipment', 0.1, 0.1], ['Marketing', 0.06, 0.15], ['Cleaning and laundry', 0.05, 0.05], ['Other', 0.07, 0.3]],
    };
  },

  measure(c, world) {
    const a = world.tables.appointments.rows, log = world.tables.time_log.rows, share = (list, f) => list.filter(f).length / Math.max(1, list.length), gone = (r) => r.status === 'No-show', empty = (r) => r.status !== 'Kept' && r.refilled !== 'yes', first = a.filter((r) => r.first_visit === 'yes'), minutes = (f) => log.filter(f).reduce((s, r) => s + r.minutes, 0);
    return {
      gone: share(a, gone), firstGone: share(first, gone), empty: share(a, empty), emptyWeek: Math.round(a.filter(empty).length / DAYS * 7), goneWeek: Math.round(a.filter(gone).length / DAYS * 7), called: share(a.filter((r) => r.reminder === 'called'), gone), notCalled: share(a.filter((r) => r.reminder === 'none'), gone), reminded: share(a, (r) => r.reminder === 'called'),
      typing: Math.round(minutes((r) => r.from === PAPER) / 60 / 4), chasing: Math.round(minutes((r) => r.task.includes('missing') || r.task.includes('again')) / 60 / 4), forms: Math.round(log.filter((r) => r.from === PAPER).length / 8), asks: Math.round(log.filter((r) => r.task.startsWith('Ask for a missing')).length / 4),
    };
  },

  story(c, world, m) {
    const { k, t, w } = c, show = c.sick.has(SHOW), twice = c.sick.has(TWICE), chase = c.sick.has(CHASE), { owner, desk, pro, manager, spare } = w, F = [], add = (...x) => F.push(...x), P = (name, list) => k.pick('v-' + name, list), office = twice || chase, other = c.crew[1];

    // ---- Who does not come
    add(fact(desk, 'log', ['data', 'software', 'scheduling'], P('log', [`${t.system} knows everything: who was booked, who came, who did not. I will print you a login. Just do not move anything.`, `The calendar goes back years. Every ${t.visit}, with what became of it. Here, take my chair.`]), `${t.system} has every ${t.visit} and what became of it. You have access to it now.`, { kind: 'access', opens: ['appointments'], strict: true, ask: ['appointment|calendar|schedul|booking|records|export|visits'] }));
    if (show) add(
      fact(desk, 'day', ['day', 'process', 'noshows', 'workload'], P('day', [`I check people in, I answer the phone, I take the money. And I look at the door. There is always somebody who should have been here ten minutes ago.`, `It is a waiting room, so I wait, too. Every day there are a few names on my list that never turn into a person.`]), `Every day some ${t.clients} simply do not come. ${desk} waits, and moves on.`, { kind: 'cause', tags: [SHOW] }),
      fact(desk, 'calls', ['reminders', 'noshows', 'calls'], P('calls', [`I call the next day’s people when it is quiet. So, on two days out of five. The ones I reach nearly always come. The others, I do not know.`, 'Reminding people? When I have time I start at the top of the list. I have never got to the bottom.']), `${desk} calls people the day before when there is time, which is seldom. Those who were called nearly always come.`, { kind: 'cause', tags: [SHOW] }),
      fact(desk, 'book', ['waitlist', 'documents', 'scheduling'], P('book', [`There is a waiting list, in this notebook. When somebody cancels I should go through it and call. By the time I have found the right person, the hour has gone by.`, 'People who want to come sooner are in here, on paper, in the order they called. It is not a system. It is a notebook with a coffee ring on it.']), 'The waiting list is a paper notebook. Free times are seldom filled from it.', { kind: 'cause', tags: [SHOW] }),
      fact(pro, 'gap', ['day', 'noshows', 'workload', 'scheduling'], P('gap', [`I have a gap at two today, and I had one at ten yesterday. I have the ${t.gown}, and nobody comes. I have reorganized that drawer three times this month.`, `You would be surprised how much of my week is waiting. I am ready, the ${t.room} is ready, and then nothing. I get paid for it, too, which feels strange.`]), `${pro} has empty hours nearly every day because people do not come.`, { kind: 'cause', tags: [SHOW] }),
      fact(manager, 'first', ['noshows', 'data', 'leads'], `It is the new ones, I think. ${t.wait} By then they have found somebody else, or they have forgotten that they ever called us.`, `${manager} suspects that new ${t.clients} are the ones who do not come, because they wait so long.`, { kind: 'lead', tags: [SHOW], when: { trust: 4.6 }, hint: 'I have a theory about that. It is only a theory.' }),
      fact(owner, 'guess', ['noshows', 'scheduling', 'reminders'], P('guess', ['People forget, what can you do? It is one or two a week. Everybody has that.', 'Now and then somebody does not come. It is annoying. It is not why I called you.']), `${owner} thinks that only one or two people a week do not come.`, { kind: 'belief', claim: true, tags: [SHOW] }),
      fact(owner, 'shown', ['noshows', 'data', 'scheduling'], P('shown', [`${cap(word(m.emptyWeek))} a week? Each time, somebody is standing there with the light on, and nobody comes. And I have been looking for new ${t.clients}.`, `Wait. That is our calendar? ${cap(word(m.emptyWeek))} in a week? ... I pass those empty rooms every day, and I thought it was a quiet spell.`]), `Shown the calendar, ${owner} accepts that far more hours are lost than anybody thought.`, { kind: 'turn', tags: [SHOW], trust: 1.5, when: { shown: ['appointments'] }, hint: 'One or two, as I said. Unless you have counted.' }),
    );
    else add(
      fact(desk, 'day', ['day', 'process', 'noshows', 'reminders'], `Everybody gets a message two days before, and they answer yes or no. If somebody says no, the first on the waiting list gets the time. I only step in when it is complicated.`, 'Reminders go out by themselves two days ahead, and free times go to the waiting list.', { tags: [SHOW] }),
      fact(desk, 'book', ['waitlist', 'scheduling'], `The waiting list is in ${t.system}. It asks people in order. I find that a bit spooky, but it works.`, 'The waiting list is part of the calendar, and works by itself.', { tags: [SHOW] }),
      fact(pro, 'gap', ['day', 'noshows', 'scheduling'], `My day is full. Sometimes a little too full, if you want to know. If somebody cancels, there is a new name in the calendar before I have washed my hands.`, `${pro}’s calendar is full, and free times are filled quickly.`, { tags: [SHOW] }),
      fact(owner, 'guess', ['noshows', 'worries', 'scheduling'], `On Monday two people did not come. Two, on one day! I stood there with the ${t.gown}. If that happens all the time, no wonder there is nothing left at the end of the month.`, `${owner} is upset about two people who did not come on Monday, and suspects that it happens all the time.`, { kind: 'decoy', claim: true, tags: [SHOW] }),
    );

    // ---- Paper
    add(fact(manager, 'log', ['data', 'workload', 'staff'], `${desk} wrote down four weeks at the front desk, every single thing. I asked for it because we could not agree on where the time goes. You can have it.`, 'There is a time log of four weeks at the front desk.', { kind: 'access', opens: ['time_log'], ask: ['time|log|records|hours|day|data|export'] }));
    if (twice) add(
      fact(desk, 'type', ['entry', 'process', 'documents', 'questions'], P('type', [`New people fill in the ${t.form} on a clipboard. Then I type it into ${t.system}. Then I type half of it again, into the ${t.second}, because those two do not talk to each other.`, `The clipboard says it, I type it, and then I type it again somewhere else. ${cap(t.formAsks)}. My fingers know it by heart.`]), `The ${t.form} is written on paper and typed into two systems by hand.`, { kind: 'cause', tags: [TWICE] }),
      fact(manager, 'wrong', ['entry', 'quality', 'documents', 'data'], P('wrong', ['When a number is typed twice, it is wrong twice as often. I spend my Fridays looking for the clipboard page where the right one is.', 'Two digits the wrong way round, and it comes back to me three weeks later. I know that it was typed by hand. I can even tell when it was typed after lunch.']), `Typing mistakes from the paper form come back weeks later, and ${manager} has to find them.`, { kind: 'cause', tags: [TWICE] }),
      fact(pro, 'again', ['documents', 'entry', 'process', 'questions'], `They fill it all in out there, and then I ask them the same things in here, because it is not in the system yet. They always say, “I just wrote that down.” I know.`, `${pro} has to ask new ${t.clients} the same questions again, because the form has not been typed in yet.`, { kind: 'cause', tags: [TWICE] }),
      fact(owner, 'shownlog', ['workload', 'data', 'staff', 'entry'], `${cap(word(m.typing))} hours a week, of typing things that are already written down? I thought that ${desk} was talking to people.`, `Shown the time log, ${owner} sees how many hours go into copying from paper.`, { kind: 'turn', tags: [TWICE], trust: 1, when: { shown: ['time_log'] }, hint: 'The front desk is always busy. I do not know with what, exactly.' }),
    );
    if (chase) add(
      fact(desk, 'ask', ['documents', 'process', 'day', 'questions'], P('ask', [`Half of the new ones come without the ${t.missing}. So I call ${t.missingFrom}, and I leave a message. Two days later I call again. I have it on a list, and the list is getting longer.`, `“Did you bring the ${t.missing}?” I say that all day. They did not. Then I run after it, sometimes three times for one person.`]), `The ${t.missing} is missing for about half of the new ${t.clients}, and ${desk} runs after it by phone.`, { kind: 'cause', tags: [CHASE] }),
      fact(manager, 'folder', ['documents', 'workload', 'process'], `I have a folder with everybody whose file is not complete. On Mondays I go through it. Then the week starts, and by Friday it is as thick as before.`, 'Incomplete files are kept in a folder and chased by hand every week.', { kind: 'cause', tags: [CHASE] }),
      fact(pro, 'without', ['documents', 'quality', 'process'], `Sometimes I start without the ${t.missing} and do it again next time, when it is there. Nobody complains. It takes twice as long, that is all.`, `${pro} sometimes has to begin without the ${t.missing} and repeat part of the work.`, { kind: 'cause', tags: [CHASE] }),
      fact(owner, 'shownlog', ['workload', 'data', 'staff', 'documents'], `${cap(word(m.chasing))} hours a week on the phone, asking for a piece of paper? And I was thinking of hiring somebody for the front desk.`, `Shown the time log, ${owner} sees how many hours go into chasing documents.`, { kind: 'turn', tags: [CHASE], trust: 1, when: { shown: ['time_log'] }, hint: 'The front desk is always busy. I do not know with what, exactly.' }),
    );
    if (office) add(fact(manager, 'have', ['software', 'documents', 'budget', 'privacy'], `The plan we pay for has forms that people can fill in at home, and it can ask for documents too. It is in the brochure. Nobody has ever switched it on.${t.health ? ' And there is a signed privacy agreement for it, that much I know, because I filed it.' : ''}`, `Online forms and document requests are part of the ${t.system} plan they already pay for. Nobody uses them.`, { kind: 'lead', tags: [twice ? TWICE : CHASE], ask: ['software|system|feature|plan|pay|form|privacy|agreement'] }));
    else add(
      fact(desk, 'type', ['entry', 'process', 'documents'], `They fill in the ${t.form} at home, the evening before. When they come through the door it is already in ${t.system}. I only look it over.`, `The ${t.form} is filled in at home and lands in ${t.system} by itself.`, { tags: [TWICE, CHASE] }),
      fact(manager, 'busy', ['workload', 'entry', 'worries', 'documents'], `I type all day long. By the evening my wrists hurt. Emails, mostly, and orders, and that newsletter. I sometimes wonder whether a computer should not do all of it.`, `${manager} types all day and thinks that a computer should do it.`, { kind: 'decoy', claim: true, tags: [TWICE] }),
    );

    // ---- Rules and worries
    add(
      fact(manager, 'rule', ['privacy', 'reminders'], t.health ? `Nothing about anybody’s health in a text message, ever. A first name, a day, a time. And no company gets our list without a signed agreement. I keep those in a blue folder.` : `We never write why somebody comes to us. A first name, a day, a time. It is nobody else’s business.`, `Messages may contain a first name, a day and a time, and never why somebody comes.${t.health ? ' Any company that sees names needs a signed agreement first.' : ''}`, { kind: 'constraint' }),
      fact(desk, 'phone', ['customers', 'reminders', 'calls'], 'Not everybody has a cell phone. There is a gentleman who has had the same number since 1974, and it is on his kitchen wall. I call him. I like calling him.', `Some ${t.clients} cannot get text messages and need a call.`, { kind: 'constraint' }),
      fact(desk, 'spanish', ['customers', 'reminders'], `About one in ten would rather speak Spanish. ${spare[6]} at the back translates for me when it gets complicated.`, `About one ${t.client} in ten prefers Spanish.`, { ask: ['spanish|language|english|who are your|kind of (people|customers|patients|clients)'] }),
      fact(pro, 'notes', ['documents', 'tried', 'ai', 'software'], `${other} keeps talking about a program that writes our notes for us. It costs a hundred and fifty a month for each person. I type mine in two minutes, so I do not see it.`, `${other} would like an AI that writes notes. ${pro} needs only two minutes for them.`, { kind: 'context' }),
      fact(manager, 'fee', ['noshows', 'pricing', 'tried'], show ? 'We tried a fee for not coming. We collected it four times, had eleven arguments, and one very bad review. Then we let it go.' : 'There is a fee for not coming, on paper. I think we have charged it twice, ever.', show ? 'A fee for missed visits was tried and given up.' : 'There is a fee for missed visits that is hardly ever needed.', { kind: 'context', tags: [SHOW] }),
    );

    const shadow = [
      { id: `s-${desk.id}`, person: desk.id, title: 'Stand behind the front desk from nine to ten', minutes: 60, when: { trust: 3.5 }, refuse: 'There is hardly room for me back here. Ask me again another day.',
        text: `${show ? `Six people are due. Four come. ${desk} looks at the door, looks at the clock, and draws a small line next to two names. The notebook with the waiting list lies under the phone. There is no time to open it.` : `Six people are due, and six come. At a quarter past nine one of tomorrow’s ${t.clients} answers “no” to a message, and a minute later there is another name in that line. Nobody touched anything.`} ${twice ? `In between, ${desk} types a clipboard into ${t.system}, turns it over, opens a second window, and types it again. It takes ${word(c.formMinutes + 7)} minutes, with two interruptions.` : chase ? `In between, ${desk} makes four calls about a missing ${t.missing}. Three go to a machine.` : `A new ${t.client} arrives, says a name, and sits down. The ${t.form} is already on the screen.`}`,
        facts: [{ id: `${desk.id}-seen`, note: show ? 'Watched for an hour: of six people due, two did not come, and nobody was called from the waiting list.' : 'Watched for an hour: all six people came, and a free time was filled within a minute.', kind: show ? 'cause' : 'context', tags: [SHOW] }, ...(office ? [{ id: `${desk.id}-seenform`, note: twice ? `Watched ${desk} type one form into two systems, ${word(c.formMinutes + 7)} minutes.` : `Watched ${desk} make four calls about missing papers. Three reached a machine.`, kind: 'cause', tags: [twice ? TWICE : CHASE] }] : [])] },
      { id: `s-${pro.id}`, person: pro.id, title: `Spend a morning next to ${pro}`, minutes: 120,
        text: show ? `${pro} is good: calm, on time, funny when it helps. At ten the ${t.room} is ready and nobody comes. ${pro} waits, tidies, checks the phone, and says, “That was a first ${t.visit}. They are the worst.” At ten forty the next one is early. ${pro} could have used the last half hour.` : `${pro} is good: calm, on time, funny when it helps. Every ${t.visit} starts within five minutes of the hour. There is no gap to talk in, so you talk while washing hands.`,
        facts: [{ id: `${pro.id}-seen`, note: show ? `${pro} had an empty hour in the middle of the morning. It was a first ${t.visit}.` : `${pro}’s morning had no gaps.`, kind: show ? 'cause' : 'context', tags: [SHOW] }] },
      { id: `s-${manager.id}`, person: manager.id, title: `Go through the paperwork with ${manager}`, minutes: 45, when: { trust: 4 }, refuse: 'I would rather tidy up in there before anybody sees it.',
        text: twice ? `${manager} shows you three letters that came back this week. In all three, two digits are the wrong way round. The clipboards from the last year are in boxes under the stairs, in case somebody asks.` : chase ? `The folder of incomplete files is as thick as a phone book. ${manager} opens it at random. “I asked for this one in July.” There are little marks for each call, up to five of them.` : `There is not much to see. The files are complete, and the only thing in the tray is a birthday card that everybody has to sign.`,
        facts: [{ id: `${manager.id}-seen`, note: twice ? 'Three letters came back this week because of digits that were typed wrong.' : chase ? 'The folder of incomplete files is thick. Some entries have been chased five times.' : 'The files are complete.', kind: office ? 'cause' : 'context', tags: [twice ? TWICE : chase ? CHASE : TWICE] }] },
    ];

    const review = (stars, who, text) => ({ stars, who, text }), docs = [
      { id: 'reviews', type: 'reviews', title: 'Recent online reviews', from: 'Public', date: '2026-09-27', body: k.few('reviews', [
        show ? review(3, 'Jess', 'Nice people. I forgot my appointment, and nobody reminded me. Now I have to wait two weeks again.') : review(5, 'Jess', 'They sent me a message two days before. Without it I would have forgotten.'),
        show ? review(2, 'P. Lindgren', 'Two weeks for a first appointment, and then the room next to mine was empty the whole time.') : review(4, 'P. Lindgren', 'Two weeks for a first appointment. They got me in earlier when somebody cancelled.'),
        twice ? review(3, 'Omar H.', 'Wrote my whole life story on a clipboard and then answered the same questions again in the room.') : chase ? review(3, 'Omar H.', `Friendly, but I got four calls about one piece of paper.`) : review(5, 'Omar H.', 'Did all the forms on my couch the night before. In and out.'),
        review(5, 'Tamara', `${pro} is wonderful. My son was not scared at all.`), review(5, 'G. Whitlock', `${other} took a lot of time to explain.`), review(3, 'Anonymous', 'Parking.'),
      ], 6), note: [show ? 'One reviewer was not reminded, another saw an empty room while waiting two weeks.' : 'Reviewers mention the reminders, kindly.', twice ? 'One had to answer the same questions twice.' : chase ? 'One got four calls about one piece of paper.' : ''].filter(Boolean).join(' ') },
      show ? { id: 'book', type: 'sheet', title: 'A page from the waiting list', from: desk.first, date: '2026-10-02', body: `WAITING LIST\n\nMrs. Carver, any morning\nDennis, after 3, NOT with ${other}\nthe twins, together!\nRosa (sister of Ana), calls back Thursday\nTed, “anything, please”\nTed again\n\nIn the margin: “Called Ted. He had found somebody else.”`, note: 'The waiting list is handwritten. Somebody on it gave up and went elsewhere.' } : { id: 'book', type: 'notice', title: 'How a free time gets filled', from: manager.first, date: '2025-09-12', body: `1. Somebody answers NO.\n2. The first person on the waiting list gets a message.\n3. No answer in 30 minutes: the next one.\n\nPlease do not help. It does it by itself.`, note: 'Free times are offered to the waiting list automatically.' },
      twice ? { id: 'form', type: 'sheet', title: `The ${t.form}, page 1 of 4`, from: 'Clipboard', date: '2019-05-06', body: `PLEASE PRINT CLEARLY\n\nName, address, phone, date of birth\n${cap(t.formAsks)}\nWhom may we call?\n\nFOR THE OFFICE:\n[  ] typed into ${t.system}\n[  ] typed into the ${t.second}\n[  ] checked`, note: 'The paper form has boxes to tick when it has been typed into two different systems.' } : chase ? { id: 'form', type: 'sheet', title: 'What is still missing', from: manager.first, date: '2026-10-02', body: `Open: ${m.asks + 11}\nOf those, asked once: 9. Twice: 14. More often: all the others.\n\n“Why do we ask for it on the day they come? Could we not ask when they book?” (handwritten, ${desk})`, note: `The list of missing papers is long, and most have been asked for several times. ${desk} wonders why nobody asks at booking.` } : { id: 'form', type: 'email', title: `Welcome to ${c.name}`, from: c.name, to: `New ${t.clients}`, date: '2026-01-08', body: `Thank you for booking!\n\nPlease fill in the ${t.form} before you come: ${t.formAsks}. It takes about five minutes, on your phone.\n\nIf you would rather do it on paper, tell us and we will have a clipboard ready.`, note: `New ${t.clients} fill in the form online before they come.` },
      { id: 'prices', type: 'sheet', title: 'Prices', from: manager.first, date: '2026-01-05', body: t.services.map((s) => `${s.name}: ${dollars(s.price)}`).join('\n'), note: 'The price list.' },
      { id: 'message', type: 'notice', title: 'What we say when we call', from: manager.first, date: '2025-04-14', body: `“Hello, this is ${c.name}. I am calling for [first name], about [day] at [time].”\n\nNOTHING ELSE. NOT WHY. NOT EVEN IF THEY ASK WHETHER IT IS SERIOUS.\nIf it is not them: “Please ask them to call us back.”`, note: 'Written rule: a call or message gives a first name, a day and a time, and nothing else.' },
      beliefMail(c),
    ];

    const truths = [];
    if (show) truths.push({
      id: 'empty', mechanism: SHOW, also: ['idle-capacity', 'weak-follow-up'], solution: 'reminders', title: `${cap(word(m.emptyWeek))} booked ${t.visits} a week that nobody uses`, data: [{ table: 'appointments', fields: ['status', 'refilled', 'reminder', 'days_ahead', 'first_visit', 'amount'] }], docs: ['reviews', 'book'],
      rootCause: `Nobody is reminded unless ${desk} finds time to call, and a free time is offered to the waiting list only if somebody gets to the notebook. The longer people wait for their ${t.visit}, the more often they do not come.`,
      debrief: `${cap(oneIn(m.gone))} booked ${t.visits} ended with nobody there, and among first ${t.visits} it was ${oneIn(m.firstGone)}. People who had been called missed ${Math.round(m.called * 100)} percent, the others ${Math.round(m.notCalled * 100)} percent. ${owner} pays for the rooms and the people either way, so nearly all of the lost money was profit.`,
      sizing: [{ label: `${cap(t.visits)} missed or cancelled and never refilled, per month (counted over 187 days)`, q: { table: 'appointments', op: 'count', where: [{ f: 'status', not: ['Kept'] }, { f: 'refilled', not: ['yes'] }] }, times: 30.4 / DAYS }, { label: `Average list price`, q: { table: 'appointments', op: 'avg', field: 'list_price' } }, { label: 'Share kept after supplies', book: 'grossShare', type: 'percent' }],
      hints: ['The calendar is full and the rooms are not. How can both be true?', `${owner} has a number in mind for people who do not come. Which system would know?`, `Ask ${desk} for the calendar. Count what became of each ${t.visit}, and look at how long ago it was booked.`],
    });
    if (twice) truths.push({
      id: 'typing', mechanism: TWICE, also: ['document-chasing', 'knowledge-bottleneck'], solution: 'feature', title: 'Everything on the clipboard is typed twice', data: [{ table: 'time_log', fields: ['task', 'from', 'to', 'minutes'] }], docs: ['form', 'reviews'],
      rootCause: `The ${t.form} is on paper, and the two systems do not share anything, so the front desk copies it by hand, twice.`,
      debrief: `About ${word(m.typing)} hours a week went into copying what people had just written down. The software they already pay for can take the form directly. It needed somebody to switch it on, and to ask what else is in the plan.`,
      sizing: [{ label: 'Hours a month spent copying from the paper form', q: { table: 'time_log', op: 'sum', field: 'minutes', where: [{ f: 'from', is: [PAPER] }], per: 'month' }, times: 1 / 60 }, { label: 'What an hour at the front desk costs', value: c.rate, type: 'money' }],
      hints: ['Look at what the front desk does between two people at the window.', 'Follow one form from the clipboard to the last place it ends up in. How often is it typed?', `There is a time log. Look at what is copied from where, and add up the minutes. Then ask ${manager} what the software can already do.`],
    });
    if (chase) truths.push({
      id: 'papers', mechanism: CHASE, also: ['duplicate-entry', 'knowledge-bottleneck'], solution: 'feature', title: `Running after the ${t.missing}`, data: [{ table: 'time_log', fields: ['task', 'minutes', 'who'] }], docs: ['form', 'reviews'],
      rootCause: `Nobody asks for the ${t.missing} when people book, only when they are standing at the desk. After that it is one phone call after another.`,
      debrief: `About ${word(m.chasing)} hours a week went into asking for the same papers again and again. The software they already pay for can ask at booking, and remind people until it has arrived.`,
      sizing: [{ label: `Hours a month spent asking for a missing ${t.missing}`, q: { table: 'time_log', op: 'sum', field: 'minutes', where: [{ f: 'task', is: [`Ask for a missing ${t.missing}`, `Ask again for the same ${t.missing}`] }], per: 'month' }, times: 1 / 60 }, { label: 'What an hour at the front desk costs', value: c.rate, type: 'money' }],
      hints: ['What does the front desk do between two people at the window?', `When do people first hear that they should bring the ${t.missing}?`, `There is a time log. Add up the minutes by task. Then ask ${manager} what the software can already do.`],
    });
    const decoys = [{ mechanism: 'knowledge-bottleneck', rebuttal: `People ask ${manager} a lot of things, as they do everywhere. Is there a record that shows how much time that takes?` }];
    if (!show) decoys.push({ mechanism: SHOW, rebuttal: `Two people on one Monday made an impression on ${owner}. Look at the whole half year in the calendar. How many hours stayed empty?` });
    if (!twice) decoys.push({ mechanism: TWICE, rebuttal: chase ? `Typing is part of the job. Look at the time log again: what takes the most minutes that nobody should have to spend?` : 'Look in the time log for something that is copied from one place to another. Is there anything?' });
    if (!chase) decoys.push({ mechanism: CHASE, rebuttal: 'Count how often anybody has to ask for a missing paper. The time log has it.' });

    return {
      facts: F, shadow, docs, truths, decoys, fill: { business: c.name, clients: t.Clients },
      surfaces: { reminders: { business: c.name, deskRate: c.rate, desk: desk.first, private: t.private, privateWhat: t.privateWhat, question: t.question, rules: { max_reminders: 2, earliest_hour: 9, latest_hour: 19, days_ahead: [1, 4] } } },
      incidents: { reminders: remindersEvents(c) },
      deal: {
        affected: { reminders: desk, feature: desk }, safeguards: t.health ? ['agreement'] : ['optout'], maxDays: 9,
        scope: [
          { id: 'discreet', name: 'Messages give a first name, a day and a time, and never a reason', days: 0.25 }, { id: 'callers', name: 'A short daily list of people who need a call instead', days: 0.5 }, { id: 'waitlist', name: 'The notebook becomes a waiting list the system can read', days: 1 }, { id: 'clipboard', name: 'A few clipboards stay, for people who want them', days: 0.25 }, { id: 'booking', name: 'People are asked at booking, not at the door', days: 0.25 },
          SCOPE.spanish, { id: 'notes', name: 'AI that writes up the notes after each visit', days: 9 }, SCOPE.voice, SCOPE.screen, SCOPE.app,
        ],
        asks: k.few('asks', [
          ...(t.health ? [{ id: 'agreement', by: manager, solutions: ['reminders'], weight: 3, line: P('ask1', ['Which company sends those messages, and has it signed our agreement? I have a blue folder, and I want to put a page into it.', `Names and times leave the building, then. Who signed for that?`]), needs: { safeguard: 'agreement' }, fix: 'Promise a signed privacy agreement with every company that sees names, before anything is sent.' }] : []),
          { id: 'discreet', by: pro, solutions: ['reminders'], weight: 2, line: P('ask2', ['What exactly will it say? Imagine it lights up on the table while the whole family is eating.', `If somebody else picks up that phone, what do they find out?`]), needs: { scope: ['discreet'] }, fix: 'Write down that a message has a first name, a day and a time, and nothing else.' },
          { id: 'callers', by: desk, solutions: ['reminders'], weight: 2, line: 'And the gentleman with the telephone on his kitchen wall? I am still calling him, am I?', needs: { scope: ['callers'] }, fix: 'Give the front desk a short daily list of people who need a call.' },
          { id: 'have', by: owner, solutions: ['feature'], weight: 2, line: `Do we have to buy something new for that? Ask ${manager}. ${manager} reads the brochures.`, needs: { fact: `${manager.id}-have` }, fix: `Ask ${manager} what the software they already pay for can do.` },
          { id: 'clipboard', by: desk, solutions: ['feature'], weight: 1, line: 'Some people will not do that on a phone. They would rather go somewhere else. Do I keep a few clipboards?', needs: { scope: ['clipboard'] }, fix: 'Keep a few paper forms for people who want them.' },
          ...(chase ? [{ id: 'booking', by: manager, solutions: ['feature'], weight: 2, line: 'When does it ask? If it asks when they are standing here, we have gained nothing.', needs: { scope: ['booking'] }, fix: 'Say that people are asked at booking, not at the door.' }] : []),
        ], 6),
      },
      about: `${t.industry} in ${c.town}. ${cap(word(c.crew.length + 1))} ${t.pros} including ${owner}, one person at the front desk, and an office manager. Open Monday to Friday, with a waiting list.`, heads: c.crew.length + 3,
    };
  },
};
