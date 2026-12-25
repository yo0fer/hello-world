"""Runs a program from the academy as an ordinary Python program, against the client's systems as a real web service.

In the academy on this computer, open a client's Build page and choose "Work in my own editor".
Your program is then a file in lab/programs, and this tests it:

    python3 run.py <client> <system>              with the practice model
    python3 run.py <client> <system> --rough      with a bad connection: some calls fail
    python3 run.py <client> <system> --live       with the AI from lab/.env. That costs money, usually a few cents
    python3 run.py <client> <system> --show T3    everything that happened in case T3

These are the same test cases as in the page. The acceptance test stays there.
"""
import argparse
import asyncio
import contextlib
import inspect
import io
import json
import sys
import time
import traceback
from pathlib import Path

from academy import HERE, LAB, NoAnswer, request, setting


class ShopError(Exception):
    """One of the client's systems says no. Look at .code: timeout, not_found, taken, bad_request."""

    def __init__(self, code, message):
        super().__init__(message)
        self.code, self.message = code, message

    def __str__(self):
        return f"{self.code}: {self.message}"


def lab(method, path, data=None, query=None, timeout=30):
    """One question to the lab. Waits when the lab says that it is too fast."""
    while True:
        try:
            answer = request(method, LAB + path, data, query=query, key=setting("LAB_KEY"), timeout=timeout)
        except NoAnswer as problem:
            if problem.nobody_there:
                raise SystemExit(str(problem)) from None
            raise
        if answer.status != 429:
            return answer
        time.sleep(float(answer.headers.get("Retry-After") or 1))


class Shop:
    """The client's systems. shop.something(...) becomes GET or POST /v1/runs/<id>/something."""

    def __init__(self, run):
        self._run, self._methods = run["id"], {m["name"]: m for m in run["methods"]}

    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)

        def method(*args, **named):
            if name not in self._methods:
                raise ShopError("unknown", f"shop has no '{name}'. It can do: {', '.join(self._methods)}.")
            takes = [p["name"] for p in self._methods[name]["params"]]
            if len(args) > len(takes):
                raise ShopError("bad_request", f"{name}() takes {len(takes)} values, and it was given {len(args)}.")
            given = {**dict(zip(takes, args)), **named}
            path = f"/runs/{self._run}/{name}"
            try:
                answer = lab("POST", path, plain(given)) if self._methods[name]["changes"] else lab("GET", path, query=given)
            except NoAnswer:
                raise ShopError("timeout", "The line went dead. It may or may not have done what you asked.") from None
            if not answer.ok:
                raise ShopError(answer.data["error"]["code"], answer.data["error"]["message"])
            return answer.data["value"]

        return method


class AI:
    """The model, with the same five uses as in the page."""

    def __init__(self, run):
        self._run = run["id"]

    async def _call(self, what, **given):
        answer = await asyncio.to_thread(lab, "POST", f"/runs/{self._run}/ai/{what}", plain(given), None, 180)
        if not answer.ok:
            raise RuntimeError(answer.data["error"]["message"])
        return answer.data["value"]

    async def classify(self, text, labels, instructions=""):
        return await self._call("classify", text=text, labels=labels, instructions=instructions)

    async def extract(self, text, fields, context=""):
        return await self._call("extract", text=text, fields=fields, context=context)

    async def write(self, instructions, facts=None, language="en"):
        return await self._call("write", instructions=instructions, facts=facts, language=language)

    async def answer(self, question, sources, instructions=""):
        return await self._call("answer", question=question, sources=sources, instructions=instructions)

    async def ask(self, prompt):
        return await self._call("ask", prompt=prompt)


def plain(value):
    """Only what JSON knows."""
    if inspect.iscoroutine(value):
        value.close()
        raise TypeError("Something has not finished yet. Did you forget 'await' in front of ai.something()?")
    if isinstance(value, dict):
        return {str(k): plain(v) for k, v in value.items()}
    if isinstance(value, (list, tuple, set)):
        return [plain(v) for v in value]
    return value if value is None or isinstance(value, (str, int, float, bool)) else str(value)


