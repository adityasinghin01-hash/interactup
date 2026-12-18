import Lenis from 'lenis';
import { mob, rows, ring, pyramid, shape } from './forms.js';
import { sound } from './sound.js'; import { listen, meter } from './listen.js';
import { parts } from './parts.js';

window.__iu = 1;
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement, page = $('#page'), wait = ms => new Promise(r => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches, small = () => innerWidth <= 900, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lenis = reduced ? null : new Lenis({ lerp: .1, wheelMultiplier: .9 });
await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); const { Crowd } = await import('./crowd.js');
const crowd = new Crowd($('#crowd'), { still: reduced, max: small() ? 202 : 300, low: small(), accent: small() ? '#FFD23A' : '#FFC41F' }), you = crowd.you;
const app = window.__app = { $, $$, sound, crowd, small, lenis, reduced, listen, meter, scroll: 0, vel: 0, amp: 0, active: null, arenas: {}, ready: false, forms: { mob, rows, ring, pyramid, shape } };

// ---------- geometry ----------
const box = el => { const r = el.getBoundingClientRect(), p = page.getBoundingClientRect(); return { x: r.left, y: r.top - p.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top - p.top + r.height / 2 }; }; app.box = box;
let W = 0, VH = 0, dirty = 2; const DK = { y0: 1e9, y1: 1e9 };
function measure() {
  const w = root.clientWidth, h = innerHeight; if (w !== W || Math.abs(h - VH) > 110) { W = w; VH = h; crowd.size(w, Math.max(h, 500)); } app.w = W; app.vh = VH;
  crowd.obs = !app.ready ? [] : $$('[data-ob]').map(e => { const b = box(e); return { x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h }; }).filter(b => b.x1 > b.x0);
  const d = box($('#minute')); DK.y0 = d.y; DK.y1 = d.y + d.h; for (const a of Object.values(app.arenas)) { a.R = box(a.el); } paintSky();
  if (app.active) app.refresh();
}
app.relayout = () => { dirty = 2; };
// headings always land at the same height, clear of the header
app.goto = (h, now) => { const t = h === '#top' ? 0 : box($(h + ' h2') || $(h)).y - (small() ? 112 : 132); lenis ? lenis.scrollTo(t, now ? { immediate: true, force: true } : { duration: 1.5 }) : scrollTo(0, t); };
// ---------- one sky: the colour of the page is a time of day, and it never has an edge ----------
const LIGHT = '#EFF1FA', BLUE = '#2A5CFF', DEEP = '#16236F', INK = '#101223', GLOW = { [LIGHT]: 1, [BLUE]: 1, [DEEP]: .42, [INK]: .13 }; let SK = [];
function paintSky() {
  const b = q => box($(q)), top = b('#top'), du = b('#dusk'), mi = b('#minute'), da = b('#dawn'), fi = b('#find'), en = b('#end'), end = page.offsetHeight;
  SK = [[0, BLUE], [top.h - 70, BLUE], [top.h + 120, LIGHT], [du.y, LIGHT], [du.y + du.h * .34, BLUE], [du.y + du.h * .7, DEEP], [mi.y, INK], [mi.y + mi.h - 40, INK], [da.y + da.h * .3, DEEP], [da.y + da.h * .62, BLUE], [fi.y + 6, LIGHT], [en.y, LIGHT], [en.y + 150, BLUE], [end, BLUE]];
  const g = SK.map(([y, c]) => `${c} ${y.toFixed(0)}px`).join(','), e = $('#sky'); e.style.background = `linear-gradient(${g})`; e.style.background = `linear-gradient(in oklch,${g})`;
}
const skyAt = Y => { let i = 1; while (i < SK.length - 1 && SK[i][0] < Y) i++; const [a, A] = SK[i - 1], [b, B] = SK[i]; return [A, B, clamp((Y - a) / Math.max(1, b - a), 0, 1)]; };
const glowAt = Y => { if (!SK.length) return 1; const [A, B, f] = skyAt(Y); return GLOW[A] + (GLOW[B] - GLOW[A]) * f; };
// ---------- arenas: where the crowd goes next ----------
app.arena = (id, el, o) => { app.arenas[id] = { id, el, n: 0, ...o }; };
app.refresh = (id = app.active?.id) => { const a = app.arenas[id]; if (!a || a !== app.active) return; const f = a.make(a.R); crowd.form(f.pts, { r: f.r, look: f.look, stagger: a.seen ? .25 : .6 }); a.seen = true; a.home = f.home; a.youR = f.youR || f.r * 1.35; };
function pick() {
  let b = null, q = .22; for (const a of Object.values(app.arenas)) { const R = a.R; if (!R || a.load) continue; const v = Math.min(R.y + R.h, app.scroll + VH) - Math.max(R.y, app.scroll), k = v / Math.min(R.h, VH) + (a === app.active ? .12 : 0); if (k > q) { q = k; b = a; } }
  if (b === app.active) return; app.active = b; if (b) app.refresh(); else crowd.form([]);
}
// ---------- you ----------
const P = app.pointer = { x: 0, y: 0, seen: false, over: false };
addEventListener('pointermove', e => { P.x = e.clientX; P.y = e.clientY; P.seen = e.pointerType !== 'touch' || P.seen; P.touch = e.pointerType === 'touch'; P.over = !!e.target.closest?.('[data-ob],header,#sheet'); P.t = performance.now(); }, { passive: true });
addEventListener('pointerdown', e => {
  sound.unlock(); if (e.target.closest('a,button,input,label,header,#sheet,.posters')) return; const x = e.clientX, y = e.clientY + app.scroll; P.x = e.clientX; P.y = e.clientY; if (e.pointerType === 'touch') { P.seen = true; P.touch = true; P.over = !!e.target.closest('[data-ob]'); P.t = performance.now(); }
  const h = crowd.hit(x, y); if (h) { h.hop = { t: 0, v: 520 }; h.vq = -8; h.mo = 1; sound.talk(.8 + Math.random() * .7); for (const o of crowd.m) if (o !== h && Math.hypot(o.x - h.x, o.y - h.y) < 150) o.hop = { t: .08 + Math.random() * .1, v: 180 }; }
  else if (you.s > .5) { you.hop = { t: 0, v: 430 }; sound.talk(1.2); crowd.cheer(you.x, you.y, .42); }
});
let yx = 0, yy = 0;
function stepYou(dt) {
  const a = app.active; let tx, ty, show = !!a && !a.load; const sc = app.scroll;
  if (a) { const H = a.homeFn?.() || a.home || { x: a.R.cx, y: a.R.cy }; you.th = H.h || 0; tx = H.x; ty = H.y; you.ro = a.youR; if (P.seen && !P.over && !a.pin && !(P.touch && performance.now() - P.t > 2600)) { const X = P.x, Y = P.y + sc + you.ro * .9; if (!crowd.blocked(X, Y, you.ro) && Y > a.R.y - 60 && Y < a.R.y + a.R.h + 60) { tx = X; ty = Y; } } tx = clamp(tx, you.ro * 1.2, W - you.ro * 1.2); }
  if (show && !you.on) { you.on = true; you.x = tx; you.y = ty; you.r = you.ro || 40; you.h = 260; you.vh = 0; } if (show && Math.hypot(tx - you.x, ty - you.y) > VH * 1.1) { you.x = tx; you.y = ty; you.h = 320; you.s = .3; } if (you.y - sc < 96 && a?.id !== 'hero') show = false; you.ts = show ? 1 : 0; if (!show) { you.on = you.s > .05; return; }
  const f = Math.min(1, dt * 12), dx = tx - you.x, dy = ty - you.y, d = Math.hypot(dx, dy), v = Math.min(1500, d * 8); you.vx += ((d > 1 ? dx / d * v : 0) - you.vx) * f; you.vy += ((d > 1 ? dy / d * v : 0) - you.vy) * f; you.say = app.amp;
}
// ---------- how they react to a voice ----------
let talked = 0, calm = 0; app.hear = (a, dt) => {
  app.amp += (a - app.amp) * Math.min(1, dt * (a > app.amp ? 24 : 12)); if (a > .16) { talked += dt; calm = 0; } else calm += dt;
  if (a > .2) for (const o of crowd.m) if (o !== you && o.s > .5 && !o.hop && o.h <= o.th + 1 && Math.random() < a * dt * 2.6) o.hop = { t: 0, v: 120 + a * 300 * Math.random() };
  if (talked > 1.1 && !root.classList.contains('heard')) { root.classList.add('heard'); crowd.cheer(you.x, you.y, 1.1); sound.pluck(1, .7); setTimeout(() => sound.pluck(3, .7), 120); } if (calm > 5) { talked = 0; root.classList.remove('heard'); }
};
// ---------- eyes on buttons ----------
$$('.btn').forEach(b => b.insertAdjacentHTML('afterbegin', '<span class="eyes" aria-hidden="true"><i><b></b></i><i><b></b></i></span>')); const eyes = $$('.eyes').map(e => ({ e, on: false, b: [...e.querySelectorAll('b')] })); const eio = new IntersectionObserver(es => es.forEach(x => { eyes.find(o => o.e === x.target).on = x.isIntersecting; })); eyes.forEach(o => eio.observe(o.e));
let ex = -1, ey = -1; const stepEyes = () => { const X = P.seen ? P.x : you.x, Y = P.seen ? P.y : you.y - app.scroll; if (Math.abs(X - ex) + Math.abs(Y - ey) < 2 && Math.abs(app.vel) < 5) return; ex = X; ey = Y; const R = eyes.filter(o => o.on).map(o => [o, o.e.getBoundingClientRect()]); for (const [o, r] of R) { const dx = X - r.left - r.width / 2, dy = Y - r.top - r.height / 2, l = Math.hypot(dx, dy) || 1, q = Math.min(1, l / 60), t = `translate(${(dx / l * 3.4 * q).toFixed(1)}px,${(dy / l * 4.6 * q).toFixed(1)}px)`; o.b.forEach(b => { b.style.transform = t; }); } };

