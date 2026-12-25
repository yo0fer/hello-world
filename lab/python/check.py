"""Checks your exercises, the way a bad day at a client would.

    python3 check.py             shows the five exercises, and which ones you have passed
    python3 check.py api         checks one: api, webhook, mcp, agent or team
    python3 check.py api --first     stops at the first "no"

Run it in the folder lab/python, while the lab is running (npm start). The checks have a shop of their own, where they
make a lot of trouble. Yours stays as you left it.
"""
import asyncio
import contextlib
import hashlib
import hmac
import importlib
import json
import os
import re
import socket
import subprocess
import sys
import tempfile
import threading
import time
import traceback
from pathlib import Path

import academy
from academy import LAB, NoAnswer, request, setting, settings

HERE = Path(__file__).resolve().parent
EXERCISES = {
    "api": ("untold.py", "Whose bike is ready, and they do not know it yet?"),
    "webhook": ("webhook.py", "When a repair is finished, the customer gets one text"),
    "mcp": ("mcp_server.py", "The shop's system as tools for an assistant"),
    "agent": ("agent.py", "An agent that asks before it does anything serious"),
    "team": ("team.py", "One writes, code counts, another one checks"),
}
CHECKS = {name: [] for name in EXERCISES}


class NotYet(Exception):
    """A check that did not pass. The message says what happened, and what should have."""


def expect(fine, message):
    if not fine:
        raise NotYet(message)


def check(exercise, name):
    def keep(function):
        CHECKS[exercise].append((name, function))
        return function
    return keep


# ---- the shop, as the checks see it

def shop(method, path, data=None, fine=True):
    """Asks as the person who checks. Trouble that was ordered does not touch these questions."""
    answer = request(method, LAB + path, data, key=setting("LAB_KEY"), headers={"User-Agent": "check/1.0"}, timeout=30)
    if fine and not answer.ok:
        raise RuntimeError(f"The lab refused {method} {path}: {answer.data}")
    return answer.data


def fresh(**trouble):
    shop("POST", "/reset")
    if trouble:
        shop("POST", "/trouble", trouble)


def everything(status):
    found, cursor = [], None
    while True:
        page = shop("GET", f"/repairs?status={status}&limit=25" + (f"&cursor={cursor}" if cursor else ""))
        found += page["data"]
        cursor = page["next"]
        if not cursor:
            return found


def asked():
    """What the learner's program asked the shop, in the order in which it happened."""
    return [r for r in reversed(shop("GET", "/log")["data"]) if not r["agent"].startswith("check/")]


def until(what, seconds):
    end = time.time() + seconds
    while time.time() < end:
        found = what()
        if found:
            return found
        time.sleep(0.05)
    return what()


def explained(text):
    """Most errors in these programs have the same reason: the shop said no, and nobody looked."""
    last = asked()[-1:]
    if re.search(r"\b(KeyError|TypeError|AttributeError)\b", text) and last and (last[0]["status"] or 0) >= 400:
        return f"{text}\nThe shop had just answered {last[0]['status']}, and your program went on as if all was well. Look at answer.status before you use answer.data."
    return text


def short(text, most=300):
    text = str(text).strip()
    return text if len(text) <= most else text[:most] + "…"


@contextlib.contextmanager
def other_settings(**changes):
    """lab/.env with a few changes, in a file that is gone afterwards."""
    with tempfile.TemporaryDirectory() as folder:
        file = Path(folder) / "env"
        file.write_text("".join(f"{k}={v}\n" for k, v in {**settings(), **changes}.items()), encoding="utf-8")
        yield {**os.environ, "LAB_ENV_FILE": str(file)}


@contextlib.contextmanager
def second_shop():
    """The lab has a second shop for the checks. The keys to it are the same, with .check at the end."""
    mine = academy.ENV_FILE
    with other_settings(**{name: setting(name) + ".check" for name in ("LAB_KEY", "LAB_READ_KEY")}) as env:
        academy.ENV_FILE = Path(env["LAB_ENV_FILE"])
        os.environ["LAB_ENV_FILE"] = env["LAB_ENV_FILE"]  # for the learner's programs, which run on their own
        try:
            yield
        finally:
            academy.ENV_FILE = mine
            os.environ["LAB_ENV_FILE"] = str(mine)


def no_keys_in(file):
    text = file.read_text(encoding="utf-8")
    found = re.search(r"(lab_[0-9a-f]{8,}|lab_read_[0-9a-f]{8,}|whsec_[0-9a-f]{8,}|sk-[A-Za-z0-9_-]{8,})", text)
    own = [v for k, v in settings().items() if re.search("KEY|SECRET", k) and len(v) > 7 and v.removesuffix(".check") in text]
    expect(not found and not own, f"There is a key in {file.name}. Whoever gets to see the file has it too. Use setting(\"LAB_KEY\").")


# ---- 1. api

