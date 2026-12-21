// What the page remembers. `tab` lasts until this tab closes (also through a refresh): which scenes have played, and everything the visitor chose.
// `me` lasts between visits: name, rooms seen, where they stopped. Nothing here ever leaves the browser.
const read = (box, key) => { try { const v = JSON.parse(box().getItem(key)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export const tab = read(() => sessionStorage, 'iu-tab'), me = read(() => localStorage, 'iu-me');
tab.done = obj(tab.done);
me.name = typeof me.name === 'string' ? me.name.replace(/[^\p{L} ]/gu, '').trim().slice(0, 12) : ''; me.seen = Array.isArray(me.seen) ? me.seen.filter(v => typeof v === 'string').slice(0, 20) : []; me.trip = obj(me.trip); me.n = Number.isFinite(me.n) ? me.n : 0;
export const saveTab = () => { try { sessionStorage.setItem('iu-tab', JSON.stringify(tab)); } catch { } };
export const saveMe = () => { try { localStorage.setItem('iu-me', JSON.stringify(me)); } catch { } };
export const done = id => { if (!tab.done[id]) { tab.done[id] = 1; saveTab(); } };
