# InteractUp

A redesign of [interactup.in](https://interactup.in) for the InteractUp Nexus National Hackathon.

**Small voice in. Big voice out.** The hero is InteractUp's own logo, awake: the speech bubble's three dots become a face, and it leans into the podium mic. What it says travels down the mic's cable as colour, through four wires, past the competitions, the people and a road to Delhi, and comes out of a loudspeaker at the end.

The page is black, white and cream until you touch it or talk to it. Colour means somebody is interacting.

## Run it

```
npm install
npm run dev        # http://localhost:5199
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

- `src/ribbon.js`: the cable. Straight runs joined by true arcs, behaving as a damped string, with loudness over time flowing through it as colour.
- `src/layout.js`: routes the cable around the real position of the content, so it follows when a card opens.
- `src/character.js`: the logo's bubble. Its three dots become two eyes and a mouth.
- `src/listen.js`: microphone to loudness, in the browser. Nothing is recorded or sent.

Photos, posters, the voice clip, the logo and every link belong to InteractUp. Font: Anek Latin by Ek Type, Mumbai (SIL Open Font License). Libraries: Lenis and Matter.js (MIT).
