// Saves a dated copy of the open listings, used only if the live feed can't be reached.
import fs from 'node:fs'; import { load } from '../api/open.js';
const d = await load(); fs.writeFileSync('public/open.json', JSON.stringify(d)); console.log(d.items.length, 'open,', d.total, 'listings,', d.regs, 'registrations,', d.views, 'views');
