// One way to talk to a language model, whichever one is available: Claude inside a claude.ai page, or whatever the local lab
// has been given (OpenAI, Anthropic, or a model on this computer). Everything in the academy also works with none.

const MESSAGE = {
  not_granted: 'AI replies are off for this page. Everything still works with the written replies.', sampling_disabled: 'AI is not available on this account. The written replies are used instead.',
  rate_limited: 'The AI has reached its usage limit for now. The written replies are used until you try again.', refused: 'The AI declined to answer that.', session_expired: 'Sign in again to use AI replies.',
  empty_completion: 'The AI had nothing to say. Try asking in a different way.', invalid_json: 'The AI answered in a shape this page could not read. Try once more.', cancelled: 'Stopped.',
};
export class AIError extends Error { constructor(code, message) { super(MESSAGE[code] ?? message ?? 'The AI could not be reached. Try again in a moment.'); this.code = code; } }
const GONE = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed']);
const jsonIn = (text) => { for (const t of [text, /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1], text.slice(text.search(/[[{]/), Math.max(text.lastIndexOf('}'), text.lastIndexOf(']')) + 1)]) { try { if (t) return JSON.parse(t); } catch { /* try the next reading */ } } throw new AIError('invalid_json'); };

/** Returns null, or { kind, name, ask(messages, { tier, onText, signal }) -> text, json(messages, { tier, signal }) -> value }. */
export async function connect() {
  if (window.claude?.use) {
    const sample = await window.claude.use('sample');
    if (!sample) return null;
    const turns = (m) => (typeof m === 'string' ? m : m.map(({ role, content }) => ({ role, content })));
    const run = async (f) => { try { return await f(); } catch (e) { if (GONE.has(e?.code)) model.off = true; throw new AIError(e?.code ?? 'upstream_error', e?.message); } };
    const model = {
      kind: 'claude', name: 'Claude', off: false,
      ask: (m, { tier = 'default', onText, signal } = {}) => run(async () => (await sample(turns(m), { modelTier: tier, cache: false, signal, ...(onText ? { onText: ({ text }) => onText(text) } : {}) })).text),
      json: (m, { tier = 'default', signal } = {}) => run(() => sample.json(turns(m), { modelTier: tier, cache: false, signal })),
    };
    return model;
  }
  const status = await fetch('/api/status').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!status?.model) return null;
  const ask = async (m, { tier = 'default', onText, signal } = {}) => {
    const r = await fetch('/api/model', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-academy': '1' }, body: JSON.stringify({ tier, messages: typeof m === 'string' ? [{ role: 'user', content: m }] : m }) }).catch((e) => { throw new AIError(signal?.aborted ? 'cancelled' : 'upstream_error', e.message); });
    if (!r.ok) throw new AIError(r.status === 429 ? 'rate_limited' : 'upstream_error', (await r.json().catch(() => null))?.error);
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader(); let text = '';
    for (;;) { const { value, done } = await reader.read().catch((e) => { throw new AIError(signal?.aborted ? 'cancelled' : 'upstream_error', e.message); }); if (done) break; text += value; onText?.(text); }
    if (!text.trim()) throw new AIError('empty_completion');
    return text;
  };
  return { kind: 'lab', name: status.model, off: false, ask, json: async (m, o) => jsonIn(await ask(m, o)) };
}

export async function voice() {
  if (window.claude?.use) { const [tts, dictation] = await Promise.all([window.claude.use('tts'), window.claude.use('dictation')]); return { tts, dictation }; }
  const browser = 'speechSynthesis' in window ? { speak: (text) => { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); } } : null;
  return { tts: browser, dictation: null };
}
