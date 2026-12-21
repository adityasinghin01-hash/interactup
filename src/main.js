import Lenis from 'lenis';
import { mob, rows, ring, pyramid, shape } from './forms.js';
import { sound } from './sound.js'; import { listen, meter } from './listen.js';
import { parts } from './parts.js'; import { reveal } from './reveal.js'; import './trip.css';

window.__iu = 1;
const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement, page = $('#page'), wait = ms => new Promise(r => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches, small = () => innerWidth <= 900, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
root.classList.add('js');
// who is this: first time here, or back again (kept in this browser only)
const ME = (() => { try { return JSON.parse(localStorage.getItem('iu-me')) || {}; } catch { return {}; } })(), fresh = /[?&]fresh\b/.test(location.search);
const back = !fresh && (ME.n || 0) > 0 && !sessionStorage.getItem('iu-seen'); ME.n = (ME.n || 0) + 1; ME.t = Date.now(); ME.seen ||= [];
const keep = () => { try { localStorage.setItem('iu-me', JSON.stringify(ME)); } catch { } }; keep();
const lenis = reduced ? null : new Lenis({ lerp: .19, wheelMultiplier: .9 });
await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); const { Crowd } = await import('./crowd.js');
const crowd = new Crowd($('#crowd'), { still: reduced, max: small() ? 202 : 300, low: small(), accent: small() ? '#FFD23A' : '#FFC41F' }), you = crowd.you;
const app = window.__app = { $, $$, sound, crowd, small, lenis, reduced, listen, meter, ME, keep, back, scroll: 0, vel: 0, amp: 0, dk: 0, active: null, arenas: {}, ready: false, floor: [], forms: { mob, rows, ring, pyramid, shape } };

// ---------- geometry ----------
const box = el => { const r = el.getBoundingClientRect(), p = page.getBoundingClientRect(); return { x: r.left, y: r.top - p.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top - p.top + r.height / 2 }; }; app.box = box;
let W = 0, VH = 0, dirty = 2; const DK = { y0: 1e9, y1: 1e9 };
function measure() {
  const w = root.clientWidth, h = innerHeight; if (w !== W || Math.abs(h - VH) > 110) { W = w; VH = h; crowd.size(w, Math.max(h, 500)); sizeFloor(); } app.w = W; app.vh = VH;
  app.pinLen = Math.max(0, $('#top').offsetHeight - $('#top .pin').offsetHeight); crowd.pinA0 = clamp(app.scroll, 0, app.pinLen);
  crowd.obs = !app.ready ? [] : $$('[data-ob]').map(e => { const b = box(e); return { x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h, pin: !!e.closest('.pin') }; }).filter(b => b.x1 > b.x0);
  fitBack();
  const d = box($('#minute')); DK.y0 = d.y; DK.y1 = d.y + d.h; for (const a of Object.values(app.arenas)) { a.R = box(a.el); } paintSky(); measureHero(); placeLetters(); pillTo(); RV.measure();
  if (app.active) app.refresh();
}
app.relayout = () => { dirty = 2; };
// headings always land at the same height, clear of the header
app.goto = (h, now) => { const el = $(h); if (!el) return; const t = h === '#top' ? 0 : h === '#dusk' ? box(el).y : box($(h + ' h2') || el).y - (small() ? 112 : 132); lenis ? lenis.scrollTo(t, now ? { immediate: true, force: true } : { duration: 1.9 }) : scrollTo(0, t); };

