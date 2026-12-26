// Learners: this folder describes how invented clients are put together. Reading on would spoil them for you.
//
// What every owner and every team has something to say about, whatever is wrong with the business.
import { fact, dollars, say as word, cap } from './kit.js';

/** What the owner thinks is wrong. It is always sincere, and it is never the thing to fix first. */
export const BELIEFS = {
  leads: {
    mechanism: 'too-few-leads', topics: ['leads', 'marketing', 'worries', 'goals'],
    ask: (c) => [`We need more ${c.t.customers}. Everybody says AI can run your social media now. Could you set that up for us?`, `When somebody around here searches for ${c.t.search}, I want us at the top. Can AI do that? That is the whole job, as far as I am concerned.`, 'I was told that a chatbot on the website brings in business. Is that something you do?'],
    say: (c) => [`We need more people to know about us. That is the whole problem. If more ${c.t.customers} came, everything else would sort itself out.`, `Not enough ${c.t.customers}. I drive past other places and they look busy, and I think: how do they do it?`],
    note: (c) => `${c.w.owner} thinks the business needs more ${c.t.customers}, and wants help with marketing.`,
    other: (c) => [`New ${c.t.customers}? They come. I do not think that is where the trouble is, but nobody asked me.`, `${c.w.owner} always says we need more ${c.t.customers}. I would like to do right by the ones we have.`],
    otherNote: (c, x) => `${x} does not think that a lack of new ${c.t.customers} is the trouble.`,
  },
  hands: {
    mechanism: 'understaffed', topics: ['staff', 'workload', 'worries', 'goals'],
    ask: () => ['We cannot keep up, and I cannot find anybody to hire. I was hoping that AI could be the extra person.', 'I need two more people and I can afford none. Can your AI do the work of a person? Start wherever you like.'],
    say: () => ['We are too few. Everybody is tired by Thursday. If I could find good people, I would hire two tomorrow.', 'It is hands. Not enough hands. I put an ad up in the spring and got three replies, and one of them was a joke.'],
    note: (c) => `${c.w.owner} believes there are too few people, and hopes that AI can stand in for a new one.`,
    other: () => ['Another person would be nice. Then there would be two of us doing it the slow way.', 'More people? We would have to work out what they are for first.'],
    otherNote: (c, x) => `${x} doubts that another person would solve much.`,
  },
  costs: {
    mechanism: 'cost-creep', topics: ['money', 'worries', 'goals'],
    ask: () => ['Everything costs more than it did, and at the end of the month there is nothing left. I want AI to go through the books and tell me what to cut.', 'I am paying more for everything. Can you point your AI at my bills and find me five hundred dollars a month?'],
    say: () => ['It is the costs. Insurance, rent, supplies, everything goes up, and I cannot put my prices up every time.', 'We earn enough. It just runs out through my fingers. Somebody has to tell me which of these bills I can stop paying.'],
    note: (c) => `${c.w.owner} blames rising costs for thin months, and wants AI to find savings.`,
    other: () => ['The bills are the bills. I have not seen one jump this year.', 'We already went through the bills in January. There was a magazine subscription. That was it.'],
    otherNote: (c, x) => `${x} has not seen any bill jump this year.`,
  },
  screen: {
    mechanism: 'reporting-gap', topics: ['data', 'software', 'goals', 'worries'],
    ask: () => ['I am flying blind. I want one screen that shows me how the business is doing. A friend of mine has one, and it uses AI.', 'Can AI read all our systems and send me a report every morning? I want to know what is going on in my own business.'],
    say: () => ['I never know how we are doing until the month is over. If I could see it all on one screen, I would make better decisions.', 'My friend has a screen on the wall with all the numbers. Green, red, arrows. I want to wake up and know.'],
    note: (c) => `${c.w.owner} wants a dashboard with all the numbers in one place.`,
    other: (c) => [`We have reports. I print one every month. It is under the plant on ${c.w.owner}’s desk.`, 'A screen would be nice to look at. I am not sure what anybody would do differently.'],
    otherNote: (c, x) => `${x} says there are reports already, and that nobody acts on them.`,
  },
  stars: {
    mechanism: 'reputation-leak', topics: ['reviews', 'worries', 'goals', 'marketing'],
    ask: () => ['We had a few bad reviews this year. I want AI to get us more good ones, and to answer the others.', 'Our stars went from 4.8 to 4.6, and I lie awake over it. Can AI fix our reviews?'],
    say: () => ['It is the reviews. One angry person writes something at midnight, and everybody who looks us up reads it first.', 'People decide by the stars. We lost two tenths this year, and I feel every one of them.'],
    note: (c) => `${c.w.owner} worries about online reviews, and thinks that they are turning people away.`,
    other: () => ['The reviews are mostly fine. I would read what the bad ones have in common before I worried about the stars.', 'Four point six is good. I have worked at a three.'],
    otherNote: (c, x) => `${x} thinks the reviews are mostly fine, and suggests reading what the poor ones have in common.`,
  },
  slow: {
    mechanism: 'low-performance', topics: ['staff', 'worries', 'goals'],
    ask: () => ['I think some of my people get a lot more done than others. Is there an AI that can tell me who is pulling their weight?'],
    say: (c) => [`I have a feeling about ${c.scapegoat}. Nice person. But when ${c.scapegoat} is on, things take longer. I cannot prove it.`],
    note: (c) => `${c.w.owner} suspects that ${c.scapegoat} is slower than the others, without any proof.`,
    other: (c) => [`${c.scapegoat} is as good as any of us. ${c.scapegoat} just does not talk about it.`],
    otherNote: (c, x) => `${x} rates ${c.scapegoat} as highly as anybody.`,
  },
};
const REBUT = {
  hands: 'Perhaps, one day. Before anybody is hired, find out where the hours go now, and whether all of that has to be done at all.',
  costs: 'Lay the six months side by side, line by line, as a share of sales. Which line has really moved?',
  screen: 'Suppose the screen had been there since the spring. What would they have seen on it, and what would they have done? Look for that.',
  stars: 'A rating is a symptom. Read what the poor reviews have in common, and ask yourself where that happens.',
  slow: (c) => `Compare ${c.scapegoat} with the others on the same work, before you say anything about a person. The records do not single anybody out.`,
};
export const beliefDecoy = (c, id) => ({ mechanism: BELIEFS[id].mechanism, rebuttal: id === 'leads' ? c.family.rebutLeads(c) : typeof REBUT[id] === 'function' ? REBUT[id](c) : REBUT[id] });

