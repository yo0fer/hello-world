// Turns finished work into things to show other people: a case study, a proposal, a description of how it works, slides.
//
// Everything here is plain data (a list of blocks), so the page, the download and the tests all read the same words.
// Practice and real work are told apart in the data itself, never only by how a page happens to look.
import { mechanism, ESTIMATES, inWords, sourceOf } from './findings.js';
import { solution, returns, SAFEGUARDS, APPROVAL, offerLine } from './proposal.js';
import { incidentsFor, observed, truth, METHODS, CAVEATS, WEEKS } from './pilot.js';
import { personOf } from './engagement.js';
import { figure } from './explore.js';
import { money, about, pct, plural, list, sum } from './format.js';
import { niceDate, niceTime, diffDays } from './dates.js';

export const H = (text, n = 2) => ({ t: 'h', n, text }), P = (text) => ({ t: 'p', text }), L = (items, ordered = false) => ({ t: 'list', items: items.filter(Boolean), ordered });
export const F = (rows) => ({ t: 'facts', rows: rows.filter((r) => r && r[1] != null && r[1] !== '') }), T = (head, rows, num = []) => ({ t: 'table', head, rows, num });
export const B = (rows, type = 'number', title = '') => ({ t: 'bars', rows, type, title }), Q = (text, by = '') => ({ t: 'quote', text, by }), C = (source) => ({ t: 'code', source }), D = (spec) => ({ t: 'diagram', spec });
export const NOTE = (kind, text) => ({ t: 'note', kind, text }); // kind: sim, claimed, confirmed

const DID = {
  'unanswered-demand': 'stopped losing people who got in touch', 'slow-quotes': 'got its prices out in time', 'weak-follow-up': 'went back to customers who had not decided', 'too-few-leads': 'found more customers',
  'wrong-audience': 'stopped paying for customers it already had', 'reputation-leak': 'repaired its name', underpricing: 'began to charge what the work was worth', 'inaccurate-quotes': 'stopped losing money on wrong prices',
  'no-shows': 'filled its empty appointments', 'idle-capacity': 'put idle hours to work', understaffed: 'got through all of its work', rework: 'stopped doing work twice', 'low-performance': 'evened out its results',
  overproduction: 'made what it could sell', 'order-errors': 'got its orders right', 'late-billing': 'got its invoices out', 'slow-collections': 'got paid sooner', 'cost-creep': 'caught a creeping cost',
  'knowledge-bottleneck': 'got its answers out of one person’s head', 'service-overload': 'took routine questions off its staff', 'duplicate-entry': 'stopped typing everything twice', 'document-chasing': 'stopped chasing papers',
  'reporting-gap': 'could see its own numbers', 'silent-churn': 'won back customers who had drifted away',
};
const per = (n) => `${money(n)} a month`, months = (n) => (!Number.isFinite(n) ? 'Never, at this rate' : n < 1 ? 'Less than a month' : plural(Math.ceil(n), 'month')), low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const quoted = (s) => '“' + String(s).trim().replace(/^[“"]|[”"]$/g, '') + '”';

/** What every document needs to know about one simulated project. */
export function gather({ client, world, eng, project }) {
  const a = project.agreed ?? null, p = a ?? project.rounds?.at(-1)?.offer ?? project.proposal, f = eng.findings.find((x) => x.id === p.finding) ?? null, sol = solution(p.solution) ?? null;
  const weeks = (project.pilot?.weeks ?? []).filter(Boolean), t = weeks.length ? truth(project) : null, report = project.report?.judged ? project.report : null, owner = personOf(client, client.negotiation.owner);
  const stage = a ? (!weeks.length ? 'building' : weeks.length < WEEKS ? 'running' : report ? 'done' : 'measuring') : project.closed ? 'refused' : 'proposed', cause = f && mechanism(f.mechanism);
  const good = t && t.monthly > a.monthly, title = stage === 'refused' ? `The offer ${client.name} turned down` : stage === 'done' && good ? `How ${client.name} ${DID[f?.mechanism] ?? 'fixed something that cost it money'}` : stage === 'done' ? `What did not pay off at ${client.name}` : client.name;
  return { client, world, eng, project, a, p, f, sol, weeks, t, report, owner, stage, cause, title, build: sol?.build ? project.build : null };
}

/** How the learner reached a monthly figure, one step per line. */
export function working(f) {
  const e = f && ESTIMATES.find((x) => x.id === f.kind); if (!e || !f.monthly || !f.steps?.length) return [];
  return e.parts.map(([label, , factor], i) => { const v = parseFloat(f.steps[i]), type = /dollars/.test(label) ? 'money' : /percent/.test(label) ? 'percent' : 'number'; return [label.replace(/\s*\((dollars|percent)\)/, ''), Number.isFinite(v) ? figure(type, type === 'percent' ? v / 100 : v) : 'not known', factor]; });
}
const plain = (t) => t.replace(/\.$/, '');
const evidence = ({ client, eng, f }) => (f?.pins ?? []).map((id) => eng.pins.find((x) => x.id === id)).filter(Boolean).map((x) => {
  const who = x.person ? personOf(client, x.person) : null;
  if (who) return `**${who.name}** (${low(who.role)}): ${x.title}`;
  if (x.kind === 'saw') return `**What I saw:** ${x.title}`;
  return `**Records:** ${inWords(x) === x.title ? x.title : `${plain(inWords(x))}. Counted as: ${x.title}`}`;
});
/** For the client's eyes: what the records show and what could be seen. Who said what about whom stays in the notes. */
const shown = ({ world, eng, f }) => { const all = (f?.pins ?? []).map((id) => eng.pins.find((x) => x.id === id)).filter(Boolean), hard = all.filter((x) => !x.person || x.kind === 'saw').sort((a, b) => !!b.spec - !!a.spec); return hard.map((x) => (x.kind === 'saw' ? `Seen at work: ${x.title}` : inWords(x) === x.title ? x.title : `${plain(inWords(x))} (${sourceOf(world, x)}).`)); };
const terms = (p) => [['To set up', money(p.price) + (p.split ? ', half now and half after the pilot' : '')], ['Each month', money(p.monthly)]];

