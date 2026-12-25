# Main Street AI Academy

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/street-dark.png">
  <img src="docs/pictures/street-light.png" alt="A drawn main street with four shops: Okafor Heating &amp; Air, Lakeline PT, Bright Crumb and Juniper Row. A sign says: Learn to fix small businesses, one shop at a time.">
</picture>

Hands-on training for people who want to help small businesses with AI, and who want to be good enough for OpenAI's [OpenWorks](https://openai.com/openworks/) partner program.

You walk into invented shops. Nobody tells you what is wrong. You ask the people, read the books, find out what the problem costs, make an offer, build something that works, run it for four weeks, and report what it was worth. Then you do the same thing with a real business.

## Start

You need [Node 22](https://nodejs.org) or newer. In this folder:

```
npm install
npm start
```

Open <http://localhost:4173>, and press **Start here**. The first start fetches Python for your browser (17 MB).

It works without any AI and without any account. If you connect one, the people answer in their own words: [lab/README.md](lab/README.md) shows how to do it with OpenAI, Anthropic, or a model on your own computer.

## What is in it

- **32 lessons**, from ten minutes to an hour, with 26 coding exercises that check themselves. You do not need to know how to program.
- **Six shops**, from easy to hard, and a generator for shops that nobody has seen, in 24 trades.
- **Real Python**, in your browser or in your own editor, tested against cases that you do not get to see.
- **A portfolio** that writes itself: case studies, proposals, diagrams, handbooks and slides. Practice is always marked as practice.
- **A page for real work**: your first real client, your workshops, and the application.
- **A lab** on your own computer: a web service with bad days, webhooks, an MCP server and two agents, in five exercises.

## Read more

| | |
|---|---|
| [docs/strategy.md](docs/strategy.md) | What OpenWorks asks for, and why these twelve weeks |
| [lab/README.md](lab/README.md) | The lab, and how to connect an AI |
| [docs/architecture.md](docs/architecture.md) | How it is built. It does not spoil anything. |
| [docs/progress.md](docs/progress.md) | What works, what is still to do, and what could not be tested |

Working on it with an AI assistant? It should read [AGENTS.md](AGENTS.md) first. Otherwise it may tell you what you came to find out.

## Good to know

- This is an independent project. It does not belong to OpenAI, and it cannot promise you a place in the program.
- All shops and people on the street are invented. The numbers about real businesses have their source in the lessons.
- What you do stays in your browser. None of it is sent anywhere unless you connect an AI. The typeface is loaded from Google Fonts.
- Python in the browser is [Pyodide](https://pyodide.org), under the Mozilla Public License 2.0.

## How this repository began

```
# hello-world My name is Fernando and I commited this change because the course asked me to do so
```