export function beliefFacts(c) {
  const b = BELIEFS[c.belief], x = c.w[c.doubter], tag = [b.mechanism];
  return [
    fact(c.w.owner, 'belief', b.topics, c.k.pick('belief', b.say(c)), b.note(c), { claim: true, kind: 'belief', tags: tag, trust: 0.3 }),
    fact(x, 'doubt', b.topics.filter((t) => t !== 'goals'), c.k.pick('doubt', b.other(c)), b.otherNote(c, x), { kind: 'context', tags: tag }),
  ];
}

/** Owner: goals, history, money, who decides, how they feel about AI. */
export function ownerFacts(c) {
  const { k, t, w } = c, o = w.owner, year = +c.today.slice(0, 4) - o.years, { setup, monthly } = c.budget, helper = w[c.trusted], P = (name, list) => k.pick('o-' + name, list);
  const goal = P('goal', [
    ['I want to take two weeks off and not call in once. I have not done that since we opened.', 'would like to be able to take two weeks off without calling in'],
    [`I would like to be able to pay people a little more, and still sleep. That is all. I do not need ten shops.`, 'wants to pay people better and sleep at night, not to grow for its own sake'],
    [`In five years I want somebody else to run this. It has to work without me first, and at the moment it does not.`, 'wants the business to run without them in five years'],
    [`I want it to feel the way it did when we were small, when I knew that nothing was falling on the floor.`, 'misses knowing that nothing gets forgotten'],
    [`My lease is up in two years. By then I want to know whether this is a business or a very expensive hobby.`, 'has a lease that ends in two years, and wants to know by then how healthy the business is'],
  ]);
  const past = P('past', [
    [`I started in ${year} with a loan from my aunt and a sign I painted myself. The sign was crooked for six years.`, `started the business in ${year} with a family loan`],
    [`I used to work for somebody else who did this badly. In ${year} I thought, I can do it badly too, and keep the money. We got better after that.`, `left another firm and started this one in ${year}`],
    [`${year}. The place had been empty for a while and the rent was low. People said it would not last a winter.`, `opened in ${year}, when nobody thought it would last`],
    [`My parents ran it before me. I came back to help for one summer, and that was in ${year}.`, `took over from their parents in ${year}`],
  ]);
  const tried = P('tried', [
    ['We bought a system two years ago. It could do everything, and nobody knew how. We still pay for it, I think.', 'bought a large system two years ago that nobody learned to use', 'habit'],
    ['A nephew of a friend built us something in a weekend. It worked until he went back to college.', 'had something built by a student, and it stopped working when the student left', 'owner'],
    ['Somebody sold me a phone robot once. It called my own mother “valued customer”. That was the end of that.', 'tried a phone robot once and was embarrassed by how it talked to people', 'tone'],
    ['Not really. We had a consultant in for two days who made us a binder. It is a very nice binder.', 'once paid a consultant for two days and got a binder', 'paper'],
  ]);
  const ai = P('ai', [
    ['I use it to write emails when I am angry. It is much nicer than I am. For the business I do not know what it is good for.', 'uses AI to soften emails, and does not know what it could do for the business'],
    ['I am curious, and I am suspicious. If it talks to people, they should know what it is. That much I am sure of.', 'is curious about AI, and wants people to be told when they are dealing with it'],
    ['My daughter does her homework with it, so I have seen it be very sure and very wrong. I would want somebody to check it.', 'has seen AI be confidently wrong, and wants a person to check it'],
    ['Everybody has something to sell me with AI in it. If you can show me one thing that works in this building, I will listen.', 'has heard many AI pitches, and will believe one that works here'],
  ]);
  const time = P('time', [
    [`Before the end of the year, please. In January I have to talk to the bank.`, 'wants results before a talk with the bank in January'],
    ['I would rather have something small next month than something grand next summer.', 'prefers something small soon over something big later'],
    [`There is no deadline, except that I will lose interest. I know myself. Six weeks.`, 'will lose interest after about six weeks'],
  ]);
  const compet = P('compet', [
    [`There is a chain that opened out by the highway. They are cheaper. They also do not know anybody’s name.`, 'has a cheaper chain nearby, and competes on knowing people'],
    [`There are four of us in ${c.town} who are any good, and we send each other people when we are full.`, 'is on good terms with three other local businesses in the same trade'],
    ['Somebody new opened last year with a very handsome website. I looked at it for an hour. We are better at the work.', 'has a new competitor with a better website'],
  ]);
  const price = P('price', [
    ['Our prices are fair. I look at them every January, and I call around to see what the others charge.', 'reviews prices every January against other businesses'],
    ['I put prices up in the spring, four percent. Two people said something. Two.', 'raised prices by four percent in the spring, and hardly anybody complained'],
  ]);
  const team = P('team', [
    [`I am lucky with my people. ${helper} has been here so long that we argue like family.`, `trusts ${helper} and thinks well of the team`],
    [`They are good. They cover for each other. Sometimes so well that I only hear about a problem when it is over.`, 'says that the team covers for each other, and that problems reach the owner late'],
  ]);
  const N = (x) => `${o} ${x}.`;
  return [
    fact(o, 'goal', ['goals'], goal[0], N(goal[1]), { trust: 0.4 }), fact(o, 'past', ['history', 'personal'], past[0], N(past[1]), { trust: 0.5 }), fact(o, 'tried', ['tried', 'software'], tried[0], N(tried[1]), { kind: 'constraint', trust: 0.3 }), fact(o, 'ai', ['ai', 'privacy'], ai[0], N(ai[1]), { kind: 'constraint' }),
    fact(o, 'time', ['timeline'], time[0], N(time[1]), { kind: 'constraint' }), fact(o, 'compet', ['competition'], compet[0], N(compet[1])), fact(o, 'price', ['pricing'], price[0], N(price[1])), fact(o, 'team', ['staff'], team[0], N(team[1])),
    fact(o, 'budget', ['budget'], P('budget', [`If I can see what it does, I can find ${dollars(setup)}. And no more than ${monthly} a month after that, because I have to explain it to myself every month.`, `${cap(dollars(setup))} to start. I have thought about it. And ${monthly} a month, and I will complain about it.`, `I put ${dollars(setup)} aside for this. The monthly part has to stay under ${monthly}. Those small ones are the ones that eat you.`]), `Budget: about ${dollars(setup)} to start, and no more than $${monthly} a month.`, { kind: 'constraint', when: { trust: 4 }, hint: 'Let us talk about money when I know what I would be paying for.' }),
    fact(o, 'decide', ['decision'], P('decide', [`I decide. But if ${helper} is against it, it will not happen, and you will not be told why.`, `It is my name on the check. I will ask ${helper} first, because ${helper} is usually right and never lets me forget it.`, `Me. Though I have learned to ask the people who have to use a thing before I buy it. That lesson cost me a lot.`]), `${o} decides, and listens to ${helper} and to the people who would have to use it.`, { kind: 'constraint' }),
  ];
}

