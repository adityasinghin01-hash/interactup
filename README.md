# InteractUp

A redesign of [interactup.in](https://interactup.in) for the InteractUp Nexus National Hackathon.

**Small voice in. Big voice out.** The speech bubble in InteractUp's logo wakes up, opens its mouth, and a four-colour ribbon runs out of it and down the whole page. Your scroll draws it. You can grab it, pluck it and talk into it.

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

- `src/ribbon.js`: the path is straight runs joined by true arcs, and each band is a damped string drawn on canvas.
- `src/layout.js`: routes the ribbon around the real position of the content, so it follows when a card opens.
- `src/character.js`: the logo's bubble. Its three dots become two eyes and a mouth.
- `src/listen.js`: microphone to loudness, in the browser. Nothing is recorded or sent.

Photos, posters, the voice clip, the logo and every link belong to InteractUp. Fonts: Shrikhand and Poppins (SIL Open Font License). Libraries: Lenis and Matter.js (MIT).
