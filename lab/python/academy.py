"""What your programs need to talk to the lab. Only Python itself, nothing to install.

    from academy import LAB, request, setting

    answer = request("GET", f"{LAB}/repairs/R1046", key=setting("LAB_READ_KEY"))
    print(answer.status, answer.data)

You can also ask from the terminal, without writing a program:

    python3 academy.py GET /repairs/R1046
    python3 academy.py POST /repairs/R1046/notes text="Called, no answer."
"""
import json
import os
import re
import sys
from collections import namedtuple
from http.client import HTTPException
from itertools import takewhile
from pathlib import Path
from urllib import error, parse
from urllib.request import ProxyHandler, Request, build_opener

HERE = Path(__file__).resolve().parent
ENV_FILE = Path(os.environ.get("LAB_ENV_FILE") or HERE.parent / ".env")


def settings():
    """lab/.env as a dictionary. Lines like KEY=value. Quotes come off, and " #" starts a remark."""
    found = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            m = re.match(r"\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$", line)
            if m:
                quoted = re.match(r"""(["'])(.*?)\1\s*(?:#.*)?$""", m[2])
                found[m[1]] = quoted[2] if quoted else re.sub(r"(^|\s+)#.*$", "", m[2])
    return found


def setting(name, default=None):
    """One value from lab/.env, or else from your terminal. Keys belong there, and never in a program."""
    value = settings().get(name) or os.environ.get(name) or default
    if value is None:
        raise SystemExit(f"{name} is missing. Start the lab once with: npm start\nIt writes its own keys into {ENV_FILE}.")
    return value


LAB = f"http://127.0.0.1:{setting('LAB_PORT', '4173')}/v1"
_openers = {}  # one for programs on this computer, which an office proxy has no business with, and one for everything else


class NoAnswer(Exception):
    """Nobody answered, or the line went dead. What you asked for may or may not have been done."""
    nobody_there = False


class Answer(namedtuple("Answer", "status data headers")):
    """What came back. .status is a number, .data is a dictionary, a list or a text, .headers.get("Retry-After") reads a header."""

    @property
    def ok(self):
        return 200 <= self.status < 300


def request(method, url, data=None, *, query=None, key=None, headers=None, timeout=10):
    """One request, and whatever came back.

    A refusal is an answer too, so look at .status before you use .data.
    data goes out as JSON, query is put behind the address, key goes into the Authorization header.
    Raises NoAnswer when there was none. For something that only reads, asking again is harmless. For a change it may not be.
    """
    if query:
        url += ("&" if "?" in url else "?") + parse.urlencode({k: v for k, v in query.items() if v is not None})
    sent = {"Accept": "application/json", "User-Agent": "my-program/1.0", **(headers or {})}
    body = None
    if data is not None:
        body = json.dumps(data).encode()
        sent["Content-Type"] = "application/json"
    if key:
        sent["Authorization"] = f"Bearer {key}"
    near = parse.urlsplit(url).hostname in ("localhost", "127.0.0.1", "::1")
    opener = _openers.get(near) or _openers.setdefault(near, build_opener(ProxyHandler({})) if near else build_opener())
    try:
        try:
            with opener.open(Request(url, data=body, headers=sent, method=method), timeout=timeout) as r:
                return _read(r.status, r)
        except error.HTTPError as e:
            with e:
                return _read(e.code, e)
    except (error.URLError, HTTPException, OSError) as e:
        why = getattr(e, "reason", None) or e
        if isinstance(why, ConnectionRefusedError):
            problem = NoAnswer(f"Nobody is listening at {url.split('/v1')[0]}. Is the lab running? Start it with: npm start")
            problem.nobody_there = True
            raise problem from None
        raise NoAnswer(f"No answer to {method} {url}: {why or 'the line went dead'}") from None


def _read(status, response):
    raw = response.read().decode("utf-8", "replace")
    try:
        data = json.loads(raw) if raw else None
    except ValueError:
        data = raw
    return Answer(status, data, response.headers)


def _from_words(words):
    """text="Called, no answer." fail=2   becomes   {"text": "Called, no answer.", "fail": 2}. JSON is fine too."""
    words = list(takewhile(lambda word: not word.startswith("#"), words))  # not every terminal leaves out what comes after a #
    if not words:
        return None
    if words[0].lstrip().startswith("{"):
        return json.loads(" ".join(words))
    data = {}
    for word in words:
        name, equals, value = word.partition("=")
        if not equals:
            raise ValueError(f"I do not understand “{word}”")
        try:
            data[name] = json.loads(value)
        except ValueError:
            data[name] = value
    return data


if __name__ == "__main__":
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    try:
        reply = request(sys.argv[1].upper(), LAB + "/" + sys.argv[2].lstrip("/"), _from_words(sys.argv[3:]), key=setting("LAB_KEY"))
    except ValueError as problem:
        raise SystemExit(f"{problem}.\nAn example: python3 academy.py POST /repairs/R1046/notes text=\"Called, no answer.\"")
    except NoAnswer as problem:
        raise SystemExit(str(problem))
    print(reply.status, f"  Retry-After: {reply.headers['Retry-After']}" if reply.headers["Retry-After"] else "")
    print(reply.data if isinstance(reply.data, str) else json.dumps(reply.data, indent=2, ensure_ascii=False))