/** Somebody on the team who fears for their job, or for the customers. */
export function fearFact(c, x) {
  const [line, note] = c.k.pick('fear' + x.slot, [
    ['Honestly? I am afraid that it will do half of my job badly, and that I will spend my day cleaning up after it.', 'is afraid of having to clean up after a machine that does half the job'],
    [`If ${c.w.owner} wants to replace me, I would rather hear it from ${c.w.owner} than from a computer. That is what worries me.`, 'worries about being replaced, and about hearing it last'],
    ['I like the people part. If it takes the typing, it can have the typing. If it takes the people, I am leaving.', 'likes dealing with people, and would gladly give up the typing'],
    ['Everything new here lasts for a month. Then I am the one who still has to do it by hand, only now there is a password.', 'has seen new tools come and go, and expects to be left with the work'],
  ]);
  return fact(x, 'fear', ['ai', 'worries'], line, `${x} ${note}.`, { kind: 'constraint', when: { trust: 4.5 }, trust: 0.9, hint: 'I have an opinion about that. I would want to know you a bit better first.' });
}
export const championFact = (c, x) => fact(c.w[c.trusted === x.slot ? 'owner' : c.trusted], 'who', ['decision', 'training'], c.k.pick('champ', [`Who would look after it? ${x}. If ${x} likes it, it will run. If not, nothing will save it.`, `Give it to ${x}. ${x} finds the mistakes before anybody else does.`]), `${x} should look after anything that touches this work.`, { kind: 'constraint', ask: ['who (would|should|could|will)|look after|champion|in charge|day to day'] });

