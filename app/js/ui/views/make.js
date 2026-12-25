// A client nobody has seen: the first final, and practice on any kind of business.
import { h, swap } from '../dom.js';
import { shop } from '../street.js';
import { streetIndex, keepClient, dropClient } from '../../content.js';
import { KINDS, makeClient } from '../../engine/generator.js';
import { HOW, describe } from '../../engine/makers/custom.js';
import { engagement, stateOf } from '../../progress.js';
import { longDate } from '../../engine/dates.js';
import { choice, field, options, say } from '../parts.js';

const MOST = 20; // each client takes about as much room as a photograph on a stamp, but a browser only gives us so much
const LEVELS = [{ id: '1', name: 'Easier', why: 'Less is going on at once.' }, { id: '2', name: 'As usual' }, { id: '3', name: 'Harder', why: 'More is going on at once, and the owner is harder to convince.' }];
const PASS = ['You find the main problem and prove it, from people and from records.', 'Your estimate is within about a third of the true figure.', 'The owner agrees within three rounds.', 'Your program passes with 80 points or more, and nothing blocked.', 'Your report is honest, including what went wrong.'];
const dice = () => [...crypto.getRandomValues(new Uint32Array(3))].map((x) => x.toString(36)).join(''), painted = () => new Promise((f) => requestAnimationFrame(() => setTimeout(f, 30)));
/** A fair client for this wish. Almost always the first attempt works. */
function make(wish) { for (let i = 0; i < 4; i++) { const { client } = makeClient({ ...wish, seed: dice() }); if (client) return client; } return null; }

