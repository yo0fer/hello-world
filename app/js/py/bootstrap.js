// The Python side of the sandbox. The same source runs in the browser (Pyodide) and on a normal Python install.
//
// A host provides two functions: _host_shop(json) -> json, and _host_ai(json) -> json or an awaitable of it.
export const BOOTSTRAP = String.raw`
import json, sys, io, traceback, inspect, ast

class ShopError(Exception):
    """Raised when one of the client's systems says no. Look at .code: timeout, not_found, taken, bad_request, rate_limited."""
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code
        self.message = message
    def __str__(self):
        return f"{self.code}: {self.message}"

def _plain(value, where):
    if inspect.iscoroutine(value):
        value.close()
        raise TypeError(f"{where} was given something that has not finished yet. Did you forget 'await' in front of ai.something()?")
    if isinstance(value, dict):
        return {str(k): _plain(v, where) for k, v in value.items()}
    if isinstance(value, (list, tuple, set)):
        return [_plain(v, where) for v in value]
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    return str(value)

class Shop:
    """The client's systems. Every call goes to the simulator, or to the lab server."""
    def __init__(self, send):
        object.__setattr__(self, "_send", send)
    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        def method(*args, **kwargs):
            where = f"shop.{name}()"
            out = json.loads(self._send(json.dumps({"name": name, "args": _plain(args, where), "named": _plain(kwargs, where)})))
            if "error" in out:
                raise ShopError(out["error"]["code"], out["error"]["message"])
            return out.get("value")
        method.__name__ = name
        return method

class AI:
    """A language model, narrowed down to the five things small-business work needs."""
    def __init__(self, send):
        self._send = send
    async def _call(self, name, **named):
        out = self._send(json.dumps({"name": name, "named": _plain(named, f"ai.{name}()")}))
        if inspect.isawaitable(out):
            out = await out
        out = json.loads(out)
        if "error" in out:
            raise RuntimeError(out["error"]["message"])
        return out.get("value")
    async def classify(self, text, labels, instructions=""):
        """Pick one of your labels for the text. labels: a list, or a dict of label -> what it means (better)."""
        return await self._call("classify", text=text, labels=labels, instructions=instructions)
    async def extract(self, text, fields, context=""):
        """Pull named values out of the text. fields: a list, or a dict of name -> description. Missing values come back as None."""
        return await self._call("extract", text=text, fields=fields, context=context)
    async def write(self, instructions, facts=None, language="en"):
        """Write a message. Say what it may and may not say. Put the facts it needs in facts."""
        return await self._call("write", instructions=instructions, facts=facts, language=language)
    async def answer(self, question, sources, instructions=""):
        """Answer from sources only. sources: list of {"id", "text"}. Returns {"answer", "source", "found"}."""
        return await self._call("answer", question=question, sources=sources, instructions=instructions)
    async def ask(self, prompt):
        """Anything else, in your own words. Needs a live model."""
        return await self._call("ask", prompt=prompt)

_HINTS = [
    (TypeError, "'NoneType' object is not subscriptable", "Something you looked up came back as None (nothing found), and the code then asked for a part of it. Check for None first."),
    (TypeError, "coroutine", "Every ai.something() call needs 'await' in front of it."),
    (KeyError, "", "That key is not in the dictionary. Print the dictionary to see what is."),
    (IndexError, "", "The list was shorter than the code expected, perhaps empty. Check that it has something in it first."),
    (NameError, "", "That name has not been given a value yet, or it is spelled differently above."),
    (IndentationError, "", "The spaces at the start of this line do not match the lines around it."),
    (SyntaxError, "", "Python could not read this line. Look for a missing colon, quote or bracket, here or on the line above."),
    (ShopError, "", "The client's system refused. Decide what should happen then, with try and except ShopError."),
]
def _explain(error):
    text = str(error)
    for kind, part, hint in _HINTS:
        if isinstance(error, kind) and part in text:
            return hint
    return ""

def _report(error, source):
    line = None
    if isinstance(error, SyntaxError):
        line = error.lineno
    else:
        for frame in traceback.extract_tb(error.__traceback__):
            if frame.filename == "<solution>":
                line = frame.lineno
    lines = source.split("\n")
    kind = type(error).__name__
    message = str(error)
    if isinstance(error, SyntaxError):
        message = error.msg
    if isinstance(error, KeyError):
        message = f"there is no {message}"
    return {"type": kind, "message": message, "line": line, "code": lines[line - 1].strip() if line and line <= len(lines) else "", "hint": _explain(error)}

class _Out(io.TextIOBase):
    def __init__(self):
        self.parts, self.size = [], 0
    def write(self, s):
        if self.size < 4000:
            self.parts.append(s)
            self.size += len(s)
        return len(s)

_space = {}
_source = ""
def load_solution(source, entry):
    """Run the learner's file once. Returns {} or {"error": ...}."""
    global _source
    _source = source
    _space.clear()
    _space.update({"__name__": "solution", "ShopError": ShopError, "json": json})
    out, keep = _Out(), sys.stdout
    sys.stdout = out
    try:
        exec(compile(source, "<solution>", "exec"), _space)
        if not callable(_space.get(entry)):
            return {"error": {"type": "NotFound", "message": f"There is no function called {entry}.", "line": None, "code": "", "hint": f"The simulator calls {entry}(...). Keep that name."}, "printed": "".join(out.parts)}
        return {"printed": "".join(out.parts)}
    except BaseException as error:
        return {"error": _report(error, source), "printed": "".join(out.parts)}
    finally:
        sys.stdout = keep

async def run_solution(entry, args_json, shop_send, ai_send):
    """Call the learner's function once. Returns JSON with value or error, and anything printed."""
    out, keep = _Out(), sys.stdout
    sys.stdout = out
    result = {}
    try:
        value = _space[entry](*json.loads(args_json), Shop(shop_send), AI(ai_send))
        if inspect.isawaitable(value):
            value = await value
        result["value"] = _plain(value, "The return value")
    except BaseException as error:
        result["error"] = _report(error, _source)
    finally:
        sys.stdout = keep
    result["printed"] = "".join(out.parts)
    return json.dumps(result)

# ---- Lesson labs: the learner's file, then small checks against it.

class Fake:
    """A stand-in for a client's systems. fails: {"reply": 2} makes reply time out twice before it works."""
    def __init__(self, fails=None, **methods):
        self.calls, self.fails, self._methods = [], dict(fails or {}), methods
    def __getattr__(self, name):
        if name.startswith("_"):
            raise AttributeError(name)
        if name not in self._methods:
            raise ShopError("unknown", f"shop has no '{name}'. It can do: {', '.join(self._methods)}.")
        def method(*args, **kwargs):
            if self.fails.get(name, 0) > 0:
                self.fails[name] -= 1
                raise ShopError("timeout", "The other system did not answer. It may or may not have done what you asked.")
            self.calls.append((name, args, kwargs))
            found = self._methods[name]
            return found(*args, **kwargs) if callable(found) else found
        method.__name__ = name
        return method
    def did(self, name):
        return [(a, k) for n, a, k in self.calls if n == name]

class FakeAI:
    """A model with planned answers. Each of classify, extract, write, answer is a function, or a dict of text -> answer."""
    def __init__(self, **plans):
        self.plans, self.asked = plans, []
    async def _go(self, name, key, *rest):
        self.asked.append((name, key, rest))
        plan = self.plans.get(name)
        if plan is None:
            raise RuntimeError(f"This exercise does not need ai.{name}().")
        if callable(plan):
            return plan(key, *rest)
        for part, value in plan.items():
            if part.lower() in str(key).lower():
                return value
        return plan.get("*")
    async def classify(self, text, labels, instructions=""):
        return await self._go("classify", text, labels, instructions)
    async def extract(self, text, fields, context=""):
        got = await self._go("extract", text, fields, context) or {}
        return {f: got.get(f) for f in fields}
    async def write(self, instructions, facts=None, language="en"):
        return await self._go("write", instructions, facts, language)
    async def answer(self, question, sources, instructions=""):
        return await self._go("answer", question, sources, instructions) or {"answer": "", "source": None, "found": False}

def _show(value, most=160):
    text = repr(value)
    return text if len(text) <= most else text[:most] + "…"

def same(got, want, close=None):
    """True, or a sentence saying what was expected."""
    if close is not None and isinstance(got, (int, float)) and not isinstance(got, bool) and abs(got - want) <= close:
        return True
    return True if got == want else f"Expected {_show(want)}, and got {_show(got)}."

class _Mine:
    """The learner's names, with a kind message when one is missing."""
    def __init__(self, space):
        object.__setattr__(self, "_space", space)
    def __getattr__(self, name):
        if name not in self._space:
            raise NameError(f"There is nothing called '{name}' in your code yet.")
        return self._space[name]

async def run_exercise(source, check_source, data_json):
    """Run a lesson lab. Returns JSON: {error?, printed, results: [{name, ok, message}]}."""
    out, keep = _Out(), sys.stdout
    result, checks = {"results": []}, []
    data = json.loads(data_json or "{}")
    space = {"__name__": "solution", "ShopError": ShopError, "json": json, **json.loads(json.dumps(data))}
    sys.stdout = out
    try:
        try:
            made = eval(compile(source, "<solution>", "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT), space)
            if inspect.isawaitable(made):
                await made
        except BaseException as error:
            result["error"] = _report(error, source)
        result["printed"] = "".join(out.parts)
        if "error" not in result:
            def check(name):
                def keep_it(fn):
                    checks.append((name, fn))
                    return fn
                return keep_it
            exec(compile(check_source, "<checks>", "exec"), {"__name__": "checks", "m": _Mine(space), "check": check, "same": same, "Fake": Fake, "FakeAI": FakeAI, "ShopError": ShopError, "json": json, "printed": result["printed"], "SOURCE": source, **data})
            for name, fn in checks:
                try:
                    got = fn()
                    if inspect.isawaitable(got):
                        got = await got
                    ok = got is None or got is True
                    result["results"].append({"name": name, "ok": ok, "message": "" if ok else got if isinstance(got, str) else "Not yet."})
                except BaseException as error:
                    r = _report(error, source)
                    where = f" (line {r['line']}: {r['code']})" if r["line"] else ""
                    result["results"].append({"name": name, "ok": False, "message": f"{r['type']}: {r['message']}{where} {r['hint']}".strip()})
    finally:
        sys.stdout = keep
    return json.dumps(result)
`;