// ---------- nav ----------
{
  const snd = $('#snd'), set = () => snd.setAttribute('aria-pressed', sound.on); set(); snd.onclick = () => { sound.unlock(); sound.toggle(); set(); };
  const mn = $('#mn'), sh = $('#sheet'), tog = v => { sh.hidden = !v; mn.setAttribute('aria-expanded', v); }; mn.onclick = () => tog(sh.hidden); sh.onclick = () => tog(false); addEventListener('keydown', e => e.key === 'Escape' && tog(false));
  const L = $$('#nav nav a'); const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) L.forEach(l => l.toggleAttribute('aria-current', l.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -54% 0px' }); $$('section,footer').forEach(s => io.observe(s));
  document.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; if (a.getAttribute('href')?.[0] === '#') { if (!lenis) return; e.preventDefault(); app.goto(a.hash); } else if (a.href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; } });
}
// ---------- sections ----------
const tick = parts(app);

const spot = $('.spot'); let prev = 0;
crowd.night = o => { const g = glowAt(o.y) * (app.active?.id === 'dusk' && o !== you ? app.bulb ?? 1 : 1); if (g > .995) return 1; const L = app.lit || you, d = Math.hypot(o.x - L.x, (o.y - L.y) / .766), k = clamp(1 - (d - 90) / 420, 0, 1); return o === you ? Math.max(.95, g) : g + (1 - g) * k * k * (app.active?.id === 'dusk' ? .2 : .95); };
function loop(t) {
  if (app.ready) crowd.pace(t - prev); const dt = Math.min(.034, (t - prev) / 1000 || .016); prev = t; lenis?.raf(t); const y = Math.max(0, lenis && lenis.isScrolling === 'smooth' ? lenis.animatedScroll : scrollY); app.vel += ((y - app.scroll) / dt - app.vel) * .3; app.scroll = y;
  if (dirty > 0) { dirty--; if (!dirty) measure(); } if (app.ready) pick(); else if (!app.active && W) { app.active = app.arenas.load; app.refresh(); } const a = tick(dt, t) || 0; app.hear(a, dt); stepYou(dt); stepEyes();
  if (SK.length && app.ready) { const [A, B, f] = skyAt(y + VH * .55); crowd.tint(f < .5 ? A : B, A === INK || B === INK ? .02 : A === BLUE && B === BLUE ? .3 : .18); } else crowd.tint('#ffffff', .16);
  if (y + VH > DK.y0 && y < DK.y1) { const L = app.lit || you; spot.style.setProperty('--sx', L.x.toFixed(0) + 'px'); spot.style.setProperty('--sy', (L.y - DK.y0 - you.r).toFixed(0) + 'px'); }
  if (!document.hidden) { crowd.step(dt, y, VH, t / 1000); crowd.draw(y, t / 1000); } requestAnimationFrame(loop);
}
new ResizeObserver(() => app.relayout()).observe(page); addEventListener('resize', () => app.relayout());
(async () => {
  lenis?.stop(); if (!location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); } measure(); requestAnimationFrame(t => { prev = t; loop(t); });
  const ld = $('#load'), t0 = performance.now(), again = sessionStorage.getItem('iu-seen'); sessionStorage.setItem('iu-seen', 1);
  await Promise.race([Promise.all([document.fonts.load('700 60px FG'), ...(app.first || [])]), wait(3000)]); await wait(Math.max(0, (reduced ? 200 : again ? 700 : 1350) - (performance.now() - t0))); measure();
  // the logo goes home, the floor turns blue, and everybody turns to look at you
  const a = ld.querySelector('svg'), b = $('.brand svg'), r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); root.classList.remove('loading'); $('.brand').style.opacity = 0;
  if (!reduced) { sound.ready && sound.pop(1); $('#top').animate([{ opacity: 1, clipPath: 'circle(75vmax at 50% 50%)' }, { opacity: 1, clipPath: 'circle(0 at 50% 50%)' }], { duration: 850, easing: 'cubic-bezier(.5,0,.2,1)', pseudoElement: '::before' }); app.ready = true; await a.animate([{ transform: 'none' }, { transform: `translate(${q.left + q.width / 2 - r.left - r.width / 2}px,${q.top + q.height / 2 - r.top - r.height / 2}px) scale(${q.width / r.width})` }], { duration: 620, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'forwards' }).finished; } app.ready = true; $('.brand').style.opacity = ''; ld.remove(); lenis?.start(); measure();
  if (location.hash && $(location.hash)) setTimeout(() => app.goto(location.hash, true), 60);
})();

// Review mode for marking faults on the live page: only with ?mark in the address.
if (/[?&]mark\b/.test(location.search)) import('./mark.js');
