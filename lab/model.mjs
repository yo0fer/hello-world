// Asks the AI you have chosen, through its maker's own library. The key stays here: neither the page nor your programs get to see it.
//
// connectModel(settings.ai) -> null, or { name, ask(messages, { tier, signal }) -> the answer, piece by piece }
const EFFORT = { quick: 'low', default: 'medium', complex: 'high' };

/** Something that can be shown to a person as it is. */
export class ModelError extends Error { constructor(status, message) { super(message); this.status = status; } }

const library = async (name) => { try { return (await import(name)).default; } catch (e) { if (e.code === 'ERR_MODULE_NOT_FOUND') throw new ModelError(503, `The library for this AI is not installed yet. Run “npm install” in the project’s folder, then start the lab again.`); throw e; } };

async function* openai(ai, messages, { tier, signal }) {
  const OpenAI = await library('openai'), client = new OpenAI({ apiKey: ai.key, baseURL: ai.url });
  // store: false, because what learners write is nobody else's business. Older models know no effort: then ask without it.
  const ask = (effort) => client.responses.create({ model: ai.model, input: messages, stream: true, store: false, ...(effort ? { reasoning: { effort: EFFORT[tier] } } : {}) }, { signal });
  const events = await ask(!ai.plain).catch((e) => { if (e.status !== 400 || !/reasoning/i.test(e.message)) throw e; ai.plain = true; return ask(false); });
  const remarks = new Set(); let declined = '';
  for await (const e of events) {
    if (e.type === 'response.output_item.added' && e.item.phase === 'commentary') remarks.add(e.item.id);
    else if (e.type === 'response.output_text.delta' && !remarks.has(e.item_id)) yield e.delta;
    else if (e.type === 'response.refusal.delta') declined += e.delta;
    else if (e.type === 'response.failed') throw new ModelError(502, `OpenAI could not finish the answer: ${e.response.error?.message ?? 'no reason given'}`);
    else if (e.type === 'error') throw new ModelError(502, `OpenAI could not finish the answer: ${e.message}`);
  }
  if (declined) throw new ModelError(422, `The AI declined to answer: ${declined}`);
}

async function* anthropic(ai, messages, { tier, signal }) {
  const Anthropic = await library('@anthropic-ai/sdk'), client = new Anthropic({ ...(ai.key ? { apiKey: ai.key } : {}), ...(ai.url ? { baseURL: ai.url } : {}) });
  // If a safety filter declines by mistake, another Claude model takes over in the same request. Haiku has no such stand-in.
  const standIn = /haiku/.test(ai.model) ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };
  const stream = client.beta.messages.stream({ model: ai.model, max_tokens: 64000, output_config: { effort: EFFORT[tier] }, messages, ...standIn }, { signal });
  for await (const e of stream) if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') yield e.delta.text;
  if ((await stream.finalMessage()).stop_reason === 'refusal') throw new ModelError(422, 'The AI declined to answer that.');
}

// Ollama, LM Studio, llama.cpp and others all understand this older way of asking.
async function* local(ai, messages, { signal }) {
  const OpenAI = await library('openai'), client = new OpenAI({ apiKey: ai.key, baseURL: ai.url, maxRetries: 0 });
  for await (const piece of await client.chat.completions.create({ model: ai.model, messages, stream: true }, { signal })) { const text = piece.choices?.[0]?.delta?.content; if (text) yield text; }
}

const WAYS = { openai, anthropic, local }, WHO = { openai: 'OpenAI', anthropic: 'Anthropic' };

/** Turns what a library throws into one sentence that says what to do. */
export function plainly(e, ai) {
  if (e instanceof ModelError) return e;
  const who = WHO[ai.kind] ?? `The model at ${ai.url}`, text = String(e.error?.message ?? e.error?.error?.message ?? e.message ?? '').slice(0, 300), code = e.code ?? e.error?.code ?? e.error?.error?.type;
  if (e.status === 401 || /authentication method|credential/i.test(text)) return new ModelError(502, ai.kind === 'anthropic' && !ai.key ? 'You are not signed in to Anthropic. Run “ant auth login” in a terminal, or fill in ANTHROPIC_API_KEY in lab/.env.' : `${who} did not accept the key. Check it in ${ai.from}, then start the lab again.`);
  if (e.status === 402 || code === 'insufficient_quota' || code === 'billing_error') return new ModelError(429, `There is no credit left on your account at ${who}, or your spending limit is reached.`);
  if (e.status === 403) return new ModelError(502, `${who} does not let this key use “${ai.model}”.`);
  if (e.status === 404) return new ModelError(502, ai.kind === 'local' ? `There is no model called “${ai.model}” there. With Ollama: ollama pull ${ai.model}` : `${who} has no model called “${ai.model}” for you. Set another one as MODEL in lab/.env.`);
  if (e.status === 429) return new ModelError(429, `${who} says: too many requests. Wait a minute, then try again.`);
  if (e.status >= 500) return new ModelError(502, `${who} is having trouble at the moment. Try again in a minute.`);
  if (e.status) return new ModelError(502, `${who} did not accept the request: ${text}`);
  return new ModelError(502, ai.kind === 'local' ? `Nothing answers at ${ai.url}. Is your local model running?` : `${who} could not be reached. Check your internet connection.`);
}

export function connectModel(ai) {
  if (!ai || ai.problem) return null;
  return {
    name: ai.kind === 'local' ? `${ai.model} on this computer` : `${WHO[ai.kind]}’s ${ai.model}`,
    async* ask(messages, { tier = 'default', signal } = {}) { try { yield* WAYS[ai.kind](ai, messages, { tier: EFFORT[tier] ? tier : 'default', signal }); } catch (e) { throw signal?.aborted ? e : plainly(e, ai); } },
  };
}
