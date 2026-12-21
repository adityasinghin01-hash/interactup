// node scripts/bubble-shadow.mjs : draws the team's white speech bubble and its soft shadow once, as a picture (public/rooms/bubble.webp).
// Live CSS masks and drop-shadow() are worked out again on every redraw in Safari and cost 30–60 ms frames.
// The photo inside is cut with clip-path: polygon() in style.css, whose points are this same outline.
import { chromium } from 'playwright-core'; import { execFileSync } from 'node:child_process'; import { writeFileSync, rmSync } from 'node:fs';
const W = 290, H = 268, P = 90, k = W / 124, png = 'public/rooms/bubble.png', b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: W + P * 2, height: H + P * 2 } });
await p.setContent(`<style>html,body{margin:0;background:transparent;overflow:hidden}svg{position:absolute;left:${P}px;top:${P}px;width:${W}px;height:${H}px;overflow:visible;filter:drop-shadow(0 ${9 * k}px ${11 * k}px rgb(20 28 80/.17))}</style>
<svg viewBox="-143 -127 286 265" preserveAspectRatio="none"><path fill="#fff" d="M-102 88.2A142.5 126.3 0 1 1 -64 112.8C-82 126 -104 137 -129 137C-116 123 -106 108 -102 88.2Z"/></svg>`);
writeFileSync(png, await p.screenshot({ omitBackground: true })); await b.close(); execFileSync('cwebp', ['-quiet', '-q', '90', '-alpha_q', '100', png, '-o', png.replace('.png', '.webp')]); rmSync(png); console.log('written');
