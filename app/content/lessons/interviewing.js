import { PEDAL } from './pedal.js';

export default {
  why: 'The most valuable hour of any project is the one where somebody tells you how the work really happens. People will, if you ask well. This lesson shows how, then lets you try it on Nell.',
  competencies: ['discovery'],
  outcomes: ['Turn a yes-or-no question into one that gets a story', 'Recognize when you are selling instead of listening', 'Learn how work happens from somebody who has no time', 'Bring your own interview guide to a first visit'],
  body: [
    `## Why people do not tell you

Nobody hides the problem on purpose. It stays hidden for ordinary reasons:

- **They have stopped seeing it.** A workaround that is six years old feels like part of the job.
- **They told somebody once**, and nothing happened.
- **They answer the question you asked.** Ask whether everything is fine and you will hear that it is.
- **It might make them look bad**, or a colleague.
- **They think you came to hear about computers.**

So the owner tells you about the thing they want to buy, and the person at the front desk mentions the real problem in half a sentence, on the way to the kettle.`,
    `## Ask for stories, not opinions

A closed question is a question with a short answer already inside it. People are polite, so they agree with it.

| Instead of | Ask |
|---|---|
| Do you have trouble with the phones? | What happens when the phone rings and you are busy? |
| Is the software slow? | Show me how you did the last one. |
| Would a chatbot help? | Tell me about the last time a customer was unhappy. |
| How many a week, roughly? | How would you find out? Is it written down somewhere? |

Three phrases do most of the work: **“Walk me through…”**, **“Tell me about the last time…”** and **“What happens then?”**. The last time is better than usually. “Usually” is a theory. “Last Tuesday” is evidence.`,
    { type: 'sort', id: 'which', ask: 'What will each of these get you?', bins: [{ id: 'story', name: 'A story' }, { id: 'yes', name: 'A polite yes' }, { id: 'guard', name: 'A raised guard' }], items: [
      { t: 'What was yesterday like, from when you opened the door?', bin: 'story', why: 'A specific day, in order. Details fall out by themselves.' },
      { t: 'So you’d save a lot of time if this was automatic, right?', bin: 'yes', why: 'Your answer is already in the question. They only have to agree.', no: 'Could they say no to this without being rude?' },
      { t: 'Why didn’t you just write it down?', bin: 'guard', why: 'It sounds like blame, whatever you meant.', no: 'How would you feel if a stranger asked you this?' },
      { t: 'When was the last time that went wrong? What did you do?', bin: 'story', why: 'One real event, and what a person did about it.' },
      { t: 'Do customers complain?', bin: ['yes', 'guard'], why: '“Not really.” Some say it to be polite, and some because they feel accused. Either way it is the end of the story.', no: 'What is the shortest possible answer?' },
      { t: 'We could build you an assistant that does all of this.', bin: ['guard', 'yes'], why: 'You have started selling. Some will nod, and some will defend how they work. Nobody tells you any more about it.', no: 'Is this a question at all?' },
    ], why: 'Two or three open questions about real days will teach you more than twenty about opinions.' },
    `## Four habits

**Wait.** After an answer, count to three. The second sentence is where the good part is. Nobody in this simulator can hear you wait, so type “go on”, “and then?” or “why is that?” instead.

**Follow the thing, not your list.** If somebody says “I call people when it gets quiet”, your next question is about quiet, whatever your notes say.

**Go up, down and across.** The owner knows the goals. The people at the desk know what happens. The bookkeeper knows what it costs. Ask all three about the same thing and listen for where the stories differ. The difference is usually the finding.

**Do not solve anything yet.** The first idea you say out loud ends the interview. Write it down and ask another question.`,
    { type: 'talk', id: 'nell', title: 'Your turn: talk to Nell', client: PEDAL, person: 'nell', limit: 10, ask: `Rosa, who owns Pedal & Post, wants an AI booking assistant. Before you say anything about that, you have a few minutes with Nell at the front desk. She answers what you ask, the way real people do. Type your own questions, and stay with an answer when there is more in it.`, goals: [
      { fact: 'n-ready', ask: 'How does a customer find out that their bike is ready?', found: 'Nell calls when it gets quiet. That can take days.' },
      { fact: 'n-full', ask: 'What happens on the busiest days?', found: 'The hooks are full and people are sent away.' },
      { fact: 'n-rings', ask: 'What do people call the shop about?', found: 'Half the calls are “is my bike ready?”' },
    ], after: `Look at what you have now. The owner asked for help with booking. Nell has just told you that booking is not the problem: finished bikes stand on hooks because nobody has told the customer, so there is no room for the next one.

She did not say it like that. She said she calls people when it gets quiet. **Joining the sentences is your job.**` },
    `## What to do with what you hear

Write down the exact words, and who said them. Then sort each note into one of three piles:

- **Something they saw.** “Yesterday a dad came for a bike that was finished on Thursday.”
- **Something they believe.** “We turn a bike round in two days.”
- **Something they want.** “One of those booking assistants.”

Beliefs and wishes are worth hearing. They tell you what the person cares about, and what you will have to prove. They are not evidence.`,
    { type: 'quiz', id: 'belief', ask: 'Rosa says: “We turn a bike round in two days.” What do you do with that?', options: [
      { t: 'Write it down as her view, and check it in the repair tickets', ok: true, why: 'It may be true of the repair and false for the customer. The tickets will tell you which.' },
      { t: 'Use it in your proposal, since she is the owner', why: 'If it is wrong, your whole proposal is wrong, and she will find out after she has paid.' },
      { t: 'Tell her that Nell says otherwise', why: 'You have just told everybody in the shop that talking to you is risky.' },
    ] },
    { type: 'write', id: 'guide', title: 'Your interview guide', keep: 'Interview guide', rows: 12, ask: 'Write the eight to ten questions you will take on a first visit to any small business. Group them if you like: the owner, the people at the desk, the person who does the books. You will use this with real people, so write them the way you would say them.', outline: `For the owner
1. 
2. 
3. 

For the people who do the work
4. 
5. 
6. 

For whoever does the books
7. 
8. `, checks: [{ name: 'At least 60 words', min: 60 }, { name: 'Asks about a last time, or to be walked through something', has: 'last time|walk me through|show me|yesterday|last week' }, { name: 'Does not mention AI, a chatbot or automation', not: '\\bAI\\b|chat ?bot|automat|\\bGPT\\b' }], own: ['None of my questions can be answered with only yes or no', 'I would be happy to be asked these myself'], looks: ['Every question is open and about real events', 'It asks where a claim could be checked in records', 'It ends by asking who else to talk to'], after: 'Print it, or keep it on your phone. After three visits you will not need it, and you will still be glad you have it.' },
  ],
  sources: ['The habit of asking about past events instead of opinions is described well in Rob Fitzpatrick’s book *The Mom Test*.'],
};
