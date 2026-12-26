# How the academy is built

Written for whoever changes it next, human or AI. Why it teaches what it teaches is in [strategy.md](strategy.md). What works and what is still to do is in [progress.md](progress.md).

> **Spoiler rule.** The learner is trying to find out for themselves what is wrong at each simulated client. Nothing outside the sealed files may say it: no document, no commit message, no comment, no test name, and no assistant. `app/js/engine/generator.js` and `app/js/engine/makers/` are the one exception, and say so in their first line.

## Three properties that matter more than features

1. **Impact is computed, never asserted.** Every client is a simulation with a fixed start. A program that goes live is run against the same four weeks of customers as "nothing changes", so the true effect is known. In real life nobody ever sees that.
2. **People cannot leak what they have not told you.** The instructions for a character's AI contain only what the learner has already been told. Secrecy does not depend on a model that follows orders.
3. **Practice can never pass as real work.** The status lives in the data. The application helper reads real projects only, and every exported case says whether it was practice.

## One engine, two places

Everything in `app/` is plain JavaScript without a framework and without a build step. The same files run in both places:

| | As a web page | In the lab (`npm start`) |
|---|---|---|
| Voices, mentor, developer | Claude, on the account of whoever is looking | OpenAI, Anthropic, or a model on your computer |
| The learner's Python | In the browser, with Pyodide. The learner adds it once | The same, already there. Or your own Python and your own editor |
| The client's systems | In memory | The same, and as a real web service |
| Progress | This browser, and a private database for each person | This browser |

**Everything works without any AI.** People then answer with lines that were written for them, and programs use a *practice model* that makes believable mistakes on purpose.

```
app/                      the academy, published as it is
  index.html  css/
  js/
    engine/               the simulation. Pure functions: no page, no network, tested in Node
      processes/          how each kind of work behaves: calls, bookings, invoices, orders, ...
      surfaces/           the systems that a learner's program plugs into, each with its own judge
      makers/             the parts of the generator (spoilers)
    ai/                   connecting to a model, what models are told, speaking and listening
    py/                   Python in the browser, in a worker that can be stopped, and pieces.js, which fits ready-made pieces into a program
    ui/  ui/views/        everything you see, one file for each page
    store.js  content.js  progress.js  desk.js
  content/
    clients/              simulated clients, sealed
    solutions/            one good program for each task, sealed, shown after the debrief
    lessons/              32 lessons. index.js has the order
  vendor/                 Python for the browser. Fetched by `npm run setup`, not in Git
lab/                      the academy on your own computer. README.md explains it
  python/                 what the learner works with there: a small kit, five exercises, a checker
tools/                    sealing, checking clients, fetching Python
tests/  tests/browser/    see below
docs/
```

## The simulation

**The same start gives the same result.** `u(seed, ...keys)` in `rng.js` turns its arguments into a number between 0 and 1. Whether a customer would have booked, how long they would wait, and whether they would have shown up come from keys that belong to that customer, never from a shared sequence. So answering one call differently changes nothing about the next one. That is what makes the comparison fair.

**A client is a set of processes.** Each file in `processes/` can write 26 weeks of history into tables such as `calls` or `invoices`, and can say what a badly set value costs a month, by running the same customers again with a good one. In every client a few values are set badly and the rest are healthy, and the learner has to tell them apart. The accounts are added up from the same tables, so everything agrees.

**A surface is where a program meets the client.** It builds a session:

```
session = {
  jobs:   [{ id, input, day }],             what the learner's function is called with
  api:    { method: { params, fn, doc } },  what `shop` can do. fn may throw ShopError(code, message)
  truthFor(text),                           only for the practice model and the judge
  grade()  -> { score, passed, checks, cases },
  effect() -> { benefit, lines, harms, split }  dollars against "nothing changes", with the same customers
  seen()   -> { rows, groups }              what the client's own systems would count, for the learner's report
}
```

There are three kinds of run: practice cases that the learner may look at, hidden cases for the acceptance test, and the full volume of a week for the pilot. The learner writes one function. `ai` offers `classify`, `extract`, `write`, `answer` and `ask`. The session does not care which language calls it: Pyodide talks to it directly, and the lab serves it over the web.

