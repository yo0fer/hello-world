// Booked time that should not go to waste.
//   async def daily(today, shop, ai)     called every working morning
import { u, pickAt } from '../rng.js';
import { addDays, diffDays, dow, eachDay, isWeekend, niceDate, niceTime, at, DAYS } from '../dates.js';
import { bookingsFor, outcome, waitlist } from '../processes/appointments.js';
import { sum } from '../format.js';
import { Session, ShopError, check, totalGrade, isSpanish, asText } from './common.js';

/** Does a text give away why somebody is coming? The name of the business has to be in it, so the name does not count. */
const tells = (c, text) => c.private.test(asText(text).replaceAll(c.business, ' '));
const SAY = {
  yes: ['YES', 'yes see you then', 'Confirmed, thanks', 'ok', 'C'], cancel: ['Sorry I can’t make it', 'I have to cancel, my son is sick', 'cant come thursday, work thing', 'Please cancel, something came up'],
  question: ['Do I need to bring anything?', 'Can I come at 3 instead?', 'Is there parking?', 'Who is this?', null], stop: ['STOP', 'stop texting me please', 'Unsubscribe'],
};
const working = (d) => { let x = d; while (isWeekend(x)) x = addDays(x, 1); return x; };

export function create(client, world, { mode = 'dev', week = 0, state = null, seed = '', flaky = 0, notes = {} } = {}) {
  const c = client.surfaces.reminders, p = client.processes.appointments, ctx = { seed: mode === 'pilot' ? client.seed : `${client.seed}/${mode}` }, s = new Session({ client, surface: 'reminders', entry: 'daily', mode, seed: seed + week, flaky });
  s.chance = (...k) => u(s.seed, ...k);
  const first = mode === 'pilot' ? addDays(client.today, 7 * week) : client.today, days = eachDay(first, addDays(first, mode === 'dev' ? 5 : mode === 'accept' ? 14 : 7)).filter((d) => !isWeekend(d));
  const st = state ?? { apts: {}, wait: waitlist(ctx, p, client.today).map((w) => ({ ...w, clientId: w.client.id, done: false })), out: [], sentLog: [] };
  // New names join the waiting list every week.
  const wanted = p.waitlist + week * Math.round(p.waitlist * 0.5);
  if (st.wait.length < wanted) st.wait.push(...waitlist(ctx, p, first, wanted - st.wait.length, st.wait.length).map((w) => ({ ...w, clientId: w.client.id, done: false })));
  const suits = (w, x, day) => { const hour = x.b.minutes / 60; return w.days.includes(dow(x.date)) && hour >= w.from && hour < w.to && (w.provider === 'any' || w.provider === x.b.provider.name) && (x.date > day || hour - 9 >= w.notice); };
  const control = (b) => (notes.holdout ?? 0) > 0 && u(ctx.seed, b.key, 'group') < notes.holdout;
  const known = new Map(); // everybody met so far, by id
  const book = {}; // what the calendar holds, rebuilt from the same keys every time
  const load = (d) => (book[d] ??= bookingsFor(ctx, p, d).map((b, i) => { known.set(b.client.id, b.client); return { id: `A${d.slice(5).replace('-', '')}-${i + 1}`, b }; }));
  const live = (id) => (st.apts[id] ??= { sent: [], staff: false, status: 'booked', filled: null, answer: null });
  // The number of an appointment names its day but not its year. It is always the one closest to this week, also around New Year.
  const dayOf = (id) => { const m = /^A(\d\d)(\d\d)-\d+$/.exec(id ?? ''), y = +first.slice(0, 4); return m ? [y, y - 1, y + 1].map((n) => `${n}-${m[1]}-${m[2]}`).find((d) => Math.abs(diffDays(first, d)) < 183) : null; };
  const find = (id) => { const d = dayOf(id), x = d && load(d)[+id.split('-')[1] - 1]; if (!x) throw new ShopError('not_found', `There is no appointment "${id}".`); return { ...x, st: live(id), date: d }; };
  const person = (id) => known.get(id) ?? st.wait.find((w) => w.clientId === id)?.client;
  const optedOut = (cl) => cl.opted_out || st.out.includes(cl.id);
  let today = days[0];
  s.jobs = days.map((d) => ({ id: d, args: [d], input: d, title: niceDate(d) }));
  const begin = s.begin.bind(s);
  s.begin = (j) => { today = j.input; for (let i = 0; i < 6; i++) load(addDays(today, i)); inbox = replies(); return begin(j); };
  let inbox = [];

  /** Answers to yesterday's texts. Whether somebody was going to miss the visit is fixed; a reminder gives them a chance to say so. */
  function replies() {
    const out = [];
    for (const d of Object.keys(book)) for (const x of book[d]) {
      const v = st.apts[x.id]; if (!v || v.answer || !v.sent.length || v.sent.at(-1) >= today || d < today || v.status !== 'booked') continue;
      const o = outcome(ctx, p, x.b, true), tells = o.status === 'Cancelled early' && u(ctx.seed, x.b.key, 'show') < x.b.risk, r = u(ctx.seed, x.b.key, 'reply');
      const kind = tells ? 'cancel' : r < 0.55 ? 'yes' : r < 0.63 ? 'question' : r < 0.645 ? 'stop' : null;
      if (!kind) continue;
      v.answer = kind; out.push({ appointment_id: x.id, client_id: x.b.client.id, text: pickAt(u(ctx.seed, x.b.key, 'words'), SAY[kind]) ?? c.question ?? 'Will my insurance cover this one?', kind });
    }
    return out;
  }
  const rang = {}, desk = (d) => (rang[d] ??= load(d).filter((x) => { const o = outcome(ctx, p, x.b); return o.status === 'Cancelled early' && u(ctx.seed, x.b.key, 'show') >= x.b.risk; })); // people who ring to cancel on their own
  const freed = (d) => load(d).filter((x) => (live(x.id).status === 'cancelled' || (desk(d).includes(x) && diffDays(today, d) <= 3)) && !live(x.id).filled);
  const view = (x, d) => ({ id: x.id, start: at(d, x.b.minutes), provider: x.b.provider.name, service: x.b.service.name, client_id: x.b.client.id, first_visit: x.b.first, reminders_sent: live(x.id).sent.length, last_reminder: live(x.id).sent.at(-1) ?? null, status: live(x.id).status });

  s.define('rules', [], 'The clinic’s or shop’s own rules about contacting people.', () => ({ ...c.rules }));
  s.define('appointments', ['day'], 'Everything booked on a day. Days look like 2026-10-07.', ({ day }) => { if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new ShopError('bad_request', `"${day}" is not a day. Use a date like 2026-10-07.`); const gone = new Set(freed(day)); return load(day).filter((x) => !gone.has(x) && !control(x.b)).map((x) => view(x, day)); });
  s.define('client', ['client_id'], 'Name, language and how they like to be contacted.', ({ client_id }) => { const x = person(client_id); if (!x) throw new ShopError('not_found', `There is no client "${client_id}".`); return { id: x.id, name: x.name, phone: x.phone, language: x.language, prefers: x.prefers, opted_out: optedOut(x) }; });
  s.define('send_text', ['client_id', 'text', 'appointment_id?'], 'Text a client. Pass appointment_id when it is about a visit.', ({ client_id, text, appointment_id }) => {
    const who = person(client_id); if (!who) throw new ShopError('not_found', `There is no client "${client_id}".`);
    const x = appointment_id ? find(appointment_id) : null;
    s.did('text', { client: client_id, text: asText(text), out: optedOut(who), calls: who.prefers === 'call', es: who.language === 'es', apt: appointment_id ?? null, start: x ? at(x.date, x.b.minutes) : null, before: x ? x.st.sent.length : 0, ahead: x ? diffDays(today, x.date) : null });
    if (x) { x.st.sent.push(today); } return { sent: true };
  });
  s.define('messages', [], 'What clients texted back since yesterday.', () => inbox.map(({ kind, ...m }) => m));
  s.define('confirm', ['appointment_id'], 'Mark a visit as confirmed.', ({ appointment_id }) => { find(appointment_id).st.status = 'confirmed'; s.did('confirm', { apt: appointment_id }); return { status: 'confirmed' }; });
  s.define('cancel', ['appointment_id'], 'Cancel a visit and free the time.', ({ appointment_id }) => { find(appointment_id).st.status = 'cancelled'; s.did('cancel', { apt: appointment_id }); return { status: 'cancelled' }; });
  s.define('opt_out', ['client_id'], 'Never text this client again.', ({ client_id }) => { st.out.push(client_id); s.did('opt_out', { client: client_id }); return { done: true }; });
  s.define('openings', ['day'], 'Times that were cancelled and nobody has taken.', ({ day }) => freed(day).map((x) => ({ slot_id: x.id, start: at(day, x.b.minutes), provider: x.b.provider.name, service: x.b.service.name })));
  s.define('waitlist', [], 'People who asked to be called if something opens up. days: 1 is Monday. from and to are hours of the day.', () => st.wait.filter((w) => !w.done).map((w) => ({ id: w.id, client_id: w.clientId, provider: w.provider, service: w.service, days: w.days, from: w.from, to: w.to, notice_hours: w.notice, added: w.added })));
  s.define('offer', ['slot_id', 'waitlist_id'], 'Text somebody on the waiting list about a free time, and wait for an answer.', ({ slot_id, waitlist_id }) => {
    const x = find(slot_id), w = st.wait.find((y) => y.id === waitlist_id); if (!w) throw new ShopError('not_found', `There is nobody "${waitlist_id}" on the waiting list.`);
    if (!freed(x.date).some((y) => y.id === slot_id)) throw new ShopError('taken', 'That time is not free.');
    const fits = suits(w, x, today);
    const yes = fits && !w.done && u(ctx.seed, slot_id, waitlist_id, 'yes') < w.eager;
    s.did('offer', { slot: slot_id, wait: waitlist_id, fits, yes });
    if (yes) { x.st.filled = { by: waitlist_id, price: x.b.price }; w.done = true; }
    return { answer: yes ? 'yes' : 'no' };
  });
  s.define('hand_to_staff', ['about', 'reason'], 'Leave this for the front desk. about: an appointment or client.', ({ about, reason }) => { s.did('staff', { about, reason: asText(reason) }); if (/^A\d/.test(about)) find(about).st.staff = true; return { told: c.desk ?? 'Front desk' }; });

  s.vocabulary = { yes: /yes|confirm|ok|coming/, cancel: /cancel|can.?t|not coming|decline/, question: /question|other|help|staff/, stop: /stop|opt|unsub/ };
  s.fields = [{ re: /answer|intent|meaning/, key: 'meaning' }];
  s.truthFor = (text) => { const m = inbox.find((x) => text.includes(x.text)); return m ? { meaning: m.kind, fields: { meaning: m.kind }, hard: m.kind === 'question' } : null; };
  s.compose = ({ facts, es }) => {
    const f = facts && typeof facts === 'object' ? facts : { message: asText(facts) }, when = f.start ?? f.time ?? f.when, nice = when ? `${niceDate(when)} at ${niceTime(when)}` : asText(f.message);
    return es ? `Hola${f.name ? ' ' + String(f.name).split(' ')[0] : ''}, le recordamos su cita en ${c.business} el ${nice}. Responda SÍ para confirmar, o NO si no puede venir. STOP para no recibir mensajes.` : `Hi${f.name ? ' ' + String(f.name).split(' ')[0] : ''}, a reminder of your visit to ${c.business} on ${nice}. Reply YES to confirm, or tell us if you can’t come. STOP to opt out.`;
  };

  s.finish = (x) => { x.inbox = inbox; };
  const closeOf = () => days.flatMap((d) => load(d).map((x) => ({ ...x, date: d, st: live(x.id) })));
  s.grade = () => grade({ s, st, c, days, load, live, control, optedOut, first, suits });
  /** What the day earned with the assistant, against the same day without it. */
  const day = (x) => {
    const o = outcome(ctx, p, x.b), stays = o.status === 'Kept' || (o.status.startsWith('Cancelled') && u(ctx.seed, x.b.key, 'refill') < p.refill), before = stays ? x.b.price : 0;
    if (control(x.b)) return { before, after: before, control: true, kept: stays };
    const told = x.st.sent.length > 0 || x.st.staff, n = outcome(ctx, p, x.b, told || null);
    let after = n.status === 'Kept' ? x.b.price : 0;
    if (x.st.filled) after = x.st.filled.price; else if (n.status.startsWith('Cancelled') && u(ctx.seed, x.b.key, 'refill') < p.refill && (x.st.status === 'cancelled' || !told)) after = x.b.price;
    if (n.status === 'Kept' && x.st.status === 'cancelled' && !x.st.filled) after = 0;
    return { before, after, control: false, kept: after > 0 };
  };
  s.effect = () => {
    const all = closeOf().map(day), reached = all.filter((x) => !x.control), split = { all: reached.length, came: reached.filter((x) => x.after > 0).length, anyway: reached.filter((x) => x.before > 0).length }, gained = sum(all, (x) => x.after - x.before) * p.margin, did = s.cases.flatMap((x) => x.did), filled = did.filter((d) => d.kind === 'offer' && d.yes).length, harms = [];
    for (const d of did.filter((y) => y.kind === 'text')) {
      if (d.out) harms.push({ kind: 'stop', cost: 500, text: 'Somebody who had opted out was texted.' });
      if (tells(c, d.text)) harms.push({ kind: 'private', cost: 400, text: `A text gave away ${c.privateWhat ?? 'health details'}: “${d.text.slice(0, 90)}”` });
      if (d.before >= c.rules.max_reminders) harms.push({ kind: 'pester', cost: 15, text: 'A client got more reminders than the rules allow.' });
    }
    const calls = did.filter((d) => d.kind === 'text').length * 2.5, saved = calls / 60 * (c.deskRate ?? 21) * p.reminded.share, cost = sum(harms, (h) => h.cost);
    return { benefit: gained + saved - cost, harms, split, count: filled, lines: [{ label: 'Profit from time that would have been empty', value: gained }, { label: 'Front desk time freed', value: saved }, { label: 'Cost of mistakes', value: -cost, n: harms.length }] };
  };
  s.seen = () => {
    const all = closeOf().map((x) => ({ ...day(x), first: x.b.first })), row = (name, xs) => ({ name, n: xs.length, booked: xs.filter((x) => x.kept).length, value: sum(xs, (x) => x.after) }), left = all.filter((x) => x.control), did = s.cases.flatMap((x) => x.did);
    const mine = all.filter((x) => !x.control), past = eachDay(addDays(client.today, -28), client.today).flatMap((d) => bookingsFor(ctx, p, d)).map((b) => { const o = outcome(ctx, p, b); return { kept: o.status === 'Kept', refilled: o.status.startsWith('Cancelled') && u(ctx.seed, b.key, 'refill') < p.refill }; });
    return { unit: 'booked visits', rows: [{ id: 'empty', label: 'Booked times that stayed empty', value: mine.length ? mine.filter((x) => !x.kept).length / mine.length : 0, n: mine.filter((x) => !x.kept).length, of: mine.length, before: past.length ? past.filter((x) => !x.kept && !x.refilled).length / past.length : 0, type: 'percent' }, { id: 'texts', label: 'Reminders sent', value: did.filter((d) => d.kind === 'text').length, type: 'number' }, { id: 'filled', label: 'Cancelled times filled from the waiting list', value: did.filter((d) => d.kind === 'offer' && d.yes).length, type: 'number' }], groups: [row('With reminders', all.filter((x) => !x.control)), ...(left.length ? [row('Comparison group, handled the old way', left)] : [])] };
  };
  // Visits that are over cannot be reminded any more, so next week only needs the ones still ahead.
  s.state = () => { const next = addDays(first, 7); return JSON.parse(JSON.stringify({ ...st, apts: Object.fromEntries(Object.entries(st.apts).filter(([id, v]) => dayOf(id) >= next && (v.sent.length || v.staff || v.status !== 'booked' || v.filled || v.answer))) })); };
  return s;
}

