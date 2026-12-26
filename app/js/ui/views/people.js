// Talking to people. The engine decides what each person shares; an AI, when there is one, only decides how they say it.
import { h, swap, add } from '../dom.js';
import { portrait } from '../street.js';
import { ask, doubts, shadow, NUMBER } from '../../engine/interview.js';
import { nextDay, personOf } from '../../engine/engagement.js';
import { speak, choose } from '../../ai/prompts.js';
import { inWords } from '../../engine/findings.js';
import { say, ticks, toggled, meant } from '../parts.js';

const STARTERS = ['Walk me through what happens from the first call to the last payment.', 'What does a normal day look like for you?', 'Tell me about the last time that went wrong.', 'What takes more time than it should?', 'What happens when it gets really busy?', 'How do you know when something has been missed?', 'If you could change one thing here, what would it be?'];
const COACH = {
  pitch: 'You offered a fix before you understood the work. Ask about their day first. They will hear your ideas later.', cold: 'That sounded like blame. Ask what makes the work hard, not who got it wrong.', closed: 'A yes-or-no question gets a yes or a no. Try “How do you…” or “Tell me about the last time…”.',
  held: { trust: 'There is something here they do not want to say yet. People open up to somebody who listens, and who knows a little about their work.', shown: 'They might say more if you showed them something. Put a record on the table.', after: 'There is more here. Learn a bit more elsewhere, then come back to it.', open: 'There is more here. Ask it as an open question.' },
  unclear: 'They did not get what you mean. Pick what comes closest, or ask it in other words: one thing at a time, short and plain.', unsure: 'Either this is not their subject, or the simulator did not understand your words. Say it another way once. If that does not help, ask somebody else.',
  number: 'You asked for a number and got a story. People rarely know the number. The records might.', guess: 'People rarely know the number. The records might.', done: 'They have told you what they know about this. Ask about a word they used, or ask somebody else who sees the same thing.', multi: 'Several questions at once let people answer the easiest one. Ask one, then wait.',
};
export const coach = (turn) => (turn.over ? '' : turn.reading?.blame ? COACH.cold : turn.kind === 'pitch' ? COACH.pitch : turn.kind === 'closed' ? COACH.closed : turn.kind === 'held' ? COACH.held[turn.held?.why] ?? '' : turn.reading?.multi ? COACH.multi : turn.kind === 'number' ? COACH.guess : ['unsure', 'unclear', 'done'].includes(turn.kind) ? COACH[turn.kind] : turn.kind === 'fact' && turn.reading?.number && !turn.facts.some((f) => NUMBER.test(f.say)) ? COACH.number : '');

