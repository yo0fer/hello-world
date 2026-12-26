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
    What should I know about this place?
    What do you take care of around here?
    What is your position?
    What's your job title, and what does it really mean?
    What do they pay you for?
    Which part of the business is yours?
    What do you handle, and what do the others handle?
    What do you look after?
    What are your duties?
    What would go undone if you did not do it?
    Give me the short version of what you do.
    What falls under you?
    How do you earn your money here?
    What are you busy with on a normal Tuesday?
    What do you deal with every day?
    Which hats do you wear?
    What's a shift like for you?
    your job in one sentence?
    What did they hire you for?
    If I shadowed you for a day, what would I see?
    If I followed you around, what would I see you do?
    Could I watch you work for a while?
    Show me what you do.
    What's your function in the business?
    What is this business all about?
    What do you sell?
    What does your company do?
    If I asked your boss what you handle, what would they say?
    Could you tell me a little about your position?
    Are you the one in charge of anything special?
    What is it that you take care of?`),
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
    What was your last working day like?
    Do you remember what you did on your last day at work?
    What was on your plate yesterday?
    Go back to yesterday morning. What happened, one thing after the other?
    What did you work on this morning?
    What did you deal with yesterday?
    Which jobs did you do yesterday, and in what order?
    Give me yesterday, minute by minute.
    Tell me about Friday. What did you do?
    How was your Monday?
    What came up yesterday?
    What have you worked on since this morning?
    What did you finish yesterday, and what did you not get to?
    Was yesterday a normal day?
    Recall your last day here. What was it like?
    Could you take me through the last day, step by step?
    What did you spend your time on yesterday?
    How did the past few days go?
    What happened here today?
    Who did you talk to yesterday, and about what?
    When you think back to last week, what did you do?
    How did your last day of work go?
    How did your last working day go?
    How did it go yesterday?
    What did you get up to yesterday?
    how was this week for you
    Friday, what you did?
    What's been on your desk lately?
    Could you take me through yesterday from start to finish?
    Can you remember what you did on your last working day?`),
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
    What do you check first?
    What is on your list when you arrive?
    What do you do right after you walk in?
    You turn on the lights. And then?
    What happens in your first ten minutes here?
    How do you kick off the day?
    When you sit down in the morning, what do you open?
    What is your routine in the morning?
    Do you have a morning routine?
    Coffee first, or work first?
    When does your shift begin?
    Who is here first?
    What do you find when you come in?
    What do you do before the first customer comes?
    When you clock in, where do you go first?
    How does the day get going?
    Is there a meeting in the morning?
    Which hours do you work?
    What are your hours?
    When do you open and when do you close?
    If I came by at opening time, what would I see?
    How do you get ready for the day?
    Take me from unlocking the door.
    What time do you show up and what happens then?
    mornings, what do they look like
    If I shadowed you for a morning, what would I see?`),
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
    How did you learn this trade?
    How many years are you here already?
    What did you work as before?
    What was your previous job?
    When did they hire you?
    How long has this been your job?
    Are you new here?
    Were you here from the beginning?
    How did you find this job?
    How did it all start?
    When did you open the business?
    Did you take over the business from somebody?
    Did your parents do this too?
    What is your story?
    Where did you learn all this?
    What did you do in your last job?
    What made you pick this trade?
    Since when does this shop exist?
    How old is the company?
    Did you grow up around here?
    How long are you on the team?
    What has changed since you started?
    Tell me your career in two sentences.
    How did you become the owner?
    How long you been here?
    What were you doing before this gig?
    you work here many years?
    Is this your first job in this line?`),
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
    What is the slowest part of your work?
    Where does most of your working day go?
    What do you waste hours on?
    What swallows your week?
    What is the biggest time sink?
    What takes ages?
    Which chore drags on and on?
    How many hours a week go into paperwork?
    What keeps you here after closing?
    What is the bulk of your work?
    What do you spend all day doing?
    Which part of the job eats up your hours?
    What takes up your whole morning?
    What are you working on when everybody else has gone home?
    Which job needs the most hours?
    What steals your time?
    Do you work a lot of overtime, and why?
    What could go faster?
    What do you do over and over again?
    Which work repeats itself every day?
    What takes more time than people think?
    What would you do if you had more time?
    Is there enough time to get everything done?
    What burns the most time in a week?
    What never gets finished?
    What eats up most of your day?
    biggest time suck?
    What keeps you here late?
    what you spend most time doing
    Which part of the job eats up most of your hours?
    Where does most of your day go?`),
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
    What bothers you these days?
    What part of the work would you rather skip?
    What makes you sigh when you see it coming?
    What are you sick of?
    What are you tired of?
    What can't you stand?
    What makes you roll your eyes?
    What makes you swear?
    What ruins your day?
    What kills your mood at work?
    What is the ugly part of the job?
    What are you fed up with?
    Which job does nobody want to do?
    Is there something that gets you angry every time?
    What do you moan about after work?
    What do you and your coworkers grumble about?
    What is no fun at all?
    What is unpleasant about your work?
    What would you complain about if the boss was not listening?
    What do you avoid?
    What wears you out?
    What makes you groan?
    Which part of it is a drag?
    What rubs you the wrong way?
    What feels harder than it should be?
    What is not going well?
    What's the trouble here?
    Anything that is not running well?
    What drives you nuts?
    what's the worst part
    Is something bugging you lately about work?
    Which things are a real pain in the neck?
    What drives you up the wall here?`),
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
    Where would you start if you were me?
    If I gave you a helper for free, what would they get to do?
    What would you like to get off your desk?
    What would you give to an intern?
    Which work would you pass on to somebody else?
    What could you do without?
    Which task would you not miss?
    What would you leave to a computer?
    If you could clone yourself, what would the clone do?
    What would you pay somebody to do for you?
    What would you outsource?
    What should a machine do for you?
    Is there something you would gladly say goodbye to?
    Where could you use a hand?
    Where do you need support?
    What would take some load off you?
    What can we take over for you?
    If something did your boring work overnight, what would it be?
    What would you skip if nobody noticed?
    Which work should not be your work at all?
    What would make your life easier?
    Three wishes for your job. What are they?
    What would you improve here?
    Any ideas what could be done better?
    What would you do differently if you ran the place?
    If you had a helper tomorrow, what would you give them?
    where could you use a hand
    Which part of the job would you happily pass to somebody else?
    Would some extra support make a difference anywhere?
    If you had a helper, what would they get to do?`),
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
    What do you need from others to do your job?
    How do you know which job comes first?
    Where do you look to see what is left to do?
    How do you keep track of what is still open?
    Where can you see what is still pending?
    How do you remember what you still have to do?
    Do you keep a to-do list?
    What does your list look like?
    How do you hear about new work?
    Who assigns the work?
    How do you know what needs your attention?
    What is next on your list, and who put it there?
    In what order do you do things?
    How do you sort the urgent from the rest?
    How do you make sure that nothing is left undone?
    How do you know who is still waiting for you?
    How do you stay on top of everything?
    What does your pile look like in the morning?
    How is the work divided up?
    Who plans the work?
    How do you get told that something is ready for you?
    How do you know what comes in today?
    What do you wait for before you can start?
    What are you waiting on most of the time?
    Do you ever have to chase somebody to get your work done?
    Who do you have to ask before you can go on?
    How do you know what's next?
    how u keep track of stuff
    Is there a list of unfinished jobs somewhere?
    You finish something. Then what do you look at?
    How do you keep track of who still needs an answer?`),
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
    Who picks it up after you?
    To whom does it go when you finish?
    What does the next person need from you?
    And when you are finished, who gets it?
    What do you do with it once it is ready?
    Who gets your notes?
    How do you pass it along?
    Do you tell anybody when you are done?
    Who has to know that you are finished?
    Who receives it after you?
    Whose desk does it land on?
    How do they learn that it is ready?
    Do you send it to somebody, or do they come and get it?
    Who does the next part?
    When your bit is done, what is left to do?
    Who relies on what you do?
    What gets lost between you and the next person?
    How does the handoff work?
    Who do you work hand in hand with?
    What do you leave for the next shift?
    Who do you report to when it is done?
    Where does it end up?
    Once you're done, where does it go?
    how does the next person know it's ready
    You finish your bit, you tell someone or they just notice?
    after you, who?
    Who do you hand things over to?
    What does the next person need?`),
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
    How is your tech set up?
    Do you keep that in a computer or on paper?
    Which software is running this place?
    What do you write down, and where?
    Where do you jot things down?
    What do you type into?
    Is that in a notebook or in a program?
    What's on the whiteboard?
    Do you use sticky notes?
    Which lists do you keep?
    Do you have a calendar that everybody can see?
    Where can I see all the information?
    Where would I look that up?
    How are things filed here?
    What do you work with, a laptop, a phone, paper?
    What is your setup?
    Which apps do you have on your phone for work?
    Do you work with Google or with Microsoft?
    Do you have a database?
    What do you copy from one place to another?
    What do you enter twice?
    Is there anything you type in twice?
    Can you export that?
    What equipment do you use?
    How good are you with computers?
    Do you like the program you work with?
    Where do the numbers come from?
    Do you track that anywhere?
    Which records do you keep?
    Do you write that down somewhere?
    What software are you using these days?
    what apps on the phone for work
    If I wanted to find last month's info, where would I dig?
    Which programs do you have open on your screen?`),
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
    When did you last have to apologize to somebody?
    When did you last say sorry to a customer?
    What do you have to redo?
    What do you have to do over again?
    What was the worst thing that happened lately?
    Tell me about your last disaster.
    What was the last big mess?
    Which blunder still hurts?
    What got lost recently?
    Has something important been missed?
    What falls apart when it gets hectic?
    Tell me about a bad day here.
    What was the last fire you had to put out?
    What do people forget the most?
    Do you ever lose track of something?
    What surprises do you hate?
    What was late the last time?
    Any mishaps lately?
    What was the last thing that broke down?
    Where does it go off the rails?
    When did somebody last get angry here, and why?
    What embarrassing thing happened?
    Do you ever get things wrong?
    What do you have to correct all the time?
    Were there problems last week?
    Did you ever lose a customer because of a mistake?
    What almost went wrong?
    When it is busy, what gets forgotten?
    When did something last slip through the cracks?
    what gets forgot a lot
    Tell me about a time the ball got dropped.
    Where do errors usually creep in?
    Tell me about the last thing that went wrong.`),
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
    What does a good day look like?
    How would things look in a perfect world?
    What would make your week better?
    What is paradise for you at work?
    Paint me a picture of the ideal day.
    On a really good day, what is different?
    When do you leave with a smile?
    When are you satisfied with your day?
    If everything went according to plan, what would your day look like?
    How should it be?
    What would a relaxed week look like?
    What do you look forward to?
    What would make you happy here?
    What does a great shift look like?
    When did you last think, that was a good day?
    What would you do with a week without problems?
    How do you know that the day went well?
    What is your idea of a smooth day?
    What was the best week you ever had here?
    If I came back in a year and everything was great, what would I see?
    How would you like to work?
    What would a great day look like to you?
    what makes you go home happy
    best kind of week?
    In a perfect world, how would a Tuesday go?`),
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
    Why do you like it here?
    What is running fine already?
    What are you really good at?
    What should I leave exactly as it is?
    What would be a shame to change?
    What do you want to hold on to?
    What is the secret of this place?
    What do you brag about?
    What are the good sides of your job?
    What part of your day do you like the most?
    What gives you energy at work?
    What is fun about your work?
    What is easy for you?
    Which part never makes trouble?
    What do you have under control?
    What is going right?
    What are you doing better than last year?
    What keeps you here after all these years?
    What makes this a good place to work?
    What would you miss if you left?
    Is there a part that just works?
    What do you want nobody to touch?
    What are you happy about?
    Any good news?
    What is your favorite part of the day?
    What's going right around here?
    what do you like about the job
    Which parts run like clockwork?
    What are you proud of in how you all do things?
    What would you never want to change?`),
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
    How does it go when you're on vacation?
    Who does your stuff when you are on holiday?
    What happens if you are out for two weeks?
    What falls apart when you are not here?
    What happens when you call in sick?
    Who is your replacement when you are gone?
    Who stands in for you?
    Do you have a substitute?
    What if you quit tomorrow?
    What would they do if you won the lottery and left?
    How often are you off?
    When was your last day off?
    Can you take time off without your phone?
    Do they call you on vacation?
    What do you find on your desk after a vacation?
    Who has the keys when you are gone?
    Who else could do this?
    Is there somebody who can take your place?
    If you broke your leg, who would do this?
    What only you can do?
    Which things are only in your head?
    What if somebody leaves the company?
    Do you ever get to take a break?
    Who does it on your free day?
    What if two of you are out at the same time?
    What happens if you get the flu?
    can you take vacation easy
    Does anybody else know how to do your stuff?
    Last time you were gone, how did they manage?
    What falls apart when you call in sick?`),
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
    What annoys your customers?
    What do people praise you for?
    What do your clients nag about?
    What do clients grumble about?
    What makes people leave a bad review?
    What do folks say when they leave?
    Do you get thank-you notes?
    What is the nicest thing that a customer said?
    What do people moan about?
    What was the last complaint?
    How often does somebody complain?
    What do the people who come here care about?
    What do people want to know when they talk to you?
    What are the people like who come in here?
    What do customers wish you did better?
    What do they not like about you?
    Do your customers come back?
    Have you ever asked your customers what they think?
    What would a customer tell me about this place?
    How do customers feel about the service?
    When are customers disappointed?
    What do they ask you over and over?
    What is your reputation in town?
    What are people unhappy about?
    What do customers love about you?
    What is the typical customer like?
    Why does a customer leave?
    What do folks complain about?
    what do customers ask you the most
    How do clients feel about the service, honestly?
    What questions do you answer over and over?`),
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
    Are you okay with me asking questions?
    Did you ever use an AI assistant?
    Do robots scare you?
    Do you talk to Siri or Alexa?
    What do you make of artificial intelligence?
    Would you let a computer answer your customers?
    What goes through your head when you hear AI?
    Do you believe in this AI thing?
    Are you a computer person?
    Do you like gadgets?
    Would you be okay with a program doing part of your work?
    Are you nervous about me being here?
    Do you mind that I look around?
    Do you think I want to replace you?
    Is anybody here against AI?
    Does anybody here use AI already?
    What would you want an AI to do for you?
    What should a computer never do?
    Has anybody shown you how AI works?
    Are you skeptical about this?
    Do you trust computers?
    How did you feel when you heard that a consultant is coming?
    Any experience with chatbots?
    What did people say about this project?
    Would the team go along with something new?
    Does me being here make you nervous at all?
    you think robot will take job?
    Honest opinion, is this consulting stuff a waste of your time?`),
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
    Who would you say I should talk to?
    Who are the people I will meet here?
    Which colleague should I see next?
    Can you introduce me to the others?
    Who else is here today?
    What are the names of the people here?
    How many employees do you have?
    Who sits over there?
    Who do you like working with?
    Is the mood good here?
    Who has been here the longest?
    Who would know more about that?
    Who could tell me more?
    Is there somebody I should not miss?
    Who works in the back?
    Do you like your coworkers?
    Are you all friends?
    Is there ever a fight between you?
    Who helps you the most?
    How do you talk to each other during the day?
    Do you have staff meetings?
    Who should I go see after this?
    Which people are important here?
    Do you have enough people?
    Are you short of staff?
    How many are you?
    Who are you working with?
    Who else is on the crew?
    do you all get along
    Is there somebody who knows the most about how things run?
    who work with you`),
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
    Who else is involved in the decision?
    Who has to agree before you can buy something?
    Can you say yes to this yourself?
    Who gives the green light?
    Who can say no to this?
    Whose permission do you need?
    Do you need an approval for that?
    What can you do without asking anybody?
    Who do I have to convince?
    Who holds the purse strings?
    If you have an idea, who has to like it?
    How long does it take until something gets decided here?
    Who would sign a contract with me?
    Who is in charge here?
    Do you decide alone or together?
    Is it up to you?
    Can you change something here on your own?
    Who gives the orders here?
    Who does your boss listen to?
    Who has the authority to change that?
    If two of you disagree, who wins?
    Do you talk big things over with somebody?
    Does your family have a say in it?
    Who will have the final decision?
    Who has the final say?
    who's the boss on spending
    Can you make that call yourself?
    When there's a judgment call, who do you run it by?
    Can you say yes to this?`),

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
    What are you hoping for?
    What made you write to me?
    What is the reason that you want help now?
    What is this about?
    What's this all about?
    So, what's going on?
    What triggered this?
    What changed, so that you want help?
    Why not earlier?
    What made you think of me?
    How did you come up with the idea to get a consultant?
    What did you have in mind when you wrote to me?
    What should I do for you, in your own words?
    What do you hope will come out of this?
    What would you like to talk about?
    What brings me here?
    What seems to be the problem?
    Is there something urgent?
    What finally made you do something about it?
    Where does it hurt?
    Why does this matter to you now?
    What are your expectations?
    What should be different after I leave?
    Tell me in your words what you need.
    Is there a problem that made you call?
    How did you get the idea of using AI?
    What made you reach out now?
    what happened that you called us
    What's going on that made this the right time?
    I'd love to hear what prompted you to ask for assistance.`, true),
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
    What result would make you happy?
    What has to happen so that you say it was worth the money?
    When will you be happy with my work?
    How would you see a difference?
    How will you notice that it helps?
    What would you count as a success?
    What do you want to have at the end?
    What would have to be better in three months?
    What does a good result look like to you?
    How do we check that it works?
    What would you tell a friend if this went well?
    What would make you regret this?
    Which figure should go up or down?
    What is your target?
    When does it pay off for you?
    What would make you say, let's do more of this?
    How fast do you need to see something?
    What is a win for you?
    At what point would you stop the project?
    What should I promise you?
    What must the result be so that you are satisfied?
    How will you decide if I did a good job?
    What do you need to see to believe it?
    How will you know this paid off?
    In six months, what should be different for this to count?
    What number would you watch to judge if we did good?
    How do we measure whether I actually helped?
    What has to happen so that it was worth it?`, true),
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
    What can I do for you?
    Which problem would you solve first?
    What is burning the most?
    Where does the shoe pinch?
    What is the most urgent thing?
    What would you tackle first?
    If only one thing gets better, which one should it be?
    What needs to change around here?
    Which improvement would you notice right away?
    What is number one on your wish list?
    What should be better by next year?
    What is your main goal?
    What is holding the business back?
    What costs you the most money right now?
    Where do you lose money?
    Where is the most room for improvement?
    What are your plans?
    What is the next big step for you?
    What do you want to work on first?
    What has the highest priority?
    What should not wait any longer?
    What do you want to get better at?
    What is your vision for this place?
    What is the one thing that would change everything?
    Do you want to grow?
    If you could only change one thing, what is it?
    Which headache do you want gone before all the others?
    Magic wand, one problem. Pick.
    most important problem for you?`, true),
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
    Have you done anything like this before?
    What did you already do against it?
    What have you tried before I came?
    Were there other attempts?
    Who has helped you with this before?
    Did you hire somebody for this already?
    Did you ever pay for something that did not help?
    Is there software you bought and never used?
    What has helped so far, and what has not?
    Did you give up on something?
    What did you do about it last year?
    Have you talked to other consultants?
    Did you test anything?
    What went wrong with the last solution?
    Have you ever worked with an agency?
    Is this the first time that you are looking for help?
    What ideas have you had yourself?
    Did you ever start something like this and stop again?
    Have you changed anything already?
    Do you have bad memories of a computer project?
    What did you learn from the last try?
    What would you not do again?
    Have you taken a stab at solving this before?
    you try something already?
    Has anyone else come in to help with this?
    Any old fixes that fizzled out?`, true),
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
    how much do you want to spend
    What is the most you would pay?
    What may it cost?
    Where is your limit?
    What is the upper limit?
    What is your price range?
    How expensive can it be?
    How much is in the pot for this?
    Do you have some money to invest?
    What did you plan to spend?
    What do you want to pay per month?
    Is a few hundred dollars okay?
    What would you say to a thousand dollars?
    Are we talking about hundreds or thousands?
    What is it worth to you if this problem goes away?
    Do you have to ask the bank?
    What do you pay for your software now?
    Would you pay for something like this?
    Is money tight right now?
    What kind of money are we talking about?
    Let's talk about money. What works for you?
    What's your spending limit?
    Do you have cash for a project?
    What's your budget for this?
    ballpark on money?
    I hate to ask, but what can you afford here?
    If the answer cost two thousand dollars, would that fly?`, true),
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
    Is business good?
    When do you have the most customers?
    When is the place full?
    When is it empty here?
    How are sales?
    Is the business growing?
    Are you making good money?
    How many customers do you have on a normal day?
    Is it always this quiet?
    Is it always this busy?
    What is a slow day for you?
    How does the weather change things for you?
    What happens around Christmas?
    Do you have more work in the winter or in the summer?
    Are weekends different?
    Which weekday is the strongest?
    Compared with last year, how are things?
    Are there ups and downs during the year?
    How was last year for you?
    Is it getting better or worse?
    How's trade?
    How many hours are you open in the busy season?
    When do you need extra people?
    How is it going with the business?
    Do you make a profit?
    What does a normal month look like in sales?
    When's your crazy time of year?
    slow months?
    Are sales up or down compared to last year?
    What's summer like around here versus winter?
    Which months are the hardest for you?`, true),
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
    How are you different from the competition?
    Which other shops do your customers go to?
    Where do people go instead?
    Is there another one like you in town?
    What sets you apart?
    What do you have that the others don't?
    Do the big chains hurt you?
    Do people buy online instead?
    Who is cheaper than you?
    Why should I come to you and not go next door?
    Who is your toughest opponent?
    How do people choose between you and somebody else?
    What can the others do better?
    Do you lose jobs to others?
    Who opened up near you?
    What makes people choose you?
    Are you the only one around here?
    Do you watch what the others do?
    Do you know what the others charge?
    What's special about you?
    Who do your customers compare you with?
    How do you stand out?
    Who is the best in town?
    Who else in town does what you do?
    any competition?
    Is there a big chain breathing down your neck?
    How do your prices stack up against the other guys?`, true),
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
    What is on your mind these days?
    What gives you sleepless nights?
    What is your greatest fear?
    What troubles you?
    What weighs on you?
    What is heavy on your shoulders?
    What do you think about in the middle of the night?
    Do you ever think about closing?
    What are you scared of?
    Is the business safe?
    What if it goes on like this?
    What would break the business?
    What could bring you down?
    What do you see coming that you don't like?
    Are you afraid of losing somebody?
    What happens to the shop when you retire?
    How do you see the future?
    Do you have doubts about this?
    What makes you unsure about this project?
    What would be a disaster for you?
    What stresses you about running a business?
    What do you not sleep over?
    What do you talk about at home when you talk about the shop?
    biggest concern right now?
    what make you afraid for the shop
    Are you losing sleep over anything?
    What gives you a sleepless night?`, true),
];
export const ordinaryLabel = (id) => ORDINARY.find((e) => e.id === id)?.label ?? id;
