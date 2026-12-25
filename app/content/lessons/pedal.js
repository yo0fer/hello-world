// Pedal & Post, the bike repair shop that the lessons share. Nothing here is sealed: it exists to be taken apart in the open.
import { u, logn } from '../../js/engine/rng.js';
import { addDays, dow } from '../../js/engine/dates.js';
import { round2 } from '../../js/engine/format.js';

const SEED = 'pedal-and-post', FIRST = '2026-06-01', WEEKS = 13;
const WORK = [['Tune-up', 0.3, 95, 14], ['Flat or tire', 0.2, 48, 21], ['Brakes', 0.16, 88, 30], ['Gears', 0.15, 112, 41], ['Wheel', 0.1, 134, 52], ['E-bike', 0.09, 215, 88]];
const closed = (d) => dow(d) === 0, openDay = (d) => { while (closed(d)) d = addDays(d, 1); return d; };
const pick = (list, p) => { for (const x of list) { if ((p -= x[1]) < 0) return x; } return list.at(-1); };

function build() {
  const repairs = [], turned = []; let n = 1040;
  for (let day = 0; day < WEEKS * 7; day++) {
    const date = addDays(FIRST, day), wd = dow(date); if (wd === 0) continue;
    const count = Math.floor(u(SEED, 'n', day) * 3 + (wd === 6 ? 3.1 : wd === 1 ? 2.6 : 2));
    for (let i = 0; i < count; i++) {
      const k = `${day}-${i}`, [work, , price, part] = pick(WORK, u(SEED, 'w', k)), slow = work === 'E-bike' && u(SEED, 'p', k) < 0.45;
      const finished = openDay(addDays(date, Math.max(0, Math.round(logn(u(SEED, 'r', k), 1.7, 0.55))) + (slow ? 8 + Math.floor(u(SEED, 's', k) * 8) : 0)));
      const late = [4, 5, 6].includes(dow(finished)), wait = Math.max(0, Math.round(logn(u(SEED, 't', k), late ? 4.3 : 2.1, 0.62) - 0.4)), rang = wait >= 3 && u(SEED, 'c', k) < 0.52;
      const told = openDay(addDays(finished, wait)), collected = openDay(addDays(told, Math.max(0, Math.round(logn(u(SEED, 'g', k), 1.3, 0.6)) - (rang ? 1 : 0))));
      const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
      repairs.push({ ticket: 'R' + ++n, came_in: date, work, finished, told, collected, heard: rang ? 'Customer rang us' : 'We rang them', repair_days: days(date, finished), untold_days: days(finished, told), collect_days: days(told, collected), charge: round2(price * (0.86 + 0.32 * u(SEED, 'a', k))), parts: round2(part * (0.7 + 0.6 * u(SEED, 'b', k))) });
    }
    if (day >= 28) { const full = Math.floor(u(SEED, 'x', day) * (wd >= 4 ? 4.4 : 1.5)); for (let i = 0; i < full; i++) turned.push({ date, wanted: pick(WORK, u(SEED, 'y', day, i))[0], when: wd >= 4 ? 'Afternoon' : u(SEED, 'z', day, i) < 0.5 ? 'Morning' : 'Afternoon' }); }
  }
  const table = (id, title, noun, about, columns, rows, dated) => ({ id, title, noun, system: 'The shop', about, dated, rows, columns: columns.map((c) => { const [key, label, type] = c.split('|'); return { key, label, type }; }) });
  return {
    repairs: table('repairs', 'Repairs', 'repairs', 'Every repair that came in from June to August. The three “days” columns were worked out from the dates: how long the repair took, how long the finished bike stood there before the customer knew, and how long the customer then took to collect it.',
      ['ticket|Ticket|id', 'came_in|Came in|date', 'work|Work|category', 'finished|Finished|date', 'told|Customer knew|date', 'collected|Collected|date', 'heard|How they found out|category', 'repair_days|Days to repair|number', 'untold_days|Days until they knew|number', 'collect_days|Days to collect|number', 'charge|Charge|money', 'parts|Parts|money'], repairs, 'came_in'),
    turned: table('turned', 'Turned away', 'people', 'Since the end of June, Nell has made a mark whenever somebody was sent away because all twenty-four hooks were full.', ['date|Date|date', 'wanted|What they wanted|category', 'when|Time of day|category'], turned, 'date'),
  };
}
let made = null;
export const tables = () => (made ??= build());

