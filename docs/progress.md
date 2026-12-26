# Where the work stands

A note for whoever continues, including an assistant that has never seen this project. It is updated with every checkpoint. The last commit on this branch is always the latest state that passed its tests.

## Working and tested

- The simulator: six written clients, and a generator for clients nobody has seen, in 24 trades.
- Interviews in the learner's own words. Measured with questions from somebody who had not seen the examples. At the written clients (361 questions), people answer two in three right at once, ask back with the right subject in about one in six, and miss the point in one in twenty. At invented clients, with everyday questions in unusual words, they answer four in ten right at once, ask back with the right subject in one in three, and miss the point in one in fifty. Small talk, greetings and typing errors are understood too, and "And then?" goes on with the story. The people of invented clients have questions and small talk of their own as well.
- Records, findings, proposals with negotiation, building in real Python, automatic tests, a pilot with a true before-and-after comparison, the report and the debrief.
- 32 lessons with 26 coding exercises and well over 100 smaller ones, checked automatically. One of them sets up an assistant in ChatGPT without code, and tests it. Another is about where a finished program lives, with two scripts for a client's own Google account.
- The mentor, spoken conversations, skills assessment, portfolio, and the page for real clients, workshops and the application.
- The help page: settings, AI, backup, and Python for the browser. A published page comes without Python, and the learner adds the official package once.
- The local lab (`lab/`): the academy on your own computer, an AI of your choice, a practice web service, five exercises with automatic checks, and programs from the page as ordinary Python files. `lab/README.md` explains it.
- The same files also run as a private page on claude.ai, checked in its viewer: people answer with and without the AI, Python is added once and stays, and progress is kept. The page holds everything in `app/` except `app/vendor/`, as of commit `c27ebec`. Its address is not written here, because this repository is public.

## Still to do

Nothing that anybody has to wait for. Ideas for later: saving slides for PowerPoint, shortcuts in the query builder, and more written clients.

## Not checked, because it was not possible here

- A real AI model, anywhere. There was no key. The connections were tested against stand-ins that answer like the real services.
- Windows, a Mac, GitHub Codespaces, n8n, and ChatGPT with the MCP server.
- The two scripts in Google's own editor. They were tested against stand-ins (`app/js/engine/office.js`), and compared with Google's type definitions.

## How to continue

```
npm run setup      # once: Python for the browser, 6 MB
npm test           # everything, about a minute. For the lab's exercises 3 to 5, first see lab/README.md
npm run browser    # every page and every client in a real browser, a good minute. Needs Playwright with Chromium
npm run validate   # the fairness rules for clients
```

To bring the page on claude.ai up to date, send only what has changed in `app/` since the commit above, never `app/vendor/`. Then change the commit above.

The readable client files are not in Git, because they contain the answers. `node tools/seal.mjs restore` unpacks them into `authoring/` for people who write clients. **If you are here to learn, leave them alone.** After a change: `node tools/seal.mjs` and `node tools/seal.mjs keep`.
