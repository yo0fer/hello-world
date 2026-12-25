"""Exercise 2, a webhook: when a repair is finished, the customer gets one text within a minute.

Nobody has to ask the shop's system every few minutes. It rings at this program when something happens.
There is a first version below. It works, as long as nothing goes wrong.

    python3 webhook.py                                       waits for the shop to ring. Stop it with Control and C
    python3 academy.py POST /repairs/R1263/finish            in a second terminal: the mechanic is done with R1263
    python3 academy.py GET /messages                         what was sent
    python3 academy.py GET /deliveries                       every ring, and what this program answered
    python3 academy.py GET /webhooks                         who gets a ring. The shop remembers this program after it has stopped
    python3 academy.py DELETE /webhooks/wh_...               no more rings for the one with this id

    python3 check.py webhook                                 checks it, on bad days too
"""
import hashlib
import hmac
import json
import queue
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from academy import LAB, NoAnswer, request, setting

todo = queue.Queue()  # what is still to be done after the shop got its answer
seen = set()          # the ids of the events that were here before


def receive(body, signature):
    """Decide quickly, and leave the work for later. Returns the status that the shop gets to see.

    body is what the shop sent, as bytes. signature is the header X-Signature.
    """
    # What is still missing:
    # 1. Is it really the shop? The signature must be the HMAC-SHA256 of the body with LAB_WEBHOOK_SECRET, in hex.
    #    If not: 401, and nothing else happens. hmac.compare_digest compares two texts safely.
    # 2. Can it be read? If it is not JSON, or something is missing in it: 400.
    # 3. Other kinds of events than repair.finished: 200, and nothing else happens.
    # 4. The same event again (it has the same id): 200, and nothing else happens.
    # 5. The shop waits only 3 seconds. Put the work into the queue "todo" and answer right away.
    event = json.loads(body)
    tell_customer(event["data"]["ticket"], event["id"])
    return 200


def tell_customer(ticket, event_id):
    """Text the customer that the bike is ready. Exactly once, whatever happens."""
    # What is still missing:
    # 6. Status 503, 429 or NoAnswer: try again after a moment. With the header Idempotency-Key the shop knows that it is
    #    the same request as before, so nobody gets two texts. Use something that stays the same after a restart as well.
    # 7. Status 403 with the code "opted_out": this customer wants no texts. Put it on Nell's list instead:
    #    POST /tasks with "for", "about" and "ticket".
    repair = request("GET", f"{LAB}/repairs/{ticket}", key=setting("LAB_KEY")).data
    text = f"Hello {repair['customer']['name'].split()[0]}, this is Pedal & Post. Your {repair['bike']} is ready. We are open until 6 pm."
    request("POST", f"{LAB}/messages", {"customer_id": repair["customer"]["id"], "ticket": ticket, "text": text}, key=setting("LAB_KEY"))


def work():
    """Runs beside the web server, and takes one thing after the other out of the queue."""
    while True:
        ticket, event_id = todo.get()
        try:
            tell_customer(ticket, event_id)
        except Exception as problem:  # one broken event must not stop all the others
            print(f"{ticket}: {problem}")


# ---- From here on it works already. It opens the door and hands every ring to receive().

class Door(BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        try:
            status = receive(body, self.headers.get("X-Signature") or "")
        except Exception as problem:
            print(f"receive() failed: {type(problem).__name__}: {problem}")
            status = 500
        self.send_response(status)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, form, *values):
        print(form % values)


if __name__ == "__main__":
    port = int(setting("WEBHOOK_PORT", "5055"))
    door = ThreadingHTTPServer(("127.0.0.1", port), Door)
    threading.Thread(target=work, daemon=True).start()
    here = f"http://127.0.0.1:{port}/events"
    hooks = request("GET", f"{LAB}/webhooks", key=setting("LAB_KEY")).data["data"]
    if here not in [h["url"] for h in hooks]:
        request("POST", f"{LAB}/webhooks", {"url": here, "events": ["repair.finished"]}, key=setting("LAB_KEY"))
    print(f"Waiting for the shop at {here}", flush=True)
    try:
        door.serve_forever()
    except KeyboardInterrupt:
        pass