// ---------- one sky: the whole screen is one colour, and it changes as you scroll. No edges, no waves. ----------
const LIGHT = '#EFF1FA', BLUE = '#2A5CFF', INK = '#101223'; let TB = [];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), C3 = { [LIGHT]: hex(LIGHT), [BLUE]: hex(BLUE), [INK]: hex(INK) };
const DUSK = [[0, hex(LIGHT)], [.36, hex('#B7C4FF')], [.7, hex('#2236B0')], [1, hex(INK)]];
function paintSky() { // where each change happens, as a scroll position: [centre, width, from, to]
  const b = q => box($(q)), du = b('#dusk'), fi = b('#find'), en = b('#end'), pl = app.pinLen || 0;
  TB = [[pl + VH * .42, VH * .4, BLUE, LIGHT], [du.y + (du.h - VH) * .52, VH * .12, LIGHT, INK], [fi.y - VH * .52, VH * .42, INK, LIGHT], [en.y - VH * .56, VH * .42, LIGHT, BLUE]];
}
const TH = { c: BLUE, rgb: 'rgb(42 92 255)', ink: 0, dark: true, f: 0, A: BLUE, B: BLUE };
function themeAt(s) {
  let A = BLUE, B = BLUE, f = 0; for (const [c, w, a, z] of TB) { if (s < c - w / 2) break; A = a; B = z; f = clamp((s - (c - w / 2)) / w, 0, 1); f = f * f * (3 - 2 * f); }
  const x = C3[A], y = C3[B]; let m = x.map((v, i) => Math.round(v + (y[i] - v) * f));
  if ((A === LIGHT && B === INK) || (A === INK && B === LIGHT)) { const g = A === LIGHT ? f : 1 - f; let k = 0; while (k < DUSK.length - 2 && g > DUSK[k + 1][0]) k++; const [g0, c0] = DUSK[k], [g1, c1] = DUSK[k + 1], u = clamp((g - g0) / (g1 - g0), 0, 1); m = c0.map((v, i) => Math.round(v + (c1[i] - v) * u)); } /* light to dark goes through the brand blue, like dusk, never through grey */
 TH.rgb = `rgb(${m.join(' ')})`; TH.A = A; TH.B = B; TH.f = f; TH.c = f < .5 ? A : B;
  TH.ink = (A === INK ? 1 - f : 0) + (B === INK ? f : 0); TH.dark = TH.c !== LIGHT; return TH;
}
app.skyAt = () => TH.c; app.theme = TH;
const sky = $('#sky'); let skyK = '', fgK = '';
/* the stage lights: a pool of light that follows you, darker edges, a floor of seat dots, paper grain. Colours blend with the sky. */
const STL = { [BLUE]: [[150, 185, 255, .5], [6, 16, 96, .32], [255, 255, 255, .16]], [LIGHT]: [[255, 255, 255, .95], [38, 56, 150, .2], [42, 60, 150, .2]], [INK]: [[42, 92, 255, .3], [0, 0, 0, .42], [255, 255, 255, .1]] };
const paper = sky.querySelector('.paper'), dots = sky.querySelector('.dots'); let ltK = '', px = 0, py = 0, pk = '', dk2 = '';
const mixL = (A, B, f, j) => { const a = STL[A][j], b = STL[B][j]; return `rgb(${[0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * f)).join(' ')}/${(a[3] + (b[3] - a[3]) * f).toFixed(3)})`; };
/* one even sky per screen, each with its own cloth: paper on the light screens, velvet in the dark room, a fine weave on blue.
   They cross-fade with the colour and drift with the scroll; a cloth that is not showing is switched off. */
const CL = [[paper, 512, .14, .26, 'lit'], [sky.querySelector('.velvet'), 256, .1, .6, 'ink'], [sky.querySelector('.weave'), 128, .14, .5, 'blu']].map(([el, n, k, o, w]) => ({ el, n, k, o, w, op: -1, tr: '' }));
function stepStage(y) {
  const k = TH.A + TH.B + TH.f.toFixed(3); if (k !== ltK) { ltK = k; sky.style.setProperty('--dot', mixL(TH.A, TH.B, TH.f, 2));
    const lit = (TH.A === LIGHT ? 1 - TH.f : 0) + (TH.B === LIGHT ? TH.f : 0), ink = TH.ink, W = { lit, ink, blu: Math.max(0, 1 - lit - ink) };
    for (const c of CL) { const o = Math.round(W[c.w] * c.o * 100) / 100; if (o !== c.op) { c.op = o; c.el.style.opacity = o; c.el.style.display = o < .01 ? 'none' : ''; } } }
  const d = `translate3d(0,${(-(y * .3) % 28).toFixed(1)}px,0)`; if (d !== dk2) { dk2 = d; dots.style.transform = d; }
  for (const c of CL) { if (c.op < .01) continue; const t = `translate3d(0,${(-(y * c.k) % c.n).toFixed(1)}px,0)`; if (t !== c.tr) { c.tr = t; c.el.style.transform = t; } }
}
/* how loud the room murmurs in each scene: full around the crowd, hushed in the dark room, quiet while you talk */
const AMB = { hero: 1, talks: .9, dusk: .45, min: .2, find: .7, open: .85, how: .6, people: .5, col: .7, com: .6, faq: .8, end: 1 };
/* the hero words leave before the next heading arrives, at any screen height */
const HC = { el: $('#top .in'), b: 0, ty: 0, o: -1 };
function measureHero() { HC.b = HC.el.offsetTop + Math.max(...[...HC.el.children].map(e => e.offsetTop + e.offsetHeight)); HC.ty = box($('#talks h2')).y; } /* bottom of the last line of words, not of the box around them */
function stepHero(y) {
  const cb = HC.b - Math.max(0, y - (app.pinLen || 0)), tt = HC.ty - y;
  const o = Math.round(Math.min(clamp((tt - cb - 140) / 200, 0, 1), clamp((tt - VH * .72) / (VH * .22), 0, 1)) * 100) / 100; if (o !== HC.o) { HC.o = o; HC.el.style.opacity = o; HC.el.style.transform = o < 1 ? `translateY(${((1 - o) * -28).toFixed(1)}px)` : ''; HC.el.style.visibility = o < .02 ? 'hidden' : ''; }
}
function stepSky(y) { themeAt(y); if (TH.rgb !== skyK) { skyK = TH.rgb; sky.style.background = skyK; root.style.setProperty('--sk', skyK); } const fg = TH.dark ? '#fff' : INK; if (fg !== fgK) { fgK = fg; root.style.setProperty('--fg', fg); root.classList.toggle('onlight', !TH.dark); } }

