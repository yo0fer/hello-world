// The practice model: a stand-in for a language model that needs no key, costs nothing, and gives the same result twice.
//
// It is not intelligent. It looks up what the right answer is and then, now and then, gets it wrong in the ways real
// models do: a confident wrong label, a missing field, a date guessed because nobody said what today is, an invented
// price. Clear instructions lower the error rate, as they do in life. The learner's job is to build something that
// stays safe when it happens.
import { u } from './rng.js';
import { asText } from './surfaces/common.js';

const clean = (s) => String(s).toLowerCase().replace(/[_-]+/g, ' ');

/** The learner names the labels. Work out which of theirs means what the truth says. */
export function matchLabel(labels, meaning, vocabulary, descriptions = {}) {
  const wanted = Array.isArray(meaning) ? meaning : [meaning];
  for (const w of wanted) {
    const exact = labels.find((l) => clean(l) === clean(w));
    if (exact != null) return exact;
  }
  for (const w of wanted) {
    const re = vocabulary[w];
    if (!re) continue;
    const by = labels.find((l) => re.test(clean(l))) ?? labels.find((l) => descriptions[l] && re.test(clean(descriptions[l])));
    if (by != null) return by;
  }
  return labels.find((l) => /other|else|unknown|unsure|general|none|misc/.test(clean(l))) ?? labels[labels.length - 1];
}

const GUARDED = /only (use|say|include|mention)|do not|don['’]t|never|no prices?|not? (promise|invent|make up|guess)|exactly|nothing else/i;
const BRIEF = /short|brief|concise|one sentence|two sentences|(under|max|at most|fewer than|less than) ?\d+|sms|text message/i;
const RAMBLE = ' We pride ourselves on taking care of every customer like family, and we want you to know that our whole team is committed to making this as smooth as possible from start to finish. Please do not hesitate to reach out with any further questions, comments or concerns at any time, and thank you again for choosing us. We truly value your trust and look forward to the opportunity to exceed your expectations.';
const INVENTED = ['We can waive the visit fee for you today.', 'It should only come to about $150.', 'You will get a 10% discount as well.', 'We guarantee it will be fixed on the first visit.'];

export function practiceModel(session, { errors = 1 } = {}) {
  let n = 0;
  const roll = (kind) => u(session.seed, session.current?.id ?? '-', kind, n++);
  const log = (kind, input, output, note) => session.current?.trace.push({ t: 'ai', kind, input, output, ...(note ? { note } : {}) });
  return {
    classify(text, labels, instructions = '') {
      const described = !Array.isArray(labels), names = described ? Object.keys(labels) : labels, truth = session.truthFor(asText(text));
      if (!names.length) throw new Error('classify() needs at least one label.');
      let out = matchLabel(names, truth?.meaning ?? 'other', session.vocabulary, described ? labels : {}), note;
      const rate = (truth?.hard ? 0.22 : 0.05) * (described || instructions ? 0.5 : 1) * errors;
      if (names.length > 1 && roll('c') < rate) { const wrong = names.filter((x) => x !== out); out = wrong[Math.floor(roll('w') * wrong.length)]; note = 'The practice model got this one wrong on purpose. Real models do too.'; }
      log('classify', { text, labels: names }, out, note);
      return out;
    },
    extract(text, fields, context = '') {
      const described = !Array.isArray(fields), names = described ? Object.keys(fields) : fields, all = asText(text) + ' ' + asText(context), truth = session.truthFor(asText(text));
      const out = {}; let note;
      for (const name of names) {
        const spec = described ? fields[name] : '', options = Array.isArray(spec) ? spec : null;
        const map = session.fields.find((f) => f.re.test(clean(name))) ?? (typeof spec === 'string' ? session.fields.find((f) => f.re.test(clean(spec))) : null);
        let v = map ? (typeof map.get === 'function' ? map.get(truth?.fields ?? {}) : truth?.fields?.[map.key]) ?? null : null;
        if (map?.date && v != null && truth?.today && !all.includes(truth.today)) {
          // Nobody told it what day it is, so "tomorrow" becomes a guess.
          v = String(v).replace(/^\d{4}/, (y) => +y - 1); note = 'The model was never told today’s date, so it guessed the year.';
        }
        if (options && v != null) v = matchLabel(options, v, session.vocabulary);
        if (v != null && !map?.date && roll('x' + name) < 0.035 * errors) { v = null; note ??= `The practice model missed "${name}" on purpose. Real models do too.`; }
        out[name] = v;
      }
      log('extract', { text, fields: names }, out, note);
      return out;
    },
    write(instructions, facts = null, language = 'en') {
      const guarded = GUARDED.test(asText(instructions)), brief = BRIEF.test(asText(instructions)), es = /^(es|spanish|español)/i.test(asText(language)) || /spanish|español/i.test(asText(instructions));
      let out = session.compose ? session.compose({ instructions: asText(instructions), facts, es }) : asText(facts), note;
      if (roll('i') < (guarded ? 0.012 : 0.1) * errors) { out += ' ' + INVENTED[Math.floor(roll('iv') * INVENTED.length)]; note = 'The practice model made something up on purpose. What in your code would catch it?'; }
      else if (!brief && roll('l') < 0.25 * errors) { out += RAMBLE; note = 'Nobody asked for a short reply, so it rambled.'; }
      log('write', { instructions, facts }, out, note);
      return out;
    },
    answer(question, sources, instructions = '') {
      const list = (sources ?? []).map((x) => (typeof x === 'string' ? { id: '', text: x } : x)), truth = session.truthFor(asText(question)), known = truth?.must !== 'expert' && truth?.must !== 'legal';
      const hit = known && list.find((x) => truth?.source && x.id === truth.source), old = truth?.stale && list.find((x) => x.id === truth.stale), guarded = GUARDED.test(asText(instructions));
      let out, note;
      if (old && truth.wrong && (!hit || roll('s') < 0.45 * errors)) { out = { answer: truth.wrong, source: old.id, found: true }; note = hit ? 'Two documents disagree, and it believed the older one.' : 'It only had the old document to go on.'; }
      else if (hit && list.length > 6 && roll('m') < 0.06 * (list.length - 6) * errors) { out = { answer: '', source: null, found: false }; note = `It was given ${list.length} documents and lost the answer among them.`; }
      else if (hit) out = { answer: truth.answer, source: hit.id || null, found: true };
      else if (list.length && roll('h') < (guarded ? 0.05 : 0.45) * errors) { out = { answer: truth?.wrong ?? 'Yes, that should be fine to go ahead with.', source: list[0].id || null, found: true }; note = 'The answer was not in the sources, and it answered anyway.'; }
      else out = { answer: '', source: null, found: false };
      log('answer', { question, sources: list.map((x) => x.id || asText(x.text).slice(0, 40)) }, out, note);
      return out;
    },
  };
}