/** How this owner talks when there is an offer on the table. */
export function dealLines(c) {
  const { k, budget: b } = c, P = (name, list) => k.pick('deal-' + name, list);
  return {
    problem: P('problem', ['You lost me. Which problem is this for?', 'What does this fix? Say it the way you would say it to my mother.']),
    evidence: P('evidence', ['How do you know that? I have been here every day, and I did not see it.', 'That is what somebody told you. I would like to see it for myself.', 'I hear you. Now show me something I can hold.']),
    figure: P('figure', ['And what does it cost me now, in a month? I need a number before I spend one.', 'How much money are we talking about? Roughly. But a real roughly.']),
    toogood: P('toogood', ['Nearly all of it? Nothing I ever bought did nearly all of anything.', 'I would believe half. I do not believe that.']),
    wrongtool: P('wrongtool', ['I understand the problem, and I understand the tool. I do not see what they have to do with each other.', 'How does that help with what you just told me?']),
    price: P('price', [`That is more than I put aside. ${dollars(b.setup)} is where it starts to hurt.`, `I said ${dollars(b.setup)}, and I meant it.`, `For that I could repair the roof. ${dollars(b.setup)}, I told you.`]),
    monthly: P('monthly', [`Every month, that much? I said ${b.monthly}.`, `${b.monthly} a month I can live with. This I would cancel by spring.`]),
    payback: P('payback', ['I would wait a long time to see that money again. I do not have a long time.', 'When does it pay for itself? That is too late for me.']),
    human: P('human', ['And who looks at it before it goes out? I do not want to hear about a mistake from the other side of the counter.', 'So it decides by itself? No. Not in my name.']),
    privacy: P('privacy', ['Where does all of that go, and who can read it? People trusted us with it.', `Our ${c.t.customers} gave us those details, not some company in the clouds. What happens to them?`]),
    staff: P('staff', ['Did you ask the people who have to work with it? I bought something once without asking.', 'And what do my people say? You did ask them.']),
    champion: P('champion', ['Whose job is it when you are gone? I want a name.', 'Something always goes wrong on a Friday. Who here knows what to do then?']),
    measure: P('measure', ['In a month, what do I look at to know whether it worked?', 'Give me one number that I can check myself.']),
    exit: P('exit', ['And if I want to stop? Do I get my things back?', 'Suppose I hate it. What then?']),
    time: 'We cannot wait that long.', scope: P('scope', ['That is a lot at once. Which part would you do if you could only do one?', 'Can we do one thing, and do it properly?']),
    yes: P('yes', ['All right. You told me what could go wrong before I asked, and I liked that. Let us do it.', 'Good. I understand it, and I can stop it. That is all I wanted. When do we start?', `Yes. Tell ${c.w[c.trusted]} before I change my mind.`, 'Fine. Four weeks, and then we look at the number together.']),
    no: P('no', ['I have said the same thing several times now. Let us leave it, and part as friends.', 'It is not for us. Not like this. Come back when it fits on one page.', 'I believe that you mean well. I do not believe that this is ready.']),
  };
}

