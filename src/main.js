import Lenis from 'lenis';
import { mob, rows, ring, pyramid, shape } from './forms.js';
import { sound } from './sound.js'; import { listen, meter } from './listen.js';
import { parts } from './parts.js'; import { reveal } from './reveal.js'; import { tab, me as ME, saveTab, saveMe as keep, done } from './state.js'; import { loader } from './loader.js'; import './trip.css'; import { HERO, GO, WHO } from './data/partner.js'; import { skyLight } from './sky.js';

const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement, page = $('#page'), wait = ms => new Promise(r => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches, small = () => innerWidth <= 760, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), touch = matchMedia('(pointer:coarse)').matches;
root.classList.add('js');
// who is reading: /colleges and /brands (or ?for=college) open straight on that side, so InteractUp can send a partner the right link
const asked = { college: 'college', colleges: 'college', brand: 'brand', brands: 'brand', student: 'student' }[location.pathname.replace(/\//g, '') || new URLSearchParams(location.search).get('for')] || '', aud = { v: asked || tab.aud || ME.aud || 'student', on: [] }; tab.aud = ME.aud = aud.v;
const plain = e => { root.className = 'nojs hgo'; $('#load')?.remove(); $('.ht').classList.add('go', 'done'); $$('.ent').forEach(n => n.classList.add('ent-on')); lenis?.destroy(); throw e; }; // something didn't arrive: show the words, the links and the pictures without the show
// who is this: first time here, or back again (kept in this browser only)
const again = !!tab.on, fresh = /[?&]fresh\b/.test(location.search), back = !fresh && ME.n > 0 && !again; ME.n += 1; ME.t = Date.now(); keep(); tab.on = 1; saveTab();
// a refresh, or coming back with the back button, returns you to where you were; a link to a section goes to that section
const came = performance.getEntriesByType('navigation')[0]?.type || 'navigate', part = h => (/^#[\w-]+$/.test(h) && document.getElementById(h.slice(1)) ? h : ''), hash0 = again && came !== 'navigate' ? '' : part(location.hash), met = again && !!(tab.done.in || tab.done.hero);
if (tab.done.hero || reduced) root.style.setProperty('--pin', '0px'); // the hero has already had its moment: nothing holds the page still any more
const lenis = reduced || touch ? null : new Lenis({ lerp: .19, wheelMultiplier: .9 }); // fingers scroll natively
window.__on = 1; const LD = loader({ first: !met && !hash0, reduced }), code = import('./crowd.js'); LD.job('code', 30, [code]); LD.job('type', 5, [document.fonts.load('700 60px FG')]);
await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); const { Crowd } = await code.catch(plain);
const crowd = new Crowd($('#crowd'), { still: reduced, cap: small() ? 270 : 500, low: small(), accent: small() ? '#FFD23A' : '#FFC41F' });
if (crowd.dead) root.classList.add('nogl');
const app = { aud, heroV: aud.v, $, $$, sound, crowd, small, lenis, reduced, listen, meter, ME, keep, back, scroll: 0, vel: 0, amp: 0, active: null, arenas: {}, ready: false, room: 0, forms: { mob, rows, ring, pyramid, shape } };
if (import.meta.env.DEV || import.meta.env.MODE === 'check') window.__app = app;

// ---------- geometry ----------
const box = el => { const r = el.getBoundingClientRect(), p = page.getBoundingClientRect(); return { x: r.left, y: r.top - p.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top - p.top + r.height / 2 }; }; app.box = box;
let W = 0, VH = 0, dirty = 2;
function measure() {
  const w = root.clientWidth, h = innerHeight; if (w !== W || Math.abs(h - VH) > 110) { W = w; VH = h; crowd.size(w, Math.max(h, 500)); for (const a of Object.values(app.arenas)) a.k = ''; } app.w = W; app.vh = VH;
  app.pinLen = Math.max(0, $('#top').offsetHeight - $('#top .pin').offsetHeight); app.pinA = crowd.pinA0 = clamp(app.scroll, 0, app.pinLen); crowd.pinOff = 0;
  crowd.obs = $$('[data-ob]').map(e => { const b = box(e); return { x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h, pin: !!e.closest('.pin') }; }).filter(b => b.x1 > b.x0);
  app.placed(); app.fitEnd(); for (const a of Object.values(app.arenas)) { const R = a.R = box(a.el), k = [R.x, R.y, R.w, R.h].map(Math.round).join(); if (app.ready && (a.in || tab.done[a.id]) && a.k !== k) seat(a, a.id !== 'hero' || a.in); a.k = k; }
  paintSky(); measureHero(); placeLetters(); pillTo(); RV.measure();
}
app.relayout = () => { dirty = 2; };
// headings always land at the same height, clear of the header
app.goto = (h, now) => { const el = part(h) && $(h); if (!el) return; const hd = el.querySelector('h2') || el, rise = parseFloat(getComputedStyle(hd).translate.split(' ')[1]) || 0, t = h === '#top' ? 0 : el.classList.contains('act') ? box(el).y + (el.id === 'p-brand' && !small() && !reduced ? innerHeight * .42 : small() ? -10 : 2) : Math.max(0, box(hd).y - rise - (small() ? 36 : 132)); /* a heading that is still sliding in counts as if it had arrived */ lenis ? lenis.scrollTo(t, now ? { immediate: true, force: true } : { duration: 1.05 }) : scrollTo({ top: t, behavior: now || reduced ? 'instant' : 'smooth' }); };
// Once the hero has played, it no longer needs to hold the page still. The extra space goes when you are back at the very top: everything that moves is below the screen, so nothing is seen to move.
function unpin() {
  if (!tab.done.hero || !app.pinLen || app.scroll > 1 || P.down) return; const d = app.pinLen; root.style.setProperty('--pin', '0px'); crowd.move(-d, 'hero'); lenis?.resize();
  for (const a of Object.values(app.arenas)) { if (a.id !== 'hero') { a.park.y -= d; if (a.home) a.home.y -= d; a.move?.(-d); } const R = box(a.el); a.k = [R.x, R.y, R.w, R.h].map(Math.round).join(); } measure();
}

// ---------- one sky: the whole screen is one colour, and it changes as you scroll ----------
const LIGHT = '#EFF1FA', BLUE = '#2A5CFF', INK = '#101223', LILAC = '#A9A6FF', ORANGE = '#FF9255'; let TB = [];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), C3 = { [LIGHT]: hex(LIGHT), [BLUE]: hex(BLUE), [INK]: hex(INK), [LILAC]: hex(LILAC), [ORANGE]: hex(ORANGE) };
const DUSK = [[0, hex(LIGHT)], [.36, hex('#B7C4FF')], [.7, hex('#2236B0')], [1, hex(INK)]];
// two strong colours mixed halfway turn to mud, so these pairs travel through a bright one
const MID = { [LILAC + ORANGE]: hex('#FF9CC4'), [ORANGE + LILAC]: hex('#FF9CC4'), [ORANGE + LIGHT]: hex('#FFD0B0'), [BLUE + ORANGE]: hex('#A877FF') };
// every colour is a sky: the top, the horizon, the light behind whatever matters, and slow pools drifting through it
const AIR = { [LIGHT]: ['#F2F5FF', '#E1E8FE', '#FFFBF2', '#CBD8FF', .6], [BLUE]: ['#1A40DB', '#2250F2', '#3768FF', '#3D2AE2', .85], [INK]: ['#0A0C1A', '#171C40', '#26338C', '#1D1550', .55], [LILAC]: ['#B6B1FF', '#A7A0FF', '#FFD3EA', '#97B4FF', .8], [ORANGE]: ['#FFA76E', '#FF8C5A', '#FFDC96', '#FF86A4', .8] }, AIRC = Object.fromEntries(Object.entries(AIR).map(([k, v]) => { const c = hex(k); return [k, [...v.slice(0, 4).map(h => hex(h).map((x, i) => x - c[i])), v[4]]]; }));
const air = { t: [], b: [], g: [], h: [], k: .7, s: [.7, .5] }, SUN = { hero: [.7, .58], acollege: [.72, .52], abrand: [.28, .5], min: [.5, .7], talks: [.5, .62], open: [.5, .6], end: [.5, .55] };
function light(m, A, B, f) { const a = AIRC[A], b = AIRC[B]; ['t', 'b', 'g', 'h'].forEach((n, j) => { air[n] = m.map((v, i) => clamp(Math.round(v + a[j][i] + (b[j][i] - a[j][i]) * f), 0, 255)); }); air.k = a[4] + (b[4] - a[4]) * f; }
function paintSky() { // where each change happens, as a scroll position: [centre, width, from, to]
  const b = q => box($(q)), ta = b('#talks'), pb = b('#p-brand'), mi = b('#minute'), fi = b('#find'), en = b('#end');
  TB = [[pb.y - (small() || reduced ? VH * .42 : -VH * .1), VH * (small() || reduced ? .5 : .4), BLUE, ORANGE], [ta.y - VH * .34, VH * .4, ORANGE, LILAC], [mi.y - VH * .3, VH * .34, LILAC, INK], [fi.y - VH * .4, VH * .36, INK, LIGHT], ...[['#open', LIGHT, LILAC], ['#how', LILAC, ORANGE], ['#people', ORANGE, LIGHT], ['#colleges', LIGHT, BLUE], ['#companies', BLUE, LILAC], ['#faq', LILAC, LIGHT]].map(([q, a, z]) => [b(q).y - VH * .3, VH * .34, a, z]), [en.y - VH * .3, VH * .32, LIGHT, BLUE]]; // every stop has its own colour: competitions lilac, the journey orange, colleges blue, brands lilac again, so the page keeps to blue, lilac and orange
}
const TH = app.theme = { c: BLUE, rgb: '', ink: 0, dark: true, f: 0, A: BLUE, B: BLUE, m: C3[BLUE] };
function themeAt(s) {
  let A = BLUE, B = BLUE, f = 0; for (const [c, w, a, z] of TB) { if (s < c - w / 2) break; A = a; B = z; f = clamp((s - (c - w / 2)) / w, 0, 1); f = f * f * (3 - 2 * f); }
  const rm = app.room * app.room * (3 - 2 * app.room); if (B === INK) f *= rm; else if (A === INK) f = 1 - (1 - f) * rm; // until the cord is pulled, the room is as light as the rest
  const x = C3[A], y = C3[B]; const M = MID[A + B], mix = (p, q, u) => p.map((v, i) => Math.round(v + (q[i] - v) * u)); let m = M ? (f < .5 ? mix(x, M, f * 2) : mix(M, y, f * 2 - 1)) : mix(x, y, f);
  if (A === INK || B === INK) { const g = B === INK ? f : 1 - f; const DK = [[0, C3[B === INK ? A : B]], ...DUSK.slice(1)]; let k = 0; while (k < DK.length - 2 && g > DK[k + 1][0]) k++; const [g0, c0] = DK[k], [g1, c1] = DK[k + 1], u = clamp((g - g0) / (g1 - g0), 0, 1); m = c0.map((v, i) => Math.round(v + (c1[i] - v) * u)); } // light to dark goes through the brand blue, like dusk, never through grey
  TH.rgb = `rgb(${m.join(' ')})`; TH.m = m; TH.c = f < .5 ? A : B; TH.ink = (A === INK ? 1 - f : 0) + (B === INK ? f : 0); TH.dark = TH.c !== LIGHT; light(m, A, B, f); return TH;
}
const sky = $('#sky'), nav = $('#nav'); let skyK = '', fgK = ''; const SL = skyLight(sky, reduced); function stepLight(dt, t) { const to = SUN[app.active?.id] || [.5, .3], g = reduced ? 1 : Math.min(1, dt * 2.2); air.s = air.s.map((v, i) => v + (to[i] - v) * g); if (!document.hidden) SL.draw(air, t / 1000, W || innerWidth, VH || innerHeight); }
function stepSky(y) {
  themeAt(y); if (TH.rgb === skyK) return; skyK = TH.rgb; sky.style.backgroundColor = skyK; nav.style.setProperty('--hb', `rgb(${air.t.join(' ')})`);
  const L = TH.m.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), Y = .2126 * L[0] + .7152 * L[1] + .0722 * L[2], fg = 1.05 / (Y + .05) >= (Y + .05) / .0567 ? '#fff' : INK; if (fg !== fgK) { fgK = fg; page.style.setProperty('--fg', fg); root.classList.toggle('onlight', fg === INK); }
}
/* how loud the room murmurs in each scene: full around the crowd, quiet while you talk */
const AMB = { hero: 1, acollege: .7, abrand: .7, talks: .5, min: .2, open: .85, end: 1 };
/* the hero words leave before the next heading arrives, at any screen height */
const HC = { el: $('#top .in'), ty: 0, o: -1 };
function measureHero() { HC.ty = box($('#partner h2')).y; }
function stepHero(y) { const o = reduced || !app.pinLen ? 1 : Math.round(clamp((HC.ty - y - VH * .34) / (VH * .2), 0, 1) * 100) / 100; if (o !== HC.o) { HC.o = o; HC.el.style.opacity = o; HC.el.style.visibility = o < .02 ? 'hidden' : ''; } }