const person = (id, name, role, look, more) => ({ id, name, role, look, patience: 90, trust: 5, ...more });
/** Enough of a client for a practice conversation. */
export const PEDAL = {
  id: 'pedal', name: 'Pedal & Post', short: 'Pedal & Post', industry: 'Bike repair shop', tier: 1, look: { accent: '#0a4d8c', sign: 'PEDAL & POST' }, tables_open: [], docs: [], shadow: [],
  brief: { from: 'rosa', ask: 'We want one of those AI booking assistants.' },
  people: [
    person('nell', 'Nell Achterberg', 'Front desk', { skin: '#f0cdb0', hair: 'copper', style: 'bob', top: '#0a4d8c' }, {
      greeting: 'Hi! Mind the bikes. Rosa said you would come by. What do you want to know?',
      facts: [
        { id: 'n-day', topics: ['day', 'process'], say: 'I am the front desk, the phone and the till. Somebody brings a bike in, I write a ticket, tie it to the handlebars and hang the bike on a hook. Then it is Abe’s.', again: 'I write the ticket, hang the bike up, and Abe takes it from there.', note: 'Nell writes a ticket and hangs the bike on a hook. Then it is the mechanic’s.', trust: 0.3 },
        { id: 'n-ready', topics: ['calls', 'customers', 'process', 'quality'], ask: ['ready|finish|done|collect|pick(ed)? ?up|know|told|tell (the|a) customer|let .* know|ring|after (abe|that|he)|what happens (next|then|after)|last time|yesterday|recent'], say: 'When a bike is done, Abe turns the ticket round and hangs it at the back. I ring people when it goes quiet. On a Friday it does not go quiet. So sometimes that is Monday. Or Tuesday.', again: 'I ring people when it goes quiet. That can take days.', note: 'Customers are only told a bike is ready when Nell finds a quiet moment. After a Friday that can be Tuesday.', trust: 0.3 },
        { id: 'n-last', topics: ['customers', 'complaints'], ask: ['last time|yesterday|recent|example|for instance|a time when|a customer who'], say: 'Yesterday a dad came for his daughter’s bike. He had rung twice. It had been hanging there finished since Thursday and nobody had told him. He was nice about it, which was worse.', again: 'The dad with his daughter’s bike. Finished since Thursday, and nobody told him.', note: 'Yesterday a father came for a bike that had been finished since Thursday. Nobody had told him.', trust: 0.3 },
        { id: 'n-rings', topics: ['calls', 'complaints', 'workload'], ask: ['ring|phone|call|busy|interrupt|ask(ing)? (you )?about|where is'], say: 'Half the calls I get are “is my bike ready?” And I have to walk to the back and look, because it is not written down anywhere.', again: 'Half my calls are people asking whether their bike is ready.', note: 'About half the calls ask whether a bike is ready. Nell has to walk to the back to find out.', trust: 0.3 },
        { id: 'n-full', topics: ['workload', 'waste', 'worries', 'inventory'], ask: ['full|room|space|hook|turn(ed|ing)? (away|people)|no room|busy|hard'], say: 'By Thursday every hook is taken. Twenty-four hooks. So I have to send people away, with a broken bike, in the rain. I started keeping count in June because nobody believed me.', again: 'By Thursday the hooks are full and I send people away.', note: 'All twenty-four hooks fill up by Thursday and people are sent away. Nell keeps a count.', trust: 0.4 },
        { id: 'n-app', topics: ['software', 'ai', 'scheduling'], say: 'Rosa saw a booking app at a trade fair. I mean, booking is not hard. They walk in.', note: 'Nell does not think booking is the problem: people walk in.', trust: 0.2 },
      ],
      lines: { closed: ['Yes, pretty much.', 'Mostly, yes.', 'I suppose so.'], pitch: ['Oh, another app? You have not even seen the back room yet.', 'Maybe. Can I tell you how it works first?'], cold: ['Wow. All right. I am doing three jobs here.'], unsure: ['Not sure what you mean. Ask me about the desk, that I know.', 'Sorry, say that again?'], again: ['Like I said.'], redirect: ['Ask {name}, that is not my corner.'], warm: ['Thanks. Nobody asks, usually.', 'It is a bit much some days, yes.'], tired: 'There is a queue. Can we carry on later?', lost: 'Sorry, what?' },
    }),
    person('rosa', 'Rosa Lindqvist', 'Owner', { skin: '#e8bd98', hair: 'grey', style: 'bun', top: '#7a2e2e' }, { facts: [], lines: {} }),
    person('abe', 'Abe Kowalski', 'Mechanic', { skin: '#d8a27a', hair: 'dark', style: 'short', top: '#39424a', extra: 'beard' }, { facts: [], lines: {} }),
  ],
};

/** Faces for the conversations inside lessons. */
export const FACES = Object.fromEntries(PEDAL.people.map((p) => [p.id, { name: p.name.split(' ')[0], look: p.look, ground: '#0a4d8c' }]));
