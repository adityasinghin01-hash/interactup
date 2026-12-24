// What each kind of visitor sees. Every promise here is taken from InteractUp's own website (partner section, live projects, Delhi immersion page). Nothing is invented.
const WA = 'https://wa.me/918383848516?text=', wa = t => WA + encodeURIComponent(t), JOIN = 'https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0';
export const CHAPTER = wa('Hi InteractUp team, we are from a college and want to open an InteractUp chapter on our campus. What do you need from us?'), HIRE = wa('Hi InteractUp team, we are a company and want to work with your students. Can we talk about what we need?');
export const WHO = ['student', 'college', 'brand'];
// the first screen
export const HERO = {
  student: { h: 'Everyone’s looking at you.', p: 'That’s the scary part. At InteractUp, students across India practise in front of each other until it stops being scary. Free to join.', n: 'You’re the yellow one. Talk and watch them react. Nothing is recorded.' },
  college: { h: 'Put your campus on stage.', p: 'Partner with InteractUp and your students get speaking events, competitions, live company projects and internships, on their own campus.', n: 'Start chapter opens WhatsApp with your message already written.', a: ['Why partner', '#partner'], b: ['Start chapter', CHAPTER] },
  brand: { h: 'Put students on the job.', p: 'Partner with InteractUp and a trained student team does your store audits, stock checks, research and campus launches, in cities across India.', n: 'Pick the job, pick the cities, and the brief writes itself.', a: ['Why partner', '#partner'], b: ['Write brief', '#companies'] }
};
export const GO = { student: ['Join free', JOIN], college: ['Start chapter', CHAPTER], brand: ['Send brief', '#companies'] };
// the three questions a partner asks, answered in order
export const DEAL = {
  college: { tag: 'For colleges', h: 'Your students get a stage. Your campus gets noticed.', why: 'Students from every stream already practise here every week: fluency sessions, debates and mock interviews. A partnership brings that to your campus.',
    get: [['Your own chapter', 'Students practise without leaving campus'], ['Competitions', 'Soft skills and leadership, in every stream'], ['Live company projects', 'Real work to talk about in placements'], ['Internships by subject', 'Planned around your timetable'], ['Delhi trips', 'You get a written summary of your group’s strengths']],
    so: 'More confident students, closer ties with companies, and a campus people hear about.', a: ['Start chapter', CHAPTER], b: ['Plan trip', '#colleges'] },
  brand: { tag: 'For brands', h: 'One brief. A trained student team in many cities.', why: 'We train the students, then send them out, from big metros to smaller cities. You send one brief, whatever the job.',
    get: [['Mystery audits', 'See your stores the way customers do'], ['Stock and asset checks', 'Know what’s really there, site by site'], ['Student research', 'Hear what young customers think'], ['Campus launches', 'Students try your product first-hand'], ['Your own competition', 'We find the problem, the crowd and the jury']],
    so: 'Eyes in the cities you pick, honest answers from young customers, and an early look at new talent.', a: ['Write brief', '#companies'], b: ['Message us', HIRE] }
};
// how it goes: the same road, three different walks
export const HOW = {
  student: { p: 'Follow the yellow one. Four steps, start to first win.', s: [['Say hi', 'Join the WhatsApp group. It’s free.'], ['Pick a circle', 'Four to twelve people who want the same thing.'], ['Take a turn', 'There are debates and JAM rounds every weekend, plus open rounds.'], ['Move up', 'Win and your level rises. Lose and it stays.']] },
  college: { p: 'From your first message to a campus that gets noticed.', s: [['Say hi', 'Message us. Tell us your streams and how many students.'], ['Plan together', 'We fit events, projects and internships to your timetable.'], ['Students perform', 'They speak, compete and work on live company projects.'], ['Campus shines', 'Students leave with real experience, and your campus gets seen.']] },
  brand: { p: 'From your brief to an answer you can use.', s: [['Send brief', 'Tell us the job and the cities on this page.'], ['Meet the team', 'We pick and train the students for your job.'], ['Work begins', 'They visit the stores, the sites or the campuses.'], ['Get results', 'Audits come back written up, and you’ve seen good students at work.']] }
};
export const FAQS = {
  student: [
    ['Does it cost anything?', 'Practice and the circles cost nothing. LinkedIn Branding is ₹2,500, and college trips to Delhi start at ₹3,000 per student per day.'],
    ['What if I’ve never been on a stage?', 'Then it’s for you. Fluency Sessions take four people at a time, and the theatre group welcomes complete beginners.'],
    ['Do I have to be in Delhi?', 'No. Most of it happens online, and there have been meetups in Bangalore too.'],
    ['Can I join after college?', 'Yes. InteractUp Professionals has city meetups and a referral group for people who already work.'],
    ['Can my college join too?', 'Yes. Show your college this page and tap College at the top. It explains what a campus gets, and starts the message for them.']],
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