// ---------- the floor: the dotted trail you leave, and anything drawn on the ground ----------
const fl = document.createElement('canvas'); fl.id = 'floor'; fl.setAttribute('aria-hidden', 'true'); page.insertBefore(fl, $('#crowd')); const fg = fl.getContext('2d'); let fdpr = 1, fdrew = false;
function sizeFloor() { fdpr = 1; fl.width = W * fdpr; fl.height = VH * fdpr; fl.style.width = W + 'px'; fl.style.height = VH + 'px'; }
const trail = []; let tlen = 0, tx0 = 0, ty0 = 0;
function stepFloor(now) {
  if (fdrew) { fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, fl.width, fl.height); fdrew = false; }
  fg.setTransform(fdpr, 0, 0, fdpr, 0, 0); const sc = app.scroll;
  while (trail.length && now - trail[0].t > 1000) trail.shift();
  for (const p of trail) { const y = p.y - sc; if (y < -10 || y > VH + 10) continue; const a = 1 - (now - p.t) / 1000; fg.globalAlpha = a * a * .75; fg.fillStyle = TH.dark ? '#ffffff' : BLUE; fg.beginPath(); fg.arc(p.x, y, 4, 0, 7); fg.fill(); fdrew = true; }
  fg.globalAlpha = 1; if (drawGround(fg, sc)) fdrew = true; for (const f of app.floor) if (f(fg, sc, now)) fdrew = true;
}

// ---------- arenas: where the crowd goes next ----------
/* a lit floor under the crowd of each scene, so it stands somewhere instead of floating on the page */
const NOGROUND = ['load', 'hero', 'dusk', 'talks', 'min', 'find', 'how'];
function ground(a, f) { const P = (f.pts || []).filter(p => !p.fix || a.id !== 'hero'); if (NOGROUND.includes(a.id) || a.pin || P.length < 4) return null; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } const r = f.r || 20; return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 + r * .6, rx: (x1 - x0) / 2 + r * 3.2, ry: Math.max(r * 2.4, (y1 - y0) / 2 + r * 2.2) }; }
function drawGround(g, sc) { const d = app.active?.gd; if (!d) return false; const y = d.cy - sc; if (y + d.ry < 0 || y - d.ry > VH) return false; g.save(); g.translate(d.cx, y); g.scale(1, d.ry / d.rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, d.rx); if (TH.dark && TH.c === INK) { gr.addColorStop(0, 'rgb(42 92 255/.2)'); gr.addColorStop(1, 'rgb(42 92 255/0)'); } else if (TH.dark) { gr.addColorStop(0, 'rgb(255 255 255/.14)'); gr.addColorStop(1, 'rgb(255 255 255/0)'); } else { gr.addColorStop(0, 'rgb(255 255 255/.75)'); gr.addColorStop(.55, 'rgb(220 228 255/.55)'); gr.addColorStop(1, 'rgb(42 92 255/0)'); } g.fillStyle = gr; g.beginPath(); g.arc(0, 0, d.rx, 0, 7); g.fill(); g.restore(); return true; }
app.arena = (id, el, o) => { app.arenas[id] = { id, el, n: 0, ...o }; };
app.refresh = (id = app.active?.id) => { const a = app.arenas[id]; if (!a || a !== app.active) return; const f = a.make(a.R); crowd.form(f.pts, { r: f.r, look: f.look, stagger: a.seen ? .25 : (a.stagger ?? .6), reach: a.reach || 420 }); a.seen = true; a.gd = ground(a, f); a.home = f.home; a.youR = f.youR || f.r * 1.35; };
function pick() {
  let b = null, q = .22; for (const a of Object.values(app.arenas)) { const R = a.R; if (!R || a.load) continue; const v = Math.min(R.y + R.h, app.scroll + VH) - Math.max(R.y, app.scroll), k = v / Math.min(R.h, VH) + (a === app.active ? .12 : 0) + (v > VH * .3 ? a.bias || 0 : 0); if (k > q) { q = k; b = a; } }
  if (b === app.active) return; app.active = b; if (b) app.refresh(); else crowd.form([]);
}