// ---------- scenes: each has its own people, and they never leave ----------
app.arena = (id, el, o) => { app.arenas[id] = { id, el, k: '', in: false, park: { on: false, x: 0, y: 0 }, ...o }; };
function seat(a, now) { const f = a.make(a.R), first = !a.in; crowd.form(a.id, f.pts, { r: f.r, look: f.look, stagger: first ? a.stagger ?? .6 : .25, reach: a.reach || 420, now: now || reduced }); a.in = true; a.home = f.home; a.youR = f.youR || f.r * 1.35; if (now) a.snap = true; }
app.refresh = id => { const a = app.arenas[id]; if (a?.in) { a.R = box(a.el); seat(a, false); } };
function pick() {
  let b = null, q = .22; for (const a of Object.values(app.arenas)) { const R = a.R; if (!R) continue; const v = Math.min(R.y + R.h, app.scroll + VH) - Math.max(R.y, app.scroll), k = v / Math.min(R.h, VH) + (a === app.active ? .12 : 0); if (k > q) { q = k; b = a; } }
  for (const a of Object.values(app.arenas)) if (!a.in && a.R && a.id !== 'hero' && a.R.y < app.scroll + VH * .97 && a.R.y + a.R.h > app.scroll) { a.fresh = true; seat(a, !!a.now || !!tab.done[a.id]); } // they take their places as soon as their floor comes into view, so nobody scrolls onto an empty stage
  if (b === app.active) return; app.active = b; if (b && (!b.in || b.fresh)) { if (!b.in) seat(b, !!b.now || !!tab.done[b.id]); b.fresh = false; b.first?.(); if (b.id !== 'hero' && b.id !== 'min' && !b.now) done(b.id); }
}