/** The numbers side by side: what was promised, what was reported, what the simulator counted. */
export function returnsTable({ a, f, t, report }) {
  if (!a || !f) return null;
  const col = (monthly) => { const r = returns({ ...a, capture: 1 }, { monthly }); return [per(monthly), per(a.monthly), per(r.net), months(r.payback), money(r.year)]; };
  const cols = [['Offered', col(returns(a, f).benefit)], report ? ['I reported', col(+report.monthly || 0)] : null, t ? ['Counted by the simulator', col(Math.round(t.monthly))] : null].filter(Boolean);
  return T(['', ...cols.map((c) => c[0])], ['Extra profit', 'What they pay', 'What is left', 'Paid back after', 'First year, after all costs'].map((label, i) => [label, ...cols.map((c) => c[1][i])]), cols.map((_, i) => i + 1));
}
/** Before and with the change, for everything the client’s systems counted. */
export function beforeAfter(project) {
  const rows = observed(project).rows.filter((r) => r.before != null && r.weeks.length);
  return rows.map((r) => { const after = r.type === 'percent' && r.of ? r.n / r.of : sum(r.weeks) / r.weeks.length; return { label: r.label, type: r.type ?? 'number', before: r.before, after, change: r.before ? (after - r.before) / Math.abs(r.before) : null }; });
}
const beforeTable = (rows) => T(['Each week', 'Before', 'With the change', 'Difference'], rows.map((r) => [r.label, figure(r.type, r.before), figure(r.type, r.after), r.change == null ? '' : r.type === 'percent' ? `${r.after >= r.before ? '+' : '−'}${Math.abs((r.after - r.before) * 100).toFixed(0)} points` : `${r.change >= 0 ? '+' : '−'}${pct(Math.abs(r.change))}`]), [1, 2, 3]);

const groupTable = (groups, unit) => T(['Group', `Number of ${unit || 'cases'}`, 'Came through', 'Share'], groups.map((g) => [g.name, String(g.n), String(g.booked), pct(g.booked / g.n)]), [1, 2, 3]);