def what_happened(error, file):
    """An error, with the line in your file where it came from."""
    if isinstance(error, SyntaxError):
        line, message = error.lineno, error.msg
    else:
        lines = [f.lineno for f in traceback.extract_tb(error.__traceback__) if f.filename == str(file)]
        line, message = (lines[-1] if lines else None), str(error)
    text = file.read_text(encoding="utf-8").splitlines()
    return {"type": type(error).__name__, "message": message, "line": line, "code": text[line - 1].strip() if line and line <= len(text) else "", "hint": ""}


async def one_case(handle, job, run, file):
    """Calls your function once, like the page does. Returns what the lab wants to know about it."""
    out, result = io.StringIO(), {}
    with contextlib.redirect_stdout(out):
        try:
            value = handle(*job["args"], Shop(run), AI(run))
            result["value"] = plain(await value if inspect.isawaitable(value) else value)
        except Exception as error:
            result["error"] = what_happened(error, file)
    return {**result, "printed": out.getvalue()}


def show(case):
    print(f"\n{case['id']}  {case['title']}")
    for step in case["trace"]:
        if step["t"] == "print":
            print(f"  printed   {step['text'].rstrip()}")
        else:
            name = f"shop.{step['name']}" if step["t"] == "shop" else f"ai.{step.get('kind')}"
            given = json.dumps(step.get("args") or step.get("input") or {}, ensure_ascii=False)
            got = step.get("error") or json.dumps(step.get("result", step.get("output")), ensure_ascii=False)
            print(f"  {name}  {given[:400]}\n      {str(got)[:600]}")
    if case["why"]:
        print(f"  {case['why']}")


async def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("client")
    parser.add_argument("system")
    parser.add_argument("file", nargs="?", type=Path, help="another file than the one in lab/programs")
    parser.add_argument("--rough", action="store_true", help="some calls fail")
    parser.add_argument("--live", action="store_true", help="use the AI from lab/.env")
    parser.add_argument("--show", metavar="CASE", help="show everything that happened in one case")
    want = parser.parse_args()

    started = lab("POST", "/runs", {"client": want.client, "system": want.system, "trouble": want.rough, "live": want.live})
    if not started.ok:
        raise SystemExit(started.data["error"]["message"])
    run = started.data
    file = (want.file or Path(setting("LAB_PROGRAMS", HERE.parent / "programs")) / f"{want.client}-{want.system}.py").resolve()
    if not file.exists():
        raise SystemExit(f"There is no {file}. In the academy, open the Build page and choose “Work in my own editor”.")
    space = {"__name__": "solution", "__file__": str(file), "ShopError": ShopError, "json": json}
    try:
        exec(compile(file.read_text(encoding="utf-8"), str(file), "exec"), space)
    except Exception as error:
        x = what_happened(error, file)
        raise SystemExit(f"{x['type']} in line {x['line']}: {x['message']}\n    {x['code']}")
    if not callable(space.get(run["entry"])):
        raise SystemExit(f"There is no function called {run['entry']} in {file.name}. The lab calls {run['entry']}(...), so keep that name.")

    print(f"{run['client']}, {run['jobs']} cases" + (", with a bad connection" if want.rough else "") + (", with a live model" if want.live else ""))
    while True:
        job = lab("POST", f"/runs/{run['id']}/next").data["job"]
        if job is None:
            break
        lab("POST", f"/runs/{run['id']}/done", await one_case(space[run["entry"]], job, run, file))
        print(".", end="", flush=True)
    print("\n")
    report = lab("GET", f"/runs/{run['id']}").data
    for case in report["cases"]:
        if want.show and case["id"].lower() == want.show.lower():
            show(case)
        elif not want.show and not case["ok"]:
            problem = case["error"]
            print(f"  {case['id']:5} {case['title'][:90]}\n        " + (f"{problem['type']}{' in line ' + str(problem['line']) if problem['line'] else ''}: {problem['message']}" if problem else case["why"]))
    grade = report["grade"]
    print()
    for c in grade["checks"]:
        if c["rate"] is not None:
            print(f"  {'yes' if c['passed'] else 'no '}  {c['name']}: {c['hits']} of {c['total']}" + ("" if c["passed"] else f", and it needs {round(c['need'] * 100)}%"))
    print(f"\n{grade['score']} points. " + ("Good enough for the acceptance test. Bring the file back to the page, and try it there." if grade["passed"] else "Not good enough yet. For one case in detail, add for example: --show " + next((c["id"] for c in report["cases"] if not c["ok"]), "T1")))


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        sys.exit("\nStopped.")
