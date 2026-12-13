# InteractUp

A redesign of [interactup.in](https://interactup.in) for the InteractUp Nexus National Hackathon.

**Everyone's looking at you.** InteractUp exists because of one feeling, so the site lets you have it. The page is a 3D crowd of the speech bubbles from InteractUp's logo, and every one of them looks at your cursor. You are the yellow one. Talk and they react. Scroll and they re-form: four groups, the people already in each competition, an audience in the dark, a batch of students, a trophy, and at the end your own name.

## Run it

```
npm install
npm run dev        # http://localhost:5202
npm run build
npm run snapshot   # refresh the saved copy of the Unstop listings
```

## Change the content

| What | Where |
|---|---|
| People, posters, topics, bus stops, stickers | `src/data/content.js` |
| Headlines, initiatives, links | `index.html` |
| Open competitions | Nothing to do. `api/open.js` reads InteractUp's public Unstop page every 15 minutes |

## How it works

- `src/crowd.js`: up to 300 instanced 3D bodies on one canvas. Page pixels are the ground, and every card or line of text is a wall with an 18 px gap.
- `src/forms.js`: where to stand. Rows, rings, pyramids, and any shape or word you can draw.
- `src/parts.js`: each section's words, controls and formation.
- `src/listen.js`: microphone to loudness, in the browser. Nothing is recorded or sent.

Photos, posters, the voice clip, the logo and every link belong to InteractUp. Font: Familjen Grotesk (SIL Open Font License). Libraries: three.js and Lenis (MIT).