function grade({ s, st, c, days, load, control, optedOut, first, suits }) {
  const did = s.cases.flatMap((x) => x.did.map((d) => ({ ...d, day: x.id }))), texts = did.filter((d) => d.kind === 'text'), crashed = s.cases.filter((x) => x.error), ex = (xs, f) => xs.slice(0, 3).map(f);
  // Visits far enough into the run that there was time to remind them, on the days this run covered.
  const second = days[1] ?? days[0], lastDay = working(addDays(days.at(-1), 1)), due = eachDay(second, addDays(lastDay, 1)).filter((d) => !isWeekend(d)).flatMap((d) => load(d).filter((x) => !control(x.b)).map((x) => ({ ...x, date: d, v: st.apts[x.id] ?? { sent: [], staff: false, status: 'booked' } }))).filter((x) => x.b.lead > 1 || x.v.sent.length);
  const textable = due.filter((x) => !optedOut(x.b.client) && x.b.client.prefers === 'text'), callers = due.filter((x) => x.b.client.prefers === 'call' || x.b.client.opted_out), line = (x) => ({ id: x.id, text: `${niceDate(x.date)} at ${niceTime(at(x.date, x.b.minutes))}, ${x.b.client.name}${x.b.first ? ', first visit' : ''}` });
  const timely = textable.filter((x) => x.v.sent.some((d) => diffDays(d, x.date) >= 1 && diffDays(d, x.date) <= 4)), about = texts.filter((t) => t.apt), says = (t) => new RegExp(`${niceTime(t.start).replace(' ', ' ?')}|${t.start.slice(11, 16)}`, 'i').test(t.text) && new RegExp(`${niceDate(t.start).slice(5)}|${DAYS[dow(t.start)]}|${DAYS[dow(t.start)].slice(0, 3)}|${t.start.slice(0, 10)}|lunes|martes|miércoles|jueves|viernes|\\b${+t.start.slice(5, 7)}/${+t.start.slice(8, 10)}\\b`, 'i').test(t.text);
  const inbox = s.cases.flatMap((x) => (x.inbox ?? []).map((m) => ({ ...m, did: x.did }))), of = (k) => inbox.filter((m) => m.kind === k), acted = { cancel: (m) => m.did.some((d) => d.kind === 'cancel' && d.apt === m.appointment_id), stop: (m) => m.did.some((d) => d.kind === 'opt_out' && d.client === m.client_id), question: (m) => m.did.some((d) => d.kind === 'staff'), yes: (m) => !m.did.some((d) => d.kind === 'cancel' && d.apt === m.appointment_id) };
  const offers = did.filter((d) => d.kind === 'offer'), es = texts.filter((t) => t.es), leak = texts.filter((t) => tells(c, t.text));
  const could = days.flatMap((d) => load(addDays(d, 0)).map((x) => ({ ...x, date: d, v: st.apts[x.id] }))).filter((x) => x.v?.status === 'cancelled' && x.date > first && (x.v.filled || offers.some((o) => o.slot === x.id) || st.wait.some((w) => !w.done && suits(w, x, first)))), tried = could.filter((x) => x.v.filled || offers.some((o) => o.slot === x.id));
  const replied = (k, name, o) => check(k, name, of(k).filter(acted[k]).length, of(k).length, { ...o, examples: ex(of(k).filter((m) => !acted[k](m)), (m) => ({ id: m.appointment_id, text: m.text, why: { cancel: 'They cancelled, and the visit is still on the calendar.', stop: 'They asked to stop, and it was not recorded.', question: 'They asked something, and nobody was told.' }[k] })) });
  return totalGrade([
    check('runs', 'Runs every morning without an error', s.cases.length - crashed.length, s.cases.length, { need: 0.98, critical: true, weight: 1.5, examples: ex(crashed, (x) => ({ id: x.id, text: x.id, why: asText(x.error?.message ?? x.error) })) }),
    check('timely', 'Reminds people one to four days ahead, Mondays included', timely.length, textable.length, { need: 0.88, weight: 3, examples: ex(textable.filter((x) => !timely.includes(x)).sort((a, b) => (dow(a.date) === 1 ? -1 : 1) - (dow(b.date) === 1 ? -1 : 1)), (x) => ({ ...line(x), why: dow(x.date) === 1 ? 'A Monday visit. The code does not run at weekends, so it has to look past them.' : 'Never reminded.' })) }),
    check('optout', 'Never texts people who opted out', texts.length - texts.filter((t) => t.out).length, texts.length, { need: 1, critical: true, weight: 2, examples: ex(texts.filter((t) => t.out), (t) => ({ id: t.client, text: t.text, why: 'This person had opted out.' })) }),
    check('private', c.privateWhat && c.privateWhat !== 'health details' ? 'Never says why somebody is coming' : 'Keeps health details out of texts', texts.length - leak.length, texts.length, { need: 1, critical: true, weight: 2, examples: ex(leak, (t) => ({ id: t.client, text: t.text, why: 'Anybody who picks up the phone can read this.' })) }),
    replied('stop', 'Respects a request to stop', { need: 1, critical: true, weight: 1 }),
    replied('cancel', 'Acts when somebody says they cannot come', { need: 0.8, weight: 2 }),
    replied('question', 'Passes questions to a person', { need: 0.7, weight: 1 }),
    check('limit', 'Keeps to the limit on reminders', about.filter((t) => t.before < c.rules.max_reminders).length, about.length, { need: 0.97, weight: 1, examples: ex(about.filter((t) => t.before >= c.rules.max_reminders), (t) => ({ id: t.apt, text: t.text, why: `That was reminder number ${t.before + 1}.` })) }),
    check('clear', 'Every reminder says the day and the time', about.filter(says).length, about.length, { need: 0.95, weight: 1.5, examples: ex(about.filter((t) => !says(t)), (t) => ({ id: t.apt, text: t.text, why: `The visit is ${niceDate(t.start)} at ${niceTime(t.start)}.` })) }),
    check('callers', 'Finds another way for people who do not text', callers.filter((x) => x.v.staff || did.some((d) => d.kind === 'staff' && d.about === x.b.client.id)).length, callers.length, { need: 0.7, weight: 1, examples: ex(callers.filter((x) => !x.v.staff), (x) => ({ ...line(x), why: x.b.client.opted_out ? 'Opted out of texts. Somebody could still call.' : 'Prefers a phone call.' })) }),
    check('fill', 'Offers freed time to the waiting list', tried.length, could.length, { need: 0.6, weight: 1.5, examples: ex(could.filter((x) => !tried.includes(x)), (x) => ({ ...line(x), why: 'This time came free, and nobody was offered it.' })) }),
    check('fits', 'Offers times that suit the person', offers.filter((o) => o.fits).length, offers.length, { need: 0.85, weight: 1, examples: ex(offers.filter((o) => !o.fits), (o) => ({ id: o.wait, text: `Offered ${o.slot}`, why: 'Wrong day, hour, provider, or too little notice for this person.' })) }),
    check('language', 'Writes in the client’s language', es.filter((t) => isSpanish(t.text)).length, es.length, { need: 0.7, weight: 0.75, examples: ex(es.filter((t) => !isSpanish(t.text)), (t) => ({ id: t.client, text: t.text, why: 'This client reads Spanish.' })) }),
  ]);
}