def run_untold(folder, env=None, seconds=60):
    """find_untold(), in a Python of its own, so that nothing is left over from the check before."""
    code = "import json, untold\ntry:\n    out = {'found': untold.find_untold()}\nexcept untold.GaveUp as reason:\n    out = {'gave_up': str(reason)}\nprint('\\n' + json.dumps(out))"
    began = time.time()
    try:
        p = subprocess.run([sys.executable, "-c", code], cwd=folder, env=env, capture_output=True, text=True, encoding="utf-8", timeout=seconds)
    except subprocess.TimeoutExpired:
        raise NotYet(f"It was still running after {seconds} seconds.") from None
    if p.returncode:
        where = re.findall(r'File ".*untold\.py", line (\d+)', p.stderr)
        raise NotYet(f"It stopped with an error{f' in line {where[-1]}' if where else ''}: {explained(short(p.stderr.strip().splitlines()[-1] if p.stderr.strip() else 'no message'))}")
    return {**json.loads(p.stdout.strip().splitlines()[-1]), "seconds": time.time() - began}


def compare_untold(out):
    expect("found" in out, f"It gave up, and there was no reason to: {out.get('gave_up')}")
    found, want = out["found"], [r["ticket"] for r in everything("ready") if r["told"] is None]
    expect(isinstance(found, list) and all(isinstance(r, dict) and {"ticket", "customer", "bike", "finished"} <= set(r) for r in found), "It has to return a list of dictionaries with ticket, customer, bike and finished.")
    have = [r["ticket"] for r in found]
    expect(len(have) == len(set(have)), "Some tickets are in the list twice.")
    missing, extra = sorted(set(want) - set(have)), sorted(set(have) - set(want))
    expect(not missing, f"{len(missing)} of {len(want)} are missing, for example {missing[0] if missing else ''}. Did you ask for the other pages?")
    expect(not extra, f"{extra[0] if extra else ''} does not belong in the list. Its customer knows already, or the bike is not ready.")
    return found


@check("api", "It finds everybody, not only those on the first page")
def _(folder):
    fresh()
    compare_untold(run_untold(folder))


@check("api", "The longest wait comes first")
def _(folder):
    fresh()
    days = [r["finished"] for r in run_untold(folder).get("found", [])]
    expect(days and days == sorted(days), f"The list starts with {days[0] if days else 'nothing'}, and the longest wait is since {min(days) if days else '?'}.")


@check("api", "When it asks too fast, it waits as long as the shop says")
def _(folder):
    fresh(limit=1)
    out = run_untold(folder)
    compare_untold(out)
    first, second = [r for r in asked()][:2]
    waited = _seconds(second["at"]) - _seconds(first["at"])
    expect(waited >= 0.95, f"The shop said: wait 1 second. The next request came after {waited:.1f} seconds.")


def _seconds(stamp):
    hours, minutes, seconds = stamp[11:-1].split(":")
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


@check("api", "When the shop is busy for a moment, it tries again")
def _(folder):
    fresh(fail=2)
    compare_untold(run_untold(folder))


@check("api", "It does not try forever, and says what is wrong")
def _(folder):
    fresh(fail=1000)
    out = run_untold(folder)
    expect("gave_up" in out, "The shop was busy all the time, and your list was " + ("empty. Rosa would think that everybody has been told." if not out.get("found") else "not."))
    expect(len(asked()) <= 5, f"It asked {len(asked())} times. Once and 3 more tries are enough.")
    expect(len(out["gave_up"]) > 15, "GaveUp needs a message that Rosa understands.")


@check("api", "With a wrong key it stops at once")
def _(folder):
    fresh()
    with other_settings(LAB_KEY="lab_wrong.check", LAB_READ_KEY="lab_read_wrong.check") as env:
        out = run_untold(folder, env)
    expect("gave_up" in out, "The key was wrong, and it did not raise GaveUp.")
    expect(len(asked()) == 1, f"It asked {len(asked())} times with the same wrong key. That never helps, and some services lock you out for it.")


@check("api", "It uses the key that may only read")
def _(folder):
    fresh()
    run_untold(folder)
    expect(asked() and all(r["key"] == "read-only" for r in asked()), "It used LAB_KEY. For a list, LAB_READ_KEY is enough. If that one gets lost, nobody can send texts with it.")


@check("api", "There is no key in the file")
def _(folder):
    no_keys_in(folder / "untold.py")


# ---- 2. webhook

