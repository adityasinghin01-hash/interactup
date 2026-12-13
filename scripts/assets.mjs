// Turns InteractUp's own files into web-sized copies. Nothing is generated: crop, shrink, trace.
// Usage: node scripts/assets.mjs <folder that holds logo.png, committee/, posters/>
import sharp from 'sharp'; import potrace from 'potrace'; import fs from 'node:fs'; import path from 'node:path';
const src = process.argv[2]; if (!src) { console.error('Give the site-data folder'); process.exit(1) }
const out = 'public';

// people: crop to the person, keep transparency, 420 px tall
for (const f of fs.readdirSync(path.join(src, 'committee')).filter(f => f.endsWith('.png'))) {
  const t = await sharp(path.join(src, 'committee', f)).ensureAlpha().trim({ threshold: 12 }).toBuffer();
  const i = await sharp(t).resize({ height: 420, withoutEnlargement: true }).webp({ quality: 74, alphaQuality: 80 }).toFile(`${out}/people/${f.replace('.png', '.webp')}`);
  console.log('person', f, i.width, i.height, (i.size / 1024 | 0) + ' KB');
}
for (const f of fs.readdirSync(path.join(src, 'posters')).filter(f => f.endsWith('.png'))) {
  const i = await sharp(path.join(src, 'posters', f)).flatten({ background: '#fff' }).resize({ width: 560, withoutEnlargement: true }).webp({ quality: 78 }).toFile(`${out}/posters/${f.replace('.png', '.webp')}`);
  console.log('poster', f, i.width, i.height, (i.size / 1024 | 0) + ' KB');
}

// logo: the same drawing, traced to vector so it stays sharp at any size
const L = path.join(src, 'logo.png');
const big = await sharp(L).flatten({ background: '#fff' }).resize(2000, 2000, { kernel: 'lanczos3' }).greyscale().toBuffer();
const trace = (buf, o) => new Promise((r, j) => potrace.trace(buf, o, (e, svg) => e ? j(e) : r(svg.match(/ d="([^"]+)"/)[1])));
const black = await trace(await sharp(big).png().toBuffer(), { threshold: 120, turdSize: 20, optTolerance: .4 });
// grey layer (gear + bulb): everything darker than near-white, so it also runs under the black lines
const grey = await trace(await sharp(big).png().toBuffer(), { threshold: 244, turdSize: 60, optTolerance: .4 });
const meta = await sharp(L).metadata(); const st = await sharp(L).flatten({ background: '#fff' }).extract({ left: 92, top: 250, width: 8, height: 8 }).stats();
console.log('logo', meta.width, 'black', black.length, 'grey', grey.length, 'grey sample', st.channels.map(c => c.mean | 0));
fs.mkdirSync('src/data', { recursive: true });
fs.writeFileSync('scripts/logo-trace.json', JSON.stringify({ size: 2000, black, grey }));
await sharp(L).resize(180).webp({ quality: 90 }).toFile(`${out}/logo-180.webp`);
