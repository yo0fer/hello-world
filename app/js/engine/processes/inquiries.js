// People contacting the business, and what happens to them.
//
// Optional: reasons (labels), bookedLabel, jobTable{title,noun,about}, urgentWants (chance an urgent caller buys).
// params: { perDay:{week,sat,sun}, arrive:{week:{hour:weight},...}, answer:{week:{hour:chance},...}, season:{month:x},
//   channels, intents, services:[{id,name,low,mode,high,margin,minutes,weight}], close, voicemail,
//   callback:{rate,median,sigma}, retry:{rate,median,sigma}, digital:{never,median,sigma}, patience:{median,sigma}, base:{perDay,service},
//   crew:[{name,weight}], takenBy:[{name,weight}], area }
import { u, poisson, logn, tri, weighted, clamp } from '../rng.js';
import { eachDay, dow, at, plusHours, dateOf, addDays, hoursBetween } from '../dates.js';
import { person } from '../names.js';
import { addTable } from '../tables.js';
import { round2 } from '../format.js';

const dayKind = (d) => (dow(d) === 0 ? 'sun' : dow(d) === 6 ? 'sat' : 'week');
export const byHour = (table, d, hour) => table?.[dayKind(d)]?.[hour] ?? 0;
const REASON = { book: 'New job', emergency: 'Emergency', price: 'Price question', status: 'Existing job', reschedule: 'Reschedule', complaint: 'Complaint', vendor: 'Sales call', other: 'Other' };
export const NEW_WORK = new Set(['book', 'emergency', 'price']);

/** Everyone who gets in touch on a date, with the traits that do not depend on how they are handled. */
export function inquiryDay(ctx, p, date) {
  const s = ctx.seed, mean = (p.perDay[dayKind(date)] ?? 0) * (p.season?.[+date.slice(5, 7)] ?? 1);
  const out = [];
  for (let i = 0, n = poisson(u(s, 'inq', date), mean); i < n; i++) {
    const key = `inq-${date}-${i}`;
    const hour = +weighted(u(s, key, 'hour'), p.arrive[dayKind(date)]);
    const intent = weighted(u(s, key, 'intent'), p.intents);
    const service = weighted(u(s, key, 'service'), p.services);
    const urgent = intent === 'emergency';
    out.push({
      key, intent, service, urgent,
      at: at(date, hour * 60 + Math.floor(u(s, key, 'min') * 60)),
      channel: weighted(u(s, key, 'channel'), p.channels),
      customer: person(s, key, p.area),
      value: Math.round(tri(u(s, key, 'value'), service.low, service.mode, service.high) / 5) * 5,
      // Would this person buy, if somebody handled them properly and in time?
      wants: NEW_WORK.has(intent) && u(s, key, 'wants') < (urgent ? p.urgentWants ?? Math.max(p.close, 0.85) : intent === 'price' ? p.close * 0.6 : p.close),
      patience: logn(u(s, key, 'patience'), p.patience.median * (urgent ? 0.5 : 1), p.patience.sigma),
      leavesMessage: u(s, key, 'vm') < p.voicemail,
    });
  }
  return out.sort((a, b) => (a.at < b.at ? -1 : 1));
}

/** Nobody calls back at two in the morning: anything outside the office day waits for the next one. */
function inOfficeHours(s, key, when) {
  const hour = +when.slice(11, 13), day = dateOf(when), morning = (d) => at(dow(d) === 0 ? addDays(d, 1) : d, 485 + Math.floor(u(s, key, 'open') * 110));
  if (dow(day) === 0 || hour >= 18) return morning(addDays(day, 1));
  return hour < 8 ? morning(day) : when;
}

