const at = (day, hour, minute) => new Date(2026, 7, day, hour, minute);
const REQUESTS = () => [
  ['When', 'Name', 'Email', 'What is wrong?', 'Status'],
  [at(17, 18, 5), 'Ana Ruiz', 'ana@mail.example', 'The front brake squeals.', 'drafted'],
  [at(17, 21, 40), 'Ben Okoro', 'ben@mail.example', 'Flat tire again, this time the rear one.', ''],
  [at(18, 7, 15), 'Chloe Park', '', 'Do you do tune-ups before Saturday?', ''],
  [at(18, 8, 2), 'Dev Shah', 'dev@mail.example', 5550142, ''],
  [at(18, 8, 30), 'Elena Voss', 'elena@mail.example', 'Something clicks when I pedal.', ''],
];
const PRICES = (flat = 48) => [['Word', 'Job', 'Price'], ['flat', 'Flat tire, with a new tube', flat], ['brake', 'Brakes, plus parts', 88], ['tune', 'Tune-up', 95], ['wheel', 'Wheel truing', 40]];
const office = () => ({ sheets: { Requests: REQUESTS(), Prices: PRICES() } });
const to = (state, name) => state.drafts.filter((d) => d.to === `${name}@mail.example`), status = (state, row) => String(state.sheets.Requests[row]?.[4] ?? '').trim();

const KEY = 'key-from-the-safe', JOBS = ['Flat tire, with a new tube', 'Brakes, plus parts', 'Tune-up', 'Wheel truing'];
/** Answers in the shape in which OpenAI's Responses API answers, without its library. */
const openai = (says, { code = 200, thinks = true } = {}) => (url, o) => {
  if (url !== 'https://api.openai.com/v1/responses' || String(o.method).toLowerCase() !== 'post') return { code: 404, body: { error: { message: 'Not found.' } } };
  if (o.headers?.Authorization !== `Bearer ${KEY}`) return { code: 401, body: { error: { message: 'Incorrect API key provided.' } } };
  if (code !== 200) return { code, body: { error: { message: 'Rate limit reached. Please try again later.' } } };
  return { body: { id: 'resp_1', status: 'completed', output: [...(thinks ? [{ id: 'rs_1', type: 'reasoning', summary: [] }] : []), { id: 'msg_1', type: 'message', role: 'assistant', content: [{ type: 'output_text', text: says, annotations: [] }] }] } };
};
const sent = (state) => { try { return JSON.parse(state.asked[0].options.payload); } catch { return null; } };
const CLICKS = 'Something clicks when I pedal.';

const DRAFTS = `const STATUS = 5;   // the fifth column

function draftAnswers() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;   // another run is already at it

  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName('Requests');
  const rows = sheet.getDataRange().getValues();
  const prices = book.getSheetByName('Prices').getDataRange().getValues().slice(1);

  for (let i = 1; i < rows.length; i++) {
    const [when, name, email, problem, status] = rows[i];
    if (status) continue;
    const note = (text) => sheet.getRange(i + 1, STATUS).setValue(text);
    if (!email) { note('no email'); continue; }
    try {
      GmailApp.createDraft(email, 'Your bike at Pedal & Post', answer(name, problem, prices));
      note('drafted');
    } catch (e) {
      console.log(\`Row \${i + 1}: \${e.message}\`);
      note('look at this');
    }
  }
}

function answer(name, problem, prices) {
  const first = String(name).split(' ')[0];
  const text = String(problem).toLowerCase();
  const hit = prices.find(([word]) => text.includes(word));
  const price = hit
    ? \`\${hit[1]}: $\${hit[2]}.\`
    : 'Abe will look at your bike first and write you an estimate. Looking costs nothing.';
  return \`Hi \${first},\\n\\nthank you for writing. \${price}\\n\\nCome by from Monday to Friday, 9 to 6, or on Saturday, 9 to 4.\\n\\nNell, Pedal & Post\`;
}`;

