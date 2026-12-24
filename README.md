# InteractUp

A redesign of [interactup.in](https://interactup.in) for the InteractUp Nexus National Hackathon.

**Live:** https://interactup-together.vercel.app (add `?fresh` to see the first visit again)

**Everyone's looking at you.** InteractUp exists because of that feeling, so the site starts with it. The page holds a 3D crowd made from the speech bubbles in InteractUp's logo, and they all look at your cursor. You are the yellow one. Talk out loud and they react. As you scroll, they change into whatever each section needs.

## What's on the page

| Section | What you can do |
|---|---|
| Everyone's looking at you | Move the cursor and the crowd turns to watch you. Press **Say something** and the crowd reacts to your voice (the browser only measures loudness; nothing is recorded or sent). |
| They came to talk | One poster stands in the middle with its speaker's name; drag, tap or use the arrow keys for the next. An audience sits in front and cheers each time. |
| Say anything for a minute | The yellow one pulls the cord and the lights go down. JAM practice: roll a surprise topic, start a 60-second timer, or hear a real member do it first. |
| Find your people | Four 3D rooms (Stage, Careers, Startups, Wellbeing) with 13 real groups. Pick a room and the yellow one hops in and takes the empty place; each group says when it meets and has a join link. |
| Grab a sign | Competitions open today, read from InteractUp's public Unstop page. The crowd under each sign scales with its sign-ups. One tap adds a reminder to Google Calendar. |
| How it goes / The people running it | The yellow one hops along a road with four stops and ends on the podium. Then the National Core Committee 2026 to 2027 (tap a face). |
| Bring your campus to Delhi | Trip planner: batch size and days; a bus drives the route on a drawn Delhi map while the price updates. |
| Need students on the ground? | Companies pick a job and tap cities on a 3D map of India; a team of students runs to each city, the brief is written for them and goes to InteractUp's WhatsApp. |
| Hands up / Now they're here for you | Questions asked by the crowd; type your name and the crowd spells it. |

The loading screen is the start of the story: faces arrive around the yellow one as the files really arrive, every picture is ready before the page opens, and then the yellow one jumps to its place in the first scene.

Every scene plays once and then stays finished, also when you scroll back up or refresh. Phones get their own layout on the same link. Returning visitors get "Look who's back" and a **Continue** button. With reduced motion turned on, nothing is pinned or animated by scroll.

## Run it

```
npm install
npm run dev        # http://localhost:5202
npm run build      # then: npm run preview -> http://localhost:5197
npm run headers    # after changing inline script or style in index.html: rewrites the security headers
npm run snapshot   # refresh the saved copy of the Unstop listings
node scripts/check-rules.mjs http://localhost:5197/   # layout rules: alignment, gaps, tap targets, button words, overflow
```

## Where things live

| File | Job |
|---|---|
| `index.html` | All sections, headings and links |
| `src/main.js` | Sky colour per section, smooth scroll (Lenis), the yellow "you", start-up, returning visitors |
| `src/loader.js` | The loading screen and its real progress |
| `scripts/blender/rooms.py` | The 3D rooms, road, map and faces, made in Blender; `scripts/rooms-webp.mjs` turns the renders into the web pictures |
| `src/crowd.js` | Up to 300 instanced three.js bubbles on one canvas; page text and cards act as walls |
| `src/forms.js` | Where the crowd stands: rows, rings, shapes and any word |
| `src/parts.js` | Each section's controls and crowd formation |
| `src/trip.js` | The drawn Delhi trip map (no map service) |
| `src/route.js` | The page map overlay (map button, top right) |
| `src/reveal.js` | Calm entrance for text and cards |
| `src/listen.js` | Microphone to loudness, in the browser only |
| `src/sound.js` | Optional sounds (off until you turn them on) |
| `src/data/content.js` | People, posters, topics, trip stops |
| `api/open.js` | Reads InteractUp's public Unstop listings (with a saved copy as fallback) |

Photos, posters, the voice clip, the logo and every link belong to InteractUp. Font: Familjen Grotesk (SIL Open Font License). Libraries: three.js and Lenis (MIT). Build tool: Vite. Map outline: Natural Earth (public domain).
