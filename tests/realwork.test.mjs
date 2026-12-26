// Real projects, workshops and the application: what counts, what does not, and what the learner is told to do next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nextFor, nextReal, storyDraft, storyChecks, practiceWords, applicationPoints, answers, asForm, plan, fromReal, fromWorkshop, workshopQuestions, isLink, ranked } from '../app/js/engine/realwork.js';
import { realStatus, realCase, realChange, realQuestions, isConfirmed, namesLeft, toMarkdown } from '../app/js/engine/portfolio.js';
import { profile } from '../app/js/engine/competency.js';

const TODAY = '2026-12-25';
const shop = (over = {}) => ({ id: 'a1b2', made: '2026-09-01', name: 'Maria’s Alterations', kind: 'business', place: 'Fargo', named: 'yes', who: 'Maria sews wedding dresses alone, in a shop with one phone', asked: 'A chatbot', problem: 'Customers called nine times a day to ask whether their dress was ready', metric: 'Calls asking “is it ready?” a day', unit: 'number', better: 'less', before: '9', beforeHow: 'A mark on paper for every call', beforeFrom: '2026-09-01', beforeTo: '2026-09-14', did: 'A text goes out when she moves the ticket to the ready box', live: '2026-09-20', starts: 'Maria taps ready', looks: 'Ticket list', writes: 'Text messages', care: 'Only the first name leaves the shop', after: '2.5', afterHow: 'The same paper', afterFrom: '2026-09-21', afterTo: '2026-10-24', compare: 'before', changed: 'She sews for two hours without being interrupted', confirmed: { by: 'Maria Delgado', on: '2026-10-26', how: 'email', text: 'The phone is quiet in the mornings now.', may: 'yes' }, used: '2026-12-01', learned: 'Start counting a week earlier', ...over });
const without = (r, ...keys) => { const x = structuredClone(r); for (const k of keys) delete x[k]; return x; };

test('a project climbs from planned to confirmed only when something is there to show', () => {
  assert.equal(realStatus({ id: 'x', name: 'Shop' }).id, 'planned');
  assert.equal(realStatus(without(shop(), 'after', 'afterHow', 'confirmed', 'changed')).id, 'running');
  assert.equal(realStatus(without(shop(), 'confirmed')).id, 'claimed');
  assert.equal(realStatus(shop()).id, 'confirmed');
  for (const k of ['by', 'on', 'how']) { const r = shop(); delete r.confirmed[k]; assert.equal(isConfirmed(r), false, `confirmed without “${k}”`); }
  assert.equal(isConfirmed(without(shop(), 'before')), false, 'no result without a number from before');
});

test('what a project says about skills waits for the confirmation', () => {
  assert.deepEqual(fromReal(without(shop(), 'confirmed')), []);
  const got = fromReal(shop()); assert.ok(got.length >= 6); assert.ok(got.every((e) => e.real === true && e.source === 'real-a1b2' && e.score > 0 && e.score <= 1));
  assert.ok(got.some((e) => e.c === 'change'), 'still in use after a month'); assert.ok(!fromReal(shop({ used: '2026-10-01' })).some((e) => e.c === 'change'), 'eleven days are not a month');
  const unchecked = fromReal(shop({ thinks: 'Writes the message', checks: '' })).find((e) => e.c === 'ai'), checked = fromReal(shop({ thinks: 'Writes the message', checks: 'Maria' })).find((e) => e.c === 'ai'); assert.ok(checked.score > unchecked.score);
  assert.ok(profile(got).find((c) => c.id === 'client').real); assert.ok(profile(got).find((c) => c.id === 'client').level < 4, 'one client is not a career');
});

test('the next step is always the first thing that is missing', () => {
  const steps = [[{}, /Say who/], [{ name: 'Maria’s Alterations' }, /today’s number/], [{ before: '9' }, /smallest thing/], [{ did: 'A text' }, /start using it/], [{ live: '2026-12-10' }, /Measure again .* on /], [{ live: '2026-11-01' }, /^Measure again at [^.]*Alterations$/], [{ after: '2' }, /different/], [{ changed: 'Quiet mornings' }, /confirm/]];
  let r = { id: 'x' }; for (const [more, want] of steps) { r = { ...r, ...more }; assert.match(nextFor(r, TODAY).title, want); }
  assert.equal(nextFor(shop(), TODAY), null);
});

