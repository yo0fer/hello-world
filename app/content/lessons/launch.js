import { FACES } from './pedal.js';

export default {
  why: 'Most automations do not fail. They are quietly ignored. Whether somebody uses what you built is decided in the first week, and mostly by things that are not technical.',
  competencies: ['change'],
  outcomes: ['Go live in three steps instead of one', 'Win over the person whose day changes most', 'Write a first-week plan that fits on a card', 'Tell a real problem from a bad morning'],
  body: [
    `## Three steps to live

1. **In the shadow.** The program runs on real events, but its results go only to you. For a few days you compare what it *would have* done with what people did. Nobody is at risk, and you will find things that no test found.
2. **With a hand on it.** It prepares, a person sends. Nell sees the text, presses OK or changes it. Count how often she changes it.
3. **By itself**, with a daily list of what it did and what it left for people.

Move on when the numbers say so, not when the calendar does. “When Nell has changed fewer than 3 of the last 100” is a good rule.`,
    { type: 'order', id: 'steps', ask: 'Put the launch of the “bike is ready” texts in order.', items: [
      { t: 'Agree with Rosa and Nell on the number that has to be reached', why: 'Choose the number before anybody has seen a result. Later, everybody picks one that fits.' },
      { t: 'Run it for a week without sending anything, and compare', why: 'As long as nothing is sent, a mistake costs nothing.' },
      { t: 'Show Nell where the off switch is', why: 'Before the first real text, and not after the first problem.' },
      { t: 'Nell approves every text before it goes out', why: 'The first real texts all go past a person.' },
      { t: 'It sends by itself, and Nell gets a list at the end of the day', why: 'Only when she has approved enough of them to trust it.' },
      { t: 'After four weeks, look at the numbers together', why: 'Now you can compare with the number that you agreed on at the start.' },
    ], why: 'The off switch comes before the first real text. People relax when they know how to stop something.' },
    `## The person whose day changes

There is always one person whose work changes the most. At Pedal & Post it is Nell. She may be thinking: *Is this here to replace me? Will I be blamed when it is wrong? Does anybody see that I now have two systems?*

What helps:

- **Ask her before you build.** Her exceptions become your rules. It is much harder to dislike something you designed.
- **Take the worst part of her day first**, not the part that saves the owner most.
- **Give her the last word.** She can stop it, change the wording, and mark a mistake with one click.
- **Say out loud what happens to her job**, and get the owner to say it, not you.`,
    { type: 'scene', id: 'nell', title: 'Monday morning, week one', who: 'nell', people: FACES, ask: 'The program is live, and Nell approves each text. It is ten past nine.', steps: [
      { say: '“I had fourteen of these to click this morning. It would have been quicker to call them.”', options: [
        { t: '“Show me. Which of the fourteen did you change?” … “None? Then from tomorrow those can go by themselves, and you only see the unusual ones.”', ok: 1, back: '“Oh. Yes, that would be better.”', why: 'You looked at the facts together and took work off her the same day.' },
        { t: '“It is only for two weeks.”', ok: 0.3, why: 'True. She hears that her time does not matter.' },
        { t: '“You will get used to it.”', ok: 0.1, why: 'People do get used to things. Mostly to not using them.' },
      ] },
      { say: '“It texted Mrs Alvarez that her bike is ready. It is not. The saddle is still missing.”', options: [
        { t: '“Thank you for catching it. I will call her myself now. Then can you show me how you knew about the saddle?”', ok: 1, back: '“Abe writes it on the ticket. In pencil.”', why: 'First the customer, then the cause. And the cause is a real one: the program does not know what Abe writes in pencil.' },
        { t: '“That should not happen. Are you sure?”', ok: 0.1, why: 'She has just told you about a mistake. Do this once and she will never do it again.' },
        { t: '“I will look into it.”', ok: 0.4, why: 'And Mrs Alvarez is already on her bus to the shop.' },
      ] },
      { say: '“Rosa said that with this thing we might not need somebody on the desk on Saturdays any more.”', options: [
        { t: '“I did not build it for that, and I will talk to Rosa today. She should tell you herself what her plan is.”', ok: 1, why: 'Honest, and you do not promise what is not yours to promise. Then really talk to Rosa: this sentence can kill the project.' },
        { t: '“Do not worry, your job is safe.”', ok: 0.2, why: 'You cannot know that. If it turns out to be wrong, you lied to her.' },
        { t: '“That is between you and Rosa.”', ok: 0.4, why: 'Correct, and cold. You are part of the reason for the question.' },
      ] },
      { say: '“A man called. He never gave us permission to text him, he says.”', options: [
        { t: '“Then we stop, for him, right now. Here is the button. And let us check what the ticket says about texting.”', ok: 1, why: 'Stop first. Then look at the cause: does every ticket ask whether texting is all right?' },
        { t: '“It is only about his own bike, that is allowed.”', ok: 0.3, why: 'You may even be right. He asked you to stop, and that settles it.' },
        { t: '“Tell him it was a mistake.”', ok: 0.2, why: 'It was not a mistake. It was a missing question on the ticket, and it will happen again tomorrow.' },
      ] },
    ], end: 'Every one of these sentences was worth more to you than a test. Nell will only keep saying them if something happens when she does.' },
    `## The first week on a card

- **Who** looks at the list every day, and when. One name.
- **What to do** when something looks wrong: stop it, then call this number.
- **One number** on the wall: bikes texted the same day.
- **Two short visits**, on day two and day five. Stand next to the person, and do not touch the mouse.
- **One improvement** by Friday that came from them. Tell everybody whose idea it was.`,
    { type: 'quiz', id: 'bad-morning', ask: 'On day three, somebody says: “It never works.” What do you do?', options: [
      { t: 'Ask for the last time it did not work, and look at that one together', ok: true, why: 'It is the same question as in the interview. “Never” usually turns out to be one bad example, and now you can fix it.' },
      { t: 'Show them the statistics: it worked 97 times out of 100', why: 'You may be right, and you have not helped. Look at the three.' },
      { t: 'Offer more training', why: 'Perhaps later. First find out what happened.' },
    ] },
    { type: 'write', id: 'card', title: 'Your first-week card', keep: 'First-week plan', rows: 10, ask: 'Write the card for Pedal & Post, or for a project of your own. Somebody who was not at the meeting should be able to follow it.', outline: `Who checks it every day, and when: 

If something looks wrong: 

How to switch it off: 

The one number we watch: 

What still goes to a person: 

My visits: `, checks: [{ name: 'At least 50 words', min: 50 }, { name: 'Says how to switch it off', has: 'switch it off: *\\n? *\\S' }, { name: 'Has a name or a role in it', has: 'Nell|Rosa|Abe|owner|manager|desk|[A-Z][a-z]+ (checks|looks|calls|rings)' }], own: ['It fits on one card', 'It says who, not “somebody”'] },
  ],
};