// ---------- you: the yellow one. There is one in every scene; the scene you are in listens to your pointer. ----------
const P = app.pointer = { x: 0, y: 0, seen: false, over: false, down: false }, meNow = () => (app.active && crowd.cast(app.active.id).you) || crowd.cast('hero').you;
addEventListener('pointermove', e => { const t = performance.now(); if (e.clientX !== P.x || e.clientY !== P.y) P.m = t; /* a page scrolling under a resting mouse is not the mouse moving */ P.x = e.clientX; P.y = e.clientY; P.seen = e.pointerType !== 'touch' || P.seen; P.touch = e.pointerType === 'touch'; P.over = !!e.target.closest?.('[data-ob],header,.rmap,.posters,.rooms,.scene,.walk,.land,.street'); P.t = t; }, { passive: true }); app.pointed = e => e.pointerType !== 'touch' && performance.now() - (P.m || 0) < 90;
addEventListener('touchstart', () => { P.down = true; }, { passive: true }); for (const e of ['touchend', 'touchcancel']) addEventListener(e, () => { P.down = false; }, { passive: true });
addEventListener('pointerdown', e => {
  sound.unlock(); const id = app.active?.id; if (!id || e.target.closest('a,button,input,label,header,.posters,.rmap,.rooms,.scene,.walk,.land,.street')) return; const x = e.clientX, y = e.clientY + app.scroll; P.x = x; P.y = e.clientY; if (e.pointerType === 'touch') { P.seen = P.touch = true; P.over = !!e.target.closest('[data-ob]'); P.t = performance.now(); }
  const M = crowd.cast(id).m, you = crowd.cast(id).you, h = crowd.hit(id, x, y); if (h) { h.hop = { t: 0, v: 520 }; h.vq = -8; h.mo = 1; sound.talk(.8 + Math.random() * .7); for (const o of M) if (o !== h && hyp(o.x - h.x, o.y - h.y) < 150) o.hop = { t: .08 + Math.random() * .1, v: 180 }; }
  else if (you.s > .5) { you.hop = { t: 0, v: 430 }; sound.talk(1.2); crowd.cheer(id, you.x, you.y, .42); }
});
function stepYou(dt, now) {
  const sc = app.scroll; for (const a of Object.values(app.arenas)) {
    if (!a.in || app.hold && a.id === 'hero') continue; const C = crowd.cast(a.id), you = C.you; if (you.on && !crowd.near(C, sc - 400, sc + VH + 400) && !a.snap) continue;
    const H = a.homeFn?.() || a.home || { x: a.R.cx, y: a.R.cy }, act = a === app.active, pk = a.park; you.th = H.h || 0; let tx = H.x, ty = H.y; you.ro = a.youR; const Kz = a.keepFn?.();
    if (act && P.seen && !a.pin && !H.force && !(P.touch && now - P.t > 2600)) { const X = P.x - C.ox, Y = P.y + sc + you.ro * .9; if (!P.over && !crowd.blocked(X, Y, you.ro) && !(Kz && X < Kz.x && Y < Kz.y) && Y > a.R.y - 60 && Y < a.R.y + a.R.h + 60) { pk.x = X; pk.y = Math.max(Y, (a.id === 'hero' ? 124 : 0) + you.ro * 2.3 + (a.id === 'hero' ? app.pinA : 0)); pk.on = true; } } // pointing at the words does not call it over
    if (act && pk.on && !a.pin && !H.force) { tx = pk.x; ty = pk.y; } if (!C.ox) tx = clamp(tx, you.ro * 1.5, W - you.ro * 1.5);
    if (Kz && tx < Kz.x && ty < Kz.y) { if (Kz.x - tx < (Kz.y - ty) * 1.4) tx = Kz.x; else ty = Kz.y; } // the headline is yours to read: it never stands above it or to its left
    if (a.snap) { a.snap = false; Object.assign(you, { on: true, x: tx, y: ty, h: you.th, r: you.ro, s: 1, ts: 1, vx: 0, vy: 0, vh: 0, vs: 0 }); }
    else if (!you.on) { you.on = true; you.x = tx; you.y = ty; you.r = you.ro || 40; you.h = 260; you.vh = 0; }
    you.ts = 1; const f = Math.min(1, dt * 12), dx = tx - you.x, dy = ty - you.y, d = hyp(dx, dy), v = Math.min(2200, d * 8);
    you.fly = d > 170 && !reduced; if (you.fly) you.th = Math.max(you.th, Math.min(150, d * .3)); // a long way to go: it jumps over whatever is in between and lands where it belongs
    you.vx += ((d > 1 ? dx / d * v : 0) - you.vx) * f; you.vy += ((d > 1 ? dy / d * v : 0) - you.vy) * f; you.say = act ? app.amp : 0;
  }
}

