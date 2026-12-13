// tiny blurred stand-ins for every photo and poster (RULES R1.8)
import sharp from 'sharp'; import fs from 'node:fs';
const o = {}; for (const d of ['people', 'posters']) for (const f of fs.readdirSync('public/' + d)) { const b = await sharp(`public/${d}/${f}`).resize(14).webp({ quality: 30 }).toBuffer(); const m = await sharp(`public/${d}/${f}`).metadata(); o[f.replace('.webp', '')] = [m.width, m.height, b.toString('base64')]; }
fs.writeFileSync('src/data/blur.json', JSON.stringify(o)); console.log(Object.keys(o).length, 'stand-ins', JSON.stringify(o).length / 1024 | 0, 'KB');
