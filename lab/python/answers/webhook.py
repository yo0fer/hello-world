"""One good answer to exercise 2. Look at it after you have tried."""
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
PAUSES = [1, 2, 4, 8, 15]


def receive(body, signature):
    """Decide quickly, and leave the work for later. Returns the status that the shop gets to see."""
    right = hmac.new(setting("LAB_WEBHOOK_SECRET").encode(), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(right, signature):
        return 401
    try:
        event = json.loads(body)
        event_id, kind = event["id"], event["type"]
        ticket = event["data"]["ticket"] if kind == "repair.finished" else None
    except (ValueError, KeyError, TypeError):
        return 400
    if kind != "repair.finished" or event_id in seen:
        return 200
    seen.add(event_id)
    todo.put((ticket, event_id))
    return 200


def patiently(method, path, data=None, once=None):
    """Asks the shop, and asks again while that can help. The same request twice has the same key, so it is done only once."""
    for pause in [*PAUSES, None]:
        try:
            answer = request(method, LAB + path, data, key=setting("LAB_KEY"), headers={"Idempotency-Key": once} if once else None)
            if answer.status != 429 and answer.status < 500:
                return answer
            problem = f"status {answer.status}"
        except NoAnswer as e:
            problem = str(e)
        if pause:
            time.sleep(pause)
    raise RuntimeError(f"The shop's system did not answer for half a minute ({problem}). Somebody has to look at this.")


def tell_customer(ticket, event_id):
    """Text the customer that the bike is ready. Exactly once, whatever happens."""
    answer = patiently("GET", f"/repairs/{ticket}")
    if not answer.ok:
        raise RuntimeError(f"Cannot read the ticket: {answer.data}")
    repair, customer = answer.data, answer.data["customer"]
    text = f"Hello {customer['name'].split()[0]}, this is Pedal & Post. Your {repair['bike']} is ready. We are open until 6 pm."
    sent = patiently("POST", "/messages", {"customer_id": customer["id"], "ticket": ticket, "text": text}, once=f"ready-{event_id}")
    if sent.status == 403 and sent.data["error"]["code"] == "opted_out":
        about = f"Call {customer['name']}: the {repair['bike']} is ready ({ticket}). They do not want texts."
        patiently("POST", "/tasks", {"for": "Nell", "about": about, "ticket": ticket}, once=f"ring-{event_id}")
    elif not sent.ok:
        raise RuntimeError(f"The text was refused: {sent.data}")


def work():
    """Runs beside the web server, and takes one thing after the other out of the queue."""
    while True:
        ticket, event_id = todo.get()
        try:
            tell_customer(ticket, event_id)
        except Exception as problem:  # one broken event must not stop all the others
            seen.discard(event_id)  # if the shop rings again, there is another chance
            print(f"{ticket}: {problem}")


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