// ---------- how they react to a voice ----------
let talked = 0, calm = 0; const hear = (a, dt) => {
  app.amp += (a - app.amp) * Math.min(1, dt * (a > app.amp ? 24 : 12)); if (app.amp < .004) app.amp = 0; if (a > .16) { talked += dt; calm = 0; } else calm += dt; const id = app.active?.id;
  if (a > .2 && id) for (const o of crowd.cast(id).m) if (o.i && o.s > .5 && !o.hop && o.h <= o.th + 1 && Math.random() < a * dt * 2.6) o.hop = { t: 0, v: 120 + a * 300 * Math.random() };
  if (talked > 1.1 && id === 'hero' && app.heroV === 'student' && !root.classList.contains('heard')) { const y = meNow(); root.classList.add('heard'); crowd.cheer('hero', y.x, y.y, 1.1); sound.play('clap', .55, 1.05); sound.pluck(1, .7); setTimeout(() => sound.pluck(3, .7), 120); } if (calm > 5) { talked = 0; root.classList.remove('heard'); }
};

// ---------- the headline: letters with depth that turn toward you and bounce when you talk ----------
const ha = $('h1 .a'), ht = $('.ht'); let LT = [];
// the words on the first screen belong to whoever is reading: a student, a college or a brand
let headN = 0;
// Two lines never change. The third is yellow, and it is also the switch: you, your campus, your brand.
const NEXT = { student: 'college', college: 'brand', brand: 'student' }, CALL = { student: 'you', college: 'your campus', brand: 'your brand' }, ln = (t, y, k) => { const d = document.createElement('span'); d.className = 'ln'; [...t.split(' ')].forEach((w, i) => { if (i) d.append(' '); const wd = document.createElement('span'); wd.className = 'wd'; for (const ch of w) { const l = document.createElement('span'); l.className = 'l' + (y ? ' yu' : ''); l.style.setProperty('--k', k++); l.textContent = ch; wd.append(l); } d.append(wd); }); return d; };
const sr0 = document.createElement('span'), vis0 = document.createElement('span'), swb = document.createElement('button'); { sr0.className = 'sr'; vis0.setAttribute('aria-hidden', 'true'); vis0.append(ln('Everyone’s', 0, 0), ln('looking at', 0, 10)); swb.type = 'button'; swb.className = 'sw'; ha.replaceChildren(sr0, vis0, swb); }
function setHead(v, only) { sr0.textContent = 'Everyone’s looking at '; swb.setAttribute('aria-label', CALL[v] + '. Tap to see it for ' + CALL[NEXT[v]]); const i = document.createElement('i'), l = ln(HERO[v].w, 1, only ? 0 : 19); i.className = 'bar'; l.setAttribute('aria-hidden', 'true'); swb.replaceChildren(l, i); LT = [...ha.querySelectorAll('.l')].map((e, i) => ({ e, i, x: 0, y: 0, rx: 0, ry: 0, b: 0, t: '' })); if (!reduced) ht.classList.add('wr'); }
setHead(aud.v);
function placeLetters() { for (const L of LT) { const r = L.e.getBoundingClientRect(); L.x = r.left + r.width / 2; L.y = r.top + r.height / 2 + app.scroll; } }
function stepLetters(dt, t) {
  if (reduced || touch && !app.amp || !LT.length || app.scroll > VH || root.classList.contains('heard') || !ht.classList.contains('done')) return; const sc = app.scroll, act = P.seen && !P.touch && t - (P.m || 0) < 2500;
  const g = Math.min(1, dt * (act ? 9 : 3)); // the pointer is still: they turn back and rest
  for (const L of LT) { const dx = P.x - L.x, dy = P.y + sc - L.y, nr = act ? Math.max(0, 1 - hyp(dx, dy) / 90) : 0; L.ry += ((act ? clamp(dx / 560, -1, 1) * 18 : 0) - L.ry) * g; L.rx += ((act ? clamp(-dy / 480, -1, 1) * 13 : 0) - L.rx) * g; L.b += (app.amp * 15 * Math.abs(Math.sin(t * .011 + L.i * .65)) - L.b) * Math.min(1, dt * 14);
    const m = Math.abs(L.rx) + Math.abs(L.ry) + L.b < .15 && !nr ? '' : `translateY(${(-L.b).toFixed(1)}px) rotateX(${L.rx.toFixed(1)}deg) rotateY(${L.ry.toFixed(1)}deg) scale(${(1 + nr * .08).toFixed(3)},${(1 - nr * .07).toFixed(3)})`; if (m !== L.t) { L.t = m; L.e.style.transform = m; } }
}