/** What the business does today with one inquiry. */
export function handledToday(ctx, p, q) {
  const s = ctx.seed, hour = +q.at.slice(11, 13);
  const after = (median, sigma, k) => hoursBetween(q.at, inOfficeHours(s, q.key, plusHours(q.at, logn(u(s, q.key, k), median, sigma))));
  if (q.channel === 'phone') {
    if (u(s, q.key, 'answer') < byHour(p.answer, dateOf(q.at), hour)) return { outcome: 'answered', by: weighted(u(s, q.key, 'by'), p.takenBy).name, hours: 0, booked: q.wants };
    // Some people simply try again and get through. The rest call somebody else.
    if (p.retry && u(s, q.key, 'again') < p.retry.rate) return { outcome: q.leavesMessage ? 'voicemail' : 'hung up', again: true, by: weighted(u(s, q.key, 'by'), p.takenBy).name, hours: after(p.retry.median, p.retry.sigma, 'agh'), booked: q.wants };
    if (!q.leavesMessage) return { outcome: 'hung up', by: '', hours: null, booked: false };
    if (u(s, q.key, 'cb') >= p.callback.rate) return { outcome: 'voicemail', by: '', hours: null, booked: false };
    const hours = after(p.callback.median, p.callback.sigma, 'cbh');
    return { outcome: 'voicemail', by: '', hours, booked: q.wants && hours <= q.patience };
  }
  if (u(s, q.key, 'dn') < p.digital.never) return { outcome: 'no reply', by: '', hours: null, booked: false };
  const hours = after(p.digital.median, p.digital.sigma, 'dh');
  return { outcome: 'replied', by: weighted(u(s, q.key, 'by'), p.takenBy).name, hours, booked: q.wants && hours <= q.patience * 2.5 };
}

export function jobFrom(ctx, p, q, bookedAt) {
  const s = ctx.seed, wait = q.urgent ? 0 : 1 + Math.floor(u(s, q.key, 'wait') * 3);
  let date = addDays(dateOf(bookedAt), wait);
  if (dow(date) === 0 && !q.urgent) date = addDays(date, 1);
  return {
    key: q.key, booked_on: dateOf(bookedAt), done_on: date, customer: q.customer.name, phone: q.customer.phone,
    service: q.service.name, source: q.channel === 'phone' ? 'Phone' : q.channel === 'web' ? 'Website' : 'Text',
    crew: weighted(u(s, q.key, 'crew'), p.crew).name, hours: round2(clamp(q.service.minutes / 60 * (0.7 + 0.7 * u(s, q.key, 'hrs')), 0.5, 40)),
    amount: q.value, margin: q.service.margin,
  };
}

/** Work that comes from service plans rather than from somebody calling. */
function planJobs(ctx, p, date) {
  if (!p.base || dow(date) === 0) return [];
  const s = ctx.seed, service = p.services.find((x) => x.id === p.base.service);
  return Array.from({ length: poisson(u(s, 'base', date), p.base.perDay * (dow(date) === 6 ? 0.4 : 1)) }, (_, i) => {
    const key = `base-${date}-${i}`, value = Math.round(tri(u(s, key, 'value'), service.low, service.mode, service.high) / 5) * 5;
    return { ...jobFrom(ctx, p, { key, service, customer: person(s, key, p.area), value, channel: 'plan' }, at(addDays(date, -2), 600)), done_on: date, source: p.base.label ?? 'Service plan' };
  });
}

/** Jobs finishing between two dates if nothing about the business changes. */
export function jobsBetween(ctx, p, from, to) {
  const out = [];
  for (const date of eachDay(addDays(from, -9), to)) {
    for (const q of inquiryDay(ctx, p, date)) { const h = handledToday(ctx, p, q); if (h.booked) out.push(jobFrom(ctx, p, q, h.hours ? plusHours(q.at, h.hours) : q.at)); }
    out.push(...planJobs(ctx, p, date));
  }
  return out.filter((j) => j.done_on >= from && j.done_on < to).sort((a, b) => (a.done_on < b.done_on ? -1 : 1));
}

