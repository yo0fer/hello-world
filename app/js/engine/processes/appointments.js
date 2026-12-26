// Booked time: who shows up, who does not, and whether a gap gets filled.
//
// params: { providers:[{id,name,days,start,end,slot}], services:[{id,name,price,weight,intake}], fill, newShare,
//   lead:{median,sigma,intakeMedian}, noShow:{base,perDay,intake,max}, cancel:{late,early}, reminded:{share,effect},
//   refill, margin, clients, waitlist, area }
import { u, logn, weighted, clamp, pickAt } from '../rng.js';
import { eachDay, addDays, dow, at, clock } from '../dates.js';
import { person } from '../names.js';
import { addTable } from '../tables.js';

export const client = (ctx, p, n) => {
  const who = person(ctx.seed, 'client-' + n, p.area), s = ctx.seed;
  return { id: 'P' + (1000 + n), ...who, opted_out: u(s, 'client', n, 'opt') < 0.06, prefers: u(s, 'client', n, 'pref') < 0.1 ? 'call' : 'text', language: u(s, 'client', n, 'lang') < (p.spanish ?? 0.12) ? 'es' : 'en' };
};

/** Every booked slot on a date, with traits that do not depend on reminders. */
export function bookingsFor(ctx, p, date) {
  const s = ctx.seed, out = [];
  for (const v of p.providers) {
    if (!v.days.includes(dow(date))) continue;
    for (let m = v.start * 60, i = 0; m + v.slot <= v.end * 60; m += v.slot, i++) {
      if (v.lunch && m >= v.lunch * 60 && m < v.lunch * 60 + 60) continue;
      const key = `apt-${date}-${v.id}-${i}`;
      if (u(s, key, 'fill') >= p.fill) continue;
      const service = weighted(u(s, key, 'svc'), p.services), first = !!service.intake;
      const lead = clamp(Math.round(logn(u(s, key, 'lead'), first ? p.lead.intakeMedian : p.lead.median, p.lead.sigma)), 0, 60);
      const risk = clamp(p.noShow.base + p.noShow.perDay * lead + (first ? p.noShow.intake : 0), 0, p.noShow.max);
      out.push({ key, date, minutes: m, time: clock(m), length: v.slot, provider: v, service, first, lead, risk, client: client(ctx, p, Math.floor(u(s, key, 'who') * p.clients)), price: service.price });
    }
  }
  return out;
}

/** What happens to a booking. reminded: null means "as the front desk does it today". */
export function outcome(ctx, p, b, reminded = null) {
  const s = ctx.seed, called = reminded ?? u(s, b.key, 'called') < p.reminded.share;
  const risk = called ? b.risk * p.reminded.effect : b.risk, x = u(s, b.key, 'show');
  if (x < risk) return { status: 'No-show', called };
  // Someone reminded in time who cannot come will usually say so, which frees the slot while it can still be filled.
  if (called && x < b.risk) return { status: u(s, b.key, 'tells') < 0.55 ? 'Cancelled early' : 'Kept', called };
  const c = u(s, b.key, 'cancel');
  if (c < p.cancel.late) return { status: 'Cancelled late', called };
  if (c < p.cancel.late + p.cancel.early) return { status: 'Cancelled early', called };
  return { status: 'Kept', called };
}

export function history(ctx, p) {
  const rows = [];
  let lost = 0, silent = 0;
  for (const date of eachDay(ctx.start, ctx.today)) {
    for (const b of bookingsFor(ctx, p, date)) {
      const o = outcome(ctx, p, b), refilled = o.status.startsWith('Cancelled') && u(ctx.seed, b.key, 'refill') < p.refill;
      const kept = o.status === 'Kept';
      rows.push({
        id: 'A' + (30001 + rows.length), booked_on: addDays(date, -b.lead), at: at(date, b.minutes), provider: b.provider.name, service: b.service.name,
        client: b.client.id, first_visit: b.first ? 'yes' : 'no', days_ahead: b.lead, reminder: o.called ? 'called' : 'none', status: o.status, refilled: o.status.startsWith('Cancelled') ? (refilled ? 'yes' : 'no') : '', amount: kept || refilled ? b.price : 0, list_price: b.price,
      });
      if (kept || refilled) {
        ctx.ledger.push({ date, account: 'Revenue', line: p.revenueLine ?? 'Visits', amount: b.price });
        ctx.ledger.push({ date, account: 'Direct costs', line: p.costLine ?? 'Supplies', amount: b.price * (1 - p.margin) });
      } else { lost += b.price * p.margin; if (o.status === 'No-show') silent += b.price * p.margin; }
    }
  }
  ctx.costs['no-shows'] = lost / ctx.monthsLong;
  ctx.facts.silentNoShows = silent / ctx.monthsLong;
  addTable(ctx, {
    id: 'appointments', title: 'Appointments', noun: 'appointments', dated: 'at', system: p.system ?? 'Booking software', about: 'Every booked slot and what became of it. Amount is what was actually earned.',
    columns: ['id|Visit|id', 'booked_on|Booked on|date', 'at|Appointment|datetime', 'provider|Provider|category', 'service|Type|category', 'client|Client|id', 'first_visit|First visit|category', 'days_ahead|Booked days ahead|number', 'reminder|Reminder|category', 'status|Status|category', 'refilled|Gap refilled|category', 'amount|Earned|money', 'list_price|List price|money'],
  }, rows);
}

/** People who said "call me if something opens up". */
export function waitlist(ctx, p, date, count = p.waitlist, from = 0) {
  const s = ctx.seed, out = [];
  for (let i = from; i < from + count; i++) {
    const key = `wl-${Math.floor(i / 6)}-${i}`, who = client(ctx, p, p.clients + 200 + i), v = pickAt(u(s, key, 'prov'), p.providers);
    const days = [1, 2, 3, 4, 5].filter((d) => u(s, key, 'd' + d) < 0.62), early = 8 + Math.floor(u(s, key, 'from') * 5);
    out.push({
      id: 'W' + (201 + i), client: { ...who, opted_out: false }, provider: u(s, key, 'any') < 0.45 ? 'any' : v.name, service: pickAt(u(s, key, 'svc'), p.services.filter((x) => !x.intake)).name,
      days: days.length ? days : [1, 3, 5], from: early, to: Math.min(18, early + 3 + Math.floor(u(s, key, 'span') * 6)), notice: u(s, key, 'notice') < 0.7 ? 2 : 24, added: addDays(date, -Math.floor(u(s, key, 'added') * 30) - 1), eager: 0.45 + 0.45 * u(s, key, 'eager'),
    });
  }
  return out;
}