const JOB = `function jobFor(problem, jobs) {
  const key = PropertiesService.getScriptProperties().getProperty('OPENAI_KEY');
  if (!key) return null;

  const response = UrlFetchApp.fetch('https://api.openai.com/v1/responses', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: \`Bearer \${key}\` },
    payload: JSON.stringify({
      model: 'gpt-6.2-sol',
      instructions: \`Which job does this bike need? Answer with one of these names and nothing else: \${jobs.join(' | ')}. If none of them fits, answer: none\`,
      input: String(problem),
    }),
    muteHttpExceptions: true,   // let me look at the answer, do not stop
  });
  if (response.getResponseCode() !== 200) return null;

  const data = JSON.parse(response.getContentText());
  const message = data.output.find((part) => part.type === 'message');
  const text = message ? message.content[0].text.trim() : '';
  return jobs.includes(text) ? text : null;
}`;

const csv = (rows) => rows.map((r) => r.map((v) => { const t = v instanceof Date ? `${v.getMonth() + 1}/${v.getDate()}/${v.getFullYear()} ${v.getHours()}:${String(v.getMinutes()).padStart(2, '0')}` : String(v); return /[",]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(',')).join('\n');

export default {
  why: 'A program on your laptop helps nobody when the laptop is closed. Before your first real project, decide where the program lives, in whose account, and who can switch it off.',
  competencies: ['automation', 'change'],
  outcomes: ['Choose the simplest place that can do the job', 'Repair a script that lives in a client’s own Google account', 'Make sure it never writes to the same customer twice', 'Put it live, and notice when it has stopped'],
  body: [
    `## Five places, from simple to demanding

| Where | Good for | What it costs them |
|---|---|---|
| **A setting** in software they already use | Reminders, receipts, an answer when nobody picks up | Often nothing |
| **ChatGPT** or another assistant | Drafts and answers that a person asks for, a list every Monday | A seat, about $25 a month for each person |
| **A script** in their Google or Microsoft account | Forms, spreadsheets, drafts in the mailbox, something every night | Nothing, within limits |
| **An automation service** such as Zapier, Make or n8n | Joining two services that both have a connector | Free for a little, then from about $10 to $30 a month |
| **A small program on a host** | A webhook, your own MCP server, heavier work | Often a few dollars a month, and somebody who looks after it |

Begin at the top, and stop at the first one that can do the job. Whichever it is, it runs **in the client’s account, on the client’s card**. You are a guest there.`,
    { type: 'sort', id: 'place', ask: 'Where would you put each of these?', bins: [{ id: 'setting', name: 'A setting' }, { id: 'assistant', name: 'ChatGPT' }, { id: 'script', name: 'A script' }, { id: 'service', name: 'An automation service' }, { id: 'host', name: 'A program on a host' }], items: [
      { t: 'A church office gets sign-ups in a Google Form. Every evening, somebody writes the same email to each of them.', bin: 'script', why: 'Form, spreadsheet and mailbox are all in one Google account. A script there reaches all three.' },
      { t: 'The dentist’s booking software can text reminders. Nobody has switched it on.', bin: 'setting', why: 'Ten minutes, and there is nothing for you to look after.', no: 'Read the first sentence again.' },
      { t: 'Now and then, Nell wants help with the answer to an angry email.', bin: 'assistant', why: 'It happens at odd times, and a person asks for it and reads it.', no: 'Does this happen by itself, or because a person asks?' },
      { t: 'Each order in the online shop should become an entry in the bookkeeping software. A service has a connector for both.', bin: 'service', why: 'Somebody else has built both ends and keeps them working. That is worth the monthly fee.', no: 'What does the last sentence offer you?' },
      { t: 'A texting service calls an address on the internet whenever a customer writes, and wants an answer within seconds.', bin: 'host', why: 'Something has to be awake, day and night, at a public address.', no: 'Who picks up when it rings at 3 in the morning?' },
      { t: 'Every night, somebody should be told which rows of a Google spreadsheet have no phone number.', bin: 'script', why: 'A few lines in the spreadsheet itself, started by a clock.' },
    ] },
    `## A script inside a spreadsheet

Every Google spreadsheet has room for programs: **Extensions, Apps Script**. Such a script may read the spreadsheet, write drafts in the mailbox and look into the calendar, and a clock can start it. It needs no server and no password. With Microsoft 365, the counterpart is Power Automate, which comes with the business plans.

The language is JavaScript. You do not have to learn a second language for this. You have to **read** it, and to know what to check, whoever wrote it.

| Python | JavaScript |
|---|---|
| \`def greet(name):\` and indented lines | \`function greet(name) { … }\` |
| \`if a == b and not c:\` | \`if (a === b && !c) { … }\` |
| \`for row in rows:\` | \`for (const row of rows) { … }\` |
| \`None\`, \`True\` | \`null\`, \`true\` |
| \`f"Hi {name}"\` | \`\` \`Hi \${name}\` \`\` |
| \`try: … except Exception as e:\` | \`try { … } catch (e) { … }\` |
| \`x = 5\` | \`const x = 5\`, or \`let\` if it changes |

One trap has caught everybody at least once: **a spreadsheet counts its rows from 1, and the program counts from 0.** \`rows[3]\` is the fourth row, so it is \`getRange(4, …)\`.`,
    { type: 'lab', script: true, id: 'evening', title: 'The evening mail at Pedal & Post', keep: 'A script that drafts answers', kept: 'A script for a Google account. It reads requests from a spreadsheet, looks up the price, and writes each answer as a draft for a person to read. Written for the invented shop Pedal & Post, and tested in a practice office with everything that goes wrong on a normal day:', wanted: ['draftAnswers'], office, task: `On the shop’s website, people can write what is wrong with their bike. Each request becomes a row in the sheet “Requests”. In the evening, Nell answers them one by one and looks up the prices.

This script writes the answers as **drafts** into the shop’s mailbox. Nell reads them and presses send. It works on a good day. Make it work on a normal one:

- A request with something in the column “Status” is finished. Leave it alone.
- Write \`drafted\` into the status when the draft is there, so that a second run does not write again.
- Without an email address there is no draft. Write \`no email\` instead.
- When one row goes wrong, write \`look at this\` into its status and go on with the next.
- When another run is already at work, do nothing.`, starter: `function draftAnswers() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName('Requests');
  const rows = sheet.getDataRange().getValues();   // rows[0] has the headings
  const prices = book.getSheetByName('Prices').getDataRange().getValues().slice(1);

  for (let i = 1; i < rows.length; i++) {
    const [when, name, email, problem, status] = rows[i];
    GmailApp.createDraft(email, 'Your bike at Pedal & Post', answer(name, problem, prices));
  }
}

function answer(name, problem, prices) {
  const first = name.split(' ')[0];
  const hit = prices.find(([word]) => problem.toLowerCase().includes(word));
  const price = hit
    ? \`\${hit[1]}: $\${hit[2]}.\`
    : 'Abe will look at your bike first and write you an estimate. Looking costs nothing.';
  return \`Hi \${first},\\n\\nthank you for writing. \${price}\\n\\nCome by from Monday to Friday, 9 to 6, or on Saturday, 9 to 4.\\n\\nNell, Pedal & Post\`;
}`, solution: DRAFTS, hints: [
      'Dev typed a phone number into the field, and the spreadsheet made a number of it. A number has no toLowerCase. `String(problem)` makes a text of anything.',
      'Inside the loop, begin with `if (status) continue;`. After the draft: `sheet.getRange(i + 1, 5).setValue(\'drafted\');`. Row i in the program is row i + 1 in the sheet, and the status is in column 5.',
      'Put `try { … } catch (e) { … }` around what happens to one row, **inside** the loop. In the catch, write `look at this` into the status.',
      'At the very start: `const lock = LockService.getScriptLock();` and then `if (!lock.tryLock(1000)) return;`',
    ], checks: [
      { name: 'Every new request gets a draft with the right price, and nothing is sent', run(start) {
        const { state, does } = start(); does.draftAnswers(); const [ben] = to(state, 'ben'), [elena] = to(state, 'elena');
        if (state.sent.length) return 'It sent an email. Nell wants to read every answer first, so write drafts.';
        return !ben ? 'Ben asked about a flat tire and got no draft.' : !ben.body.includes('48') || !ben.body.includes('Ben') ? `Ben should read his name and $48. His draft says: “${ben.body.slice(0, 160)}”` : !elena ? 'Elena wrote “Something clicks when I pedal” and got no draft.' : /\$\s?\d/.test(elena.body) ? 'No word from the price list fits what Elena wrote, but her draft names a price.' : '';
      } },
      { name: 'Leaves a finished request alone', run(start) { const { state, does } = start(); does.draftAnswers(); return to(state, 'ana').length ? 'Ana’s request was finished, and now she has another draft.' : status(state, 1) !== 'drafted' ? `Ana’s status was “drafted”, and now it is “${status(state, 1)}”. Did it write into the wrong row?` : ''; } },
      { name: 'Writes into the right row what it has done', run(start) {
        const { state, does } = start(); does.draftAnswers(); const heads = state.sheets.Requests[0]; if (heads[4] !== 'Status' || heads.length > 5) return 'The headings have changed. Row i in the program is row i + 1 in the sheet.';
        return status(state, 2) === 'drafted' && status(state, 5) === 'drafted' ? '' : `Ben and Elena should have “drafted”. The status column now says: ${[1, 2, 3, 4, 5].map((r) => status(state, r) || 'nothing').join(', ')}.`;
      } },
      { name: 'Run it twice, and there is still one draft for each', run(start) { const { state, does } = start(); does.draftAnswers(); does.draftAnswers(); const n = to(state, 'ben').length; return n === 1 ? '' : `Ben has ${n || 'no'} drafts after two runs.`; } },
      { name: 'No email address: no draft, and the sheet says so', run(start) { const { state, does } = start(); does.draftAnswers(); return state.drafts.some((d) => !d.to) ? 'There is a draft without an address. Nell would not know whose it is.' : /no email/i.test(status(state, 3)) ? '' : `Chloe left no address. Her status says “${status(state, 3) || 'nothing'}”.`; } },
      { name: 'One bad row does not stop the others', run(start) {
        const { state, does } = start({ refuse: ['ben@mail.example'] }); does.draftAnswers();
        return !to(state, 'elena').length ? 'Gmail would not take Ben’s address, and after that Elena got nothing.' : /look at this/i.test(status(state, 2)) ? '' : `Gmail would not take Ben’s address. His status says “${status(state, 2) || 'nothing'}”, so nobody will notice.`;
      } },
      { name: 'Two runs at the same moment: the second one stays out', run(start) { const { state, does } = start({ busy: true }); does.draftAnswers(); return state.drafts.length ? 'Another run was already at work, and this one wrote drafts as well.' : ''; } },
      { name: 'Nell can change a price without you', run(start) { const { state, does } = start({ sheets: { Requests: REQUESTS(), Prices: PRICES(52) } }); does.draftAnswers(); return to(state, 'ben')[0]?.body.includes('52') ? '' : 'Nell changed the price of a flat tire to $52 in the sheet, and Ben’s draft does not say so.'; } },
    ], after: `**Prices belong in the sheet, not in the program.** Nell will change them, and she will not call you for it.

Look at the order: first the draft, then the status. If the script dies between the two, Ben gets a second draft, and Nell deletes it. The other way round, he would get none, and nobody would know. With emails that go out by themselves, it needs more care: that is what [the lesson about failures](#lesson-when-things-break) is for.` },
    `## Now a model, for what no rule can do

“Something clicks when I pedal.” No word on Nell’s list fits, but a model may know that this is a job for a tune-up. The script asks for it over the internet, without a library, so you see what the libraries usually hide from you.`,
    { type: 'lab', script: true, id: 'job', title: 'Which job is it?', keep: 'A script that asks a model, and checks what it says', kept: 'A script for a Google account. It asks a model which job a customer needs, and accepts only an answer from the shop’s own list. Written for the invented shop Pedal & Post, and tested with made-up answers:', wanted: ['jobFor'], office: () => ({ props: { OPENAI_KEY: KEY }, web: openai('Tune-up') }), task: `\`jobFor(problem, jobs)\` asks OpenAI which of the jobs fits, and returns its name. It works on a good day, with a key in the middle of the program. Repair it:

- Take the key from the script’s properties, where it is called \`OPENAI_KEY\`. Without a key, ask nobody and return \`null\`.
- If OpenAI is busy or refuses, return \`null\`. Then Abe has a look, as he always did.
- Find the answer in what comes back. It is a list of parts, and the message is not always the first one.
- Return only what is on the list. Anything else is \`null\`.`, starter: `function jobFor(problem, jobs) {
  const response = UrlFetchApp.fetch('https://api.openai.com/v1/responses', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer my-secret-key' },
    payload: JSON.stringify({
      model: 'gpt-6.2-sol',   // look up which models there are today
      instructions: \`Which job does this bike need? Answer with one of these names and nothing else: \${jobs.join(' | ')}. If none of them fits, answer: none\`,
      input: problem,
    }),
  });
  const data = JSON.parse(response.getContentText());
  return data.output[0].content[0].text;
}`, solution: JOB, hints: [
      '`const key = PropertiesService.getScriptProperties().getProperty(\'OPENAI_KEY\');` and then `if (!key) return null;`. In the headers: `` `Bearer ${key}` ``.',
      'Add `muteHttpExceptions: true` to the options. Then a refusal does not stop the script, and you can look at `response.getResponseCode()`. Only 200 is good.',
      '`data.output.find((part) => part.type === \'message\')` finds the message. Its text is in `content[0].text`.',
      'At the end: `return jobs.includes(text) ? text : null;`',
    ], checks: [
      { name: 'Finds the job, with the key from the script’s properties', run(start) {
        const { state, does } = start(), got = does.jobFor(CLICKS, JOBS); if (state.asked.some((a) => a.options.headers?.Authorization !== `Bearer ${KEY}`)) return 'It did not use the key from the script’s properties.';
        return got === 'Tune-up' ? '' : `The model said “Tune-up”, and jobFor returned ${JSON.stringify(got)}.`;
      } },
      { name: 'Finds the message wherever it is in the answer', run(start) { const { does } = start({ web: openai('Wheel truing', { thinks: false }) }), got = does.jobFor('My rim touches the pads.', JOBS); return got === 'Wheel truing' ? '' : `This time the message was the only part, and jobFor returned ${JSON.stringify(got)}.`; } },
      { name: 'Keeps what the customer wrote apart from your instructions', run(start) { const { state, does } = start(); does.jobFor(CLICKS, JOBS); const p = sent(state); return !p ? 'It did not ask OpenAI for anything.' : String(p.instructions ?? '').includes(CLICKS) ? 'The customer’s words are inside your instructions. Then a customer can give instructions as well. Put them into input.' : JSON.stringify(p.input ?? '').includes(CLICKS) ? '' : 'What the customer wrote did not get to the model.'; } },
      { name: 'Without a key, it asks nobody', run(start) { const { state, does } = start({ props: {} }), got = does.jobFor(CLICKS, JOBS); return state.asked.length ? 'There was no key, and it asked OpenAI all the same.' : got === null ? '' : `It should return null, and it returned ${JSON.stringify(got)}.`; } },
      { name: 'OpenAI is busy: Abe has a look', run(start) { const { does } = start({ web: openai('', { code: 429 }) }), got = does.jobFor(CLICKS, JOBS); return got === null ? '' : `It should return null, and it returned ${JSON.stringify(got)}.`; } },
      { name: 'An answer that is not on the list counts as none', run(start) { for (const says of ['none', 'I think it is a Tune-up.', 'New chain']) { const got = start({ web: openai(says) }).does.jobFor(CLICKS, JOBS); if (got !== null) return `The model said “${says}”, and jobFor returned ${JSON.stringify(got)}.`; } return ''; } },
    ], after: `The function is only given the problem. **What it does not have, it cannot send**: no name, no address.

In \`draftAnswers\`, call it when no word fits, and look up the price of that job in the sheet. Nell still reads every draft before it goes out, so a wrong guess costs her five seconds.` },
    `## Put it live, in your own account first

This takes twenty minutes, and it is the same for your first real client.

1. Make a new Google spreadsheet with two tabs, **Requests** and **Prices**. Import the two files below into them (File, Import). The addresses in them do not exist.
2. Open **Extensions, Apps Script**. Delete what is there, paste your script from above, and save.
3. Choose \`draftAnswers\` at the top and press **Run**. Google asks what the script may do. With a private account, it also warns that the app is not verified. That is true: you wrote it a minute ago. **Never click past this warning for a script that you have not read.**
4. Look into the drafts of your mailbox and at the column “Status”. Run it once more. Nothing new should appear.
5. Open **Triggers** on the left, then **Add Trigger**. Choose \`draftAnswers\`, a clock, and once a day. Choose there how soon you want to hear when it fails.
6. Switch it off again by deleting the trigger. Whoever is responsible for it should have done that once.

If you use the second script: the key goes into **Project Settings, Script Properties**. Everybody who may edit the script can read it there. So make a key only for this script, which you can cancel without breaking anything else.`,
    { type: 'paper', id: 'requests', title: 'The sheet “Requests”', file: 'requests.csv', text: csv(REQUESTS()) },
    { type: 'paper', id: 'prices', title: 'The sheet “Prices”', file: 'prices.csv', text: csv(PRICES()) },
    { type: 'quiz', id: 'gone', ask: 'You set everything up while signed in as yourself. After the handover, Rosa takes your access away, as you both agreed. On Thursday there are no drafts. Why?', options: [
      { t: 'The trigger was yours, so the script ran with your permissions', ok: true, why: 'A trigger runs as the person who made it. Nell has to make it, signed in as herself.' },
      { t: 'Google switches scripts off after a month', why: 'It does not. A trigger runs until somebody deletes it, or until it loses its permissions.' },
      { t: 'The script has a mistake that only shows on Thursdays', why: 'Possible, but look for what has changed first. What has changed is you.' },
    ], why: 'So set it up in the client’s account, with the client at the keyboard. It takes ten minutes longer, and it is theirs from the first day.' },
    `## Notice when it stops

A script that breaks loudly gets repaired. One that has stopped without a word looks like a quiet week. Two things help, and both take five minutes:

- **A sign of life.** At the end of every run, the script writes the date into a cell at the top. If it says last Thursday, something is wrong, and anybody can see it.
- **One person who looks.** Nell opens the drafts every evening anyway. She knows what an empty folder means, and whom to ask.

There are limits as well. In a private Google account, scripts that a clock starts may run for 90 minutes a day altogether, and send emails to 100 people a day. With a Workspace account, it is six hours and 1,500 people. For a small shop, that is plenty.

## When a service is worth its fee

An automation service has ready-made connectors for thousands of programs. You click the steps together, and most services count every step.`,
    { type: 'number', id: 'steps', ask: 'You want to rebuild the evening mail in such a service. It counts three steps for each request: ask the model, write the draft, note it in the sheet. There are 15 requests a day, on 26 days a month. How many steps is that in a month?', unit: 'steps', answer: 1170, within: 10, hint: 'Steps for one request, times requests a day, times days.', near: [{ v: 390, say: 'Those are the requests. Each of them takes three steps.' }], why: '1,170. In December 2026, Zapier’s free plan had 100 a month and its smallest paid plan 750, for $20 to $30. The script in their own account costs nothing. Do this sum before you recommend a service, and do it again with twice as many customers.' },
    `## When it has to be a program on a host

Sometimes a script is not enough: something has to answer within seconds, day and night, at a public address. The webhook and the MCP server from [the lesson about connections](#lesson-connections) are like that. Then you rent a place for the program. Google Cloud Run, Render, Railway and many others do this, and for a small shop it often costs a few dollars a month or nothing.

Whichever you choose, look for five things:

- It **starts by itself** again after a crash.
- **Keys are in its safe**, not in the program.
- You can read **what happened yesterday**.
- It writes to somebody **when it fails**.
- The bill has a **limit**, or at least a warning.

And one more that no host can give you: **somebody who will look after it in a year.** If there is nobody, build something simpler.`,
    { type: 'quiz', id: 'host', ask: 'A hairdresser wants a text that goes out whenever an appointment is canceled, to the next person on the waiting list. The booking software can call a web address when that happens. Their nephew, who knows computers, offers to run your program on his PC at home. What do you say?', options: [
      { t: 'Look first whether the booking software has a waiting list of its own', ok: true, why: 'Many do. And if it does not, you can still rent a proper place for the program.' },
      { t: 'Agree. It is free, and he knows computers', why: 'Until he moves out, or Windows restarts on a Saturday morning. And the customers’ numbers would be on his PC.' },
      { t: 'Rent a host right away and write the program', why: 'Perhaps in the end. The first question is always whether they already own the answer.' },
    ] },
  ],
  sources: [
    'Google: [triggers](https://developers.google.com/apps-script/guides/triggers/installable), [limits](https://developers.google.com/apps-script/guides/services/quotas), [the warning about unverified apps](https://developers.google.com/apps-script/guides/client-verification), and [an example that writes drafts for form answers](https://developers.google.com/apps-script/samples/automations/course-feedback-response)',
    'Zapier: [what a task is, and what the plans include](https://zapier.com/compare/zapier-vs-n8n). For today’s prices, look at [Zapier](https://zapier.com/pricing), [Make](https://www.make.com/en/pricing) and [n8n](https://n8n.io/pricing)',
    'Microsoft: [what is included in which plan](https://www.microsoft.com/licensing/guidance/Power-Platform)',
    'The practice office on this page follows the names in Google’s own type definitions. Google’s real services are stricter in some places and more forgiving in others, so try every script with made-up rows first.',
  ],
};
