// The partner story, one question at a time. Every promise comes from InteractUp's own website.
// The two papers are worked examples with made-up names, and say so on the page.
import { CHAPTER, HIRE } from './partner.js';
export const STORY = {
  college: { who: 'For colleges', a: ['Your campus', 'gets a stage.'], why: 'Bright students still freeze when it’s time to speak. An InteractUp chapter gives every stream a place to practise, right on your campus.',
    get: [['Your own chapter', 'Practice, right on campus'], ['Competitions', 'For every stream you teach'], ['Company projects', 'Real work to show in placements'], ['Internships', 'Planned around your timetable']],
    b: ['Confident students.', 'A campus people', 'hear about.'], so: 'Students leave with confidence, teamwork and real projects to show. After a Delhi trip, you also get a written summary like this one.', ok: 'Leaders from Bain, Paytm and Volvo India have already spoken at InteractUp.', go: [['Start chapter', CHAPTER], ['Plan trip', '#colleges']] },
  brand: { who: 'For brands', a: ['Your brand', 'gets a team.'], why: 'No need to hire in every city. Send one brief, and we train the students and send them out, from big metros to smaller cities.',
    get: [['Store audits', 'See your shop as customers do'], ['Student research', 'Hear what young buyers think'], ['Campus launches', 'Students try your product'], ['Your competition', 'We bring the crowd and the jury']],
    b: ['Eyes in every', 'city you pick.', 'Honest answers.'], so: 'Every audit comes back written up like this. And you meet good young talent before anyone else does.', ok: 'Mystery, stock and fixed asset audits: InteractUp students have already done all three.', go: [['Write brief', '#companies'], ['Message us', HIRE]] }
};
export const PAPER = {
  college: { t: 'Group summary', n: 'Bluebird College', m: '40 students, 3 days in New Delhi', rows: [['Speaking up', 88], ['Working together', 81], ['Selling an idea', 74], ['Planning time', 52]], good: 'Pitching to people they had never met.', grow: 'Finishing before the clock does.' },
  brand: { t: 'Mystery audit', n: 'Mango Lane Stores', m: '20 stores, 5 cities', rows: [['Greeted at the door', 85], ['Shelves full', 90], ['Price tags right', 60], ['Bill offered', 75]], good: 'Pune: every shelf full, all day.', grow: 'Price tags missing in 8 of 20 stores.' }
};
