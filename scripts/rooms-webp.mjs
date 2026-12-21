// Turns the Blender renders (scripts/blender/rooms.py) into the pictures the page uses. node scripts/rooms-webp.mjs <folder with the PNGs>
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
const src = process.argv[2], out = new URL('../public/rooms/', import.meta.url).pathname, has = n => fs.existsSync(path.join(src, n + '.png')), p = n => path.join(src, n + '.png');
// the floor shadow must melt away before the edge of the picture, never end in a straight line
const fade = async (buf, w, h, l, r, b) => sharp(buf).composite([{ input: Buffer.from(`<svg width="${w}" height="${h}"><defs><linearGradient id="a"><stop offset="0" stop-opacity="0"/><stop offset="${l}"/><stop offset="${r}"/><stop offset="1" stop-opacity="0"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#a)"/></svg>`), blend: 'dest-in' }]).png().toBuffer();
const cut = async (n, w, h, l, r) => fade(await sharp(p(n)).resize(w, h).png().toBuffer(), w, h, l, r);
fs.mkdirSync(out, { recursive: true });
for (const n of ['stage', 'careers', 'startups', 'wellbeing']) if (has(n)) await sharp(p(n)).resize(960, 800).webp({ quality: 84, effort: 6 }).toFile(out + n + '.webp');
for (const n of ['hi', 'circle', 'turn', 'up']) if (has(n)) await sharp(await cut(n, 760, 600, .02, .93)).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(out + n + '.webp');
for (const n of ['lampon', 'lampoff']) if (has(n)) await sharp(p(n)).resize(280, 600).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(out + n + '.webp');
for (const n of ['w0', 'w1', 'w2', 'w3', 'w4']) if (has(n)) await sharp(await cut(n, 420, 400, .1, .76)).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(out + n + '.webp');
const Y = ['you', 'youblink', 'youtalk']; if (Y.every(has)) { // three moods side by side: looking, blinking, talking
  const f = await Promise.all(Y.map(n => cut(n, 420, 400, .1, .78))); await sharp({ create: { width: 1260, height: 400, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(f.map((input, i) => ({ input, left: i * 420, top: 0 }))).webp({ quality: 88, alphaQuality: 94, effort: 6 }).toFile(out + 'you.webp'); }
for (const f of fs.readdirSync(out)) console.log(f.padEnd(18), (fs.statSync(out + f).size / 1024).toFixed(0) + ' KB');
