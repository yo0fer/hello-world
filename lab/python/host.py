"""Runs a learner's solution in a separate Python process, one JSON message per line.

Used by the local lab and the automated tests. The parent sends {"load": {...}}, {"call": {...}} or {"exercise": {...}}, and answers the
{"shop": ...} and {"ai": ...} requests that come back while a call is running.
"""
import asyncio
import json
import sys

wire_in, wire_out = sys.stdin, sys.stdout


def say(message):
    wire_out.write(json.dumps(message) + "\n")
    wire_out.flush()


def ask(kind):
    def send(request_json):
        say({kind: json.loads(request_json)})
        return wire_in.readline()

    return send


def main():
    setup = json.loads(wire_in.readline())
    space = {"__name__": "sandbox"}
    exec(compile(setup["bootstrap"], "<sandbox>", "exec"), space)
    say({"ready": True})
    for line in wire_in:
        message = json.loads(line)
        if "load" in message:
            say({"done": space["load_solution"](message["load"]["source"], message["load"]["entry"])})
        elif "exercise" in message:
            x = message["exercise"]
            say({"done": json.loads(asyncio.run(space["run_exercise"](x["source"], x["check"], json.dumps(x.get("data") or {}))))})
        elif "call" in message:
            call = message["call"]
            out = asyncio.run(space["run_solution"](call["entry"], json.dumps(call["args"]), ask("shop"), ask("ai")))
            say({"done": json.loads(out)})


main()