const RV = reveal(app); // things arrive once as you scroll, then stay

// back again: the quickest way to what you came for
if (back) {
  const STOPS0 = [['partner', 'Partner'], ['talks', 'Speakers'], ['minute', 'Practise'], ['find', 'Groups'], ['open', 'Compete'], ['how', 'How it goes'], ['people', 'People'], ['colleges', 'Colleges'], ['companies', 'Brands'], ['faq', 'Questions']], last = STOPS0.find(s => s[0] === ME.last), two = $('#h2b');
  $('#mic').outerHTML = `<a class="btn y" id="cont" href="#${last ? last[0] : 'find'}"><span class="tx">Continue</span></a>`; const alt = last && last[0] === 'open' ? ['minute', 'Practise'] : ['open', 'Compete']; two.href = '#' + alt[0]; two.querySelector('.tx').textContent = alt[1];
  $('#micnote').textContent = last ? `Last time you got as far as ${last[1]}.` : 'Only this browser remembers you.';
}

// ---------- student, college or brand: one tap, and the whole page speaks to you ----------
const S_ = { note: $('#micnote').textContent, el: [$('#mic') || $('#cont'), $('#h2b')] }, inT = $('#top .in');
function hero(v, play) { // the first screen speaks for one of the three
  const H = HERO[v], st = v === 'student'; app.heroV = v; const ld = $('.lead'); if (Array.isArray(H.p)) ld.innerHTML = H.p.map(([a, b]) => `<span><b>${a}</b> ${b}</span>`).join(' '); else ld.textContent = H.p; $('#micnote').textContent = st ? S_.note : H.n; S_.el.forEach(e => { if (e) e.hidden = !st; });
  [['#pa', H.a], ['#pb', H.b]].forEach(([q, d]) => { const e = $(q); e.hidden = st; if (d) { e.querySelector('.tx').textContent = d[0]; e.href = d[1]; } });
  if (play) { talked = 0; root.classList.remove('heard'); if (v !== 'student' && $('#mic')?.classList.contains('live')) $('#mic').click(); /* a new side starts fresh: no old headline, no open microphone */ const n = ++headN; setHead(v, true); if (!reduced) { swb.classList.remove('flip'); void swb.offsetWidth; swb.classList.add('flip'); $$('#top .lead, #top .cta').forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 60 + i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })); setTimeout(() => n === headN && swb.classList.remove('flip'), 1100); } const A = app.arenas.hero; if (A?.park) A.park.on = false; root.classList.remove('heard'); app.mark(); app.relayout(); setTimeout(() => app.refresh('hero'), 70); }
}
function dress() { const v = aud.v, j = $('#join'); j.textContent = GO[v][0]; j.href = GO[v][1]; $$('button[data-aud]').forEach(b => b.setAttribute('aria-pressed', b.dataset.aud === v)); root.dataset.for = v; app.mark(); }
// left alone, the yellow word goes round once: you, your campus, your brand, and back to you. Touch anything and it stays where it is.
const AUTO = app.auto = { on: !reduced && aud.v === 'student' && !again, t: 0, n: 0, D: 4.4 }, halt = () => { if (!AUTO.on) return; AUTO.on = false; root.classList.remove('auto'); dress(); };
if (AUTO.on) root.classList.add('auto'); for (const e of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(e, halt, { passive: true, capture: true });
function stepAuto(dt) { if (!AUTO.on || !ht.classList.contains('done') || document.hidden) return; if (app.scroll > 24) return halt(); if (P.seen && P.over && !P.touch) return; AUTO.t += dt; swb.style.setProperty('--p', Math.min(1, AUTO.t / AUTO.D).toFixed(3)); if (AUTO.t < AUTO.D) return; AUTO.t = 0; AUTO.n++; hero(NEXT[app.heroV], true); if (AUTO.n > 2) halt(); }
app.setAud = (v, from) => {
  if (!WHO.includes(v)) return; const top = from === 'who'; if (v !== app.heroV) { hero(v, true); if (top) setTimeout(() => { const y = crowd.cast('hero')?.you; if (y) crowd.cheer('hero', y.x, y.y, .5); }, 1000); } if (v === aud.v) return;
  const sec = from && !top ? $('#' + from) : null, top0 = sec?.getBoundingClientRect().top; aud.v = tab.aud = ME.aud = v; saveTab(); keep(); app.hush?.(); dress(); aud.on.forEach(f => f(v, from)); app.relayout();
  if (sec) { const d = sec.getBoundingClientRect().top - top0; if (Math.abs(d) > .5) { const y = scrollY + d; lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' }); } } // the words above got longer or shorter: what you are looking at stays where it is
  sound.ready && sound.pluck(WHO.indexOf(v), .7);
};
document.addEventListener('click', e => {
  if (e.target.closest('.sw')) { sound.unlock(); return app.setAud(NEXT[app.heroV], 'who'); } if (e.target.closest('#pa, #pb')) return app.setAud(app.heroV, 'who'); const b = e.target.closest('button[data-aud]'); if (!b) return; sound.unlock(); const v = b.dataset.aud, s = b.closest('section')?.id; if (s) return app.setAud(v, s);
  const up = app.scroll < VH * .5; app.setAud(v, up ? 'who' : ''); if (!up) app.goto({ student: '#talks', college: '#p-college', brand: '#p-brand' }[v]); // in the menu: on the first screen it changes the story, further down it takes you to your part of it
});
hero(aud.v); requestAnimationFrame(dress);

// ---------- eyes on buttons ----------
$$('#mic, #cont, #say .btn').forEach(b => b.insertAdjacentHTML('afterbegin', '<span class="eyes" aria-hidden="true"><i><b></b></i><i><b></b></i></span>')); const eyes = $$('.eyes').map(e => ({ e, on: false, b: [...e.querySelectorAll('b')] })); const eio = new IntersectionObserver(es => es.forEach(x => { eyes.find(o => o.e === x.target).on = x.isIntersecting; })); eyes.forEach(o => eio.observe(o.e));
let ex = -1, ey = -1; const stepEyes = () => { const y = meNow(), X = P.seen ? P.x : y.x, Y = P.seen ? P.y : y.y - app.scroll; if (Math.abs(X - ex) + Math.abs(Y - ey) < 2) return; ex = X; ey = Y; const R = eyes.filter(o => o.on).map(o => [o, o.e.getBoundingClientRect()]); for (const [o, r] of R) { const dx = X - r.left - r.width / 2, dy = Y - r.top - r.height / 2, l = hyp(dx, dy) || 1, q = Math.min(1, l / 60), t = `translate(${(dx / l * 3.4 * q).toFixed(1)}px,${(dy / l * 4.6 * q).toFixed(1)}px)`; o.b.forEach(b => { b.style.transform = t; }); } };

// a soft tick under the pointer on anything you can press (mouse and trackpad only)
{ let hv = null; document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const b = e.target.closest?.('.btn, .rooms button, .chips button, .seg button, .ask, #days button, #nav nav button, .sw, .fc, .sign .go, .ic'); if (b === hv) return; hv = b; if (b && sound.ready) sound.hover(); }, { passive: true }); }

// ---------- the route: where you are, where you've been, and a map of all of it ----------
const STOPS = [['top', 'Start', 'You, your campus or your brand'], ['partner', 'Partner', 'What colleges and brands get'], ['talks', 'Speakers', 'Who has spoken here'], ['minute', 'Practise', 'Talk for one minute'], ['find', 'Groups', 'Four rooms, 13 groups'], ['open', 'Compete', 'Competitions open today'], ['how', 'How it goes', 'Four steps to your first win'], ['people', 'People', 'The team running it'], ['colleges', 'Colleges', 'Plan a campus trip to Delhi'], ['companies', 'Brands', 'Put students on the job'], ['faq', 'Questions', 'Quick answers'], ['end', 'Say hello', 'The crowd spells your name']];
const NL = $$('#nav nav button'), pill = $('#nav .pill'), seen = new Set(ME.seen), mapb = $('#mapb'); let cur = null, rmap = null, wh = 0;
function pillTo() { const l = NL.find(a => a.classList.contains('at')); if (!l) { pill.classList.remove('on'); return; } pill.style.width = l.offsetWidth + 'px'; pill.style.transform = `translateX(${l.offsetLeft}px)`; pill.classList.add('on'); }
// the menu always shows whose part of the page you are in
let hint = ''; app.mark = h => { if (h !== undefined) { if (h === hint) return; hint = h; } const v = hint || ({ colleges: 'college', companies: 'brand', top: app.heroV }[cur ?? 'top']) || aud.v; NL.forEach(b => b.classList.toggle('at', b.dataset.aud === v)); pillTo(); };
function arrive(id) {
  if (id === cur) return; if (cur && app.ready && performance.now() - wh > 1400) { wh = performance.now(); sound.play('whoosh', .32, .9 + Math.random() * .2); } cur = id; app.mark(); seen.add(id); ME.seen = [...seen]; if (id !== 'top' && id !== 'end') ME.last = id; keep();
  rmap?.setCurrent(id); rmap?.setSeen([...seen]);
}
{
  const snd = $('#snd'), set = () => snd.setAttribute('aria-pressed', sound.on); set(); snd.onclick = () => { sound.unlock(); sound.toggle(); set(); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) arrive(e.target.id); }), { rootMargin: '-45% 0px -54% 0px' }); STOPS.forEach(s => io.observe($('#' + s[0])));
  new IntersectionObserver(es => root.classList.toggle('low', es.at(-1).isIntersecting), { rootMargin: '0px 0px -90px 0px' }).observe($('.foot'));
  mapb.onclick = async () => { if (!rmap) { try { const { routeMap } = await import('./route.js'); rmap = routeMap({ stops: STOPS.map(([id, name, line]) => ({ id, name, line })), sfx: { step: () => sound.ready && sound.tick(), win: () => { if (!sound.ready) return; sound.pluck(0, .8); setTimeout(() => sound.pluck(2, .8), 120); setTimeout(() => sound.pluck(4, .8), 240); } }, onGo: id => { lenis?.start(); setTimeout(() => app.goto('#' + id), 40); } }); rmap.setCurrent(cur || 'top'); rmap.setSeen([...seen]); rmap.el.addEventListener('open', () => lenis?.stop()); rmap.el.addEventListener('close', () => lenis?.start()); } catch { return app.goto('#find'); } } rmap.open(mapb); };
  document.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; if (a.getAttribute('href')?.[0] === '#') { if (a.closest('.rmap')) return; e.preventDefault(); const to = $(a.hash === '#main' ? '#main' : a.hash === '#top' ? 'h1' : a.hash + ' h2'); if (to) { to.tabIndex = -1; to.focus({ preventScroll: true }); } app.goto(a.hash === '#main' ? '#top' : a.hash); } else if (a.protocol === 'https:' && a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } });
}

