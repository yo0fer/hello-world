// The mentor, in a dialog: what to do next, and, with an AI, a conversation about it.
import { h, swap, md } from './dom.js';
import { advice, silent, situation } from '../engine/mentor.js';
import { mentor } from '../ai/prompts.js';
import { say } from './parts.js';

const ASK = { discovery: ['What should I ask next?', 'Is my evidence strong enough?', 'How do I bring this up without blaming anybody?'], proposal: ['How would you explain this to the owner?', 'Is my price fair?', 'What will they worry about?'], build: ['Explain the first failing test to me.', 'What should I check before this goes live?'], pilot: ['What should I look at this week?', 'How do I tell the owner about a mistake?'], report: ['How sure can I be of my number?', 'How do I say it in two sentences?'], done: ['What did I do well, and what not?', 'What should I practice next?'] };

export function askMentor(ctx) {
  const { app, client, eng, project, save, stop } = ctx, log = (eng.mentor ??= []); let ctl = null;
  return app.dialog('Your mentor', (close) => {
    const go = (to) => { ctl?.abort(); close(); ctx.go(to); };
    const next = advice({ client, eng, project }), steps = h('ul', { class: 'lines' }, next.map((a) => h('li', null, h('div', { style: { 'grid-template-columns': 'minmax(0,1fr) auto', 'align-items': 'start' } }, h('span', null, h('strong', null, a.title), h('br'), a.text), a.to && a.to !== stop && ctx.stops[a.to]?.open ? h('button', { type: 'button', class: 'second small', onclick: () => go(a.to) }, 'Go') : null))));
    if (silent(client, eng)) return steps;
    if (!app.model) return [steps, h('p', { class: 'soft' }, 'With an AI connected you can also ask your own questions here. ', h('a', { href: '#help-ai', onclick: () => close() }, 'How to connect one'))];

    const chat = h('div', { class: 'chat', role: 'log', 'aria-label': 'Conversation with your mentor', tabindex: '0' }), line = (x) => h('div', { class: 'turn' + (x.me ? ' me' : ' plain') }, h('div', null, h('div', { class: 'bubble' }, x.me ? x.text : md(x.text))));
    const box = h('textarea', { id: 'mentor-question', rows: 2, 'aria-label': 'Your question', placeholder: 'Ask anything about this client' }), bar = h('div', { class: 'row' }), end = () => { chat.scrollTop = chat.scrollHeight; };
    const buttons = (busy) => swap(bar, busy ? [h('span', { class: 'busy' }), h('span', null, 'Thinking…'), h('button', { type: 'button', class: 'second small', onclick: () => ctl?.abort() }, 'Stop')] : [h('button', { type: 'button', id: 'mentor-ask', onclick: () => send() }, 'Ask'), ...(ASK[eng.stage] ?? []).map((q) => h('button', { type: 'button', class: 'second small', onclick: () => send(q) }, q))]);
    async function send(text = box.value.trim()) {
      if (!text || ctl) return;
      ctl = new AbortController(); log.push({ me: true, text: text.slice(0, 2000) }); box.value = ''; buttons(true);
      const now = line({ text: '…' }), bubble = now.querySelector('.bubble'); chat.append(line(log.at(-1)), now); end();
      try {
        const start = Math.max(0, log.length - 13), turns = log.slice(start).slice(log[start].me ? 0 : 1); // the first turn is always the learner's
        const answer = await mentor(app.model, { context: situation({ client, eng, project }), log: turns, signal: ctl.signal, onText: (t) => { swap(bubble, md(t)); end(); } });
        log.push({ me: false, text: answer.trim().slice(0, 4000) }); swap(bubble, md(log.at(-1).text)); app.say(log.at(-1).text);
      } catch (e) { log.pop(); box.value = text; swap(bubble, say(e.code === 'cancelled' ? '' : 'warn', h('p', null, e.message))); }
      if (log.length > 24) log.splice(0, log.length - 24);
      ctl = null; save(); buttons(false); end(); box.focus({ preventScroll: true });
    }
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    chat.append(...log.map(line)); buttons(false); requestAnimationFrame(end);
    return [steps, h('h3', null, 'Ask your own question'), chat, box, bar, h('small', null, `Answered by ${app.model.name}. ${eng.debriefed ? 'It has read the debrief as well.' : 'It knows what you have seen, not what is really wrong.'} It can be mistaken, like any colleague.`)];
  });
}