// ---------- you: it stays where you leave it, and it never jumps ----------
const P = app.pointer = { x: 0, y: 0, seen: false, over: false };
addEventListener('pointermove', e => { P.x = e.clientX; P.y = e.clientY; P.seen = e.pointerType !== 'touch' || P.seen; P.touch = e.pointerType === 'touch'; P.over = !!e.target.closest?.('[data-ob],header,.rmap'); P.t = performance.now(); P.m = P.t; }, { passive: true });
addEventListener('pointerdown', e => {
  sound.unlock(); if (e.target.closest('a,button,input,label,header,.posters,.rmap')) return; const x = e.clientX, y = e.clientY + app.scroll; P.x = e.clientX; P.y = e.clientY; if (e.pointerType === 'touch') { P.seen = true; P.touch = true; P.over = !!e.target.closest('[data-ob]'); P.t = performance.now(); }
  const h = crowd.hit(x, y); if (h) { h.hop = { t: 0, v: 520 }; h.vq = -8; h.mo = 1; sound.talk(.8 + Math.random() * .7); for (const o of crowd.m) if (o !== h && hyp(o.x - h.x, o.y - h.y) < 150) o.hop = { t: .08 + Math.random() * .1, v: 180 }; }
  else if (you.s > .5) { you.hop = { t: 0, v: 430 }; sound.talk(1.2); crowd.cheer(you.x, you.y, .42); }
});
const park = { a: null, on: false, x: 0, y: 0 };
function stepYou(dt, now) {
  const a = app.active; let tx, ty, show = !!a && !a.load && !a.hide && !a.hideFn?.(); const sc = app.scroll;
  if (a) {
    const H = a.homeFn?.() || a.home || { x: a.R.cx, y: a.R.cy }; you.th = H.h || 0; tx = H.x; ty = H.y; you.ro = a.youR;
    if (park.a !== a.id) { park.a = a.id; park.on = false; }
    if (P.seen && !a.pin && !H.force && !(P.touch && now - P.t > 2600)) { const X = P.x, Y = P.y + sc + you.ro * .9; const Kz = a.keepFn?.(); if (!P.over && !crowd.blocked(X, Y, you.ro) && !(Kz && X < Kz.x && Y < Kz.y) && Y > a.R.y - 60 && Y < a.R.y + a.R.h + 60) { park.x = X; park.y = Y; park.on = true; } } // pointing at the words does not call it over
    if (park.on && !a.pin && !H.force) { tx = park.x; ty = park.y; }
    tx = clamp(tx, you.ro * 1.8, W - you.ro * 1.8);
    const K = a.keepFn?.(); if (K && tx < K.x && ty < K.y) { if (K.x - tx < (K.y - ty) * 1.4) tx = K.x; else ty = K.y; } // the headline is yours to read: it never stands above it or to its left
  }
  if (show && !you.on) { you.on = true; you.x = tx; you.y = ty; you.r = you.ro || 40; you.h = 260; you.vh = 0; }
  // far away: it comes in from the edge of the screen and walks over, instead of appearing out of nowhere
  if (show && (you.y < sc - 160 || you.y > sc + VH + 160)) { you.y = you.y < sc ? sc - 70 : sc + VH + 70; you.vy = 0; }
  you.ts = show ? 1 : 0; if (!show) { you.on = you.s > .05; return; }
  const f = Math.min(1, dt * 12), dx = tx - you.x, dy = ty - you.y, d = hyp(dx, dy), v = Math.min(2200, d * 8);
  // a long way to go: it jumps over whatever is in between and lands where it belongs
  you.fly = d > 170 && !reduced; if (you.fly) you.th = Math.max(you.th, Math.min(150, d * .3)); you.vx += ((d > 1 ? dx / d * v : 0) - you.vx) * f; you.vy += ((d > 1 ? dy / d * v : 0) - you.vy) * f; you.say = Math.max(app.amp, (app.effort || 0) * .55, app.mouth || 0);
  const sp = hyp(you.vx, you.vy); if (sp > 280 && you.s > .6 && !reduced && !(you.dd > .01)) { tlen += hyp(you.x - tx0, you.y - ty0); if (tlen > 34) { tlen = 0; if (!crowd.blocked(you.x, you.y + you.r * .2, 10)) trail.push({ x: you.x, y: you.y + you.r * .2, t: now }); } } tx0 = you.x; ty0 = you.y;
}