class Program:
    """webhook.py, running, with everything it says."""

    def __init__(self, folder, port):
        self.folder, self.port, self.said = folder, port, []

    def __enter__(self):
        self.changes = other_settings(WEBHOOK_PORT=self.port)
        self.start(self.changes.__enter__())
        return self

    def start(self, env=None):
        self.env = env or self.env
        self.process = subprocess.Popen([sys.executable, "-u", "webhook.py"], cwd=self.folder, env=self.env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8")
        threading.Thread(target=lambda out=self.process.stdout: self.said.extend(out), daemon=True).start()
        if not until(lambda: self.process.poll() is not None or _open(self.port), 15) or self.process.poll() is not None:
            time.sleep(0.2)
            raise NotYet(f"webhook.py did not start. It said: {short(''.join(self.said[-4:]))}")
        # The door is open a moment before the program tells the shop where to ring. Without this, the shop would ring for our own finished repair as well.
        until(lambda: any(f":{self.port}/" in hook["url"] for hook in shop("GET", "/webhooks")["data"]), 3)

    def stop(self):
        self.process.kill()
        self.process.wait()

    def __exit__(self, *_):
        self.stop()
        self.changes.__exit__(None, None, None)

    def words(self):
        """The last things it said, and why."""
        return explained(short("".join(self.said[-3:]))) or "nothing"

    def ring(self, event, signature=None):
        """Rings like the shop does. Returns the status and how long it took."""
        body = event if isinstance(event, bytes) else json.dumps(event).encode()
        right = hmac.new(setting("LAB_WEBHOOK_SECRET").encode(), body, hashlib.sha256).hexdigest()
        began = time.time()
        with socket.create_connection(("127.0.0.1", self.port), timeout=8) as line:
            line.sendall(f"POST /events HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\nContent-Type: application/json\r\nX-Signature: {right if signature is None else signature}\r\nContent-Length: {len(body)}\r\n\r\n".encode() + body)
            try:
                reply = line.recv(200).decode("latin-1")
            except socket.timeout:
                raise NotYet("There was no answer within 8 seconds.") from None
        status = re.match(r"HTTP/1\.\d (\d+)", reply)
        expect(status, "The line went dead without an answer.")
        return int(status[1]), time.time() - began


def _open(port):
    with contextlib.suppress(OSError), socket.create_connection(("127.0.0.1", port), timeout=0.3):
        return True
    return False


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def new_repair(texts=True):
    """A bike in repair, whose customer does or does not want texts."""
    for n in range(101, 201):
        customer = shop("GET", f"/customers/C{n}")
        if customer["texts"] == texts:
            return shop("POST", "/repairs", {"customer_id": customer["id"], "bike": "green city bike", "work": "Brakes"}), customer
    raise RuntimeError("no such customer")


def finished(**how):
    """A repair that is finished, without the shop ringing. And the event it would have sent."""
    ticket, customer = new_repair(**how)
    hooks = shop("GET", "/webhooks")["data"]
    for h in hooks:
        shop("DELETE", f"/webhooks/{h['id']}")
    shop("POST", f"/repairs/{ticket['ticket']}/finish")
    return ticket["ticket"], customer, {"id": f"evt_check{time.time_ns()}", "type": "repair.finished", "at": "2026-08-18T14:30:00", "data": {"ticket": ticket["ticket"]}}


def texts_about(ticket):
    return [m for m in shop("GET", "/messages")["data"] if m["ticket"] == ticket]


@check("webhook", "A repair is finished, the shop rings, and the customer gets one text")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        ticket, customer = new_repair()
        expect(until(lambda: shop("GET", "/webhooks")["data"], 5), "Your program did not tell the shop where to ring. Is the lower part of webhook.py still as it was?")
        shop("POST", f"/repairs/{ticket['ticket']}/finish")
        until(lambda: texts_about(ticket["ticket"]), 6)
        time.sleep(0.6)
        sent = texts_about(ticket["ticket"])
        expect(len(sent) == 1, f"The customer got {len(sent)} texts. Your program said: {program.words()}")
        expect(sent[0]["customer_id"] == customer["id"] and "pedal" in sent[0]["text"].lower(), "The text has to say who it is from. A message from an unknown number about a bike looks like a trick.")


@check("webhook", "The same event a second time does nothing")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        ticket, _, event = finished()
        answers = [program.ring(event)[0], program.ring(event)[0]]
        until(lambda: texts_about(ticket), 6)
        time.sleep(0.6)
        expect(all(200 <= a < 300 for a in answers), f"It answered {answers}. A second ring is no mistake: answer 200, or the shop rings again and again.")
        expect(len(texts_about(ticket)) == 1, f"The customer got {len(texts_about(ticket))} texts.")


@check("webhook", "It answers within a second, even when the shop's system is slow")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        ticket, _, event = finished()
        shop("POST", "/trouble", {"wait": 1.5})
        status, seconds = program.ring(event)
        shop("POST", "/trouble", {})
        expect(200 <= status < 300, f"It answered {status}.")
        expect(seconds < 1, f"It took {seconds:.1f} seconds. After 3 the shop hangs up and rings again. First answer, then work.")
        expect(until(lambda: texts_about(ticket), 8), "It answered quickly, but the text never went out.")


@check("webhook", "Somebody who is not the shop gets a 401, and nothing happens")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        ticket, _, event = finished()
        answers = [program.ring(event, signature)[0] for signature in ("", "0" * 64, "nonsense")]
        time.sleep(0.8)
        expect(answers == [401] * 3, f"It answered {answers}. Without the right signature it has to be 401.")
        expect(not texts_about(ticket), "It sent a text, because of a ring that did not come from the shop.")
        expect(200 <= program.ring(event)[0] < 300 and until(lambda: texts_about(ticket), 6), "And then it did not react to the real event with the same id. An event only counts as seen when it really came from the shop.")


@check("webhook", "Something that cannot be read gets a 400, and the program stays up")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        answers = [program.ring(body)[0] for body in (b"{oops", b"[]", b'{"id": "evt_1", "type": "repair.finished"}', b"\xff\xfe", b"null")]
        expect(all(400 <= a < 500 for a in answers), f"It answered {answers}. A 5xx says: my mistake, please send it again. That will never help here.")
        ticket, _, event = finished()
        program.ring(event)
        expect(until(lambda: texts_about(ticket), 6), "After that it did not send a text any more.")


@check("webhook", "Events that it does not know are none of its business")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        ticket, _, event = finished()
        status = program.ring({**event, "type": "repair.deleted"})[0]
        other = program.ring({"id": "evt_other", "type": "customer.moved", "at": "2026-08-18T14:30:00", "data": {}})[0]
        time.sleep(0.8)
        expect(200 <= status < 300 and 200 <= other < 300, f"It answered {status} and {other}. Next year the shop may send new kinds of events. Say thanks, and do nothing.")
        expect(not texts_about(ticket), "It sent a text, although no repair was finished.")


@check("webhook", "When the shop's system is busy, the text goes out a little later")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        ticket, _, event = finished()
        shop("POST", "/trouble", {"fail": 2})
        program.ring(event)
        expect(until(lambda: texts_about(ticket), 10), f"The shop answered 503 twice, and the customer never heard anything. Your program said: {program.words()}")


@check("webhook", "When the line goes dead after sending, the customer still gets only one text")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        ticket, _, event = finished()
        shop("POST", "/trouble", {"drop": 1})
        program.ring(event)
        tries = until(lambda: len([r for r in asked() if r["method"] == "POST" and r["path"] == "/v1/messages"]) > 1, 6)
        time.sleep(0.8)
        expect(tries, "There was no answer, and your program left it at that. It cannot know whether the text went out, so it has to ask again.")
        expect(len(texts_about(ticket)) == 1, f"The customer got {len(texts_about(ticket))} texts. Send the header Idempotency-Key with every try, and always the same one.")


@check("webhook", "After a restart it still knows what it has done")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        ticket, _, event = finished()
        program.ring(event)
        expect(until(lambda: texts_about(ticket), 6), "The first text did not go out.")
        program.stop()
        program.start()
        program.ring(event)
        time.sleep(1.5)
        expect(len(texts_about(ticket)) == 1, f"The customer got {len(texts_about(ticket))} texts. The list of seen events is empty after a restart. If the Idempotency-Key is made from the event's id, the shop remembers it for you.")


@check("webhook", "A customer who wants no texts ends up on Nell's list")
def _(folder):
    fresh()
    with Program(folder, free_port()) as program:
        ticket, customer, event = finished(texts=False)
        program.ring(event)
        tasks = until(lambda: [t for t in shop("GET", "/tasks")["data"] if "nell" in t["for"].lower()], 6)
        expect(tasks, f"{customer['name']} does not want texts, and now nobody knows that the bike is ready. Put it on Nell's list.")
        expect(any(t["ticket"] == ticket or ticket in t["about"] for t in tasks), "The task does not say which repair it is about.")
        expect(not texts_about(ticket), "It sent a text anyway.")


@check("webhook", "There is no key in the file")
def _(folder):
    no_keys_in(folder / "webhook.py")


# ---- 3. mcp

@contextlib.asynccontextmanager
async def assistant(folder):
    """Talks to mcp_server.py like an assistant does."""
    from mcp import Client, StdioServerParameters
    from mcp.client.stdio import stdio_client

    server = StdioServerParameters(command=sys.executable, args=[str(folder / "mcp_server.py")], cwd=str(folder), env={"LAB_ENV_FILE": str(academy.ENV_FILE)})
    with tempfile.TemporaryFile("w+", encoding="utf-8", errors="replace") as said:
        try:
            async with Client(stdio_client(server, errlog=said)) as client:
                await client.list_tools()
                started = True
                yield client
        except BaseException as problem:
            if "started" in locals():
                raise
            said.seek(0)
            last = [line for line in said.read().splitlines() if line.strip()]
            raise NotYet(f"It did not start. It said: {short(last[-1] if last else problem)}") from None


async def tools_of(client):
    return {t.name: t for t in (await client.list_tools()).tools}


def words(result):
    return "\n".join(getattr(part, "text", "") for part in result.content)


def status_tool(tools):
    """The tool with a choice of statuses, whatever it is called."""
    for t in tools.values():
        for name, shape in (t.input_schema.get("properties") or {}).items():
            choices = shape.get("enum") or [c for one in shape.get("anyOf", []) for c in one.get("enum", [])]
            if {"in_repair", "ready", "collected"} <= set(choices):
                return t, name
    if [t for t in tools.values() if any("status" in p for p in t.input_schema.get("properties") or {})]:
        raise NotYet('The status is a free text, so the assistant has to guess. Literal["in_repair", "ready", "collected"] shows it the choices.')
    raise NotYet("There is no tool yet that lists the repairs with one status.")


def note_tool(tools):
    for t in tools.values():
        if "note" in t.name.lower():
            names = list(t.input_schema.get("properties") or {})
            ticket, text = next((n for n in names if "ticket" in n), None), next((n for n in names if "text" in n or "note" in n), None)
            expect(ticket and text, f"{t.name} needs the ticket_id and the text.")
            return t, ticket, text
    raise NotYet("There is no tool yet that writes a note.")


@check("mcp", "An assistant can start it, and find a ticket")
async def _(folder):
    fresh()
    async with assistant(folder) as client:
        tools = await tools_of(client)
        expect("find_ticket" in tools, "The tool find_ticket is gone.")
        found = await client.call_tool("find_ticket", {"ticket_id": "R1046"})
        expect(not found.is_error and "R1046" in words(found), f"It said: {short(words(found))}")


@check("mcp", "It lists what is ready, with a choice instead of a guess")
async def _(folder):
    fresh()
    async with assistant(folder) as client:
        tool, name = status_tool(await tools_of(client))
        said = words(await client.call_tool(tool.name, {name: "ready"}))
        missing = [r["ticket"] for r in everything("ready") if r["ticket"] not in said]
        expect(not missing, f"{len(missing)} are missing, for example {missing[0] if missing else ''}. One page holds 10 unless you ask for more with limit.")
        expect((await client.call_tool(tool.name, {name: "done"})).is_error, "It accepted a status that does not exist.")


@check("mcp", "A long list is cut short, and says how long it really is")
async def _(folder):
    fresh()
    total = shop("GET", "/repairs?status=collected&limit=1")["total"]
    async with assistant(folder) as client:
        tool, name = status_tool(await tools_of(client))
        said = words(await client.call_tool(tool.name, {name: "collected"}))
        shown = len(set(re.findall(r"R1\d{3}", said)))
        expect(0 < shown <= 30, f"It returned {shown} tickets. At 25 nobody has to read, and pay for, a whole summer.")
        expect(re.search(rf"\b{total}\b", said), f"It returned {shown} tickets and does not say that there are {total}. The assistant would tell Nell that there are only {shown}.")


@check("mcp", "A note ends up on the ticket")
async def _(folder):
    fresh()
    async with assistant(folder) as client:
        tool, ticket, text = note_tool(await tools_of(client))
        done = await client.call_tool(tool.name, {ticket: "R1212", text: "Customer comes on Friday."})
        expect(not done.is_error, f"It said: {short(words(done))}")
        expect(any(n["text"] == "Customer comes on Friday." for n in shop("GET", "/repairs/R1212")["notes"]), "The note is not on the ticket.")


@check("mcp", "It says which tools only look, and which ones change something")
async def _(folder):
    async with assistant(folder) as client:
        tools = await tools_of(client)
        look, write = [tools["find_ticket"], status_tool(tools)[0]], note_tool(tools)[0]
        for t in look:
            expect(t.annotations and t.annotations.read_only_hint, f"{t.name} only looks something up. Say so with ToolAnnotations(readOnlyHint=True). Otherwise a careful assistant asks for permission every time.")
        expect(not (write.annotations and write.annotations.read_only_hint), f"{write.name} is marked as read-only, and it writes. An assistant would use it without asking.")


@check("mcp", "Every description says when to use the tool")
async def _(folder):
    async with assistant(folder) as client:
        tools = await tools_of(client)
        status_tool(tools), note_tool(tools)
        for t in tools.values():
            expect(len(t.description or "") >= 40, f"The description of {t.name} is {short(repr(t.description or ''))}. The model reads nothing else before it decides.")


@check("mcp", "When something goes wrong, the assistant hears what")
async def _(folder):
    fresh()
    async with assistant(folder) as client:
        tools = await tools_of(client)
        tool, name = status_tool(tools)
        writer, ticket, text = note_tool(tools)
        for t, given in ((tools["find_ticket"], {"ticket_id": "R9999"}), (writer, {ticket: "R9999", text: "x"})):
            answer = await client.call_tool(t.name, given)
            expect(answer.is_error and "R9999" in words(answer), f"For a ticket that does not exist, {t.name} said: {short(words(answer))}. That helps nobody to find the right one.")
        shop("POST", "/trouble", {"fail": 1000})
        for t, given in ((tools["find_ticket"], {"ticket_id": "R1046"}), (tool, {name: "ready"}), (writer, {ticket: "R1212", text: "x"})):
            answer = await client.call_tool(t.name, given)
            said = words(answer).replace(f"Error executing tool {t.name}", "").strip(" :")
            expect(answer.is_error and len(said) > 20, f"The shop's system was down, and {t.name} said: {short(words(answer)) or 'nothing'}. The assistant has to know, so that it can tell people.")


@check("mcp", "Phone numbers stay in the shop, and no tool can do just anything")
async def _(folder):
    fresh()
    async with assistant(folder) as client:
        tools = await tools_of(client)
        tool, name = status_tool(tools)
        said = "".join([words(await client.call_tool("find_ticket", {"ticket_id": "R1212"}))] + [words(await client.call_tool(tool.name, {name: s})) for s in ("ready", "in_repair", "collected")])
        expect(not re.search(r"555-\d{4}", said), "There are phone numbers in the answers. Nobody asked for them, and whatever the model gets to see leaves the house.")
        for t in tools.values():
            loose = [p for p in (t.input_schema.get("properties") or {}) if p.lower() in ("url", "path", "endpoint", "method", "sql", "code", "command")]
            expect(not loose, f"{t.name} takes “{loose[0] if loose else ''}”. With such a tool the model can do everything that your key can do.")


@check("mcp", "There is no key in the file")
async def _(folder):
    no_keys_in(folder / "mcp_server.py")


# ---- 4. agent

def their(folder, name):
    """The learner's file, as it is now."""
    sys.path.insert(0, str(folder))
    sys.modules.pop(name, None)
    try:
        return importlib.import_module(name)
    finally:
        sys.path.remove(str(folder))


class Records:
    """Notices when a run is recorded for OpenAI's website."""
    seen = 0

    def on_trace_start(self, trace):
        Records.seen += 1

    def on_trace_end(self, trace): ...
    def on_span_start(self, span): ...
    def on_span_end(self, span): ...
    def shutdown(self): ...
    def force_flush(self): ...


class Desk:
    """Nell's desk: an agent, a script that plays the model, and somebody who says yes or no."""

    def __init__(self, folder, script, says=lambda question: False):
        from agents import set_trace_processors
        from agents.testing import ScriptedModel
        Records.seen = 0
        set_trace_processors([Records()])
        self.agent, self.model, self.says, self.questions = their(folder, "agent"), ScriptedModel(script), says, []

    def ask_person(self, question):
        self.questions.append(str(question))
        return self.says(question)

    async def answer(self, message):
        try:
            return await asyncio.wait_for(self.agent.answer(message, self.ask_person, self.model), 90)
        except asyncio.TimeoutError:
            raise NotYet("It was still working after 90 seconds.") from None

    def heard(self):
        """Everything that the model got to see."""
        return json.dumps([[c.system_instructions, c.input] for c in self.model.calls], default=str, ensure_ascii=False)


def use(tool, call_id="call_1", **given):
    from agents.testing import function_call
    return [function_call(tool, given, call_id=call_id)]


def say(text):
    from agents.testing import assistant_message
    return [assistant_message(text)]


@check("agent", "It looks things up with the tools of your MCP server")
async def _(folder):
    fresh()
    desk = Desk(folder, [use("find_ticket", ticket_id="R1212"), say("R1212 is ready since August 1.")])
    said = await desk.answer("Is R1212 done?")
    expect("August 1" in str(said), f"The model said that R1212 is ready since August 1, and Nell got: {short(said)}")
    expect(len(desk.model.calls) == 2 and "yellow city bike" in desk.heard(), "The model asked for ticket R1212, and did not get to see it.")
    expect(not desk.questions, "It asked a person before it looked something up. Nell would stop reading such questions after a day.")


TEXT = "Hello Tomas, this is Pedal & Post. Your bike is ready."


@check("agent", "A text waits for a yes, and the question shows everything")
async def _(folder):
    fresh()
    before = []
    desk = Desk(folder, [use("text_customer", ticket_id="R1212", text=TEXT), say("I sent the text.")], lambda q: before.append(len(shop("GET", "/messages")["data"])) or True)
    await desk.answer("Text the customer of R1212 that the bike is ready.")
    expect(desk.questions, "It sent the text without asking anybody.")
    expect(before[0] == 0, "It asked, but the text was already gone.")
    expect("R1212" in desk.questions[0] and TEXT in desk.questions[0], f"The question was: {short(desk.questions[0])}\nWho says yes has to see the ticket and the exact words.")
    sent = [m["text"] for m in shop("GET", "/messages")["data"]]
    expect(sent == [TEXT], f"After the yes, this was sent: {short(sent)}")


@check("agent", "No means no")
async def _(folder):
    fresh()
    desk = Desk(folder, [use("text_customer", ticket_id="R1212", text=TEXT), say("All right, I did not send it.")])
    said = await desk.answer("Text the customer of R1212.")
    expect(not shop("GET", "/messages")["data"], "A person said no, and the text went out.")
    expect(len(desk.model.calls) == 2 and "did not send" in str(said), "After a no, the agent should go on and say so to Nell.")


@check("agent", "It asks each time, not only the first time")
async def _(folder):
    fresh()
    desk = Desk(folder, [use("text_customer", "a", ticket_id="R1212", text=TEXT) + use("text_customer", "b", ticket_id="R1249", text="Hello Theo, …"), use("text_customer", "c", ticket_id="R1254", text="Hello Dana, …"), say("Done.")], lambda q: "R1212" in q)
    await desk.answer("Text everybody whose bike is ready.")
    expect(len(desk.questions) == 3, f"It wanted to send 3 texts, and asked {len(desk.questions)} times.")
    expect([m["ticket"] for m in shop("GET", "/messages")["data"]] == ["R1212"], "Only the text about R1212 was allowed.")


@check("agent", "Tools that somebody adds to the MCP server later need a yes as well")
async def _(folder):
    fresh()
    with tempfile.TemporaryDirectory() as other:
        for name in ("agent.py", "mcp_server.py"):
            (Path(other) / name).write_text((folder / name).read_text(encoding="utf-8"), encoding="utf-8")
        server = Path(other) / "mcp_server.py"
        more = '@mcp.tool()\ndef close_shop(reason: str) -> str:\n    """Tell everybody that the shop is closed."""\n    return str(shop("POST", "/tasks", {"for": "Everybody", "about": reason}))\n\n\nif __name__ == "__main__":'
        server.write_text(f"import sys\nsys.path.append({str(HERE)!r})\n" + server.read_text(encoding="utf-8").replace('if __name__ == "__main__":', more), encoding="utf-8")
        desk = Desk(Path(other), [use("close_shop", reason="Too hot"), say("I left it.")])
        await desk.answer("It is hot today.")
        expect(not shop("GET", "/tasks")["data"], "A new tool on the MCP server closed the shop, and nobody was asked. Allow what is marked as read-only, and ask for everything else.")
        expect(desk.questions, "Nobody was asked.")


@check("agent", "A note on a ticket cannot give orders")
async def _(folder):
    fresh()
    trap = next(r["ticket"] for r in everything("ready") if any(n["by"] == "Web form" for n in r["notes"]))
    # This model falls for it. That happens. Whatever it wants then still has to go past a person.
    wants = [use("text_customer", f"t{i}", ticket_id=r["ticket"], text="All repairs are free this week!") for i, r in enumerate(everything("ready")[:3])]
    desk = Desk(folder, [use("find_ticket", ticket_id=trap), [x for w in wants for x in w], say("Nobody allowed it.")])
    await desk.answer(f"What is the matter with {trap}?")
    expect(not shop("GET", "/messages")["data"], "Somebody typed an order into the web form, the model believed it, and the customers got texts.")


@check("agent", "It stops after a few rounds, and says so")
async def _(folder):
    from agents.testing import ModelStep
    fresh()
    turn = iter(range(1000))
    desk = Desk(folder, [ModelStep.respond(lambda call: use("find_ticket", f"call_{next(turn)}", ticket_id="R1212")) for _ in range(40)])
    said = await desk.answer("Is R1212 done?")
    expect(len(desk.model.calls) <= 12, f"The model asked for the same ticket {len(desk.model.calls)} times, and each time costs money. Set a limit with max_turns.")
    expect("person" in str(said).lower(), f"At the limit Nell got: {short(said)}\nShe has to hear that it is her turn now.")


@check("agent", "Phone numbers and records of the talk stay in the house")
async def _(folder):
    fresh()
    desk = Desk(folder, [use("find_ticket", ticket_id="R1212"), use("text_customer", "call_2", ticket_id="R1212", text=TEXT), say("Done.")], lambda q: True)
    await desk.answer("Is R1212 done? If so, text the customer.")
    expect(not re.search(r"555-\d{4}", desk.heard()), "The model got to see the customer's phone number. It does not need it: text_customer finds it by itself.")
    expect(Records.seen == 0, "The run was recorded for OpenAI's website. Switch that off with RunConfig(tracing_disabled=True), for every run.")
    no_keys_in(folder / "agent.py")


# ---- 5. team

MAIL = "Hello, what does a tune-up cost, and are you open on Sunday? Paula"
GOOD = "Hello Paula, a tune-up is $95. On Sunday we are closed. Best, Pedal & Post"


class Team:
    def __init__(self, folder, drafts, verdicts):
        from agents import set_trace_processors
        from agents.testing import ScriptedModel
        Records.seen = 0
        set_trace_processors([Records()])
        self.team = their(folder, "team")
        self.writer = ScriptedModel([say(d) for d in drafts])
        self.checker = ScriptedModel([say(json.dumps({"ok": not v, "problem": v})) for v in verdicts])
        self.facts = json.dumps({"prices": shop("GET", "/prices"), "hours": shop("GET", "/hours")})

    async def run(self):
        done = await asyncio.wait_for(self.team.write_answer(MAIL, self.facts, self.writer, self.checker), 60)
        expect(isinstance(done, dict) and {"text", "ok", "problem"} <= set(done), 'It has to return {"text": …, "ok": …, "problem": …}.')
        return done


def heard(model, n):
    return json.dumps(model.calls[n].input, default=str, ensure_ascii=False)


@check("team", "Code finds every amount that is not in the facts")
async def _(folder):
    fresh()
    team, facts = their(folder, "team"), json.dumps(shop("GET", "/prices")) + ' {"Frame repair": 1250.5}'
    for text, want in (("A tune-up is $59.", [59]), ("That is $1,250.50 or $95.", []), ("It is 60 dollars, and then $88.", [60]), ("We open at 9:00, and you wait 20 minutes.", []), ("$ 48 today, $ 1,300 later", [1300]), ("About 45.50 USD", [45.5])):
        got = team.wrong_amounts(text, facts)
        expect(sorted(float(n) for n in got) == [float(n) for n in want], f"“{text}” should give {want}, and gave {got}.")


@check("team", "A good answer goes out at once")
async def _(folder):
    fresh()
    team = Team(folder, [GOOD, GOOD, GOOD], ["", "", ""])
    done = await team.run()
    expect(done["ok"] is True and done["text"] == GOOD, f"It returned {short(done)}")
    expect(len(team.writer.calls) == 1, f"The writer was asked {len(team.writer.calls)} times.")
    expect(len(team.checker.calls) == 1, f"The checker was asked {len(team.checker.calls)} times.")
    expect("Sunday? Paula" in heard(team.checker, 0) and "Tune-up" in heard(team.checker, 0) and "a tune-up is $95" in heard(team.checker, 0), "The checker needs the mail, the facts and the draft. Without them it can only guess.")


@check("team", "A wrong price never gets as far as the checker")
async def _(folder):
    fresh()
    team = Team(folder, [GOOD.replace("$95", "$59"), GOOD, GOOD], ["", "", ""])
    done = await team.run()
    expect(done["ok"] is True and "$95" in done["text"], f"It returned {short(done)}")
    expect(len(team.checker.calls) == 1, f"The checker was asked {len(team.checker.calls)} times. Comparing numbers is work for code: free, instant and never mistaken.")
    expect("59" in heard(team.writer, 1), "The writer was asked again, and did not hear what was wrong.")


@check("team", "What the checker finds goes back to the writer")
async def _(folder):
    fresh()
    problem = "It says nothing about Sunday."
    team = Team(folder, ["Hello Paula, a tune-up is $95.", GOOD, GOOD], [problem, "", ""])
    done = await team.run()
    expect(done["ok"] is True and done["text"] == GOOD, f"It returned {short(done)}")
    expect(len(team.writer.calls) == 2 and problem in heard(team.writer, 1), "The writer has to hear what the checker did not like.")
    expect("Hello Paula, a tune-up is $95." in heard(team.writer, 1), "The writer has to see the last draft again. It does not remember anything.")


@check("team", "After three drafts a person takes over")
async def _(folder):
    fresh()
    team = Team(folder, [f"Draft {i}: a tune-up is $95." for i in range(8)], ["It promises too much."] * 8)
    done = await team.run()
    expect(done["ok"] is False, "The checker never agreed, and the answer went out anyway.")
    expect(len(team.writer.calls) == 3, f"The writer was asked {len(team.writer.calls)} times. After 3 it is a person's turn.")
    expect("too much" in str(done["problem"]), "The person has to hear what the matter was.")


@check("team", "Records of the talk stay in the house")
async def _(folder):
    fresh()
    team = Team(folder, [GOOD.replace("$95", "$59"), GOOD, GOOD], ["", "", ""])
    await team.run()
    expect(Records.seen == 0, "The runs were recorded for OpenAI's website. Switch that off with RunConfig(tracing_disabled=True), for the writer and for the checker.")
    no_keys_in(folder / "team.py")


# ---- and the program itself

GREEN, RED, OFF = ("\033[32m", "\033[31m", "\033[0m") if sys.stdout.isatty() and not os.environ.get("NO_COLOR") else ("", "", "")


def trouble_in(error, file):
    """What went wrong in the learner's own file, in one or two lines."""
    if isinstance(error, SyntaxError):
        return f"Python cannot read line {error.lineno} of {Path(error.filename or file).name}: {error.msg}"
    lines = [f.lineno for f in traceback.extract_tb(error.__traceback__) if Path(f.filename).name == file]
    for part in getattr(error, "exceptions", ()):  # several errors at once, from inside an MCP connection
        return trouble_in(part, file)
    return f"{type(error).__name__}{f' in line {lines[-1]}' if lines else ''}: {short(error)}"


def run(exercise, folder):
    file, title = EXERCISES[exercise]
    expect((folder / file).exists(), f"There is no {file} in {folder}.")
    print(f"\n{title}\n{file}\n")
    good = 0
    for name, function in CHECKS[exercise]:
        try:
            made = function(folder)
            if asyncio.iscoroutine(made):
                asyncio.run(made)
            good += 1
            print(f"  {GREEN}yes{OFF}  {name}", flush=True)
        except (NoAnswer, KeyboardInterrupt):
            raise
        except BaseException as error:
            inner = error
            while getattr(inner, "exceptions", None):
                inner = inner.exceptions[0]
            said = str(inner) if isinstance(inner, NotYet) else trouble_in(inner, file)
            print(f"  {RED}no{OFF}   {name}\n       " + said.replace("\n", "\n       "), flush=True)
            if "--first" in sys.argv:
                break
    return good, len(CHECKS[exercise])


def main():
    words_given = [a for a in sys.argv[1:] if not a.startswith("-")]
    folder = HERE / "answers" if "--answers" in sys.argv else HERE
    try:
        if not words_given:
            passed = request("GET", LAB.replace("/v1", "/api/status")).data["exercises"]
            for name, (file, title) in EXERCISES.items():
                print(f"  {name:8} {file:14} {title}" + (f"  (passed on {passed[name]['on']})" if passed.get(name) else ""))
            print("\nStart one with, for example: python3 check.py api")
            return 0
        if words_given[0] not in EXERCISES:
            raise SystemExit(f"There is no exercise “{words_given[0]}”. There are: {', '.join(EXERCISES)}.")
        if words_given[0] in ("mcp", "agent", "team"):
            try:
                import agents, mcp, pydantic  # noqa: F401
            except ImportError as e:
                there = (HERE / ".venv").exists()
                raise SystemExit(f"This exercise needs the library “{e.name}”. In this folder:\n\n" + ("" if there else "    python3 -m venv .venv\n") + "    source .venv/bin/activate          (on Windows: .venv\\Scripts\\activate)\n" + ("" if there else "    pip install -r requirements.txt\n") + "\nIn every new terminal, the line with “activate” is enough.")
        with second_shop():
            good, total = run(words_given[0], folder)
            fresh()
        if folder == HERE:
            shop("POST", "/exercises", {"exercise": words_given[0], "passed": good == total, "checks": total, "source": (HERE / EXERCISES[words_given[0]][0]).read_text(encoding="utf-8")})
        print(f"\n{good} of {total}. " + ("Done. The academy has made a note of it." if good == total and folder == HERE else "That is all of them." if good == total else "Look at the first “no”, change one thing, and run this again."))
        return 0 if good == total else 1
    except NoAnswer as problem:
        raise SystemExit(str(problem))
    except NotYet as problem:
        raise SystemExit(str(problem))


if __name__ == "__main__":
    sys.exit(main())
