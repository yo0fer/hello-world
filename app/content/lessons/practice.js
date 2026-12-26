const FACES = { marco: { name: 'Marco', look: { skin: '#d8a27a', hair: 'dark', style: 'short', top: '#5b3a1e', extra: 'beard' }, ground: '#5b3a1e' } };

export default {
  why: 'You can now find problems and solve them. To live from it, or to do it regularly for free without burning out, you also need a steady trickle of people, clear agreements, and the ability to say no.',
  competencies: ['client'],
  outcomes: ['Find the next client without advertising', 'Know what belongs in an agreement', 'Set aside enough for taxes, insurance and quiet weeks', 'Say no and stay friends'],
  body: [
    `> The parts about contracts, taxes and insurance are a starting point for a conversation with a professional, not advice. An hour with an accountant and an hour with a lawyer at the beginning are well spent. Small Business Development Centers offer free consulting.

## Where the next one comes from

Not from cold emails. From being useful in public, where owners already are:

- **The last client.** “Who do you know with the same problem?” Ask on the day when they are happiest.
- **Your workshop.** Every month a few people see that you can explain things and do not push. One of them will call you.
- **The people they already trust.** Bookkeepers, web designers, the chamber of commerce, the local SBDC. A bookkeeper knows twenty shops that are drowning in paper.
- **One kind of business.** After three dentists, the fourth has heard of you, and you know their problems before they tell you. You do not have to decide this today. Watch where you are asked twice.`,
    { type: 'quiz', id: 'next', ask: 'You have one free afternoon a week for finding new clients. What do you do with it?', options: [
      { t: 'Have coffee with one bookkeeper or shop owner each week, and run a small workshop once a month', ok: true, why: 'Fifty conversations a year with people who know many others.' },
      { t: 'Post about AI every day', why: 'Mostly other people who sell AI will read it.' },
      { t: 'Send a thousand emails with a tool', why: 'You would be doing exactly what you advise your clients against.' },
    ] },
    `## The agreement

A page or two in plain language is enough for a small project. What belongs in it:

- What you do and what you do not do, and when it is finished
- What it costs, when it is paid, and what happens with extra wishes
- What you need from them, and by when
- **Who owns what**: normally they own what you make for them, and you may use your general building blocks again
- **Data**: what you see, where it is stored, when you delete it
- What you promise, and what you cannot promise: “It will make mistakes. This is how we catch them.”
- A limit on what you can be held liable for
- How either side can end it, and what is handed over then
- Whether you may talk about it`,
    { type: 'sort', id: 'clauses', ask: 'Your new client’s lawyer has sent changes. Which can you live with?', bins: [{ id: 'ok', name: 'I can live with it' }, { id: 'talk', name: 'Talk about it first' }], items: [
      { t: 'Everything you create for the project belongs to the client once it is paid for', bin: 'ok', why: 'Usual and fair. Just make sure that your own reusable parts are left out.' },
      { t: 'You are liable without limit for all damage of any kind', bin: 'talk', why: 'One mistake could cost you your home. Limit it to an amount, such as what they have paid you, and have insurance.', no: 'What is the worst that could happen to you?' },
      { t: 'You guarantee that the system makes no errors', bin: 'talk', why: 'Nobody can promise this. Promise how errors are caught, and how quickly you react.', no: 'Can you keep this promise?' },
      { t: 'You delete all their data within 30 days after the end', bin: 'ok', why: 'You should want to do this anyway. Put the date in your calendar.' },
      { t: 'You may not work for any other company in the state for two years', bin: 'talk', why: 'You would have no business left. Offer not to use their confidential information, and not to tell competitors about them.', no: 'How would you live in those two years?' },
      { t: 'Payment within 30 days of the invoice', bin: 'ok', why: 'Normal. Ask for a part of it in advance, all the same.' },
    ] },
    `## The money side

As a contractor, nobody deducts anything for you. That is also true for a partner’s stipend: OpenWorks describes partners as contractors.

- **Taxes.** Put aside 25 to 30 percent of everything that comes in, on the day it comes in, until an accountant has given you your own number. Self-employment tax for Social Security and Medicare comes on top of income tax, and it is usually paid four times a year.
- **Insurance.** Ask about professional liability, which is also called errors and omissions, and about cyber insurance. Larger clients will ask for proof.
- **A separate bank account.** It saves you a week every spring.
- **Quiet weeks.** If you are paid for 20 days a month, something is wrong. Finding clients, learning, bookkeeping and being ill take up about 40 percent of your time.`,
    { type: 'number', id: 'rate', ask: 'You need $5,000 a month for yourself, after taxes. You put aside 30 percent for taxes, and you have $400 a month in costs. How much has to come in?', unit: '$', answer: (5000 / 0.7) + 400, within: 60, hint: '$5,000 is 70 percent of what? Then add the costs.', near: [{ v: 5000 * 1.3 + 400, within: 20, say: 'Thirty percent of what comes in, not of what is left. Divide by 0.7.' }], why: 'About $7,540. With twelve paid days a month, that is about $630 a day. Now you know why $300 for four days does not work.' },
    { type: 'number', id: 'days', ask: 'You charge $600 a day. How many paid days a month do you need for that?', unit: 'days', answer: ((5000 / 0.7) + 400) / 600, within: 0.4, hint: '$7,540 divided by $600.', why: 'Between twelve and thirteen. There is not much room left for four full days of free help every month. If you want to become a partner, do this sum together with the stipend, and remember that $8,000 is the **maximum**. How it is calculated has not been published.' },
    { type: 'scene', id: 'no', title: 'The request you should turn down', who: 'marco', people: FACES, ask: 'Marco owns two restaurants and was sent by a good client. He is friendly, and in a hurry.', steps: [
      { say: '“You did that thing for Rosa. I want the same, but bigger. An AI that takes all orders, does the bookings and answers the reviews. By the fifteenth.”', options: [
        { t: '“I would like to see the restaurant first. What is hurting most at the moment?”', ok: 1, back: '“The phone. On Friday nights nobody can pick it up.”', why: 'Out of three wishes and a date came one real problem.' },
        { t: '“The fifteenth is tight, but I will try.”', ok: 0, why: 'You have just agreed to something that nobody has understood, including you.' },
        { t: '“That is impossible.”', ok: 0.4, why: 'Probably true. And he will find somebody who says that it is not.' },
      ] },
      { say: '“And the reviews: it should write some good ones too. Everybody does it.”', options: [
        { t: '“I do not do that. It is against the law, and if it comes out, you are the one in the newspaper. What I can do is ask every guest for an honest one.”', ok: 1, why: 'A clear no, his own interest, and something better in its place.' },
        { t: '“We can talk about that later.”', ok: 0.2, why: 'He heard “maybe”. Next month he will ask when it is coming.' },
        { t: '“That is unethical.”', ok: 0.5, why: 'Right. And now he feels judged and stops listening. Tell him what it could cost him.' },
      ] },
      { say: '“All right. But I pay when it works. No contract, we are friends of friends.”', options: [
        { t: '“Because we are friends of friends, I like to write it down: one page. A small first step for the phone on Fridays, half in advance, and you can stop after four weeks.”', ok: 1, back: '“One page? I can read one page.”', why: 'You kept your terms and made them small enough to agree to.' },
        { t: '“Fine, I trust you.”', ok: 0.1, why: 'In six weeks you will each remember something different.' },
        { t: '“Then I am afraid I cannot help you.”', ok: 0.5, why: 'Better than giving in. But you had one more good offer to make first.' },
      ] },
      { say: '“You know what, my cousin says he can do all of it for five hundred.”', options: [
        { t: '“Then let him show you one Friday. If the phone is still ringing in November, call me. Here is my number.”', ok: 1, why: 'Friendly, calm, and the door stays open. You will hear from him in November.' },
        { t: '“I could do it for six hundred.”', ok: 0, why: 'You have found a client who changes the terms every ten minutes, and you are paying for the privilege.' },
        { t: '“Your cousin has no idea.”', ok: 0, why: 'That may be. They will both remember that you said it.' },
      ] },
    ], end: 'You left without a job, with your terms intact and on good terms with him. Some of the best decisions in a practice are the jobs you did not take.' },
    { type: 'write', id: 'intro', title: 'What you do, on half a page', keep: 'What I do', rows: 9, ask: 'Write the text that a bookkeeper could pass on to a shop owner. Who you help, with what, how it goes, what it costs to begin, and one real result if you have one.', checks: [{ name: 'Between 60 and 170 words', min: 60, max: 170 }, { name: 'Says how it begins', has: 'first|start|begin|visit|hour|coffee' }, { name: 'No jargon', not: 'LLM|agentic|RAG|synerg|leverag|cutting|transform|solutions provider|end-to-end' }], own: ['A shop owner would know after ten seconds whether it is for them', 'It promises nothing that I cannot keep'] },
  ],
  sources: ['Taxes: [the IRS for the self-employed](https://www.irs.gov/businesses/small-businesses-self-employed/self-employed-individuals-tax-center)', 'Free consulting: [find a Small Business Development Center](https://americassbdc.org/find-your-sbdc/)'],
};
