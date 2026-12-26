// Which of the things a person knows answers this question?
//
// Every fact comes with a few example questions. What the learner types is compared with all of them, word by word, after
// both have been boiled down: small words count little, "went" and "going" are the same, "client" and "customer" are close.
// Rare words count more than common ones. Patterns, subjects and the words of the answer itself have a say as well. How much
// each of these counts was fitted to a few hundred questions from somebody who had not seen the examples, see
// tools/listening.mjs. It is instant, free, and the same every time. No AI is involved.
import { read, straight } from './topics.js';
import { ORDINARY } from './ordinary.js';

/** Whole phrases first, because their words mean something else one by one. */
const PHRASES = [
  [/\b(what|how)'?s\b/g, '$1 is'], [/\b(who|where|when|why|that|it|he|she|there|here)'?s\b/g, '$1 is'], [/\b(can|could|would|should|do|does|did|is|are|was|were|has|have|had)n'?t\b/g, '$1 not'], [/\bwon'?t\b/g, 'will not'], [/\b(i|you|we|they)'(re|ve|ll|d|m)\b/g, '$1'], [/\b(how|what|where|who|when|why)'?d\b/g, '$1 did'], [/\by'?all\b/g, 'you'],
  [/\b(walk|talk|take|run) (me|us) through\b/g, ' _tell '], [/\b(tell|teach) (me|us)( a (little|bit)( bit)?)?( more)?( about)?\b/g, ' _tell '], [/\b(go(es)?|went|gone|going) wrong\b|\b(mix|mess|screw|foul)(ed|es|s|ing)? (things )?up\b|\bmix-?ups?\b|\bslip(s|ped)? (up|through)\b|\bfall(s|en)? through\b|\bdrop(s|ped)? the ball\b/g, ' wrong '],
  [/\bmagic wand\b|\bif you could\b|\bif (it|that) (was|were) up to you\b|\b(would|do) you (love|like|want|wish)\b|\byou would (love|like|want)\b/g, ' _wish '], [/\boff (your|his|her|their) (plate|back|hands)\b|\btake (away|off)\b|\bget rid of\b|\bhand(ed)? (over|off)\b|\bgive (away|up)\b|\bstop doing\b|\bnever (have to )?do again\b/g, ' _drop '],
  [/\b(keep|keeps|keeping) (you|him|her|them) (up|awake)( at night)?\b|\blose sleep\b|\blie awake\b/g, ' worry '], [/\bdrive(s)? (you|him|her|them|everybody|everyone) (crazy|nuts|mad|up the wall)\b|\bget(s)? (on )?(your|his|her) (nerves|goat)\b|\bpain in the \w+\b/g, ' annoy '],
  [/\bwhat happens (next|then|after( that)?|once|when|to)\b|\bwhat comes (next|after|then)\b|\band (then|after that)\b|\bafterwards?\b|\bfrom there\b|\bnext step\b/g, ' _next '], [/\bhow (do|does|can|would|did) (you|he|she|they|people|we|anybody|somebody|everyone|everybody)( \w+)? (know|find out|tell|learn|hear|notice|figure out|realize)\b/g, ' _know '],
  [/\bhow come\b|\bwhat (makes|made|make)\b|\bfor what reason\b|\bwhat is (behind|the reason)\b/g, ' _why '], [/\bhow (many|much of)\b|\bwhat (number|share|percent|percentage|fraction|part) of\b|\bhow (high|big) is the (share|number)\b|\ba lot of\b/g, ' _count '], [/\bhow much\b/g, ' _much '], [/\bhow (long|quick|quickly|fast|soon)\b/g, ' _long '], [/\bhow often\b|\bhow (frequent|frequently|regular|regularly)\b/g, ' _often '],
  [/\bwhat (time|day|hour|month|season)\b|\bsince when\b/g, ' _when '], [/\bvoice ?mails?\b/g, 'voicemail'], [/\b(call|ring|phone)(s|ed|ing)? (\w+ )?back\b|\bcall-?backs?\b/g, 'callback'], [/\bfollow(s|ed|ing)?[- ]?ups?\b/g, 'followup'], [/\bno[- ]?shows?\b|\b(not|never) (show|turn)(s|ed)? up\b/g, 'noshow'], [/\bafter[- ]?hours\b|\bout of hours\b/g, 'evening'], [/\bon[- ]call\b/g, 'oncall'], [/\bpick(s|ed|ing)? up( the phone)?\b/g, 'answer phone'],
  [/\bspread ?sheets?\b/g, 'spreadsheet'], [/\bweb ?sites?\b|\bweb ?pages?\b/g, 'website'], [/\bword of mouth\b/g, 'referral'], [/\blast[- ]minute\b/g, 'sudden'], [/\b(call|calls|calling) the shots\b|\bfinal (say|word|call)\b|\bin charge\b|\bsign(s|ed|ing)? off\b|\bhas (a|the) say\b/g, ' decide '],
  [/\ba\.i\.|\bartificial intelligence\b|\bchat ?-?gpt\b|\bchat ?-?bots?\b|\bmachine learning\b/g, ' ai '], [/\bday[- ]to[- ]day\b|\bevery ?day\b/g, ' daily '], [/\bbring(ing|s)? (me|us|someone|somebody|anyone|a person|people|a consultant|an outsider|outside help) in\b|\bbrought (me|us|someone|somebody|a consultant|an outsider) in\b|\breach(ed)? out\b|\bask(ed|ing)? (me|us) (to come|in|here|for help)\b|\bcall(ed|ing)? (me|us) in\b/g, ' _hire_me '],
  [/\bworth (it|the money|the effort|doing|your while)\b|\bpaid? off\b|\b(it|this) (worked|works|went well|was a success)\b/g, ' success '], [/\bget(s|ting)? in the way\b|\bhold(s|ing)? (you|things|it|everything|everybody) (up|back)\b|\bslow(s|ing)? (you|things|it|everybody) down\b|\bin the way\b/g, ' slowdown '], [/\bat the moment\b|\bright now\b|\bthese days\b|\bcurrently\b|\btoday\b/g, ' now '],
];

/** Words that carry no subject. */
const SMALL = new Set(('a an the this that these those it its he him his she her hers they them their theirs i me my mine we us our ours you your yours one ones someone somebody anyone anybody everyone everybody people person folks guy guys '
  + 'is am are was were be been being do does did done doing have has had having can could will would shall should may might must '
  + 'and or but if so as than then too also of in on at to for from by with about into onto over under out up down off through between per around like without within '
  + 'not no yes yeah just really actually maybe perhaps please thanks thank hi hello hey ok okay well oh um uh right sure guess reckon think suppose say kind sort bit little lot lots very quite pretty much many more most some any every each all both other another else own same such only even still again ever always usually normally typically generally basically mostly often sometimes '
  + 'thing things stuff something anything everything nothing way ways how what which there here where get got give let go come put keep make take use see look be mean want need know bring happen seem become '
  + 'curious wonder wondering interested question ask asking hear talk mind quick quickly real good great nice fine big small new old couple few else exactly specific example instance idea around whole').split(/\s+/));

const IRREGULAR = Object.fromEntries('went go,gone go,got get,gotten get,told tell,sold sell,bought buy,lost lose,paid pay,made make,took take,taken take,came come,wrote write,written write,kept keep,left leave,thought think,began begin,begun begin,spent spend,ran run,broke break,broken break,fell fall,fallen fall,found find,heard hear,said say,saw see,seen see,sent send,forgot forget,forgotten forget,gave give,given give,held hold,knew know,known know,met meet,spoke speak,spoken speak,drove drive,driven drive,ate eat,built build,taught teach,caught catch,chose choose,chosen choose,grew grow,grown grow,won win,stood stand,understood understand,felt feel,dealt deal,meant mean,showed show,shown show,quitting quit,children child,men man,women woman,people person,better improve,worse worst,busier busy,busiest busy,families family,companies company,dies die,died die,lying lie,tied tie,worries worry,worried worry,tries try,tried try,copies copy,copied copy,replies reply,replied reply,bodies body,parties party,stories story,does do,goes go,buses bus,shelves shelf,halves half,knives knife,lives live,series series,business business,process process,address address,less less,miss miss,access access,stress stress,mess mess,guess guess,bus bus,gas gas,yes yes,always always,news news,sales sale,status status,plus plus,during during,morning morning,evening evening,thing thing,spring spring,string string,ring ring,bring bring,king king,need need,feed feed,bed bed,red red,speed speed,seed seed,fed feed,led lead,shed shed,hundred hundred,indeed indeed'.split(',').map((x) => x.split(' ')));
/** Cuts a word down to its stem. Short and rough: what counts is that both sides are cut in the same way. */
export function stem(word) {
  if (Object.hasOwn(IRREGULAR, word)) return IRREGULAR[word]; let w = word; if (w.length < 4) return w;
  w = w.replace(/'s?$/, '').replace(/(ss|sh|ch|x|z)es$/, '$1').replace(/ies$/, 'y').replace(/([^su])s$/, '$1'); if (Object.hasOwn(IRREGULAR, w)) return IRREGULAR[w];
  const cut = /^(.*[aeiouy].*?)(ing|ed)$/.exec(w); if (cut && cut[1].length > 2) { w = cut[1]; if (/([bdfgmnprt])\1$/.test(w)) w = w.slice(0, -1); else if (/(at|iz|bl|as|us|ul|ur|ag|ak|ut|iv|ov|uc|ic|rg|dg|nc|rs|in|or|ar|os|ir|id)$/.test(w) && !/(ain|ein|oin|our|eir|air|aid|oid|vis?it|mat|out|on|er|en|ear|oar|rain|join|ound|eat|oat|eak|oak)$/.test(w)) w += 'e'; else if (/[^aeiou]i$/.test(w)) w = w.slice(0, -1) + 'y'; }
  w = w.replace(/(..[^aeiou])ily$/, '$1y').replace(/(...)ly$/, '$1').replace(/(....)ments?$/, '$1').replace(/(...)ness$/, '$1').replace(/(...[^aeiou])er$/, '$1').replace(/([^aeiou])or$/, '$1').replace(/(...)ation$/, '$1ate').replace(/([^aeioul])e$/, '$1');
  return Object.hasOwn(IRREGULAR, w) ? IRREGULAR[w] : w;
}

/** Words that mean about the same in this kind of conversation. The first one names the group. */
const GROUPS = `customer client patient tenant guest resident member caller shopper buyer homeowner
annoy frustrate bother bug hate worst irritate headache gripe hassle painful pain tedious boring dread nuisance dislike
worry afraid fear scared scare concern nervous risk anxious
busy rush slammed hectic peak swamped crazy crunch
quiet slow dead calm slack
wrong mistake error problem trouble issue slip fail failure incorrect botch
improve fix solve change repair tackle
start begin open launch beginning
finish end complete close
software program tool app system computer application platform tech technology
spreadsheet excel sheet
text sms message
email mail inbox
phone telephone cell call ring dial
decide choose approve pick choice decision approval
away sick ill vacation holiday absent leave
success successful succeed win goal
rival compete competitor competition competitive
price charge rate fee expensive cheap
budget afford spend invest investment
wage salary paycheck earn
bill invoice
owe overdue unpaid outstanding
train teach learn onboard explain
hire recruit employ
staff team employee crew coworker colleague
boss owner manager supervisor
schedule calendar book appointment slot booking
quote estimate bid
deliver delivery ship shipment
review rating yelp star reputation
advertise marketing ad promotion promote campaign advertising
referral recommend refer
remind reminder confirm
regular loyal repeat returning
waste spoil toss trash leftover
stock inventory supply supplies material
manual handbook policy procedure document guideline rule
law legal regulation compliance lawyer
private privacy confidential sensitive hipaa
type enter copy retype handwrite
paper paperwork form clipboard notebook binder
report number figure stat statistic data record metric
money profit revenue margin cash finance financial
try attempt experiment
history background past originally story
family father mother dad mom daughter son wife husband
bakery bake baker
kitchen oven
truck van vehicle drive
visit house site
job task duty chore
role position responsible responsibility
wish dream hope ideal perfect
week weekly
day daily shift
month monthly
year annual yearly
morning early dawn
evening night late weekend
proud favorite love enjoy pleased
angry upset unhappy mad complain complaint furious dissatisfied
interrupt interruption distract
wait delay
cancel cancellation
replace takeover
lead inquiry prospect enquiry request
order purchase
answer reply respond response
ai bot robot automate automation
tire exhaust stress stressful overwhelm
experience expertise
sell sale
forget overlook
check verify inspect double-check
lunch noon break`.split('\n').map((l) => l.split(' '));
const GROUP = new Map(); for (const g of GROUPS) for (const w of g) { const s = stem(w); if (!GROUP.has(s)) GROUP.set(s, '~' + stem(g[0])); }

/** Boils a question down to its terms, with the weight that each has by nature. Names of colleagues count as one word. */
export function terms(text, names = []) {
  let t = ' ' + straight(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' '; for (const [re, to] of PHRASES) t = t.replace(re, to);
  const out = new Map(), add = (k, w) => { if ((out.get(k) ?? 0) < w) out.set(k, w); };
  for (const raw of t.match(/[a-z0-9_]+(?:'[a-z]+)?/g) ?? []) {
    if (raw[0] === '_') { add(raw, raw === '_tell' ? 0.15 : 0.8); continue; }
    if (names.includes(raw.replace(/'s$/, ''))) { add('@' + raw.replace(/'s$/, ''), 1); continue; }
    if (raw === 'who' || raw === 'whose') { add('_who', 0.8); continue; } if (raw === 'why') { add('_why', 0.8); continue; } if (raw === 'when') { add('_when', 0.4); continue; }
    if (SMALL.has(raw)) continue; const s = stem(raw); if (SMALL.has(s) || s.length < 2) continue; const g = GROUP.get(s);
    if (g) { add(s, 0.6); add(g, 0.8); } else add(s, 1);
  }
  return out;
}

const sentences = (text) => { const all = straight(text).split(/(?<=[.?!;])\s+|\n+/).map((s) => s.trim()).filter(Boolean); return all.length > 1 ? [text, ...all] : [text]; };
const plain = (s) => straight(s).toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** One letter wrong, missing, too many, or two swapped. */
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; if (i === a.length && i === b.length) return true;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
/** The terms, and on top of them every word as it stands and every pair of neighbors, which say something about the order. */
const spread = (text, names) => { const m = terms(text, names), w = plain(text).split(' ').filter(Boolean); w.forEach((x, i) => { if (!m.has(x)) m.set('=' + x, 0.2); if (i) m.set(w[i - 1] + ' ' + x, 0.4); }); return m; };

const EVERYDAY = new Map(ORDINARY.map((e) => [e.id, e.like])), patterns = new Map(), prepared = new Map();
/** The everyday questions are the same for everybody, so they are prepared only once. Unless a word in them is somebody's name. */
const everyday = (q, names) => { if (!prepared.has(q)) prepared.set(q, { plain: plain(q), m: spread(q, []) }); const x = prepared.get(q); return names.some((name) => x.m.has(name) || x.m.has('=' + name)) ? { plain: x.plain, m: spread(q, names) } : x; };
const pattern = (source) => { if (!patterns.has(source)) patterns.set(source, new RegExp(source, 'i')); return patterns.get(source); };

/** What speaks for a fact, in this order, and how much it counts. */
export const SIGNALS = ['the closest example', 'the second closest', 'the five closest', 'words of the answer', 'patterns', 'any pattern', 'subjects', 'share of the subjects', 'small talk', 'a pattern was needed', 'word for word', 'typical words'];
export const WEIGHTS = [4, 1.9, 1.4, 0.6, 1.5, 1.4, 1.1, 0.1, -0.2, -0.7, 6, 0.85];
/** How many examples it takes before a missing word speaks against a group. */
const SMOOTH = 8;
/** A word that no example has says little about how far away a question is. But a question full of them is probably about something else. */
const UNKNOWN = 0.3, STRANGE = 4;

const listeners = new WeakMap();
/** The ears of a client's people. Prepared once, because there are thousands of examples. */
export function listener(client) {
  if (listeners.has(client)) return listeners.get(client);
  const first = (p) => p.name.toLowerCase().split(' ')[0], names = client.people.map(first), others = new Map(client.people.map((p) => [p.id, names.filter((x) => x !== first(p))]));
  const df = new Map(), said = new Map(), ex = new Map(), index = new Map(); let n = 0, examples = 0;
  const count = (where, keys) => { for (const k of keys) where.set(k, (where.get(k) ?? 0) + 1); };
  for (const p of client.people) index.set(p.id, p.facts.map((fact) => {
    const own = others.get(p.id), like = [...(fact.like ?? []).map((q, i) => ({ key: `${fact.id}/${i}`, plain: plain(q), m: spread(q, own) })), ...(fact.every ?? []).flatMap((e) => (EVERYDAY.get(e) ?? []).map((q) => ({ key: e, ...everyday(q, own) })))], answer = terms(`${fact.say ?? ''} ${fact.note ?? ''}`);
    // The examples in groups, one of the fact's own and one per everyday subject: how many of them have each word.
    const groups = new Map(); for (const x of like) { const g = x.key.split('/')[0]; if (!groups.has(g)) groups.set(g, { n: 0, has: new Map() }); const group = groups.get(g); group.n++; count(group.has, x.m.keys()); count(ex, x.m.keys()); examples++; }
    n++; count(df, new Set(like.flatMap((x) => [...x.m.keys()]))); count(said, answer.keys()); return { fact, like, answer, groups: [...groups.values()] };
  }));
  const rare = (where, k) => Math.log(1 + n / (0.5 + (where.get(k) ?? 0))), words = [...df.keys()].filter((k) => /^[a-z]{5,}$/.test(k));
  const measured = (m) => { let sum = 0; const v = new Map(); for (const [k, w] of m) { const x = w * rare(df, k) * (df.has(k) ? 1 : UNKNOWN); v.set(k, x); sum += x * x; } return { v, size: Math.sqrt(sum) }; };
  // For each person: which examples a word occurs in. A question then only looks at the words that it has.
  const places = new Map(); for (const [id, facts] of index) { const at = new Map(); let i = 0; for (const f of facts) { f.from = i; for (const x of f.like) { const { v, size } = measured(x.m); delete x.m; for (const [k, y] of v) { if (!at.has(k)) at.set(k, []); at.get(k).push(i, y / size); } i++; } } places.set(id, { at, n: i }); }
  /** Typing errors are put right where only one word can be meant. */
  const heard = (q, own) => { const m = spread(q, own); for (const [k, w] of [...m]) if (/^[a-z]{5,}$/.test(k) && !df.has(k)) { const fit = words.filter((x) => near(k, x)); if (fit.length === 1) { m.delete(k); m.set(fit[0], w); const g = GROUP.get(fit[0]); if (g) m.set(g, w * 0.8); } } return { ...measured(m), m, plain: plain(q) }; };
  /** How close a question is to each example of a person, from 0 to 1. */
  const alike = (q, { at, n }) => { const s = new Float64Array(n); if (q.size) for (const [k, x] of q.v) { const list = at.get(k); if (list) for (let i = 0; i < list.length; i += 2) s[list[i]] += x * list[i + 1] / q.size; } return s; };
  /** How typical the words of a question are for a group of examples, compared with all the examples there are. Above 0: more than usual. */
  const typical = (words, group) => { let sum = 0, all = 0; for (const [k, w] of words) { const p = ex.get(k) / examples; sum += w * Math.log((group.has.get(k) ?? 0) / (group.n + SMOOTH) / p + SMOOTH / (group.n + SMOOTH)); all += w; } return all ? sum / Math.sqrt(all) : 0; };
  /** Which part of a question's content, from 0 to 1, is made of words that no example has. Small words, pairs and names do not count. */
  const unheard = (words) => { let some = 0, all = 0; for (const [k, w] of words) if (!/^[=@]| /.test(k)) { all += w; if (!df.has(k)) some += w; } return all ? some / all : 0; };
  /** What speaks for each fact of a person. without: leave one example out, to find out how much depends on it. */
  const signals = (personId, text, without) => {
    const own = others.get(personId), asked = sentences(text).map((s) => { const q = heard(s, own); return { ...q, near: alike(q, places.get(personId)) }; }), { topics } = read(text), line = straight(text), content = [...terms(text, own)], strange = unheard(asked[0].m), all = content.reduce((s, [k, w]) => s + w * rare(said, k), 0), words = asked.map((q) => [...q.m].filter(([k]) => ex.has(k)));
    return index.get(personId).map(({ fact, like, answer, from, groups }) => {
      let best = [0, 0, 0], same = 0;
      for (const q of asked) {
        const five = [0, 0, 0, 0, 0]; like.forEach((x, i) => { if (without && (x.key === without || x.plain === q.plain)) return; if (x.plain === q.plain) same = 1; const s = x.plain === q.plain ? 1 : q.near[from + i]; if (s > five[4]) { let k = 4; while (k && five[k - 1] < s) { five[k] = five[k - 1]; k--; } five[k] = s; } });
        if (five[0] > best[0]) best = [five[0], five[1], five.reduce((a, b) => a + b, 0) / 5];
      }
      const hits = (fact.ask ?? []).filter((a) => pattern(a).test(line)).length, shared = (fact.topics ?? []).filter((t) => topics.includes(t)).length, over = content.reduce((s, [k, w]) => s + (answer.has(k) ? w * rare(said, k) : 0), 0);
      return { fact, strange, x: [...best, all ? over / all : 0, Math.min(3, hits), hits ? 1 : 0, Math.min(3, shared), topics.length ? shared / topics.length : 0, fact.optional && !fact.ask ? 1 : 0, fact.strict && !hits ? 1 : 0, same, Math.max(0, ...words.map((w) => Math.max(0, ...groups.map((g) => typical(w, g)))))] };
    });
  };
  const known = new Map();
  /** The facts of a person that could answer this, best first: [{ fact, score }]. Below about 5 it is a guess. */
  const rank = (personId, text) => { const key = personId + '\n' + text; if (!known.has(key)) { if (known.size > 2000) known.clear(); known.set(key, signals(personId, text).map(({ fact, strange, x }) => ({ fact, score: x.reduce((s, v, i) => s + v * WEIGHTS[i], -STRANGE * strange) })).sort((a, b) => b.score - a.score)); } return known.get(key); };
  const ears = { signals, rank }; listeners.set(client, ears); return ears;
}