// ---------- how they react to a voice ----------
let talked = 0, calm = 0; app.hear = (a, dt) => {
  app.amp += (a - app.amp) * Math.min(1, dt * (a > app.amp ? 24 : 12)); if (a > .16) { talked += dt; calm = 0; } else calm += dt;
  if (a > .2) for (const o of crowd.m) if (o !== you && o.s > .5 && !o.hop && o.h <= o.th + 1 && Math.random() < a * dt * 2.6) o.hop = { t: 0, v: 120 + a * 300 * Math.random() };
  if (talked > 1.1 && !root.classList.contains('heard')) { root.classList.add('heard'); crowd.cheer(you.x, you.y, 1.1); sound.play('clap', .55, 1.05); sound.pluck(1, .7); setTimeout(() => sound.pluck(3, .7), 120); } if (calm > 5) { talked = 0; root.classList.remove('heard'); }
};

// ---------- the headline: letters with depth that turn toward you and bounce when you talk ----------
const ha = $('h1 .a'), ht = $('.ht'); let LT = [];
if (back) { const n = (ME.name || '').replace(/[^\p{L} ]/gu, '').trim().slice(0, 12); ha.textContent = n ? `Look who’s back, ${n}.` : 'Look who’s back.'; $('.lead').textContent = 'Pick up where you left off, or go straight to what you came for.'; }
{
  const txt = ha.textContent, words = txt.split(' '); let k = 0;
  ha.innerHTML = `<span class="sr">${txt}</span><span aria-hidden="true">${words.map((w, i) => `<span class="wd">${[...w].map(ch => `<span class="l${(!back && i === words.length - 1) || (back && i === words.length - 1 && ME.name) ? ' yu' : ''}" style="--k:${k++}">${ch}</span>`).join('')}</span>`).join(' ')}</span>`;
  LT = [...ha.querySelectorAll('.l')].map((e, i) => ({ e, i, x: 0, y: 0, rx: 0, ry: 0, b: 0 })); if (!reduced) ht.classList.add('wr');
}
// a returning visitor's greeting is longer ("Look who’s back, Aditya."): shrink it until it sits in three lines, like the first-visit headline
let fitK = '';
function fitBack() { if (!back) return; const k = W + document.fonts.status; if (k === fitK) return; fitK = k; const h = ha.parentElement; h.style.fontSize = ''; let f = parseFloat(getComputedStyle(h).fontSize); const lines = () => new Set([...ha.querySelectorAll('.wd')].map(w => Math.round(w.getBoundingClientRect().top))).size; for (let i = 0; i < 14 && lines() > 3 && f > 36; i++) { f *= .94; h.style.fontSize = f.toFixed(1) + 'px'; } }
function placeLetters() { for (const L of LT) { const r = L.e.getBoundingClientRect(); L.x = r.left + r.width / 2; L.y = r.top + r.height / 2 + app.scroll; } }
let lastL = 0;
function stepLetters(dt, t) {
  if (reduced || !LT.length || app.scroll > VH * 1.2 || root.classList.contains('heard') || !ht.classList.contains('done')) return; const sc = app.scroll, act = P.seen && t - (P.m || 0) < 2500, idle = !act;
  if (idle && app.amp < .02 && t - lastL < 50) return; lastL = t; const c = LT[LT.length >> 1], gx = act ? P.x : c.x + Math.sin(t / 1900) * 320, gy = act ? P.y + sc : c.y + 260 + Math.cos(t / 2300) * 160;
  ha.style.setProperty('--sx', clamp(-(gx - c.x) / 420, -1.3, 1.3).toFixed(2)); ha.style.setProperty('--sy', (1 + clamp(-(gy - c.y) / 520, -.7, .7)).toFixed(2));
  const g = Math.min(1, dt * (idle ? 3 : 9));
  for (const L of LT) { const dx = gx - L.x, dy = gy - L.y, near = act ? Math.max(0, 1 - hyp(dx, dy) / 90) : 0; L.ry += (clamp(dx / 560, -1, 1) * 18 - L.ry) * g; L.rx += (clamp(-dy / 480, -1, 1) * 13 - L.rx) * g; L.b += (app.amp * 15 * Math.abs(Math.sin(t * .011 + L.i * .65)) - L.b) * Math.min(1, dt * 14);
    L.e.style.transform = `translateY(${(-L.b).toFixed(1)}px) rotateX(${L.rx.toFixed(1)}deg) rotateY(${L.ry.toFixed(1)}deg) scale(${(1 + near * .08).toFixed(3)},${(1 - near * .07).toFixed(3)})`; }
}

