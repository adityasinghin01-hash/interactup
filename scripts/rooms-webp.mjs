// Turns the Blender renders (scripts/blender/rooms.py) into the pictures the page uses. node scripts/rooms-webp.mjs <folder with the PNGs>
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
const src = process.argv[2], out = new URL('../public/rooms/', import.meta.url).pathname, has = n => fs.existsSync(path.join(src, n + '.png')), p = n => path.join(src, n + '.png');
// the floor shadow must melt away before the edge of the picture, never end in a straight line
const fade = async (buf, w, h, l, r, b) => sharp(buf).composite([{ input: Buffer.from(`<svg width="${w}" height="${h}"><defs><linearGradient id="a"><stop offset="0" stop-opacity="0"/><stop offset="${l}"/><stop offset="${r}"/><stop offset="1" stop-opacity="0"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#a)"/></svg>`), blend: 'dest-in' }]).png().toBuffer();
const cut = async (n, w, h, l, r) => fade(await sharp(p(n)).resize(w, h).png().toBuffer(), w, h, l, r);
fs.mkdirSync(out, { recursive: true });
// the four big rooms: the whole picture for wide screens, the left part (where the people are) for phones
for (const n of ['stagew', 'careersw', 'startupsw', 'wellbeingw']) if (has(n)) { await sharp(p(n)).resize(2480, 1160).webp({ quality: 80, effort: 6 }).toFile(out + n + '.webp'); await sharp(await sharp(p(n)).resize(2480, 1160).extract({ left: 0, top: 110, width: 1364, height: 1028 }).toBuffer()).resize(1100, 829).webp({ quality: 80, effort: 6 }).toFile(out + n.slice(0, -1) + 'p.webp'); }
if (has('path')) await sharp(await fade(await sharp(p('path')).resize(2560, 940).extract({ left: 0, top: 90, width: 2560, height: 710 }).png().toBuffer(), 2560, 710, .06, .94)).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(out + 'path.webp');
if (has('india')) await sharp(await sharp(await fade(await sharp(p('india')).resize(1400, 1440).extract({ left: 40, top: 150, width: 1320, height: 1180 }).png().toBuffer(), 1320, 1180, .025, .975)).rotate(90).png().toBuffer().then(b => fade(b, 1180, 1320, .025, .975)).then(b => sharp(b).rotate(-90).png().toBuffer())).webp({ quality: 84, alphaQuality: 92, effort: 6 }).toFile(out + 'india.webp');
for (const n of ['hi', 'circle', 'turn', 'up']) if (has(n)) await sharp(await cut(n, 760, 600, .02, .93)).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(out + n + '.webp');
for (const n of ['lampon', 'lampoff']) if (has(n)) await sharp(p(n)).resize(280, 600).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(out + n + '.webp');
for (const n of ['w0', 'w1', 'w2', 'w3', 'w4']) if (has(n)) await sharp(await cut(n, 420, 400, .1, .76)).linear([1.13, 1.12, 1.09, 1], [0, 0, 0, 0]).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(out + n + '.webp');
const Y = ['you', 'youblink', 'youtalk']; if (Y.every(has)) { // three moods side by side: looking, blinking, talking
  const f = await Promise.all(Y.map(n => cut(n, 420, 400, .1, .78))); await sharp({ create: { width: 1260, height: 400, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(f.map((input, i) => ({ input, left: i * 420, top: 0 }))).webp({ quality: 88, alphaQuality: 94, effort: 6 }).toFile(out + 'you.webp'); }
for (const f of fs.readdirSync(out)) console.log(f.padEnd(18), (fs.statSync(out + f).size / 1024).toFixed(0) + ' KB');
