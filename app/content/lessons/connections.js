export default {
  why: 'Small businesses run on eight different systems that have never met. Much of the value you bring is introducing them to each other, safely.',
  competencies: ['automation', 'safety'],
  outcomes: ['Read an API’s documentation without fear', 'Receive a webhook that you can trust', 'Explain what MCP is for, and build a small server', 'Keep keys where nobody finds them'],
  body: [
    `## An API is a counter

Behind the counter is somebody else’s system. In front of it is a list of what you may ask for. You hand in a request and get an answer. Most of them speak HTTP, and a request has four parts:

| Part | Example | Meaning |
|---|---|---|
| Method | \`GET\` or \`POST\` | Look something up, or do something |
| Address | \`/v1/customers/C104\` | About what |
| Key | \`Authorization: Bearer …\` | Who is asking |
| Body | \`{"phone": "555-0142"}\` | The details |

The answer starts with a number. **200** means done. **400** means your request is wrong. **401** or **403** mean that you may not. **404** means there is no such thing. **429** means slow down. **500** and above mean that it is broken on their side.`,
    { type: 'sort', id: 'codes', ask: 'Which of these should your program try again?', bins: [{ id: 'again', name: 'Try again in a moment' }, { id: 'stop', name: 'Stop and tell somebody' }], items: [
      { t: '429 Too many requests', bin: 'again', why: 'Wait first. Many services tell you how long.' },
      { t: '401 Unauthorized', bin: 'stop', why: 'The key is wrong or has expired. Asking again with the same key does not help.', no: 'Would the same key work in ten seconds?' },
      { t: '503 Service unavailable', bin: 'again', why: 'Their problem, and usually a short one. Send an idempotency key along.' },
      { t: '400 Bad request: “phone” is not a phone number', bin: 'stop', why: 'It will still not be a phone number in ten seconds.', no: 'Whose mistake is it?' },
      { t: '404 No such customer', bin: 'stop', why: 'Something in your data is out of date. A person should know.' },
    ] },
    `## A webhook is a doorbell

With an API, you ask. With a **webhook**, the other system tells you when something happens: a form was filled in, a payment came through. You give it an address, and it sends a request there.

Two things go wrong with webhooks. Anybody who finds the address can ring the bell. And the same event may arrive twice, because the sender never heard your “thank you”.

So a serious sender **signs** each message with a secret that only the two of you know. You work out the signature yourself and compare. And every event has an **id**, so you can see that you have had it before.`,
    { type: 'lab', id: 'webhook', title: 'Answer the door', task: `Write \`receive(body, signature, secret, seen, todo)\`. It returns a status number.

- \`sign(secret, body)\` is ready. If the signature does not match, return \`401\` and touch nothing.
- \`body\` is text. \`json.loads(body)\` turns it into a dictionary with \`id\` and \`type\`.
- \`seen\` is a set of ids you have already had. If you know this one, return \`200\` and do nothing else.
- Otherwise add the id to \`seen\`, add the event to the list \`todo\`, and return \`200\`. The real work happens later, because the sender does not wait long.`, starter: `import hashlib
import hmac


def sign(secret, body):
    return hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()


def receive(body, signature, secret, seen, todo):
    event = json.loads(body)
    todo.append(event)
    return 200`, check: `
import hashlib, hmac
S = "whsec_demo"
def signed(event):
    body = json.dumps(event); return body, hmac.new(S.encode(), body.encode(), hashlib.sha256).hexdigest()
@check("Takes in a real event")
def _():
    seen, todo = set(), []; body, sig = signed({"id": "e1", "type": "form"})
    code = m.receive(body, sig, S, seen, todo); return same((code, len(todo)), (200, 1))
@check("Turns away a stranger")
def _():
    seen, todo = set(), []; body, sig = signed({"id": "e1", "type": "form"})
    code = m.receive(body, "0" * 64, S, seen, todo)
    if todo or seen:
        return "Somebody without the secret got something onto your list."
    return same(code, 401)
@check("Notices when the message was changed on the way")
def _():
    seen, todo = set(), []; body, sig = signed({"id": "e1", "type": "form", "amount": 10})
    code = m.receive(body.replace("10", "9000"), sig, S, seen, todo); return (code == 401 and not todo) or "The signature belongs to a different message."
@check("The same event twice is one job")
def _():
    seen, todo = set(), []; body, sig = signed({"id": "e1", "type": "form"})
    codes = [m.receive(body, sig, S, seen, todo) for _ in range(2)]
    if len(todo) != 1:
        return f"There are {len(todo)} jobs on the list for one event."
    return codes == [200, 200] or "Say 200 the second time too. Otherwise the sender keeps ringing."`, solution: `import hashlib
import hmac


def sign(secret, body):
    return hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()


def receive(body, signature, secret, seen, todo):
    if not hmac.compare_digest(sign(secret, body), signature):
        return 401
    event = json.loads(body)
    if event["id"] in seen:
        return 200
    seen.add(event["id"])
    todo.append(event)
    return 200`, hints: ['Check the signature first, before you read the message. `if sign(secret, body) != signature: return 401`.', '`hmac.compare_digest(a, b)` compares two signatures without giving away how much of them was right.', 'Then `if event["id"] in seen: return 200`.'], after: 'Stripe, Shopify, Twilio and most others work this way, with small differences in how they sign. Their documentation has a page called “verify signatures”. Read that page first.' },
    `## MCP: one plug for many assistants

Every assistant used to need its own adapter for every system. The **Model Context Protocol** is a common plug. You write one small server for the client’s system, and assistants that speak MCP can use it: ChatGPT, Claude, the Agents SDK and others.

A server offers three kinds of things: **tools** (do something), **resources** (read something) and **prompts** (ready-made requests). Most servers only have tools. This one is complete:

\`\`\`
from mcp.server import MCPServer

mcp = MCPServer("Pedal & Post")

@mcp.tool()
def find_ticket(ticket_id: str) -> dict:
    """Look up one repair by its ticket number, such as R1046."""
    return tickets[ticket_id]

# uv run mcp run server.py --transport streamable-http
\`\`\`

Before you build one, look whether it exists. Many business tools now offer their own MCP server, or a connector that the owner can switch on in ChatGPT or Claude. **The best integration is often a setting.**`,
    { type: 'quiz', id: 'mcp-when', ask: 'Rosa wants to ask ChatGPT “which bikes are ready?” in her own words, on her phone. The repair list is in a small database. What fits best?', options: [
      { t: 'A small MCP server with one tool that lists repairs by status, read-only, with a login', ok: true, why: 'She uses the assistant she already has. You maintain one small server with one tool.' },
      { t: 'A new app with its own chat window', why: 'One more app, one more password, and you maintain all of it.' },
      { t: 'Copy the list into ChatGPT every morning', why: 'Not a bad way to try out the idea this week. As a permanent solution it depends on somebody remembering.' },
    ] },
    { type: 'sort', id: 'mcp-safe', ask: 'You are about to connect the client’s assistant to other systems. Safe or risky?', bins: [{ id: 'ok', name: 'Fine' }, { id: 'risk', name: 'Risky' }], items: [
      { t: 'A read-only tool that shows one customer’s own orders', bin: 'ok', why: 'Small, and it can only look.' },
      { t: 'A free MCP server from an unknown author, with access to the client’s mailbox', bin: 'risk', why: 'You would be giving a stranger’s program the keys to every email.', no: 'Who wrote it, and what can it see?' },
      { t: 'One tool called run_sql that accepts any query', bin: 'risk', why: 'Including the one that deletes the customers.', no: 'What is the worst thing somebody could ask it to do?' },
      { t: 'The accounting software’s own official connector, limited to invoices', bin: 'ok', why: 'The maker stands behind it, and you gave it only what it needs.' },
      { t: 'A server on the internet without a login, “because nobody knows the address”', bin: 'risk', why: 'Machines try every address, all day long.', no: 'Who else could find it?' },
    ] },
    `## Keys

An API key is money and trust in one line of text. Three rules:

- **Never in the code.** Code gets copied, shared and pushed to GitHub. Keys go in an environment variable or in the hosting service’s secret store.
- **One key per client and per purpose**, in an account that the client owns. When you leave, they keep it.
- **As few rights as possible**, and a spending limit wherever the service offers one.

If a key ever ends up in public, do not only delete the file. Make a new key and switch the old one off. The old one has already been copied.`,
    { type: 'quiz', id: 'whose-key', ask: 'Whose account should the client’s automation run on?', options: [
      { t: 'The client’s own. They pay the bill directly, and I am invited as a user', ok: true, why: 'If you are ill, or you fall out, their business goes on. It is also the honest way to show what it costs.' },
      { t: 'Mine, so that I can fix things quickly', why: 'Then their business depends on your credit card.' },
      { t: 'A shared one for all my clients', why: 'One leak, and every client is affected. You also cannot say what each of them costs.' },
    ] },
    `## Do it for real

This page cannot open a door on your computer. The **lab** can. It is part of this course, and it runs a bike shop’s system as a real web service. Three exercises there belong to this lesson: read an API page by page, answer a webhook, and finish an MCP server that ChatGPT or Claude can use. A check tells you what still goes wrong. [How to start the lab](#help-lab).`,
  ],
  sources: ['[Model Context Protocol](https://modelcontextprotocol.io) and its [Python SDK](https://github.com/modelcontextprotocol/python-sdk)', '[OWASP’s cheat sheet on keeping secrets](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)'],
};