/** Somebody is always selling something. It fits what the owner believes, and it proves nothing. */
export function beliefMail(c) {
  const { w, k, t } = c, to = w.owner.first, M = (from, title, body, note) => ({ id: 'mail', type: 'email', title, from, to, date: k.pick('maildate', ['2026-09-22', '2026-09-30', '2026-10-01']), body, note });
  return {
    leads: () => M('Skyline Local Ads', 'You are missing out', `Hi ${to},\n\nDid you know that 81% of ${t.customers} choose a business from the first three results? For $1,450 a month we can put you there.\n\nMost of our clients see “significant growth”. Shall I hold a spot for you until Friday?\n\nWarmly,\nJaden`, 'An ad agency wants $1,450 a month and promises “significant growth”, without a figure that could be checked.'),
    hands: () => M('RightHand Staffing', 'We found three people for you', `Hi ${to},\n\nThree good candidates, available from Monday. Our fee is 18% of the first year.\n\nBefore we talk: what would the new person do on a normal day? If you send me a list, I can tell you who fits.\n\nBest,\nMarguerite`, 'A staffing agency has candidates, and asks what the new person would do all day. Nobody has answered.'),
    costs: () => M('Prairie Mutual Insurance', 'Your policy renews in November', `Dear ${to},\n\nYour yearly premium changes from last year by +2.1%. Everything else stays the same.\n\nIf you have questions, please call.\n\nPrairie Mutual`, 'The insurance goes up by 2.1 percent.'),
    screen: () => M('Beacon Dashboards', 'Your free trial is waiting', `Hello ${to},\n\nAll your numbers on one beautiful screen. Connect your systems in minutes! $240 a month after the trial.\n\nP.S. Your last trial ended in March. You logged in 2 times.`, 'A dashboard costs $240 a month. The last free trial was used twice.'),
    stars: () => M('FiveStar Boost', 'Turn unhappy customers into five stars', `Hi ${to},\n\nFor $199 a month we send your happy customers to the review sites, and the unhappy ones to a private form. Simple!\n\nYour rating in September: 4.6. In June: 4.6.\n\nCheers,\nBlake`, 'A company offers to steer only happy customers to review sites, which the rules on reviews do not allow. The rating was 4.6 in June as well.'),
    slow: () => M('TimeTrack360', 'Know what your team is really doing', `Hi ${to},\n\nGPS, screenshots, and a daily score for every employee. Find out who is not pulling their weight. $18 per person.\n\nRyan`, 'A company sells software that watches employees all day.'),
  }[c.belief]();
}

/** Terms, scope and the questions this client will certainly ask. */
export function dealOf(c, { scope, asks, affected, safeguards = [], maxDays = 9 }) {
  const seen = new Set();
  return {
    owner: c.w.owner.id, budget: c.budget, payback: c.tier === 3 ? 3 : 4, approval: 'risky', safeguards: [...new Set(['minimum', 'no-training', ...safeguards])], affected: Object.fromEntries(Object.entries(affected).map(([s, x]) => [s, x.id])), maxDays, rounds: c.tier === 3 ? 4 : 5,
    scope: scope.filter((s) => !seen.has(s.id) && seen.add(s.id)), asks: asks.map((a) => ({ ...a, by: a.by?.id ?? c.w.owner.id })), lines: dealLines(c),
  };
}
export const SCOPE = {
  existing: { id: 'existing', name: 'Works with the software they already have', days: 1 }, spanish: { id: 'spanish', name: 'Answers in Spanish as well', days: 0.75 }, quiet: { id: 'quiet', name: 'Nothing goes out before 8 am or after 8 pm', days: 0.25 }, override: { id: 'override', name: 'The people who do the work have the last word', days: 0.5 },
  backup: { id: 'backup', name: 'A copy of everything before a setting is changed', days: 0.25 }, paper: { id: 'paper', name: 'A printed page for the wall', days: 0.25 }, compare: { id: 'compare', name: 'A group that is left alone, so that the effect can be seen', days: 0.5 },
  voice: { id: 'voice', name: 'Answers live calls with a voice', days: 8 }, screen: { id: 'screen', name: 'A screen with all the numbers', days: 4 }, social: { id: 'social', name: 'Writes and posts on social media', days: 4 }, app: { id: 'app', name: 'An app for customers’ phones', days: 14 }, everything: { id: 'everything', name: 'One new system for everything', days: 20 },
};
/** One way for the owner to say "how we know each other": used at the top of the page. */
export const months = (n) => `${word(n)} ${n === 1 ? 'month' : 'months'}`;