export function history(ctx, p) {
  const calls = [], messages = [], jobs = [], labels = { ...REASON, ...p.reasons }, bookedLabel = p.bookedLabel ?? 'Booked a job';
  let lost = 0, never = 0;
  for (const date of eachDay(ctx.start, ctx.today)) {
    for (const q of inquiryDay(ctx, p, date)) {
      const h = handledToday(ctx, p, q), reply = h.hours == null ? '' : plusHours(q.at, h.hours);
      if (q.wants && !h.booked) { const x = q.value * q.service.margin; lost += x; if (h.hours == null) never += x; }
      const known = h.outcome === 'answered' || h.outcome === 'replied' || h.hours != null;
      if (q.channel === 'phone') {
        const reason = known ? labels[q.intent] : '', result = known && NEW_WORK.has(q.intent) ? (h.booked ? 'yes' : 'no') : '';
        const spoke = { outcome: 'answered', taken_by: h.by, seconds: 40 + Math.floor(u(ctx.seed, q.key, 'sec') * 320), reason, called_back: '', reached: '', booked: result };
        const missed = { outcome: h.outcome, taken_by: '', seconds: 12 + Math.floor(u(ctx.seed, q.key, 'sec') * 40), reason: h.again ? '' : reason, called_back: !h.again && reply ? reply : '', reached: known ? 'yes' : 'no', booked: h.again ? '' : result };
        calls.push({ at: q.at, caller: q.customer.phone, ...(h.outcome === 'answered' ? spoke : missed) });
        if (h.again) calls.push({ at: reply, caller: q.customer.phone, ...spoke });
      } else {
        messages.push({
          id: 'M' + (2001 + messages.length), at: q.at, channel: q.channel === 'web' ? 'Website form' : 'Text', name: q.customer.name, reason: labels[q.intent],
          replied: reply, hours_to_reply: h.hours == null ? null : round2(h.hours), booked: NEW_WORK.has(q.intent) ? (h.booked ? 'yes' : 'no') : '',
        });
      }
      if (h.booked) jobs.push(jobFrom(ctx, p, q, reply || q.at));
    }
    jobs.push(...planJobs(ctx, p, date));
  }
  const done = jobs.filter((j) => j.done_on < ctx.today).sort((a, b) => (a.done_on < b.done_on ? -1 : 1));
  done.forEach((j, i) => { j.id = 'J' + (4001 + i); });
  ctx.jobs = done;
  for (const j of done) {
    ctx.ledger.push({ date: j.done_on, account: 'Revenue', line: p.revenueLine ?? 'Service work', amount: j.amount, job: j.key });
    ctx.ledger.push({ date: j.done_on, account: 'Direct costs', line: p.costLine ?? 'Parts and materials', amount: j.amount * (1 - j.margin) });
  }
  const log = calls.filter((c) => c.at < ctx.today).sort((a, b) => (a.at < b.at ? -1 : 1));
  log.forEach((c, i) => { c.id = 'C' + (10001 + i); if (c.called_back >= ctx.today) c.called_back = ''; });
  addTable(ctx, {
    id: 'calls', title: 'Phone log', noun: 'calls', system: p.phoneSystem ?? 'Phone system', about: 'Every incoming call. A reason is only recorded when somebody spoke to the caller. Reached later says whether a missed caller and the office ever spoke afterwards, because either side called back.',
    columns: ['id|Call|id', 'at|When|datetime', 'caller|Caller|text', 'outcome|Outcome|category', 'taken_by|Taken by|category', 'seconds|Length (sec)|number', 'reason|Reason|category', 'called_back|We called back|datetime', 'reached|Reached later|category', `booked|${bookedLabel}|category`],
  }, log);
  if (messages.length) addTable(ctx, {
    id: 'messages', title: 'Web and text messages', noun: 'messages', system: p.messageSystem ?? 'Shared inbox', about: 'Website forms and texts, with when somebody replied.',
    columns: ['id|Message|id', 'at|When|datetime', 'channel|Channel|category', 'name|Name|text', 'reason|Reason|category', 'replied|Replied|datetime', 'hours_to_reply|Hours to reply|number', `booked|${bookedLabel}|category`],
  }, messages);
  addTable(ctx, {
    id: 'jobs', title: p.jobTable?.title ?? 'Completed jobs', noun: p.jobTable?.noun ?? 'jobs', system: p.jobSystem ?? 'Scheduling software', about: p.jobTable?.about ?? 'Work finished in the period.',
    columns: ['id|Job|id', 'booked_on|Booked|date', 'done_on|Completed|date', 'customer|Customer|text', 'phone|Phone|text', 'service|Service|category', 'source|Came from|category', 'crew|Done by|category', 'hours|Hours|number', 'amount|Amount|money'],
  }, done);
  ctx.costs['unanswered-demand'] = lost / ctx.monthsLong;
  ctx.facts.neverReached = never / ctx.monthsLong;
}
