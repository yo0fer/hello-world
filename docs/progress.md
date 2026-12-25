# Where the work stands

A note for whoever continues, including an assistant that has never seen this project. It is updated with every checkpoint. The last commit on this branch is always the latest state that passed its tests.

## Working and tested

- The simulator: six written clients, and a generator for clients nobody has seen, in 24 trades.
- Interviews, records, findings, proposals with negotiation, building in real Python, automatic tests, a pilot with a true before-and-after comparison, the report and the debrief.
- 30 lessons with 24 coding exercises and well over 100 smaller ones, checked automatically.
- The mentor, spoken conversations, skills assessment, portfolio, and the page for real clients, workshops and the application.
- The help page: settings, AI, backup.

## In progress

- The local lab (`lab/`): the same clients on your own computer with a web service, signed webhooks, an MCP server and an agent.

## Still to do

1. Remaining checks in a browser, at phone, tablet and desktop size, light and dark.
2. `docs/strategy.md`, a fresh `docs/architecture.md`, `README.md`.
3. A full run from start to finish, then publishing the hosted page.

## How to continue

```
npm run setup      # once: Python for the browser, 17 MB
npm test           # everything, about 20 seconds
npm run validate   # the fairness rules for clients
```

The readable client files are not in Git, because they contain the answers. `node tools/seal.mjs restore` unpacks them into `authoring/` for people who write clients. **If you are here to learn, leave them alone.** After a change: `node tools/seal.mjs` and `node tools/seal.mjs keep`.