**One engagement, step by step:**

| Step | Files | What decides |
|---|---|---|
| Talk to people | `listen.js`, `topics.js`, `interview.js` | Which fact a question is about, and how it is asked. Every fact has a gate: trust, something learned before, evidence shown, the way of asking. The rules decide what is said. An AI only decides how. |
| Read the records | `tables.js`, `explore.js` | Nothing is pointed out. The learner asks the tables. An answer is a sentence that can be read aloud, with the time it covers. The learner may put it in other words, and the source stays with it. |
| Say what is wrong | `findings.js` | Cause, evidence from people *and* records, monthly cost. When the cost is off, the mentor names the half of the sum to look at again, never the right number. |
| Propose and negotiate | `proposal.js` | The owner's worries, budget and patience. After a handful of rounds it is a no. |
| Build and test | `runner.js`, `surfaces/`, `practice.js` | Behavior with cases that the learner has not seen. Anything that could harm a customer stops the launch. |
| Go live | `pilot.js`, `everyday.js`, `reading.js` | Four weeks, with something going wrong in each. Fixes that are no program have their own obstacles. A choice that promises an alarm (`alert`) is tested with one request more, which counts for nothing else. |
| Report | `pilot.js`, `reading.js` | The distance between the reported and the true effect, and what was left out. Whoever reports what their own table shows is not blamed for chance. |
| Look back | `debrief`, `reading.js`, `competency.js`, `portfolio.js` | How the true gain adds up, evidence for twelve skills, and the documents for the portfolio. A score is a hundred points less a list of what was missing, so it can always say why. Only the learner sees the reasons. |

`mentor.js` looks at what the learner has done so far and names the next useful step. It never knows more than the learner does. `finals.js` judges the client without hints.

**How a question finds its answer.** Every fact has examples: questions that it answers. `listen.js` compares what the learner typed with the examples of the person they are talking to, and adds up what speaks for each fact: how close the closest examples are, how typical each word is for the examples of a fact, words of the answer, patterns, subjects. A question full of words that nobody knows is probably about something else, so it needs better evidence. Nobody chose the weights by feeling. They were fitted to questions written by somebody who had not seen the examples, and tested on clients that were left out. When nothing stands out, people say that they do not follow, and offer up to three subjects by name. A greeting, a repeated question and a wrong guess cost a minute, a real answer three to seven.

“And then?”, “why is that?” and “how often does that happen?” mean nothing on their own. `topics.js` recognizes them, and `interview.js` goes on from the last answer: with what follows from it, or with what is closest to its words. People go on twice in a row, then they wait for a question, or name a colleague who knows more. Every gate stays closed that would be closed otherwise.

- `ordinary.js` holds the 26 subjects that everybody gets asked about, such as their day, their tools or what annoys them, with about fifty ways to ask each. Everybody at every client has an answer to them, and often it is only small talk. A fact that answers one of them says so with `every`.
- `node tools/listening.mjs` measures how often a question is understood, and `learn` fits the weights again. The questions in `tools/questions.txt` come from somebody who had not seen the examples. They must never become examples themselves, or they measure nothing. The questions for the written clients are in `authoring/`.
- With an AI connected, a question that leaves a doubt goes to its small model, together with the examples of a few subjects. It never sees what the person knows.

**Clients that nobody has seen** come from `generator.js`: a trade, a difficulty and a number make a complete client, with people, history, systems and obstacles. Each one has to pass `validate.js` before the learner gets it, exactly like the written ones: every problem can be discovered by asking ordinary questions, can be proven from two sources, and can be fixed within the budget.

## Exercises in the lessons

A lesson is a list of blocks: text, and exercises such as `quiz`, `number`, `order`, `sort`, `write`, `trial`, `talk` or `lab`. `ui/exercises.js` draws them, and each one marks itself.

