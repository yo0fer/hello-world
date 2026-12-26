"""Exercise 1, an API: whose bike is ready, and they do not know it yet?

Rosa wants this list every morning at nine, without anybody clicking through the shop's system.
There is a first version below. It works, on a good day, for a small shop.

    python3 untold.py          shows your list
    python3 check.py api       checks it, on bad days too

The lab has to be running (npm start). Everything the shop's service can do is listed at http://localhost:4173/v1
"""
from academy import LAB, NoAnswer, request, setting


class GaveUp(Exception):
    """The shop could not be asked. The message says why, in words that Rosa understands."""


def find_untold():
    """Every repair that is ready and whose customer has not been told yet. The longest wait comes first.

    Returns a list of dictionaries with "ticket", "customer" (the name), "bike" and "finished".
    """
    # What is still missing:
    # 1. The other pages. answer.data["next"] is not None when there are more: ask again with query cursor=...
    # 2. The order.
    # 3. Status 429 means that you ask too fast. Wait as many seconds as the header Retry-After says, then ask again.
    # 4. Status 503 means that the shop is busy, and NoAnswer that the line went dead. Try 3 more times, then raise GaveUp.
    # 5. Status 401 or 403 means that the key is wrong. Trying again will not help: raise GaveUp at once.
    answer = request("GET", f"{LAB}/repairs", query={"status": "ready"}, key=setting("LAB_READ_KEY"))
    found = []
    for r in answer.data["data"]:
        if r["told"] is None:
            found.append({"ticket": r["ticket"], "customer": r["customer"]["name"], "bike": r["bike"], "finished": r["finished"]})
    return found


if __name__ == "__main__":
    try:
        for r in find_untold():
            print(f"{r['ticket']}  finished {r['finished']}  {r['customer']}, {r['bike']}")
    except GaveUp as reason:
        raise SystemExit(str(reason))
