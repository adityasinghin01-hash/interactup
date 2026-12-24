// What the page remembers. `tab` lasts until this tab closes (also through a refresh): which scenes have played, and everything the visitor chose.
// `me` lasts between visits: name, rooms seen, where they stopped. Nothing here ever leaves the browser.
const read = (box, key) => { try { const v = JSON.parse(box().getItem(key)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export const tab = read(() => sessionStorage, 'iu-tab'), me = read(() => localStorage, 'iu-me');
const whole = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : undefined), words = (v, n) => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.length < 60).slice(0, n) : []);
const trip = v => { v = obj(v); return { k: Math.round((whole(v.k, 20, 200) ?? 40) / 5) * 5, d: whole(v.d, 2, 7) ?? 3 }; };
// saved values can be old, broken or tampered with: each one is checked here, so the rest of the page can simply use it
{ const d = obj(tab.done); tab.done = {}; for (const k of ['in', 'hero', 'min', 'open', 'end', 'trip', 'how', 'crew', 'talks', 'street']) if (d[k] === 1) tab.done[k] = 1; }
const AU = v => (['student', 'college', 'brand'].includes(v) ? v : ''); tab.aud = AU(tab.aud); me.aud = AU(me.aud);
tab.room = typeof tab.room === 'string' ? tab.room : ''; tab.topic = whole(tab.topic, 0, 99) ?? 0; tab.need = whole(tab.need, 0, 99) ?? 0; tab.step = whole(tab.step, 0, 3); tab.ask = whole(tab.ask, -1, 4); tab.face = whole(tab.face, 0, 99) ?? -1; tab.wall = whole(tab.wall, 0, 1e6); tab.y = whole(tab.y, 0, 1e6) ?? 0;
tab.city = Array.isArray(tab.city) ? [...new Set(tab.city.filter(i => whole(i, 0, 5) !== undefined))] : []; tab.trip = tab.trip ? trip(tab.trip) : null; tab.arr = words(tab.arr, 200);
me.name = typeof me.name === 'string' ? me.name.replace(/[^\p{L} ]/gu, '').trim().slice(0, 12) : ''; me.seen = words(me.seen, 20); me.trip = trip(me.trip); me.room = typeof me.room === 'string' ? me.room : ''; me.last = typeof me.last === 'string' ? me.last : ''; me.n = Number.isFinite(me.n) ? me.n : 0;
export const saveTab = () => { try { sessionStorage.setItem('iu-tab', JSON.stringify(tab)); } catch { } };
export const saveMe = () => { try { localStorage.setItem('iu-me', JSON.stringify(me)); } catch { } };
export const done = id => { if (!tab.done[id]) { tab.done[id] = 1; saveTab(); } };
