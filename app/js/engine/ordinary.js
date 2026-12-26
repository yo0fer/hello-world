// What everybody gets asked, in the many ways people ask it.
//
// A fact can say `every: ['yesterday']`. Then it answers all the questions in that list, on top of its own examples. So the
// people of every client understand the ordinary questions, also when a client's author has thought of only one way to ask.
// boss: only the owner, or whoever runs the place day to day, has an answer.

const E = (id, label, like, boss = false) => ({ id, label, boss, like: like.trim().split('\n').map((l) => l.trim()) });

export const ORDINARY = [
  E('role', 'what they do here', `
    What do you do here?
    What is your job?
    What's your role in the company?
    Tell me a bit about what you do.
    Tell me about yourself.
    What are you responsible for?
    What does your work involve?
    What does a normal day look like for you?
    Walk me through a typical day.
    How does your day usually go?
    What's an average week like?
    What do you do all day?
    What are your main tasks?
    So who are you and what's your part in all this?
    Which jobs land on your desk?
    Describe your work to somebody who has never seen it.
    What do your days look like?
    Can you give me a tour of your day?
    What do you actually do day to day?
    How would you explain your job to a kid?
    What is it you do exactly?
    How would you describe your role?
    What's your day like?
    Take me through a regular day, start to finish.
    What are you in charge of?
    Tell me about your business.
    Tell me about your job.
    What happens on an ordinary day?
    Could you describe a normal day?
    What kind of work do you do?
    run me through your day
    What all do you do here?
    So what's your job here?
    What should I know?
    What should I know about this place?`),
  E('yesterday', 'yesterday', `
    Tell me about yesterday, from when you got in.
    How was yesterday?
    What did you do yesterday?
    Walk me through your day yesterday.
    What happened yesterday, start to finish?
    Take the last day you worked. What did you do, hour by hour?
    How did your day go so far?
    What have you done today?
    What was the first thing you did yesterday, and then?
    Tell me about your last shift.
    Can you go through your last working day with me?
    What kept you busy yesterday?
    What did this morning look like?
    Tell me about your week so far.
    How was last week?
    What was yesterday like for you?
    Think of yesterday. What came first, what came next?
    What went on here yesterday?
    Take me through your last day at work, start to finish.
    How was your last shift?
    What was the last thing you worked on?
    What have you been up to this week?
    What did you get done yesterday?
    how did yesterday go
    What's been going on today?
    What were you doing before I came in?
    What was your last working day like?`),
  E('morning', 'the start of the day', `
    What do you do first in the morning?
    What's the first thing you do when you get in?
    How does your day start?
    What does your morning look like?
    You unlock the door. What then?
    When do you start, and what do you do first?
    Who opens up in the morning?
    What time do you get here?
    How do you begin the day?
    What's waiting for you when you arrive?
    What do you look at before anything else?
    Tell me about the first hour of the day.
    What happens before you open?
    Walk me through your morning.
    When do you get to work?
    What do you do when you first get in?
    What is the first job of the day?
    How do mornings go around here?
    What comes first when you start work?
    what time do you open
    How early do you start?
    What do you check first?`),
  E('past', 'how they came here', `
    How long have you been here, and how did you get into it?
    How long have you worked here?
    How did you end up in this job?
    How did you get started?
    When did you start here?
    What did you do before this?
    How did the business begin?
    What's the story of this place?
    Tell me how you got into this line of work.
    Have you always done this?
    How many years have you been doing this?
    Who started the company?
    What's your background?
    Tell me about the history of the business.
    What brought you here?
    How did you come to work here?
    Is it a family business?
    Where did you work before?
    when did you join
    What were you doing before you came here?
    how did you get this job
    How long have you been doing this?
    How long have you been with the company?
    How long has the business been around?
    Since when do you work here?
    What did you do before you worked here?
    Did you always want to do this?
    When was the company founded?
    How did you learn this trade?`),
  E('time', 'what takes the most time', `
    What takes up most of your time?
    Where does your time go?
    What eats up your day?
    What do you spend the most hours on?
    Which task takes the longest?
    What takes longer than it should?
    What keeps you busy?
    How do you spend your time?
    What part of the job is the biggest chunk of your day?
    What are you doing most of the day?
    What makes you stay late?
    Which part of your work takes forever?
    What takes too much time?
    If I followed you with a stopwatch, what would I see?
    What do you never get to because of other work?
    Where do the hours go?
    What slows you down?
    What fills up your day?
    where do you lose the most time
    What's the biggest time waster?
    What wastes your time?
    What takes you the longest?
    What do you spend too much time on?
    What takes forever?
    Which jobs take longer than they need to?
    What is time consuming?
    What do you spend your days on?
    What are you always behind on?
    What is the slowest part of your work?`),
  E('annoy', 'what annoys them', `
    What is the most annoying part of your day?
    What drives you crazy?
    What frustrates you?
    What bugs you the most?
    What's your biggest headache?
    What do you hate doing?
    What part of the job do you like least?
    What gets on your nerves?
    What is the worst part of your job?
    What makes you want to scream?
    Which task do you dread?
    What's a pain around here?
    What do you put off as long as you can?
    What makes a day a bad day?
    What stresses you out?
    What is hard about your job?
    What's the thing you complain about at home?
    Where does it hurt the most?
    What's your biggest problem right now?
    What are your biggest challenges?
    What makes your day harder?
    What's bothering you?
    What are you struggling with?
    What do you struggle with the most?
    What ticks you off?
    What is the most frustrating thing about your job?
    What makes you mad?
    What are the pain points?
    What's the most boring thing you have to do?
    What is difficult about your work?
    What is the hardest part of your job?
    What is on your mind?
    What bothers you these days?`),
  E('drop', 'what they would hand over', `
    If one thing could come off your plate tomorrow, what would it be?
    What would you love to never do again?
    If you had a magic wand, what would you change?
    What would you hand off if you could?
    If you had an assistant, what would you give them?
    If you could stop doing one thing, what would it be?
    What would you get rid of?
    Which task would you gladly give away?
    If you had an extra pair of hands, what would they do?
    What do you wish somebody else would do?
    What would make your job easier?
    What would you change about your work?
    What would help you the most?
    If you could wave a wand over your job, what goes away?
    What do you wish worked better?
    What would you do with an extra hour a day?
    If a robot could do one of your tasks, which one?
    What do you wish you didn't have to do?
    which chore would you hand to a robot
    What would you automate?
    What would you like to have taken off your hands?
    If I could take one job away from you, which one?
    What would you delegate?
    If you could change one thing about your job, what would it be?
    Which part of your job could somebody else do?
    What do you do that feels like a waste of time?
    what would you stop doing tomorrow
    What could be easier?
    What would help you?
    What do you need?
    What do you need help with?
    What can I help you with?
    How can I help?
    What can I do for you?
    What do you think I should look at?
    Where would you start if you were me?`),
  E('next', 'where their work comes from', `
    How do you find out what to do next? Where does your work come from?
    How do you know what to do next?
    Who tells you what to do?
    How do you know where to go next?
    How does work get to you?
    How do you decide what to do first?
    Where do your tasks come from?
    How do you get your assignments?
    Who gives you your work?
    How do you find out about a new job?
    What tells you that something needs doing?
    How do you keep track of what still has to be done?
    How do you plan your day?
    Do you have a list?
    How do you know who needs what?
    How do you prioritize?
    When something new comes in, how do you hear about it?
    How do you decide what to work on?
    Where do you get your work from?
    Who hands you your work?
    What starts a job for you?
    How do jobs reach you?
    What comes before your part?
    Who do you get things from?
    How do you know what is most urgent?
    What do you need from others to do your job?`),
  E('after', 'who gets it next', `
    Who gets it after you, when your part is done?
    What happens when you are done with it?
    Who do you pass it on to?
    Where does it go from there?
    What happens after that?
    Who takes over from you?
    When you finish, who needs to know?
    What happens to your work once it leaves your desk?
    How does the next person find out that it is their turn?
    Who is waiting for your part?
    Who do you hand things to?
    How do you let the others know you are finished?
    Who uses what you write down?
    What's the next step after yours?
    How do you hand things over?
    Who needs your work?
    What comes after your part?
    who do you give it to
    Where does your work go when it's finished?
    Who depends on you?
    How do you tell the others that it's finished?
    What happens once you've done your bit?
    Who picks it up after you?`),
  E('tools', 'their programs and tools', `
    Which programs or tools do you use?
    What software do you use?
    What system is all of this in?
    What do you use to keep track of things?
    Do you work with spreadsheets?
    Which apps are on your computer?
    What do you do on paper and what on the computer?
    Is there anything on paper?
    How do you keep records?
    What technology do you have?
    What do you have open on your screen all day?
    Can you show me the system you use?
    How do you like the software?
    What tools do you work with?
    Do your programs talk to each other?
    Where do you write things down?
    What do you log into every day?
    What do you use to get your work done?
    which computer programs are you using
    What do you keep your records in?
    Is everything in one system?
    How do you track your work?
    Do you use the computer a lot?
    Where is all that information kept?
    What do you write on?
    How is your tech set up?`),
  E('wrong', 'when something went wrong', `
    When did something last go wrong or get mixed up?
    What went wrong recently?
    Tell me about the last time something fell through the cracks.
    What mistakes happen?
    How often do things get mixed up?
    What gets forgotten?
    Tell me about a day when everything went wrong.
    What was the last mistake that cost you something?
    What usually goes wrong?
    Where do errors happen?
    When was the last time a customer was upset with you?
    What slips through?
    Has anything ever gone badly wrong?
    Tell me about a job that went sideways.
    What breaks most often?
    What do you have to do twice?
    What do you end up fixing?
    Can you remember the last mix-up?
    What was the last screw-up?
    When did you last make a mistake?
    What happened the last time something went wrong?
    Tell me about the last time there was a problem.
    What goes wrong the most?
    What are the most common mistakes?
    What keeps going wrong?
    Has something gone wrong lately?
    Give me an example of something that went wrong.
    When did you last have to apologize to somebody?`),
  E('week', 'what a good week looks like', `
    What would a good week look like?
    What does a perfect day look like for you?
    What would a great week be?
    When do you go home happy?
    What makes a day a good day?
    What would your ideal week be like?
    How would you like things to be?
    What would it look like if everything ran smoothly?
    When was the last really good week, and why?
    What does good look like for you?
    What would make you smile on a Friday?
    Imagine it all works. What is different?
    What does success look like for you?
    When do you feel like you did a good job?
    Describe your dream week.
    What would have to happen for you to say it was a good week?
    How would it be if nothing went wrong?
    What was your best day here?
    What do you wish your days looked like?
    What does a good day look like?`),
  E('works', 'what works well', `
    What works well here? What should stay as it is?
    What are you proud of?
    What should I not touch?
    What are you good at as a company?
    What do you like about working here?
    What do you like about your job?
    What is going well?
    What would you never change?
    What do you do better than others?
    What's the best part of your job?
    What runs smoothly?
    Is there anything you don't want me to change?
    What are you doing right?
    What do you enjoy?
    Why do people stay here?
    What do you want to keep the way it is?
    What are your strengths?
    What is working well?
    what is this company good at
    what should I leave alone
    What works?
    What's good about this place?
    What should stay the same?
    What is the best thing about working here?
    What do you do well?
    What do you love about your work?
    What are you happy with?
    What would you keep?
    Why do you like it here?`),
  E('away', 'when they are away', `
    What happens to your work when you are sick or on vacation?
    Who covers for you when you are out?
    What if you are not here for a week?
    When did you last take a vacation?
    Who does your job when you are away?
    What happens when somebody calls in sick?
    Can anybody else do what you do?
    What would happen if you got hit by a bus?
    How do they manage without you?
    Do you ever get a day off?
    Who fills in for you?
    What piles up while you are gone?
    Who else knows how to do this?
    What happens when you're off?
    Is there a backup for you?
    If you are out sick, who takes over?
    What happens if you take a week off?
    Who steps in when you're not around?
    What if you called in sick tomorrow?
    Who fills in when somebody is out?
    What happens to your job on your day off?
    Could the place run without you for a week?
    who knows your job besides you
    How does it go when you're on vacation?`),
  E('customers', 'what customers say', `
    What do you hear from customers?
    What do customers say about you?
    What do customers complain about?
    What do people like about you?
    Are your customers happy?
    What feedback do you get?
    What do your customers ask for the most?
    What do customers want from you?
    What is the most common complaint?
    How do customers treat you?
    What would your customers want you to fix?
    What are your reviews like?
    Why do customers come back?
    What did the last customer tell you?
    What questions do customers ask all the time?
    Who are your customers?
    Do people ever get angry with you?
    What do your customers think of you?
    What makes customers happy?
    What makes customers unhappy?
    What do you get complaints about?
    What kind of customers do you have?
    How do you get along with the customers?
    What do customers ask you?
    Do customers say nice things about you?
    What annoys your customers?`),
  E('ai', 'AI, and this visit', `
    How do you feel about me being here, or about AI?
    What do you think about AI?
    Do you use ChatGPT?
    Have you tried any AI tools?
    What have you heard about AI?
    Are you worried that a computer will take your job?
    How do you feel about using AI for some of this?
    Would you trust a machine with that?
    What do you think of all this AI stuff?
    What did they tell you about why I am here?
    Is it okay that I am asking all this?
    What was your first thought when you heard about me?
    How do you feel about new technology?
    How do you feel about change?
    Does AI scare you?
    What should AI never do here?
    Are you open to trying something new?
    What are your thoughts on AI?
    How do you feel about artificial intelligence?
    What did your boss say about me?
    Do you know why I'm here?
    Have you ever used a chatbot?
    Would you use AI at work?
    What worries you about AI?
    What could AI do for you?
    How do you feel about automation?
    Are you okay with me asking questions?`),
  E('team', 'who else is here', `
    Who works here, and who does what?
    Who else should I talk to?
    How many people work here?
    Tell me about the team.
    Who are your people?
    How do you all get along?
    What's it like to work with the others?
    Who is the person everybody goes to?
    Who knows the most about how things run?
    Who do you work with the most?
    Who does the rest of the work?
    How big is the team?
    Who runs the place day to day?
    Who is in charge of what?
    What are your coworkers like?
    How are things between you all?
    What are the people here like?
    Who should I speak with next?
    Who are your coworkers?
    Who does what here?
    Who is on your team?
    Who else works here?
    Do people get along here?
    How many of you are there?
    Tell me about your colleagues.
    Who would you say I should talk to?`),
  E('decide', 'who decides', `
    Who decides here?
    Who has the last word?
    Who makes the decisions?
    Who has to say yes to something like this?
    Who signs off on it?
    Who else needs to agree?
    Can you decide that on your own?
    Do you have to ask somebody first?
    What are you allowed to decide yourself?
    Whose call is it?
    Who do you need to get on board?
    How do decisions get made?
    Who approves things?
    Who is the boss?
    Who calls the shots here?
    Who gets the final say?
    Who would make the decision on this?
    Who needs to be convinced?
    Who do I need to talk to about a decision?
    Do you get a say?
    Who else is involved in the decision?`),

  E('why', 'why now', `
    What made you bring someone in now?
    Why now?
    Why did you call me?
    What made you reach out?
    Why am I here?
    What was the last straw?
    What happened that made you look for help?
    Why did you decide to get help?
    What are you hoping I can do for you?
    What do you expect from me?
    What can I help you with?
    How can I help?
    What got you thinking about this?
    What brought this on?
    What do you want to get out of this?
    What's the reason you wanted to talk?
    What made you pick up the phone?
    Why this year and not last year?
    Why did you want a consultant?
    What do you want from me?
    What do you need?
    What can I do for you?
    What do you need help with?
    What are you looking for?
    What problem do you want me to solve?
    Why do you want AI?
    Tell me why you asked me to come.
    What would you like me to do?
    What's the problem, as you see it?
    What are you hoping for?`, true),
  E('worth', 'how they would know that it worked', `
    How would you know in three months that this was worth it?
    What would make you say this worked?
    How will we know if it worked?
    What does success look like for you in this project?
    What would have to change for you to be happy with it?
    In six months, what should be different?
    How would you measure it?
    What number would you look at?
    What would make this a good investment for you?
    When would you say that it was money well spent?
    What would convince you?
    How do you judge whether it was a success?
    What result do you want to see?
    What would you want to be able to say a year from now?
    What would prove to you that it helps?
    How will you judge me?
    What would success look like?
    What would you need to see to keep it?
    How do you measure success?
    What does it have to do to pay for itself?
    What result would make you happy?`, true),
  E('fix', 'the one thing to fix', `
    If we fixed one thing before the end of the year, what should it be?
    If I could fix one thing for you, what would it be?
    What should we start with?
    What's the one thing you want solved?
    What is the most important thing to fix?
    What would you fix first?
    What's your top priority?
    What matters most to you right now?
    If you could change one thing about the business, what would it be?
    Which problem should go away first?
    Where should I look first?
    What would make the biggest difference?
    What are your goals for this year?
    Where do you want to be in a year?
    What would you improve?
    What do you want to change?
    What is your number one problem?
    What is the biggest problem in the business?
    What's the first thing you would change here?
    What do you want to achieve this year?
    What are you trying to achieve?
    What is most important to you?
    If you had one wish for the business, what would it be?
    Where should I start?
    Where would you start if you were me?
    What do you think I should look at?
    What do you need help with?
    What can I help you with?
    How can I help?
    What can I do for you?`, true),
  E('tried', 'what has been tried', `
    What happened with things you tried before?
    What have you tried so far?
    Have you tried to fix this before?
    Did you ever work with a consultant?
    What did you try, and why did it not work?
    Have you bought any software for this?
    Has anybody else tried to solve it?
    Tell me about the last thing you bought that nobody uses.
    What changes have you made in the past?
    What did not work?
    Was there ever a project that failed?
    Have you had bad experiences with this kind of thing?
    What did the last person you hired for this do?
    Have you looked at any solutions already?
    How did the last change go down with the team?
    What have you done about it?
    What have you already done?
    Did you ever try software for this?
    Have you worked with somebody like me before?
    What solutions have you looked at?
    Was there something you tried that failed?
    Have you done anything like this before?`, true),
  E('money', 'what they could spend', `
    What could you spend, and who else has a say?
    What's your budget?
    Do you have a budget for this?
    How much could you spend on this?
    What can you afford?
    How much are you willing to pay?
    What would be too expensive?
    What did you have in mind, money-wise?
    Is there money set aside for this?
    What's a price you would be comfortable with?
    How much would it be worth to you?
    What are you able to invest?
    Would you rather pay once or every month?
    What would you pay to make that problem go away?
    Who decides about the money?
    How do you decide whether to buy something?
    How much money do you have for this?
    What would you be willing to spend?
    How much can you put into this?
    What's the budget for this project?
    How much money is there?
    What price would scare you off?
    What do you spend on things like this?
    how much do you want to spend`, true),
  E('seasons', 'busy and quiet times', `
    When is it busy, and when is it quiet?
    What's your busiest time of the year?
    When are you the busiest?
    Are there slow months?
    How does the year go for you?
    Which months are the hardest?
    What does the busy season look like?
    What happens when it gets busy?
    Is it seasonal?
    Which days are the craziest?
    What time of the day is the worst?
    When does it slow down?
    What do you do in the quiet months?
    How different is summer from winter?
    When is the rush?
    When do you have the least to do?
    What's the quietest time?
    When is your peak season?
    Which month is the best?
    When do you have the most work?
    How does business change over the year?
    What time of year is hard for you?
    Is summer busy for you?
    How's business?
    How is business going?
    How is the business doing?
    How has business been lately?
    How is the shop doing these days?
    Is business good?`, true),
  E('rivals', 'their competition', `
    Who do you compete with?
    Who are your competitors?
    Is there a lot of competition?
    What do the others do that you don't?
    Who else does this around here?
    Where do customers go if they don't come to you?
    Why do people pick somebody else?
    Why do people pick you?
    What makes you different from the others?
    Who takes business away from you?
    Is anybody else taking your customers?
    How do you compare with the big companies?
    Are there new shops in town?
    What are the others charging?
    who are you up against
    who else do customers go to
    Who is your biggest competitor?
    What do your competitors do better?
    Are you losing customers to somebody?
    What's the competition like?
    How are you different from the competition?`, true),
  E('worry', 'what worries them', `
    What do you worry about?
    What keeps you up at night?
    What are you afraid of?
    What worries you about the business?
    What could go wrong with this?
    What is the biggest risk for you?
    What makes you nervous?
    Where do you see the business in five years?
    What do you lie awake over?
    What are you worried about for next year?
    Are you worried about anything?
    What would be the worst thing that could happen?
    What concerns do you have about this?
    How is business?
    How is the company doing?
    Are you making the money you want to make?
    What are your biggest worries?
    What scares you?
    What could hurt the business?
    What would happen if nothing changed?
    What are your concerns?
    What is the worst that could happen?
    What is on your mind these days?`, true),
];
export const ordinaryLabel = (id) => ORDINARY.find((e) => e.id === id)?.label ?? id;
