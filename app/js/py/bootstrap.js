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
`;
