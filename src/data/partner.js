// What each kind of visitor sees. Every promise here is taken from InteractUp's own website (partner section, live projects, Delhi immersion page). Nothing is invented.
const WA = 'https://wa.me/918383848516?text=', wa = t => WA + encodeURIComponent(t), JOIN = 'https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0';
export const CHAPTER = wa('Hi InteractUp team, we are from a college and want to open an InteractUp chapter on our campus. What do you need from us?'), HIRE = wa('Hi InteractUp team, we are a company and want to work with your students. Can we talk about what we need?');
export const WHO = ['student', 'college', 'brand'];
// the first screen
export const HERO = {
  student: { w: 'you.', p: [['InteractUp', 'is where students practise speaking, compete and do real company projects.'], ['Colleges', 'get a chapter, events and internships on campus.'], ['Brands', 'get trained student teams in the cities they pick.']], n: 'You’re the yellow one. Nothing is recorded.' },
  college: { w: 'your campus.', p: 'Turn quiet students into confident ones. Partner with InteractUp and get your own chapter, competitions, internships and live company projects, right on campus.', n: '', a: ['Why partner', '#p-college'], b: ['Start chapter', CHAPTER] },
  brand: { w: 'your brand.', p: 'See what your customers really see. Partner with InteractUp and trained student teams run your store audits, research and campus launches, in the cities you pick.', n: '', a: ['Why partner', '#p-brand'], b: ['Write brief', '#companies'] }
};
export const GO = { student: ['Join free', JOIN], college: ['Start chapter', CHAPTER], brand: ['Send brief', '#companies'] };
// how it goes: the same road, three different walks
export const HOW = {
  student: { p: 'Follow the yellow one. Four steps, start to first win.', s: [['Say hi', 'Join the WhatsApp group. It’s free.', 'Free, on WhatsApp', 'b'], ['Pick a circle', 'Four to twelve people who want the same thing.', 'Four to twelve people', 2], ['Take a turn', 'There are debates and JAM rounds every weekend, plus open rounds.', 'Every weekend', 6], ['Move up', 'Win and your level rises. Lose and it stays.', 'Lose and it stays', 1]] },
  college: { p: 'From your first message to a campus that gets noticed.', s: [['Message us', 'Tell us your streams and how many students.', 'Your streams and size', 'b'], ['Fit your timetable', 'We plan events, projects and internships around classes.', 'Planned around classes', 2], ['Students compete', 'They speak, compete and work on live company projects.', 'And do company projects', 1], ['Campus gets seen', 'Students leave with real experience. Companies meet your campus.', 'By companies and colleges', 0]] },
  brand: { p: 'From your brief to an answer you can use.', s: [['Send brief', 'Tell us the job and the cities on this page.', 'The job and the cities', 2], ['Students get trained', 'We pick and train a team for your job.', 'One team for your job', 'c'], ['Stores get visited', 'They go to your stores, sites or campuses.', 'Shops, sites or campuses', 4], ['Report comes back', 'Audits come back written up, and you’ve seen good students at work.', 'What they saw, written up', 5]] }
};
export const FAQS = {
  student: [
    ['Does it cost anything?', 'Practice and the circles cost nothing. LinkedIn Branding is ₹2,500, and college trips to Delhi start at ₹3,000 per student per day.'],
    ['What if I’ve never been on a stage?', 'Then it’s for you. Fluency Sessions take four people at a time, and the theatre group welcomes complete beginners.'],
    ['Do I have to be in Delhi?', 'No. Most of it happens online, and there have been meetups in Bangalore too.'],
    ['Can I join after college?', 'Yes. InteractUp Professionals has city meetups and a referral group for people who already work.'],
    ['Can my college join too?', 'Yes. Show your college this page and tap Colleges at the top. It explains what a campus gets, and starts the message for them.']],
  college: [
    ['Why should our college partner?', 'Your students get speaking events, competitions, live projects and internships on campus, and other colleges and companies get to see your campus.'],
    ['Which students is it for?', 'Every stream: engineering, medical, law, management, commerce and arts.'],
    ['What does it cost?', 'Delhi trips start at ₹3,000 per student per day, with stay, meals and trainers included. For a chapter, ask the team on WhatsApp.'],
    ['Do we have to be in Delhi?', 'No. A chapter runs on your own campus. Only the immersion trips happen in Delhi.'],
    ['What do we take home from Delhi?', 'A written summary of your group: what they are strong at, and where they can grow.']],
  brand: [
    ['Why should our brand partner?', 'You get one trained student team for audits, research, launches and competitions, in as many cities as you need.'],
    ['Have you done this before?', 'Yes. Mystery audits, fixed asset audits and stock audits are all past live projects.'],
    ['Which cities can you cover?', 'Delhi NCR, Mumbai, Bengaluru, Pune, Kolkata and smaller cities. Pick yours on the map above.'],
    ['What does it cost?', 'It depends on the job and the cities. Send a brief on WhatsApp and ask for a quote.'],
    ['Can you run a competition for us?', 'Yes, from start to finish: the problem, the campus outreach and a jury from industry.']]
};