// ---------- the loop ----------
const tick = parts(app); let prev = 0, still = 0, half = false, cacc = 0, ema = 16, slow = 0;
function pace(ms) { if (ms > 250 || document.hidden) return; ema = ema * .97 + ms * .03; slow = ema > 24 ? slow + ms : Math.max(0, slow - ms); if (slow > 2500 && still > .2 && crowd.q > .8) { crowd.scale(Math.max(.8, Math.min(crowd.q, devicePixelRatio) - .25)); slow = 0; ema = 16; } } // a device that keeps struggling gets a lighter picture, and only while the page is at rest
function loop(t) {
  requestAnimationFrame(loop); if (app.ready) pace(t - prev); const dt = Math.min(.034, (t - prev) / 1000 || .016); prev = t; lenis?.raf(t); const y = Math.max(0, lenis && lenis.isScrolling === 'smooth' ? lenis.animatedScroll : scrollY); app.vel += ((y - app.scroll) / dt - app.vel) * .3; app.scroll = y;
  if (dirty > 0 && !--dirty) measure(); if (app.ready) { pick(); unpin(); still = Math.abs(app.vel) < 2 ? still + dt : 0; } app.pinA = clamp(app.scroll, 0, app.pinLen || 0); crowd.pinOff = app.pinA - (crowd.pinA0 || 0);
  const a = tick(dt, t) || 0; hear(a, dt); stepYou(dt, t); stepEyes(); stepLetters(dt, t); stepSky(app.scroll); stepLight(dt, t); stepAuto(dt); stepHero(app.scroll); if (sound.on && app.ready) sound.amb(app.jam ? .04 : AMB[app.active?.id] ?? .6);
  if (app.ready) crowd.tint(TH.ink > .5 ? '#6f86ff' : TH.c); else crowd.tint('#ffffff'); crowd.cast('min').dark = TH.ink; app.blow = reduced ? -1e9 : app.scroll + (small() ? 40 : 96);
  if (!document.hidden) { const rest = crowd.calm && Math.abs(app.vel) < 3 && t - (P.m || 0) > 1200 && !app.jam && !app.amp; // everyone has settled and nobody is touching anything: half rate
    if (!rest || (half = !half)) { crowd.step(Math.min(.05, dt + cacc), app.scroll, VH, t / 1000); crowd.draw(app.scroll, t / 1000); cacc = 0; } else cacc += dt; } RV.step(app.scroll);
}
matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change', () => { if (!app.jam) location.reload(); }); // everything is remembered, so the page simply comes back in the other mode
document.addEventListener('visibilitychange', () => sound.hide(document.hidden));
new ResizeObserver(() => app.relayout()).observe(page); addEventListener('resize', () => app.relayout()); addEventListener('pagehide', () => { tab.y = Math.max(0, Math.round(app.scroll - (tab.done.hero ? app.pinLen || 0 : 0))); saveTab(); });
(async () => {
  lenis?.stop(); history.scrollRestoration = 'manual'; if (!hash0) scrollTo(0, 0); measure(); requestAnimationFrame(t => { prev = t; loop(t); });
  // everything you will scroll into is fetched and unpacked now, so nothing pops in or stutters later. On a very slow line the page opens after six seconds and the rest follows.
  const pics = $$('#page img').filter(i => i.getClientRects().length), y0 = again && !hash0 ? tab.y : 0, show = !reduced && !y0 && !met && !hash0, H = app.arenas.hero;
  const near = y0 || hash0 ? pics : pics.filter(i => i.closest('#partner')).slice(0, 1), rest = pics.filter(i => !near.includes(i)); near.forEach(i => { i.loading = 'eager'; }); setTimeout(() => rest.forEach(i => { i.loading = 'eager'; }), 3200); /* wait for the first screen and the street under it; everything further down is fetched while you read */ const all = [...(app.first || []), ...near.map(i => i.decode()), ...['bubble', 'you'].map(n => LD.pic(`/rooms/${n}.webp`))];
  await LD.all([LD.job('pictures', 60, all)], y0 || met ? 1200 : 3000);
  if (y0) H.in = true; else seat(H, true); if (!/[?&]q=/.test(location.search)) crowd.tune(0); LD.job('warm', 5, [1]); // build every shader and draw the real first scene once, behind the loading screen
  root.classList.remove('loading'); app.ready = true; window.__iu = 1; for (const a of Object.values(app.arenas)) a.k = ''; measure(); app.active = H;
  if (show) { // they duck, the real ones come up in their places, the yellow one jumps to its spot and the headline stands up
    const C = crowd.cast('hero'); for (const o of C.m) Object.assign(o, { on: false, s: 0, ts: 0, vs: 0, h: 0, jump: false }); H.in = false; app.hold = true; seat(H, false);
    setTimeout(() => { ht.classList.add('go'); root.classList.add('hgo'); sound.ready && sound.pop(1); }, 300); setTimeout(() => ht.classList.add('done'), 2100);
    const h0 = H.homeFn?.() || H.home, u = { x: h0.x, y: h0.y, r: H.youR }; await LD.leave(u); Object.assign(C.you, { on: true, x: u.x, y: u.y, h: 0, r: u.r, s: 1, ts: 1, vx: 0, vy: 0, vh: 0, vs: 0, vq: 7 }); app.hold = false; requestAnimationFrame(() => requestAnimationFrame(() => LD.end()));
  } else { ht.classList.add('go', 'done'); root.classList.add('hgo'); if (!hash0 && !y0) await LD.leave(); }
  lenis?.start(); done('in'); measure(); setTimeout(() => { H.reach = 420; if (back) { const y = meNow(); crowd.cheer('hero', y.x, y.y, .8); } }, 1600);
  if (hash0) setTimeout(() => { lenis?.resize(); app.goto(hash0, true); }, 60); else if (y0) { lenis?.resize(); lenis ? lenis.scrollTo(y0, { immediate: true, force: true }) : scrollTo({ top: y0, behavior: 'instant' }); } // a refresh brings you back to where you were
  if (hash0 || y0) setTimeout(() => LD.leave(), hash0 ? 140 : 60);
})().catch(plain);

// Review mode for marking faults on the page: only on a developer's own machine, never in the public build.
if (import.meta.env.DEV && /[?&]mark\b/.test(location.search)) import('./mark.js');