// ---------- every heading ends like the logo talks: three dots, then a full stop ----------
if (!reduced) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: .7 }); $$('h2').forEach(h => { if (!/\.$/.test(h.textContent)) return; h.innerHTML = h.innerHTML.replace(/\.$/, '<span class="pd"><span class="pp">.</span><span class="td" aria-hidden="true"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i></span></span>'); h.classList.add('tg'); io.observe(h); }); }

// things arrive as you scroll (and leave the same way)
const RV = reveal(app);

// back again: the quickest way to what you came for
if (back) {
  const STOPS0 = [['talks', 'Speakers'], ['minute', 'Practise'], ['find', 'Groups'], ['open', 'Compete'], ['how', 'How it goes'], ['people', 'People'], ['colleges', 'Colleges'], ['companies', 'Companies'], ['faq', 'Questions']], last = STOPS0.find(s => s[0] === ME.last), go = $('#mic'), two = $('#h2b');
  go.outerHTML = `<a class="btn y" id="cont" href="#${last ? last[0] : 'find'}"><span class="tx">Continue</span></a>`; const alt = last && last[0] === 'open' ? ['minute', 'Practise'] : ['open', 'Compete']; two.href = '#' + alt[0]; two.querySelector('.tx').textContent = alt[1];
  $('#micnote').textContent = last ? `Last time you got as far as ${last[1]}.` : 'Most people start with the groups.';
}

// ---------- eyes on buttons ----------
$$('.btn').forEach(b => b.insertAdjacentHTML('afterbegin', '<span class="eyes" aria-hidden="true"><i><b></b></i><i><b></b></i></span>')); const eyes = $$('.eyes').map(e => ({ e, on: false, b: [...e.querySelectorAll('b')] })); const eio = new IntersectionObserver(es => es.forEach(x => { eyes.find(o => o.e === x.target).on = x.isIntersecting; })); eyes.forEach(o => eio.observe(o.e));
let ex = -1, ey = -1; const stepEyes = () => { const X = P.seen ? P.x : you.x, Y = P.seen ? P.y : you.y - app.scroll; if (Math.abs(X - ex) + Math.abs(Y - ey) < 2 && Math.abs(app.vel) < 5) return; ex = X; ey = Y; const R = eyes.filter(o => o.on).map(o => [o, o.e.getBoundingClientRect()]); for (const [o, r] of R) { const dx = X - r.left - r.width / 2, dy = Y - r.top - r.height / 2, l = hyp(dx, dy) || 1, q = Math.min(1, l / 60), t = `translate(${(dx / l * 3.4 * q).toFixed(1)}px,${(dy / l * 4.6 * q).toFixed(1)}px)`; o.b.forEach(b => { b.style.transform = t; }); } };

// a soft tick under the pointer on anything you can press (mouse and trackpad only)
{ let hv = null; document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const b = e.target.closest?.('.btn, .rooms button, .chips button, .ask, #days button, #nav nav a, .fc, .sign .go, .ic'); if (b === hv) return; hv = b; if (b && sound.ready) sound.hover(); }, { passive: true }); }

