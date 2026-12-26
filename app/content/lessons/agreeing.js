import { FACES } from './pedal.js';

export default {
  why: 'Owners do not say no because of the price. They say no because of a worry that nobody answered. Find the worry, and answer that.',
  competencies: ['client'],
  outcomes: ['Hear the worry behind an objection', 'Trade instead of giving discounts', 'Give people a safe way to say yes', 'Stop talking at the right moment'],
  body: [
    `## The worry behind the words

| They say | They may mean |
|---|---|
| “It is too expensive.” | “I am not sure that it will work.” |
| “I need to think about it.” | “There is something I do not want to say.” |
| “My nephew does computers.” | “I do not know why I should trust you.” |
| “Can it do everything else too?” | “I was sold half a solution once.” |
| “My people will hate it.” | “I will have to have an awkward conversation.” |

Do not answer the sentence. Ask one more question: **“What would worry you about it?”** Then wait.`,
    `## Trade, do not discount

If you lower your price the moment somebody frowns, you have told them that the first number was not serious. If the price has to come down, **something has to go or come back**: a smaller scope, a longer timescale, an introduction to another shop, a testimonial with numbers, payment in advance.

> “I can do it for $1,200 if we leave out the messages about delays. We can add them in the spring.”

The client gets a lower price. You keep your word that the work is worth what you said.`,
    { type: 'sort', id: 'trades', ask: 'She asks for $400 off. Trade or giveaway?', bins: [{ id: 'trade', name: 'A fair trade' }, { id: 'give', name: 'A giveaway' }], items: [
      { t: '“Then we start with the texts, and leave the weekly report for later.”', bin: 'trade', why: 'Less money, less work.' },
      { t: '“All right, because it is you.”', bin: 'give', why: 'Now she wonders what it would have cost without asking.', no: 'What did you get back?' },
      { t: '“If you pay the whole amount up front, I can take 10 percent off.”', bin: 'trade', why: 'You get certainty, and she gets a better price.' },
      { t: '“If it works, will you introduce me to two other shops, and let me publish the numbers? Then I can do it.”', bin: 'trade', why: 'For somebody who is starting out, this is worth more than $400.' },
      { t: '“I will do it for less, and work a few evenings.”', bin: 'give', why: 'You pay for her discount with your evenings.', no: 'Who pays?' },
    ] },
    `## Make yes safe

A small business has been burned before. Give them a way to say yes without being brave:

- **A pilot with an end.** Four weeks, then we look at the numbers together.
- **An off switch.** Show them how to turn it off, in the first meeting.
- **A person in the middle.** For the first two weeks, Nell sees every message before it goes out.
- **No lock-in.** Their account, their data, and a page that explains how it works.`,
    { type: 'scene', id: 'talk', title: 'At the register with Rosa', who: 'rosa', people: FACES, ask: 'It is Thursday, four o’clock. You have ten minutes. You have offered to build the texts for $1,600.', steps: [
      { say: '“Sixteen hundred dollars. For text messages. My phone sends text messages for free.”', options: [
        { t: '“You are losing about $900 a month to bikes that have no hook. This should win back around $600 of it. What part of that sounds wrong to you?”', ok: 1, why: 'You moved from what it is to what it is worth, and you invited her to check your numbers.' },
        { t: '“It is really a very complex system with several parts.”', ok: 0.1, why: 'She does not care how hard it is for you. Complicated sounds expensive and fragile.' },
        { t: '“I could do it for $1,200.”', ok: 0.2, why: 'You have just lost $400, and she still does not know why she should buy it.' },
      ] },
      { say: '“Hm. Nine hundred. Where do you get that from?”', options: [
        { t: '“From Nell’s count of people she sent away: about twenty a month. I assumed that six in ten do not come back. You know them better than I do. Is that fair?”', ok: 1, back: '“…It might be more. The students do not come back.”', why: 'Her own shop, her own employee, one open assumption. She has just improved your estimate, so now it is hers too.' },
        { t: '“From my analysis of your data.”', ok: 0.3, why: 'True, and it tells her nothing. Say whose count it was.' },
        { t: '“It is the industry average.”', ok: 0, why: 'It is not, and she would have caught you.' },
      ] },
      { say: '“And what if it goes mad and texts everybody at three in the morning?”', options: [
        { t: '“It only sends between nine and six. For the first two weeks Nell sees each text before it goes. And here is the switch: this turns it off. Try it.”', ok: 1, why: 'She has told you the real worry. You answered it with three concrete things, and one she could touch.' },
        { t: '“That will not happen.”', ok: 0.1, why: 'Everybody who ever sold her something has said that.' },
        { t: '“I test everything very carefully.”', ok: 0.4, why: 'Good, but it asks for trust. A switch does not.' },
      ] },
      { say: '“My brother-in-law says that ChatGPT can do this for twenty dollars a month.”', options: [
        { t: '“He is right that it can write the text. What it cannot do by itself is know that Abe has finished a bike. That connection is the work.”', ok: 1, why: 'Respectful, true, and short. You did not run down the brother-in-law.' },
        { t: '“With respect, your brother-in-law does not understand this.”', ok: 0, why: 'She has dinner with him on Sunday.' },
        { t: '“Those tools make a lot of mistakes.”', ok: 0.3, why: 'So do yours, sometimes. Say what is different about the job instead.' },
      ] },
      { say: '“Twelve hundred, and we have a deal.”', options: [
        { t: '“For twelve hundred I can do the texts without the weekly report. Or the whole thing for sixteen, with half of it due only after four weeks, if you are happy.”', ok: 1, back: '“…Half after four weeks. All right. When do we start?”', why: 'A trade, and a safer yes. You gave her two ways to agree.' },
        { t: '“Deal!”', ok: 0.4, why: 'You have a deal. You also have $400 less for exactly the same work, and next time she will start lower.' },
        { t: '“My price is my price.”', ok: 0.3, why: 'You may be right, and you may be walking out of the door. Offer a choice.' },
      ] },
    ], end: 'Look at what moved her. It was her own number, an off switch, and a choice. The technology never came up.' },
    `## When you hear yes

Stop selling. Say thank you, agree on the first date, and write it down the same evening in a short email: what we agreed, what I need from you, what happens on Monday. More deals are lost by talking after the yes than you would believe.`,
    { type: 'quiz', id: 'after', ask: 'The owner has said yes, and you have three more slides. What do you do?', options: [
      { t: 'Close the laptop, and agree on the first step', ok: true, why: 'They have decided. Every further sentence can only raise a new question.' },
      { t: 'Show them, since you have prepared them', why: 'You prepared them for the decision, and it has been made.' },
      { t: 'Offer an extra while they are in a good mood', why: 'Now they wonder whether the first offer was complete.' },
    ] },
  ],
};
