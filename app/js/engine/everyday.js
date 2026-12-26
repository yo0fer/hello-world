// What gets in the way when the fix is not a program: a habit, a setting, a new colleague or advertising.
// These events fit any business, so they can tell nobody anything about a particular client.
import { personOf } from './engagement.js';
import { affectedBy, solution } from './proposal.js';

const E = (week, id, by, title, text, choices, lesson) => ({ week, id, by, title, text, choices: choices.map(([key, words, score, factor, trust, result]) => ({ id: key, text: words, score, factor, trust, result })), lesson });

export function everyday(client, p) {
  const n = client.negotiation, owner = personOf(client, n.owner), who = personOf(client, affectedBy(n, p.solution)) ?? personOf(client, p.champion) ?? client.people.find((x) => x.id !== n.owner) ?? owner, boss = owner.name.split(' ')[0], name = who.name.split(' ')[0], up = { [who.id]: 0.6 }, down = { [who.id]: -1.4 }, sour = { [owner.id]: -0.8 }, glad = { [owner.id]: 0.6 };
  if (solution(p.solution)?.build) return [];
  return {
    routine: [
      E(0, 'habit', who.id, 'The old way is quicker', `“I forgot. Twice,” says ${name}. “It was busy, and my hands just do it the old way.”`, [
        ['card', `Thank ${name} for saying so, and put one line about the new step where the work happens`, 1, 1, up, `The card is on the wall by lunch. By Friday nobody needs to read it.`],
        ['email', 'Write to everybody and explain the new routine again', 0.4, 0.88, {}, 'Two people read it. One of them was the person who already knew.'],
        ['tell', `Let ${boss} know who is not doing it`, 0, 0.7, down, `They do it when ${boss} is in the room. Nobody tells you anything any more.`]], 'People do not forget because they are careless. They forget because the old way is still easier.'),
      E(1, 'versions', who.id, 'Two people, two versions', `You find out that the new step is being done in two different ways. Both people are sure that theirs is what was agreed.`, [
        ['watch', 'Watch both for half an hour, choose with them, and write the agreed way down in three lines', 1, 1, up, 'One of the two ways turns out to be better than your own idea. The three lines are about that one.'],
        ['leave', 'Leave it. As long as it gets done', 0.4, 0.82, {}, 'It gets done, mostly. When something is missing, each of them thinks the other one has it.'],
        ['manual', 'Write a proper procedure, four pages, with a flow chart', 0.3, 0.88, { [who.id]: -0.4 }, 'It is printed, and filed.']], 'If a routine does not fit in three lines, it is not a routine yet.'),
      E(2, 'away', owner.id, 'The one who remembered is away', `${name} has two days off. On the first day nobody does the new step, because that was ${name}’s.`, [
        ['second', 'Ask who would like to be the second person, and show them while the work is running', 1, 1, glad, 'It takes twenty minutes. Now it survives a cold.'],
        ['self', 'Go in and do it yourself for two days', 0.4, 0.95, {}, 'It works, for as long as you keep coming.'],
        ['wait', `Wait until ${name} is back`, 0.2, 0.8, {}, 'Two days of the old problem, and a pile to work through.']], 'Something that depends on one person is not finished, however good that person is.'),
      E(3, 'drop', owner.id, 'Do we still need this?', `“It has been so calm lately,” says ${boss}. “Do we have to keep doing the extra step?”`, [
        ['number', 'Show the count from before and the count from last week, and let them decide', 1, 1, glad, `${boss} looks at the two numbers for a while. The step stays, and it now has a name on it.`],
        ['insist', 'Say that they have to, or it was all for nothing', 0.3, 0.9, sour, 'They agree, in the way people agree with a dentist.'],
        ['stop', 'Agree. The problem seems to be gone', 0, 0.55, {}, 'It was calm because of the step.']], 'When a fix works, the problem disappears, and with it the reason to keep going. The number has to remember for them.'),
    ],
    feature: [
      E(0, 'everybody', who.id, 'Something else moved', `The setting is on. An hour later ${name} calls: a list that was always there is gone.`, [
        ['back', 'Switch it off again, find out what else it touches, then switch it on for one person first', 1, 1, up, 'It hid one column that two people used every day. Now it does not.'],
        ['supplier', 'Call the supplier’s help line and wait for an answer', 0.5, 0.88, {}, 'They answer the next afternoon. Until then the list is on paper.'],
        ['used', `Tell ${name} that everybody will get used to it`, 0, 0.75, down, `${name} finds a way round it, and does not tell you.`]], 'Every setting was somebody’s habit. Try it with one person before everybody has it.'),
      E(1, 'gaps', who.id, 'It only works for complete records', `The feature skips every record with an empty field, and there are a lot of empty fields.`, [
        ['some', 'List the gaps, fix the ones that matter this month, and make the field required from now on', 1, 1, up, 'Forty records, one quiet afternoon, and it stays clean.'],
        ['ignore', 'Leave it. Most records are fine', 0.3, 0.8, {}, 'The ones it skips are the ones that were trouble before.'],
        ['guess', 'Fill the gaps with a sensible guess, so that it runs', 0, 0.65, sour, 'Now there are wrong facts in the system, and nobody can tell which.']], 'Clean the data you need, not all of it. And never invent any.'),
      E(2, 'update', who.id, 'The button has moved', `The supplier updated the software overnight. The button from your instructions is somewhere else now.`, [
        ['note', 'Change the one-page note, with a new picture, and show the two people who use it', 1, 1, up, 'Ten minutes. The date on the note tells the next person how old it is.'],
        ['later', 'Wait until somebody asks', 0.3, 0.85, {}, 'Nobody asks. They go back to the old way.'],
        ['angry', 'Write to the supplier and complain', 0.2, 0.9, {}, 'They thank you for your feedback.']], 'You do not own the software, so expect it to change. A short note with a date is easier to keep up than a long one.'),
      E(3, 'upgrade', owner.id, 'The bigger plan', `The supplier has noticed that ${client.short ?? client.name} is using more of the product. They offer ${boss} the next plan up, “now with AI”, for $190 a month more.`, [
        ['ask', 'Ask what it would do that the plan they have cannot, and what that would be worth in their own numbers', 1, 1, glad, `Two of the three new things are not needed here. ${boss} says no, and sleeps on the third.`],
        ['trial', 'Take the free trial and see', 0.4, 0.95, {}, 'Nobody has time to try it. It becomes a charge on the card in the second month.'],
        ['yes', 'Recommend it. More features can only help', 0, 0.9, sour, `${boss} pays $2,280 a year for a logo that glows.`]], 'You were hired to say what something is worth, and that includes other people’s offers.'),
    ],
    hire: [
      E(0, 'first', who.id, 'The first week', `The new colleague has started, and sits next to ${name} with nothing to do. Nobody had time to plan anything.`, [
        ['plan', 'Plan the first five days hour by hour: what to learn, and who shows it', 1, 1, up, 'By Thursday the first tasks are done without help.'],
        ['shadow', 'Let them watch until they feel ready', 0.4, 0.85, {}, 'They watch. It is very interesting.'],
        ['deep', 'Give them the hardest part first, so that they learn fast', 0, 0.75, down, `${name} spends two evenings putting it right.`]], 'A new person costs time before they save any. Plan that time, or the busiest people pay for it.'),
      E(1, 'ways', who.id, 'Everybody teaches it differently', 'Three colleagues have explained the same task in three ways. The new person has stopped asking.', [
        ['write', 'Have the new person write the task down as they learn it, and let the others correct it', 1, 1, up, 'The best description of that job anybody has ever made, and it was written by the newest person.'],
        ['one', `Say that only ${name} may teach from now on`, 0.5, 0.92, {}, `Clear, and one more thing on ${name}’s desk.`],
        ['sort', 'Leave them to sort it out', 0.2, 0.8, {}, 'They sort it out by guessing.']], 'Somebody who is new still sees what everybody else has stopped noticing. Use that while it lasts.'),
      E(2, 'mistake', owner.id, 'A mistake with a customer', `The new colleague promised a customer something the business does not do. ${boss} wants to know whether hiring was the right idea.`, [
        ['fix', 'Call the customer together, then find out why the right answer was hard to find', 1, 1, glad, 'The customer laughs about it. The right answer is now on the first page.'],
        ['check', 'Check everything they do from now on', 0.4, 0.85, {}, 'No more mistakes, and no more time saved.'],
        ['warn', 'Give them a warning', 0, 0.7, sour, 'They pass every question to somebody else now, to be safe.']], 'Most mistakes in the first month belong to the place, not the person.'),
      E(3, 'quiet', owner.id, 'A quiet Tuesday', `It is a slow day, and ${boss} counts what a wage costs. “Do we really need somebody all day?”`, [
        ['hours', 'Lay the hours of the day next to the work that comes in, and suggest hours that fit', 1, 1, glad, 'Five shorter days, at the times that matter. It costs less, and the new colleague prefers it.'],
        ['busy', 'Say that it will be busy again soon', 0.4, 0.95, {}, 'Probably. It is not an argument.'],
        ['tasks', 'Give the new person extra jobs so that they look busy', 0.1, 0.85, {}, 'The shelves have never been so tidy.']], 'A person is the most flexible solution, and the one that costs money every single day. Match the hours to the work.'),
    ],
    ads: [
      E(0, 'flood', who.id, 'It works, and nobody can answer', `The new advertisement is running. More people get in touch, and ${name} cannot keep up.`, [
        ['pause', 'Cut the spending in half until every inquiry gets an answer the same day', 1, 1, up, 'Fewer inquiries, and more customers.'],
        ['answer', 'Ask everybody to answer faster', 0.3, 0.8, down, 'They try. The work they are paid for waits.'],
        ['more', 'Let it run. Some of them will wait', 0, 0.65, {}, 'Some of them write a review instead.']], 'Paying for people you then keep waiting is the most expensive way to disappoint somebody.'),
      E(1, 'clicks', owner.id, 'A report full of clicks', `The advertising company sends a report. Clicks are up 240 percent. ${boss} asks whether that is good.`, [
        ['ask', 'Ask every new customer how they found the business, and count for two weeks', 1, 1, glad, 'It takes one question and a sheet of paper. A third of them came from the advertisement.'],
        ['good', 'Say yes. More is better', 0.1, 0.85, {}, 'The number goes up again next month. The bank account does not.'],
        ['tool', 'Set up a tracking tool', 0.5, 0.95, {}, 'It is working by the end of the month, for those who accept the cookies.']], 'The only number that pays the rent is customers who would not have come otherwise.'),
      E(2, 'far', who.id, 'The wrong people', `Half of the inquiries come from places the business does not serve, or ask for things it does not do.`, [
        ['narrow', 'Limit the area, and say in the advertisement what they do and what it costs from', 1, 1, up, 'Fewer inquiries again. The ones that come are the right ones.'],
        ['reply', 'Write a friendly standard answer for the others', 0.4, 0.88, {}, 'Polite, and paid for by the click.'],
        ['serve', 'Offer to serve them anyway', 0, 0.7, sour, 'Two long drives and one unhappy customer.']], 'A good advertisement keeps the wrong people away.'),
      E(3, 'double', owner.id, 'Double it?', `“It is going well,” says ${boss}. “Shall we put in twice as much?”`, [
        ['cost', 'Work out what one extra paying customer has cost, and compare it with what one is worth', 1, 1, glad, 'The first half of the money did nearly all the work. It stays as it is.'],
        ['small', 'Raise it a little and look again in a month', 0.6, 1, {}, 'Careful, and still a guess.'],
        ['yes', 'Yes. Never change a winning team', 0, 0.85, {}, 'The second half buys the people who were hardest to convince.']], 'The first dollars reach the people who were nearly there. Each further dollar has to work harder.'),
    ],
  }[p.solution] ?? [];
}