test('over everything, real people come before paperwork', () => {
  assert.equal(nextReal([], {}, TODAY).add, true);
  assert.match(nextReal([without(shop(), 'confirmed')], {}, TODAY).title, /confirm/);
  assert.match(nextReal([shop()], {}, TODAY).title, /workshop/);
  assert.match(nextReal([shop()], { workshops: [{ id: 'w', date: '2026-12-01', people: '6' }] }, TODAY).title, /guests/);
  assert.match(nextReal([shop()], { workshops: [{ id: 'w', date: '2026-12-22', people: '6' }] }, TODAY).title, /application/);
  assert.match(nextReal([shop()], { sent: '2026-12-20', workshops: [{ id: 'w', date: '2026-12-01', people: '6', used: '3' }] }, TODAY).title, /next one/);
  assert.equal(ranked([{ id: 'p', name: 'P' }, shop()])[0].id, 'a1b2');
});

test('the draft contains only what the learner wrote, and shows its gaps', () => {
  const full = storyDraft(shop()); assert.ok(!/\[/.test(full), full); for (const x of ['9 before I started', 'it was 2.5', 'counted in the same way', 'December 1, 2026']) assert.ok(full.includes(x), `${x} in: ${full}`);
  const thin = storyDraft({ name: 'Shop' }); assert.match(thin, /\[/); assert.ok(!/undefined|null|NaN/.test(thin + full));
  assert.equal(storyChecks(thin).find((c) => /gaps/.test(c.name)).ok, false);
});

test('the checks refuse practice clients, empty words and stories without numbers', () => {
  const names = practiceWords([{ name: 'Okafor & Daughters Heating & Air', short: 'Okafor' }, { name: 'Bright Crumb Bakery', short: 'Bright Crumb' }]);
  const long = 'Maria sews alone and the phone rang nine times a day. I counted 9 calls a day on paper for two weeks. We sat down and found that people only wanted to know whether the dress was ready. I set up one text that goes out when she moves the ticket. After five weeks the same paper said 2.5 calls a day. She now sews for two hours at a time, and she has stopped working on Sunday evenings, which she had done for eleven years.';
  assert.ok(storyChecks(long, names).every((c) => c.ok), JSON.stringify(storyChecks(long, names).filter((c) => !c.ok)));
  assert.equal(storyChecks(long.replace('Maria', 'Mrs. Okafor'), names).at(-1).ok, false); assert.equal(storyChecks(long + ' We leveraged synergies.', names)[3].ok, false); assert.equal(storyChecks(long.replace(/[\d.]+/g, 'some'), names)[1].ok, false); assert.equal(storyChecks('').some((c) => c.ok && /words. It|gaps|real/.test(c.name)), false);
  assert.ok(!practiceWords([{ name: 'Okafor & Daughters', short: 'Okafor' }], [{ name: 'Okafor Law Office' }]).includes('Okafor'), 'a real client may share a name with a practice client');
});

test('the application is ready only when every answer is true', () => {
  const long = Array(80).fill('word').join(' ') + ' 9 to 2', all = { application: { city: 'Fargo, ND', inPerson: 'yes', days: 'yes', story: long, skills: ['operations'] }, projects: [shop()], link: 'https://example.com/me', practice: ['Pedal & Post'] };
  assert.ok(applicationPoints(all).every((p) => p.ok));
  const open = (over) => applicationPoints({ ...all, ...over }).filter((p) => !p.ok).map((p) => p.id);
  assert.deepEqual(open({ projects: [] }), ['story']); assert.deepEqual(open({ link: 'example.com' }), ['link']); assert.deepEqual(open({ application: { ...all.application, days: 'notyet', inPerson: 'no' } }), ['place', 'days']); assert.deepEqual(open({ application: null }), ['place', 'days', 'story', 'skills']);
  assert.ok(isLink('https://example.com')); assert.ok(!isLink('javascript:alert(1)')); assert.ok(!isLink('http://example.com'));
});

test('answers leave out what is empty and quote only people who agreed', () => {
  const x = { application: { city: 'Fargo, ND', inPerson: 'yes', days: 'yes', story: 'A story.', skills: ['operations', 'nonsense'] }, about: { name: 'Sam', link: 'https://example.com' }, projects: [shop()] };
  const text = asForm(x); assert.match(text, /I can work there in person/); assert.match(text, /quiet in the mornings/); assert.ok(!/nonsense|undefined|first community day/.test(text));
  const quiet = shop(); quiet.confirmed.may = 'no'; assert.ok(!answers({ ...x, projects: [quiet] }).some(([k]) => /say/.test(k)), 'no quote without permission');
});

test('a client who wants no name stays unnamed everywhere', () => {
  const r = shop({ named: 'no', alias: 'A dressmaker in Fargo' }); assert.deepEqual(namesLeft(r), ['Maria']); assert.match(realQuestions(r)[0], /“Maria” is still in your text/);
  const clean = { ...r, who: 'She sews wedding dresses alone', starts: 'She taps ready' }; assert.deepEqual(namesLeft(clean), []);
  const all = toMarkdown(realCase(clean)) + JSON.stringify(fromReal(clean)) + asForm({ application: { story: 'x' }, projects: [clean] }); assert.ok(!/Maria|Delgado/.test(all), 'the name leaks: ' + all.match(/.{0,30}(Maria|Delgado).{0,30}/)?.[0]); assert.match(all, /A dressmaker in Fargo/); assert.match(all, /quiet in the mornings/);
  assert.deepEqual(namesLeft(shop()), [], 'nothing to hide when they agreed');
  const mute = shop(); delete mute.confirmed.may; assert.ok(!/quiet in the mornings/.test(toMarkdown(realCase(mute))), 'no quote before they allowed it'); assert.ok(realQuestions(mute).some((q) => /quote/.test(q)));
});

test('numbers are compared the right way round', () => {
  assert.equal(realChange(shop()).words, '72% less'); assert.match(realChange(shop({ better: 'more', before: '20', after: '75', unit: 'percent' })).words, /more|up|points/);
  assert.equal(realChange(shop({ before: '0' }))?.words?.includes('Infinity') ?? false, false);
  assert.ok(realQuestions(shop({ afterTo: '2026-10-01' })).some((q) => /[Ff]our weeks/.test(q)), 'ten days are too short');
});

test('workshops count, and count as real once somebody can be asked', () => {
  const w = { id: 'w1', date: '2026-12-01', place: 'the library', people: '9', made: '8', talked: '15', used: '5', host: 'Ana, the librarian' }, [e] = fromWorkshop(w);
  assert.equal(e.c, 'teaching'); assert.equal(e.real, true); assert.equal(e.tier, 3); assert.ok(e.score > 0.85 && e.score <= 1); assert.equal(fromWorkshop({ ...w, host: '' })[0].real, false); assert.deepEqual(fromWorkshop({ ...w, people: '' }), []);
  assert.ok(fromWorkshop({ ...w, made: '900', used: '900' })[0].score <= 1, 'typing errors cannot inflate it'); assert.ok(workshopQuestions({ ...w, used: '', talked: '45' }, TODAY).length >= 2);
});

test('the dates start on the day the learner starts, and survive missing ones', () => {
  const p = plan('2026-12-25', { projects: [], application: null }); assert.equal(p.length, 6); assert.ok(p.every((x) => /^2027-0[1-3]/.test(x.by) && !x.ok)); assert.ok(plan('', { projects: [], application: {} }).every((x) => x.by === null));
  assert.ok(plan('2026-09-01', { projects: [shop()], application: { workshops: [{}], sent: '2026-12-01' } }).every((x) => x.ok));
});