// ---------- the route: where you are, where you've been, and a map of all of it ----------
const STOPS = [['top', 'Start', 'Everyone is looking at you'], ['talks', 'Speakers', 'Who has spoken here'], ['minute', 'Practise', 'Talk for one minute'], ['find', 'Groups', 'Four rooms, 13 groups'], ['open', 'Compete', 'Competitions open today'], ['how', 'How it goes', 'Four steps to your first turn'], ['people', 'People', 'The team running it'], ['colleges', 'Colleges', 'Plan a campus trip to Delhi'], ['companies', 'Companies', 'Students on the ground'], ['faq', 'Questions', 'Five quick answers'], ['end', 'Say hello', 'The crowd spells your name']];
const RESUME = ['talks', 'minute', 'find', 'open', 'how', 'people', 'colleges', 'companies', 'faq']; // stops a returning visitor can resume at (not the hero, the dark room or the closing screen)
const NL = $$('#nav nav a'), pill = $('#nav .pill'), seen = new Set(ME.seen), mapb = $('#mapb'); let cur = null, rmap = null;
function pillTo() { const l = NL.find(a => a.hasAttribute('aria-current')); if (!l) { pill.classList.remove('on'); return; } pill.style.width = l.offsetWidth + 'px'; pill.style.transform = `translateX(${l.offsetLeft}px)`; pill.classList.add('on'); root.classList.add('pillon'); }
let wh = 0;
function arrive(id) {
  if (id === cur) return; if (cur && app.ready && performance.now() - wh > 1400) { wh = performance.now(); sound.play('whoosh', .32, .9 + Math.random() * .2); } cur = id; NL.forEach(l => l.toggleAttribute('aria-current', l.hash === '#' + id)); pillTo(); seen.add(id); ME.seen = [...seen]; if (RESUME.includes(id)) ME.last = id; keep();
  NL.forEach(l => l.classList.toggle('seen', seen.has(l.hash.slice(1)))); mapb.style.setProperty('--p', (STOPS.filter(s => seen.has(s[0])).length / STOPS.length).toFixed(3)); rmap?.setCurrent(id); rmap?.setSeen([...seen]);
}
{
  const snd = $('#snd'), set = () => snd.setAttribute('aria-pressed', sound.on); set(); snd.onclick = () => { sound.unlock(); sound.toggle(); set(); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) arrive(e.target.id); }), { rootMargin: '-45% 0px -54% 0px' }); STOPS.forEach(s => io.observe($('#' + s[0])));
  mapb.onclick = async () => { if (!rmap) { try { const { routeMap } = await import('./route.js'); rmap = routeMap({ stops: STOPS.map(([id, name, line]) => ({ id, name, line })), sfx: { step: () => sound.ready && sound.tick(), win: () => { if (!sound.ready) return; sound.pluck(0, .8); setTimeout(() => sound.pluck(2, .8), 120); setTimeout(() => sound.pluck(4, .8), 240); } }, onGo: id => { lenis?.start(); setTimeout(() => app.goto('#' + id), 40); } }); rmap.setCurrent(cur || 'top'); rmap.setSeen([...seen]); rmap.el.addEventListener('open', () => lenis?.stop()); rmap.el.addEventListener('close', () => lenis?.start()); } catch { return app.goto('#find'); } } rmap.open(mapb); };
  document.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; if (a.getAttribute('href')?.[0] === '#') { if (!lenis || a.closest('.rmap')) return; e.preventDefault(); app.goto(a.hash); } else if (a.href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; } });
}
// ---------- sections ----------
const tick = parts(app);
const spot = $('.spot'); let prev = 0, hb = '';
crowd.disFn = o => {
  const id = app.active?.id;
  if (id === 'hero') { const P = app.heroP || 0; if (P <= 0) return 0; const s = o === you ? .6 : .03 + clamp((o.y - (app.pinA || 0) - 96) / VH, 0, 1) * .3 + o.ph / 6.3 * .22; return clamp((P - s) / .38, 0, 1); }
  if (id === 'talks') return 1;
  if (id === 'dusk') { const Q = app.duskIn ?? 1; if (Q >= 1) return 0; const s = o === you ? .48 : o.ph / 6.3 * .42; return 1 - clamp((Q - s) / .5, 0, 1); }
  return 0;
};
crowd.night = o => { let g = 1 - .87 * TH.ink; if (o === you && g > .995) return 1 + (app.dk || 0) * 1.15; if (o.fix && app.active?.id === 'dusk') g = 1 - (app.dark || 0) * .87; if (g > .995) return 1; const L = app.lit || you, d = hyp(o.x - L.x, (o.y - L.y) / .766), k = clamp(1 - (d - 70) / 330, 0, 1); return o === you ? Math.max(.95, g) * (1 + (app.dk || 0) * 1.15) : g + (1 - g) * k * k * (app.active?.id === 'dusk' ? .14 : .8); };
let half = false, cacc = 0;
function loop(t) {
  if (app.ready) crowd.pace(t - prev); const dt = Math.min(.034, (t - prev) / 1000 || .016); prev = t; lenis?.raf(t); const y = Math.max(0, lenis && lenis.isScrolling === 'smooth' ? lenis.animatedScroll : scrollY); app.vel += ((y - app.scroll) / dt - app.vel) * .3; app.scroll = y;
  if (dirty > 0) { dirty--; if (!dirty) measure(); } if (app.ready) pick(); else if (!app.active && W) { app.active = app.arenas.load; app.refresh(); } const a = tick(dt, t) || 0; app.hear(a, dt); stepYou(dt, t); stepEyes(); stepLetters(dt, t); stepSky(y); stepStage(y); stepHero(y); if (sound.on && app.ready) sound.amb(app.jam ? .04 : AMB[app.active?.id] ?? .7);
  if (TB.length && app.ready) { if (app.dbg) crowd.tint(app.dbg, .1 - (app.dark || 0) * .08); else crowd.tint(TH.c, app.noShadow ? 0 : TH.ink > .5 ? .02 : TH.c === BLUE ? .3 : .18); } else crowd.tint('#ffffff', .16);
  app.dk += ((app.dbg ? app.dark || 0 : TH.ink) - (app.dk || 0)) * Math.min(1, dt * 5) || 0; crowd.dim(app.dk);
  const h = app.dbg && app.inDusk ? app.dbg : TH.rgb; if (h !== hb) { hb = h; $('#nav').style.setProperty('--hb', h); } crowd.pinOff = clamp(y, 0, app.pinLen || 0) - (crowd.pinA0 || 0); app.pinA = clamp(y, 0, app.pinLen || 0);
  if (y + VH > DK.y0 && y < DK.y1) { const L = app.lit || you; spot.style.setProperty('--sx', L.x.toFixed(0) + 'px'); spot.style.setProperty('--sy', (L.y - DK.y0 - (L === you ? (you.h + you.r * 1.2) * .643 : you.r)).toFixed(0) + 'px'); }
  if (!document.hidden) { const rest = crowd.calm && Math.abs(app.vel) < 3 && t - (P.m || 0) > 1200 && !app.jam && !app.amp; // everyone has settled and nobody is touching anything: half rate
    if (!rest || (half = !half)) { crowd.step(Math.min(.05, dt + cacc), y, VH, t / 1000); crowd.draw(y, t / 1000); cacc = 0; } else cacc += dt; stepFloor(t); } RV.step(y); requestAnimationFrame(loop); // style writes last, after everything has read the page
}
new ResizeObserver(() => app.relayout()).observe(page); addEventListener('resize', () => app.relayout());
(async () => {
  lenis?.stop(); if (!location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); } measure(); requestAnimationFrame(t => { prev = t; loop(t); });
  const ld = $('#load'), t0 = performance.now(), again = sessionStorage.getItem('iu-seen'); sessionStorage.setItem('iu-seen', 1);
  await Promise.race([Promise.all([document.fonts.load('700 60px FG'), ...(app.first || [])]), wait(3000)]); await wait(Math.max(0, (reduced || back ? 150 : again ? 650 : 1300) - (performance.now() - t0))); measure();
  // the logo goes home, the white lifts like a curtain, they walk to their places and the headline stands up
  const a = ld.querySelector('svg'), b = $('.brand svg'), r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); root.classList.remove('loading'); $('.brand').style.opacity = 0; app.arenas.hero.reach = 2600;
  if (!reduced) {
    sound.ready && sound.pop(1); app.ready = true; $('#top .pin').animate([{ opacity: 1, transform: 'none', borderRadius: '0 0 0 0 / 0 0 0 0' }, { opacity: 1, offset: .45, borderRadius: '0 0 50% 50% / 0 0 120px 120px' }, { opacity: 1, transform: 'translateY(-102%)', borderRadius: '0 0 50% 50% / 0 0 40px 40px' }], { duration: 1000, easing: 'cubic-bezier(.62,0,.22,1)', pseudoElement: '::before', fill: 'forwards' });
    setTimeout(() => { ht.classList.add('go'); root.classList.add('hgo'); }, 380); setTimeout(() => ht.classList.add('done'), 2200);
    await a.animate([{ transform: 'none' }, { transform: `translate(${q.left + q.width / 2 - r.left - r.width / 2}px,${q.top + q.height / 2 - r.top - r.height / 2}px) scale(${q.width / r.width})` }], { duration: 640, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'forwards' }).finished;
  } else { ht.classList.add('go', 'done'); root.classList.add('hgo'); }
  app.ready = true; $('.brand').style.opacity = ''; ld.remove(); if (!sound.on && !reduced) { const sb = $('#snd'); setTimeout(() => sb.classList.add('hint'), 2600); setTimeout(() => sb.classList.remove('hint'), 6400); } lenis?.start(); measure(); setTimeout(() => { app.arenas.hero.reach = 420; if (back) crowd.cheer(you.x, you.y, .8); }, 1600);
  if (location.hash && $(location.hash)) setTimeout(() => app.goto(location.hash, true), 60);
})();

// Review mode for marking faults on the live page: only with ?mark in the address.
if (/[?&]mark\b/.test(location.search)) import('./mark.js');