/** Which of the client’s systems a program touches. Read from the program, so the drawing cannot claim what the code does not do. */
const TOUCHES = {
  services: ['Price list', 'r', 'approved prices'], policy: ['Approved answers', 'r', 'agreed wording'], customer: ['Customer list', 'r', 'who is writing'], client: ['Customer list', 'r', 'language and wishes'], account: ['Customer list', 'r', 'their usual order'], customers: ['Customer list', 'r', 'dates and permissions'],
  open_slots: ['Calendar', 'r', 'free times'], book: ['Calendar', 'w', 'books a visit'], appointments: ['Calendar', 'r', 'who is booked'], confirm: ['Calendar', 'w', 'confirms a visit'], cancel: ['Calendar', 'w', 'frees a time'], openings: ['Calendar', 'r', 'cancelled times'], waitlist: ['Waiting list', 'r', 'who wants to come sooner'],
  messages: ['Messages', 'r', 'what people answered'], reply: ['Messages', 'w', 'answers'], send_text: ['Messages', 'w', 'sends a text'], send: ['Messages', 'w', 'writes to a customer'], offer: ['Messages', 'w', 'offers a free time'], send_reminder: ['Email', 'w', 'polite reminders'], opt_out: ['Do-not-contact list', 'w', 'respects “stop”'], close: ['Message log', 'w', 'files without answering'],
  rules: ['House rules', 'r', 'what the owner allows'], finished_jobs: ['Job records', 'r', 'finished, not billed'], send_invoice: ['Invoicing', 'w', 'sends invoices'], overdue: ['Invoicing', 'r', 'what is overdue'],
  kinds: ['Price book', 'r', 'kinds of work'], recipe: ['Price book', 'r', 'how to measure up'], price_book: ['Price book', 'r', 'material prices'], save_draft: ['Quote drafts', 'w', 'leaves a draft'],
  catalog: ['Catalog', 'r', 'what can be ordered'], save_order: ['Order book', 'w', 'enters the order'], products: ['Sales records', 'r', 'prices and costs'], history: ['Sales records', 'r', 'what sold'], results: ['Sales records', 'r', 'who has bought since'],
  calendar: ['Local events', 'r', 'what is on nearby'], weather: ['Weather service', 'r', 'the forecast'], capacity: ['Production sheet', 'r', 'how much can be made'], current_sheet: ['Production sheet', 'r', 'today’s plan'], save_plan: ['Production sheet', 'w', 'what to make'],
  documents: ['Shared folder', 'r', 'what is current'], search: ['Shared folder', 'r', 'the right passage'], document: ['Shared folder', 'r', 'the full text'], flag: ['Shared folder', 'w', 'marks old files'], hold_out: ['Comparison group', 'w', 'leaves some people alone'],
};
const HANDS = ['escalate', 'hand_to', 'hand_to_staff', 'ask_expert'], THINKS = { classify: 'sorts what comes in', extract: 'pulls out the details', write: 'puts it into words', answer: 'answers from the documents', ask: 'thinks a question through' };
const STARTS = { intake: 'A call nobody answers, a text or a web form', collections: 'Every morning', reminders: 'Every morning', quotes: 'A request for a price', orders: 'An order by text or email', forecast: 'Every evening, for the day after', knowledge: 'A question from somebody on the team', outreach: 'Once a week' };
/** Python without its comments and strings, for looking at what it does. */
const bare = (source) => String(source ?? '').replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, '""').replace(/#.*$/gm, '');

export function architecture(surface, source, { reference = [], approval = '' } = {}) {
  const code = bare(source), called = new Set([...code.matchAll(/\bshop\.(\w+)/g)].map((m) => m[1])), minds = new Set([...code.matchAll(/\bai\.(\w+)/g)].map((m) => m[1])), systems = new Map();
  for (const name of called) { const [system, way, what] = TOUCHES[name] ?? []; if (!system) continue; const s = systems.get(system) ?? { name: system, reads: [], writes: [] }; s[way === 'r' ? 'reads' : 'writes'].push(what); systems.set(system, s); }
  const names = new Map(reference.filter((m) => HANDS.some((h) => m.signature.includes('.' + h + '('))).flatMap((m) => [...m.doc.matchAll(/"(\w+)" \(([^)]+)\)/g)].map((x) => [x[1], x[2]])));
  const people = [...new Set([...code.matchAll(/\b(?:escalate|hand_to)\W{1,14}["'](\w+)["']/g)].map((m) => names.get(m[1])).filter(Boolean))], hands = HANDS.some((h) => called.has(h));
  const expert = reference.find((m) => m.signature.includes('.ask_expert('))?.doc.match(/Pass the question to ([^.]+)\./)?.[1];
  return {
    start: STARTS[surface] ?? 'Something happens', steps: [minds.size ? 'Reads, then checks what the AI said' : 'Follows fixed rules', /except\s+ShopError|patiently/.test(code) ? 'Tries again when a system fails' : null, /\bkey\s*=/.test(code) ? 'Cannot do the same thing twice' : null, approval === 'always' ? 'Waits for approval every time' : approval === 'risky' ? 'Holds unusual cases for a person' : null, 'Keeps a record of every step'].filter(Boolean),
    ai: [...minds].map((m) => THINKS[m]).filter(Boolean), systems: [...systems.values()].sort((x, y) => x.writes.length - y.writes.length), people: people.length ? people : hands ? [called.has('ask_expert') && expert ? expert : 'The team'] : [],
  };
}

const plainTime = (s) => s.replace(/\b(\d{4}-\d\d-\d\d)[T ](\d\d):(\d\d)(?::\d\d)?\b/g, (_, d, hh, mm) => `${niceDate(d)} at ${niceTime(`${hh}:${mm}`)}`).replace(/\b\d{4}-\d\d-\d\d\b/g, (d) => niceDate(d));
const brief = (v, n = 240) => { const s = typeof v === 'string' ? plainTime(/^[a-z]+(_[a-z]+)+$/.test(v) ? v.replace(/_/g, ' ') : v) : v == null ? '' : Array.isArray(v) ? v.map((x) => brief(x, 70)).join('; ') : typeof v === 'object' ? Object.entries(v).filter(([k, x]) => x != null && x !== '' && k !== 'key' && !/(^|_)id$/.test(k)).map(([k, x]) => `${k.replace(/_/g, ' ')} ${brief(x, 90)}`).join(', ') : String(v); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
/** Up to three runs worth showing to somebody else. Something different happened in each of them. */
export function pickSamples(cases, most = 3) {
  const seen = new Set(), out = [];
  for (const x of cases) {
    if (out.length >= most) break; if (x.ok === false || x.error || !x.trace?.length) continue;
    const fine = x.trace.filter((t) => !t.error), acts = fine.filter((t) => t.t === 'shop' && (HANDS.includes(t.name) || TOUCHES[t.name]?.[1] === 'w')), shape = [...new Set(acts.map((t) => t.name))].sort().join(' ');
    if (!acts.length || seen.has(shape)) continue; seen.add(shape);
    const came = typeof x.input === 'string' ? '' : x.input?.text, minds = fine.filter((t) => t.t === 'ai' && t.output != null), looked = [...new Set(fine.filter((t) => t.t === 'shop' && TOUCHES[t.name]?.[1] === 'r').map((t) => TOUCHES[t.name][0]))], steps = [{ label: 'What comes in', text: came ? quoted(brief(came, 400)) : typeof x.input === 'string' ? `The list for ${niceDate(x.input)}` : brief(x.input) }];
    for (const kind of new Set(minds.map((t) => t.kind))) { const all = minds.filter((t) => t.kind === kind), t = all[0], text = brief(kind === 'answer' ? t.output?.answer ?? 'no answer in the documents' : t.output); steps.push({ label: { classify: 'The AI sorts it', extract: 'The AI pulls out', write: 'The AI writes', answer: 'The AI answers' }[kind] ?? 'The AI', text: all.length > 1 && !came ? `${all.length} times. For example ${quoted(brief(t.input?.text ?? '', 90))}: ${text}` : text }); }
    if (looked.length) steps.push({ label: 'It looks up', text: list(looked) });
    for (const name of new Set(acts.map((t) => t.name))) { const all = acts.filter((t) => t.name === name), t = all[0], said = t.args?.text ?? t.args?.message, rest = Object.fromEntries(Object.entries(t.args ?? {}).filter(([k]) => !['text', 'message'].includes(k))); steps.push({ label: HANDS.includes(name) ? 'It asks a person' : TOUCHES[name][0], text: `${all.length > 1 ? `${all.length} times. For example ` : ''}${said ? quoted(brief(said, 420)) : brief(rest) || TOUCHES[name][2]}` }); }
    out.push({ title: { reply: 'It answers', book: 'It books a visit', escalate: 'It calls a person', save_draft: 'It prepares a draft', save_order: 'It enters an order', save_plan: 'It makes a plan', send_invoice: 'It sends invoices', send_text: 'It reminds people', ask_expert: 'It asks the expert', send: 'It writes to customers', opt_out: 'It respects “stop”', close: 'It files what needs no answer', cancel: 'It frees a time' }[['book', 'escalate', 'hand_to', 'ask_expert', 'save_draft', 'save_order', 'save_plan', 'opt_out', 'send_invoice', 'send_text', 'send', 'cancel', 'close', 'reply'].find((k) => shape.split(' ').includes(k))] ?? 'An ordinary case', steps: steps.slice(0, 9) });
  }
  return out;
}

const banner = ({ client, build, weeks }) => NOTE('sim', `**Practice.** ${client.name} is an invented business. Its people, customers and money are invented too.${build?.accepted ? ` The program is real: it was tested${weeks.length ? `, and ran for ${plural(weeks.length, 'simulated week')} against copies of the systems such a business uses` : ' against copies of the systems such a business uses'}.` : ''}`);

/** The whole story of one engagement, for somebody who was not there. */
export function caseStudy(ctx, { drawing = null } = {}) {
  const g = gather(ctx), { client, eng, project, a, p, f, sol, weeks, t, report, owner, stage, cause, build } = g, first = owner.name.split(' ')[0], out = [banner(g)];
  const asked = Object.values(eng.people).reduce((n, x) => n + x.asked, 0), met = Object.values(eng.people).filter((x) => x.asked).length;
  out.push(F([['Business', client.industry], ['Where', client.place], ['Size', client.brief.people], ['My time', `${(eng.minutes / 60).toFixed(0)} hours over ${plural(eng.day + 1, 'day')}`], stage === 'done' ? ['Worth, as counted by the simulator', per(Math.round(t.monthly))] : null, stage === 'done' ? ['Paid back after', months(returns({ ...a, capture: 1 }, { monthly: t.monthly }).payback)] : null]));
  out.push(H('What they asked for'), P(client.brief.about), Q(client.brief.ask.split('\n').filter((l) => l.trim()).slice(0, 3).join(' '), `${owner.name === personOf(client, client.brief.from)?.name ? owner.name : personOf(client, client.brief.from)?.name}, ${low(personOf(client, client.brief.from)?.role ?? owner.role)}`));
  out.push(H('What I found'), P(`I asked ${plural(asked, 'question')} of ${plural(met, 'person', 'people')}${eng.shadowed.length ? `, watched the work ${eng.shadowed.length === 1 ? 'once' : `${eng.shadowed.length} times`}` : ''}, and went through their records.`));
  if (f) {
    out.push(P(`**${cause.name}.** ${f.words || cause.explain}`)); const e = evidence(g); if (e.length) out.push(H('How I know', 3), L(e));
    const w = working(f); if (w.length) out.push(H('What it costs them', 3), T(['Step', 'My figure'], [...w.map(([label, v]) => [label, v]), ['**Lost profit a month**', `**${money(f.monthly)}**`]], [1]));
  } else out.push(P('I had not written down a finding when this was recorded.'));
  const others = eng.findings.filter((x) => x !== f && x.mechanism); if (others.length) out.push(P(`I also wrote down: ${list(others.map((x) => low(mechanism(x.mechanism).name)))}. ${stage === 'done' ? 'Those are for another time.' : ''}`.trim()));
  if (sol) {
    out.push(H('What I suggested'), P(`**${sol.name}.** ${sol.about}`), F([...terms(p), ['I expected to win back', `${pct(p.capture)} of the loss`], ['How we would know', p.metric]]));
    const rounds = project.rounds ?? []; if (rounds.length > 1 || stage === 'refused') out.push(H(`What ${first} said`, 3), L(rounds.flatMap((r) => r.lines.map((x) => `Round ${r.round}, **${personOf(client, x.by)?.name.split(' ')[0] ?? first}**: ${quoted(x.text)}`)).slice(0, 10)));
    if (rounds.length > 1 && a) { const was = rounds[0].offer, now = a, moved = [was.price !== now.price ? `the price went from ${money(was.price)} to ${money(now.price)}` : null, was.monthly !== now.monthly ? `the monthly cost from ${money(was.monthly)} to ${money(now.monthly)}` : null, was.capture !== now.capture ? `my promise from ${pct(was.capture)} to ${pct(now.capture)}` : null, was.approval !== now.approval && now.approval ? `we settled that ${low(APPROVAL.find((x) => x.id === now.approval).name)}` : null, now.safeguards.length > was.safeguards.length ? `I added ${plural(now.safeguards.length - was.safeguards.length, 'protection')} for customers` : null].filter(Boolean); if (moved.length) out.push(P(`Between the first offer and the handshake, ${list(moved)}.`)); }
    if (stage === 'refused') out.push(P(`${first} said no after ${plural(rounds.length, 'round')}. That is part of the job, and it goes in the record like everything else.`));
  }
  if (a) {
    if (build && drawing) out.push(H('How it works'), D(drawing), P(build.accepted ? `It passed its acceptance test with ${build.accepted.score} of 100, on cases it had never seen.` : 'It is still being built. It has not passed its acceptance test yet.'));
    if (a.safeguards.length) out.push(H('How customers are protected', 3), L([...(a.approval ? [APPROVAL.find((x) => x.id === a.approval).name] : []), ...a.safeguards.map((s) => SAFEGUARDS.find((x) => x.id === s).name)]));
  }
  if (weeks.length) {
    const events = incidentsFor(client, a); out.push(H(weeks.length < WEEKS ? `The first ${plural(weeks.length, 'week')}` : 'Four weeks live'));
    out.push(L(weeks.map((w, i) => { const e = events[i], c = e?.choices.find((x) => x.id === project.pilot.choices[i]); return `**Week ${i + 1}${e ? `: ${e.title}` : ''}.** ${c ? `I chose: ${low(c.text).replace(/\.?$/, '.')} ` : ''}${w.harms.length ? `${plural(w.harms.length, 'mistake')} reached somebody: ${low(w.harms[0].text).replace(/\.?$/, '.')}` : 'Nothing went wrong for a customer.'}`; })));
    const rows = beforeAfter(project); if (rows.length) out.push(H('Before and after', 3), beforeTable(rows));
    const o = observed(project), groups = o.groups.filter((x) => x.n); if (groups.length > 1) out.push(H('Compared with people who did not get it', 3), groupTable(groups, o.unit));
  }
  if (report) {
    const m = METHODS.find((x) => x.id === report.method), c = (report.caveats ?? []).map((id) => CAVEATS.find((x) => x.id === id)?.name).filter(Boolean);
    out.push(H('What it was worth'), returnsTable(g), P(`I told ${first} it was worth ${per(+report.monthly)}${+report.low && +report.high ? `, somewhere between ${money(+report.low)} and ${money(+report.high)}` : ''}. ${m ? `How I knew: ${low(m.name).replace(/^i /, 'I ')}.` : ''}`), c.length ? H('What to be careful about', 3) : null, c.length ? L(c) : null, t.once > 100 ? P(`On top of that, about ${about(t.once)} of old money came in once. It will not repeat, so it is not in the monthly figure.`) : null, P('The simulator ran the same customers twice, with my work and without it. Nobody can do that with a real business, so a real result needs a comparison group or a careful before and after.'));
    if (report.words) out.push(H(`What I wrote to ${first}`, 3), Q(report.words));
    if (report.reference?.text) out.push(Q(report.reference.text, `${report.reference.by}, ${low(report.reference.role)}. A simulated reference`));
  }
  if (project.reflection) out.push(H('What I would do differently'), P(project.reflection));
  return { title: g.title, kind: 'sim', stage, blocks: out.filter(Boolean) };
}

/** The offer as the owner would get it: one or two pages, no jargon. */
export function proposalDocument(ctx, { by = '', date = '' } = {}) {
  const g = gather(ctx), { client, p, f, sol, owner, cause } = g, r = f ? returns(p, f) : null, first = owner.name.split(' ')[0], champion = p.champion ? personOf(client, p.champion) : null, out = [banner(g)];
  if (!sol || !f) return { title: `Proposal for ${client.name}`, kind: 'sim', blocks: [...out, P('There is no proposal yet.')] };
  out.push(F([['For', `${owner.name}, ${client.name}`], ['From', by || 'Your name'], ['Date', date ? niceDate(date) : '']]));
  if (p.message) out.push(P(p.message));
  out.push(H('What is happening'), P(f.words || cause.explain), shown(g).length ? L(shown(g).slice(0, 4)) : null, H('What it costs you'), T(['Step', 'Figure'], [...working(f).map(([label, v]) => [label, v]), ['**Lost profit a month**', `**about ${about(f.monthly)}**`]], [1]), P('These are estimates from your own records. If a step looks wrong to you, tell me and we will change it together.'));
  out.push(H('What I suggest'), P(`**${sol.name}.** ${sol.about}`), p.approval ? P(`${APPROVAL.find((x) => x.id === p.approval).name}.`) : null, champion ? P(`${champion.name} will look after it on your side${p.training ? `, with ${plural(p.training, 'hour')} of training from me` : ''}.`) : null);
  if (p.safeguards.length) out.push(H('How your customers are protected'), L(p.safeguards.map((s) => SAFEGUARDS.find((y) => y.id === s).promise)));
  out.push(H('What it takes and what you get'), T(['', ''], [...terms(p), ['Ready to try after', plural(Math.ceil((g.a ?? { days: sol.days }).days ?? sol.days), 'working day')], ['Extra profit I expect', `about ${about(r.benefit)} a month`], ['Paid back after', months(r.payback)]], [1]));
  out.push(H('How you will know'), P(`${p.metric ? p.metric.replace(/\.?$/, '.') : 'We agree on one number before we start.'} We write down where it stands today, and look again after four weeks. If it has not moved, we fix it or switch it off.`));
  if (p.exit) out.push(P('You can stop at any time. Your data stays yours, and I hand over everything I built.'));
  out.push(H('If you want to go ahead'), P(`Tell me yes, ${first}, and I will start with one week of quiet testing. Nothing reaches a customer before you have seen it work.`), T(['Name', 'Date'], [['\u00a0', '\u00a0'], ['\u00a0', '\u00a0']]));
  return { title: `Proposal for ${client.name}`, kind: 'sim', blocks: out.filter(Boolean) };
}

const WATCH = {
  intake: ['Read ten conversations. Would you have answered the same way?', 'Look at everything it passed to a person. Was somebody quick enough?', 'Check that nobody who wrote “stop” got another message.'], collections: ['Open three invoices it sent and compare them with the job notes.', 'Read the reminders. Are they still polite after the third one?', 'Look at the list it left for a person.'],
  reminders: ['Compare yesterday’s texts with yesterday’s bookings.', 'Look at every cancelled time. Was it offered to somebody?', 'Check that nobody who opted out got a text.'], quotes: ['Pick two drafts and work them out by hand.', 'Look at quotes that needed approval. Did they wait?', 'Update the price book when a supplier changes a price.'],
  orders: ['Compare five orders with the messages they came from.', 'Look at the questions it asked. Were they needed?', 'Add new names people use for products to the catalog.'], forecast: ['Compare what it suggested with what sold.', 'Note the days when somebody overruled it, and why.', 'Tell it about events it could not know.'],
  knowledge: ['Read the questions it could not answer. Write those pages first.', 'Open the source of three answers. Do they match?', 'Remove or mark documents that are out of date.'], outreach: ['Compare people who got a message with people who did not.', 'Count the replies that say stop.', 'Check that the offers cost what you allowed.'],
  routine: ['Ask somebody to show you the last time they did it. Showing tells you more than asking whether they do.', 'Count how often it was skipped, and ask why. There is usually a good reason.', 'Take out one step that nobody needs.'], feature: ['Check that the setting is still on. Updates sometimes change it.', 'Compare five results with how they would have been done by hand.', 'Ask whether anybody still does it the old way as well.'],
  hire: ['Ask the new person what was unclear this week, and write the answer where the next one will find it.', 'Look at the number you agreed to count, not at how busy everybody seems.', 'Talk alone for ten minutes. People who are unhappy leave without a word.'], ads: ['Count new customers who came because of it, not clicks.', 'Check that you could serve everybody who came.', 'Stop what has brought nobody for two weeks.'],
};
/** What to do when a change without software stops working. */
const SLIPS = {
  routine: ['Do not begin with a reminder. Ask what gets in the way.', 'Change the routine until doing it is easier than skipping it.', 'If it slips a third time, people are not the problem. Then a small program may be worth its price.'],
  feature: ['Switch the setting off, and do it the old way for the day.', 'Write down what went wrong, with one example.', 'Send the example to the maker’s support. You are already paying for that.', 'Try it on five cases before everybody uses it again.'],
  hire: ['Find out first whether the person lacks time, knowledge or a decision from somebody else.', 'Fix that one thing, and agree on what should be different in two weeks.', 'Until then, go back to who did it before.'],
  ads: ['Pause it. That takes a minute and costs nothing.', 'Ask the last five new customers how they found you.', 'Change one thing at a time, or you will not know what helped.'],
};
/** What the client’s own people need once the builder has gone. */
export function handbook(ctx, { drawing = null, guide = null, samples = null } = {}) {
  const g = gather(ctx), { client, p, a, sol, build, owner, weeks, project } = g, champion = p.champion ? personOf(client, p.champion) : owner, patches = g.eng.events.filter((e) => e.kind === 'patch').length;
  if (sol && !sol.build) return withoutSoftware(g, champion);
  if (!build) return { title: sol ? sol.name : 'How it works', kind: 'sim', blocks: [banner(g), P('Nothing has been built yet.'), sol ? P(sol.about) : null].filter(Boolean) };
  const tests = build.accepted?.checks ?? build.tests?.checks ?? [], out = [banner(g), P(guide?.goal ?? sol.about), F([['Looked after by', champion?.name], ['Runs', guide?.trigger?.replace(/^It runs /, '').replace(/\.$/, '')], ['Costs to run', a ? per(a.monthly) : ''], ['Accepted with', build.accepted ? `${build.accepted.score} of 100` : 'not accepted yet']])];
  if (drawing) out.push(H('How the parts fit together'), D(drawing));
  if (samples?.length) out.push(H('Watch it work'), ...samples.map((s) => ({ t: 'sample', ...s })));
  out.push(H('What it does by itself, and what it leaves to people'), P(p.approval ? `${APPROVAL.find((x) => x.id === p.approval).name}.` : 'Nobody has decided yet what a person approves.'), drawing?.people.length ? P(`When it is unsure, it passes the matter to ${list(drawing.people, 'or')}.`) : null);
  if (p.safeguards.length) out.push(L(p.safeguards.map((s) => SAFEGUARDS.find((x) => x.id === s).name)));
  out.push(H('Every week, for ten minutes'), L([...(WATCH[sol.surface] ?? []), 'Look at the count of failures. More than usual means that a system has changed.']));
  out.push(H('If something goes wrong'), L([`Switch it off. Messages and jobs then go to ${champion?.name.split(' ')[0] ?? 'the office'}, the way they did before.`, 'Write down who was affected, and tell them today, in plain words.', 'Find the case in the record, add it to the tests, and only then change the program.', 'Run all the tests, not only the new one. Switch it on again.'], true));
  if (tests.length) out.push(H('What has been tested'), T(['Test', 'Passed', ''], tests.filter((c) => c.total).map((c) => [c.name + (c.critical ? ' (must never fail)' : ''), `${c.hits} of ${c.total}`, c.passed ? 'Good enough' : 'Below the bar']), [1]));
  if (weeks.length) out.push(P(`Live for ${plural(weeks.length, 'week')}${patches ? `, and changed ${patches === 1 ? 'once' : `${patches} times`} since the start` : ''}.`));
  out.push({ t: 'code', source: project.build.live ?? project.build.source, title: 'The program', name: `${client.id}-${sol.surface}.py` });
  return { title: sol.name, kind: 'sim', blocks: out.filter(Boolean) };
}

/** Not every fix is a program. People still need to know what changed, who looks after it, and what to do when it slips. */
function withoutSoftware(g, champion) {
  const { client, p, a, f, sol, weeks, owner } = g, parts = (client.negotiation.scope ?? []).filter((s) => (a ?? p).scope?.includes(s.id)), first = champion?.name.split(' ')[0];
  return { title: sol.name, kind: 'sim', blocks: [banner(g), P('This needs no new software. What changes is how people work, so this page is for the people who do it.'),
    F([['Looked after by', champion?.name], ['Costs to run', a ? per(a.monthly) : ''], ['In use', weeks.length ? `for ${plural(weeks.length, 'week')}` : 'not yet'], ['What we count', p.metric]]),
    H('What changes'), P(sol.about), parts.length ? L(parts.map((s) => s.name)) : null,
    H('How to show it to somebody new'), L([p.training ? `Plan ${plural(p.training, 'hour')}. Do it once yourself while they watch, once together, and once while you watch.` : 'Do it once yourself while they watch, once together, and once while you watch.', 'Let them say in their own words why it is done this way. Whoever knows the reason keeps to it.', `Questions go to ${first ?? owner.name.split(' ')[0]}. Write the answer down the second time somebody asks.`]),
    H('Every week, for ten minutes'), L([...WATCH[sol.id], p.metric ? 'Write down the number you count, with the date. A list of ten dates tells you more than any report.' : null].filter(Boolean)),
    H('If it slips'), L(SLIPS[sol.id], true),
    f?.monthly ? P(`It is worth looking after: the problem cost about ${about(f.monthly)} a month before.`) : null].filter(Boolean) };
}

/** Eight slides at most, for ten minutes with the owner. One idea on each. */
export function slides(ctx, { by = '', drawing = null } = {}) {
  const g = gather(ctx), { client, project, a, p, f, sol, t, report, owner, weeks, cause } = g, first = owner.name.split(' ')[0], deck = [{ title: client.name, blocks: [P(report ? 'What we changed, and what it was worth' : 'What I found, and what I suggest'), P(by ? `For ${owner.name}, from ${by}` : `For ${owner.name}`)], cover: true }];
  if (f) {
    const said = (f.pins ?? []).map((id) => g.eng.pins.find((x) => x.id === id)).find((x) => x?.person), who = said && personOf(client, said.person);
    deck.push({ title: cause.name, blocks: [P(f.words || cause.explain), said ? Q(said.title, who.name) : null].filter(Boolean) });
    if (f.monthly) deck.push({ title: `It costs about ${about(f.monthly)} a month`, blocks: [T(['', ''], working(f).map(([l, v]) => [l, v]), [1])] });
  }
  if (sol && !report) deck.push({ title: sol.name, blocks: [P(sol.about), a?.approval || p.approval ? P(`${APPROVAL.find((x) => x.id === (a?.approval || p.approval)).name}.`) : null].filter(Boolean) }, ...(drawing ? [{ title: 'How the parts fit together', blocks: [D(drawing)] }] : []), { title: offerLine(p), blocks: [F([['Extra profit I expect', `${about(returns(p, f ?? {}).benefit)} a month`], ['Paid back after', months(returns(p, f ?? {}).payback)], ['How we will know', p.metric]])] });
  if (sol && report) deck.push({ title: 'What we did about it', blocks: [P(`**${sol.name}.** ${sol.about}`), a?.approval ? P(`${APPROVAL.find((x) => x.id === a.approval).name}.`) : null].filter(Boolean) }, ...(drawing ? [{ title: 'How the parts fit together', blocks: [D(drawing)] }] : []));
  if (weeks.length) { const rows = beforeAfter(project), main = rows[0]; if (main) deck.push({ title: main.label, blocks: [B([{ label: 'A usual week before', value: main.before, quiet: true }, { label: 'A week now', value: main.after }], main.type), rows.length > 1 ? beforeTable(rows.slice(1, 5)) : null].filter(Boolean) }); }
  if (report) {
    const c = (report.caveats ?? []).map((id) => CAVEATS.find((x) => x.id === id)?.name).filter(Boolean), r = returns({ ...a, capture: 1 }, { monthly: +report.monthly });
    deck.push({ title: `Worth about ${about(+report.monthly)} a month`, blocks: [F([['You pay', per(a.monthly)], ['Paid back after', months(r.payback)], ['How I know', METHODS.find((x) => x.id === report.method)?.name]])] });
    deck.push({ title: 'What to be careful about', blocks: [L([...c, ...(t.harms.length ? [`${plural(t.harms.length, 'mistake')} reached a customer in four weeks`] : [])]), P({ keep: 'My advice: keep it running.', fix: 'My advice: keep it, and fix one thing first.', stop: 'My advice: switch it off. It is not worth what it costs.' }[report.advice] ?? '')] });
  } else if (sol) deck.push({ title: 'What I need from you', blocks: [L([`A yes from you, ${first}`, p.champion ? `${personOf(client, p.champion).name}, for ${plural(p.training || 1, 'hour')}` : 'One person who will look after it', 'A look at today’s number before we start'])] });
  return deck.map((s) => ({ ...s, kind: 'sim' }));
}

/* Real work. The learner types it in, so the page can only say how well it is backed up. */
/** What looks like a key. A program with one in it stays out of everything that can be passed on. */
export const SECRET = /\b(sk-[\w-]{16,}|lab_(read_)?[0-9a-f]{16,}|whsec_[0-9a-f]{16,}|AIza[\w-]{30,})/;
export const has = (v) => v != null && String(v).trim() !== '';
export const realResult = (r) => has(r.before) && has(r.after) && has(r.changed);
export const isConfirmed = (r) => realResult(r) && has(r.confirmed?.by) && has(r.confirmed?.on) && has(r.confirmed?.how) && has(r.confirmed?.text);
export function realStatus(r) {
  if (isConfirmed(r)) return { id: 'confirmed', name: 'Confirmed by the client', about: 'They said so in writing, and you know where it is.' };
  if (realResult(r)) return { id: 'claimed', name: 'Your own report', about: 'Measured by you, not confirmed yet.' };
  if (has(r.before) && has(r.did)) return { id: 'running', name: 'Running', about: 'Started, with a baseline. Not measured yet.' };
  return { id: 'planned', name: 'Being prepared', about: has(r.before) ? 'Baseline written down.' : 'No baseline yet.' };
}
export const UNITS = [{ id: 'number', name: 'A count (how many)' }, { id: 'percent', name: 'A share (percent)' }, { id: 'hours', name: 'Hours' }, { id: 'minutes', name: 'Minutes' }, { id: 'days', name: 'Days' }, { id: 'money', name: 'Dollars' }];
export const COMPARES = METHODS;
export const inUnit = (unit, v) => { const n = +v; if (!has(v) || Number.isNaN(n)) return '–'; return unit === 'money' ? money(n) : unit === 'percent' ? `${+n.toFixed(1)}%` : unit === 'number' || !unit ? String(+n.toFixed(2)) : `${+n.toFixed(2)} ${unit}`; };
/** Before, after, and how big the difference is in words nobody can argue with. */
export function realChange(r) {
  if (!has(r.before) || !has(r.after)) return null;
  const b = +r.before, a = +r.after, d = a - b, rel = b ? d / Math.abs(b) : null, better = r.better === 'less' ? d < 0 : d > 0;
  return { d, rel, better, line: `${inUnit(r.unit, b)} before, ${inUnit(r.unit, a)} after`, words: d === 0 ? 'no change' : r.unit === 'percent' ? `${Math.abs(d).toFixed(Math.abs(d) < 3 ? 1 : 0)} points ${d > 0 ? 'higher' : 'lower'}` : rel == null ? `${inUnit(r.unit, Math.abs(d))} ${d > 0 ? 'more' : 'less'}` : `${pct(Math.abs(rel))} ${d > 0 ? 'more' : 'less'}` };
}
const span = (a, b) => (has(a) && has(b) ? Math.max(0, diffDays(a, b)) + 1 : null);
const TOLD = ['title', 'alias', 'who', 'asked', 'problem', 'did', 'starts', 'looks', 'writes', 'thinks', 'checks', 'steps', 'care', 'metric', 'beforeHow', 'afterHow', 'worthHow', 'changed', 'learned'], PLAIN = new Set('the and our shop store club group center company alterations bakery cafe coffee salon garage church school library pantry food house home family local city county north south east west saint'.split(' '));
/** Names that must not be shown and still stand in the text, for a client who has not agreed to be named. */
export function namesLeft(r) {
  if (r.named === 'yes') return [];
  const words = (s) => String(s ?? '').replace(/[’']s\b/g, '').split(/[^\p{L}\d-]+/u).filter((w) => w.length > 2 && /^\p{Lu}/u.test(w) && !PLAIN.has(w.toLowerCase())), place = new Set(words(r.place));
  const text = [...TOLD.map((k) => r[k]), r.confirmed?.may === 'yes' ? r.confirmed.text : ''].filter(has).join('\n'), said = new Set(text.split(/[^\p{L}\d-]+/u));
  return [...new Set([...words(r.name), ...words(r.confirmed?.by)])].filter((w) => said.has(w) && !place.has(w));
}
/** What a careful reader would ask about a real result. Each one is something the learner can still fix. */
export function realQuestions(r) {
  const q = [], left = namesLeft(r), c = realChange(r), before = span(r.beforeFrom, r.beforeTo), after = span(r.afterFrom, r.afterTo);
  if (left.length) q.push(`They have not agreed to be named, but ${left.map((w) => `“${w}”`).join(' and ')} is still in your text. Change it before you show this to anybody.`);
  if (!has(r.before)) q.push('There is no number from before you started. Without it nobody can see a change, not even you.');
  else if (!has(r.beforeHow)) q.push('Say how you got the first number, so that somebody else could repeat it.');
  if (has(r.after) && after != null && after < 14) q.push(`You measured the result over ${plural(after, 'day')}. That is too short for a claim. Measure again after four weeks.`);
  else if (has(r.after) && after != null && after < 28) q.push('Four weeks is the least that covers a whole month of ordinary days. Yours is shorter, so say so.');
  if (before != null && after != null && Math.max(before, after) > 2.5 * Math.min(before, after)) q.push('The two periods have very different lengths. Compare per week or per customer, not totals.');
  if (has(r.after) && (r.compare ?? 'none') === 'none') q.push('What else changed at the same time? The season, a new employee, a sale? Name it, or compare with something that did not get the change.');
  if (c && !c.better && c.d !== 0) q.push('The number went the wrong way. That can still be a good story, if you say what you learned and what you did next.');
  if (c && c.d === 0) q.push('The number did not move. Say so. Then say what did change for the person, or what you tried next.');
  if (has(r.after) && !has(r.changed)) q.push('What does the person do now that they could not do before? Ask them, and write down their words.');
  if (realResult(r) && !isConfirmed(r)) q.push('Ask the client for two sentences in writing that confirm the change. An email or a text message is enough.');
  if (has(r.confirmed?.text) && !has(r.confirmed?.may)) q.push('May you quote what they wrote? Until you say so here, their words stay out of the case study.');
  if (has(r.did) && !has(r.care)) q.push('What did you do to protect their customers’ information? One sentence is enough.');
  if (has(r.after) && !has(r.live)) q.push('Since when has it been in use? Give the date.');
  if (has(r.after) && !has(r.used)) q.push('Is it still in use? A date makes the answer stronger: “still used every day on March 3”.');
  return q;
}
export const clientName = (r) => (r.named === 'yes' ? r.name : r.alias || `A ${r.kind === 'group' ? 'community group' : r.kind === 'person' ? 'neighbor' : 'local business'}${has(r.place) ? ` in ${r.place}` : ''}`);
const lines = (s) => String(s ?? '').split(/\n|;/).map((x) => x.trim()).filter(Boolean);
export function realDrawing(r) {
  if (!has(r.starts) && !has(r.looks) && !has(r.writes) && !has(r.thinks)) return null;
  return { start: r.starts || 'A person starts it', steps: lines(r.steps).slice(0, 5), ai: lines(r.thinks).slice(0, 4), systems: [...lines(r.looks).map((name) => ({ name, reads: ['what it needs'], writes: [] })), ...lines(r.writes).map((name) => ({ name, reads: [], writes: ['saves what it did'] }))].slice(0, 7), people: lines(r.checks).slice(0, 3) };
}
export function realCase(r) {
  const s = realStatus(r), c = realChange(r), who = clientName(r), out = [];
  out.push(s.id === 'confirmed' ? NOTE('confirmed', `**Real work, confirmed by the client.** ${r.named === 'yes' ? r.confirmed.by : 'They'} confirmed this ${{ email: 'by email', text: 'by text message', letter: 'in a letter', form: 'in a form' }[r.confirmed.how] ?? 'in writing'} on ${niceDate(r.confirmed.on)}.`) : NOTE('claimed', s.id === 'claimed' ? '**Real work, my own report.** I measured this myself. The client has not confirmed it in writing yet.' : '**Real work, still going on.** There is no result yet.'));
  out.push(F([['For', who], ['Where', r.place], ['My time', has(r.hours) ? plural(+r.hours, 'hour') : ''], ['Paid', r.paid === 'yes' ? 'Yes' : r.paid === 'no' ? 'No, I did it for free' : ''], ['In use since', has(r.live) ? niceDate(r.live) : ''], ['Still in use', has(r.used) ? `On ${niceDate(r.used)}` : '']]));
  if (has(r.who)) out.push(P(r.who));
  if (has(r.asked)) out.push(H('What they asked for'), P(r.asked));
  if (has(r.problem)) out.push(H('What was really going on'), P(r.problem));
  if (has(r.did)) out.push(H('What I did'), P(r.did)); const d = realDrawing(r); if (d) out.push(D(d));
  if (has(r.care)) out.push(H('How their customers are protected', 3), P(r.care));
  if (c) out.push(H('Before and after'), B([{ label: 'Before', value: +r.before, quiet: true }, { label: 'After', value: +r.after }], r.unit === 'money' ? 'money' : 'number', r.metric || 'What I measured'), T(['', 'Before', 'After'], [[r.metric || 'What I measured', inUnit(r.unit, r.before), inUnit(r.unit, r.after)], has(r.beforeFrom) || has(r.afterFrom) ? ['When', [r.beforeFrom, r.beforeTo].filter(has).map(niceDate).join(' to '), [r.afterFrom, r.afterTo].filter(has).map(niceDate).join(' to ')] : null, has(r.beforeHow) || has(r.afterHow) ? ['How it was measured', r.beforeHow || '', r.afterHow || 'The same way'] : null].filter(Boolean)), P(`That is ${c.words}. ${METHODS.find((m) => m.id === r.compare && m.id !== 'none')?.name.replace(/$/, '.') ?? ''}`.trim()));
  if (has(r.worth)) out.push(P(`That is worth about ${money(+r.worth)} a month to them. ${r.worthHow ?? ''}`.trim()));
  if (has(r.changed)) out.push(H('What changed for them'), P(r.changed)); if (has(r.confirmed?.text) && r.confirmed?.may === 'yes') out.push(Q(r.confirmed.text, r.named === 'yes' ? r.confirmed.by : 'The client'));
  if (has(r.learned)) out.push(H('What I would do differently'), P(r.learned)); const l = (r.links ?? []).filter((x) => has(x.url)); if (l.length) out.push(H('See for yourself', 3), L(l.map((x) => `[${(x.name || x.url).replace(/[[\]]/g, '')}](${x.url})`)));
  return { title: r.title || (has(r.metric) && c ? `${who}: ${low(r.metric)}, ${c.words}` : who), kind: s.id === 'confirmed' ? 'confirmed' : 'claimed', stage: s.id, blocks: out };
}

/** The same document as text, for email, a repository or a form. */
export function toMarkdown({ title, blocks }) {
  const cell = (x) => String(x ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' '), one = (b) => ({
    h: () => `${'#'.repeat(b.n)} ${b.text}`, p: () => b.text, list: () => b.items.map((x, i) => `${b.ordered ? `${i + 1}.` : '-'} ${x}`).join('\n'), facts: () => b.rows.map(([k, v]) => `- ${k}: ${v}`).join('\n'),
    table: () => [b.head, b.head.map(() => '---'), ...b.rows].map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n'), bars: () => [b.title ? `**${b.title}**` : '', ...b.rows.map((r) => `- ${r.label}: ${figure(b.type, r.value)}`)].filter(Boolean).join('\n'),
    md: () => b.text, quote: () => `> ${b.text.replace(/\n/g, '\n> ')}${b.by ? `\n>\n> ${b.by}` : ''}`, note: () => `> ${b.text}`, code: () => '```python\n' + b.source + '\n```',
    diagram: () => [`- Starts with: ${low(b.spec.start)}`, b.spec.ai.length ? `- The AI: ${list(b.spec.ai)}` : null, ...b.spec.systems.map((s) => `- ${s.name}: ${[...s.reads.map((x) => `reads ${x}`), ...s.writes].join(', ')}`), b.spec.people.length ? `- People: ${list(b.spec.people)}` : null].filter(Boolean).join('\n'),
    sample: () => [`**${b.title}**`, ...b.steps.map((s) => `- ${s.label}: ${s.text}`)].join('\n'),
  })[b.t]?.() ?? '';
  return `# ${title}\n\n${blocks.map(one).filter(Boolean).join('\n\n')}\n`;
}
export const plainText = (doc) => toMarkdown(doc).replace(/\*\*/g, '');

/* Changing the words. Drawings, charts and programs stay what they are; they appear in the text as [[drawing]], and can be moved or left out. */
const NAMES = { diagram: 'drawing', bars: 'chart', code: 'program', sample: 'example', facts: 'key facts' };
const labelled = (blocks) => { const seen = {}; return blocks.map((b) => { const name = NAMES[b.t]; if (!name) return [null, b]; const n = (seen[name] = (seen[name] ?? 0) + 1); return [n === 1 ? name : `${name} ${n}`, b]; }); };
export const asText = (doc) => labelled(doc.blocks.filter((b) => b.t !== 'note')).map(([name, b]) => (name ? `[[${name}]]` : toMarkdown({ title: '', blocks: [b] }).replace(/^# \n\n/, '').trim())).join('\n\n');
/** Put edited words back together with the parts that cannot be typed. What kind of work it was always stays at the top. */
export function withText(doc, text) {
  if (!has(text)) return doc;
  const parts = new Map(labelled(doc.blocks).filter(([name]) => name)), out = doc.blocks.filter((b) => b.t === 'note');
  text.split(/^\[\[(.+?)\]\][ \t]*$/m).forEach((piece, i) => { if (i % 2) { const b = parts.get(piece.trim().toLowerCase()); if (b) out.push(b); } else if (piece.trim()) out.push({ t: 'md', text: piece.trim() }); });
  return { ...doc, blocks: out, edited: true };
}
