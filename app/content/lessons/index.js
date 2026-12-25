// The route: lessons, clients and real work in the order that gets somebody ready fastest.
// kind: lesson (default), client (simulated), real (an actual business).
const L = (id, title, minutes, about) => ({ kind: 'lesson', id, key: id, title, minutes, about }), C = (id, title, about) => ({ kind: 'client', id, key: 'client:' + id, title, about }), R = (id, title, about) => ({ kind: 'real', id, key: 'real:' + id, title, about });

export const STAGES = [
  { id: 'see', name: 'See the business', when: 'Weeks 1 and 2', about: 'Learn to find what is wrong before you fix anything. You do not need to write code yet.', items: [
    L('first-visit', 'What a partner does all day', 12, 'The job, what OpenAI asks for, and how you will get there.'),
    L('interviewing', 'Questions that get real answers', 20, 'Why people do not tell you, and what to ask instead.'),
    L('follow-the-work', 'Follow the work', 20, 'Trace one customer from first contact to last dollar.'),
    L('reading-records', 'Read the records', 25, 'Sales, margin, rates, and the averages that hide things.'),
    L('sizing', 'What is it costing them?', 20, 'Turn a problem into dollars of profit a month.'),
    C('okafor', 'Your first client: Okafor Heating & Air', 'Interview the people, open the books, and find out why the phone feels quiet.'),
  ] },
  { id: 'build', name: 'Build things that work', when: 'Weeks 2 to 6', about: 'First an assistant without any code, then small programs that read, decide and act, and that you can prove are reliable.', items: [
    L('assistant', 'An assistant without code', 45, 'Set up ChatGPT for a small team, and test it with awkward questions.'),
    L('python', 'Just enough Python', 45, 'Read it, change it, and direct an AI that writes it.'),
    L('trigger-decide-act', 'Trigger, decide, act', 20, 'The shape of every automation, and where AI does not belong.'),
    L('asking-models', 'Ask a model for something you can use', 35, 'Sorting, pulling out facts, and checking what comes back.'),
    L('testing-models', 'Prove it works', 40, 'Test sets, and which mistakes cost the most.'),
    L('when-things-break', 'When other systems fail', 35, 'Timeouts, doing things twice, and safe retries.'),
    C('lakeline', 'Client: Lakeline', 'A clinic whose founder wants AI to write the therapists’ notes. Health information, and a careful team.'),
    L('grounding', 'Answers from the client’s own documents', 40, 'Search first, answer second, admit when you do not know.'),
    C('juniper', 'Client: Juniper Row', 'Six hundred and forty rental homes, and an owner who wants every applicant scored.'),
    L('agents', 'Agents and tools', 40, 'Give a model tools, a budget and a leash.'),
    L('connections', 'APIs, webhooks and MCP', 35, 'How systems talk, and how to plug an assistant into them.'),
  ] },
  { id: 'deliver', name: 'Deliver like a professional', when: 'Weeks 2 to 8', about: 'Choosing, pricing, agreeing, launching, measuring and handing over.', items: [
    L('right-fix', 'Choose the right fix', 20, 'A setting, a habit, a program or a person.'),
    L('pricing', 'Scope, price and payback', 25, 'Charge fairly and show the arithmetic.'),
    L('agreeing', 'Get to yes', 20, 'One page, their words, and trades instead of discounts.'),
    L('rules', 'Privacy, consent and the law', 30, 'What can hurt a customer or a client in the United States.'),
    L('launch', 'Get people to use it', 20, 'The first week decides everything.'),
    L('measuring', 'Did it work?', 30, 'Fair comparisons, and the credit you should not take.'),
    C('brightcrumb', 'Client: Bright Crumb', 'A bakery that wants an AI to run its Instagram.'),
    L('marketing', 'Bring in customers without spam', 25, 'Reaching new people, and winning old ones back.'),
    L('handover', 'Leave well', 20, 'A runbook, an owner, and a monthly check.'),
    C('ironwood', 'Client: Ironwood', 'A fence builder who has been offered one system that runs everything, for $38,000.'),
  ] },
  { id: 'real', name: 'Work with real people', when: 'From week 3, alongside the rest', about: 'The application asks for one real problem you solved, and what changed for the person. Practice cannot answer that.', items: [
    L('first-real', 'Find your first real project', 25, 'Who to ask, what to say, and what to keep out of.'),
    L('baseline', 'Measure before you touch anything', 15, 'The ten minutes that make the result believable.'),
    L('where-it-runs', 'Where it runs', 60, 'A setting, ChatGPT, a script in their own account, or a rented place. With a script that you put live yourself.'),
    R('project', 'Help one real business or community group', 'Small, free, finished within a month, and measured before and after.'),
    L('workshop', 'Run a workshop people use', 30, 'Sixty minutes, and everybody leaves with something that works.'),
    R('workshop', 'Run one workshop for real people', 'A library, a chamber of commerce, a church hall. Five people are enough.'),
    L('application', 'Tell the truth well', 25, 'The answer about a real result, a link and two testimonials.'),
    R('apply', 'Apply to OpenWorks', 'Around week 9. Keep working while you wait.'),
  ] },
  { id: 'pro', name: 'Work on your own', when: 'Weeks 8 to 12', about: 'Bigger systems, harder clients, less help.', items: [
    L('teams-of-agents', 'More than one agent', 35, 'When splitting the work helps, and when it only adds cost.'),
    L('local-models', 'Models that stay in the building', 20, 'Private and local models, and what you give up.'),
    L('watching', 'Watch it in the wild', 25, 'Logs, drift, cost, and what to do after a mistake.'),
    C('harbor', 'Client: Harbor', 'A pet shop with a chain store across the highway, in a hurry. Nobody tells you whether you are right.'),
    L('practice', 'Run a practice', 25, 'Finding work, contracts, insurance and saying no.'),
    L('capstone', 'Capstones', 15, 'Three finals: a stranger, a room and a real client.'),
    { kind: 'final', id: 'stranger', key: 'final:stranger', title: 'First final: a stranger', about: 'A client nobody has seen, without hints. Five things have to be right in one go.' },
  ] },
];
/** The order to do things in. Building, selling and real work overlap on purpose. */
export const ROUTE = ['first-visit', 'interviewing', 'follow-the-work', 'reading-records', 'sizing', 'client:okafor', 'assistant', 'python', 'trigger-decide-act', 'asking-models', 'right-fix', 'pricing', 'agreeing', 'testing-models', 'when-things-break', 'first-real', 'measuring', 'rules', 'client:lakeline', 'baseline', 'where-it-runs', 'real:project', 'grounding', 'launch', 'client:brightcrumb', 'client:juniper', 'workshop', 'real:workshop', 'marketing', 'handover', 'application', 'real:apply', 'agents', 'connections', 'client:ironwood', 'teams-of-agents', 'local-models', 'watching', 'client:harbor', 'practice', 'capstone', 'final:stranger'];
export const ITEMS = STAGES.flatMap((s) => s.items.map((i) => ({ ...i, stage: s.id })));
export const item = (key) => ITEMS.find((i) => i.key === key);
export const linkTo = (i) => (i.kind === 'lesson' ? `#lesson-${i.id}` : i.kind === 'client' ? `#client-${i.id}` : i.kind === 'final' ? '#client-new' : '#ready');
