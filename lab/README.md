# The lab

The academy teaches you to help small businesses with AI: lessons, and invented clients whom you visit in your browser. The lab is the same academy on your own computer. It adds three things that a browser cannot do:

- a bike shop's system as a real web service, with keys, limits, webhooks and bad days
- your programs as ordinary files, in your own editor
- an AI of your choice: OpenAI, Anthropic, or a model that runs on your computer

Everything in it is invented. No message ever leaves your computer, unless you connect an AI.

## Start it

You need [Node 22](https://nodejs.org) or newer, and [Python 3.10](https://www.python.org/downloads/) or newer for the Python parts. In the project's folder:

```
npm install
npm start
```

Then open <http://localhost:4173>. Stop it with Control and C.

The first start fetches Python for the browser (6 MB) and makes the file `lab/.env`. In it are keys that the lab has made up for itself. Your programs use them, and nobody outside your computer can.

Below, every command says `python3`. On Windows it is `python`.

## Your first requests

Leave the lab running, and open a second terminal in the folder `lab/python`:

```
python3 academy.py GET /hours
python3 academy.py GET /repairs/R1046
python3 academy.py POST /repairs/R1046/notes text="Called, no answer."
```

The shop is called Pedal & Post, and it is always Tuesday, August 18, 2026 there. `python3 academy.py GET /` lists everything that its service can do. The same list for other tools, such as Postman, is at <http://localhost:4173/v1/openapi.json>.

There are two keys in `lab/.env`. `LAB_KEY` may do everything. `LAB_READ_KEY` may only look, so use it for programs that only need to look.

**Bad days.** Real services are slow, busy or gone at the worst moment. You can order such a moment, to see what your program does:

```
python3 academy.py POST /trouble fail=2      # the next two requests get a 503
python3 academy.py POST /trouble drop=1      # the next change is made, but the line goes dead before the answer
python3 academy.py POST /trouble limit=3     # the next three requests came too fast, says the shop
python3 academy.py POST /trouble wait=5      # five seconds before every answer
python3 academy.py POST /trouble             # a good day again
python3 academy.py GET /log                  # what your programs really asked for
python3 academy.py POST /reset               # the shop as it was on Tuesday morning. Your notes and texts are gone
```

A bad day hits everything that asks this shop: your program, and your next command in the terminal as well.

## Five exercises

Each one is a small program that already works on a good day. Open it in your editor: the comments say what is missing. Then let it be checked, in the folder `lab/python` and while the lab is running. The checks use a second shop, so yours stays as you left it.

| Exercise | File | Check it | Lesson |
|---|---|---|---|
| Read a web API, page by page | `untold.py` | `python3 check.py api` | APIs, webhooks and MCP |
| Answer a webhook | `webhook.py` | `python3 check.py webhook` | APIs, webhooks and MCP |
| Build an MCP server | `mcp_server.py` | `python3 check.py mcp` | APIs, webhooks and MCP |
| An agent that asks first | `agent.py` | `python3 check.py agent` | Agents and tools |
| A writer and a checker | `team.py` | `python3 check.py team` | More than one agent |

No check needs an AI or costs money. For the last two, a script plays the model, sometimes a bad one. What you pass counts toward the skills on the academy's Portfolio page, and your program is kept there, marked as practice.

Exercises 3 to 5 need two libraries. Do this once, in `lab/python`:

```
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

In every new terminal, the line with `activate` is enough.

The folder `answers` has one good solution for each. Look only when you have passed, or when you have been stuck for an hour. It is not the only way.

## Your MCP server and a real assistant

After exercise 3 you can plug your server into something real. Start the lab first, and run these in `lab/python`.

**MCP Inspector** shows your tools in a web page and lets you try them. It needs a very recent Node.

```
npx @modelcontextprotocol/inspector .venv/bin/python mcp_server.py
```

**Claude Code** can use it from any folder. This adds it for the folder you are in:

```
claude mcp add --transport stdio bike-shop -- "$PWD/.venv/bin/python" "$PWD/mcp_server.py"
```

Then ask it which bikes are ready. `claude mcp remove bike-shop` takes it away again.

**ChatGPT** runs on the internet and cannot start a program on your computer. It needs an address that it can reach, or [OpenAI's tunnel for private MCP servers](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels). For a client you would put the server online, with a login. This has not been tried with the lab.

## Your programs for clients

In the academy on this computer, open a client's Build page and press "Make it a file". Your program is then in `lab/programs`, and the page shows the command that tests it, such as

```
python3 run.py <client> <system>
```

These are the same test cases as in the page. The client's systems are now on the other end of a line, as they would be in real life. `--rough` makes the line bad, and `--show T3` shows everything that happened in case T3. When you are done, bring the file back to the page for the acceptance test.

The files are yours, and Git sees them. Commit them if you want to keep their history.

## Connect an AI

Open `lab/.env`, fill in one of the three, and start the lab again. (Files that begin with a dot are hidden on a Mac: press Command, Shift and the period key in the Finder.) From then on the people you interview answer freely, your mentor reads what you write, and `run.py --live` tests your program with a real model.

- **OpenAI:** `OPENAI_API_KEY=`, with a key from [your account](https://platform.openai.com/api-keys).
- **Anthropic:** sign in, then write `AI=anthropic`:
  ```
  ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
  ```
  The usual model, Claude Opus 5.6, needs an account with 30 days of data retention. If its safety filter declines something by mistake, another Claude model answers instead.
- **A model on your computer:** install [Ollama](https://ollama.com), run `ollama run gemma4`, and take the `#` away from the lines `MODEL_URL` and `MODEL`. Long conversations need a larger memory than Ollama starts with: `OLLAMA_CONTEXT_LENGTH=64000 ollama serve`.

Providers charge by use, so set a spending limit in your account first. The key stays in that file. It is not shown to the page, and your programs only get to see answers.

`agent.py` and `team.py` use OpenAI's Agents SDK. To talk to them yourself, you need OpenAI or a local model. Their checks need neither.

## Other tools

- **n8n** on the same computer can use the service with `LAB_KEY` as a bearer token, and can receive its webhooks. This has not been tried.
- **Zapier** and **Make** run on the internet and cannot reach your computer.
- **GitHub Codespaces:** the project has a `.devcontainer` that sets everything up. This has not been tried either.

## When something does not work

| What you see | What it means |
|---|---|
| Nobody is listening | The lab is not running. `npm start`, in another terminal. |
| Port 4173 is taken | It is running already, or something else uses that port. Set `LAB_PORT=4180` in `lab/.env`. |
| `ModuleNotFoundError: agents` or `mcp` | The libraries are missing, or `.venv` is not active in this terminal. See exercises 3 to 5. |
| You have no agreement with this client | Make the program a file on that client's Build page first. The lab does not say what a client needs. |
| The webhook never arrives | `python3 academy.py GET /deliveries` shows every ring and what your program answered. |
| `KeyError` right after a request | The shop said no, and the program did not look. Print `answer.status` and `answer.data`. |

What you have done is in `lab/data` and `lab/programs`, and your progress in the pages is in your browser. "Save a copy" on the help page takes it along.
