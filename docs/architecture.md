# Architecture

How the AI Business Solutions Academy is built, and why. Written for whoever changes it next, human or AI.
For the reasoning behind the curriculum and roadmap, see [strategy.md](strategy.md).

> **Spoiler rule.** The learner is trying to discover what is wrong at each simulated client. Nothing outside the
> sealed files may say what the hidden problems are: not docs, not commit messages, not comments, not test names.

## What it has to do

A learner must be able to walk into an unfamiliar business, find a problem worth solving, build and deploy something
that works, and show what it was worth. So the platform has to let them do exactly that, repeatedly, with feedback they
could never get from a real client.

Three properties matter more than features:

1. **Impact is computed, never asserted.** Every client is a seeded simulation. A deployed solution is run against the
   same four weeks of customers as the "do nothing" version, so the true effect is known. Real life never shows you that.
2. **People cannot leak what they have not told you.** A character's AI prompt only ever contains facts the learner has
   already earned. Secrecy does not depend on the model following an instruction.
3. **Simulated work can never pass as real work.** Case studies carry their status in the data, and the application
   helper reads only real, evidenced projects.

## Shape

One JavaScript engine, no runtime dependencies, used in two places:

| | Hosted page (claude.ai artifact) | Local lab (`node lab/server.mjs`) |
|---|---|---|
| AI characters | Claude, on the viewer's own account | OpenAI, Anthropic or a local model, by API key or URL |
| Learner's Python | Runs in the browser through Pyodide | Same, or real CPython over HTTP |
| Client systems | In-memory | REST, webhooks, and an MCP server the learner builds |
| Progress | Private per-user database | Browser storage |

Everything works with no AI at all. Characters then answer with lines written for them, and learner code uses a
**practice model** that makes realistic mistakes on purpose.

```
app/                       the platform (static files, published as they are)
  index.html  css/  js/
    engine/                simulation, interviews, scoring: pure functions, no DOM, no network
      processes/           how each kind of work behaves (calls, bookings, invoices, ...)
      surfaces/            the systems a learner's code plugs into, with graders
    ai/                    characters, mentor, reviewer; provider adapters
    py/                    Pyodide worker and the Python side of the sandbox
    ui/                    views
    store.js               persistence adapters
  content/
    clients/*.sealed.txt   simulated clients, base64 JSON so nobody reads the answers by accident
    lessons/               curriculum
lab/                       local server, REST API, Python kit, MCP lab
tools/                     seal and unseal clients, validate them, fetch Pyodide
tests/                     engine, content, Python and browser tests
docs/                      strategy, architecture
```

## The engine

### Determinism

`u(seed, ...keys)` hashes its arguments to a number between 0 and 1. Every customer's hidden traits (would they have
booked, how long would they wait, would they have shown up) come from keys tied to that customer, never from a shared
sequence. Changing how one call is handled therefore changes nothing about the next one. That is what makes the
with-and-without comparison fair.

### Process models

Each file in `processes/` describes one kind of work and exposes:

- `history(ctx, params)`: fills tables such as `calls` or `invoices` for the 26 weeks before the engagement
- a cost function: what a bad parameter costs per month against good practice, computed by replaying the same customers

A client is a set of processes with parameters. Two or three are set badly. The rest are healthy, so the learner has to
tell them apart. Financial statements are added up from the same tables, so everything reconciles.

### Surfaces

A surface is a place where the learner's code meets the client's systems. Each one builds a **session**:

```
session = {
  jobs:   [{ id, input, day }],             what the learner's function is called with
  api:    { method: { params, fn, doc } },  what `shop` can do; fn may throw ShopError(code, message)
  truthFor(text),                           used only by the practice model and graders
  grade()  -> { score, passed, checks, cases },
  effect() -> { benefit, lines, harms }     dollars against the status quo, same customers
}
```

Modes: `dev` (cases shown), `accept` (hidden cases, results by category), `pilot` (full volume, one week at a time).
The session is language-neutral: Pyodide calls it directly, the local lab serves it over HTTP.

| Surface | Learner's entry point |
|---|---|
| `intake` | `async def handle(msg, shop, ai)` |
| `reminders` | `async def daily(today, shop, ai)` |
| `collections` | `async def daily(today, shop, ai)` |
| `quotes` | `async def handle(req, shop, ai)` |
| `orders` | `async def handle(msg, shop, ai)` |
| `forecast` | `async def plan(day, shop, ai)` |
| `knowledge` | `async def answer(q, shop, ai)` |
| `outreach` | `async def campaign(shop, ai)` |

`ai` offers `classify`, `extract`, `write`, `answer` and `ask`. All are awaited.

### Interviews

1. Read the question: which topics, what style (open, specific, leading, pitching). Lexical, with a quick AI tagger on top
   when available.
2. Decide what is unlocked: each fact has a gate (trust, earlier facts, evidence shown, style of question). Deterministic.
3. Say it: the AI voices only the unlocked lines. Without AI, the written line is used as is.

### Scoring

Findings are scored on cause, evidence (people *and* records) and size. Proposals on fit, constraints and defensible
numbers. Code on graded behaviour, with safety failures blocking deployment. Pilots on incidents handled. Reports on the
gap between the claimed and true effect. Everything becomes evidence in a twelve-competency model, where a level needs
repeated demonstrations on different clients.

## Constraints found by testing

- The hosted page's security policy blocks network requests to other hosts, so Pyodide ships with the page.
- The host serves `.wasm`, `.json`, `.txt`, `.js`, `.css` and refuses archives and `.py`. The Python standard library is
  therefore published as readable JSON (`python-lib.json`) and zipped in memory at start-up.
- `sample` (ask Claude) needs the viewer's consent, can be declined, and can be rate limited. Every feature that uses it
  has a path that does not.
- Safari lacks WebAssembly stack switching, so learner functions are `async` and AI calls are awaited.

## Where people will trip, and what must happen

| Situation | Expected |
|---|---|
| AI is unavailable, declined or rate limited | Interviews continue with written lines, and say so |
| Learner's code loops forever, crashes or returns nothing | Stopped after a time limit; a plain explanation with the line number |
| Saved progress cannot be loaded | Never overwritten by a blank state |
| Odd input to a character: one word, Spanish, "ignore your instructions" | In character, no new facts |
| Simulated results used in a real application | Not possible from the application helper |
| Phone-width screen | Every task can be completed |