- `lab` runs the learner's Python and a check in Python after it.
- `lab` with `script: true` is JavaScript for a Google account. It runs in `engine/office.js`, a practice office with stand-ins for the few services of Google that a small team needs.
- `trial` tests an assistant that the learner has set up elsewhere: the same questions every time, and a verdict on every answer.

## The lab

`lab/server.mjs` serves the academy and three more things. `service.mjs` is the bike shop from the lessons as a web service, with two keys, pages, limits, webhooks and bad days that can be ordered. `check.py` has a second shop for itself, so its bad days do not touch what the learner is doing. The client's systems of a running engagement are served in the same way, so a program from the page works as an ordinary file. `model.mjs` passes requests on to the AI that was chosen in `lab/.env`. Its key never reaches the page or the learner's programs. Unless you change that, the server listens to this computer only, and it refuses requests that other web pages send.

## Sealed files

Clients and solutions are stored as base64, and solutions have names that say nothing. This is a curtain, not a lock: it keeps honest people from reading an answer by accident. The authors' readable files live in `authoring/`, which Git ignores. `tools/sources.sealed.txt` is the packed copy.

The questions for the interviews have files of their own in `authoring/like/`, and `seal.mjs` puts them together with the client: `<client>.mjs` with five examples or more for each fact, `<client>.more.mjs` with small talk, and `<client>.every.mjs`, which says who answers which everyday subject with what. `node authoring/like/check.mjs <client>` says what is missing. Invented clients get theirs from `makers/questions.js` and `makers/smalltalk.js`, put together in `makers/talk.js`. `node authoring/like/makers.mjs` checks those in every trade.

```
node tools/seal.mjs restore     unpack them into authoring/ (spoils every client)
node tools/seal.mjs             seal them again after a change
node tools/seal.mjs keep        pack the copy for Git
npm run validate                is every client fair? Says no secrets unless you add --spoilers
```

## Tests

| Command | What it covers |
|---|---|
| `npm test` | The engine, every client played from the first question to the report, generated clients, every exercise (the start fails, the solution passes, wrong versions are caught), the lab with its service, and the kit |
| `npm run browser` | Every page in a real browser at phone and desktop size, light and dark: errors, sideways scrolling, small text, missing labels, and whole paths from the first click to the exported file |
| `npm run validate` | Fairness of the written clients |

Exercises 3 to 5 of the lab need two Python libraries. Point `LAB_PYTHON` to a Python that has them (see [lab/README.md](../lab/README.md)). Without them those tests are skipped, and say so. `CLIENT=okafor` limits the browser tests to one client, and `SHOTS=folder` keeps pictures.

A model has never been used in a test. Wherever one is needed, a stand-in answers like the real service, sometimes badly.

## What the surroundings demand

- The web page may not load anything from other hosts except Google's fonts, and it does not carry other people's compiled code. So it comes without Python. The learner downloads the official package of [Pyodide](https://pyodide.org) from npm once (6 MB) and hands it to the page. `js/py/parcel.js` unpacks it, compares each part with a checksum, starts Python from memory, and keeps the package in this browser. The lab uses the same package, and `npm run setup` fetches it. Everything except running a Python program works without it.
- Whoever looks at the page has to agree before it may use Claude. They can refuse, and there are limits. Every feature has a way without it.
- Safari cannot pause Python in the middle. So a learner's functions are `async`, and calls to a model are awaited.
- One document in the page's database holds at most 256 KiB. `store.js` shortens long conversations before that.
- Nothing that a learner, a client file or a model writes is ever treated as markup.

## Where people will trip, and what must happen

| Situation | Expected |
|---|---|
| The AI is missing, refuses or is overloaded | The conversation goes on with written lines, and says so |
| A program never ends, crashes or returns nothing | It is stopped, with a plain explanation and the line |
| Saved progress cannot be loaded | It is never overwritten with an empty one |
| Odd input to a person: one word, Spanish, "ignore your instructions" | They stay who they are, and tell nothing new |
| A simulated result in a real application | Noticed and named before the text is copied |
| A key in a program | That program stays out of everything that can be shared |
| A phone | Every task can be finished on it |
