"""One good answer to exercise 1. Look at it after you have tried."""
import time

from academy import LAB, NoAnswer, request, setting


class GaveUp(Exception):
    """The shop could not be asked. The message says why, in words that Rosa understands."""


def ask_shop(path, query):
    """Reads from the shop. Waits when it is asked to, tries again when that can help, and gives up when it cannot."""
    failures = 0
    while True:
        try:
            answer = request("GET", LAB + path, query=query, key=setting("LAB_READ_KEY"))
        except NoAnswer:
            answer = None
        if answer and answer.ok:
            return answer.data
        if answer and answer.status in (401, 403):
            raise GaveUp("The shop's system does not accept our key any more. Somebody has to look at the settings.")
        if answer and answer.status != 429 and answer.status < 500:
            raise GaveUp(f"The shop's system did not understand the question: {answer.data}")
        failures += 1
        if failures > 3:
            raise GaveUp("The shop's system is not answering at the moment. There is no list today, please look by hand.")
        time.sleep(float(answer.headers.get("Retry-After") or 1) if answer else failures)


def find_untold():
    """Every repair that is ready and whose customer has not been told yet. The longest wait comes first."""
    found, cursor = [], None
    while True:
        page = ask_shop("/repairs", {"status": "ready", "limit": 25, "cursor": cursor})
        found += [r for r in page["data"] if r["told"] is None]
        cursor = page["next"]
        if cursor is None:
            break
    found.sort(key=lambda r: (r["finished"], r["ticket"]))
    return [{"ticket": r["ticket"], "customer": r["customer"]["name"], "bike": r["bike"], "finished": r["finished"]} for r in found]


if __name__ == "__main__":
    try:
        for r in find_untold():
            print(f"{r['ticket']}  finished {r['finished']}  {r['customer']}, {r['bike']}")
    except GaveUp as reason:
        raise SystemExit(str(reason))