export default async function view(app) {
  const mem = (app.memory.make ??= { kind: '', tier: '2', how: 'service', words: '' }), made = (await streetIndex(app.store)).filter((c) => c.made), passed = app.profile().finals?.stranger;
  const picture = h('div', { class: 'facade' }), spots = Object.fromEntries(['final', 'new', 'own'].map((x) => [x, h('div', { role: 'status', id: 'status-' + x })])); let ctl = null;
  const show = () => swap(picture, shop({ wall: '#8fa3a0', trim: '#f0ebe0', accent: '#1f6b57', awning: 'none', door: 'right', roof: 'parapet', floors: 2, prop: KINDS.find((k) => k.id === mem.kind)?.prop }, { sign: 'Opening soon', papered: true, label: 'A storefront with paper over its windows' }));
  const busy = (at, text, stop) => swap(spots[at], h('p', { class: 'row' }, h('span', { class: 'busy' }), text, stop ? h('button', { type: 'button', class: 'second small', onclick: stop }, 'Stop') : null)), sorry = (at, text) => { for (const x of Object.values(spots)) swap(x); swap(spots[at], say('warn', h('p', null, text))); };
  const buttons = () => page.querySelectorAll('button[data-make]'), lock = (on) => buttons().forEach((b) => { b.disabled = on; });
  async function open(at, wish) {
    if (made.length >= MOST) { sorry(at, `You have ${MOST} clients of your own already. Remove one that you are done with first.`); return; }
    lock(true); busy(at, 'Hiring people and filling the books…'); await painted();
    const client = make(wish); if (!client) { lock(false); sorry(at, 'That one did not come out right. Try once more.'); return; }
    app.go('client-' + keepClient(app.store, { ...client, ...(at === 'final' ? { final: true } : {}) }, app.now()));
  }
  async function wish() {
    const words = mem.words.trim(); if (words.length < 8) { sorry('own', 'Say in a few words what kind of business it should be.'); document.getElementById('wish')?.focus(); return; }
    ctl = new AbortController(); lock(true); busy('own', `${app.model.name} is describing the business. This can take a minute.`, () => ctl.abort());
    try {
      const r = await describe(app.model, mem.how, words, { signal: ctl.signal });
      if (r.no) sorry('own', r.no); else if (!r.trade) sorry('own', 'The description that came back could not be used. Try once more, or say it in other words.'); else { await open('own', { trade: r.trade, tier: +mem.tier }); return; }
    } catch (e) { if (e.code === 'cancelled') swap(spots.own); else sorry('own', e.message); }
    ctl = null; lock(false);
  }
  const own = h('div', { class: 'stack' }), describeIt = () => swap(own, h('h3', null, 'Or describe a business yourself'),
    app.model ? [field('What kind of business should it be?', h('textarea', { id: 'wish', rows: 2, value: mem.words, placeholder: 'A family that repairs bicycles and rents them out in summer', oninput: (e) => { mem.words = e.target.value; if (!ctl) swap(spots.own); } }), `${app.model.name} makes up what anybody could see from the street. What is wrong with it is decided here, afterwards, and the AI does not know it.`),
      choice('How does it work, roughly?', HOW.map((x) => ({ id: x.id, name: x.name, why: x.text })), mem.how, (v) => { mem.how = v; }, { id: 'how' }), h('div', { class: 'row' }, h('button', { type: 'button', class: 'second', id: 'make-own', 'data-make': '', onclick: wish }, 'Make this one')), spots.own]
      : h('p', { class: 'soft' }, app.asked ? ['With an AI connected you can describe any business in your own words. ', h('a', { href: '#help-ai' }, 'How to connect one')] : 'Looking for an AI…'));
  const drop = async (c) => {
    if (!(await app.confirm(`Remove ${c.name}?`, 'The client, your work with them, and the skills you showed there will be deleted. Your other clients stay as they are.', 'Remove'))) return;
    const p = app.profile(); p.entries = p.entries.filter((e) => e.from !== 'eng-' + c.id); app.saveProfile(); dropClient(app.store, c.id); delete app.memory[c.id]; app.refresh();
  };
  const page = h('div', { class: 'band' }, h('div', { class: 'in stack loose' },
    h('div', { class: 'two wide-left meet' },
      h('div', { class: 'stack' }, h('h1', null, 'A client nobody has seen'), h('p', { class: 'lead' }, 'The trade, the people, the books and what is wrong with them are put together when you ask. Nobody knows this client, not even whoever built this street.'),
        h('section', { class: 'panel stack', id: 'final' }, h('h2', null, 'Your first final'), passed ? say('good', h('p', null, h('strong', null, 'Passed. '), `With ${passed.name}, on ${longDate(passed.at)}.`)) : null,
          h('p', null, 'You choose nothing, not even the trade. There are no hints, and your mentor stays silent until it is over. You pass when all five are true for the same client:'), h('ul', { class: 'plain-list' }, PASS.map((x) => h('li', null, x))),
          h('div', { class: 'row' }, h('button', { type: 'button', id: 'start-final', 'data-make': '', class: passed ? 'second' : '', onclick: () => open('final', { tier: Math.random() < 0.5 ? 2 : 3 }) }, passed ? 'Take it again' : 'Walk into a stranger’s business')), spots.final)),
      picture),
    h('section', { class: 'panel stack' }, h('h2', null, 'Practice on a new one'), h('p', null, 'Here your mentor answers questions. There are still no hints.'),
      h('div', { class: 'two' },
        h('div', { class: 'stack' }, field('Kind of business', h('select', { id: 'kind', onchange: (e) => { mem.kind = e.target.value; show(); } }, h('option', { value: '' }, 'Surprise me'), HOW.map((f) => h('optgroup', { label: f.name }, options(KINDS.filter((k) => k.family === f.id), mem.kind))))),
          choice('Difficulty', LEVELS, mem.tier, (v) => { mem.tier = v; }, { id: 'tier' }), h('div', { class: 'row' }, h('button', { type: 'button', id: 'make', 'data-make': '', onclick: () => open('new', { kind: mem.kind || null, tier: +mem.tier }) }, 'Make this client')), spots.new),
        own)),
    made.length ? h('section', { class: 'stack', id: 'yours' }, h('h2', null, 'Made for you'), h('ul', { class: 'lines panel' }, made.map((c) => h('li', null, h('div', { style: { 'grid-template-columns': 'minmax(0,1fr) auto' } }, h('span', null, h('a', { href: '#client-' + c.id }, h('strong', null, c.name)), h('br'), h('small', null, `${c.industry}, ${c.place}. ${stateOf(engagement(app, c.id))}.`)), h('button', { type: 'button', class: 'plain small', id: 'drop-' + c.id, 'aria-label': 'Remove ' + c.name, onclick: () => drop(c) }, 'Remove')))))) : null));
  show(); describeIt(); app.met = () => (own.isConnected ? describeIt() : (app.met = null)); app.leave = () => { ctl?.abort(); app.met = null; };
  return page;
}
