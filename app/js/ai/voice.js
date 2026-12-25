// Speaking and listening, where this page may. The words are always on the screen as well, so nothing here ever fails loudly.
//
// The object is there at once and learns later what it can do: canSpeak and canHear start as false.
const VOICES = ['buttery', 'airy', 'glassy', 'rounded'], GONE = new Set(['not_granted', 'unavailable']);
const WHY = {
  not_granted: 'The microphone is off for this page. You can go on typing.', unavailable: 'Speaking is not available here. You can go on typing.', dismissed: 'The microphone was not switched on.',
  rate_limited: 'The microphone is busy. Try again in a moment.', stopped: '', no_gesture: 'Press the button once more.',
};
const plain = (text) => String(text ?? '').replace(/```[\s\S]*?```/g, ' ').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 1900);
/** Join spoken words to what is already in the field, with one space between them. */
export const joined = (before, more) => (!before ? more.trimStart() : !more ? before : /\s$/.test(before) || /^[\s.,!?;:]/.test(more) ? before + more : `${before} ${more}`);

export function voice() {
  const listeners = new Set(), v = { canSpeak: false, canHear: false, speaking: false, hearing: false, on(f) { listeners.add(f); return () => listeners.delete(f); }, async say() {}, hush() {}, async hear() { return ''; }, async enough() {} };
  const set = (now) => { Object.assign(v, now); for (const f of [...listeners]) f(v); };
  (window.claude?.use ? hosted : browser)(v, set).catch(() => { /* stays silent */ });
  return v;
}

async function hosted(v, set) {
  window.claude.use('tts').then((tts) => {
    if (!tts) return;
    v.say = async (text, who = 0) => { const words = plain(text); if (!words || !v.canSpeak) return; try { await tts.speak(words, { voice: VOICES[Math.abs(who) % VOICES.length], language: 'en' }); } catch (e) { if (GONE.has(e?.code)) set({ canSpeak: false }); } };
    v.hush = () => { tts.stop().catch(() => {}); };
    tts.onState(({ state, reason }) => set({ speaking: state !== 'idle', ...(GONE.has(reason) ? { canSpeak: false } : {}) }));
    set({ canSpeak: true });
  }).catch(() => {});
  window.claude.use('dictation').then((ear) => {
    if (!ear) return;
    let id = '', settled = '', guessing = false; const field = () => document.getElementById(id);
    const put = (f, value) => { f.value = value; f.dispatchEvent(new Event('input', { bubbles: true })); };
    ear.onPartial(({ text }) => { const f = field(); if (!f) return; if (!guessing) settled = f.value; guessing = !!text; put(f, text ? joined(settled, text) : settled); }); // a guess replaces the last guess
    ear.onFinal(({ text }) => { const f = field(); if (!f) return; if (!guessing) settled = f.value; guessing = false; settled = joined(settled, text); put(f, settled); }); // a settled phrase is added
    ear.onState(({ state, reason }) => set({ hearing: state !== 'idle', ...(GONE.has(reason) ? { canHear: false } : {}) }));
    v.hear = (into) => { id = into; guessing = false; return ear.start().then(() => '', (e) => { if (GONE.has(e?.code)) set({ canHear: false }); return WHY[e?.code] ?? 'The microphone did not start. You can go on typing.'; }); }; // start() has to run inside the click itself
    v.enough = () => ear.stop().catch(() => {});
    set({ canHear: true });
  }).catch(() => {});
}

async function browser(v, set) {
  if (!('speechSynthesis' in window)) return;
  v.say = async (text, who = 0) => {
    const words = plain(text); if (!words) return;
    const say = new SpeechSynthesisUtterance(words), all = speechSynthesis.getVoices().filter((x) => /^en/i.test(x.lang)); say.lang = 'en-US'; if (all.length) say.voice = all[Math.abs(who) % all.length];
    say.onstart = () => set({ speaking: true }); say.onend = say.onerror = () => set({ speaking: false });
    speechSynthesis.cancel(); speechSynthesis.speak(say);
  };
  v.hush = () => { speechSynthesis.cancel(); set({ speaking: false }); };
  set({ canSpeak: true });
}
