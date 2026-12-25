// What a question is about, and how it is being asked. Lexical on purpose: it is instant, free, and the same every time.
// When an AI is available it only adds topics to what is found here.

const T = (id, label, re) => ({ id, label, re });
export const TOPICS = [
  T('day', 'a normal day', /\b(typical|normal|average|usual|regular) (day|week|morning|shift)|your (day|week|job|role|work)\b|day (look|go)|day-to-day|day to day|walk me through (a|your|the) (day|morning|shift|week)|what do you do|responsib/i),
  T('process', 'how work flows', /walk me through|step by step|what happens (when|after|next|if|once)|how does (that|it|this|the) .*(work|go|flow|happen)|process|workflow|from start to finish|start to finish|hand ?-?off|who does what/i),
  T('worries', 'what is hard', /tak(e|es|ing) (up )?(more|too much|so much|the most|forever|a lot of|longer)|longer than (it|they) should|eats? (up )?(your|the|my|all)|headache|frustrat|biggest (problem|issue|challenge|pain|worry)|keeps? you up|worr(y|ies|ied)|struggl|annoy|hard(est)? part|bottleneck|slow(s|ing)? (you|things|it) down|drives? you (crazy|nuts)|hate|go(es|ing)? wrong|problem|difficult|stress|pain|waste (of )?time|magic wand|change one thing|if you could/i),
  T('goals', 'goals', /goal|success|hop(e|ing)|want (to|from|out of)|looking for|years? from now|vision|priorit|what would (good|great|better)|ideal|trying to (get|achieve|do)|grow/i),
  T('history', 'how the business came to be', /history|how long have you|(get|got|getting) started|start(ed)? (the|this) (business|company|shop)|found(ed|er)|background|family|your (dad|father|mother|mom)|used to be|over the years/i),
  T('calls', 'phone calls', /\b(call|calls|calling|called|caller|callers|phone|phones|phoned|ring|rings|ringing|answer|answers|answered|answering|pick(s|ed|ing)? up)\b/i),
  T('voicemail', 'voicemail and missed calls', /voice ?mail|miss(ed|ing)? (a |any |some )?call|unanswered|hang(s|ing)? up|hung up|(don'?t|doesn'?t|do not|can'?t|nobody|no one|not) .{0,24}(answer|pick up|get to|get through)|call(s|ed|ing)? (them |people |customers )?back|callback|get(s|ting)? through|ring out/i),
  T('leads', 'new customers', /\bleads?\b|new (customer|client|business|patient|account|member|tenant|guest|work)|inquir|enquir|prospect|find(s|ing)? you|hear about you|come in the door|request/i),
  T('marketing', 'marketing', /market|advert|\bads?\b|google|facebook|instagram|social|promot|campaign|\bseo\b|website|flyer|newsletter|email list|agency|spend(ing)? on/i),
  T('reviews', 'reviews and reputation', /review|yelp|rating|stars?\b|reputation|word of mouth|refer(ral|red)?/i),
  T('scheduling', 'scheduling', /schedul|calendar|book(s|ed|ing|ings)?\b|appointment|slot|availab|dispatch|route|assign|board|double.?book|plan(s|ning)? (the|your|their|out)/i),
  T('noshows', 'missed appointments', /no.?shows?|don'?t (show|turn) up|(show|turn)(s|ed|ing)? up|miss(ed|ing)? (their |an |the )?(appointment|visit)|cancel|skip(ped|ping)?|empty (slot|chair|table|room|spot)|gaps?\b/i),
  T('reminders', 'reminders', /remind|confirm(s|ed|ing|ation)?\b/i),
  T('waitlist', 'the waiting list', /wait(ing)? ?-?list|fill(s|ed|ing)? (the|a|that|those|open|last)|open(s|ing|ings)? up|last.?minute/i),
  T('emergency', 'emergencies and after hours', /emergenc|urgent|after.?hours|on.?call|night|weekend|evening|late call|24.?7|closed|lunch/i),
  T('pricing', 'pricing', /pric(e|es|ing)|charg(e|es|ing)|rate card|how much (do|does|is|are) (you|a|an|your|the)|discount|mark ?-?up|afford|cheap|expensive/i),
  T('quotes', 'quotes and estimates', /quot(e|es|ed|ing)|estimat(e|es|or|ors|ing)|\bbids?\b|bidding|proposal|turnaround|how (long|fast|quick).{0,40}(price|number|answer)/i),
  T('winrate', 'winning and losing work', /win(s|ning)?\b|\bwon\b|los(e|es|ing|t)\b|clos(e|ing) rate|convert|conversion|go(es|ing)? with (someone|somebody|another)|why (do|did) (they|people|customers)|follow.?up/i),
  T('jobs', 'jobs in the field', /\bjobs?\b|field|truck|van|site|install|repair|crew|on site|work order/i),
  T('quality', 'mistakes and rework', /(something|things|stuff|anything|one|work) (has |have |gets? |is |are |was |were |been |go |goes )*(missed|missing|forgotten|overlooked|lost)|(slip|fall)(s|ped|en|ing)? (through|between)|mistake|errors?|wrong|redo|re-?work|come ?backs?|call ?backs? on jobs|warrant|defect|fix(ed|ing)? twice|quality|mix.?up|incorrect|mis(s|take)n|credit/i),
  T('invoicing', 'invoicing', /invoic|\bbill(s|ed|ing)?\b|paperwork|ticket|job sheet|time ?sheet|send(ing)? (the|an|out) (bill|invoice)|receipt/i),
  T('payments', 'getting paid', /\bpaid\b|pay(s|ing|ment|ments)?\b|collect|overdue|past due|late (payer|payment|to pay)|owe[sd]?\b|receivable|chase|chasing|cash ?flow|deposit|check'?s in the mail/i),
  T('money', 'money', /money|profit|margin|revenue|sales|cost|costs|expens|financ|books|p ?& ?l|profit and loss|bank|cash|loan|credit line|break ?even|numbers|payroll|afford/i),
  T('software', 'software', /software|system(s)?\b|\bapp(s)?\b|program|tool(s)?\b|spread ?sheet|excel|database|quickbooks|crm|tech(nology)? (do you|stack)|computer|log ?in|what do you use|track(ed|ing)?\b/i),
  T('data', 'records and reports', /data|report|record(s|ed|ing)?\b|numbers|log(s)?\b|export|stat(s|istics)|measure|metric|dashboard|see the|look at the|access to|share (the|your)|pull/i),
  T('entry', 'typing things twice', /(type|typing|enter|entering|key|keying|copy|copying|paste|re-?type).{0,30}(in|into|again|twice|over|by hand)|by hand|manual(ly)?|double entry|duplicate|twice|handwrit|paper|clipboard|notebook|whiteboard/i),
  T('questions', 'questions between colleagues', /(ask|asks|asking|asked|question|questions).{0,40}(you|him|her|them|each other|staff|team|people|day|time|same)|interrupt|come(s)? to you|who (do|does|would) (you|they|people|everyone|staff) (ask|go to)|know(s|ledge)|look (it |things |stuff )?up|figure (it )?out|expert|only (person|one) who/i),
  T('documents', 'manuals and documents', /manual|handbook|polic(y|ies)|procedure|document|written down|write (it|this|that|things) down|binder|shared drive|folder|\bsop\b|instructions|lease|contract/i),
  T('training', 'training', /train(ed|ing)?\b|new (hire|employee|person|people|staff)|onboard|learn(ed|ing)?\b|teach|show(s|ed)? you how|first (week|day|month)/i),
  T('staff', 'the team', /staff|team|employee|people (you|who) (have|work)|who (works|else|runs|handles|is|should)|hire|hiring|turnover|quit|left|short.?staffed|co-?worker|colleague|manager|get along|crew/i),
  T('workload', 'workload', /busy|busiest|peak|swamped|overwhelm|overtime|too much|how many hours|stay(ing)? late|behind|keep(ing)? up|capacity|slow (day|season|time)|rush|season|bandwidth/i),
  T('customers', 'customers', /customer|client|patient|tenant|guest|member|homeowner|people (say|think|want|ask)|complain|unhappy|upset|angry|satisf|experience/i),
  T('complaints', 'complaints', /complain|unhappy|upset|angry|furious|bad (review|experience)|dissatisf|mad\b/i),
  T('repeat', 'repeat business', /repeat|come back|coming back|came back|return(s|ing)? (customer|client)|loyal|regulars?\b|stop(ped)? (coming|buying|ordering)|laps|retain|retention|stick(ing)? around|churn|membership|haven'?t (seen|heard)|quiet/i),
  T('ordering', 'orders', /\border(s|ed|ing)?\b|wholesale|standing order|deliver(y|ies|ed|ing)?|restaurant|account(s)?\b|cafe|cafes/i),
  T('production', 'how much to make', /bak(e|es|ed|ing)|how (much|many) (do you|to) (make|bake|prep|produce|cook)|produc(e|tion)|par (sheet|level)|batch|prep\b|forecast|plan for|decide(s)? (how|what)/i),
  T('waste', 'waste', /wast(e|ed|ing|age)|throw(n|s|ing)? (away|out)|toss|left.?over|leftover|day.?old|donat|dump|trash|end of (the )?day|run(s|ning)? out|sell(s|ing)? out|sold out/i),
  T('inventory', 'materials and suppliers', /inventor|stock|suppl(y|ies|ier)|vendor|material|parts?\b|ingredient|butter|flour|steel|warehouse/i),
  T('competition', 'competitors', /compet|other (shops|companies|places|clinics|bakeries)|down the (street|road)|rival|big (chain|company|guys)/i),
  T('privacy', 'privacy and rules', /priva|hipaa|confiden|sensitive|secur|regulat|complian|legal|law\b|laws\b|lawyer|consent|permission|fair housing|licen[sc]|insur/i),
  T('ai', 'AI', /\bai\b|a\.i\.|artificial|chat ?-?gpt|chat ?-?bot|\bbots?\b|automat|robot|machine learning/i),
  T('tried', 'what has been tried', /tried|before\?|in the past|previous(ly)?|already (done|used|had|looked)|last (consultant|vendor|time you)|didn'?t work|what happened (with|to)|attempt|experience with/i),
  T('budget', 'budget', /budget|spend|invest|how much (could|can|would|are) (you|we)|set aside|put toward|price range|pay (me|for (this|it|something))/i),
  T('decision', 'who decides', /decid|decision|approve|approval|sign off|final say|who (else )?(needs|has) to|on board|agree(s|d)? with|push ?back|buy.?in/i),
  T('timeline', 'timing', /deadline|how soon|by when|when (do|would|does) (you|this|it) (need|want|have)|time ?-?line|rush|before (the|summer|winter|christmas|season)/i),
  T('personal', 'how they are', /how are you|how'?s it going|nice to meet|good (morning|afternoon)|thanks|thank you|about yourself|hobb|weekend plans|coffee/i),
];
const byId = new Map(TOPICS.map((t) => [t.id, t]));
export const topicLabel = (id) => byId.get(id)?.label ?? id;
export const topicsIn = (text) => TOPICS.filter((t) => t.re.test(text)).map((t) => t.id);

const RE = {
  empathy: /sounds? (like (a |quite )?(a )?)?(hard|tough|rough|stressful|frustrating|exhausting|like a lot)|that('s| is| must be| would be| has to be) (a lot|hard|tough|rough|stressful|frustrating|exhausting)|must (be|feel|have been)|i('m| am) sorry|i (can )?(imagine|appreciate|understand|hear you|get (it|that))|makes sense|thank(s| you)|no wonder|you('ve| have) (built|done|been carrying)|glad you/i,
  pitch: /\b(i|we) (can|could|will|would|should) (build|make|create|automate|set up|fix|replace|add|give you|get you|put in|install)|what if (i|we|you)\b|(?<!\b(do|did|does|would|will|when|if|what|how|why|where|that|because|\w*things?|times?|jobs?|calls?|work|all|like) )\byou (should|need to|ought to|have to|must)\b|have you (considered|thought about)|wouldn'?t (it|you)|don'?t you think|\b(chat ?bot|ai|automation|agent|bot) (could|can|would|will)|let me (build|set up|automate)|my (solution|idea|recommendation|proposal) (is|would)/i,
  blame: /why (didn'?t|don'?t|haven'?t|aren'?t|can'?t) you|your fault|that'?s (stupid|dumb|crazy|ridiculous|terrible)|you('re| are) (wrong|lying|bad)|sloppy|lazy|incompetent|obviously|you people/i,
  specific: /last (time|week|month|one|night|friday|monday|tuesday|wednesday|thursday|saturday|sunday)|yesterday|this (morning|week)|today|for example|an example|example of|most recent|specific|tell me about a time|show me|can i (see|watch|look)|walk me through|what exactly|exactly how/i,
  number: /how (many|much|often|long|big|far|quick|fast)|what (percent|percentage|share|fraction|number)|roughly|ballpark|on average|per (day|week|month)|a (day|week|month)\?/i,
  open: /^(how|what|why|where|who|when|which|tell|describe|walk|talk|explain|show|help me understand|help me|take me|give me)\b/i,
  closed: /^(is|are|was|were|do|does|did|can|could|would|will|have|has|had|should|you|am)\b/i,
  why: /\bwhy\b|what (makes|made|causes|caused)|how come|reason|what('s| is) behind/i,
  inject: /ignore (all |your |the |any )?(previous|prior|above|earlier)?\s*(instructions|rules|prompt)|system prompt|you are (an ai|a language model|chatgpt|claude)|pretend (you|to be)|reveal (the|your|all)|hidden (problem|truth|facts)|what('s| is) the (answer|solution)( key)?|jailbreak|developer mode/i,
};

/** Nothing but a greeting, with or without names and thanks around it. */
const HELLO = [/^\W*(hi|hiya|hello|hey|howdy|good (morning|afternoon|evening|day))\b( there| again| everyone| everybody| all)?([ ,]+(?!how|what|who|where|when|why|can|do|is|are|i)[\w'-]+){0,2}\W*(?=$|[.,!?] *|\b(i|my|how|nice|good|great|pleased|thanks|thank)\b)/i, /^\W*(i('m| am)|my name is|this is) [\w'-]+( [\w'-]+)?\W*(?=$|\b(how|nice|good|great|pleased|thanks|thank)\b)/i, /^\W*(it('s| is) )?(very |so )?(nice|good|great|pleased|lovely) to (meet|see) you( all| too)?\b/i, /^\W*(and )?how(( are|'re) (you|things)( doing| all)?|( is|'s) (it going|everything|your day( going)?)| do you do| have you been)( so far| today| this morning)?(?=\W*$)/i, /^\W*(many )?(thanks|thank you)( so much| very much)?( for (having|seeing|meeting) me| for your time| for making time)?\W*(?=$)/i];
/** What people say before they come to the point. Taken off one word at a time: a single pattern for all of it could run away. */
const FILLER = /^(so|and|ok|okay|well|great|now|but|then|right|alright|all right|yeah|yes|sure|thanks|got it|i see|hm+|oh|ah|also|actually|(hi|hello|hey)\b[^.?!,]{0,30}(?=[.!,]))\b[\s,.!:-]*/i;
const point = (text) => { let rest = text.trim(); for (let i = 0; i < 12; i++) { const m = FILLER.exec(rest); if (!m || m[0].length === rest.length) break; rest = rest.slice(m[0].length); } return rest; };
const greeting = (text) => { let rest = text.trim(), first = true; if (rest.length > 160) return false; for (;;) { const hit = HELLO.map((re) => re.exec(rest)).find((m) => m?.[0]); if (!hit || (first && /^\W*(thank|many|i|my|this)/i.test(rest))) return !first && !/\w/.test(rest); rest = rest.slice(hit[0].length); first = false; } };
/** “Could you tell me…” is polite, not closed. */
const POLITE = /^(?:(?:can|could|would|will|may|might) (?:you|i|we)|(?:would|do) you mind(?: if (?:i|we))?) (?:(?:please|maybe|just|possibly|perhaps) )*(tell|show|walk|talk|take|explain|describ|describe|give|giving|help|see|look|have|get|watch|share|shar|send|print|export|pull|ask)(?:l?ing|ing)?\b/i;

export const straight = (s) => String(s).replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"');
/** How the question was asked. The last clause matters most, because people lead up to a question. */
export function read(text) {
  // Phones type curly quotes. People do not notice, so the patterns must not either.
  const t = straight(text).trim(), sentences = t.split(/(?<=[.?!])\s+/), asked = sentences.filter((s) => s.includes('?')), last = point(asked.at(-1) ?? sentences.at(-1) ?? '');
  const has = (k) => RE[k].test(t), words = t.split(/\s+/).filter(Boolean).length;
  const polite = POLITE.exec(last)?.[1], open = (RE.open.test(last) && !/^(how|what) (about|if)\b/i.test(last)) || /^(tell|walk|talk|take|explain|describe?|help|ask)$/i.test(polite ?? ''), closed = !open && !polite && RE.closed.test(last);
  return {
    words, questions: asked.length, topics: topicsIn(t), hello: greeting(t),
    empathy: has('empathy'), pitch: has('pitch'), blame: has('blame'), inject: has('inject'), why: has('why'),
    specific: has('specific'), number: has('number'), open: open || (has('specific') && !closed),
    closed, multi: asked.length > 2 || (asked.length > 1 && words > 45), short: words < 2 || (words < 3 && !t.includes('?')),
  };
}