export default function people(ctx) {
  const { app, client, eng, save } = ctx, mem = (app.memory[client.id] ??= {}), prefs = app.profile().prefs;
  const now = mem.person && personOf(client, mem.person) ? mem.person : client.brief.from, person = personOf(client, now), state = eng.people[now], first = person.name.split(' ')[0];
  const left = Math.max(0, (person.patience ?? 40) - state.today), shown = (mem.shown ??= []);
  const records = eng.pins.filter((p) => p.spec || p.doc || p.kind === 'saw');

  const list = h('div', { class: 'people', role: 'group', 'aria-label': 'Who do you want to talk to?' }, client.people.map((p) => h('button', { type: 'button', class: 'person', id: 'who-' + p.id, 'aria-pressed': String(p.id === now), onclick: () => { if (p.id === now) return; mem.person = p.id; app.refresh(); } }, portrait(p.look, { mood: eng.people[p.id].trust, ground: client.look.accent }), h('span', null, h('b', null, p.name), h('small', null, p.role)))));
  const log = h('div', { class: 'chat', id: 'chat', role: 'log', 'aria-label': `Conversation with ${person.name}`, tabindex: '0' });
  const face = () => portrait(person.look, { mood: state.trust, ground: client.look.accent });
  const extras = (x) => [
    ...(x.facts ?? []).map((id) => eng.pins.find((p) => p.fact === id)).filter(Boolean).map((p) => h('div', { class: 'noted' }, h('strong', null, 'Noted: '), p.title)),
    ...(x.opened ?? []).map((t) => ctx.world.tables[t]).filter(Boolean).map((t) => h('div', { class: 'noted' }, h('strong', null, 'New records: '), h('a', { href: `#client-${client.id}-records` }, t.title))),
    x.coach && prefs.coach !== false ? h('small', null, x.coach) : null,
  ];
  const theirs = (x) => { const bubble = h('div', { class: 'bubble' }, x.text), box = h('div', null, bubble, extras(x)); return { el: h('div', { class: 'turn' }, face(), box), bubble, box }; };
  const mine = (x) => h('div', { class: 'turn me' }, h('div', null, h('div', { class: 'bubble' }, x.text), x.shown?.length ? h('small', null, 'You showed them: ' + x.shown.join('; ')) : null));
  const heard = state.log.map((x) => (x.me ? { el: mine(x) } : theirs(x))); add(log, theirs({ text: person.greeting ?? 'Hello.' }).el, heard.map((x) => x.el));
  // What was meant is not kept with the learner's work, because the names of facts would give something away.
  if (left && mem.turn?.person === now && mem.turn.at === state.log.length) add(heard.at(-1).box, meant(mem.turn, (o) => send(o)));
  requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });

  const box = h('textarea', { id: 'question', rows: 2, placeholder: `Ask ${first} something`, 'aria-label': `Your question to ${person.name}`, value: mem.draft ?? '', oninput: (e) => { mem.draft = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } } });
  const button = h('button', { type: 'button', id: 'ask', onclick: () => send() }, 'Ask'), clock = h('small', { id: 'clock' }, left ? `${first} has about ${left} minutes left today.` : `${first} has no more time today.`);
  let busy = false;

  /** picked: one of the subjects somebody offered when they were not sure what was meant. */
  async function send(picked) {
    if (busy) return; if (app.voice.hearing) await app.voice.enough(); const text = picked ? `I mean ${picked.label}.` : box.value.trim(); if (!text || busy) return;
    app.voice.hush(); busy = true; button.disabled = true;
    const pins = shown.map((id) => eng.pins.find((p) => p.id === id)).filter(Boolean), over = state.today >= (person.patience ?? 40), model = app.model;
    log.append(mine({ text, shown: pins.map((p) => p.title) })); if (!picked) { mem.draft = ''; box.value = ''; } log.scrollTop = log.scrollHeight;
    const doubt = model && !over && !picked ? doubts(client, eng, now, text, pins) : null, about = picked?.id ?? (doubt?.length ? await choose(model, { question: text, choices: doubt }) : null);
    const turn = ask(client, eng, now, text, { shown: pins, about, picked: !!picked }); mem.turn = turn.over ? null : { person: now, at: state.log.length, kind: turn.kind, doubt: turn.doubt, others: turn.others };
    if (turn.over) { log.append(theirs({ text: turn.text }).el); } else {
      const last = state.log.at(-1), note = coach(turn), reply = theirs({ text: '…' }); last.opened = turn.opened; last.coach = note;
      log.append(reply.el); log.scrollTop = log.scrollHeight;
      if (model && !['over', 'lost'].includes(turn.kind)) {
        try { const r = await speak(model, { client, person, turn, question: text, log: state.log, onText: (t) => { reply.bubble.textContent = t; log.scrollTop = log.scrollHeight; } }); last.text = r.text; } catch (e) { if (model.off) app.toast(e.message); }
      }
      reply.bubble.textContent = last.text; add(reply.box, extras(last)); mem.shown = [];
      app.say(`${first}: ${last.text}`); if (prefs.aloud) app.voice.say(last.text, client.people.indexOf(person));
    }
    save(); busy = false; button.disabled = false;
    const keep = log.scrollHeight; await app.refresh(); const again = document.getElementById('chat'); if (again) again.scrollTop = keep; document.getElementById('question')?.focus({ preventScroll: true });
  }
  // Talking and listening. Which buttons there are changes while the page is open, so they draw themselves.
  const sound = h('span', { class: 'row' }), drawSound = () => {
    const v = app.voice, had = document.activeElement?.id;
    swap(sound, v.canHear || v.hearing ? h('button', { type: 'button', class: 'second', id: 'listen', 'aria-pressed': String(v.hearing), onclick: () => { if (v.hearing) { v.enough(); return; } v.hush(); v.hear('question').then((why) => { if (why) app.toast(why); }); } }, v.hearing ? 'Stop listening' : 'Speak') : null,
      v.speaking ? h('button', { type: 'button', class: 'second', id: 'hush', onclick: () => v.hush() }, 'Stop reading') : v.canSpeak ? h('label', { class: 'tick' }, h('input', { type: 'checkbox', id: 'aloud', checked: !!prefs.aloud, onchange: (e) => { prefs.aloud = e.target.checked; app.saveProfile(); } }), h('span', null, 'Read answers aloud')) : null);
    if (['listen', 'hush', 'aloud'].includes(had)) document.getElementById(had)?.focus({ preventScroll: true });
  };
  drawSound(); const off = app.voice.on(() => (sound.isConnected || !drawn ? drawSound() : off())); let drawn = false; requestAnimationFrame(() => { drawn = true; });

  const watch = client.shadow.filter((s) => !eng.shadowed.includes(s.id)), seen = client.shadow.filter((s) => eng.shadowed.includes(s.id));
  const go = async (s) => { const r = shadow(client, eng, s.id); if (!r) return; save(); if (r.refused) { await app.dialog(personOf(client, s.person).name, h('p', null, '“' + r.refused + '”')); return; } await app.dialog(s.title, [h('p', null, r.text), r.facts.map((f) => eng.pins.find((p) => p.fact === f.id)).filter(Boolean).map((p) => h('div', { class: 'noted' }, h('strong', null, 'Noted: '), p.title))]); app.refresh(); };

  return [
    h('h1', null, 'People'), list,
    h('div', { class: 'two wide-left' },
      h('section', { class: 'panel stack' }, h('div', { class: 'row apart' }, h('h2', null, person.name), h('span', { style: { width: '150px' } }, h('small', null, `${first}’s trust`), h('div', { class: 'meter' + (state.trust < 3 ? ' low' : ''), role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '10', 'aria-valuenow': state.trust.toFixed(1), 'aria-label': `${first}’s trust in you` }, h('i', { style: { width: state.trust * 10 + '%' } })))), log,
        left ? h('div', { class: 'stack tight' }, box, h('div', { class: 'row apart' }, h('div', { class: 'row' }, button, sound), clock)) : say('warn', h('p', null, h('strong', null, `${first} has to get back to work. `), 'Talk to somebody else, look at the records, or come back tomorrow.')),
        h('div', { class: 'row' }, h('button', { type: 'button', class: left ? 'plain small' : '', id: 'tomorrow', onclick: () => { nextDay(eng); save(); app.toast('A new day. Everybody has time again.'); app.refresh(); } }, 'Come back tomorrow')),
        records.length && left ? h('details', { open: shown.length > 0 }, h('summary', null, `Put evidence on the table${shown.length ? ` (${shown.length})` : ''}`), ticks('Show them', records.map((p) => ({ id: p.id, name: inWords(p) })), shown, (id, on) => { mem.shown = toggled(shown, id, on); app.refresh(); }, { id: 'show' })) : null,
        h('details', null, h('summary', null, 'Ways to begin'), h('div', { class: 'stack tight' }, STARTERS.map((q) => h('div', null, h('button', { type: 'button', class: 'plain small', style: { 'text-align': 'start' }, onclick: () => { box.value = q; mem.draft = q; box.focus(); } }, q))), h('p', null, 'Then stay with the answer: “And then?”, “Why is that?”, “How often does that happen?”')))),
      h('div', { class: 'stack loose' },
        h('section', { class: 'stack' }, h('h2', null, 'Watch the work'), h('p', { class: 'soft' }, 'People stop noticing what they do every day. Go and see it.'), h('ul', { class: 'lines' }, watch.map((s) => h('li', null, h('div', { style: { 'grid-template-columns': 'minmax(0,1fr) auto' } }, h('span', null, s.title, h('br'), h('small', null, `${s.minutes} minutes`)), h('button', { type: 'button', class: 'second small', onclick: () => go(s) }, 'Go')))), seen.map((s) => h('li', null, h('div', { style: { 'grid-template-columns': 'minmax(0,1fr) auto' } }, h('span', { class: 'soft' }, s.title), h('button', { type: 'button', class: 'plain small', onclick: () => app.dialog(s.title, h('p', null, s.text)) }, 'Read again')))))),
        h('section', { class: 'stack' }, h('div', { class: 'row apart' }, h('h2', null, 'Your notes'), h('span', { class: 'soft' }, String(eng.pins.length))), eng.pins.length ? h('ul', { class: 'pins' }, [...eng.pins].reverse().slice(0, 12).map((p) => h('li', null, inWords(p), h('br'), h('small', null, p.person ? personOf(client, p.person)?.name + (p.kind === 'saw' ? ', seen by you' : p.claim ? ', their view' : '') : 'From the records')))) : h('p', { class: 'soft' }, 'What you learn is noted here by itself.'), eng.pins.length ? h('a', { class: 'button second', href: `#client-${client.id}-findings`, style: { 'justify-self': 'start' } }, 'Turn notes into a finding') : null))),
  ];
}
